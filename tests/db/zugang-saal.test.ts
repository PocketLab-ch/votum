/**
 * Was Telefon, Leinwand und Ströme bekommen (30.12.2026).
 *
 * Geprüft wird an den Routen selbst und am Inhalt der Nachricht, nicht an den
 * Feldnamen: `check-stromnamen` sieht nur diese, und ein Name in einem Satz
 * kommt daran vorbei.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { isRedirect } from '@sveltejs/kit';

vi.mock('$app/env', () => ({ building: false, browser: false, dev: true, version: 'test' }));

import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import {
	erneuereAnzeigecode,
	eroeffneVersammlung,
	erstelleVersammlung,
	stelleAufTraktandum
} from '#lib/server/versammlungen.js';
import { erstelleVersammlungstag, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { bestaetigeAnwesenheit, holeUebersicht, lehneAnmeldungAb, lasseDurchDritteEin } from '#lib/server/anwesenheit.js';
import { erstelleTraktandum, haltErfordernisAmTraktandumFest } from '#lib/server/traktanden.js';
import { gibStimmenAb, oeffneAbstimmung, schliesseAbstimmung } from '#lib/server/abstimmung.js';
import { trageBetroffeneEin, vermerkeVorabZustimmung } from '#lib/server/betroffene.js';
import { erklaereAusstand } from '#lib/server/ausstand.js';
import { erfasseVeto } from '#lib/server/veto.js';
import { bestaetigeVollmacht, erfasseVollmacht, holeParteien, holeVollmachten, vermerkeVorlage } from '#lib/server/vollmacht.js';
import { erhebeLage, erklaere, holeEmpfehlungen, setzeWeisungen } from '#lib/server/selbstvollmacht.js';
import { holeOderErzeugeSaalmerkmal, meldeUeberSaal } from '#lib/server/saaleinstieg.js';
import { erzeugeZugaenge } from '#lib/server/zugaenge.js';
import { KARTENSCANKEKS, ZUGANGS_COOKIE, gibCodeAus, loeseCodeEin, loeseSitzungAuf } from '#lib/server/zugangssitzung.js';
import { ANZEIGE_COOKIE } from '#lib/server/anzeigesitzung.js';
import { SITZUNGS_COOKIE, legeSitzungAn, sitzungAufloesen } from '#lib/server/auth.js';
import { waehleErfordernis } from '#lib/domain/entscheidbaum.js';
import { nichtNachgefuehrtSatz } from '#lib/domain/vollmacht.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import { actions as zAktionen, load as zLoad } from '../../src/routes/z/+page.server';
import { load as pLoad } from '../../src/routes/p/+page.server';
import { GET as telefonstrom } from '../../src/routes/z/strom/+server';
import { GET as leinwandstrom } from '../../src/routes/p/strom/+server';
import { GET as versammlungsstrom } from '../../src/routes/versammlungen/[id=kennung]/strom/+server';
import { GET as abendstrom } from '../../src/routes/tage/[id=kennung]/strom/+server';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Leitungsperson Prüflauf' });

const NAMEN = ['Zenobia Probst', 'Yorick Musterli', 'Xaveria Beispiel', 'Wunibald Testfall'];
const ANTRAG = 'Der Gartensitzplatz wird Whg 4 zur ausschliesslichen Nutzung zugewiesen.';
const NUTZUNGSRECHT = 'k-nutzungsrecht-zuteilung';
const WERTQUOTEN = 'k-wertquoten-aendern';

let zaehler = 0;

/** Vier Parteien zu je 250; `da` nennt, wer von Hand als anwesend erfasst wird. */
async function versammlung({ knoten = NUTZUNGSRECHT, da = [0, 1, 2, 3], eroeffnen = true } = {}) {
	const nr = ++zaehler;
	const datum = new Date(Date.UTC(2028, 2, nr)).toISOString().slice(0, 10);
	const g = await erstelleGemeinschaft(h(), {
		name: `Zugang und Saal ${nr}`,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null,
		proxyByAccess: true,
		proxyByAccessSource: 'Art. 26 Reglement'
	});
	const parteien: string[] = [];
	for (const [i, displayName] of NAMEN.entries()) {
		const e = await erstelleEinheit(h(), {
			stwegId: g.id, kind: 'unit', label: `Whg ${i + 1}`, quotas: { stamm: 250 }, countsAsHead: true
		});
		const p = await erstelleEigentuemer(h(), {
			stwegId: g.id, kind: 'natural', displayName, isCommunity: false, representativeName: null
		});
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id, datum, uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
	});
	const t = await erstelleTraktandum(h(), {
		meetingId: v.id, titel: 'Sondernutzung am Gartensitzplatz', art: 'abstimmung', antragswortlaut: ANTRAG, antragstellerart: 'bewirtschaftung'
	});
	const zweites = await erstelleTraktandum(h(), {
		meetingId: v.id, titel: 'Hausordnung', art: 'abstimmung', antragswortlaut: 'Die Ruhezeit beginnt um 22 Uhr.', antragstellerart: 'bewirtschaftung'
	});
	const erfordernis = waehleErfordernis(holeRegelwerk(), knoten).ergebnis;
	if (!erfordernis) throw new Error(`Knoten ${knoten} ohne Erfordernis`);
	await haltErfordernisAmTraktandumFest(h(), v.id, t.id, erfordernis);
	const tag = await erstelleVersammlungstag(h(), {
		bezeichnung: `Abend ${nr}`, datum, uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich'
	});
	await nimmInTagAuf(h(), tag.id, v.id, 1);
	await gibVersammlungFrei(h(), v.id);
	if (eroeffnen) {
		await eroeffneVersammlung(h(), v.id);
		for (const i of da) await bestaetigeAnwesenheit(h(), v.id, parteien[i], 'von_hand');
		await stelleAufTraktandum(h(), v.id, t.id);
	}
	return { versammlung: v.id, tag: tag.id, traktandum: t.id, zweites: zweites.id, parteien };
}
type Lage = Awaited<ReturnType<typeof versammlung>>;

