/**
 * Was ein Ereignisstrom zurücklässt, und wann er endet (29.12.2026).
 *
 * Geprüft an den vier Routen selbst: Bricht die Verbindung ab, während der
 * erste Stand noch aus der Datenbank kommt, bleibt weder ein Zuhörer noch ein
 * Zeitgeber zurück; und nach dem Ende der Anmeldung endet der Strom. Für die
 * Leinwand prüft das `anzeigestrom.test.ts`.
 *
 * Die Uhr ist nur für `setInterval` vorgespult, wie dort.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { erneuereAnzeigecode, erstelleVersammlung } from '#lib/server/versammlungen.js';
import { erstelleVersammlungstag, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erstelleTraktandum } from '#lib/server/traktanden.js';
import { ANZEIGE_COOKIE } from '#lib/server/anzeigesitzung.js';
import { gibCodeAus, loeseCodeEin, loeseSitzungAuf, ZUGANGS_COOKIE } from '#lib/server/zugangssitzung.js';
import { abmelden, legeSitzungAn, SITZUNGS_COOKIE, sitzungAufloesen } from '#lib/server/auth.js';
import { setzeAusserDienst } from '#lib/server/benutzer.js';
import { anzahlStroeme, anzahlZuhoerer, oeffneStrom, sende, type OffenerStrom } from '#lib/server/ereignisstrom.js';
import { GET as telefon } from '../../src/routes/z/strom/+server';
import { GET as leinwand } from '../../src/routes/p/strom/+server';
import { GET as leitung } from '../../src/routes/versammlungen/[id=kennung]/strom/+server';
import { GET as abend } from '../../src/routes/tage/[id=kennung]/strom/+server';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let versammlung: string;
let tag: string;
let code: string;
let zugang: string;
const h = () => ({ operatorId: betreiber, userId: null, label: 'Prüflauf' });

/** Ein Konto mit einer Anmeldung; `merkmal` ist der Inhalt seines Kekses. */
async function angemeldet(name: string) {
	const id = await pruefbenutzer(betreiber, name);
	const benutzer = { id, operatorId: betreiber, username: name, displayName: name, role: 'chair' as const };
	await admin`UPDATE app_user SET oidc_subject = ${id} WHERE id = ${id}`;
	const merkmal = (await legeSitzungAn(benutzer))!.sitzungsmerkmal;
	return { merkmal, benutzer: (await sitzungAufloesen(merkmal))! };
}
type Angemeldet = Awaited<ReturnType<typeof angemeldet>>;

const kekse = (werte: Record<string, string>) => ({ get: (name: string) => werte[name] });
const oeffneLeitung = (wer: Angemeldet) =>
	leitung({ cookies: kekse({ [SITZUNGS_COOKIE]: wer.merkmal }), locals: { benutzer: wer.benutzer }, params: { id: versammlung } } as never) as Promise<Response>;
const oeffneAbend = (wer: Angemeldet) =>
	abend({ cookies: kekse({ [SITZUNGS_COOKIE]: wer.merkmal }), locals: { benutzer: wer.benutzer }, params: { id: tag } } as never) as Promise<Response>;

beforeAll(async () => {
	betreiber = await pruefbetreiber('Stromlebenslauf');
	const g = await erstelleGemeinschaft(h(), {
		name: 'Stromhaus',
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null
	});
	const e = await erstelleEinheit(h(), { stwegId: g.id, kind: 'unit', label: 'Whg 1', quotas: { stamm: 1000 }, countsAsHead: true });
	const p = await erstelleEigentuemer(h(), {
		stwegId: g.id,
		kind: 'natural',
		displayName: 'Prüfpartei A',
		isCommunity: false,
		representativeName: null
	});
	await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id,
		datum: '2027-06-01',
		uhrzeit: '19:00',
		ort: 'Prüfsaal',
		art: 'ordentlich',
		stufe: 'erste',
		betriebsart: 'gefuehrt'
	});
	versammlung = v.id;
	await erstelleTraktandum(h(), { meetingId: v.id, titel: 'Jahresbericht', art: 'kenntnisnahme', antragstellerart: 'bewirtschaftung' });
	const t = await erstelleVersammlungstag(h(), { bezeichnung: 'Stromabend', datum: '2027-06-01', uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich' });
	tag = t.id;
	await nimmInTagAuf(h(), tag, v.id, 1);
	await gibVersammlungFrei(h(), v.id);
	code = await erneuereAnzeigecode(h(), v.id);
	const ausgabe = await gibCodeAus(h(), v.id, p.id);
	const einloesung = await loeseCodeEin(ausgabe.code);
	if (!einloesung.gelungen) throw new Error(einloesung.grund);
	zugang = einloesung.merkmal!;
	expect((await loeseSitzungAuf(zugang)).gueltig).toBe(true);
});
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});
afterAll(verbindungenSchliessen);

/** Liest, bis der Strom endet; `false`, wenn er nach der Frist noch offen ist. */
async function endet(leser: ReadableStreamDefaultReader<Uint8Array>, fristMs = 2_000): Promise<boolean> {
	const frist = new Promise<'offen'>((r) => setTimeout(() => r('offen'), fristMs));
	for (;;) {
		const ergebnis = await Promise.race([leser.read(), frist]);
		if (ergebnis === 'offen') {
			await leser.cancel();
			return false;
		}
		if (ergebnis.done) return true;
	}
}

