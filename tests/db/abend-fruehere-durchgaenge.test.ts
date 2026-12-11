/**
 * Das Protokoll des gemeinsamen Abends: Rückzug nach einer konsultativen
 * Abstimmung (Erhebung N2), Rückkommen auf einen im Saal aufgenommenen Punkt
 * (N3) und die Zeile zum Weggang ohne Namen (N5), Kaskade
 * `2026-11-19-votum-pendenzen-kaskade.md`, K3 Block A.
 *
 * **Gemessen vor dem Bau (19.11.2026, HEAD `5c9ef040`):** Nach einer
 * konsultativen Abstimmung und dem Rückzug nannte das Abenddokument den
 * konsultativen Satz und nicht den Rückzug; ein Rückkommen auf einen im Saal
 * aufgenommenen Punkt hatte keine Zeile (`obenAn` endete an ihm und fiel
 * heraus).
 *
 * Erfundene Gemeinschaften und Namen.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung, schliesseVersammlung } from '#lib/server/versammlungen.js';
import { erstelleVersammlungstag, holeTafel, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import { erstelleGeschaeft } from '#lib/server/geschaeft.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import {
	holeTraktanden,
	nimmTraktandumAuf,
	setzeGewaehltesErfordernis,
	stelleRueckkommensantrag,
	ziehAntragZurueck
} from '#lib/server/traktanden.js';
import { bestaetigeAnwesenheit } from '#lib/server/anwesenheit.js';
import { setzeBeschlussvermerk, setzeProtokollnotiz } from '#lib/server/protokoll.js';
import { gibStimmenAb, haltBeschlussVonHandFest, oeffneAbstimmung, schliesseAbstimmung } from '#lib/server/abstimmung.js';
import { ohneNamenBeimWeggang, stelleAbendzusammenstellungZusammen } from '#lib/server/gemeinsamesprotokoll.js';
import { ermittleStand } from '#lib/server/versammlungsstand.js';
import { pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });
const TITEL = 'Ersatz der Pergola';
const NAMEN = ['Erika Beispiel', 'Hans Probe', 'Kurt Beispiel'];

beforeAll(async () => {
	betreiber = await pruefbetreiber('Messung Abend frühere Durchgänge');
	benutzer = await pruefbenutzer(betreiber, 'Prüflauf');
});
afterAll(verbindungenSchliessen);

async function haus(name: string, datum: string, tagId: string, stelle: number) {
	const g = await erstelleGemeinschaft(h(), {
		name,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null
	});
	const parteien: string[] = [];
	for (const [i, q] of [400, 300, 300].entries()) {
		const e = await erstelleEinheit(h(), { stwegId: g.id, kind: 'unit', label: `Whg ${i + 1}`, quotas: { stamm: q }, countsAsHead: true });
		const p = await erstelleEigentuemer(h(), { stwegId: g.id, kind: 'natural', displayName: NAMEN[i], isCommunity: false, representativeName: null });
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id, datum, uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
	});
	await nimmInTagAuf(h(), tagId, v.id, stelle);
	return { gemeinschaft: g.id, versammlung: v.id, parteien };
}

async function stimme(meetingId: string, id: string, parteien: string[], wahl: 'yes' | 'no', konsultativ = false) {
	await oeffneAbstimmung(h(), meetingId, id, { konsultativ });
	await gibStimmenAb(h(), meetingId, parteien.map((parteiId) => ({ parteiId, wahl })), true, 'Prüflauf: von der Sitzungsleitung erfasst');
	await schliesseAbstimmung(h(), meetingId);
}

/** Der Abend: zwei Häuser, ein gemeinsames Geschäft; in Haus A sind nur so viele da, wie `anwesendA` sagt. */
async function abend(name: string, datum: string, anwesendA = 3) {
	const tag = await erstelleVersammlungstag(h(), { bezeichnung: `${name}, Abend`, datum, uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich' });
	const a = await haus(`${name} A`, datum, tag.id, 0);
	const b = await haus(`${name} B`, datum, tag.id, 1);
	await erstelleGeschaeft(h(), tag.id, { titel: TITEL, antragswortlaut: 'Die Pergola wird ersetzt.', art: 'abstimmung', meetingIds: [a.versammlung, b.versammlung] });
	const grund: Record<string, string> = {};
	for (const x of [a, b]) {
		grund[x.versammlung] = (await holeTraktanden(betreiber, x.versammlung)).find((t) => t.knoten.titel === TITEL)!.knoten.id;
		await setzeGewaehltesErfordernis(h(), { meetingId: x.versammlung, stwegId: x.gemeinschaft }, grund[x.versammlung], 'k-verwaltung-gewoehnlich', null);
		await gibVersammlungFrei(h(), x.versammlung);
		await eroeffneVersammlung(h(), x.versammlung);
		const da = x === a ? x.parteien.slice(0, anwesendA) : x.parteien;
		for (const p of da) await bestaetigeAnwesenheit(h(), x.versammlung, p, 'von_hand');
	}
	const schliessen = async () => {
		for (const x of [a, b]) {
			await schliesseVersammlung(h(), x.versammlung);
			for (const t of await holeTraktanden(betreiber, x.versammlung)) {
				if (t.knoten.art !== 'abstimmung' || t.knoten.titel === TITEL || t.knoten.spontanart) continue;
				await setzeProtokollnotiz(h(), x.versammlung, t.knoten.id, 'Beschluss: angenommen, von Hand gezählt.');
				await setzeBeschlussvermerk(h(), x.versammlung, t.knoten.id, true);
			}
		}
	};
	const stand = async () => {
		const z = (await stelleAbendzusammenstellungZusammen(betreiber, tag.id, `${datum}T21:00:00.000Z`, 'Prüferin'))!;
		const summe = (await holeTafel(betreiber, tag.id)).reduce((n, x) => n + x.offeneTraktanden, 0);
		return { z, summe, punkt: z.text.slice(z.text.indexOf(`## 9 ${TITEL}`)) };
	};
	return { tag: tag.id, a, b, grund, schliessen, stand };
}

describe('N2: Rückzug nach einer konsultativen Abstimmung', () => {
	it('nennt den Rückzug und die konsultativen Zahlen wie im Hausprotokoll', async () => {
		const r = await abend('Pergolaweg 1', '2029-04-02', 1);
		const A = r.a.versammlung;
		await stimme(A, r.grund[A], r.a.parteien.slice(0, 1), 'yes', true);
		await ziehAntragZurueck(h(), A, r.grund[A], 'Kommt an die nächste Versammlung.');
		await stimme(r.b.versammlung, r.grund[r.b.versammlung], r.b.parteien, 'yes');
		await r.schliessen();
		const { z, summe, punkt } = await r.stand();
		const zeileA = punkt.slice(punkt.indexOf('Pergolaweg 1 A'), punkt.indexOf('Pergolaweg 1 B'));
		expect(zeileA).toContain('Der Antrag wurde nach der konsultativen Abstimmung zurückgezogen: Kommt an die nächste Versammlung.');
		expect(zeileA).toContain('Es wurde konsultativ abgestimmt, weil die Versammlung nicht beschlussfähig war');
		expect(zeileA).toContain('Verbindlich abgestimmt wurde nicht; ein Beschluss ist nicht gefasst worden.');
		expect(zeileA).not.toContain('Vor der Abstimmung zurückgezogen');
		expect(z.offeneErgebnisse).toBe(0);
		expect(summe).toBe(z.offeneErgebnisse);
	});

	it('ohne Rückzug bleibt es beim Satz der konsultativen Abstimmung (Gegenprobe)', async () => {
		const r = await abend('Pergolaweg 2', '2029-04-03', 1);
		const A = r.a.versammlung;
		await stimme(A, r.grund[A], r.a.parteien.slice(0, 1), 'yes', true);
		await stimme(r.b.versammlung, r.grund[r.b.versammlung], r.b.parteien, 'yes');
		await r.schliessen();
		const { punkt } = await r.stand();
		const zeileA = punkt.slice(punkt.indexOf('Pergolaweg 2 A'), punkt.indexOf('Pergolaweg 2 B'));
		expect(zeileA).not.toContain('zurückgezogen');
	});
});

describe('N3: Rückkommen auf einen im Saal aufgenommenen Punkt', () => {
	it('steht mit eigener Zeile unter dem Punkt', async () => {
		const r = await abend('Pergolaweg 3', '2029-04-04');
		const A = r.a.versammlung;
		const k = await nimmTraktandumAuf(h(), { meetingId: A, parentId: null, titel: 'Mitteilung zum Garten', art: 'kenntnisnahme', antragstellerart: 'gemeinschaft', betroffeneParteiIds: [] });
		await haltBeschlussVonHandFest(h(), A, k.id, {
			ergebnis: 'angenommen',
			zahlen: { erfassung: 'summen', koepfe: { ja: 3, nein: 0, enthaltung: 0 }, quoten: { ja: 1000, nein: 0, enthaltung: 0 } }
		});
		const rk = await stelleRueckkommensantrag(h(), A, k.id);
		await stimme(A, rk.id, r.a.parteien, 'no');
		for (const x of [r.a, r.b]) await stimme(x.versammlung, r.grund[x.versammlung], x.parteien, 'yes');
		await r.schliessen();
		const { z, summe } = await r.stand();
		const abschnitt = z.text.slice(z.text.indexOf('Im Saal aufgenommen, Pergolaweg 3 A')).split('\n## ')[0];
		const nr = (await holeTraktanden(betreiber, A)).find((t) => t.knoten.id === rk.id)!.nummer;
		expect(abschnitt).toContain(`### ${nr} Rückkommen auf`);
		expect(abschnitt).toMatch(/Abgelehnt/);
		expect(summe).toBe(z.offeneErgebnisse);
	});
});

describe('N5: Weggang ohne Namen', () => {
	it('ersetzt jeden Namen durch einen Platzhalter, denselben Namen durch denselben', () => {
		const [w] = ohneNamenBeimWeggang([
			{
				nummer: 1,
				handzaehlung: false,
				namen: ['Erika Beispiel', 'Hans Probe'],
				nurDurchLeitung: [{ name: 'Hans Probe', vertreter: 'Kurt Beispiel', erfasstAm: '2029-04-04T19:10:00Z' }]
			}
		]);
		expect(JSON.stringify(w)).not.toMatch(/Erika|Hans|Kurt|19:10/);
		expect(w.namen).toEqual(['#1', '#2']);
		expect(w.nurDurchLeitung).toEqual([{ name: '#2', vertreter: '' }]);
	});
});

describe('N10: Rückzug an einem nicht aufgerufenen Traktandum', () => {
	it('ändert die Marke des Stroms, obwohl das aufgerufene Traktandum nicht zurückgezogen ist', async () => {
		const r = await abend('Pergolaweg 4', '2029-04-05');
		const A = r.a.versammlung;
		const vorher = await ermittleStand(betreiber, A);
		expect(vorher?.letzterRueckzugAm).toBeNull();
		await ziehAntragZurueck(h(), A, r.grund[A], 'Kommt an die nächste Versammlung.');
		const nachher = await ermittleStand(betreiber, A);
		// Aufgerufen ist nichts; die alte Marke bliebe leer, die neue nicht.
		expect(nachher?.zurueckgezogenAm).toBeNull();
		expect(nachher?.letzterRueckzugAm).toMatch(/^\d{4}-\d{2}-\d{2}T/);
	});
});