function kekse(start: Record<string, string> = {}) {
	const werte = new Map(Object.entries(start));
	return {
		werte,
		get: (n: string) => werte.get(n),
		set: (n: string, w: string) => void werte.set(n, w),
		delete: (n: string) => void werte.delete(n)
	};
}

async function telefon(s: Lage, i: number): Promise<string> {
	const a = await gibCodeAus(h(), s.versammlung, s.parteien[i]);
	const e = await loeseCodeEin(a.code);
	if (!e.merkmal) throw new Error(e.grund);
	return e.merkmal;
}

const seite = (merkmal: string) =>
	zLoad({ cookies: kekse({ [ZUGANGS_COOKIE]: merkmal }), url: new URL('http://pruefung.example/z') } as never) as Promise<
		Record<string, never>
	>;

/** Die erste Nachricht eines Stroms, im Wortlaut. */
async function ersteNachricht(antwort: Response): Promise<string> {
	const leser = antwort.body!.getReader();
	const text = new TextDecoder().decode((await leser.read()).value);
	await leser.cancel();
	expect(text).toMatch(/^data: /);
	return text;
}

const amTelefon = async (merkmal: string) =>
	ersteNachricht((await telefonstrom({ cookies: kekse({ [ZUGANGS_COOKIE]: merkmal }) } as never)) as Response);

/** Alles, was an Wand und Ströme geht, je mit dem Namen des Wegs. */
async function anDerWand(s: Lage): Promise<[string, string][]> {
	const code = await erneuereAnzeigecode(h(), s.versammlung);
	const sitzung = (await legeSitzungAn({
		id: benutzer, operatorId: betreiber, username: 'saal', displayName: 'saal', role: 'chair' as const
	}))!.sitzungsmerkmal;
	const wer = { cookies: kekse({ [SITZUNGS_COOKIE]: sitzung }), locals: { benutzer: (await sitzungAufloesen(sitzung))! } };
	const wand = { cookies: kekse({ [ANZEIGE_COOKIE]: code }) };
	return [
		['Leinwand, Strom', await ersteNachricht((await leinwandstrom(wand as never)) as Response)],
		['Leinwand, Seite', JSON.stringify(await pLoad(wand as never))],
		['Versammlung, Strom', await ersteNachricht((await versammlungsstrom({ ...wer, params: { id: s.versammlung } } as never)) as Response)],
		['Abend, Strom', await ersteNachricht((await abendstrom({ ...wer, params: { id: s.tag } } as never)) as Response)]
	];
}

