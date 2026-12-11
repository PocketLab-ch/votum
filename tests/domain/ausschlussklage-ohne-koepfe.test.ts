/**
 * Der Satz an der Ausschlussklage für eine Regel ohne Köpfe (K3 Block B, Erhebung N16).
 *
 * Eine Regel, die die Köpfe nicht zählt, ist an der Karte mit `einordnen` gemischt; der Satz nannte
 * dafür nur Beispiele wie «bei den Köpfen mehr, bei den Wertquoten weniger», die auf sie nicht passen.
 * Sie bekommt ihren eigenen Grund; die Regel mit Köpfen behält die Beispiele.
 */
import { describe, expect, it } from 'vitest';
import { holeRegelwerk } from '#lib/rules/index.js';
import { AUSSCHLUSSKLAGE_KNOTEN, ergebniskarte, erfordernisAusKnoten } from '#lib/domain/entscheidbaum.js';
import { knotenNachLesart, LESARTEN_VORGABE } from '#lib/domain/lesarten.js';
import { karteMitReglement, wendeReglementAn, type Reglementsregel } from '#lib/domain/reglement.js';

const RW = holeRegelwerk();
const KNOTEN = RW.knoten.find((k) => k.id === AUSSCHLUSSKLAGE_KNOTEN)!;

function satz(u: Partial<Reglementsregel>) {
	const hergeleitet = erfordernisAusKnoten(RW, KNOTEN);
	const regel: Reglementsregel = {
		id: 'r1',
		stwegId: 's1',
		geschaeftsart: KNOTEN.geschaeftsart!,
		knotenId: null,
		kopfbasis: 'anwesend_vertreten',
		kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
		quotenbasis: 'keine',
		quotenSchwelle: null,
		fundstelle: 'Reglement Art. 31 (erfunden)',
		enthaltungZaehltMit: true,
		...u
	};
	const a = wendeReglementAn(hergeleitet, [regel], null, LESARTEN_VORGABE);
	const k = karteMitReglement(
		ergebniskarte(RW, knotenNachLesart(RW, KNOTEN, LESARTEN_VORGABE)),
		a.regel,
		a.vorbehalt,
		null,
		null,
		a.lesart,
		hergeleitet
	);
	return { vorbehalt: a.vorbehalt, text: k.reglementsvorbehalt ?? '' };
}

describe('Ausschlussklage, Regel ohne Köpfe', () => {
	it('nennt als Grund, dass sie die Köpfe nicht zählt, nicht die Beispiele mit Köpfen', () => {
		const ohne = satz({
			kopfSchwelle: null,
			kopfbasis: null as never,
			quotenbasis: 'anwesend_vertreten',
			quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' }
		});
		expect(ohne.vorbehalt).toBe('gemischt');
		// Ab 2026-12-20 in zwei Sätzen (Schritt 8, Frage 4, `GETEILT_IM_KASTEN`); bis 2026-12-19 «weil sie die Köpfe nicht zählt».
		expect(ohne.text).toContain('Sie zählt die Köpfe nicht, die das Gesetz hier verlangt');
		expect(ohne.text).not.toContain('bei den Köpfen mehr');
	});

	it('behält für eine gemischte Regel mit Köpfen die Beispiele', () => {
		// Höherer Anteil, aber nur an den Anwesenden gemessen (das Gesetz zählt alle ausser den Betroffenen).
		const mit = satz({ kopfSchwelle: { zaehler: 2, nenner: 3, art: 'mindestens' } });
		expect(mit.vorbehalt).toBe('gemischt');
		expect(mit.text).toContain('bei den Köpfen mehr verlangt');
	});
});
