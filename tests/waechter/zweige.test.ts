import { describe, expect, it } from 'vitest';
import { ungepruefteZweige, zweige } from './zweige';

/** Das Hilfsmittel für die Zweigproben (S6-10) selbst. */
describe('Zweige eines Musters', () => {
	it('findet jede Alternative auf jeder Tiefe, nicht in Zeichenklassen und nicht hinter einem Rückstrich', () => {
		expect(zweige('a|b(?:c|d)[|]\\|').map((z) => [z.text, z.ohne])).toEqual([
			['c', 'a|b(?:d)[|]\\|'],
			['d', 'a|b(?:c)[|]\\|'],
			['a', 'b(?:c|d)[|]\\|'],
			['b(?:c|d)[|]\\|', 'a']
		]);
	});

	it('liest Vor- und Rückschau und benannte Gruppen', () => {
		expect(zweige('(?<!x|y)z(?=u|v)(?<n>p|q)').map((z) => z.text)).toEqual(['x', 'y', 'u', 'v', 'p', 'q']);
	});

	it('bricht an einer offenen oder überzähligen Klammer ab', () => {
		expect(() => zweige('(a|b')).toThrow(/offene Klammer/);
		expect(() => zweige('a|b)')).toThrow(/ohne Gegenstück/);
	});

	it('meldet einen Zweig, den keine Probe trennt, auch wenn ein anderes Muster ihn deckt', () => {
		expect(ungepruefteZweige([/ab|cd/], ['ab', 'cd'])).toEqual([]);
		expect(ungepruefteZweige([/ab|cd/], ['ab'])).toEqual(['Muster 0: cd']);
		expect(ungepruefteZweige([/ab|cd/, /cd/], ['ab', 'cd'])).toEqual(['Muster 0: cd']);
	});
});
