/**
 * Aufrufen und Festhalten (31.12.2026): Was eine Unterlage im Verlauf vermerkt, und
 * woher eine Meldung kommt.
 *
 * Geprüft wird an den Routen selbst, mit den Kopfzeilen, die ein Browser schickt.
 * Dass Browser sie so schicken, ist gemessen (`src/lib/server/eigenerabruf.ts`).
 */
import { createHash, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, holeEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung, schliesseVersammlung, stelleAufTraktandum } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import { wechsleBetriebsart } from '#lib/domain/versammlung.js';
import { nimmFreigabeZurueck } from '#lib/domain/freigabe.js';
import { setzeReglementspruefungZurueck } from '#lib/domain/reglement.js';
import { pruefeBegruendung as begruendungZumMehr, setzeErfordernis } from '#lib/domain/entscheidbaum.js';
import { bestaetigeAnwesenheit, erfasseVerlassenDerVersammlung, lehneAnmeldungAb } from '#lib/server/anwesenheit.js';
import { erklaereAusstand } from '#lib/server/ausstand.js';
import { weiseVollmachtZurueck, widerrufeVollmacht } from '#lib/server/vollmacht.js';
import { widerrufeGeraet } from '#lib/server/geraete.js';
import { nimmAbgabeZurueck } from '#lib/server/abgabe.js';
import { legeKontoAn } from '#lib/server/benutzer.js';
import { anmelden, SITZUNGS_COOKIE } from '#lib/server/auth.js';
import { actions as saalgeraete } from '../../src/routes/betreiber/saalgeraete/+page.server';
import { vermerkeVorabZustimmung } from '#lib/server/betroffene.js';
import { alsGeraetecode, erzeugeGeraeteschluessel } from '#lib/server/saalgeraet.js';
import { erstelleTraktandum, setzeGewaehltesErfordernis, ziehAntragZurueck } from '#lib/server/traktanden.js';
import { gibStimmenAb, oeffneAbstimmung, schliesseAbstimmung } from '#lib/server/abstimmung.js';
import { erzeugeProtokollentwurf, halteFassungFest } from '#lib/server/protokoll.js';
import { holeSiegel, versiegle } from '#lib/server/siegel.js';
import { beschriftung } from '#lib/domain/verlauf.js';
import { holeUebersicht } from '#lib/server/uebersicht.js';
import { erstellePerson } from '#lib/server/personen.js';
import type { Manifest } from '#lib/domain/siegel.js';
import * as einladung from '../../src/routes/versammlungen/[id=kennung]/einladung.pdf/+server';
import * as traktandenliste from '../../src/routes/versammlungen/[id=kennung]/traktandenliste.pdf/+server';
import * as auswertung from '../../src/routes/versammlungen/[id=kennung]/auswertung.pdf/+server';
import * as docx from '../../src/routes/versammlungen/[id=kennung]/protokoll.docx/+server';
import * as odt from '../../src/routes/versammlungen/[id=kennung]/protokoll.odt/+server';
import * as protokollPdf from '../../src/routes/versammlungen/[id=kennung]/protokoll.pdf/+server';
import * as unterschriften from '../../src/routes/versammlungen/[id=kennung]/unterschriftenliste.pdf/+server';
import * as stimmzettel from '../../src/routes/versammlungen/[id=kennung]/stimmzettel.pdf/+server';
import * as auszaehlung from '../../src/routes/versammlungen/[id=kennung]/auszaehlung.xlsx/+server';
import * as abschlusspaket from '../../src/routes/versammlungen/[id=kennung]/abschlusspaket.zip/+server';
import * as stimmnachweis from '../../src/routes/versammlungen/[id=kennung]/stimmnachweis/[datei]/+server';
import { load as ladeBetreiber } from '../../src/routes/betreiber/+page.server';
import { load as ladePersonen } from '../../src/routes/personen/+page.server';
import { load as ladeVersammlungen } from '../../src/routes/versammlungen/+page.server';
import { load as ladeEigentuemer } from '../../src/routes/gemeinschaften/[id=kennung]/eigentuemer/+page.server';
import { load as ladeQuorum } from '../../src/routes/quorum/+page.server';
import { load as ladeErfordernis } from '../../src/routes/versammlungen/[id=kennung]/traktanden/[traktandumId]/erfordernis/+page.server';
import { load as ladeZugaenge } from '../../src/routes/versammlungen/[id=kennung]/zugaenge/+page.server';
import { actions as person } from '../../src/routes/personen/[id=kennung]/+page.server';
import { actions as versammlungAktionen } from '../../src/routes/versammlungen/[id=kennung]/+page.server';
import { actions as eigentuemerzeile } from '../../src/routes/gemeinschaften/[id=kennung]/eigentuemer/[partei=kennung]/+page.server';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

