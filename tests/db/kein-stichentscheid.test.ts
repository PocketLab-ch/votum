/**
 * Block (c3f), Migration 203: der Eintrag «kein Stichentscheid» am Durchgang. Was hier gilt: nur unter der Regel «der
 * Verwalter entscheidet», mit Namen und Zeitpunkt, verkündet im selben Schritt, als eigene Art im Verlauf, und an einem
 * Traktandum mit dem Häkchen L8 die Warnung, solange der Gleichstand offen ist.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung, stelleAufTraktandum } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erstelleTraktandum, haltErfordernisAmTraktandumFest } from '#lib/server/traktanden.js';
import { bestaetigeAnwesenheit } from '#lib/server/anwesenheit.js';
import {
	gibStimmenAb,
	haltStichentscheidFest,
	holeErgebnis,
	oeffneAbstimmung,
	schliesseAbstimmung
} from '#lib/server/abstimmung.js';
import type { Erfordernis } from '#lib/domain/entscheidbaum.js';
import type { Stichentscheid } from '#lib/domain/types.js';
import { admin, imKontext, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;

function handelnder() {
	return { operatorId: betreiber, userId: benutzer, label: 'Prüflauf' };
}

const EINFACHES_MEHR: Erfordernis = {
	fassung: '2026-07-30',
	juristischGegengelesen: false,
	astId: 'a-verwaltung',
	knotenId: 'k-verwaltung-gewoehnlich',
	typ: 'einfaches_mehr',
	titel: 'Einfaches Mehr',
	rechtsgrundlage: 'ZGB Art. 712m Abs. 2',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'keine',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenSchwelle: null,
	zustimmungBetroffenerNoetig: false,
	pfad: [],
	quelle: 'hergeleitet'
};

interface Entwurf {
	versammlung: string;
	traktandum: string;
	parteien: string[];
}

/** Eine Versammlung im Entwurf: zwei Parteien, ein Traktandum mit einfachem Mehr. */
async function entwurf(name: string, tieBreak: Stichentscheid, verwaltungsGeschaeft: boolean): Promise<Entwurf> {
	const g = await erstelleGemeinschaft(handelnder(), {
		name,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null,
		tieBreak,
		tieBreakRuleSource: tieBreak !== 'keiner' ? 'Art. 7 Ziff. 5' : undefined
	});
	const parteien: string[] = [];
	for (const [i, quote] of [600, 400].entries()) {
		const e = await erstelleEinheit(handelnder(), {
			stwegId: g.id,
			kind: 'unit',
			label: `Whg ${i + 1}`,
			quotas: { stamm: quote },
			countsAsHead: true
		});
		const p = await erstelleEigentuemer(handelnder(), {
			stwegId: g.id,
			kind: 'natural',
			displayName: `Prüfpartei ${i + 1}`,
			isCommunity: false,
			representativeName: null
		});
		await ordneEigentumZu(handelnder(), e.id, p.id, '2020-01-01');
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(handelnder(), {
		stwegId: g.id,
		datum: '2026-10-13',
		uhrzeit: '19:00',
		ort: 'Prüfsaal',
		art: 'ausserordentlich',
		anlass: 'Prüflauf',
		stufe: 'erste',
		betriebsart: 'gefuehrt'
	});
	const t = await erstelleTraktandum(handelnder(), {
		meetingId: v.id,
		parentId: null,
		titel: 'Entlastung der Verwaltung',
		art: 'abstimmung',
		antragswortlaut: 'Der Verwaltung wird für das Rechnungsjahr Entlastung erteilt.',
		antragstellerart: 'bewirtschaftung',
		betroffeneParteiIds: [],
		verwaltungsGeschaeft
	});
	await haltErfordernisAmTraktandumFest(handelnder(), v.id, t.id, EINFACHES_MEHR);
	return { versammlung: v.id, traktandum: t.id, parteien };
}

/** Wie `entwurf`, dazu eröffnet, beide da und ein geschlossener Durchgang 1 : 1. */
async function abgestimmt(name: string, tieBreak: Stichentscheid, verwaltungsGeschaeft = true) {
	const h = await entwurf(name, tieBreak, verwaltungsGeschaeft);
	await gibVersammlungFrei(handelnder(), h.versammlung);
	await eroeffneVersammlung(handelnder(), h.versammlung);
	for (const p of h.parteien) {
		await bestaetigeAnwesenheit(handelnder(), h.versammlung, p, 'von_hand');
	}
	await stelleAufTraktandum(handelnder(), h.versammlung, h.traktandum);
	await oeffneAbstimmung(handelnder(), h.versammlung, h.traktandum);
	await gibStimmenAb(handelnder(), h.versammlung, [{ parteiId: h.parteien[0], wahl: 'yes' }], false);
	await gibStimmenAb(handelnder(), h.versammlung, [{ parteiId: h.parteien[1], wahl: 'no' }], false);
	const d = await schliesseAbstimmung(handelnder(), h.versammlung);
	return { ...h, durchgang: d.id };
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Kein Stichentscheid');
	benutzer = await pruefbenutzer(betreiber, 'kein-stichentscheid');
});

