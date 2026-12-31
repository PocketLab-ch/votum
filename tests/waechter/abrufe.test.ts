/**
 * Kein Aufruf schreibt ungefragt in den Verlauf.
 *
 * Ein GET kommt auch von fremden Seiten und aus Mailprogrammen. Schreibt er in den
 * Verlauf, steht dort eine Handlung unter dem Namen der angemeldeten Person. Jeder
 * solche Weg steht deshalb hinter `istEigenerAbruf` oder mit Grund in der Liste unten.
 *
 * **Was er nicht sieht:** einen Aufruf über ein Objektfeld oder einen Parameter, und
 * was eine Funktion der Datenbank selbst in den Verlauf schreibt, `hooks.server.ts`, ein
 * weitergereichtes `export { GET } from …`, und in einer Datei mit Ausnahme jeden weiteren Weg.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { schreibendeAbrufe } from '../../scripts/lib/abrufe.mjs';

const MIT_GRUND: Record<string, string> = {
	'src/routes/tage/[id=kennung]/geschaefte/+page.server.ts': 'Reparatur beim Öffnen, begründet am Ort; sagt nichts über eine Person',
	'src/routes/anmelden/authentik/zurueck/+server.ts': 'Rückweg der Anmeldung, durch das Zustandsmerkmal geschützt'
};

describe('Aufrufe, die in den Verlauf schreiben', () => {
	it('stehen hinter der Frage nach dem eigenen Abruf oder mit Grund in der Liste', { timeout: 60_000 }, () => {
		const { abrufe, gesperrt, stellen } = schreibendeAbrufe(process.cwd());
		// Unter dem Bestand vom 31.12.2026 (31 GET, über 60 Ladefunktionen, neun gesperrte Wege).
		expect(abrufe).toBeGreaterThan(80);
		expect(gesperrt).toBeGreaterThanOrEqual(9);
		expect(stellen.filter((s) => !MIT_GRUND[s.datei]).map((s) => `${s.datei}:${s.zeile} ${s.weg.join(' → ')}`)).toEqual([]);
		// Eine Ausnahme ohne Stelle ist überholt.
		expect(Object.keys(MIT_GRUND).filter((d) => !stellen.some((s) => s.datei === d))).toEqual([]);
	});
});

describe('Der Gegentest an erfundenen Bäumen', () => {
	let baum: string | undefined;
	afterEach(() => baum && rmSync(baum, { recursive: true, force: true }));
	const KOPF = `import { vermerke } from '#lib/server/vermerk.js';\nimport { istEigenerAbruf } from '#lib/server/eigenerabruf.js';\n`;

	function findet(datei: string, quelle: string): number {
		baum = mkdtempSync(join(tmpdir(), 'abrufe-'));
		const dateien = {
			'package.json': JSON.stringify({ type: 'module', imports: { '#lib/*.js': './src/lib/*.ts' } }),
			'src/lib/server/audit.ts': 'export async function schreibeVerlauf(...a: unknown[]) { return a; }',
			'src/lib/server/eigenerabruf.ts': 'export function istEigenerAbruf(r: unknown) { return !!r; }',
			'src/lib/server/vermerk.ts': `import { schreibeVerlauf } from './audit';\nexport async function vermerke(id: string) { await tief(id); }\nconst tief = async (id: string) => schreibeVerlauf(id);`,
			[`src/routes/${datei}`]: KOPF + quelle
		};
		for (const [name, inhalt] of Object.entries(dateien)) {
			mkdirSync(dirname(join(baum, name)), { recursive: true });
			writeFileSync(join(baum, name), inhalt);
		}
		return schreibendeAbrufe(baum).stellen.length;
	}

	it.each([
		['ein GET', 'x.pdf/+server.ts', `export const GET = async (e: any) => { await vermerke(e.id); };`, 1],
		['ein GET als Funktion', 'x.pdf/+server.ts', `export async function GET(e: any) { await vermerke(e.id); }`, 1],
		['eine Ladefunktion', 'x/+page.server.ts', `export const load = async (e: any) => { await vermerke(e.id); };`, 1],
		['eine Ladefunktion in einer Hülle', 'x/+page.server.ts', `const huelle = (f: any) => f;\nexport const load = huelle(async (e: any) => { await vermerke(e.id); });`, 1],
		['der Zweig für fremde Abrufe', 'x.pdf/+server.ts', `export const GET = async (e: any) => { if (istEigenerAbruf(e)) { e.x(); } else await vermerke(e.id); };`, 1],
		['die Verneinung', 'x.pdf/+server.ts', `export const GET = async (e: any) => { if (!istEigenerAbruf(e)) await vermerke(e.id); };`, 1],
		['das Oder', 'x.pdf/+server.ts', `export const GET = async (e: any) => { if (e.y || istEigenerAbruf(e)) await vermerke(e.id); };`, 1],
		['nichts hinter der Frage', 'x.pdf/+server.ts', `export const GET = async (e: any) => { if (e.y && istEigenerAbruf(e)) await vermerke(e.id); };`, 0],
		['nichts an einem POST', 'x.pdf/+server.ts', `export const POST = async (e: any) => { await vermerke(e.id); };`, 0]
	])('findet %s', { timeout: 30_000 }, (_was, datei, quelle, zahl) => {
		expect(findet(datei, quelle)).toBe(zahl);
	});
});