async function haus(
	name: string,
	bis: 'entwurf' | 'freigegeben' | 'laufend' | 'geschlossen',
	/** Mit Wertquoten braucht es die Auszählmappe. */
	knoten = 'k-verwaltung-gewoehnlich'
) {
	const g = await erstelleGemeinschaft(h(), {
		name, quotaDenominator: 1000, headCountMode: 'per_owner', parkingCountsAsHead: false, parentStwegId: null
	});
	const parteien: string[] = [];
	for (const [i, wer] of ['Erika Beispiel', 'Hans Probe'].entries()) {
		const e = await erstelleEinheit(h(), { stwegId: g.id, kind: 'unit', label: `Whg ${i + 1}`, quotas: { stamm: 500 }, countsAsHead: true });
		const p = await erstelleEigentuemer(h(), { stwegId: g.id, kind: 'natural', displayName: wer, isCommunity: false, representativeName: null });
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id, datum: '2027-03-11', uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
	});
	const t = await erstelleTraktandum(h(), {
		meetingId: v.id, titel: 'Jahresrechnung', art: 'abstimmung', antragswortlaut: 'Die Rechnung wird genehmigt.', antragstellerart: 'bewirtschaftung'
	});
	await setzeGewaehltesErfordernis(h(), { meetingId: v.id, stwegId: g.id }, t.id, knoten, null);
	const lage = { gemeinschaft: g.id, versammlung: v.id, traktandum: t.id, parteien };
	if (bis === 'entwurf') return lage;
	await gibVersammlungFrei(h(), v.id);
	if (bis === 'freigegeben') return lage;
	await eroeffneVersammlung(h(), v.id);
	for (const p of parteien) await bestaetigeAnwesenheit(h(), v.id, p, 'von_hand');
	await stelleAufTraktandum(h(), v.id, t.id);
	await oeffneAbstimmung(h(), v.id, t.id);
	await gibStimmenAb(h(), v.id, parteien.map((parteiId) => ({ parteiId, wahl: 'yes' as const })), true, 'Prüflauf: von Hand erfasst');
	await schliesseAbstimmung(h(), v.id);
	if (bis === 'laufend') return lage;
	await schliesseVersammlung(h(), v.id);
	return lage;
}

function kekse() {
	const werte = new Map<string, string>();
	return {
		werte,
		get: (n: string) => werte.get(n),
		set: (n: string, w: string) => void werte.set(n, w),
		delete: (n: string) => void werte.delete(n)
	};
}

type Weg = (e: unknown) => Promise<Response>;
function anfrage(pfad: string, params: Record<string, string>, herkunft: string | null, mehr: Record<string, unknown> = {}) {
	const url = new URL(`https://votum.example${pfad}`);
	return {
		locals: { benutzer: { operatorId: betreiber, id: benutzer, displayName: 'Prüflauf', role: 'admin', username: 'x' } },
		params,
		url,
		cookies: kekse(),
		request: new Request(url, { headers: herkunft === null ? {} : { 'sec-fetch-site': herkunft } }),
		...mehr
	};
}
const eintraege = async (id: string) =>
	(await admin<{ n: number }[]>`SELECT count(*)::int AS n FROM audit_entry WHERE subject_id = ${id}`)[0].n;

beforeAll(async () => {
	betreiber = await pruefbetreiber('Abrufe und Meldungen');
	benutzer = await pruefbenutzer(betreiber, 'abrufleitung');
});
afterAll(verbindungenSchliessen);

