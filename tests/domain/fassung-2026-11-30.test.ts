/**
 * Fassung 2026-11-30 (K5, Gruppe 3, Teil B): die Karten zu einer Einstimmigkeitsklausel im Reglement. Hier
 * die Proben, dass jeder bisherige Satz verschwunden ist, der neue an genau denselben Stellen steht, die
 * Zahl der Stellen stimmt, `nachDieserFassung` abbildet, der Rat zur Vollmacht nur an der eigenen Schranke
 * vorn steht, kein neuer Satz länger als 180 Zeichen ist und sonst nichts sich ändert.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import { ERSETZUNGEN, VOLLMACHT_VOR_DER_VERSAMMLUNG, nachDieserFassung } from '#lib/rules/quorum-2026-11-30.js';
import { nachDieserFassung as nachDerVorfassung } from '#lib/rules/quorum-2026-11-29.js';
import { EIGENE_SCHRANKE_ID } from '#lib/rules/quorum-2026-11-05.js';

const NEU = holeRegelwerk('2026-11-30');
const VOR = holeRegelwerk('2026-11-29');

/** Jede Zeichenkette des Regelwerks mit ihrem Pfad; Knoten und Fragen mit Kennung statt Stelle. */
function texte(rw: Regelwerk): [string, string][] {
	const aus: [string, string][] = [];
	const lauf = (w: unknown, pfad: string): void => {
		if (typeof w === 'string') aus.push([pfad, w]);
		else if (Array.isArray(w)) w.forEach((x, i) => lauf(x, `${pfad}[${(x as { id?: string })?.id ?? i}]`));
		else if (w && typeof w === 'object') for (const [k, v] of Object.entries(w)) lauf(v, `${pfad}.${k}`);
	};
	lauf(rw, '');
	return aus;
}

/** Die Pfade, an denen ein Satz steht, je Vorkommen einmal. */
const stellen = (rw: Regelwerk, satz: string) =>
	texte(rw).flatMap(([pfad, t]) => Array<string>(t.split(satz).length - 1).fill(pfad));

/** Die Vorfassung mit den Ersetzungen dieser Fassung. */
const ersetzt = (): Regelwerk =>
	JSON.parse(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(VOR)));

describe('Fassung 2026-11-30', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('führt die drei Ersetzungen aus Teil B aus', () => {
		expect(ERSETZUNGEN.map(([, , n]) => n)).toEqual([1, 1, 2]);
	});

	it.each(ERSETZUNGEN.map(([alt, neu, n]) => [alt.slice(0, 60), alt, neu, n] as const))(
		'«%s…» steht nicht mehr, der neue Satz an denselben Stellen',
		(_kurz, alt, neu, n) => {
			const vorher = stellen(VOR, alt);
			expect(vorher).toHaveLength(n);
			expect(stellen(NEU, alt)).toEqual([]);
			expect(stellen(NEU, neu)).toEqual(vorher);
			expect(stellen(VOR, neu)).toEqual([]);
		}
	);

	it('bildet mit `nachDieserFassung` jeden bisherigen Satz auf den neuen ab', () => {
		for (const [alt, neu] of ERSETZUNGEN) {
			expect(nachDerVorfassung(alt)).toContain(alt);
			expect(nachDieserFassung(alt)).toBe(nachDerVorfassung(alt).split(alt).join(neu));
			expect(nachDieserFassung(alt)).not.toContain(alt);
		}
	});

	it('stellt den Rat zur Vollmacht nur an der eigenen Schranke an den Anfang des Wegs', () => {
		const schranke = NEU.knoten.find((k) => k.id === EIGENE_SCHRANKE_ID)!;
		expect(schranke.einstimmigkeitsweg?.startsWith(VOLLMACHT_VOR_DER_VERSAMMLUNG)).toBe(true);
		// Die Schwesterkarte trägt den Rat nicht, und keine andere Karte.
		for (const k of NEU.knoten) {
			if (k.id === EIGENE_SCHRANKE_ID) continue;
			expect(JSON.stringify(k)).not.toContain(VOLLMACHT_VOR_DER_VERSAMMLUNG);
		}
		// Der Rest des Wegs bleibt: hinter dem Rat beginnt der bisherige Weg.
		expect(schranke.einstimmigkeitsweg).toContain('Das qualifizierte Mehr heisst: Mehr als die Hälfte');
	});

	it('hält jeden neuen Satz bei höchstens 180 Zeichen', () => {
		for (const [, neu] of ERSETZUNGEN) {
			for (const s of saetze(neu) as string[]) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		}
		for (const s of saetze(VOLLMACHT_VOR_DER_VERSAMMLUNG) as string[])
			expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});

	it('ändert sonst nichts: Mehr, Typen, Fragen und Lesarten wie in der Vorfassung', () => {
		const { fassung: _f1, freigabevermerk: v1, ...neu } = NEU;
		const { fassung: _f2, freigabevermerk: v2, ...vor } = ersetzt();
		// Geändert ist nur der Weg der eigenen Schranke (Vollmacht vorn); die Ersetzungen decken die Hinweise.
		const ohneVollmacht = (k: Regelwerk['knoten'][number]) =>
			k.id === EIGENE_SCHRANKE_ID && k.einstimmigkeitsweg
				? { ...k, einstimmigkeitsweg: k.einstimmigkeitsweg.slice(VOLLMACHT_VOR_DER_VERSAMMLUNG.length) }
				: k;
		expect({ ...neu, knoten: neu.knoten.map(ohneVollmacht) }).toEqual(vor);
		expect(v1.startsWith(v2)).toBe(true);
		expect(NEU.fragen).toEqual(VOR.fragen);
		for (const k of NEU.knoten) {
			const v = VOR.knoten.find((x) => x.id === k.id)!;
			expect([k.typ, k.kopfbasis, k.quotenbasis, k.rechtsgrundlage, k.lesart], k.id).toEqual([
				v.typ,
				v.kopfbasis,
				v.quotenbasis,
				v.rechtsgrundlage,
				v.lesart === undefined
					? undefined
					: expect.objectContaining({
							kennung: v.lesart.kennung,
							andere: expect.objectContaining({ typ: v.lesart.andere.typ, kopfbasis: v.lesart.andere.kopfbasis })
						})
			]);
		}
	});

	it('lässt die Vorfassung unangetastet', () => {
		for (const [alt] of ERSETZUNGEN) expect(JSON.stringify(VOR)).toContain(JSON.stringify(alt).slice(1, -1));
	});
});
