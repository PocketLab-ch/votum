/**
 * **Wächter: Eine vorhandene Regel ist keine eingetragene** (Codeprüfung zu
 * N6, K3 Block A; Entscheid 0066).
 *
 * Bei Miteigentum liefert `leseAnwesenheitsregeln` je Stufe immer eine Regel,
 * ohne Eintrag den Platzhalter `MITEIGENTUM_OHNE_ORDNUNG` (Kopf 1/100,
 * Mindestzahl 1). Eine Stelle, die `if (regel)` fragt statt `eingetragen`,
 * nannte daraus «Ihr Reglement verlangt ein Hundertstel», den Zähler «2
 * eigene Regeln» oder «Zweitversammlung nach ZGB Art. 712p Abs. 3»; dieselbe
 * Lage hat die Regel «in jedem Fall», deren Zahlen nichts tragen.
 *
 * Geprüft werden alle Sätze des Kerns, die eine solche Regel bekommen. Wer
 * einen weiteren baut, nimmt ihn hier auf.
 */
import { describe, expect, it } from 'vitest';
import {
	EINZIGER_MITEIGENTUEMER_PROTOKOLL,
	eingetragen,
	feststellungssatz,
	MEHRHEIT_ALLER_SATZ,
	MITEIGENTUM_OHNE_ORDNUNG,
	pruefeErschwerung,
	stelleBeschlussfaehigkeitFest,
	type Beschlussfaehigkeitsregel,
	type Feststellung,
	type Versammlungsstufe
} from '#lib/domain/beschlussfaehigkeit.js';
import { beschlussfaehigkeitssatz, MEHRHEIT_ALLER_EINLADUNG, zweitversammlungssatz } from '#lib/domain/einladung.js';
import { versammlungsstufe } from '#lib/domain/klartext.js';
import { neuAnZweiterProtokoll } from '#lib/domain/mehrhinweise.js';

/** Was in keinem dieser Sätze stehen darf. */
const VERBOTEN = /Reglement|1\/100|Hundertstel|712p|Stockwerkeigentümer\b/;

const IN_JEDEM_FALL: Beschlussfaehigkeitsregel = {
	...pruefeErschwerung('zweite', { ...MITEIGENTUM_OHNE_ORDNUNG, ohneOrdnung: undefined, fundstelle: 'Art. 18 lit. d', inJedemFall: true }, true),
	miteigentum: true
};

const REGELN: [string, Beschlussfaehigkeitsregel][] = [
	['ohne erfasste Regel', MITEIGENTUM_OHNE_ORDNUNG],
	['in jedem Fall', IN_JEDEM_FALL]
];

function feststellung(regel: Beschlussfaehigkeitsregel, stufe: Versammlungsstufe, anwesend: number): Feststellung {
	const b = stelleBeschlussfaehigkeitFest(
		stufe,
		{
			eigentuemerGesamt: 6,
			eigentuemerAnwesend: anwesend,
			kopfstimmenGesamt: 6,
			kopfstimmenAnwesend: anwesend,
			gesamtquote: 1000,
			quotenAnwesend: anwesend * 100
		},
		regel
	);
	return {
		id: 'f',
		versammlungId: 'v',
		traktandumId: null,
		zeitpunkt: new Date('2027-01-01T18:00:00Z'),
		durch: 'Prüfung',
		kopfstimmenAnwesend: anwesend,
		kopfstimmenGesamt: 6,
		eigentuemerAnwesend: anwesend,
		eigentuemerGesamt: 6,
		quotenAnwesend: anwesend * 100,
		gesamtquote: 1000,
		beschlussfaehig: b.beschlussfaehig,
		grundlage: b.grundlage,
		fundstelle: b.fundstelle ?? null,
		fehlt: b.beschlussfaehig ? null : b.fehlt,
		inJedemFall: b.inJedemFall === true
	} as Feststellung;
}

describe('eingetragen', () => {
	it('unterscheidet die vorhandene von der eingetragenen Regel', () => {
		expect(eingetragen(MITEIGENTUM_OHNE_ORDNUNG)).toBe(false);
		expect(eingetragen(null)).toBe(false);
		expect(eingetragen(undefined)).toBe(false);
		expect(eingetragen(IN_JEDEM_FALL)).toBe(true);
	});
});

