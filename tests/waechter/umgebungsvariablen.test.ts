/**
 * Wächter: Jede Umgebungsvariable, die der Server über SvelteKit liest, ist in
 * `src/env.ts` deklariert, und der Ersatz der Datenbanktests führt jede.
 *
 * **Der Anlass** (Umstieg auf SvelteKit 3, Durchstich auf Dev 11.12.2026).
 * Kit 3 liefert nur deklarierte Variablen; eine fehlende war zur Laufzeit
 * stumm `undefined`. Ohne Deklaration fiel `DATABASE_URL` auf `localhost`
 * zurück, und die Anmeldung endete mit 500, bei grüner Typprüfung, grünem Bau
 * und grünen Tests. Die Tests sehen es nicht, weil sie `$app/env/private`
 * durch `tests/db/env-ersatz.ts` ersetzen.
 *
 * **Seit Block 3 (11.12.2026)** liest der Code benannte Importe aus
 * `$app/env/private` statt `env.NAME` aus dem abgekündigten
 * `$env/dynamic/private`. Einen nicht deklarierten Namen weisen Typprüfung und
 * Bau ab; im Prüflauf aber liefert der Ersatz, und ein Name, den er nicht
 * exportiert, ist dort still `undefined`. Deshalb vergleicht dieser Wächter
 * auch den Ersatz mit `src/env.ts`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

// `src/env.ts` fragt `building` ab; Kit stellt `$app/env` nur im Vite-Plugin bereit.
vi.mock('$app/env', () => ({ building: false, browser: false, dev: true, version: 'test' }));
const { variables } = await import('../../src/env');

const WURZEL = process.cwd();

function dateien(verzeichnis: string): string[] {
	return readdirSync(verzeichnis).flatMap((name) => {
		const voll = join(verzeichnis, name);
		if (statSync(voll).isDirectory()) return name === 'node_modules' ? [] : dateien(voll);
		return /\.(svelte|ts|js|mjs)$/.test(name) && !name.endsWith('.d.ts') ? [voll] : [];
	});
}

function lies(ordner: string[]) {
	return ordner
		.flatMap((o) => dateien(join(WURZEL, o)))
		.map((pfad) => ({ ort: relative(WURZEL, pfad), text: readFileSync(pfad, 'utf8') }));
}

const QUELLEN = lies(['src']);
const ALLE = [...QUELLEN, ...lies(['tests', 'probe'])].filter(
	({ ort }) => ort !== relative(WURZEL, join(WURZEL, 'tests/waechter/umgebungsvariablen.test.ts'))
);
const IMPORT = /import\s*\{([^}]*)\}\s*from\s*['"]\$app\/env\/private['"]/g;
const LESER = QUELLEN.filter(({ text }) => /['"]\$app\/env\/private['"]/.test(text));

/** Die Namen eines benannten Imports, ohne `type` und ohne Umbenennung. */
function gelesene(text: string): string[] {
	return [...text.matchAll(IMPORT)].flatMap((m) =>
		m[1]
			.split(',')
			.map((teil) => teil.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim())
			.filter(Boolean)
	);
}

const ERSATZ = readFileSync(join(WURZEL, 'tests/db/env-ersatz.ts'), 'utf8');

describe('Umgebungsvariablen', () => {
	it('findet die Leser überhaupt (sonst wäre der Wächter blind)', () => {
		expect(LESER.length).toBeGreaterThan(5);
	});

	it('nutzt die abgekündigten Module $env/* nirgends mehr', () => {
		const funde = ALLE.filter(({ text }) => /['"]\$env\/[a-z/]+['"]/.test(text)).map(({ ort }) => ort);
		expect(funde, 'Ersatz ist $app/env/private (Kit 3, env_module_deprecated)').toEqual([]);
	});

	it('liest nur über benannte Importe, nicht dynamisch, nicht als Ganzes, nicht weitergereicht', () => {
		const funde = LESER.filter(({ text }) =>
			/import\s*\*\s*as\s+\w+\s+from\s*['"]\$app\/env\/private|import\(\s*['"]\$app\/env\/private|export\s*(\*|\{[^}]*\})\s*from\s*['"]\$app\/env\/private/.test(text)
		).map(({ ort }) => ort);
		expect(funde).toEqual([]);
	});

	it('deklariert jede gelesene Variable in src/env.ts', () => {
		const deklariert = new Set(Object.keys(variables));
		const fehlend = LESER.flatMap(({ ort, text }) =>
			gelesene(text)
				.filter((name) => !deklariert.has(name))
				.map((name) => `${ort}: ${name}`)
		);
		expect(fehlend, 'in src/env.ts eintragen').toEqual([]);
	});

	it('führt keine Variable, die niemand liest', () => {
		const gelesen = new Set(LESER.flatMap(({ text }) => gelesene(text)));
		expect(Object.keys(variables).filter((n) => !gelesen.has(n))).toEqual([]);
	});

	it('der Ersatz der Datenbanktests exportiert jede deklarierte Variable', () => {
		const exportiert = new Set([...ERSATZ.matchAll(/^export (?:let|const) ([A-Z][A-Z0-9_]*)\b/gm)].map((m) => m[1]));
		expect(Object.keys(variables).filter((n) => !exportiert.has(n))).toEqual([]);
		expect([...exportiert].filter((n) => !(n in variables))).toEqual([]);
	});

	it('im Ersatz bleibt DATABASE_URL fest auf der Prüfdatenbank und ist nicht stellbar', () => {
		expect(ERSATZ).toMatch(/^export const DATABASE_URL: string = appUrl\(\);$/m);
		const setzer = ERSATZ.slice(ERSATZ.indexOf('const setzer = {'), ERSATZ.indexOf('} satisfies'));
		expect(setzer.length).toBeGreaterThan(100);
		expect(setzer).not.toMatch(/DATABASE_URL/);
	});
});
