/**
 * **K5, Gruppe 4: Sätze zu L8, L9 und L10** (Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, K5, Gruppe 4; Prüfdatei
 * `quellen/pruefung/zu-pruefen-2026-11-21-votum-k5-g4.md`). Je neuer Satz eine
 * Probe, die ohne ihn rot ist; die Wächter mit dem vollen Wortlaut stehen bei
 * ihren Sätzen (`lesart-verwaltungsvollmacht.test.ts`,
 * `endfassung-regel43.test.ts`, `auszaehlung.test.ts`).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
	andereLesartInWorten,
	ZAEHLBASIS_ALLE,
	ZAEHLBASIS_ANWESENDE,
	type ErgebnisNachAndererLesart
} from '#lib/domain/auszaehlung.js';
import { lesartVon, RAT_WEITERGEBEN, zweiteErmaechtigung, L9_JE_EINHEIT, L9_WERTQUOTEN } from '#lib/domain/lesarten.js';
import { VERWALTUNG_ANGABE_ANDERE_LEITUNG } from '#lib/domain/mehrhinweise.js';
import { beschriftung } from '#lib/domain/verlauf.js';

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const datei = (pfad: string) => readFileSync(join(wurzel, pfad), 'utf8');

describe('Nr 61: L9, Rat nach einer Ablehnung unter der Vorgabe', () => {
	const r: ErgebnisNachAndererLesart = {
		kennung: '1a',
		eigeneWahl: ZAEHLBASIS_ALLE,
		wahl: ZAEHLBASIS_ANWESENDE,
		verlangt: 'die Mehrheit der Anwesenden und Vertretenen ausser dem Beklagten',
		feststellbar: true,
		angenommen: true,
		koepfe: { ja: 4, basis: 6, schwelle: 4, erreicht: true },
		quoten: null,
		abweichend: true
	};

	it('geht mit dem Rat zu den Vollmachten neutral an alle, wie unter L10', () => {
		const leitung = andereLesartInWorten(r, false).leitung;
		expect(leitung).toContain(
			'Sicherer ist, den Antrag an einer weiteren Versammlung erneut zu stellen, auch einer ' +
				'ausserordentlichen; nötig ist dann mehr als die Hälfte aller Eigentümer ausser dem Beklagten. ' +
				// Seit Block c3c (Fachfrage C3C-F-1-2) die Kopfstimme je Einheit, wie unter L10; seit Schritt 7 (A-3) die
				// Regel allein nach Wertquoten.
				`${L9_JE_EINHEIT} ${L9_WERTQUOTEN} ` +
				'Sagen Sie mit der Einladung allen, dass Fernbleiben wie ein Nein wirkt und wer nicht kommen ' +
				'kann, eine Vollmacht geben kann. Eine Vollmacht an den Beklagten oder an Angehörige im Ausstand ' +
				'wirkt dabei wie ein Nein.'
		);
		expect(leitung).not.toContain('dafür zu sorgen');
	});
});

describe('Nr 60 und 66: nach einer Annahme nur an der milderen Zahl', () => {
	const l9: ErgebnisNachAndererLesart = {
		kennung: '1a',
		eigeneWahl: ZAEHLBASIS_ANWESENDE,
		wahl: ZAEHLBASIS_ALLE,
		verlangt: 'die Mehrheit aller Eigentümer ausser dem Beklagten',
		feststellbar: true,
		angenommen: false,
		koepfe: { ja: 3, basis: 6, schwelle: 4, erreicht: false },
		quoten: null,
		abweichend: true,
		ausLesart: true
	};

	it('L9: die Leitung erfährt, was aus der heutigen Ermächtigung wird, und gibt den Rat weiter', () => {
		const s = andereLesartInWorten(l9, false);
		const zweite = zweiteErmaechtigung('die Mehrheit aller');
		expect(s.leitung).toContain(zweite);
		expect(zweite).toContain('bleibt die heutige Ermächtigung bestehen');
		// Fachprüfung K5 G4 Runde 2, F2-1: «für sich allein» zuerst, mit denselben Ermächtigten.
		expect(zweite).toContain('als neue Ermächtigung, die für sich allein gilt und die heutige bestätigt, mit denselben Ermächtigten');
		expect(zweite).toContain('was oben zu Fernbleiben und Vollmachten steht, gilt auch dort');
		// Fachprüfung K5 G4, F-1: gewartet wird auch auf die Frist der neuen.
		expect(zweite).toContain('gewartet wird dann auf deren Frist, nicht mehr auf die der heutigen');
		// Laienprüfung K5 G4, L-1: erst die Schritte für heute, dann die weitere Versammlung.
		expect(s.leitung.endsWith(`${RAT_WEITERGEBEN} ${zweite}`)).toBe(true);
		expect(s.leitung.indexOf('stellen Sie es rasch und nachweisbar allen zu')).toBeLessThan(s.leitung.indexOf(zweite));
		// Im Protokoll weder der Rat noch das Weitergeben (Fachfrage F2-1 bis F2-3).
		expect(s.protokoll).not.toContain(RAT_WEITERGEBEN);
		expect(s.protokoll).not.toContain('neue Ermächtigung');
	});

	it('L9 mit gleichem Ergebnis, angenommen: das Weitergeben auch dort (Codeprüfung K5 G4, N1)', () => {
		const gleich = andereLesartInWorten({ ...l9, angenommen: true, abweichend: false }, false);
		expect(gleich.leitung.endsWith(RAT_WEITERGEBEN)).toBe(true);
		expect(gleich.protokoll).toBeNull();
	});

	it('L9 ohne Einstellung der Gemeinschaft: das Weitergeben auch dort', () => {
		const ohne: ErgebnisNachAndererLesart = { ...l9 };
		delete ohne.ausLesart;
		const s = andereLesartInWorten(ohne, false);
		expect(s.leitung.endsWith(RAT_WEITERGEBEN)).toBe(true);
	});

	it('L10: derselbe Rat mit der Mehrheit mit den Angehörigen in der Zahl', () => {
		const l10 = lesartVon('L10')!;
		expect(
			l10.ratNachAnnahme!.endsWith(
				`${RAT_WEITERGEBEN} ${zweiteErmaechtigung('die Mehrheit auch mit den Angehörigen in der Zahl')}`
			)
		).toBe(true);
		expect(l10.protokollNachAnnahme).not.toContain(RAT_WEITERGEBEN);
	});
});

describe('Nr 78: die Gewählte mit eigenen Vollmachten an der Angabe «andere Verwaltung»', () => {
	it('sagt, dass sie nicht von selbst ruhen und die Frage nicht geklärt ist', () => {
		expect(VERWALTUNG_ANGABE_ANDERE_LEITUNG).toContain(
			'Hält die Gewählte selbst Vollmachten, ruhen diese hier nicht von selbst. Ist sie Eigentümerin, ' +
				'zählen hier weder ihre Stimme noch ihre Vollmachten (BGE 134 III 481 E. 3.6 und 3.8). Ist sie es ' +
				'nicht, ist nicht geklärt, ob ihre Vollmachten zählen. Ihr Ehegatte und ihre Verwandten in gerader ' +
				'Linie, die hier Eigentümer sind, stimmen in beiden Fällen nicht mit (ZGB Art. 68).'
		);
		// Vor der Rüge, damit die Frage nach der Beanstandung beide Zählungen deckt.
		expect(VERWALTUNG_ANGABE_ANDERE_LEITUNG.indexOf('Hält die Gewählte')).toBeLessThan(
			VERWALTUNG_ANGABE_ANDERE_LEITUNG.indexOf('Fragen Sie vor der Abstimmung')
		);
	});
});

describe('Nr 92: Sätze ohne Subjekt und die Beschriftung im Verlauf', () => {
	it('die Leitungsvorschau sagt, wer die Vollmacht wieder ausübt', () => {
		const seite = datei('src/routes/versammlungen/[id=kennung]/leitung/+page.svelte').replace(/\s+/g, ' ');
		// Codeprüfung K5 G4, N3: ein Satz ohne Bedingung, nicht zwei gleiche Zweige.
		expect(seite).toContain(
			'Traktandum keine Stimme abgeben. Bei den übrigen Traktanden gilt die Vollmacht wieder, ausser wo sie ebenfalls ruht.'
		);
		expect(seite).not.toMatch(/übt dieselbe Vollmacht/);
	});

	it('der Verlauf nennt die Kennzeichnung wie die Knöpfe', () => {
		expect(beschriftung('proxy.management.set')).toBe('Kennzeichnung der Vollmacht als Verwaltung geändert');
	});
});