async function stimmen(s: Lage, wahlen: Record<number, 'yes' | 'no'>) {
	await gibStimmenAb(
		h(),
		s.versammlung,
		Object.entries(wahlen).map(([i, wahl]) => ({ parteiId: s.parteien[Number(i)], wahl })),
		true,
		'Prüflauf: von der Sitzungsleitung erfasst'
	);
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Zugang und Saal');
	benutzer = await pruefbenutzer(betreiber, 'saal');
	await admin`UPDATE app_user SET oidc_subject = ${benutzer} WHERE id = ${benutzer}`;
});
afterAll(verbindungenSchliessen);

describe('Ergebnis an Wand und Telefon', () => {
	const vorab = (s: Lage) =>
		vermerkeVorabZustimmung(h(), s.versammlung, s.traktandum, s.parteien[3], 'Brief vom 1. März 2028');
	const formen: [string, string, RegExp, (s: Lage) => Promise<void>][] = [
		['Zustimmung fehlt', NUTZUNGSRECHT, /Zustimmung einer betroffenen Person fehlt/, async (s) => {
			await oeffneAbstimmung(h(), s.versammlung, s.traktandum);
			await stimmen(s, { 0: 'yes', 1: 'yes', 2: 'yes' });
		}],
		['Nein im Saal nach einem Ja vorab', NUTZUNGSRECHT, /Zustimmung einer betroffenen Person fehlt/, async (s) => {
			await vorab(s);
			await oeffneAbstimmung(h(), s.versammlung, s.traktandum);
			await stimmen(s, { 0: 'yes', 1: 'yes', 2: 'yes', 3: 'no' });
		}],
		['Nein im Ausstand nach einem Ja vorab', NUTZUNGSRECHT, /Zustimmung einer betroffenen Person fehlt/, async (s) => {
			await vorab(s);
			await erklaereAusstand(h(), s.versammlung, s.traktandum, s.parteien[3], 'Die Verkleinerung wird entschädigt.');
			await oeffneAbstimmung(h(), s.versammlung, s.traktandum);
			await erfasseVeto(h(), s.versammlung, s.traktandum, s.parteien[3], { entscheid: 'nein', weg: 'leitung', erfasstDurch: 'Leitung' });
			await stimmen(s, { 0: 'yes', 1: 'yes', 2: 'yes' });
		}],
		['Genehmigt, Unterschrift steht aus', WERTQUOTEN, /Angenommen \(Genehmigung\)/, async (s) => {
			await oeffneAbstimmung(h(), s.versammlung, s.traktandum);
			await stimmen(s, { 0: 'yes', 1: 'yes', 2: 'yes', 3: 'yes' });
		}]
	];

	it.each(formen)('%s: kein Name', async (_form, knoten, satz, ablauf) => {
		const s = await versammlung({ knoten });
		await trageBetroffeneEin(h(), s.versammlung, s.traktandum, [s.parteien[3]]);
		await ablauf(s);
		await schliesseAbstimmung(h(), s.versammlung);

		const wege = await anDerWand(s);
		// Gegenhälfte: Das Ergebnis steht wirklich in der Nachricht.
		for (const [weg, inhalt] of wege) expect(inhalt, weg).toMatch(satz);

		const merkmal = await telefon(s, 0);
		const daten = await seite(merkmal);
		expect(JSON.stringify(daten.ergebnis)).toMatch(satz);
		wege.push(['Telefon, Strom', await amTelefon(merkmal)]);
		wege.push(['Telefon, Ergebnis', JSON.stringify([daten.ergebnis, daten.verlauf, daten.dreischritt])]);
		for (const [weg, inhalt] of wege) {
			for (const name of NAMEN) expect(inhalt, weg).not.toContain(name);
			expect(inhalt, weg).not.toMatch(/Nein gesagt|nicht zugestimmt/);
		}
	}, 40_000);
});

