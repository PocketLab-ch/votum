/**
 * Drehbücher lesen `main` über `e2e/haupttext.mjs`, nicht mit `innerText` direkt (S8-8).
 *
 * **Der Anlass** (Schritt 8, Durchstich vor Ausrollen B, 03.12.2026). Ab der
 * Fassung 2026-12-20 steht ein Teil des Kastens «Reglementsvorbehalt» unter
 * einem zugeklappten `<details class="einzelheiten">`. `innerText` liest
 * Zugeklapptes nicht: `reglementsschranke`, `lesarten-l17` und `lesarten-l13`
 * wurden gegen den gebauten Stand rot, obwohl die Sätze auf der Seite standen.
 * Die Featureprüfung hatte die Klasse nur an einem Drehbuch gefunden. Der
 * Helfer klappt die Einzelheiten vor dem Lesen auf; dieser Wächter hält fest,
 * dass kein Drehbuch `main` an ihm vorbei liest, und dass der Helfer an das
 * Markup der Ergebniskarte gebunden bleibt.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const E2E = 'e2e';
const HELFER = 'haupttext.mjs';

/** `X.locator('main')`, auch mit anderen Anführungszeichen oder `.first()`, dann `innerText(`. */
const DIREKT = /\.locator\(\s*(['"`])main\1\s*\)(?:\.first\(\))?\s*\.innerText\(/;

const drehbuecher = readdirSync(E2E).filter((d) => d.endsWith('.mjs') && d !== HELFER);

describe('Drehbücher lesen main über den Helfer', () => {
	it('das Muster trifft die direkten Formen und nicht den Helfer', () => {
		for (const probe of [
			"await seite.locator('main').innerText()",
			'await leitung.locator("main").innerText()',
			"await seite.locator( 'main' ).first().innerText()",
			'await chair.locator(`main`).innerText()'
		])
			expect(DIREKT.test(probe), probe).toBe(true);
		for (const probe of [
			'await haupttext(seite)',
			"await seite.locator('main nav').innerText()",
			"await seite.locator('main').textContent()"
		])
			expect(DIREKT.test(probe), probe).toBe(false);
	});

	it('kein Drehbuch liest main direkt mit innerText', () => {
		expect(drehbuecher.length).toBeGreaterThan(50);
		const direkt = drehbuecher.filter((d) => DIREKT.test(readFileSync(join(E2E, d), 'utf8')));
		expect(direkt).toEqual([]);
	});

	it('wer den Helfer aufruft, importiert ihn im Kopf der Datei', () => {
		const ohneImport: string[] = [];
		for (const d of drehbuecher) {
			const text = readFileSync(join(E2E, d), 'utf8');
			if (!/\bhaupttext\(/.test(text)) continue;
			// Im Kopf: vor der ersten Zeile, die mit `const` beginnt. Am 03.12.2026 landete der
			// Import beim Umstellen einmal in einem eingebetteten Python-Text, wo ihn kein Node sieht.
			// Ohne Zeile `const` gibt es keinen erkennbaren Kopf; dann gilt der Import als fehlend, nicht als gefunden.
			const ende = text.search(/^const /m);
			const kopf = ende < 0 ? '' : text.slice(0, ende);
			if (!/^import \{ haupttext \} from '\.\/haupttext\.mjs';$/m.test(kopf)) ohneImport.push(d);
		}
		expect(ohneImport).toEqual([]);
	});

	it('der Helfer klappt genau die Einzelheiten der Ergebniskarte auf', () => {
		const helfer = readFileSync(join(E2E, HELFER), 'utf8');
		expect(helfer).toContain("'main details.einzelheiten:not([open])'");
		expect(helfer).toContain('d.open = true');
		const karte = readFileSync('src/lib/components/Ergebniskarte.svelte', 'utf8');
		expect(karte).toMatch(/<details class="einzelheiten"/);
	});
});
