/** Umordnen am Abend, ohne an Behandeltem vorbeizukommen (30.12.2026). */
import { describe, expect, it } from 'vitest';
import { behaltBehandeltes, versetze, verletztBehandeltes } from '#lib/domain/traktandenbaum.js';

const l = (s: string) => s.split('');

describe('Umordnen neben Behandeltem', () => {
	it.each([
		['nichts fest', 'abcd', 'dcba', '', null],
		['dahinter umgestellt', 'abcd', 'abdc', 'b', null],
		['von vorn nach hinten', 'abcd', 'bcad', 'b', null],
		['von hinten davor', 'abcd', 'dabc', 'b', { fest: 'b', davor: 'd' }],
		['zwei Behandelte vertauscht', 'abcd', 'bacd', 'ab', { fest: 'a', davor: 'b' }],
		['neu Dazugekommenes davor', 'abc', 'xabc', 'a', { fest: 'a', davor: 'x' }]
	])('%s', (_wie, alt, neu, fest, erwartet) => {
		expect(verletztBehandeltes(l(alt), l(neu), new Set(l(fest)))).toEqual(erwartet);
	});

	it.each([
		['ohne eigene Folge des Hauses', 'abcd', 'dabc', 'd', 'dabc'],
		['vor den Nächsten im Haus', 'acbd', 'abdc', 'd', 'adcb'],
		['an eine freie Stelle dazwischen', 'acbd', 'adbc', 'd', 'acdb'],
		['ans Ende', 'acbd', 'bcda', 'a', 'cbda']
	])('versetzt nur eines: %s', (_wie, alt, vorbild, id, erwartet) => {
		expect(versetze(l(alt), l(vorbild), id).join('')).toBe(erwartet);
	});

	it('lässt den Anfang bis zum letzten Behandelten stehen und ordnet den Rest', () => {
		expect(behaltBehandeltes(l('abcde'), l('edcba'), new Set(['b'])).join('')).toBe('abedc');
		expect(behaltBehandeltes(l('abc'), l('cba'), new Set()).join('')).toBe('cba');
	});
});
