/** Der Ausgang der Gegenhälfte darf sich nicht still ändern (S4-5). */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Über einen berechneten Pfad, damit svelte-check die untypisierten Drehbücher nicht mitliest. */
const { DURCH, kreuzAbgleich, kreuzErwartung, kreuzgegenhaelfte, kreuzSchwaecher } = await import(join(process.cwd(), 'e2e', 'fremdbetreiber-kreuz.mjs'));

const p = (weg: string, ausgang: string) => ({ weg, feld: 'id', ausgang });
const WEITER = 'B abgelehnt, A weiter';

describe('kreuzSchwaecher', () => {
	it('lässt den gemessenen Stand durch', () => {
		const protokoll = [p('b', 'beide abgelehnt'), p('a', DURCH)];
		expect(kreuzErwartung(protokoll)).toEqual({ 'a [id]': DURCH, 'b [id]': 'beide abgelehnt' });
		expect(kreuzSchwaecher(protokoll, kreuzErwartung(protokoll), true)).toEqual([]);
	});

	it.each([
		[DURCH, WEITER],
		[DURCH, 'beide abgelehnt'],
		[DURCH, 'Gegenhälfte nicht gefüllt'],
		[WEITER, 'beide abgelehnt'],
		[WEITER, 'B abgelehnt, A ohne Antwort oder 500'],
		[WEITER, 'nicht gefüllt']
	])('meldet «%s» → «%s», auch im Teillauf', (soll, ist) => {
		for (const ganz of [true, false]) {
			expect(kreuzSchwaecher([p('a', ist)], { 'a [id]': soll }, ganz)).toEqual([`a [id]: «${ist}» statt «${soll}»`]);
		}
	});

	it('meldet verschwundene, neue und stärkere Ausgänge nur im ganzen Lauf', () => {
		expect(kreuzSchwaecher([], { 'a [id]': DURCH }, true)).toHaveLength(1);
		expect(kreuzSchwaecher([], { 'a [id]': DURCH }, false)).toEqual([]);
		expect(kreuzSchwaecher([p('a', DURCH)], {}, true)).toHaveLength(1);
		expect(kreuzSchwaecher([p('a', DURCH)], { 'a [id]': WEITER }, true)).toHaveLength(1);
		expect(kreuzSchwaecher([p('a', DURCH)], { 'a [id]': WEITER }, false)).toEqual([]);
	});

	it('hängt am Ausgang, den die Gegenhälfte wirklich meldet', () => {
		const absage = { gefuellt: true, status: 404, satz: 'fremd' };
		expect(kreuzgegenhaelfte(absage, { gefuellt: true, status: 200 })).toBe(DURCH);
		expect(kreuzgegenhaelfte(absage, { gefuellt: true, status: 400, satz: 'später' })).toBe(WEITER);
	});

	it('schreibt die Erwartung nur aus einem ganzen Lauf ohne Befund', () => {
		const geschrieben: unknown[] = [];
		const lauf = (o: object) =>
			kreuzAbgleich({ protokoll: [p('a', WEITER)], befunde: 0, nur: false, schreiben: true, erwartet: { 'a [id]': DURCH }, schreibe: (e: unknown) => geschrieben.push(e), ...o });
		expect(() => lauf({ befunde: 1 })).toThrow(/ohne Befund/);
		expect(() => lauf({ nur: true })).toThrow(/KREUZ_NUR/);
		expect(lauf({ schreiben: false }).rot).toHaveLength(1);
		expect(geschrieben).toEqual([]);
		expect(lauf({})).toEqual({ rot: [], geaendert: [`a [id]: «${WEITER}» statt «${DURCH}»`] });
		expect(geschrieben).toEqual([{ 'a [id]': WEITER }]);
		// Ob der Lauf ganz war, sagt KREUZ_NUR: im Teillauf fehlt ein Weg mit Absicht.
		expect(lauf({ protokoll: [], schreiben: false, nur: true }).rot).toEqual([]);
		expect(lauf({ protokoll: [], schreiben: false }).rot).toHaveLength(1);
	});

	it('hat eine gemessene Erwartung und hängt im Lauf', () => {
		const erwartet = JSON.parse(readFileSync('e2e/fremdbetreiber-kreuz-erwartet.json', 'utf8')) as Record<string, string>;
		const schluessel = Object.keys(erwartet);
		expect(schluessel.length).toBeGreaterThanOrEqual(300);
		expect(schluessel).toEqual([...schluessel].sort());
		for (const weg of ['vertretungBeenden', 'nutzniessung?/beenden']) {
			expect(schluessel.filter((s) => s.includes(weg) && erwartet[s] === DURCH), weg).not.toEqual([]);
		}
		expect(readFileSync('e2e/fremdbetreiber.mjs', 'utf8')).toMatch(/\n\t\t\trot\.push\(\.\.\.abgleich\.rot\);/);
	});
});