describe.each(REGELN)('Miteigentum, %s: kein Text nennt Reglement, Platzhalter oder Art. 712p', (_name, regel) => {
	it.each(['erste', 'zweite'] as const)('Einladung, %s Versammlung', (stufe) => {
		const satz = beschlussfaehigkeitssatz(stufe, regel, true);
		expect(satz).not.toBeNull();
		expect(satz).not.toMatch(VERBOTEN);
		// Die Mehrheit aller in jeder Fassung (Fachprüfung 19.11.2026, MF-5; L-8).
		expect(satz).toContain(MEHRHEIT_ALLER_EINLADUNG);
		expect(zweitversammlungssatz(stufe, regel) ?? '').not.toMatch(VERBOTEN);
	});

	it.each(['erste', 'zweite'] as const)('Versammlungsmaske, %s Versammlung', (stufe) => {
		const k = versammlungsstufe(stufe, regel);
		expect(`${k.zusatz} ${k.erklaerung}`).not.toMatch(VERBOTEN);
	});

	it.each([1, 3])('Protokoll mit %i Anwesenden', (anwesend) => {
		const satz = feststellungssatz(feststellung(regel, 'erste', anwesend));
		expect(satz).not.toMatch(VERBOTEN);
		expect(satz).toContain(MEHRHEIT_ALLER_SATZ);
		// Einpersonenversammlung (MF-9) nur bei genau einem.
		expect(satz.includes(EINZIGER_MITEIGENTUEMER_PROTOKOLL)).toBe(anwesend === 1);
	});

	it('Hinweis zu neuen Geschäften an der zweiten (L5)', () => {
		expect(neuAnZweiterProtokoll('drittel', true, regel)).not.toMatch(VERBOTEN);
	});
});

describe('«In jedem Fall beschlussfähig»', () => {
	it('rechnet keine Schwelle und nennt die Fundstelle', () => {
		const f = feststellung(IN_JEDEM_FALL, 'zweite', 1);
		expect(f).toMatchObject({ beschlussfaehig: true, grundlage: 'ordnung', inJedemFall: true });
		expect(feststellungssatz(f)).toMatch(/^Die Versammlung ist beschlussfähig \(Art\. 18 lit\. d der Ordnung: in jedem Fall\)\./);
	});

	it('gibt es im Stockwerkeigentum nicht', () => {
		expect(() =>
			pruefeErschwerung('zweite', { ...MITEIGENTUM_OHNE_ORDNUNG, ohneOrdnung: undefined, fundstelle: 'Ziff. 8.2', inJedemFall: true }, false)
		).toThrow(/erschweren, nicht erleichtern/);
	});

	it('legt die Zahlen selbst fest, gleich was das Formular schickte', () => {
		const r = pruefeErschwerung(
			'erste',
			{ kopf: { zaehler: Number.NaN, nenner: 3, art: 'mindestens' }, quoten: null, mindestens: Number.NaN, fundstelle: ' Art. 18 lit. d ', inJedemFall: true },
			true
		);
		expect(r).toEqual({
			kopf: { zaehler: 1, nenner: 100, art: 'mindestens' },
			quoten: null,
			mindestens: 1,
			fundstelle: 'Art. 18 lit. d',
			inJedemFall: true
		});
	});
});

describe('Die nicht erfüllte Regel der Ordnung', () => {
	it('nennt ihre Fundstelle (Laienprüfung L-11)', () => {
		const regel: Beschlussfaehigkeitsregel = {
			kopf: { zaehler: 1, nenner: 2, art: 'mindestens' },
			quoten: null,
			mindestens: 1,
			fundstelle: 'Art. 18 lit. d',
			miteigentum: true
		};
		const satz = feststellungssatz(feststellung(regel, 'erste', 2));
		expect(satz).toBe(
			'Die Versammlung ist nach Art. 18 lit. d der Ordnung nicht beschlussfähig: Miteigentümer anwesend oder vertreten: 2, mindestens 3 nötig'
		);
	});
});