afterAll(verbindungenSchliessen);

describe('Kein Stichentscheid der Verwaltung in eigener Sache (Migration 203)', () => {
	it('warnt am offenen Gleichstand, hält den Eintrag fest und verkündet die Ablehnung', async () => {
		const h = await abgestimmt('Prüfhaus c3f Verwalter', 'verwalter');
		const offen = await holeErgebnis(betreiber, h.versammlung, h.durchgang);
		expect(offen.auszaehlung?.stichentscheidOffen).toBe(true);
		expect(offen.auszaehlung?.stichentscheidInEigenerSache).toBe(true);

		const d = await haltStichentscheidFest(handelnder(), h.versammlung, h.durchgang, {
			wahl: 'excluded',
			wer: 'Vorsitz Probe'
		});
		expect(d.stichentscheid).toBeNull();
		expect(d.keinStichentscheid).toMatchObject({ wer: 'Vorsitz Probe' });
		expect(d.verkuendetAm).not.toBeNull();

		const danach = await holeErgebnis(betreiber, h.versammlung, h.durchgang);
		expect(danach.auszaehlung?.ohneStichentscheid).toBe(true);
		expect(danach.auszaehlung?.angenommen).toBe(false);
		expect(danach.auszaehlung?.durchStichentscheid).toBe(false);
		expect(danach.auszaehlung?.stichentscheidInEigenerSache).toBeUndefined();

		const [z] = await admin<{ tie_break_choice: string; tie_break_by: string; tie_break_by_owner: boolean }[]>`
			SELECT tie_break_choice, tie_break_by, tie_break_by_owner FROM voting_round WHERE id = ${h.durchgang}
		`;
		expect(z).toEqual({ tie_break_choice: 'excluded', tie_break_by: 'Vorsitz Probe', tie_break_by_owner: false });
		const eintraege = await imKontext(
			betreiber,
			(tx) => tx<{ event_type: string }[]>`
				SELECT event_type FROM audit_entry
				 WHERE event_type LIKE 'vote.tiebreak.%' AND subject_id = ${h.versammlung}
			`
		);
		expect(eintraege.map((e) => e.event_type)).toEqual(['vote.tiebreak.none']);

		// Ein zweiter Eintrag nennt den ersten, nicht «Annahme» oder «Ablehnung».
		await expect(
			haltStichentscheidFest(handelnder(), h.versammlung, h.durchgang, { wahl: 'yes', wer: 'Verwaltung Probe' })
		).rejects.toMatchObject({ kennung: 'schon_entschieden', message: expect.stringContaining('keinen Stichentscheid') });
	});

	it('ohne Häkchen keine Warnung, der Eintrag geht dann nur mit Grund (Fach C3F-F-1-5)', async () => {
		const h = await abgestimmt('Prüfhaus c3f ohne Häkchen', 'verwalter', false);
		const offen = await holeErgebnis(betreiber, h.versammlung, h.durchgang);
		expect(offen.auszaehlung?.stichentscheidInEigenerSache).toBeUndefined();
		await expect(
			haltStichentscheidFest(handelnder(), h.versammlung, h.durchgang, { wahl: 'excluded', wer: 'Vorsitz Probe' })
		).rejects.toMatchObject({ kennung: 'ohne_grund' });
		const d = await haltStichentscheidFest(handelnder(), h.versammlung, h.durchgang, {
			wahl: 'excluded',
			wer: 'Vorsitz Probe',
			begruendung: 'Rechtsstreit mit der Verwaltung'
		});
		expect(d.keinStichentscheid).toMatchObject({ begruendung: 'Rechtsstreit mit der Verwaltung' });
		// Codeprüfung c3f, N3: Ein zweiter Eintrag ohne Grund hört zuerst «schon eingetragen».
		await expect(
			haltStichentscheidFest(handelnder(), h.versammlung, h.durchgang, { wahl: 'excluded', wer: 'Vorsitz Probe' })
		).rejects.toMatchObject({ kennung: 'schon_entschieden' });
	});

	it('weist den Eintrag unter der Regel «Vorsitz» ab', async () => {
		const h = await abgestimmt('Prüfhaus c3f Vorsitz', 'vorsitz');
		await expect(
			haltStichentscheidFest(handelnder(), h.versammlung, h.durchgang, { wahl: 'excluded', wer: 'Vorsitz Probe' })
		).rejects.toMatchObject({ kennung: 'nicht_verwalter' });
		const [z] = await admin<{ tie_break_choice: string | null }[]>`
			SELECT tie_break_choice FROM voting_round WHERE id = ${h.durchgang}
		`;
		expect(z.tie_break_choice).toBeNull();
	});

	it('die Datenbank nimmt «excluded» nicht mit dem Vermerk «selbst Eigentümer»', async () => {
		const h = await abgestimmt('Prüfhaus c3f Schranke', 'verwalter');
		await expect(admin`
			UPDATE voting_round
			   SET tie_break_choice = 'excluded', tie_break_by = 'Vorsitz Probe', tie_break_at = now(),
			       tie_break_by_owner = true
			 WHERE id = ${h.durchgang}
		`).rejects.toThrow(/voting_round_kein_stichentscheid_ohne_eigentuemer/);
	});
});