describe('Die offene Frage nur für Anwesende', () => {
	it.each(['nie angemeldet', 'wartet', 'abgelehnt'])('%s: weder Seite noch Strom', async (lage) => {
		const s = await versammlung({ da: [0, 1] });
		const merkmal = await telefon(s, 2);
		if (lage !== 'nie angemeldet') {
			await zAktionen.anmelden({ cookies: kekse({ [ZUGANGS_COOKIE]: merkmal }) } as never);
		}
		if (lage === 'abgelehnt') await lehneAnmeldungAb(h(), s.versammlung, s.parteien[2]);
		await trageBetroffeneEin(h(), s.versammlung, s.traktandum, [s.parteien[3]]);
		await oeffneAbstimmung(h(), s.versammlung, s.traktandum);

		const daten = await seite(merkmal);
		expect(daten.zustand).not.toBe('anwesend');
		expect(daten.abstimmung).toBeNull();
		expect(JSON.stringify(daten)).not.toContain(ANTRAG);
		// Ablauf und Beschlüsse bleiben sichtbar (Produktentscheid 30.12.2026).
		expect((daten.dreischritt as { jetzt: { titel: string } }).jetzt.titel).toBe('Sondernutzung am Gartensitzplatz');

		const strom = await amTelefon(merkmal);
		expect(strom).not.toContain(ANTRAG);
		expect(strom).not.toContain('Gartensitzplatz');
	}, 30_000);

	it('Gegenhälfte: Anwesende bekommen die Frage, und der Strom meldet den Durchgang', async () => {
		const s = await versammlung();
		const merkmal = await telefon(s, 0);
		await trageBetroffeneEin(h(), s.versammlung, s.traktandum, [s.parteien[3]]);
		const d = await oeffneAbstimmung(h(), s.versammlung, s.traktandum);
		const daten = await seite(merkmal);
		expect((daten.abstimmung as { frage: string }).frage).toBe(ANTRAG);
		expect(JSON.parse((await amTelefon(merkmal)).replace(/^data: /, ''))).toEqual({
			zustand: 'laufend',
			pause: null,
			abstimmung: { durchgangId: d.id, zustand: 'offen' }
		});
	}, 30_000);
});

describe('Weisungen während der Abstimmung', () => {
	it('das Traktandum in Abstimmung behält seine Weisung, die übrigen lassen sich ändern', async () => {
		const s = await versammlung({ da: [0, 1] });
		await trageBetroffeneEin(h(), s.versammlung, s.traktandum, [s.parteien[3]]);
		const v = await erklaere(betreiber, s.versammlung, s.parteien[2], {
			bevollmaechtigtName: 'Quirin Drittmann', weisungen: [{ traktandumId: s.traktandum, wahl: 'ja' }]
		}, null);
		await oeffneAbstimmung(h(), s.versammlung, s.traktandum);
		const lage = await erhebeLage(betreiber, s.versammlung, s.parteien[2], null);
		expect(lage.weisungen.find((w) => w.traktandumId === s.traktandum)).toMatchObject({ wortlaut: '', wahl: 'ja', inAbstimmung: true });
		// Das Formular schickt dazu nichts, und eine eingeschleuste Angabe zählt nicht.
		await setzeWeisungen(betreiber, s.versammlung, s.parteien[2], [
			{ traktandumId: s.zweites, wahl: 'nein' },
			{ traktandumId: s.traktandum, wahl: 'nein' }
		], null);
		expect(new Map((await holeEmpfehlungen(betreiber, v.id)).map((e) => [e.traktandumId, e.wahl]))).toEqual(
			new Map([[s.traktandum, 'ja'], [s.zweites, 'nein']])
		);
		await setzeWeisungen(betreiber, s.versammlung, s.parteien[2], [{ traktandumId: s.traktandum.toUpperCase(), wahl: 'nein' }], null);
		await expect(
			setzeWeisungen(betreiber, s.versammlung, s.parteien[2], [{ traktandumId: s.traktandum.replaceAll('-', ''), wahl: 'nein' }], null)
		).rejects.toMatchObject({ kennung: 'kein_antrag' });
		await setzeWeisungen(betreiber, s.versammlung, s.parteien[2], [], null);
		expect(await holeEmpfehlungen(betreiber, v.id)).toEqual([{ traktandumId: s.traktandum, wahl: 'ja', wortlaut: ANTRAG }]);

		// Die Meldung sagt, was dort gilt, und das Formular nennt das Traktandum als unberührt.
		const merkmal = await telefon(s, 2);
		const speichere = async (felder: Record<string, string>) =>
			((await zAktionen.weisungen({
				cookies: kekse({ [ZUGANGS_COOKIE]: merkmal }),
				request: new Request('http://pruefung.example/z?/weisungen', { method: 'POST', body: new URLSearchParams(felder) })
			} as never)) as { hinweis: string }).hinweis;
		const bleibt = { [`weisung:${s.traktandum}`]: 'bleibt' };
		expect(await speichere(bleibt)).toMatch(/übrigen Weisungen sind zurückgenommen.*gerade abgestimmt.*bisherige Weisung/);
		// Geladen während der Abstimmung, gespeichert danach: Die Weisung bleibt trotzdem.
		await schliesseAbstimmung(h(), s.versammlung);
		expect(await speichere(bleibt)).toBe('Die übrigen Weisungen sind zurückgenommen.');
		await speichere({ ...bleibt, [`weisung:${s.zweites}`]: 'ja' });
		expect((await holeEmpfehlungen(betreiber, v.id)).map((e) => e.traktandumId).sort()).toEqual([s.traktandum, s.zweites].sort());
	}, 30_000);
});

