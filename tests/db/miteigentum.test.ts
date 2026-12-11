/**
 * Miteigentum als Art der Gemeinschaft (Entscheid 0066, Migration 199; K3,
 * Block A, N6).
 *
 * **Die Kette:** Art gespeichert → die Regel lädt mit ihr (`leseAnwesenheitsregeln`)
 * → eine mildere Regel der Ordnung ist speicherbar, beim Stockwerkeigentum nicht
 * → die Feststellung rechnet danach und hält ihre Grundlage fest → das Protokoll
 * nennt die Ordnung und nicht Art. 712p. Reisst sie in der Mitte, stellt Votum
 * die Halle wieder nach Stockwerkeigentum fest, und am Abend steht «nicht
 * beschlussfähig», wo ihre Ordnung beschliessen lässt.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bearbeiteGemeinschaft, erstelleGemeinschaft, holeGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { bestaetigeAnwesenheit } from '#lib/server/anwesenheit.js';
import { halteBeschlussfaehigkeitFest } from '#lib/server/beschlussfaehigkeit.js';
import { erstelleAnwesenheitsregel, holeAnwesenheitsregeln } from '#lib/server/reglement.js';
import { stelleEntwurfZusammen } from '#lib/server/protokoll.js';
import { erstelleTraktandum, setzeGewaehltesErfordernis } from '#lib/server/traktanden.js';
import { erfordernisseNachziehen } from '#lib/server/reglement.js';
import { gibStimmenAb, holeErgebnis, oeffneAbstimmung, schliesseAbstimmung } from '#lib/server/abstimmung.js';
import { holeLesarten, speichereLesarten } from '#lib/server/lesarten.js';
import { MITEIGENTUM_KOEPFE_PROTOKOLL, STOCKWERKEIGENTUM_GRUNDLAGE } from '#lib/domain/miteigentum.js';
import { MEHRHEIT_ALLER_SATZ, MITEIGENTUM_OHNE_ORDNUNG_SATZ } from '#lib/domain/beschlussfaehigkeit.js';
import type { GemeinschaftEingabe } from '#lib/domain/gemeinschaft.js';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;

function handelnder() {
	return { operatorId: betreiber, userId: benutzer, label: 'Prüflauf' };
}

const HALLE: GemeinschaftEingabe = {
	name: 'Erfundene Halle',
	quotaDenominator: 1000,
	headCountMode: 'per_owner',
	parkingCountsAsHead: true,
	parentStwegId: null,
	gemeinschaftsart: 'miteigentum'
};

/** Die Regel der Ordnung: die Hälfte der Miteigentümer, ohne Anteile und ohne «mindestens zwei». */
const ORDNUNG = {
	kopf: { zaehler: 1, nenner: 2, art: 'mindestens' as const },
	quoten: null,
	mindestens: 1,
	fundstelle: 'Art. 18 lit. d'
};

/**
 * Vier Miteigentümer, die Anteile ungleich (100, 100, 100, 700). Zwei mit
 * 200 von 1000 sind die Hälfte der Köpfe, aber nicht der Anteile: Art. 712p
 * lehnte ab, die Ordnung nicht.
 */
async function halle(
	name: string,
	datum: string,
	art: GemeinschaftEingabe['gemeinschaftsart'],
	quoten: number[] = [100, 100, 100, 700]
) {
	const g = await erstelleGemeinschaft(handelnder(), { ...HALLE, name, gemeinschaftsart: art });
	const parteien: string[] = [];
	for (const [i, quote] of quoten.entries()) {
		const e = await erstelleEinheit(handelnder(), {
			stwegId: g.id,
			kind: 'parking',
			label: `Platz ${i + 1}`,
			quotas: { stamm: quote },
			countsAsHead: true
		});
		const p = await erstelleEigentuemer(handelnder(), {
			stwegId: g.id,
			kind: 'natural',
			displayName: `Erfunden ${i + 1}`,
			isCommunity: false,
			representativeName: null
		});
		await ordneEigentumZu(handelnder(), e.id, p.id, '2020-01-01');
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(handelnder(), {
		stwegId: g.id,
		datum,
		uhrzeit: '19:00',
		ort: 'Prüfsaal',
		art: 'ordentlich',
		stufe: 'erste',
		betriebsart: 'gefuehrt'
	});
	return { gemeinschaft: g.id, versammlung: v.id, parteien };
}

async function eroeffnetMit(s: { versammlung: string; parteien: string[] }, anzahl: number) {
	await gibVersammlungFrei(handelnder(), s.versammlung);
	await eroeffneVersammlung(handelnder(), s.versammlung);
	for (const p of s.parteien.slice(0, anzahl)) {
		await bestaetigeAnwesenheit(handelnder(), s.versammlung, p, 'von_hand');
	}
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Miteigentum');
	benutzer = await pruefbenutzer(betreiber, 'miteigentumsleitung');
});

