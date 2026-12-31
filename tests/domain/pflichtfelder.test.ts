/** Was unter einem Feld steht, das der Browser anhält. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deutschePflichtfelder, grundInWorten } from '#lib/pflichtfelder.js';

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

describe('Während jemand tippt', () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	/** So viel Dokument, wie das Modul braucht; zählt, wie oft der Absatz neu geschrieben wird. */
	function aufbau() {
		const hoerer = new Map<string, (e: unknown) => void>();
		const gesagt: string[] = [];
		const absatz = {
			isConnected: false, id: '', className: '', setAttribute: () => {},
			remove: () => void (absatz.isConnected = false),
			get textContent() { return gesagt.at(-1) ?? ''; },
			set textContent(t: string) { gesagt.push(t); }
		};
		vi.stubGlobal('document', {
			createElement: () => absatz,
			addEventListener: (art: string, tut: (e: unknown) => void) => void hoerer.set(art, tut),
			removeEventListener: () => {}
		});
		vi.stubGlobal('requestAnimationFrame', () => 0);
		const feld = {
			type: 'textarea', form: null, validationMessage: '', validity: { valid: true, customError: false },
			closest: () => null, after: () => void (absatz.isConnected = true), focus: () => {},
			getAttribute: () => null, setAttribute: () => {}, removeAttribute: () => {}
		};
		deutschePflichtfelder();
		const tippe = (satz: string) => {
			feld.validationMessage = satz;
			feld.validity = { valid: satz === '', customError: satz !== '' };
			hoerer.get('input')?.({ target: feld });
		};
		return { gesagt, absatz, tippe, halte: () => hoerer.get('invalid')?.({ target: feld, preventDefault: () => {} }) };
	}

	it('kommt der geänderte Satz einmal nach der Pause, nicht bei jedem Anschlag', () => {
		vi.useFakeTimers();
		const { gesagt, absatz, tippe, halte } = aufbau();
		tippe('zu lang (12).');
		halte();
		expect(gesagt).toEqual(['zu lang (12).']);
		for (const n of [11, 10, 9]) {
			tippe(`zu lang (${n}).`);
			vi.advanceTimersByTime(200);
		}
		expect(gesagt).toHaveLength(1);
		vi.advanceTimersByTime(2000);
		expect(gesagt).toEqual(['zu lang (12).', 'zu lang (9).']);
		tippe('');
		expect(absatz.isConnected).toBe(false);
	});
});