describe('Vermerke der Leitung bleiben bei der Leitung', () => {
	it('Vollmacht: das Telefon bekommt Name und Zustand', async () => {
		const s = await versammlung({ da: [0] });
		const moment = await holeParteien(betreiber, s.versammlung);
		const von = (i: number) => moment.find((m) => m.parteiId === s.parteien[i])!.id;
		await erfasseVollmacht(h(), s.versammlung, {
			vertreteneId: von(2), bevollmaechtigtId: von(0), bemerkung: 'Interner Vermerk: Blatt unleserlich'
		});
		const daten = await seite(await telefon(s, 2));
		expect((daten.selbstvollmacht as { eigene: unknown }).eigene).toEqual({
			bevollmaechtigtName: NAMEN[0], zustand: 'erfasst'
		});
		expect(JSON.stringify(daten)).not.toMatch(/unleserlich|Leitungsperson/);
	}, 30_000);

	it('Veto: das Telefon erfährt, dass ein Vermerk besteht, nicht seinen Wortlaut', async () => {
		const s = await versammlung();
		await trageBetroffeneEin(h(), s.versammlung, s.traktandum, [s.parteien[3]]);
		await vermerkeVorabZustimmung(h(), s.versammlung, s.traktandum, s.parteien[3], 'Mündlich bestätigt, Brief fehlt');
		await erklaereAusstand(h(), s.versammlung, s.traktandum, s.parteien[3], 'Entschädigung');
		await oeffneAbstimmung(h(), s.versammlung, s.traktandum);
		await erfasseVeto(h(), s.versammlung, s.traktandum, s.parteien[3], { entscheid: 'ja', weg: 'leitung', erfasstDurch: 'Leitungsperson Prüflauf' });
		const daten = await seite(await telefon(s, 3));
		const [block] = (daten.abstimmung as { parteien: { veto: unknown }[] }).parteien;
		expect(block.veto).toEqual({ vorab: true, entscheid: 'ja', weg: 'leitung', durchVertretung: false });
		expect(JSON.stringify(daten)).not.toMatch(/Brief fehlt|Leitungsperson/);
	}, 30_000);
});

describe('Vollmacht über den Zugang', () => {
	it('die Absage nennt keine anderen Personen', async () => {
		const s = await versammlung({ eroeffnen: false });
		const moment = await holeParteien(betreiber, s.versammlung);
		const von = (i: number) => moment.find((m) => m.parteiId === s.parteien[i])!.id;
		await erfasseVollmacht(h(), s.versammlung, { vertreteneId: von(1), bevollmaechtigtName: 'Quirin Drittmann' });

		const versuch = erklaere(betreiber, s.versammlung, s.parteien[0], { bevollmaechtigtId: von(1) }, null);
		await expect(versuch).rejects.toMatchObject({ kennung: 'selbst_vertreten' });
		const meldung = await versuch.catch((e: Error) => e.message);
		for (const name of [...NAMEN, 'Quirin', 'Drittmann']) expect(meldung).not.toContain(name);

		// Die Leitung sieht weiter, wer im Weg steht.
		await expect(
			erfasseVollmacht(h(), s.versammlung, { vertreteneId: von(0), bevollmaechtigtId: von(1) })
		).rejects.toThrow(/Yorick Musterli wird selbst durch Quirin Drittmann vertreten/);
	}, 30_000);
});