afterAll(verbindungenSchliessen);

describe('Die Art der Gemeinschaft', () => {
	it('wird gespeichert und bleibt ohne das Feld stehen', async () => {
		const g = await erstelleGemeinschaft(handelnder(), { ...HALLE, name: 'Erfundene Halle Art' });
		expect((await holeGemeinschaft(betreiber, g.id))?.gemeinschaftsart).toBe('miteigentum');
		const { gemeinschaftsart: _weg, ...ohneArt } = HALLE;
		await bearbeiteGemeinschaft(handelnder(), g.id, { ...ohneArt, name: 'Erfundene Halle Art 2' });
		expect((await holeGemeinschaft(betreiber, g.id))?.gemeinschaftsart).toBe('miteigentum');
	});

	it('ist ohne Angabe Stockwerkeigentum', async () => {
		const { gemeinschaftsart: _weg, ...ohneArt } = HALLE;
		const g = await erstelleGemeinschaft(handelnder(), { ...ohneArt, name: 'Erfundenes Haus Art' });
		expect((await holeGemeinschaft(betreiber, g.id))?.gemeinschaftsart).toBe('stockwerkeigentum');
	});

	it('nimmt in der Datenbank nur die zwei Werte', async () => {
		const g = await erstelleGemeinschaft(handelnder(), { ...HALLE, name: 'Erfundene Halle Schranke' });
		await expect(
			admin`UPDATE stweg SET gemeinschaftsart = 'erfunden' WHERE id = ${g.id}`
		).rejects.toThrow(/stweg_gemeinschaftsart_wert/);
	});
});

describe('Die Regel der Ordnung', () => {
	it('lädt bei Miteigentum ohne Eintrag je Stufe die Regel ohne Schwelle', async () => {
		const s = await halle('Erfundene Halle Laden', '2027-07-01', 'miteigentum');
		const regeln = await holeAnwesenheitsregeln(betreiber, s.gemeinschaft);
		expect(regeln.erste).toMatchObject({ miteigentum: true, ohneOrdnung: true });
		expect(regeln.zweite).toMatchObject({ miteigentum: true, ohneOrdnung: true });
	});

	it('ist bei Miteigentum milder speicherbar, beim Stockwerkeigentum nicht', async () => {
		const meg = await halle('Erfundene Halle Mild', '2027-07-02', 'miteigentum');
		await erstelleAnwesenheitsregel(handelnder(), meg.gemeinschaft, 'erste', ORDNUNG);
		const regeln = await holeAnwesenheitsregeln(betreiber, meg.gemeinschaft);
		expect(regeln.erste).toMatchObject({ mindestens: 1, quoten: null, miteigentum: true });
		expect(regeln.erste?.ohneOrdnung).toBeUndefined();

		// Zurück zum Stockwerkeigentum nur, wenn die mildere Regel weg ist.
		const { gemeinschaftsart: _a, ...ohneArt } = HALLE;
		await expect(
			bearbeiteGemeinschaft(handelnder(), meg.gemeinschaft, {
				...ohneArt,
				name: 'Erfundene Halle Mild',
				gemeinschaftsart: 'stockwerkeigentum'
			})
		).rejects.toMatchObject({ kennung: 'mildere_regel_beim_wechsel' });
		expect((await holeGemeinschaft(betreiber, meg.gemeinschaft))?.gemeinschaftsart).toBe('miteigentum');

		const haus = await halle('Erfundenes Haus Mild', '2027-07-03', 'stockwerkeigentum');
		await expect(
			erstelleAnwesenheitsregel(handelnder(), haus.gemeinschaft, 'erste', ORDNUNG)
		).rejects.toMatchObject({ kennung: 'erleichterung_unzulaessig' });
	});
});

