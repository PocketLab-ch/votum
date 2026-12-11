/**
 * Der Name der Zeitstempelstelle ohne die Maskierung von RFC 4514 (K4, Bündel Z, 20.11.2026).
 * Anlass: Am Durchstich vom 13.11.2026 stand DigiCert als «DigiCert\, Inc.» auf der Siegelseite,
 * in der Bemerkung und in der Probe (Pendenz «Name der Stelle mit Escape-Zeichen»).
 */
import { describe, expect, it } from 'vitest';
import { dnWertLesbar } from '#lib/server/dn-wert.js';

describe('Wert aus dem Namen eines Zertifikats', () => {
	it('löst ein maskiertes Komma auf', () => {
		expect(dnWertLesbar('DigiCert\\, Inc.')).toBe('DigiCert, Inc.');
	});

	it('löst Hexpaare als UTF-8 auf und lässt Unmaskiertes stehen', () => {
		expect(dnWertLesbar('Z\\C3\\BCrich')).toBe('Zürich');
		expect(dnWertLesbar('Stelle \\"A\\" \\+ B\\\\C')).toBe('Stelle "A" + B\\C');
		expect(dnWertLesbar('freetsa.org')).toBe('freetsa.org');
		expect(dnWertLesbar('Ende\\')).toBe('Ende\\');
	});
});
