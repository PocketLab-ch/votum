import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { verschachtelteVerbindungen } from '../../scripts/lib/verbindungen.mjs';

/**
 * Der Gegentest zum Verbindungswächter (`scripts/check-verbindungen.mjs`), an
 * erfundenen Bäumen: je Weg zur zweiten Verbindung ein Fall, der nur ihn trifft.
 */
const DB = `
	type Tx = { TransactionSql: true };
	export const sql: any = null;
	export async function alsBetreiber<T>(o: string, arbeit: (tx: any) => Promise<T>): Promise<T> { return sql.begin(arbeit); }
	export async function inTransaktion<T>(arbeit: (tx: any) => Promise<T>): Promise<T> { return sql.begin(arbeit); }
	export async function ohneBindung<T>(arbeit: (tx: any) => Promise<T>): Promise<T> { return sql.begin(arbeit); }
`;
const LESER = `
	import { alsBetreiber } from './db';
	import type postgres from 'postgres';
	export async function holeX(o: string) { return alsBetreiber(o, (tx) => holeXIn(tx)); }
	export async function holeXIn(tx: postgres.TransactionSql) { return tx\`SELECT 1\`; }
	export const ueberPfeil = async (o: string) => holeX(o);
`;

let baum: string | undefined;
afterEach(() => baum && rmSync(baum, { recursive: true, force: true }));

function wege(quelle: string): string[] {
	baum = mkdtempSync(join(tmpdir(), 'verbindungen-'));
	const dateien = {
		'package.json': JSON.stringify({ type: 'module', imports: { '#lib/*.js': './src/lib/*.ts' } }),
		'src/lib/server/db.ts': DB,
		'src/lib/server/leser.ts': LESER,
		'src/lib/server/probe.ts': quelle
	};
	for (const [name, inhalt] of Object.entries(dateien)) {
		mkdirSync(dirname(join(baum, name)), { recursive: true });
		writeFileSync(join(baum, name), inhalt);
	}
	return verschachtelteVerbindungen(baum).stellen.map((s) => `${s.datei}: ${s.weg.join(' > ')}`);
}
const kopf = `import { alsBetreiber, inTransaktion, ohneBindung, sql } from './db';\nimport type postgres from 'postgres';\nimport { holeX, holeXIn, ueberPfeil } from './leser';\n`;

describe('findet die zweite Verbindung', () => {
	it.each([
		['unmittelbar verschachtelt', `export const f = () => alsBetreiber('o', async () => alsBetreiber('o', async () => 1));`, 'alsBetreiber'],
		['über eine Funktion einer anderen Datei', `export const f = () => alsBetreiber('o', async () => { await holeX('o'); });`, 'holeX > alsBetreiber'],
		['über zwei Stufen', `export const f = () => ohneBindung(async () => ueberPfeil('o'));`, 'ueberPfeil > holeX > alsBetreiber'],
		['in inTransaktion', `export const f = () => inTransaktion(async () => holeX('o'));`, 'holeX > alsBetreiber'],
		['in einem inneren Rückruf', `export const f = () => alsBetreiber('o', async () => Promise.all([1].map(async () => holeX('o'))));`, 'holeX > alsBetreiber'],
		['als bloss genannter Name', `export const f = () => alsBetreiber('o', async () => ['o'].map(holeX));`, 'holeX > alsBetreiber'],
		['in einer Funktion, die tx nimmt', `export async function f(tx: postgres.TransactionSql) { await tx\`x\`; return holeX('o'); }`, 'holeX > alsBetreiber'],
		['in einer Funktion mit eigenem Typnamen', `type Tx = postgres.TransactionSql;\nexport async function f(tx: Tx) { await tx\`x\`; return holeX('o'); }`, 'holeX > alsBetreiber'],
		['als Abfrage an sql', `export const f = () => sql.begin(async () => sql\`SELECT 1\`);`, 'sql`…`'],
		['als Abfrage über sql.unsafe', `export const f = () => alsBetreiber('o', async () => sql.unsafe('SELECT 1'));`, 'sql.unsafe'],
		['mit sql als Argument', `const lies = (q: any) => q\`SELECT 1\`;\nexport const f = () => alsBetreiber('o', async () => lies(sql));`, 'sql als Wert']
	])('%s', (_name, quelle, weg) => {
		expect(wege(kopf + quelle)).toEqual([`src/lib/server/probe.ts: ${weg}`]);
	});

	it('über die Einbindung mit #lib', () => {
		const quelle = `import { alsBetreiber } from '#lib/server/db.js';\nimport { holeX } from '#lib/server/leser.js';\nexport const f = () => alsBetreiber('o', async () => holeX('o'));`;
		expect(wege(quelle)).toEqual(['src/lib/server/probe.ts: holeX > alsBetreiber']);
	});
});

describe('lässt in Ruhe', () => {
	it.each([
		['die Fassung mit tx', `export const f = () => alsBetreiber('o', async (tx) => holeXIn(tx));`],
		['eine Einstellung des Vorrats', `export const f = () => alsBetreiber('o', async () => sql.options.max);`],
		['zwei Transaktionen nacheinander', `export async function f() { await alsBetreiber('o', async (tx) => holeXIn(tx)); return holeX('o'); }`],
		['einen gleichnamigen Helfer, der nichts holt', `export const f = () => alsBetreiber('o', async () => { const holeX = () => 1; return holeX(); });`]
	])('%s', (_name, quelle) => {
		expect(wege(kopf + quelle)).toEqual([]);
	});
});