describe('Die Feststellung im Miteigentum', () => {
	it('rechnet nach der Ordnung, hält «ordnung» fest und nennt im Protokoll die Ordnung', async () => {
		const s = await halle('Erfundene Halle Feststellung', '2027-07-04', 'miteigentum');
		await erstelleAnwesenheitsregel(handelnder(), s.gemeinschaft, 'erste', ORDNUNG);
		await eroeffnetMit(s, 2);

		const f = await halteBeschlussfaehigkeitFest(handelnder(), s.versammlung);
		expect(f).toMatchObject({ beschlussfaehig: true, grundlage: 'ordnung', fundstelle: 'Art. 18 lit. d' });

		const text = await stelleEntwurfZusammen(betreiber, s.versammlung, '2027-07-31', 'Prüflauf');
		expect(text).toContain('Art. 18 lit. d der Ordnung');
		// Die Beschlussfähigkeit senkt die Mehrheit aller nicht (Fachprüfung 19.11.2026, MF-5).
		expect(text).toContain(MEHRHEIT_ALLER_SATZ);
		expect(text).not.toMatch(/712p/);
		expect(text).not.toMatch(/Stockwerkeigentümer/);
	});

	it('stellt dieselbe Lage beim Stockwerkeigentum nicht beschlussfähig fest (Gegenprobe)', async () => {
		const s = await halle('Erfundenes Haus Feststellung', '2027-07-05', 'stockwerkeigentum');
		await eroeffnetMit(s, 2);
		const f = await halteBeschlussfaehigkeitFest(handelnder(), s.versammlung);
		expect(f).toMatchObject({ beschlussfaehig: false, grundlage: 'gesetz' });
	});

	it('stellt ohne Regel der Ordnung nicht «beschlussfähig» fest und nennt die Mehrheit aller', async () => {
		const s = await halle('Erfundene Halle ohne Ordnung', '2027-07-06', 'miteigentum');
		await eroeffnetMit(s, 1);

		const f = await halteBeschlussfaehigkeitFest(handelnder(), s.versammlung);
		expect(f).toMatchObject({ beschlussfaehig: true, grundlage: 'miteigentum', fundstelle: null });

		const text = await stelleEntwurfZusammen(betreiber, s.versammlung, '2027-07-31', 'Prüflauf');
		// Fachprüfung 19.11.2026, Frage 1: keine Feststellung «beschlussfähig»,
		// sondern die Mehrheit aller.
		expect(text).toContain(MITEIGENTUM_OHNE_ORDNUNG_SATZ);
		expect(text).toContain('Anwesend und vertreten sind 1 von 4 Miteigentümern');
		expect(text).not.toContain('Die Versammlung ist beschlussfähig');
		expect(text).not.toMatch(/712p/);
	});
});

/**
 * **«In jedem Fall beschlussfähig»** (Fachprüfung 19.11.2026, MF-6;
 * Laienprüfung L-5): ein eigener Eintrag, nicht das leere Feld. Votum rechnet
 * keine Schwelle wie ohne Regel, nennt aber die Fundstelle, und das Protokoll
 * sagt «in jedem Fall» statt «keine Regel erfasst».
 */
