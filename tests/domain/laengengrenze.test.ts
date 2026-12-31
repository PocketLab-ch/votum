import { describe, expect, it } from 'vitest';
import { laengengrenze } from '#lib/laengengrenze.js';

/** Gerade so viel Feld, wie die Grenze braucht. */
function feld(wert: string) {
	let hoert = () => {};
	const f = {
		value: wert,
		validationMessage: '',
		gezeigt: 0,
		setCustomValidity: (satz: string) => void (f.validationMessage = satz),
		reportValidity: () => void f.gezeigt++,
		addEventListener: (_: string, tut: () => void) => void (hoert = tut),
		removeEventListener: () => {}
	};
	laengengrenze(5, 'Der Inhalt')(f as unknown as HTMLTextAreaElement);
	return { f, tippe: (neu: string) => ((f.value = neu), hoert()) };
}

describe('Ein zu langer Text im Browser', () => {
	it('bleibt ganz stehen und hält das Feld an, bis er passt', () => {
		const { f, tippe } = feld('');
		tippe('123456');
		expect(f.value).toBe('123456');
		expect(f.validationMessage).toBe('Der Inhalt ist länger als 5 Zeichen (6).');
		tippe('1234567');
		expect(f.gezeigt).toBe(1);
		tippe('12\n45');
		expect(f.validationMessage).toMatch(/\(6\)/);
		tippe('😀😀😀😀😀');
		expect(f.validationMessage).toBe('');
	});

	it('darf bleiben, wie er geladen wurde, oder kürzer werden', () => {
		const { f, tippe } = feld('12345678');
		tippe('1234567');
		expect(f.validationMessage).toBe('');
		tippe('123456789');
		expect(f.validationMessage).toMatch(/länger als 5/);
	});
});
