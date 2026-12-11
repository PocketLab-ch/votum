/**
 * Migration 204 in der Datenhaltung (Entscheide 0084 und 0087; Auftrag `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`,
 * Block B): Das Häkchen «Gilt auch für das qualifizierte Mehr» steht an der Gemeinschaft, nur bei «je Einheit», wird
 * bei der Freigabe eingefroren, und das Kopfmehr eines qualifizierten Mehrs zählt ohne es je Eigentümer, auch im
 * Protokoll. Gemeinschaften und Namen sind erfunden.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG } from '#lib/rules/index.js';
import { erstelleGemeinschaft, holeGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei, holeMomentaufnahme } from '#lib/server/freigabe.js';
import { erstelleTraktandum, setzeGewaehltesErfordernis } from '#lib/server/traktanden.js';
import { stelleEntwurfZusammen } from '#lib/server/protokoll.js';
import { bestaetigeAnwesenheit } from '#lib/server/anwesenheit.js';
import { gibStimmenAb, holeErgebnis, oeffneAbstimmung, schliesseAbstimmung } from '#lib/server/abstimmung.js';
import { QUALIFIZIERT_JE_EIGENTUEMER_PROTOKOLL, VERGLEICH_ZAEHLT_PROTOKOLL } from '#lib/domain/auszaehlung.js';
import { KOPF_VERGLEICH_ANDERS } from '#lib/domain/gemeinschaft.js';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;

function handelnder(operatorId: string) {
	return { operatorId, userId: benutzer, label: 'Prüflauf' };
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Qualifiziert je Einheit');
	benutzer = await pruefbenutzer(betreiber, 'Prüflauf');
});
afterAll(async () => {
	await verbindungenSchliessen();
});

const GRUND = {
	quotaDenominator: 1000,
	headCountMode: 'per_unit' as const,
	parkingCountsAsHead: false,
	headCountRuleSource: 'Art. 99 Reglement (erfunden)',
	parentStwegId: null
};

/**
 * Partei A hat drei Wohnungen (je 100), B und C je eine (je 350). A stimmt Nein, B und C Ja: je Einheit 2 von 5 Köpfen,
 * je Eigentümer 2 von 3; Wertquoten 700 von 1000.
 */
