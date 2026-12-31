/**
 * Ein Paket von früher bleibt prüfbar (Handbuch, Schritt 18).
 *
 * Die übrigen Prüfungen bauen ihre Pakete mit dem heutigen Code und merken deshalb nicht,
 * wenn ein Umbau die alten abweist. Diese zwei stammen aus früheren Ständen
 * (`pruefstuecke/README.md`).
 */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { nimmAuf } from '#lib/server/einspielen.js';
import { pruefePaket } from '#lib/server/paketpruefung.js';
import { pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;
let gemeinschaft: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

beforeAll(async () => {
	betreiber = await pruefbetreiber('Alte Pakete');
	benutzer = await pruefbenutzer(betreiber, 'altepakete');
	// So heisst sie in beiden Paketen.
	const g = await erstelleGemeinschaft(h(), {
		name: 'Gemeinschaft Beispielweg 1', quotaDenominator: 1000, headCountMode: 'per_owner', parkingCountsAsHead: false, parentStwegId: null
	});
	gemeinschaft = g.id;
});
afterAll(verbindungenSchliessen);

describe.each([
	['paket-2026-08.zip', '4260794b40f28ba853dbc95ffe009984aba6e05042eb3ef11ee27383134da133'],
	['paket-2026-10.zip', '19761fc814e3a78289c5117c7538b38dcae68b7e5f9a45c872b8c466913cbe48']
])('%s', (datei, siegel) => {
	const archiv = new Uint8Array(readFileSync(new URL(`./pruefstuecke/${datei}`, import.meta.url)));

	it('hält sein Siegel, und der ältere Wortlaut gilt nicht als Abweichung', async () => {
		const befund = await pruefePaket(betreiber, archiv, null, siegel);
		expect(befund.satz).toMatch(/^Das Siegel hält/);
		expect(['stimmt', 'andere_fassung']).toContain(befund.lesefassung);
		expect(befund.inhalt?.manifestStimmt).toBe(true);
	});

	it('hält ein anderes Siegel nicht', async () => {
		const anders = siegel.replace(/^./, (z) => (z === '0' ? '1' : '0'));
		expect((await pruefePaket(betreiber, archiv, null, anders)).satz).not.toMatch(/^Das Siegel hält/);
	});

	it('lässt sich in die Historie aufnehmen', async () => {
		const { id } = await nimmAuf(h(), archiv, gemeinschaft, null, siegel);
		expect(id).toBeTruthy();
	});
});
