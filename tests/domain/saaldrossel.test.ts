import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { imSaalfenster, SAALFENSTER_MS, SAALMELDUNGEN_JE_ABSENDER, saalmeldungFrei } from '$lib/domain/saaldrossel';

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