describe('Eine Unterlage aufrufen', () => {
	const wege: [string, Weg][] = (
		[
			['einladung.pdf', einladung],
			['traktandenliste.pdf', traktandenliste],
			['auswertung.pdf', auswertung],
			['protokoll.docx', docx],
			['protokoll.odt', odt],
			['protokoll.pdf', protokollPdf],
			['unterschriftenliste.pdf', unterschriften],
			['stimmzettel.pdf', stimmzettel],
			['auszaehlung.xlsx', auszaehlung]
		] as const
	).map(([n, r]) => [n, r.GET as unknown as Weg]);

	let id: string;
	beforeAll(async () => {
		id = (await haus('Abrufweg 1', 'geschlossen', 'k-verwaltung-wichtig')).versammlung;
		await erzeugeProtokollentwurf(h(), id, 'Prüflauf');
	});

	it.each(wege)('%s kommt von überall, vermerkt wird nur der Abruf aus Votum', async (name, GET) => {
		for (const fremd of ['cross-site', 'same-site', 'none']) {
			const vorher = await eintraege(id);
			const antwort = await GET(anfrage(`/versammlungen/${id}/${name}`, { id }, fremd));
			expect(antwort.status).toBe(200);
			expect((await antwort.arrayBuffer()).byteLength).toBeGreaterThan(500);
			expect(await eintraege(id), fremd).toBe(vorher);
		}
		const vorher = await eintraege(id);
		await GET(anfrage(`/versammlungen/${id}/${name}`, { id }, 'same-origin'));
		expect(await eintraege(id)).toBeGreaterThan(vorher);
	});

	it('ohne die Kopfzeile, wie über http:// im Saal, wird vermerkt', async () => {
		const v = (await haus('Abrufweg 2', 'freigegeben')).versammlung;
		const vorher = await eintraege(v);
		await (einladung.GET as unknown as Weg)(anfrage(`/versammlungen/${v}/einladung.pdf`, { id: v }, null));
		expect(await eintraege(v)).toBe(vorher + 1);
	});
});

describe('Ein Stimmnachweis', () => {
	it('geht nur als Handlung hinaus, und jede steht im Verlauf', async () => {
		const { versammlung } = await haus('Blattweg 3', 'geschlossen');
		const s = await versiegle(h(), versammlung, '2027-03-11 21:30:00');
		const blatt = (JSON.parse(s.manifest) as Manifest).eintraege.find((e) => e.pfad.startsWith('stimmnachweis/'))!;
		const datei = blatt.pfad.replace('stimmnachweis/', '');
		expect('GET' in stimmnachweis).toBe(false);
		const vorher = await eintraege(versammlung);
		const antwort = await (stimmnachweis as unknown as { POST: Weg }).POST(
			anfrage(`/versammlungen/${versammlung}/stimmnachweis/${datei}`, { id: versammlung, datei }, 'same-origin')
		);
		expect(antwort.headers.get('content-type')).toBe('application/pdf');
		expect(await eintraege(versammlung)).toBe(vorher + 1);
	});
});

