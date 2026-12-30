/**
 * Der DER-Leser endet bei jeder Eingabe.
 *
 * Er liest Dateien, die jemand mitbringt, und Antworten eines fremden Dienstes.
 * Was er nicht versteht, lehnt er ab; er liest nie rückwärts und nie endlos.
 */
import { describe, expect, it } from 'vitest';
import { DerFehler, folge, kinder, lies, schreibe, SEQUENCE } from '#lib/domain/asn1.js';
import { leseAntwort } from '#lib/domain/rfc3161.js';

const hex = (t: string) => Uint8Array.from(t.split(' ').map((b) => parseInt(b, 16)));

describe('Längenangaben', () => {
	it('lehnt acht Bytes ab, deren Länge das oberste Bit setzt', () => {
		const daten = hex('30 06 30 84 ff ff ff fa');
		expect(() => lies(daten.subarray(2))).toThrow(DerFehler);
		expect(() => kinder(lies(daten).element)).toThrow(DerFehler);
		expect(() => leseAntwort(daten)).toThrow(DerFehler);
	});

	it('nennt eine Antwort ohne die nötigen Glieder unlesbar', () => {
		for (const t of ['30 00', '30 02 30 00', '30 07 30 03 02 01 00 30 00']) {
			expect(() => leseAntwort(hex(t)), t).toThrow(DerFehler);
		}
	});

	it.each(['30 84 80 00 00 00', '30 84 ff ff ff ff', '30 82 01', '30 84', '30 85 01 01 01 01 01', '30 80', '30'])(
		'lehnt «%s» ab',
		(t) => {
			expect(() => lies(hex(t))).toThrow(DerFehler);
		}
	);

	it('liest lange Längen weiterhin', () => {
		const inhalt = new Uint8Array(70_000).fill(1);
		expect(lies(schreibe(SEQUENCE, inhalt)).element.inhalt).toHaveLength(70_000);
	});

	it('lehnt eine Folge mit übermässig vielen Gliedern ab', () => {
		expect(() => folge(new Uint8Array(200_000).fill(0))).toThrow(DerFehler);
	});

	it('endet bei beliebigen kurzen Eingaben', () => {
		let x = 7;
		for (let n = 0; n < 20_000; n++) {
			const daten = Uint8Array.from({ length: 4 + (n % 20) }, () => (x = (x * 48271) % 2147483647) & 0xff);
			daten[0] = 0x30;
			daten[1] = daten.length - 2;
			try {
				for (const e of kinder(lies(daten).element)) kinder(e);
			} catch (f) {
				expect(f).toBeInstanceOf(DerFehler);
			}
		}
	});
});