describe('Abbruch, während der erste Stand gelesen wird', () => {
	const routen: [string, () => Promise<Response>][] = [
		['Telefon', () => telefon({ cookies: kekse({ [ZUGANGS_COOKIE]: zugang }) } as never) as Promise<Response>],
		['Leinwand', () => leinwand({ cookies: kekse({ [ANZEIGE_COOKIE]: code }) } as never) as Promise<Response>],
		['Leitung', async () => oeffneLeitung(await angemeldet('abbruch-leitung'))],
		['Abend', async () => oeffneAbend(await angemeldet('abbruch-abend'))]
	];
	it.each(routen)('%s: kein Zuhörer und kein Zeitgeber bleibt', async (_name, oeffne) => {
		const gestellt = vi.spyOn(globalThis, 'setInterval');
		const geloescht = vi.spyOn(globalThis, 'clearInterval');
		const antwort = await oeffne();
		expect(antwort.status).toBe(200);
		// Sofort, wie SvelteKit bei `res.on('close')`: Der Aufbau läuft noch.
		await antwort.body!.getReader().cancel();
		await new Promise((r) => setTimeout(r, 700));

		expect(anzahlZuhoerer(versammlung)).toBe(0);
		// Die eigenen erkennt man am Takt; andere Bibliotheken stellen auch welche.
		const eigene = gestellt.mock.results.filter((_, i) => gestellt.mock.calls[i][1] === 5_000).map((r) => r.value);
		const weg = geloescht.mock.calls.map((c) => c[0]);
		expect(eigene.filter((z) => !weg.includes(z))).toEqual([]);
	});

	it('Gegenhälfte: ein gelesener Strom hört zu und räumt beim Schliessen ab', async () => {
		const antwort = await oeffneLeitung(await angemeldet('gegenhaelfte'));
		const leser = antwort.body!.getReader();
		expect(new TextDecoder().decode((await leser.read()).value)).toMatch(/^data: /);
		await vi.waitFor(() => expect(anzahlZuhoerer(versammlung)).toBe(1));
		await leser.cancel();
		expect(anzahlZuhoerer(versammlung)).toBe(0);
	});
});

describe('Ende der Anmeldung', () => {
	const wege: [string, (wer: Angemeldet) => Promise<Response>][] = [
		['Leitung', oeffneLeitung],
		['Abend', oeffneAbend]
	];
	it.each(wege)('%s: nach dem Abmelden endet der Strom', async (name, oeffne) => {
		const wer = await angemeldet(`abmelden-${name.toLowerCase()}`);
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
		const leser = (await oeffne(wer)).body!.getReader();
		await leser.read();
		await abmelden(wer.merkmal, wer.benutzer);
		await vi.advanceTimersByTimeAsync(15_000);
		expect(await endet(leser)).toBe(true);
		expect(anzahlZuhoerer(versammlung)).toBe(0);
	});

	it('Leitung: auch, wenn das Konto ausser Dienst geht', async () => {
		const wer = await angemeldet('ausser-dienst');
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
		const leser = (await oeffneLeitung(wer)).body!.getReader();
		await leser.read();
		await setzeAusserDienst(h(), wer.benutzer.id, true);
		await vi.advanceTimersByTimeAsync(15_000);
		expect(await endet(leser)).toBe(true);
	});

	it('Gegenhälfte: solange die Anmeldung gilt, bleibt er offen', async () => {
		const wer = await angemeldet('bleibt');
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
		const leser = (await oeffneLeitung(wer)).body!.getReader();
		await leser.read();
		await vi.advanceTimersByTimeAsync(15_000);
		expect(await endet(leser)).toBe(false);
	});
});

describe('oeffneStrom', () => {
	const angaben = (inhaber: string, hoechstens = 2) => ({
		inhaber,
		hoechstens,
		gilt: async () => true,
		beginne: async (strom: OffenerStrom) => {
			strom.schicke({ n: 1 });
			strom.hoere('erfundene-versammlung', (n) => strom.schicke(n));
		}
	});

	it('lässt über der Obergrenze den ältesten weichen, je Inhaber für sich', async () => {
		const [a1, a2, b1] = ['a', 'a', 'b'].map((i) => oeffneStrom(angaben(i)).body!.getReader());
		const a3 = oeffneStrom(angaben('a')).body!.getReader();
		expect(anzahlStroeme('a')).toBe(2);
		expect(await endet(a1)).toBe(true);
		for (const offen of [a2, a3, b1]) {
			expect(await endet(offen, 100)).toBe(false);
		}
		expect([anzahlStroeme('a'), anzahlStroeme('b'), anzahlZuhoerer('erfundene-versammlung')]).toEqual([0, 0, 0]);
	});

	it('räumt ab, wenn der Aufbau scheitert', async () => {
		const strom = oeffneStrom({ ...angaben('c'), beginne: async () => Promise.reject(new Error('Prüflauf')) });
		await expect(strom.body!.getReader().read()).rejects.toThrow('Prüflauf');
		expect(anzahlStroeme('c')).toBe(0);
	});

	it('überlebt eine Nachprüfung, die scheitert', async () => {
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
		const gilt = vi.fn(async () => Promise.reject(new Error('Datenbank stolpert')));
		const leser = oeffneStrom({ ...angaben('d'), gilt }).body!.getReader();
		await leser.read();
		await vi.advanceTimersByTimeAsync(15_000);
		expect(gilt).toHaveBeenCalledTimes(1);
		sende('erfundene-versammlung', { n: 2 } as never);
		expect(await endet(leser, 100)).toBe(false);
	});
});