describe('Bestätigt, aber die Anwesenheit nicht nachgeführt', () => {
	it('die Karte der bevollmächtigten Person nochmals einlesen zieht nach, von Hand erfassen beendet', async () => {
		const s = await versammlung({ da: [0] });
		const moment = await holeParteien(betreiber, s.versammlung);
		const von = (i: number) => moment.find((m) => m.parteiId === s.parteien[i])!.id;
		const v = await erfasseVollmacht(h(), s.versammlung, { vertreteneId: von(2), bevollmaechtigtId: von(0) });
		await vermerkeVorlage(h(), s.versammlung, v.id);
		const b = await bestaetigeVollmacht(h(), s.versammlung, v.id);
		expect(nichtNachgefuehrtSatz(b)).toMatch(/lesen Sie die Zugangskarte von Zenobia Probst nochmals ein und erfassen Sie sie erneut/);
		// Am gemeinsamen Abend erfasst schon das Einlesen.
		expect(nichtNachgefuehrtSatz(b, true)).toMatch(/nochmals ein\. Dann gilt auch Xaveria Beispiel als anwesend/);
		expect(nichtNachgefuehrtSatz(b)).toMatch(/Erfassen Sie Xaveria Beispiel nicht von Hand/);

		const da = async () => (await holeUebersicht(betreiber, s.versammlung))!.anzahlAnwesend;
		const zustand = async () => (await holeVollmachten(betreiber, s.versammlung)).find((x) => x.id === v.id)!.zustand;
		expect(await da()).toBe(1);
		await bestaetigeAnwesenheit(h(), s.versammlung, s.parteien[0], 'gescannt');
		expect(await da()).toBe(2);
		expect(await zustand()).toBe('bestaetigt');
		await bestaetigeAnwesenheit(h(), s.versammlung, s.parteien[2], 'von_hand');
		expect(await zustand()).not.toBe('bestaetigt');
	}, 30_000);
});

describe('Ein Name ist eine Zeile', () => {
	const umbrueche = [['Zeilenumbruch', '\n'], ['Wagenrücklauf', '\r'], ['Tabulator', '\t'], ['U+2028', '\u2028'], ['U+2029', '\u2029'], ['U+0085', '\u0085']];

	it.each(umbrueche)('%s wird an jedem Eingang abgewiesen', async (_wie, zeichen) => {
		const s = await versammlung({ da: [0] });
		const name = `Ulf Probe${zeichen}19:04 Uhr`;
		const merkmal = await holeOderErzeugeSaalmerkmal(betreiber, s.versammlung);
		const abgewiesen = { kennung: 'name_ungueltig' };
		await expect(meldeUeberSaal(merkmal, name)).rejects.toMatchObject(abgewiesen);
		await expect(
			erklaere(betreiber, s.versammlung, s.parteien[2], { bevollmaechtigtName: name }, null)
		).rejects.toMatchObject(abgewiesen);
		await expect(
			lasseDurchDritteEin(h(), s.versammlung, { bevollmaechtigtName: name, vertritt: [s.parteien[2]] } as never)
		).rejects.toMatchObject(abgewiesen);
		// Und an der Anwendung vorbei weist ihn die Datenbank ab.
		await expect(admin`SELECT saaleinstieg_melden(${merkmal}, ${name}, NULL)`).rejects.toMatchObject({ code: '23514' });
		await expect(admin`
			INSERT INTO proxy (operator_id, meeting_id, represented_id, holder_name)
			SELECT operator_id, meeting_id, id, ${name} FROM snapshot_party WHERE meeting_id = ${s.versammlung} AND party_id = ${s.parteien[2]}
		`).rejects.toMatchObject({ constraint_name: 'proxy_name_einzeilig' });
	}, 30_000);
});

