import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	imSaalfenster,
	saalabsender,
	SAALFENSTER_MS,
	SAALMELDUNGEN_JE_ABSENDER,
	saalmeldungFrei
} from '#lib/domain/saaldrossel.js';

/** Die Bremse je Absender (V2, Produktentscheid 01.12.2026: etwa 60 in zehn Minuten). */
describe('Saalmeldungen je Absender', () => {
	const jetzt = 1_000_000_000;

	it('steht bei 60 in zehn Minuten', () => {
		expect(SAALMELDUNGEN_JE_ABSENDER).toBe(60);
		expect(SAALFENSTER_MS).toBe(600_000);
	});

	it('nimmt die sechzigste an und die einundsechzigste nicht', () => {
		expect(saalmeldungFrei(Array(59).fill(jetzt), jetzt)).toBe(true);
		expect(saalmeldungFrei(Array(60).fill(jetzt), jetzt)).toBe(false);
	});

	it('gibt nach zehn Minuten wieder frei', () => {
		const alt = Array(60).fill(jetzt);
		expect(saalmeldungFrei(alt, jetzt + SAALFENSTER_MS - 1)).toBe(false);
		expect(saalmeldungFrei(alt, jetzt + SAALFENSTER_MS)).toBe(true);
		expect(imSaalfenster(alt, jetzt + SAALFENSTER_MS)).toEqual([]);
	});

	it('bekommt die Adresse vom Haken; ohne sie wäre sie im Betrieb still aus', () => {
		expect(readFileSync('src/hooks.server.ts', 'utf8')).toMatch(/^\tevent\.locals\.herkunft = herkunft\(event\);$/m);
	});

	it('sperrt nicht für immer, wenn die Uhr zurückspringt', () => {
		expect(saalmeldungFrei(Array(60).fill(jetzt + 2 * SAALFENSTER_MS), jetzt)).toBe(true);
	});
});

/** S6-2: Über IPv6 zählt das Netz (/64), nicht die volle Adresse. */
describe('Wonach die Bremse einen Absender zählt', () => {
	it('zählt zwei Adressen aus demselben /64 als einen Absender', () => {
		expect(saalabsender('2001:db8:aa:1::1')).toBe(saalabsender('2001:db8:aa:1:ffff:1234:5678:9abc'));
		expect(saalabsender('2001:0DB8:00AA:0001:0:0:0:7')).toBe('2001:db8:aa:1::/64');
	});

	it('trennt Adressen aus verschiedenen /64', () => {
		expect(saalabsender('2001:db8:aa:1::1')).not.toBe(saalabsender('2001:db8:aa:2::1'));
	});

	it('lässt IPv4 bei der vollen Adresse, auch in der Form über IPv6', () => {
		expect(saalabsender('192.0.2.7')).toBe('192.0.2.7');
		expect(saalabsender('::ffff:192.0.2.7')).toBe('192.0.2.7');
		expect(saalabsender('0:0:0:0:0:ffff:c000:207')).toBe('192.0.2.7');
		expect(saalabsender('192.0.2.7')).not.toBe(saalabsender('192.0.2.8'));
	});

	it('zählt eine Zone nicht mit und kürzt am Anfang und am Ende', () => {
		expect(saalabsender('fe80::1%eth0')).toBe('fe80:0:0:0::/64');
		expect(saalabsender('::1')).toBe('0:0:0:0::/64');
		expect(saalabsender('2001:db8::')).toBe('2001:db8:0:0::/64');
	});

	it('zählt, was keine Adresse ist, nach dem ganzen Text statt gar nicht', () => {
		expect(saalabsender('1:2:3:4:5:6:7:8:9')).toBe('1:2:3:4:5:6:7:8:9');
		expect(saalabsender('1::2::3')).toBe('1::2::3');
		expect(saalabsender('fremd')).toBe('fremd');
	});

	it('bremst im Speicher nach diesem Schlüssel, nicht nach der vollen Adresse', () => {
		expect(readFileSync('src/lib/server/saaleinstieg.ts', 'utf8')).toMatch(
			/const schluessel = `\$\{merkmal\}\\n\$\{saalabsender\(absender\)\}`;/
		);
	});
});
