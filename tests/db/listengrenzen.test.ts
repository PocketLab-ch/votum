/**
 * Auswahllisten aus Formularen: Doppelte zählen einmal, und über der
 * Obergrenze kommt eine Absage, bevor eine Transaktion aufgeht (29.12.2026).
 * Die Regel selbst prüft `tests/domain/auswahlliste.test.ts`.
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

// Die Route zieht `$app/env`, wie in `absagen-statt-500.test.ts`.
vi.mock('$app/env', () => ({ building: false, browser: false, dev: true, version: 'test' }));

import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung } from '#lib/server/versammlungen.js';
import { erstelleTraktandum } from '#lib/server/traktanden.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erfasseListe, lasseDurchDritteEin, lasseEinMitVertretungen } from '#lib/server/anwesenheit.js';
import { holeParteien } from '#lib/server/vollmacht.js';
import { HOECHSTE_AUSWAHL, HOECHSTE_AUSWAHL_ABEND } from '#lib/domain/auswahlliste.js';
import { actions as einlass } from '../../src/routes/tage/[id=kennung]/einlass/+page.server';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;
let versammlung: string;
const parteien: string[] = [];
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

beforeAll(async () => {
	betreiber = await pruefbetreiber('Listengrenzen');
	benutzer = await pruefbenutzer(betreiber, 'listen');
	const g = await erstelleGemeinschaft(h(), {
		name: 'Listenhaus',
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null
	});
	for (const nummer of [1, 2]) {
		const e = await erstelleEinheit(h(), { stwegId: g.id, kind: 'unit', label: `Whg ${nummer}`, quotas: { stamm: 500 }, countsAsHead: true });
		const p = await erstelleEigentuemer(h(), {
			stwegId: g.id,
			kind: 'natural',
			displayName: `Prüfpartei ${nummer}`,
			isCommunity: false,
			representativeName: null
		});
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id,
		datum: '2027-07-01',
		uhrzeit: '19:00',
		ort: 'Prüfsaal',
		art: 'ordentlich',
		stufe: 'erste',
		betriebsart: 'gefuehrt'
	});
	versammlung = v.id;
	await erstelleTraktandum(h(), { meetingId: v.id, titel: 'Jahresbericht', art: 'kenntnisnahme', antragstellerart: 'bewirtschaftung' });
	await gibVersammlungFrei(h(), v.id);
	await eroeffneVersammlung(h(), v.id);
});
afterAll(verbindungenSchliessen);

const zuViele = () => Array(HOECHSTE_AUSWAHL + 1).fill(parteien[0]) as string[];

it('Häkchenliste: eine doppelte Partei zählt einmal, zu viele werden abgewiesen', async () => {
	expect(await erfasseListe(h(), versammlung, [parteien[0], parteien[0]])).toMatchObject({ erfasst: 1, schonAnwesend: 0 });
	await expect(erfasseListe(h(), versammlung, zuViele())).rejects.toMatchObject({ kennung: 'zu_viele' });
});

it('Einlass durch eine dritte Person: eine doppelte Partei hinterlässt eine Spur, nicht zwei', async () => {
	const angaben = { bevollmaechtigtName: 'Erika Beispiel', nachweisVorgelegt: true };
	await expect(lasseDurchDritteEin(h(), versammlung, { ...angaben, vertritt: zuViele() })).rejects.toMatchObject({ kennung: 'zu_viele' });
	const zeile = (await holeParteien(betreiber, versammlung)).find((p) => p.parteiId === parteien[1])!.id;
	const e = await lasseDurchDritteEin(h(), versammlung, { ...angaben, vertritt: [zeile, zeile] });
	expect(e.eingelassen).toHaveLength(1);
	const [z] = await admin<{ n: number }[]>`SELECT count(*)::int AS n FROM proxy WHERE meeting_id = ${versammlung}`;
	expect(z.n).toBe(1);
});

it('Einlass mit Vertretungen: zu viele werden abgewiesen', async () => {
	await expect(
		lasseEinMitVertretungen(h(), versammlung, parteien[0], { vertritt: zuViele(), weg: 'von_hand', nachweisVorgelegt: true } as never)
	).rejects.toMatchObject({ kennung: 'zu_viele' });
});

it('Häkchenliste des Abends: über alle Häuser begrenzt', async () => {
	const daten = new FormData();
	for (let i = 0; i <= HOECHSTE_AUSWAHL_ABEND; i++) daten.append('zeile', `${randomUUID()}|b`);
	const antwort = await einlass.liste({
		request: { formData: async () => daten },
		locals: { benutzer: { id: benutzer, operatorId: betreiber, displayName: 'Prüflauf' } },
		params: { id: randomUUID() }
	} as never);
	expect(antwort).toMatchObject({ fehler: { nachricht: expect.stringContaining('Höchstens 5000') } });
});
