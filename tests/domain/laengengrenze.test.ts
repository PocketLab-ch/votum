import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { laengengrenze } from '#lib/laengengrenze.js';

/** Gerade so viel Feld, wie die Grenze braucht. */
function feld(wert: string, ausweg?: string) {
	const hoerer = new Map<string, () => void>();
	const f = {
		value: wert,
		validationMessage: '',
		gezeigt: 0,
		setCustomValidity: (satz: string) => void (f.validationMessage = satz),
		reportValidity: () => void f.gezeigt++,
		addEventListener: (art: string, tut: () => void) => void hoerer.set(art, tut),
		removeEventListener: () => {}
	};
	laengengrenze(5, 'Der Inhalt', ausweg)(f as unknown as HTMLTextAreaElement);
	const melde = (art: string) => (neu: string) => ((f.value = neu), hoerer.get(art)?.());
	// `change` meldet der Baustein, wenn er den Text selbst setzt (`SicherndesFeld`).
	return { f, tippe: melde('input'), setze: melde('change') };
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

describe('Der Satz am Feld', () => {
	it('sagt, wohin mit dem vollen Text, wo es einen Ort dafür gibt', async () => {
		const { ALS_UNTERLAGE } = (await import('#lib/domain/textgrenzen.js')) as unknown as { ALS_UNTERLAGE: string };
		const { f, tippe } = feld('', ALS_UNTERLAGE);
		tippe('123456');
		expect(f.validationMessage).toBe(
			'Der Inhalt ist länger als 5 Zeichen (6). Kürzen Sie ihn, und legen Sie den vollen Text als Unterlage bei.'
		);
	});

	it('gilt neu, wenn die Seite selbst einen Text ins Feld setzt', () => {
		const { f, tippe, setze } = feld('');
		tippe('123456');
		setze('123');
		expect(f.validationMessage).toBe('');
	});
});

describe('Das Feld, das sich selbst sichert', () => {
	it('meldet jeden Text, den es selbst einsetzt', () => {
		const quelle = readFileSync('src/lib/components/SicherndesFeld.svelte', 'utf8');
		// Eine einzige Zuweisung, und das Ereignis gleich dahinter.
		expect(quelle.match(/\.value = /g)).toHaveLength(1);
		expect(quelle).toMatch(/feld\.value = text;\s+feld\.dispatchEvent\(new Event\('change'/);
	});
});
