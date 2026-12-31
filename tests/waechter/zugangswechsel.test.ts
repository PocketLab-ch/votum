/**
 * Wer an einem Gerät eine neue Zugangssitzung setzt, beendet die bisherige (30.12.2026).
 *
 * Sonst bliebe der alte Zugang belegt, und mit der ersten Karte käme niemand
 * zurück. Die Wege über Karte und Code misst `tests/db/zugang-saal.test.ts`; der
 * Rückweg von Authentik braucht den Anbieter, und ein neuer Weg erbt nichts.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function dateien(verzeichnis: string): string[] {
	return readdirSync(verzeichnis).flatMap((name) => {
		const pfad = join(verzeichnis, name);
		return statSync(pfad).isDirectory() ? dateien(pfad) : /\.ts$/.test(name) ? [pfad] : [];
	});
}

describe('Wechsel der Zugangssitzung', () => {
	it('vor jedem `setzeKeks` steht `beendeBisherigeSitzung`', () => {
		const stellen = dateien('src/routes').flatMap((pfad) =>
			[...readFileSync(pfad, 'utf8').matchAll(/([^\n]*)\n\s*setzeKeks\(/g)].map((t) => `${pfad}: ${t[1].trim()}`)
		);
		// Karte, eingetippter Code, Authentik.
		expect(stellen.length).toBeGreaterThanOrEqual(3);
		expect(stellen.filter((s) => !s.endsWith('await beendeBisherigeSitzung(cookies);'))).toEqual([]);
	});
});
