import { describe, expect, it } from 'vitest';
import { begrenzteAuswahl, HOECHSTE_AUSWAHL } from '#lib/domain/auswahlliste.js';

const parteien = (n: number) => Array.from({ length: n }, (_, i) => `partei-${i}`);

describe('begrenzteAuswahl', () => {
	it('lässt einen Saal mit 200 Parteien durch, in der Reihenfolge der Maske', () => {
		expect(begrenzteAuswahl(parteien(200), 'partei')).toEqual(parteien(200));
	});
	it('nimmt Doppelte heraus', () => {
		expect(begrenzteAuswahl(['a', 'b', 'a'], 'partei')).toEqual(['a', 'b']);
	});
	it('nimmt genau die Grenze und weist eine mehr ab, auch wenn es lauter gleiche sind', () => {
		expect(begrenzteAuswahl(parteien(HOECHSTE_AUSWAHL), 'partei')).toHaveLength(HOECHSTE_AUSWAHL);
		expect(() => begrenzteAuswahl(Array(HOECHSTE_AUSWAHL + 1).fill('a'), 'partei')).toThrow(/Höchstens 500/);
	});
});