describe('Wechsel des Zugangs an einem angemeldeten Gerät', () => {
	async function posten(k: ReturnType<typeof kekse>, aktion: 'karte' | 'bleiben' | 'einloesen', koerper = '') {
		try {
			const wert = await (zAktionen as unknown as Record<string, (e: unknown) => unknown>)[aktion]({
				cookies: k,
				request: new Request(`http://pruefung.example/z?/${aktion}`, {
					method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: koerper
				}),
				url: new URL('http://pruefung.example/z')
			});
			return { wert };
		} catch (fehler) {
			if (isRedirect(fehler)) return { ziel: fehler.location };
			throw fehler;
		}
	}
	async function zweiKarten() {
		const [a, b] = [await versammlung({ da: [] }), await versammlung({ da: [] })];
		const karte = async (s: Lage, i: number) =>
			(await erzeugeZugaenge(h(), s.versammlung)).find((z) => z.partyId === s.parteien[i])!.code;
		const [codeA, codeB] = [await karte(a, 0), await karte(b, 1)];
		const k = kekse({ [KARTENSCANKEKS]: codeA });
		// Beim Ankommen genügt der Anstoss, ohne Tipp (Entscheid 24.08.2026).
		expect(await posten(k, 'karte', 'auto=1')).toEqual({ ziel: '/z' });
		return { a, b, codeA, codeB, k, partei: async () => (await loeseSitzungAuf(k.get(ZUGANGS_COOKIE)!)).parteiId };
	}

	it.each([['der Anstoss der Seite', 'auto=1'], ['ein Formular ohne Bestätigung', '']])(
		'%s wechselt nicht',
		async (_wie, koerper) => {
			const { a, codeB, k, partei } = await zweiKarten();
			k.set(KARTENSCANKEKS, codeB);
			expect(await posten(k, 'karte', koerper)).toEqual({ wert: { tippen: true, wechsel: true } });
			expect(await partei()).toBe(a.parteien[0]);
			// Die Seite sagt, wer hier angemeldet ist, und nennt die andere Karte nicht.
			const daten = (await zLoad({ cookies: k, url: new URL('http://pruefung.example/z') } as never)) as Record<string, unknown>;
			expect(daten).toMatchObject({ kartewartet: true, angemeldetAls: NAMEN[0] });
			expect(JSON.stringify(daten)).not.toContain(NAMEN[1]);
		},
		30_000
	);

	it('bestätigt wechselt, und der Rückweg zur ersten Karte geht', async () => {
		const { a, b, codeA, codeB, k, partei } = await zweiKarten();
		k.set(KARTENSCANKEKS, codeB);
		expect(await posten(k, 'karte', 'wechsel=1')).toEqual({ ziel: '/z' });
		expect(await partei()).toBe(b.parteien[1]);
		k.set(KARTENSCANKEKS, codeA);
		expect(await posten(k, 'karte', 'wechsel=1')).toEqual({ ziel: '/z' });
		expect(await partei()).toBe(a.parteien[0]);
	}, 30_000);

	it('auch ein eingetippter Code gibt den bisherigen Zugang frei', async () => {
		const { b, codeA, codeB, k, partei } = await zweiKarten();
		expect(await posten(k, 'einloesen', new URLSearchParams({ code: codeB }).toString())).toEqual({ ziel: '/z' });
		expect(await partei()).toBe(b.parteien[1]);
		expect((await loeseCodeEin(codeA)).gelungen).toBe(true);
	}, 30_000);

	it('eine Karte, die nicht greift, kostet die Anmeldung nicht', async () => {
		const { a, k, partei } = await zweiKarten();
		k.set(KARTENSCANKEKS, 'ABCDEFGHJKMNPQRSTWXY');
		expect(await posten(k, 'karte', 'wechsel=1')).toEqual({ ziel: '/z?stand=unbekannt' });
		expect(await partei()).toBe(a.parteien[0]);
	}, 30_000);

	it('nach Ablauf des Scans sagt die Seite, dass nicht gewechselt wurde', async () => {
		const { a, k, partei } = await zweiKarten();
		expect(await posten(k, 'karte', 'wechsel=1')).toEqual({ ziel: '/z?stand=abgelaufen' });
		expect(await partei()).toBe(a.parteien[0]);
		const daten = (await zLoad({ cookies: k, url: new URL('http://pruefung.example/z?stand=abgelaufen') } as never)) as { hinweis: string };
		expect(daten.hinweis).toMatch(/nicht gewechselt.*weiter angemeldet/);
	}, 30_000);

	it('«angemeldet bleiben» verwirft den Scan', async () => {
		const { a, codeB, k, partei } = await zweiKarten();
		k.set(KARTENSCANKEKS, codeB);
		expect(await posten(k, 'bleiben')).toEqual({ ziel: '/z' });
		expect(k.get(KARTENSCANKEKS)).toBeUndefined();
		expect(await partei()).toBe(a.parteien[0]);
	}, 30_000);

	it.each(['auto=1', '', 'wechsel=1'])('die eigene Karte nochmals gescannt bleibt angemeldet (%j)', async (koerper) => {
		const { a, codeA, k, partei } = await zweiKarten();
		k.set(KARTENSCANKEKS, codeA);
		expect(await posten(k, 'karte', koerper)).toEqual({ ziel: '/z' });
		expect(k.get(KARTENSCANKEKS)).toBeUndefined();
		expect(await partei()).toBe(a.parteien[0]);
	}, 30_000);
});
