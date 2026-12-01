/**
 * K5 G5, Nr 126: Der Hinweis «mehrere Mitberechtigte» kommt auch auf dem
 * Scanweg (`bestaetigeAnwesenheit`), nicht nur am Einlass mit Vollmachten
 * (`lasseEinMitVertretungen`). Ohne ihn beim doppelten Einlesen derselben
 * Karte (Codeprüfung F1, Runde 2, B2): Der zweite Scan erzeugt kein zweites
 * Ereignis, und die zweite Mitberechtigte ohne eigene Einheit kommt über
 * dieselbe Karte der gemeinschaftlichen Zeile; den Fall unterscheidet Votum
 * nicht und schweigt.
 *
 * Gefahren wird der Test von der übernehmenden Sitzung (OpenCode fährt keine
 * Datenbank).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '$lib/server/gemeinschaften';
import { erstelleEinheit } from '$lib/server/einheiten';
import { erstelleEigentuemer, ordneEigentumZu } from '$lib/server/eigentuemer';
import {
	eroeffneVersammlung,
	erstelleVersammlung
} from '$lib/server/versammlungen';
import { gibVersammlungFrei } from '$lib/server/freigabe';
import { bestaetigeAnwesenheit } from '$lib/server/anwesenheit';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;

function handelnder(operatorId: string) {
	return { operatorId, userId: benutzer, label: 'Prüflauf' };
}

/**
 * Eine Gemeinschaft mit einer gemeinschaftlichen Zeile (Anna und Beat) an
 * Whg 1 und einer Mitberechtigten mit eigener Einheit (Anna, Whg 2). Nur
 * Parteien mit Einheit stehen in der Momentaufnahme; Beat hat keine eigene
 * Karte.
 */
async function aufbau(name: string, datum: string) {
	const g = await erstelleGemeinschaft(handelnder(betreiber), {
		name,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null
	});
	const w1 = await erstelleEinheit(handelnder(betreiber), {
		stwegId: g.id,
		kind: 'unit',
		label: 'Whg 1',
		quotas: { stamm: 600 },
		countsAsHead: true
	});
	const w2 = await erstelleEinheit(handelnder(betreiber), {
		stwegId: g.id,
		kind: 'unit',
		label: 'Whg 2',
		quotas: { stamm: 400 },
		countsAsHead: true
	});
	const huelle = await erstelleEigentuemer(handelnder(betreiber), {
		stwegId: g.id,
		kind: 'natural',
		displayName: 'Anna und Beat Muster',
		isCommunity: true,
		representativeName: 'Anna Muster'
	});
	const anna = await erstelleEigentuemer(handelnder(betreiber), {
		stwegId: g.id,
		kind: 'natural',
		displayName: 'Anna Muster',
		isCommunity: false,
		representativeName: null
	});
	const beat = await erstelleEigentuemer(handelnder(betreiber), {
		stwegId: g.id,
		kind: 'natural',
		displayName: 'Beat Muster',
		isCommunity: false,
		representativeName: null
	});
	await ordneEigentumZu(handelnder(betreiber), w1.id, huelle.id, '2020-01-01');
	await ordneEigentumZu(handelnder(betreiber), w2.id, anna.id, '2020-01-01');
	// Die Mitberechtigten der gemeinschaftlichen Zeile, wie die Verwaltung sie
	// im Register führt (`nimmMitberechtigtenAuf` schreibt dieselbe Zeile).
	await admin`
		INSERT INTO party_member (operator_id, stweg_id, huelle_party_id, mitglied_party_id,
		                          ist_zustelladresse)
		VALUES (${betreiber}, ${g.id}, ${huelle.id}, ${anna.id}, false),
		       (${betreiber}, ${g.id}, ${huelle.id}, ${beat.id}, false)
	`;

	const v = await erstelleVersammlung(handelnder(betreiber), {
		stwegId: g.id,
		datum,
		uhrzeit: '19:00',
		ort: 'Saal',
		art: 'ordentlich',
		stufe: 'erste',
		betriebsart: 'gefuehrt'
	});
	await gibVersammlungFrei(handelnder(betreiber), v.id);
	await eroeffneVersammlung(handelnder(betreiber), v.id);

	return { versammlung: v.id, huelle: huelle.id, anna: anna.id };
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Mitberechtigte Scanweg');
	benutzer = await pruefbenutzer(betreiber, 'scanweg');
});

afterAll(verbindungenSchliessen);

describe('Der Hinweis zu mehreren Mitberechtigten auf dem Scanweg', () => {
	it('kommt beim Scannen der gemeinschaftlichen Zeile noch nicht', async () => {
		const s = await aufbau('Scanweg 1', '2026-11-21');
		const huelle = await bestaetigeAnwesenheit(handelnder(betreiber), s.versammlung, s.huelle, 'gescannt');
		expect(huelle.neu).toBe(true);
		expect(huelle.mitberechtigte).toEqual([]);
	});

	it('kommt, wenn danach eine Mitberechtigte mit eigener Einheit gescannt wird', async () => {
		const s = await aufbau('Scanweg 2', '2026-11-22');
		await bestaetigeAnwesenheit(handelnder(betreiber), s.versammlung, s.huelle, 'gescannt');
		const anna = await bestaetigeAnwesenheit(handelnder(betreiber), s.versammlung, s.anna, 'gescannt');
		expect(anna.neu).toBe(true);
		expect(anna.mitberechtigte).toHaveLength(1);
		expect(anna.mitberechtigte![0]).toContain('Anna und Beat Muster');
		expect(anna.mitberechtigte![0]).toContain('sind mehrere Mitberechtigte da');
	});

	it('bleibt beim doppelten Einlesen derselben Karte aus', async () => {
		const s = await aufbau('Scanweg 3', '2026-11-23');
		await bestaetigeAnwesenheit(handelnder(betreiber), s.versammlung, s.huelle, 'gescannt');
		await bestaetigeAnwesenheit(handelnder(betreiber), s.versammlung, s.anna, 'gescannt');
		// Derselbe Scan noch einmal: kein zweiter Eintrag, kein Hinweis.
		const doppelt = await bestaetigeAnwesenheit(handelnder(betreiber), s.versammlung, s.anna, 'gescannt');
		expect(doppelt.neu).toBe(false);
		expect(doppelt.mitberechtigte).toEqual([]);
	});
});
