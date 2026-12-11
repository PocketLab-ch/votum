/**
 * Zahlen zu jedem weiteren Ergebnis (Block c1 der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`; Laien F1-L-1,
 * Fach F1-F-1; Fachfrage `quellen` `pruefung/berichte/2026-11-25-votum-c1-fachfrage-fach.md`, Frage 1). Ab der
 * Fassung 2026-12-06 steht hinter «dasselbe Ergebnis» bei offener Abstimmung die Zählung des anderen Mehrs; unter
 * älteren Fassungen und bei geheimer Abstimmung der Satz von vorher.
 *
 * Zehn erfundene Eigentümer wie in `drittes-ergebnis.test.ts`; da oder vertreten sind p1 bis p7, p1 bis p5 halten
 * je 120 Wertquoten, die übrigen je 80.
 */
import { describe, expect, it } from 'vitest';
import { holeRegelwerk } from '#lib/rules/index.js';
import { erfordernisAusKnoten, uebersteuere, type Erfordernis } from '#lib/domain/entscheidbaum.js';
import { LESARTEN_VORGABE, type Lesartenwahl } from '#lib/domain/lesarten.js';
import { wendeReglementAn } from '#lib/domain/reglement.js';
import { andereLesartInWorten, zaehleAus, ZAHLEN_AUCH_GLEICH_AB, type Auszaehlung } from '#lib/domain/auszaehlung.js';
import { ausFestschreibung, festschreibung } from '#lib/domain/festschreibung.js';
import type { Snapshot, Vote, VoteChoice } from '#lib/domain/types.js';

const ALLE: Lesartenwahl = { ...LESARTEN_VORGABE, L13: 'alle' };

const M: Snapshot = {
	meetingId: 'v-1',
	takenAt: '2026-12-06T17:00:00.000Z',
	headCountMode: 'per_owner',
	parkingCountsAsHead: false,
	headCountRuleSource: null,
	tieBreak: 'keiner',
	totalQuota: 1000,
	parties: Array.from({ length: 10 }, (_, i) => ({
		partyId: `p${i + 1}`,
		displayName: `Partei ${i + 1}`,
		representativeName: null,
		isCommunity: false,
		units: [{ unitId: `p${i + 1}-u`, label: `Whg ${i + 1}`, kind: 'unit' as const, countsAsHead: true, quota: i < 5 ? 120 : 80 }]
	}))
};
const DA = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];

function stimmen(wahlen: VoteChoice[]): Vote[] {
	return wahlen.map((choice, i) => ({
		partyId: `p${i + 1}`,
		unitId: `p${i + 1}-u`,
		choice,
		castAt: '2026-12-06T19:10:00.000Z',
		recordedByChair: false
	}));
}
const DREI_JA = stimmen(['yes', 'yes', 'yes', 'no', 'no', 'no', 'no']);
const SIEBEN_JA = stimmen(['yes', 'yes', 'yes', 'yes', 'yes', 'yes', 'yes']);

function zaehle(e: Erfordernis, v: Vote[], geheim = false): Auszaehlung {
	return zaehleAus({ momentaufnahme: M, erfordernis: e, stimmen: v, anwesende: DA, imAusstand: [], ...(geheim ? { geheim: true } : {}) });
}

function hergeleitet(fassung: string, id: string, wahlen: Lesartenwahl): Erfordernis {
	const rw = holeRegelwerk(fassung);
	const k = rw.knoten.find((x) => x.id === id)!;
	return wendeReglementAn(erfordernisAusKnoten(rw, k), [], null, wahlen).erfordernis;
}
const L2_QUALIFIZIERT = (f: string) => hergeleitet(f, 'k-zustaendigkeit-gewoehnlich', { ...ALLE, L2: 'qualifiziert' });
const ABWEICHUNG = (f: string) =>
	uebersteuere(holeRegelwerk(f), hergeleitet(f, 'k-verwaltung-wichtig', ALLE), 'einfaches_mehr', 'So stand es in der Einladung', {
		kopfbasis: 'anwesend_vertreten'
	}).ergebnis!;

const NEU = '2026-12-06';
const ALT = '2026-12-05';