describe('Das Abschlusspaket', () => {
	const hole = (id: string, mehr: Record<string, unknown> = {}) =>
		(abschlusspaket as unknown as { POST: Weg }).POST(
			anfrage(`/versammlungen/${id}/abschlusspaket.zip`, { id }, 'same-origin', mehr)
		);
	const summe = (b: ArrayBuffer) => createHash('sha256').update(new Uint8Array(b)).digest('hex');
	let id: string;
	let gesiegelt: Awaited<ReturnType<typeof versiegle>>;
	beforeAll(async () => {
		id = (await haus('Paketweg 7', 'geschlossen')).versammlung;
		gesiegelt = await versiegle(h(), id, '2027-03-11 21:30:00');
	});

	it('geht nur als Handlung hinaus: ein blosser Aufruf hat keinen Weg', () => {
		expect('GET' in abschlusspaket).toBe(false);
		expect('POST' in abschlusspaket).toBe(true);
	});

	it('steht je Herunterladen einmal im Verlauf, mit Prüfsumme und ohne Namen, und bleibt nach zehnmal dasselbe', async () => {
		const vorher = await eintraege(id);
		for (let i = 0; i < 10; i++) {
			const antwort = await hole(id);
			expect(antwort.headers.get('content-type')).toBe('application/zip');
			expect(summe(await antwort.arrayBuffer())).toBe(gesiegelt.paketPruefsumme);
		}
		expect(await eintraege(id)).toBe(vorher + 10);
		const nachher = await holeSiegel(betreiber, id);
		expect([nachher?.siegel, nachher?.manifest, nachher?.paketPruefsumme]).toEqual([
			gesiegelt.siegel, gesiegelt.manifest, gesiegelt.paketPruefsumme
		]);
		const [zeile] = await admin<{ event_type: string; detail: unknown }[]>`
			SELECT event_type, detail FROM audit_entry WHERE subject_id = ${id} ORDER BY id DESC LIMIT 1`;
		expect(beschriftung(zeile.event_type)).toBe('Abschlusspaket heruntergeladen');
		expect(zeile.detail).toEqual({ pruefsumme: gesiegelt.paketPruefsumme });
	});

	it('kommt nicht, wenn sich der Eintrag nicht schreiben lässt', async () => {
		const vorher = await eintraege(id);
		// Ein Konto, das es nicht gibt: Der Fremdschlüssel weist den Eintrag ab.
		await expect(
			hole(id, { locals: { benutzer: { operatorId: betreiber, id: randomUUID(), displayName: 'Niemand', role: 'admin', username: 'x' } } })
		).rejects.toThrow();
		expect(await eintraege(id)).toBe(vorher);
	});

	it('hinterlässt keinen Eintrag, wenn es noch keines gibt', async () => {
		const offen = (await haus('Paketweg 8', 'geschlossen')).versammlung;
		const vorher = await eintraege(offen);
		await expect(hole(offen)).rejects.toMatchObject({ status: 404 });
		expect(await eintraege(offen)).toBe(vorher);
	});
});

describe('Der offene Punkt «Auswertung»', () => {
	it('bleibt, wenn sie nur während der Sitzung erzeugt wurde, und geht mit der nach dem Schluss', async () => {
		const { versammlung } = await haus('Zwischenweg 4', 'laufend');
		const hole = () => (auswertung.GET as unknown as Weg)(anfrage(`/versammlungen/${versammlung}/auswertung.pdf`, { id: versammlung }, 'same-origin'));
		const offen = async () =>
			(await holeUebersicht(betreiber, '2027-03-12')).punkte.some((p) => p.kennung === 'ohne_auswertung' && p.pfad.includes(versammlung));
		await hole();
		await schliesseVersammlung(h(), versammlung);
		expect(await offen()).toBe(true);
		await hole();
		expect(await offen()).toBe(false);
	});
});