async function abend(
	name: string,
	qualifiedPerUnit: boolean | undefined,
	nachFreigabe?: (gemeinschaft: string) => Promise<unknown>,
	knoten = 'k-verwaltung-wichtig'
) {
	const g = await erstelleGemeinschaft(handelnder(betreiber), { ...GRUND, name, qualifiedPerUnit });
	const parteien: string[] = [];
	for (const [nummer, quoten] of [[100, 100, 100], [350], [350]].entries()) {
		const p = await erstelleEigentuemer(handelnder(betreiber), {
			stwegId: g.id,
			kind: 'natural',
			displayName: ['Erika Beispiel', 'Hans Probe', 'Ida Muster'][nummer],
			isCommunity: false,
			representativeName: null
		});
		for (const [i, quote] of quoten.entries()) {
			const e = await erstelleEinheit(handelnder(betreiber), {
				stwegId: g.id,
				kind: 'unit',
				label: `Whg ${nummer + 1}.${i + 1}`,
				quotas: { stamm: quote },
				countsAsHead: true
			});
			await ordneEigentumZu(handelnder(betreiber), e.id, p.id, '2020-01-01');
		}
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(handelnder(betreiber), {
		stwegId: g.id,
		datum: '2027-12-16',
		uhrzeit: '19:00',
		ort: 'Saal',
		art: 'ausserordentlich',
		anlass: 'Prüflauf',
		stufe: 'erste',
		betriebsart: 'gefuehrt'
	});
	const t = await erstelleTraktandum(handelnder(betreiber), {
		meetingId: v.id,
		parentId: null,
		titel: 'Neue Heizung',
		art: 'abstimmung',
		antragswortlaut: 'Die neue Heizung wird beschlossen.',
		antragstellerart: 'bewirtschaftung',
		betroffeneParteiIds: []
	});
	await setzeGewaehltesErfordernis(handelnder(betreiber), { meetingId: v.id, stwegId: g.id }, t.id, knoten, null);
	await gibVersammlungFrei(handelnder(betreiber), v.id);
	// Codeprüfung K6 Block B, M2: Wer danach umstellt, ändert die Zählung dieser Versammlung nicht.
	if (nachFreigabe) await nachFreigabe(g.id);
	const momentaufnahme = await holeMomentaufnahme(betreiber, v.id);
	await eroeffneVersammlung(handelnder(betreiber), v.id);
	for (const p of parteien) await bestaetigeAnwesenheit(handelnder(betreiber), v.id, p, 'von_hand');
	await oeffneAbstimmung(handelnder(betreiber), v.id, t.id);
	await gibStimmenAb(
		handelnder(betreiber),
		v.id,
		[
			{ parteiId: parteien[0], wahl: 'no' },
			{ parteiId: parteien[1], wahl: 'yes' },
			{ parteiId: parteien[2], wahl: 'yes' }
		],
		false
	);
	const d = await schliesseAbstimmung(handelnder(betreiber), v.id);
	const { auszaehlung } = await holeErgebnis(betreiber, v.id, d.id);
	const text = (await stelleEntwurfZusammen(betreiber, v.id, new Date().toISOString(), 'Prüflauf')).replace(/\s+/g, ' ');
	return { gemeinschaft: g.id, versammlung: v.id, traktandum: t.id, momentaufnahme, auszaehlung, text };
}

describe('Migration 204', () => {
	it('steht ohne Angabe auf «nein», und die Datenbank nimmt es bei «je Eigentümer» nicht', async () => {
		const g = await erstelleGemeinschaft(handelnder(betreiber), { ...GRUND, name: 'Vorgabe qualifiziert' });
		expect((await holeGemeinschaft(betreiber, g.id))?.qualifiedPerUnit).toBe(false);
		await expect(
			admin`UPDATE stweg SET head_count_mode = 'per_owner', head_count_rule_source = NULL, qualified_per_unit = true WHERE id = ${g.id}`
		).rejects.toMatchObject({ constraint_name: 'stweg_qualifiziert_nur_je_einheit' });
	});
});

describe('Kriterium 3 am Abend: das qualifizierte Kopfmehr ohne Häkchen', () => {
	it('zählt je Eigentümer und sagt es im Protokoll, auch wenn das Häkchen nach der Freigabe gesetzt wird', async () => {
		const a = await abend('Ohne Häkchen (erfunden)', undefined, (g) =>
			admin`UPDATE stweg SET qualified_per_unit = true WHERE id = ${g}`
		);
		expect(a.momentaufnahme?.qualifiedPerUnit).toBe(false);
		const [z] = await admin<{ requirement_version: string }[]>`
			SELECT requirement_version FROM agenda_item WHERE id = ${a.traktandum}
		`;
		expect(z.requirement_version).toBe(AKTUELLE_FASSUNG);
		expect(a.auszaehlung?.koepfe).toMatchObject({ ja: 2, basis: 3 });
		expect(a.auszaehlung?.angenommen).toBe(true);
		expect(a.text).toContain(QUALIFIZIERT_JE_EIGENTUEMER_PROTOKOLL);
		expect(a.text).toContain('An der Einsprache und beim qualifizierten Mehr kann eine andere gelten');
	});

	it('zählt mit Häkchen je Einheit, eingefroren bei der Freigabe, und das Protokoll bleibt wie bisher', async () => {
		const a = await abend('Mit Häkchen (erfunden)', true);
		expect(a.momentaufnahme?.qualifiedPerUnit).toBe(true);
		const [s] = await admin<{ qualified_per_unit: boolean }[]>`
			SELECT qualified_per_unit FROM snapshot WHERE meeting_id = ${a.versammlung}
		`;
		expect(s.qualified_per_unit).toBe(true);
		expect(a.auszaehlung?.koepfe).toMatchObject({ ja: 2, basis: 5 });
		expect(a.auszaehlung?.angenommen).toBe(false);
		expect(a.text).not.toContain(QUALIFIZIERT_JE_EIGENTUEMER_PROTOKOLL);
		expect(a.text).toContain('Nur an der Einsprache kann eine andere gelten');
		expect(a.text).not.toContain(KOPF_VERGLEICH_ANDERS);
	});

	it('Schritt 5: der Kopf nennt ein Vergleichsergebnis, das anders zählt, und die Zeile dazu steht im Protokoll', async () => {
		const a = await abend('Vergleich ohne Häkchen (erfunden)', undefined, undefined, 'k-bewirtschaftung-waehlen-erweitert');
		expect(a.auszaehlung?.andereLesart?.vergleichZaehlt).toBe('je_einheit');
		expect(a.text).toContain(KOPF_VERGLEICH_ANDERS);
		expect(a.text).toContain(VERGLEICH_ZAEHLT_PROTOKOLL.je_einheit);
		const mit = await abend('Vergleich mit Häkchen (erfunden)', true, undefined, 'k-bewirtschaftung-waehlen-erweitert');
		expect(mit.auszaehlung?.andereLesart?.vergleichZaehlt).toBeUndefined();
		expect(mit.text).not.toContain(KOPF_VERGLEICH_ANDERS);
	});
});
