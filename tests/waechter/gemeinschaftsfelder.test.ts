/**
 * Wächter: Was `bearbeiteGemeinschaft` schreibt, steht in `GEMEINSCHAFTSFELDER`.
 *
 * Die Liste bestimmt, welche Änderungen mit vorher und nachher in den Verlauf
 * gehen. Eine Spalte, die im `UPDATE` steht und in der Liste fehlt, änderte sich
 * ohne Spur.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GEMEINSCHAFTSFELDER } from '../../src/lib/domain/gemeinschaft';
import { ANGABEN_WOERTER } from '../../src/lib/domain/verlauf';

/** Spalten mit eigenem Eintrag im Verlauf: «Lesart gesetzt», beim Wechsel zum Miteigentum. */
const EIGENER_EINTRAG = new Set(['reading_l9', 'reading_l13']);

function geschriebeneSpalten(): string[] {
	const quelle = readFileSync('src/lib/server/gemeinschaften.ts', 'utf8');
	const funktion = quelle.slice(quelle.indexOf('export async function bearbeiteGemeinschaft('));
	const befehl = /UPDATE stweg SET\n([\s\S]*?)\n\t*WHERE id = /.exec(funktion);
	if (!befehl) throw new Error('Das UPDATE in bearbeiteGemeinschaft ist nicht zu finden.');
	return [...befehl[1].matchAll(/^\t+([a-z0-9_]+) = /gm)].map((t) => t[1]);
}

const alsSpalte = (feld: string) => feld.replace(/[A-Z]/g, (b) => `_${b.toLowerCase()}`);

describe('Die Einstellungen der Gemeinschaft', () => {
	it('gehen vollständig in den Verlauf', () => {
		const spalten = geschriebeneSpalten();
		expect(spalten.length).toBeGreaterThan(20);
		expect(spalten.filter((s) => !EIGENER_EINTRAG.has(s)).sort()).toEqual(
			GEMEINSCHAFTSFELDER.map(alsSpalte).sort()
		);
	});

	it('haben im Verlauf eine Bezeichnung in Worten', () => {
		expect(GEMEINSCHAFTSFELDER.filter((f) => !(f in ANGABEN_WOERTER))).toEqual([]);
	});
});