describe('Der Name beim Stichentscheid (Migration 214)', () => {
	const REIHE = [
		['mit Umbruch', 'Vorsitz\nProbe', 'name_ungueltig'],
		['mit Richtungszeichen', 'Vorsitz \u202eProbe', 'name_ungueltig'],
		['mit 121 Zeichen', 'P'.repeat(121), 'zu_lang']
	] as const;

	it('steht auf einer Zeile und hat höchstens 120 Zeichen', async () => {
		const h = await abgestimmt('Prüfhaus Name Stichentscheid', 'verwalter', false);
		for (const [, wer, kennung] of REIHE) {
			await expect(
				haltStichentscheidFest(handelnder(), h.versammlung, h.durchgang, { wahl: 'no', wer })
			).rejects.toMatchObject({ kennung, feld: 'wer' });
		}
		const d = await haltStichentscheidFest(handelnder(), h.versammlung, h.durchgang, { wahl: 'no', wer: 'P'.repeat(120) });
		expect(d.stichentscheid?.wer).toHaveLength(120);
	});

	it('die Datenbank weist dieselben Namen ab', async () => {
		const h = await abgestimmt('Prüfhaus Name Datenbank', 'verwalter', false);
		for (const [was, wer] of REIHE) {
			await expect(
				admin`UPDATE voting_round SET tie_break_choice = 'no', tie_break_by = ${wer}, tie_break_at = now() WHERE id = ${h.durchgang}`
			).rejects.toMatchObject({
				code: '23514',
				constraint_name: `voting_round_stichentscheid_name_${was === 'mit 121 Zeichen' ? 'hoechstens' : 'einzeilig'}`
			});
		}
	});
});
