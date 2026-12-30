/** Das Netz aus `verbindungsnetz.ts` findet, was es finden soll, und nur das. */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { alsBetreiber } from '#lib/server/db.js';
import { pruefbetreiber, verbindungenSchliessen } from './helfer';
import { nimmGefundene } from './verbindungsnetz';

let betreiber: string;
beforeAll(async () => {
	betreiber = await pruefbetreiber('Verbindungsnetz');
});
afterAll(verbindungenSchliessen);

const lies = () => alsBetreiber(betreiber, async (tx) => (await tx`SELECT 1 AS n`).length);

it('meldet eine zweite Transaktion in einer offenen, auch wenn der Fehler verschluckt würde', async () => {
	await alsBetreiber(betreiber, async () => {
		await lies().catch(() => undefined);
	});
	expect(nimmGefundene()).toHaveLength(1);
});

it('lässt Transaktionen nacheinander, nebeneinander und nach dem Ende in Ruhe', async () => {
	await lies();
	await Promise.all([lies(), lies()]);
	let danach: Promise<number> | undefined;
	await alsBetreiber(betreiber, async () => {
		danach = new Promise((fertig) => setTimeout(fertig, 50)).then(lies);
	});
	await danach;
	expect(nimmGefundene()).toEqual([]);
});