describe('Zahlen auch ohne Abweichung (c1)', () => {
	it('gilt ab der Fassung 2026-12-06', () => {
		expect(ZAHLEN_AUCH_GLEICH_AB).toBe(NEU);
		expect(L2_QUALIFIZIERT(NEU).fassung).toBe(NEU);
	});

	it('L2: dasselbe Ergebnis mit den Zahlen des anderen Mehrs, in Leitung und Protokoll', () => {
		const a = zaehle(L2_QUALIFIZIERT(NEU), DREI_JA);
		expect(a.angenommen).toBe(false);
		const r = a.andereLesart!;
		expect(r.abweichend).toBe(false);
		expect(r.zahlenAuchGleich).toBe(true);
		const w = andereLesartInWorten(r, false);
		expect(w.leitung).toBe('Nach der anderen Lesart («Einfaches Mehr») dasselbe Ergebnis: 3 Ja von 10 Kopfstimmen, nötig 6.');
		expect(w.protokoll).toBe(
			'Nach der anderen Auslegung («Einfaches Mehr») wäre das Ergebnis dasselbe gewesen: 3 Ja von 10 Kopfstimmen, nötig 6.'
		);
		// Der Satz geht so ins Protokoll (`protokollhinweise`), wie Auswertung und Abenddokument ihn neu bilden.
		expect(a.protokollhinweise?.map((h) => h.satz)).toContain(w.protokoll);
	});

	it('L13: dasselbe Ergebnis mit Köpfen und Wertquoten', () => {
		const r = zaehle(L2_QUALIFIZIERT(NEU), DREI_JA).andereKopfzaehlweise!;
		expect(r.abweichend).toBe(false);
		expect(andereLesartInWorten(r, false).leitung).toBe(
			'Nach der anderen Zählweise («Anwesende und Vertretene») dasselbe Ergebnis: 3 Ja von 7 Kopfstimmen, nötig 4; ' +
				'360 Ja von 1000 Wertquoten, nötig 501.'
		);
	});

	it('bei geheimer Abstimmung ohne Zahlen', () => {
		const r = zaehle(L2_QUALIFIZIERT(NEU), DREI_JA, true).andereLesart!;
		expect(r.zahlenAuchGleich).toBe(true);
		const w = andereLesartInWorten(r, true);
		expect(w.leitung).toBe('Nach der anderen Lesart («Einfaches Mehr») dasselbe Ergebnis.');
		expect(w.protokoll).toBe('Nach der anderen Auslegung («Einfaches Mehr») wäre das Ergebnis dasselbe gewesen.');
	});

	it('unter der Fassung 2026-12-05 der Satz von vorher, auch nach der Festschreibung', () => {
		const a = zaehle(L2_QUALIFIZIERT(ALT), DREI_JA);
		const r = a.andereLesart!;
		expect(r.zahlenAuchGleich).toBeUndefined();
		expect(andereLesartInWorten(r, false).leitung).toBe('Nach der anderen Lesart («Einfaches Mehr») dasselbe Ergebnis.');
		expect(andereLesartInWorten(r, false).protokoll).toBe(
			'Nach der anderen Auslegung («Einfaches Mehr») wäre das Ergebnis dasselbe gewesen.'
		);
		// Und ein Ergebnis der neuen Fassung behält das Merkmal über die Festschreibung.
		const neu = zaehle(L2_QUALIFIZIERT(NEU), DREI_JA);
		const zurueck = ausFestschreibung(JSON.parse(JSON.stringify(festschreibung(neu))));
		expect(zurueck?.andereLesart?.zahlenAuchGleich).toBe(true);
	});

	it('Abweichung der Leitung: dasselbe nach dem Mehr aus Gesetz und Reglement, mit Zahlen', () => {
		const a = zaehle(ABWEICHUNG(NEU), SIEBEN_JA);
		const r = a.nachGesetzUndReglement!;
		expect(r.abweichend).toBe(false);
		expect(andereLesartInWorten(r, false).leitung).toMatch(
			/^Nach dem Mehr, das Votum aus Gesetz, Reglement und der Einstellung Ihrer Gemeinschaft zur Zählweise der Köpfe herleitet, wäre das Ergebnis dasselbe: 7 Ja von 10 Kopfstimmen, nötig 6; 760 Ja von 1000 Wertquoten, nötig 501\.$/
		);
		const alt = zaehle(ABWEICHUNG(ALT), SIEBEN_JA).nachGesetzUndReglement!;
		expect(andereLesartInWorten(alt, false).leitung).toMatch(/wäre das Ergebnis dasselbe\.$/);
	});
});