describe('Die Regel «in jedem Fall beschlussfähig»', () => {
	const IMMER = { ...ORDNUNG, inJedemFall: true };

	it('wird gespeichert, festgestellt und im Protokoll genannt', async () => {
		const s = await halle('Erfundene Halle immer', '2027-07-07', 'miteigentum');
		await erstelleAnwesenheitsregel(handelnder(), s.gemeinschaft, 'erste', IMMER);
		const regeln = await holeAnwesenheitsregeln(betreiber, s.gemeinschaft);
		expect(regeln.erste).toMatchObject({ inJedemFall: true, mindestens: 1, quoten: null, miteigentum: true });

		await eroeffnetMit(s, 1);
		const f = await halteBeschlussfaehigkeitFest(handelnder(), s.versammlung);
		expect(f).toMatchObject({ beschlussfaehig: true, grundlage: 'ordnung', inJedemFall: true, fundstelle: 'Art. 18 lit. d' });

		const text = await stelleEntwurfZusammen(betreiber, s.versammlung, '2027-07-31', 'Prüflauf');
		expect(text).toContain('Die Versammlung ist beschlussfähig (Art. 18 lit. d der Ordnung: in jedem Fall).');
		expect(text).toContain(MEHRHEIT_ALLER_SATZ);
		expect(text).not.toContain('keine Regel der Ordnung erfasst');
		expect(text).not.toMatch(/712p|Reglement/);
	});

	it('gibt es im Stockwerkeigentum nicht, weder im Kern noch am Kern vorbei', async () => {
		const haus = await halle('Erfundenes Haus immer', '2027-07-08', 'stockwerkeigentum');
		await expect(erstelleAnwesenheitsregel(handelnder(), haus.gemeinschaft, 'zweite', IMMER)).rejects.toMatchObject({
			kennung: 'erleichterung_unzulaessig'
		});
		// Die Schranke der Datenbank: «in jedem Fall» nur mit den kleinsten Zahlen.
		await expect(
			admin`
				INSERT INTO bylaw_attendance_rule
					(id, operator_id, stweg_id, meeting_kind, head_numerator, head_denominator,
					 min_heads, source_reference, always_quorate)
				VALUES (gen_random_uuid(), ${betreiber}, ${haus.gemeinschaft}, 'zweite', 1, 2, 2, 'Ziff. 8.2', true)
			`
		).rejects.toThrow(/bylaw_attendance_in_jedem_fall/);
	});

	it('sperrt den Wechsel zum Stockwerkeigentum wie eine mildere Regel', async () => {
		const s = await halle('Erfundene Halle immer Wechsel', '2027-07-09', 'miteigentum');
		await erstelleAnwesenheitsregel(handelnder(), s.gemeinschaft, 'zweite', IMMER);
		const { gemeinschaftsart: _a, ...ohneArt } = HALLE;
		await expect(
			bearbeiteGemeinschaft(handelnder(), s.gemeinschaft, {
				...ohneArt,
				name: 'Erfundene Halle immer Wechsel',
				gemeinschaftsart: 'stockwerkeigentum'
			})
		).rejects.toMatchObject({ kennung: 'mildere_regel_beim_wechsel' });
	});
});

/**
 * **Die Zählung nach allen** (Entscheid 0067, Migration 201; Fachprüfung
 * 19.11.2026, M1). Die Halle des Fachberichts: sechs Miteigentümer zu gleichen
 * Teilen, vier da, drei Ja zu einer notwendigen Reparatur (Art. 647c). Nach dem
 * Gesetz fehlt die vierte Stimme; im Stockwerkeigentum genügen drei von vier
 * Anwesenden (Vorgabe L13, herrschende Lehre).
 */