describe('Eine Meldung nach dem Löschen', () => {
	const FREMD = 'Ihr Konto ist gesperrt, rufen Sie an';

	it('kommt auf keiner Seite aus der Adresse', async () => {
		const { gemeinschaft, versammlung } = await haus('Adressweg 5', 'freigegeben');
		const lade: [unknown, string, Record<string, string>][] = [
			[ladeBetreiber, `/betreiber?geloescht=`, {}],
			[ladePersonen, `/personen?geloescht=`, {}],
			[ladeVersammlungen, `/versammlungen?geloescht=`, {}],
			[ladeEigentuemer, `/gemeinschaften/${gemeinschaft}/eigentuemer?getilgt=`, { id: gemeinschaft }],
			[ladeZugaenge, `/versammlungen/${versammlung}/zugaenge?absage=`, { id: versammlung }]
		];
		for (const [load, pfad, params] of lade) {
			const daten = await (load as (e: unknown) => Promise<unknown>)(
				anfrage(pfad + encodeURIComponent(FREMD), params, 'cross-site', { parent: async () => ({}), depends: () => {} })
			);
			expect(JSON.stringify(daten), pfad).not.toContain('rufen Sie an');
		}
	});

	it('auch nicht als Absage aus dem Entscheidbaum', async () => {
		const { versammlung, traktandum } = await haus('Baumweg 8', 'entwurf');
		const t = encodeURIComponent(FREMD.replace(',', ''));
		const am = `/versammlungen/${versammlung}/traktanden/${traktandum}/erfordernis`;
		const params = { id: versammlung, traktandumId: traktandum };
		const wege: [unknown, string, Record<string, string>][] = [
			[ladeQuorum, `/quorum?ast=${t}`, {}],
			[ladeQuorum, `/quorum?ast=a-bauen&p=${t}`, {}],
			[ladeErfordernis, `${am}?ast=${t}`, params],
			[ladeErfordernis, `${am}?ast=a-bauen&p=${t}`, params]
		];
		for (const [load, pfad, p] of wege) {
			const ausgang = await (load as (e: unknown) => Promise<unknown>)(
				anfrage(pfad, p, 'cross-site', { parent: async () => ({}), depends: () => {} })
			).catch((f: unknown) => f);
			const text = JSON.stringify(ausgang);
			expect(text, pfad).toMatch(/Entscheidbaum/);
			expect(text, pfad).not.toContain('rufen Sie an');
		}
	});

	it('steht nach dem Löschen einmal da', async () => {
		const { gemeinschaft, versammlung, parteien } = await haus('Löschweg 6', 'entwurf');
		const frei = await erstellePerson(h(), { name: 'Rita Erfunden' } as never);
		const ohneEinheit = await erstelleEigentuemer(h(), { stwegId: gemeinschaft, kind: 'natural', displayName: 'Paul Erfunden', isCommunity: false, representativeName: null });
		void parteien;
		const faelle: [unknown, string, Record<string, string>, Record<string, string>, unknown, string][] = [
			[(person as Record<string, unknown>).entfernen, `/personen/${frei.id}`, { id: frei.id }, {}, ladePersonen, 'Rita Erfunden'],
			[(eigentuemerzeile as Record<string, unknown>).eigentuemerTilgen, `/x`, { id: gemeinschaft, partei: ohneEinheit.id }, { parteiId: ohneEinheit.id }, ladeEigentuemer, 'Paul Erfunden'],
			[(versammlungAktionen as Record<string, unknown>).loeschen, `/versammlungen/${versammlung}`, { id: versammlung }, { bestaetigt: 'ja' }, ladeVersammlungen, 'Löschweg 6']
		];
		for (const [tu, pfad, params, felder, load, erwartet] of faelle) {
			const cookies = kekse();
			const rumpf = new FormData();
			for (const [k, w] of Object.entries(felder)) rumpf.set(k, w);
			const e = anfrage(pfad, params, 'same-origin', { cookies });
			e.request = new Request(e.url, { method: 'POST', body: rumpf });
			const weiter = await (tu as Weg)(e).then(() => null, (f: { location?: string }) => f.location ?? Promise.reject(f));
			expect(weiter, erwartet).not.toContain('?');
			const seite = () =>
				(load as (e: unknown) => Promise<{ geloescht?: string; getilgt?: string }>)(
					anfrage(weiter as string, params, 'same-origin', { cookies, parent: async () => ({}), depends: () => {} })
				);
			const zuerst = await seite();
			expect(zuerst.geloescht ?? zuerst.getilgt).toContain(erwartet);
			const danach = await seite();
			expect(danach.geloescht ?? danach.getilgt ?? null).toBeNull();
		}
		expect((await holeEigentuemer(betreiber, gemeinschaft, 'alle')).map((p) => p.displayName)).not.toContain('Paul Erfunden');
	});
});

