/**
 * Das Wörterverzeichnis des Handbuchs (K5, Gruppe 2, Teil E): Bezugsgrösse, Kopfbasis, Wertquote im Ausstand,
 * Lesart und Eimer stehen im Abschnitt «Begriffe», nach «Mehrheitserfordernis», und die zwei Stellen im Text,
 * an denen «Eimer» und «Lesart L13» zuerst stehen, verweisen dorthin oder erklären sich.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const handbuch = readFileSync(join(wurzel, 'docs/versammlung-fuehren.md'), 'utf-8');
const flach = (t: string) => t.replace(/\s+/g, ' ');

/** Der Abschnitt «Begriffe» bis zur nächsten Überschrift gleicher Stufe oder zum Ende. */
function begriffe(): string {
	const anfang = handbuch.indexOf('\n## Begriffe\n');
	expect(anfang, 'Abschnitt «Begriffe» fehlt im Handbuch').toBeGreaterThan(-1);
	const rest = handbuch.slice(anfang + 1);
	const ende = rest.slice(3).search(/\n## /);
	return flach(ende < 0 ? rest : rest.slice(0, ende + 3));
}

const NEU = ['Bezugsgrösse', 'Kopfbasis', 'Wertquote im Ausstand', 'Lesart', 'Eimer'];

describe('Handbuch: Begriffe (K5, Gruppe 2, Teil E)', () => {
	it('führt die fünf Begriffe nach «Mehrheitserfordernis», in dieser Reihenfolge', () => {
		const text = begriffe();
		const stellen = ['Mehrheitserfordernis', ...NEU].map((b) => text.indexOf(`**${b}** — `));
		for (const [i, s] of stellen.entries()) expect(s, ['Mehrheitserfordernis', ...NEU][i]).toBeGreaterThan(-1);
		expect([...stellen].sort((a, b) => a - b)).toEqual(stellen);
		// Direkt nach «Mehrheitserfordernis», vor «Beschlussfähigkeit».
		expect(stellen[stellen.length - 1]).toBeLessThan(text.indexOf('**Beschlussfähigkeit** — '));
	});

	it('trägt den Wortlaut der Einträge', () => {
		const text = begriffe();
		expect(text).toContain('**Bezugsgrösse** — Die Zahl, an der eine Mehrheit gemessen wird. «Nötig 6 von 10 Kopfstimmen» heisst: Die Bezugsgrösse ist 10.');
		expect(text).toContain('Für nützliche bauliche Massnahmen im Stockwerkeigentum hat das Bundesgericht die Zählung der Anwesenden und Vertretenen bestätigt (BGE 144 III 510 E. 2.2.4); Votum zählt dort immer so.');
		expect(text).toContain('Ist die Gemeinschaft in Votum als Miteigentum angelegt (Schritt 1), zählt Votum immer alle, auch bei nützlichen baulichen Massnahmen.');
		expect(text).toContain('Wendet Votum eine Bestimmung Ihres Reglements an, zählt es nach ihr.');
		expect(text).toContain('Jede Stimme, die bei einem Traktandum zählt, liegt in genau einem davon; wer dort im Ausstand ist, in keinem.');
		expect(text).toContain('(Lesart L1; Vorgabe: Sie bleibt darin).');
		expect(text).toContain('Die Liste steht unter [«Lesarten der Gemeinschaft»](#lesarten-der-gemeinschaft); «Lesart L13» meint dort die Frage Nummer 13.');
		expect(text).toContain('Warum es nie weniger sein dürfen, steht in Schritt 13 unter «Fünf Eimer, nie vier».');
		// Öffentlich: keine Entscheidnummern, Prüfrunden oder internen Pfade.
		expect(text).not.toMatch(/Entscheid \d|Runde \d|\.auftraege|quellen\//);
	});

	it('erklärt «Eimer» und «Lesart L13» an der Stelle, wo sie zuerst stehen', () => {
		const text = flach(handbuch);
		expect(text).toContain(
			'Sie nimmt die Partei aus allen Eimern, also aus allen getrennten Zählungen der Abstimmung (siehe [Begriffe](#begriffe) am Ende): Ihre Kopfstimmen und ihre Wertquoten zählen bei diesem Traktandum nicht mehr mit.'
		);
		expect(text).toContain(
			'(BGE 144 III 510 E. 2.2.4). Steht im Reglement keine solche Regel, stellt sich bei den Köpfen dieselbe Frage; ausser bei nützlichen baulichen Massnahmen wählen Sie die Zählweise dann auf der Seite «Lesarten» (Zählweise der Köpfe, Lesart L13).'
		);
		expect(text).not.toContain('190 f. ad Art. 712m; Lesart L13)');
	});
});