describe('Die Zählung der Mehrheit aller', () => {
	const SECHS = [167, 167, 167, 167, 166, 166];

	async function mitTraktandum(name: string, datum: string, art: GemeinschaftEingabe['gemeinschaftsart'], knoten: string) {
		const s = await halle(name, datum, art, SECHS);
		const t = await erstelleTraktandum(handelnder(), {
			meetingId: s.versammlung,
			parentId: null,
			titel: 'Erfundenes Tor ersetzen',
			art: 'abstimmung',
			antragswortlaut: 'Das defekte Tor wird ersetzt.',
			antragstellerart: 'bewirtschaftung',
			betroffeneParteiIds: []
		});
		await setzeGewaehltesErfordernis(
			handelnder(),
			{ meetingId: s.versammlung, stwegId: s.gemeinschaft },
			t.id,
			knoten,
			null
		);
		return { ...s, traktandum: t.id };
	}

	async function spalten(traktandum: string) {
		const [z] = await admin<{ requirement_head_base: string; requirement_co_ownership: boolean | null }[]>`
			SELECT requirement_head_base, requirement_co_ownership FROM agenda_item WHERE id = ${traktandum}
		`;
		return z;
	}

	/** Vier da, drei Ja, eine Nein. */
	async function dreiVonVier(s: Awaited<ReturnType<typeof mitTraktandum>>) {
		await eroeffnetMit(s, 4);
		await halteBeschlussfaehigkeitFest(handelnder(), s.versammlung);
		await oeffneAbstimmung(handelnder(), s.versammlung, s.traktandum);
		await gibStimmenAb(
			handelnder(),
			s.versammlung,
			s.parteien.slice(0, 4).map((parteiId, i) => ({ parteiId, wahl: i === 3 ? ('no' as const) : ('yes' as const) })),
			false
		);
		const d = await schliesseAbstimmung(handelnder(), s.versammlung);
		return holeErgebnis(betreiber, s.versammlung, d.id);
	}

	it('lehnt in der Halle drei Ja von vier Anwesenden bei sechs Miteigentümern ab', async () => {
		const s = await mitTraktandum('Erfundene Halle Tor', '2027-08-01', 'miteigentum', 'k-baulich-notwendig');
		expect(await spalten(s.traktandum)).toEqual({ requirement_head_base: 'alle_eigentuemer', requirement_co_ownership: true });
		const e = await dreiVonVier(s);
		expect(e.auszaehlung?.angenommen).toBe(false);
		// Kein zweites Ergebnis nach den Anwesenden (Fachprüfung, M2).
		expect(e.auszaehlung?.andereKopfzaehlweise).toBeUndefined();

		const text = await stelleEntwurfZusammen(betreiber, s.versammlung, '2027-08-31', 'Prüflauf');
		expect(text).toContain(MITEIGENTUM_KOEPFE_PROTOKOLL);
		expect(text).not.toMatch(/herrschende Lehre|712m Abs\. 2|712p|Art\. 75|Wertquoten/);
		// Wo die Herleitung eine Norm des Stockwerkeigentums nennt, sagt die Zeile, dass sie hier nicht gilt.
		for (const zeile of text.split('\n').filter((l) => /ZGB Art\. 712[a-t]/.test(l))) {
			expect(zeile).toContain(STOCKWERKEIGENTUM_GRUNDLAGE);
		}
	});

	it('nimmt dieselbe Lage im Stockwerkeigentum an (Gegenprobe)', async () => {
		const s = await mitTraktandum('Erfundenes Haus Tor', '2027-08-02', 'stockwerkeigentum', 'k-baulich-notwendig');
		expect(await spalten(s.traktandum)).toEqual({ requirement_head_base: 'anwesend_vertreten', requirement_co_ownership: false });
		expect((await dreiVonVier(s)).auszaehlung?.angenommen).toBe(true);
	});

	it('zählt bei Miteigentum auch an Art. 647d nach allen, im Stockwerkeigentum nicht', async () => {
		const meg = await mitTraktandum('Erfundene Halle Umbau', '2027-08-03', 'miteigentum', 'k-baulich-nuetzlich');
		expect((await spalten(meg.traktandum)).requirement_head_base).toBe('alle_eigentuemer');
		const haus = await mitTraktandum('Erfundenes Haus Umbau', '2027-08-04', 'stockwerkeigentum', 'k-baulich-nuetzlich');
		expect((await spalten(haus.traktandum)).requirement_head_base).toBe('anwesend_vertreten');
	});

	it('rechnet die Wahl einer Verwaltung nach Art. 647a Abs. 2 unter allen (Fachprüfung Z-1)', async () => {
		const s = await mitTraktandum('Erfundene Halle Verwaltung', '2027-08-07', 'miteigentum', 'k-bewirtschaftung-waehlen');
		expect(await spalten(s.traktandum)).toEqual({ requirement_head_base: 'alle_eigentuemer', requirement_co_ownership: true });
		expect((await dreiVonVier(s)).auszaehlung?.angenommen).toBe(false);
	});

	it('sagt nach dem Wechsel zum Miteigentum auch zur Wahl einer Verwaltung ab (Codeprüfung Lauf 2, H1)', async () => {
		const s = await mitTraktandum('Erfundene Halle Wahl spät', '2027-08-08', 'stockwerkeigentum', 'k-bewirtschaftung-waehlen');
		const { gemeinschaftsart: _a, ...ohneArt } = HALLE;
		await bearbeiteGemeinschaft(handelnder(), s.gemeinschaft, { ...ohneArt, name: 'Erfundene Halle Wahl spät', gemeinschaftsart: 'miteigentum' });
		await expect(gibVersammlungFrei(handelnder(), s.versammlung)).rejects.toMatchObject({ kennung: 'lesart_veraltet' });
		await erfordernisseNachziehen(handelnder(), s.gemeinschaft);
		expect(await spalten(s.traktandum)).toEqual({ requirement_head_base: 'alle_eigentuemer', requirement_co_ownership: true });
		await gibVersammlungFrei(handelnder(), s.versammlung);
	});

	it('hält L9 und L13 bei Miteigentum fest auf «alle», auch in der Datenbank', async () => {
		const s = await halle('Erfundene Halle Lesart', '2027-08-05', 'miteigentum');
		expect(await holeLesarten(betreiber, { stwegId: s.gemeinschaft })).toMatchObject({ L9: 'alle', L13: 'alle', miteigentum: true });
		await expect(
			speichereLesarten(handelnder(), 'admin', s.gemeinschaft, { L13: 'anwesende' })
		).rejects.toMatchObject({ kennung: 'ungueltig' });
		await expect(
			admin`UPDATE stweg SET reading_l13 = 'anwesende' WHERE id = ${s.gemeinschaft}`
		).rejects.toThrow(/stweg_miteigentum_zaehlt_alle/);
	});

	it('stellt beim Wechsel zum Miteigentum L13 um und sagt danach zu alten Traktanden ab', async () => {
		const s = await mitTraktandum('Erfundene Halle spät', '2027-08-06', 'stockwerkeigentum', 'k-baulich-nuetzlich');
		const { gemeinschaftsart: _a, ...ohneArt } = HALLE;
		await bearbeiteGemeinschaft(handelnder(), s.gemeinschaft, {
			...ohneArt,
			name: 'Erfundene Halle spät',
			gemeinschaftsart: 'miteigentum'
		});
		expect(await holeLesarten(betreiber, { stwegId: s.gemeinschaft })).toMatchObject({ L13: 'alle', miteigentum: true });
		const [eintrag] = await admin<{ detail: { lesart: string; nachher: string } }[]>`
			SELECT detail FROM audit_entry
			 WHERE subject_type = 'stweg' AND subject_id = ${s.gemeinschaft} AND event_type = 'bylaw.reading.set'
		`;
		expect(eintrag.detail).toMatchObject({ lesart: 'L13', nachher: 'Alle Eigentümer' });

		// Das Mehr von vorher zählt an Art. 647d noch die Anwesenden: Die Freigabe sagt ab.
		await expect(gibVersammlungFrei(handelnder(), s.versammlung)).rejects.toMatchObject({ kennung: 'lesart_veraltet' });
		await erfordernisseNachziehen(handelnder(), s.gemeinschaft);
		expect(await spalten(s.traktandum)).toEqual({ requirement_head_base: 'alle_eigentuemer', requirement_co_ownership: true });
		await gibVersammlungFrei(handelnder(), s.versammlung);

		// Nach der Freigabe keine Änderung der Art mehr.
		await expect(
			bearbeiteGemeinschaft(handelnder(), s.gemeinschaft, {
				...ohneArt,
				name: 'Erfundene Halle spät',
				gemeinschaftsart: 'stockwerkeigentum'
			})
		).rejects.toMatchObject({ kennung: 'art_nach_freigabe' });
	});
});