describe('Getippte Gründe', () => {
	it('haben höchstens 500 Zeichen, an jedem Weg', async () => {
		const lang = 'x'.repeat(501);
		const v = randomUUID();
		const wege: [string, () => unknown][] = [
			['Ausstand', () => erklaereAusstand(h(), v, v, v, lang)],
			['Rückzug', () => ziehAntragZurueck(h(), v, v, lang)],
			['Widerruf der Vollmacht', () => widerrufeVollmacht(h(), v, v, lang)],
			['Zurückweisen der Vollmacht', () => weiseVollmachtZurueck(h(), v, v, lang)],
			['Vorab-Zustimmung', () => vermerkeVorabZustimmung(h(), v, v, v, lang)],
			['Fassung', () => halteFassungFest(h(), v, 'festgehalten', lang)],
			['Saalgerät', () => widerrufeGeraet(h(), v, lang)],
			['Abgabe', () => nimmAbgabeZurueck(h(), v, lang)],
			['Verlassen', () => erfasseVerlassenDerVersammlung(h(), v, v, lang)],
			['Abweichendes Mehr', () => begruendungZumMehr(lang)],
			['Mehr ohne Baum', () => setzeErfordernis(holeRegelwerk(), 'einfaches_mehr', lang)],
			['Anmeldung abgelehnt', () => lehneAnmeldungAb(h(), v, v, lang)],
			['Reglementsprüfung', () => setzeReglementspruefungZurueck(v, lang)],
			['Betriebsart', () => wechsleBetriebsart({ id: v, zustand: 'entwurf', betriebsart: 'gefuehrt' } as never, 'einfach', lang)],
			['Freigabe', () => nimmFreigabeZurueck({ id: v, zustand: 'freigegeben' } as never, lang)]
		];
		for (const [name, tu] of wege)
			await expect((async () => tu())(), name).rejects.toMatchObject({ kennung: 'zu_lang' });
	});

	it('und die Datenbank nimmt auch auf anderem Weg keinen längeren an', async () => {
		const { versammlung, traktandum, parteien } = await haus('Grundweg 7', 'freigegeben');
		const setze = (grund: string) => admin`
			INSERT INTO recusal (id, operator_id, meeting_id, agenda_item_id, party_id, grund, erklaert_durch)
			VALUES (${randomUUID()}, ${betreiber}, ${versammlung}, ${traktandum}, ${parteien[0]}, ${grund}, 'Prüflauf')`;
		await expect(setze('x'.repeat(501))).rejects.toThrow(/recusal_grund_hoechstens/);
		await setze('ä'.repeat(500));
		const schranken = await admin<{ spalte: string }[]>`
			SELECT conrelid::regclass::text || '.' || (regexp_match(pg_get_constraintdef(oid), 'length\\((\\w+)\\) <= 500'))[1] AS spalte
			  FROM pg_constraint WHERE contype = 'c' AND pg_get_constraintdef(oid) ~ 'length\\(\\w+\\) <= 500\\D'
		`;
		expect(schranken.map((x) => x.spalte)).toEqual(expect.arrayContaining([
			'recusal.grund', 'agenda_item.withdrawn_reason', 'agenda_item.requirement_reason', 'proxy.ended_reason',
			'voting_round.tally_note', 'agenda_item_affected.vorab_vermerk', 'minutes_version.note',
			'handover_device.revoked_reason', 'meeting_handover.revoked_reason', 'attendance_event.note'
		]));
	});
});

describe('Ein Saalgerät eintragen', () => {
	it('verlangt eine bestätigte Sitzung', async () => {
		const konto = await legeKontoAn(h(), { username: `geraete-${randomUUID().slice(0, 8)}`, displayName: 'Vera Erfunden', rolle: 'admin', kennwort: 'grüner stuhl am tisch', wiederholung: 'grüner stuhl am tisch' });
		const an = await anmelden(konto.username, 'grüner stuhl am tisch');
		if (an.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		const locals = { benutzer: { operatorId: betreiber, id: konto.id, displayName: 'Vera Erfunden', role: 'admin', username: konto.username } };
		const cookies = kekse();
		cookies.set(SITZUNGS_COOKIE, an.sitzungsmerkmal);
		const tu = (aktion: string, felder: Record<string, string>) => {
			const rumpf = new FormData();
			for (const [k, w] of Object.entries(felder)) rumpf.set(k, w);
			return (saalgeraete as unknown as Record<string, (e: unknown) => Promise<{ data?: { feld?: string }; hinweis?: string }>>)[aktion]({
				locals, cookies, request: new Request('https://votum.example/betreiber/saalgeraete', { method: 'POST', body: rumpf })
			});
		};
		const code = alsGeraetecode(erzeugeGeraeteschluessel());
		expect((await tu('eintragen', { name: 'Notebook Saal', code })).data?.feld).toBe('bestaetigung');
		expect((await tu('ausweisen', { eigenes: 'falsch' })).data?.feld).toBe('bestaetigung');
		expect((await tu('ausweisen', { eigenes: 'grüner stuhl am tisch' })).hinweis).toMatch(/^Bestätigt/);
		expect((await tu('eintragen', { name: 'Notebook Saal', code })).hinweis).toMatch(/ist eingetragen/);
	});
});
