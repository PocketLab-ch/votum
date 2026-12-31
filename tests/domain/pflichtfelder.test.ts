/** Was unter einem Feld steht, das der Browser anhält. */
import { describe, expect, it } from 'vitest';
import { grundInWorten } from '#lib/pflichtfelder.js';

const lage = (was: Partial<ValidityState>) => ({ valid: false, ...was }) as ValidityState;

describe('Die Meldung unter dem Feld', () => {
	it('nennt den eigenen Satz des Felds, wenn es einen hat', () => {
		const satz = 'Der Antragswortlaut ist länger als 5000 Zeichen (5440).';
		expect(grundInWorten(lage({ customError: true }), 'textarea', satz)).toBe(satz);
	});

	it('nennt nie den Satz des Browsers, der kommt in dessen Sprache', () => {
		expect(grundInWorten(lage({ valueMissing: true }), 'text', 'Please fill out this field.')).toBe(
			'Dieses Feld muss ausgefüllt sein.'
		);
		expect(grundInWorten(lage({}), 'text', 'Invalid value.')).toBe('Diese Eingabe passt nicht.');
	});
});
