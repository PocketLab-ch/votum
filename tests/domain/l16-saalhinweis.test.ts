/**
 * Der Hinweis an die Leitung einer zweiten nur nach L16 (Entscheid 0073, K3 Block C, Erhebung N19).
 *
 * Kern und Verdrahtung: Die Probe über den Quelltext wird rot, wenn eine der beiden Leitungen
 * (Haus und gemeinsamer Abend) den Satz nicht mehr einbindet; der Durchstich am Abend fährt nur
 * gegen den Dev-Stapel.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { L16_SAAL, l16SaalHinweis } from '#lib/domain/lesarten.js';
import { l5Vertreten, neuAnZweiterHinweis } from '#lib/domain/mehrhinweise.js';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lies = (pfad: string) => readFileSync(join(WURZEL, pfad), 'utf8');

describe('L16 im Saal', () => {
	it('gilt nur an einer zweiten nach der Einstellung, ohne das Quorum einer ersten', () => {
		expect(l16SaalHinweis({ stufe: 'zweite', stufeNachLesart: true }, false)).toBe(L16_SAAL);
		expect(l16SaalHinweis({ stufe: 'zweite', stufeNachLesart: true }, true)).toBeNull();
		expect(l16SaalHinweis({ stufe: 'zweite', stufeNachLesart: false }, false)).toBeNull();
		expect(l16SaalHinweis({ stufe: 'zweite' }, false)).toBeNull();
		expect(l16SaalHinweis({ stufe: 'erste', stufeNachLesart: true }, false)).toBeNull();
	});

	it('nennt die Einstellung, die Folge und was die Leitung tut', () => {
		expect(L16_SAAL).toContain('Lesart L16');
		expect(L16_SAAL).toContain('angefochten');
		expect(L16_SAAL).toContain('vor der Abstimmung');
		expect(L16_SAAL).toContain('nichtig');
		expect(L16_SAAL).toContain('Vollmachten');
	});

	it('steht in beiden Leitungen unter den Hinweisen vor der Abstimmung', () => {
		const haus = lies('src/routes/versammlungen/[id=kennung]/leitung/+page.server.ts');
		expect(haus).toMatch(/l16SaalHinweis\(versammlung, ersteErreicht\)/);
		expect(haus).toMatch(/if \(l16\) neu\.push\(l16\)/);
		const abend = lies('src/routes/tage/[id=kennung]/leitung/+page.server.ts');
		expect(abend).toMatch(/l16SaalHinweis\(v, await erreichtQuorumEinerErsten\(op, einHaus\.meetingId\)\)/);
		expect(abend).toMatch(/neu\.push\(l16DesHauses\)/);
	});

	it('reicht die Regel der ersten Stufe an den Satz zu den Anwesenden (K5 Gruppe 3, Nr 119; Codeprüfung R2-N2)', () => {
		// M1 der Codeprüfung: die Regel der zweiten einzureichen, ergäbe im Saal eine falsche Schwelle.
		const haus = lies('src/routes/versammlungen/[id=kennung]/leitung/+page.server.ts');
		expect(haus).toMatch(/anwesenheitsregeln\.erste \?\? null/);
		const abend = lies('src/routes/tage/[id=kennung]/leitung/+page.server.ts');
		expect(abend).toMatch(/\(await holeAnwesenheitsregeln\(op, stwegDesHauses\)\)\.erste \?\? null/);
		expect(abend).toMatch(/neueAnZweiterDesHauses\.size > 0/);
	});
});

describe('L5 im Saal mit den vertretenen Wertquoten (Entscheid 0074, Erhebung Nr 112)', () => {
	it('nennt die Zahl unter der Wahl «drittel» im Saal und sonst nicht', () => {
		const v = { quoten: 412, gesamt: 1000 };
		expect(l5Vertreten(v)).toContain('412 von 1000 Wertquoten anwesend oder vertreten');
		expect(l5Vertreten({ ...v, eigentuemer: 5, eigentuemerGesamt: 12 })).toContain(
			'5 von 12 Eigentümern mit 412 von 1000 Wertquoten'
		);
		// Keine Schwelle der Nichtigkeit (Fachprüfung K3C-F-2).
		expect(l5Vertreten(v)).not.toMatch(/nichtig/);
		expect(l5Vertreten(null)).toBe('');
		expect(l5Vertreten({ quoten: 0, gesamt: 0 })).toBe('');
		expect(neuAnZweiterHinweis('drittel', true, true, v)).toContain('412 von 1000');
		expect(neuAnZweiterHinweis('drittel', false, true, v)).not.toContain('412 von 1000');
		expect(neuAnZweiterHinweis('erste', true, true, v)).not.toContain('412 von 1000');
		// Ohne Zahlen wie bisher.
		expect(neuAnZweiterHinweis('drittel', true, true)).toBe(neuAnZweiterHinweis('drittel', true, true, null));
	});

	it('nennt im Miteigentum die Schwelle der Ordnung statt des Gesetzes (K5 Gruppe 3, Nr 119)', () => {
		const v = { quoten: 412, gesamt: 1000, eigentuemer: 3, eigentuemerGesamt: 6 };
		const regel = { kopf: { zaehler: 1, nenner: 2, art: 'mindestens' as const }, quoten: null, mindestens: 2, fundstelle: 'Art. 18 lit. d', miteigentum: true };
		const satz = l5Vertreten(v, regel);
		expect(satz).toContain('3 von 6 Miteigentümern mit 412 von 1000 Anteilen anwesend oder vertreten');
		expect(satz).toContain('Nach der Ordnung braucht eine erste: die Hälfte der Miteigentümer, mindestens aber zwei (Art. 18 lit. d der Ordnung)');
		expect(satz).not.toContain('Wertquoten');
		expect(satz).not.toMatch(/Nach Gesetz braucht/);
		// Ohne erfasste Regel der Verweis auf die Ordnung, keine Zahl des Gesetzes.
		const ohne = l5Vertreten(v, { ...regel, ohneOrdnung: true, fundstelle: '' });
		expect(ohne).toContain('bestimmt die Ordnung der Gemeinschaft; erfasst ist aus ihr keine Regel');
		expect(ohne).toContain('Das Gesetz schreibt für das Miteigentum keine Mindestzahl vor');
		// In jedem Fall beschlussfähig nach der Ordnung.
		const immer = l5Vertreten(v, { ...regel, inJedemFall: true });
		expect(immer).toContain('ist die Versammlung in jedem Fall beschlussfähig');
		// Im Stockwerkeigentum bleibt der geprüfte Satz, auch mit einer Reglementsregel.
		expect(l5Vertreten(v, { ...regel, miteigentum: false })).toContain('Nach Gesetz braucht eine erste die Hälfte aller Eigentümer');
	});
});
