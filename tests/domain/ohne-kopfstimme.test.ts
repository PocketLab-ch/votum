/**
 * K0 (Entscheid 0083, `quellen` Frage 104): Unter «je Einheit» mit «Nebenobjekte zählen nicht» hat eine Partei, der
 * nur ein Parkplatz gehört, nach dem Reglement keine Kopfstimme. Votum zählt danach und rechnet jedes Mehr nach
 * Köpfen auch mit einer Kopfstimme für sie; hängt das Ergebnis daran, warnt es die Leitung vor dem Verkünden. Ins
 * Protokoll kommt nichts (Entscheid 0086, «nur Leitung»). Auftrag
 * `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`, Block A.
 */
import { describe, expect, it } from 'vitest';
import {
	andereLesartenVon,
	andereLesartInWorten,
	mitKeinemBeschluss,
	parteienOhneKopfstimme,
	zaehleAus,
	zaehleSummenAus,
	type Auszaehlungslage
} from '#lib/domain/auszaehlung.js';
import type { Erfordernis } from '#lib/domain/entscheidbaum.js';
import type { Snapshot, Vote, VoteChoice } from '#lib/domain/types.js';

/** Vier Wohnungen mit je einer Kopfstimme; Partei 5 gehört nur ein Parkplatz. */
const HAUS: Snapshot = {
	meetingId: 'v-1',
	takenAt: '2026-11-27T17:00:00.000Z',
	headCountMode: 'per_unit',
	parkingCountsAsHead: false,
	headCountRuleSource: 'Art. 99 Abs. 1 Reglement',
	tieBreak: 'keiner',
	totalQuota: 1000,
	parties: [
		...[1, 2, 3, 4].map((i) => ({
			partyId: `p${i}`,
			displayName: `Partei ${i}`,
			representativeName: null,
			isCommunity: false,
			units: [{ unitId: `p${i}-u`, label: `Whg ${i}`, kind: 'unit' as const, countsAsHead: true, quota: 240 }]
		})),
		{
			partyId: 'p5',
			displayName: 'Partei 5',
			representativeName: null,
			isCommunity: false,
			units: [{ unitId: 'p5-u', label: 'Platz 1', kind: 'parking' as const, countsAsHead: true, quota: 40 }]
		}
	]
};

function stimmen(...wahlen: [string, VoteChoice][]): Vote[] {
	return wahlen.map(([p, choice]) => ({
		partyId: p,
		unitId: `${p}-u`,
		choice,
		castAt: '2026-11-27T19:10:00.000Z',
		recordedByChair: false
	}));
}

const EINFACH: Erfordernis = {
	fassung: '2026-12-15',
	juristischGegengelesen: false,
	astId: 'a-verwaltung',
	knotenId: 'k-verwaltung-gewoehnlich',
	typ: 'einfaches_mehr',
	titel: 'Einfaches Mehr',
	rechtsgrundlage: 'ZGB Art. 712m Abs. 2',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'keine',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenSchwelle: null,
	zustimmungBetroffenerNoetig: false,
	pfad: [],
	quelle: 'hergeleitet'
};

/** Partei 4 fehlt; Partei 1 und 2 Ja, Partei 3 Nein, Partei 5 (nur Parkplatz) nach `p5`. */
function lage(p5: VoteChoice = 'no', e: Erfordernis = EINFACH, m: Snapshot = HAUS): Auszaehlungslage {
	return {
		momentaufnahme: m,
		erfordernis: e,
		stimmen: stimmen(['p1', 'yes'], ['p2', 'yes'], ['p3', 'no'], ['p5', p5]),
		anwesende: ['p1', 'p2', 'p3', 'p5']
	};
}

describe('K0: die Partei nur mit einem Parkplatz entscheidet ein einfaches Mehr', () => {
	it('zählt und verkündet nach dem Reglement: 2 Ja von 3 Kopfstimmen, angenommen', () => {
		const a = zaehleAus(lage());
		expect(a.koepfe).toMatchObject({ ja: 2, nein: 1, basis: 3, schwelle: 2 });
		expect(a.angenommen).toBe(true);
	});

	it('rechnet daneben mit ihrer Kopfstimme: 2 Ja von 4, abgelehnt (Kriterien 1 und 4)', () => {
		const r = zaehleAus(lage()).ohneKopfstimme;
		expect(r).toMatchObject({
			kennung: 'K0',
			feststellbar: true,
			angenommen: false,
			abweichend: true,
			parteienOhneKopfstimme: 1,
			eigenesErgebnis: true
		});
		expect(r!.koepfe).toMatchObject({ ja: 2, basis: 4, schwelle: 3 });
	});

	it('warnt die Leitung mit beiden Ergebnissen (Kriterium 2)', () => {
		const a = zaehleAus(lage());
		expect(andereLesartenVon(a).map((r) => r.kennung)).toContain('K0');
		const { leitung, protokoll } = andereLesartInWorten(a.ohneKopfstimme!, false);
		expect(leitung).toContain('Votum verkündet die Annahme nach Ihrem Reglement.');
		expect(leitung).toContain('Nach diesem Reglement hat ein Eigentümer (Partei 5) keine Kopfstimme');
		expect(leitung).toContain('Im Saal ist dazu nichts zu entscheiden und nicht neu zu zählen');
		expect(leitung).toContain('wäre der Antrag abgelehnt: 2 Ja von 4 Kopfstimmen, nötig 3.');
		expect(leitung).toContain('unentziehbar (Rz. 139 ad Art. 712m)');
		// Fach K6A-F-1: die Frist mit Beginn, die Zustellung, das Zuwarten über das Fristende hinaus.
		expect(leitung).toContain('Der Beschluss gilt in der Regel, bis ein Gericht ihn aufhebt.');
		expect(leitung).toContain('wer weder da noch vertreten war, in der Regel ab Erhalt des Protokolls');
		expect(leitung).toContain('erst einige Wochen nach Ablauf dieser Frist ausführen');
		// «Nur Leitung»: kein Satz fürs Protokoll, auch nicht über die Protokollhinweise.
		expect(protokoll).toBeNull();
		expect((a.protokollhinweise ?? []).some((h) => h.satz.includes('Kopfstimme so nehmen'))).toBe(false);
	});

	it('ohne Zahlen bei geheimer Abstimmung', () => {
		const a = zaehleAus({ ...lage(), geheim: true });
		const { leitung } = andereLesartInWorten(a.ohneKopfstimme!, true);
		expect(leitung).toContain('wäre der Antrag abgelehnt.');
		expect(leitung).not.toContain('Kopfstimmen, nötig');
	});

	it('umgekehrt: nach dem Reglement abgelehnt, mit ihrer Kopfstimme angenommen', () => {
		// Partei 3 fehlt, Partei 4 Nein: 1 Ja von 2 (abgelehnt), mit Partei 5 Ja 2 von 3 (angenommen).
		const l: Auszaehlungslage = {
			momentaufnahme: HAUS,
			erfordernis: EINFACH,
			stimmen: stimmen(['p1', 'yes'], ['p4', 'no'], ['p5', 'yes']),
			anwesende: ['p1', 'p4', 'p5']
		};
		const a = zaehleAus(l);
		expect(a.angenommen).toBe(false);
		expect(a.ohneKopfstimme).toMatchObject({ angenommen: true, abweichend: true, eigenesErgebnis: false });
		const { leitung } = andereLesartInWorten(a.ohneKopfstimme!, false);
		expect(leitung).toContain('Votum verkündet die Ablehnung nach Ihrem Reglement.');
		expect(leitung).toContain('wäre der Antrag angenommen');
		// Fach K6A-F-2: wer anficht und was die Aufhebung bringt, der Rat des Hauses ohne Lesart.
		expect(leitung).toContain('Wer nicht Nein gestimmt hat, kann auch die Ablehnung beim Gericht anfechten');
		expect(leitung).toContain('angenommen ist der Antrag damit nicht');
		expect(leitung).not.toContain('Der Beschluss gilt');
	});

	it('auch in der Zahl «aller»: die abwesende Partei mit Parkplatz zählt dort mit (Kriterium 1)', () => {
		const alle: Erfordernis = { ...EINFACH, kopfbasis: 'alle_eigentuemer' };
		// 3 Ja von 4 nach dem Reglement (nötig 3); mit Partei 5, die fehlt, 3 von 5 (nötig 3): dasselbe.
		const gleich: Auszaehlungslage = {
			momentaufnahme: HAUS,
			erfordernis: alle,
			stimmen: stimmen(['p1', 'yes'], ['p2', 'yes'], ['p3', 'yes']),
			anwesende: ['p1', 'p2', 'p3']
		};
		expect(zaehleAus(gleich).ohneKopfstimme).toBeUndefined();
		// Zweidrittelmehr aller: 3 von 4 erreicht (nötig 3), mit Partei 5 3 von 5 verfehlt (nötig 4).
		const zweiDrittel: Erfordernis = { ...alle, kopfSchwelle: { zaehler: 2, nenner: 3, art: 'mindestens' } };
		const a = zaehleAus({ ...gleich, erfordernis: zweiDrittel });
		expect(a.angenommen).toBe(true);
		expect(a.ohneKopfstimme).toMatchObject({ angenommen: false, abweichend: true });
		expect(a.ohneKopfstimme!.koepfe).toMatchObject({ basis: 5 });
	});
	it('zählt auch die Wohnung ohne Kopfstimme mit (`countsAsHead` aus)', () => {
		const m: Snapshot = {
			...HAUS,
			parties: HAUS.parties.map((p) =>
				p.partyId === 'p5'
					? { ...p, units: [{ ...p.units[0], kind: 'unit' as const, countsAsHead: false }] }
					: p
			)
		};
		expect(parteienOhneKopfstimme({ erfordernis: EINFACH, momentaufnahme: m })).toBe(1);
		expect(zaehleAus(lage('no', EINFACH, m)).ohneKopfstimme).toMatchObject({ abweichend: true });
	});
});

describe('K0: mit ihrer Kopfstimme stünden die Köpfe gleich', () => {
	it('nennt den Stichentscheid des Reglements und dass ihn jetzt niemand gibt (Laien K6A-L-4)', () => {
		// 2 Ja zu 1 Nein nach dem Reglement; mit Partei 5 (Nein) 2 zu 2, und das Reglement kennt den Stichentscheid.
		const l: Auszaehlungslage = {
			momentaufnahme: { ...HAUS, tieBreak: 'vorsitz' },
			erfordernis: EINFACH,
			stimmen: stimmen(['p1', 'yes'], ['p2', 'no'], ['p3', 'yes'], ['p5', 'no']),
			anwesende: ['p1', 'p2', 'p3', 'p5']
		};
		const a = zaehleAus(l);
		expect(a.angenommen).toBe(true);
		expect(a.stichentscheidOffen).toBeFalsy();
		expect(a.ohneKopfstimme).toMatchObject({ feststellbar: false, nichtFeststellbarWeil: 'stichentscheid' });
		const { leitung } = andereLesartInWorten(a.ohneKopfstimme!, false);
		expect(leitung).toContain('Votum verkündet die Annahme nach Ihrem Reglement.');
		expect(leitung).toContain('stünden die Kopfstimmen gleich');
		expect(leitung).toContain('Geben Sie ihn nicht: Verkündet ist das Ergebnis nach dem Reglement.');
	});
});

describe('K0: wo sich nichts ändert (Kriterium 3)', () => {
	it('kein zweites Ergebnis, wenn beide Rechnungen gleich ausgehen', () => {
		const a = zaehleAus(lage('yes'));
		expect(a.angenommen).toBe(true);
		expect(a.ohneKopfstimme).toBeUndefined();
		expect(andereLesartenVon(a).map((r) => r.kennung)).not.toContain('K0');
	});

	it('nicht je Eigentümer: dort hat jede Partei mit Einheit eine Kopfstimme', () => {
		const m: Snapshot = { ...HAUS, headCountMode: 'per_owner' };
		expect(parteienOhneKopfstimme({ erfordernis: EINFACH, momentaufnahme: m })).toBe(0);
		expect(zaehleAus(lage('no', EINFACH, m)).ohneKopfstimme).toBeUndefined();
	});

	it('nicht, wo Nebenobjekte eine Kopfstimme tragen', () => {
		const m: Snapshot = { ...HAUS, parkingCountsAsHead: true };
		expect(parteienOhneKopfstimme({ erfordernis: EINFACH, momentaufnahme: m })).toBe(0);
		expect(zaehleAus(lage('no', EINFACH, m)).ohneKopfstimme).toBeUndefined();
	});

	it('fällt mit «kein Beschluss» weg wie die übrigen zweiten Ergebnisse', () => {
		const a = zaehleAus(lage());
		const k = mitKeinemBeschluss(a, { grund: 'konsultativ', namen: [] });
		expect(k.ohneKopfstimme).toBeNull();
	});
});

describe('K0 aus der Handzählung: die Grenzen', () => {
	it('offen, wenn Partei 5 im Saal ist und ihre Stimme den Ausgang dreht', () => {
		// 2 Ja, 1 Nein von 3 Köpfen nach dem Reglement: angenommen. Mit Partei 5: Ja 3 von 4 oder Ja 2 von 4.
		const a = zaehleSummenAus(
			{ momentaufnahme: HAUS, erfordernis: EINFACH, anwesende: ['p1', 'p2', 'p3', 'p5'] },
			{ ja: 2, nein: 1, enthaltung: 0 }
		);
		expect(a.angenommen).toBe(true);
		expect(a.ohneKopfstimme).toMatchObject({ feststellbar: false, offenNachHandzaehlung: true, koepfe: null });
		const { leitung, protokoll } = andereLesartInWorten(a.ohneKopfstimme!, false);
		expect(leitung).toContain('Bei der Handzählung ist nicht festgehalten, wie Partei 5 gestimmt hat.');
		expect(leitung).toContain('könnte der Antrag abgelehnt sein');
		expect(leitung).toContain('Fragen Sie gleich im Saal nach, wie Partei 5 gestimmt hat, und halten Sie die Antwort fest.');
		expect(protokoll).toBeNull();
		// Fach K6A-R2-F-1: bei geheimer Abstimmung keine Nachfrage, sie bräche das Stimmgeheimnis.
		const geheim = andereLesartInWorten(a.ohneKopfstimme!, true).leitung;
		expect(geheim).toContain('könnte der Antrag abgelehnt sein');
		expect(geheim).not.toContain('Fragen Sie');
	});

	it('fragt nur nach denen im Saal, nennt aber alle (Codeprüfung K0, M1)', () => {
		const zwei: Snapshot = {
			...HAUS,
			parties: [
				...HAUS.parties,
				{ ...HAUS.parties[4], partyId: 'p6', displayName: 'Partei 6', units: [{ ...HAUS.parties[4].units[0], unitId: 'p6-u', label: 'Platz 2' }] }
			]
		};
		const a = zaehleSummenAus(
			{ momentaufnahme: zwei, erfordernis: EINFACH, anwesende: ['p1', 'p2', 'p3', 'p5'] },
			{ ja: 2, nein: 1, enthaltung: 0 }
		);
		expect(a.ohneKopfstimme).toMatchObject({ parteienOhneKopfstimme: 2, namenImSaal: ['Partei 5'] });
		const { leitung } = andereLesartInWorten(a.ohneKopfstimme!, false);
		expect(leitung).toContain('haben 2 Eigentümer (Partei 5, Partei 6) keine Kopfstimme, etwa weil ihnen');
		expect(leitung).toContain('Bei der Handzählung ist nicht festgehalten, wie Partei 5 gestimmt hat.');
		expect(leitung).toContain('Fragen Sie gleich im Saal nach, wie Partei 5 gestimmt hat, und halten Sie die Antwort fest.');
		expect(leitung).not.toContain('wie Partei 5, Partei 6');
	});

	it('fragt nicht nach dem, der im Saal, aber im Ausstand ist (Codeprüfung K0, R1); mehrere mit «und» (R2)', () => {
		const drei: Snapshot = {
			...HAUS,
			parties: [
				...HAUS.parties,
				...['p6', 'p7'].map((id, i) => ({
					...HAUS.parties[4],
					partyId: id,
					displayName: `Partei ${6 + i}`,
					units: [{ ...HAUS.parties[4].units[0], unitId: `${id}-u`, label: `Platz ${2 + i}` }]
				}))
			]
		};
		const a = zaehleSummenAus(
			{ momentaufnahme: drei, erfordernis: EINFACH, anwesende: ['p1', 'p2', 'p3', 'p5', 'p6', 'p7'], imAusstand: ['p7'] },
			{ ja: 2, nein: 1, enthaltung: 0 }
		);
		expect(a.ohneKopfstimme).toMatchObject({ namenImSaal: ['Partei 5', 'Partei 6'] });
		const { leitung } = andereLesartInWorten(a.ohneKopfstimme!, false);
		expect(leitung).toContain('Fragen Sie gleich im Saal nach, wie Partei 5 und Partei 6 gestimmt haben');
		expect(leitung).not.toContain('Partei 7 gestimmt');
	});

	it('nichts, wenn keine Grenze den Ausgang dreht', () => {
		const a = zaehleSummenAus(
			{ momentaufnahme: HAUS, erfordernis: EINFACH, anwesende: ['p1', 'p2', 'p3', 'p5'] },
			{ ja: 3, nein: 0, enthaltung: 0 }
		);
		expect(a.ohneKopfstimme).toBeUndefined();
	});

	it('offen auch unter «aller», wenn Partei 5 im Saal ist', () => {
		const zweiDrittel: Erfordernis = {
			...EINFACH,
			kopfbasis: 'alle_eigentuemer',
			kopfSchwelle: { zaehler: 3, nenner: 4, art: 'mindestens' }
		};
		// Drei Viertel aller: 3 Ja von 4, nötig 3 (angenommen); mit Partei 5 im Saal 4 von 5, nötig 4 (angenommen),
		// oder 3 von 5 (abgelehnt).
		const a = zaehleSummenAus(
			{ momentaufnahme: HAUS, erfordernis: zweiDrittel, anwesende: ['p1', 'p2', 'p3', 'p5'] },
			{ ja: 3, nein: 0, enthaltung: 0 }
		);
		expect(a.angenommen).toBe(true);
		expect(a.ohneKopfstimme).toMatchObject({ offenNachHandzaehlung: true });
	});

	it('bestimmt mit Zahlen, wenn Partei 5 fehlt und nur die Zahl «aller» wächst', () => {
		const zweiDrittel: Erfordernis = {
			...EINFACH,
			kopfbasis: 'alle_eigentuemer',
			kopfSchwelle: { zaehler: 2, nenner: 3, art: 'mindestens' }
		};
		const a = zaehleSummenAus(
			{ momentaufnahme: HAUS, erfordernis: zweiDrittel, anwesende: ['p1', 'p2', 'p3'] },
			{ ja: 3, nein: 0, enthaltung: 0 }
		);
		expect(a.angenommen).toBe(true);
		expect(a.ohneKopfstimme).toMatchObject({ feststellbar: true, angenommen: false, abweichend: true });
		expect(a.ohneKopfstimme!.koepfe).toMatchObject({ ja: 3, basis: 5, schwelle: 4 });
	});
});

/*
 * Entscheid 0086, «Für alle Fassungen» (Auftrag Block A, Kriterium 5): Die Rechnung kennt keine Fassungsgrenze. Bis
 * zur Featureprüfung K6 lief K0 nur unter 2026-12-15 und 2026-12-16; eine Grenze vor 2026-12-15 merkte kein Test.
 * Deshalb die älteste Fassung und eine aus der Mitte, mit Stimmen und aus Summen.
 */
describe('K0 unter älteren Fassungen (Entscheid 0086)', () => {
	it.each(['2026-07-30', '2026-10-30'])('rechnet auch unter der Fassung %s mit ihrer Kopfstimme', (fassung) => {
		const r = zaehleAus(lage('no', { ...EINFACH, fassung })).ohneKopfstimme;
		expect(r).toMatchObject({ kennung: 'K0', angenommen: false, abweichend: true, parteienOhneKopfstimme: 1 });
		expect(r!.koepfe).toMatchObject({ ja: 2, basis: 4, schwelle: 3 });
	});

	it.each(['2026-07-30', '2026-10-30'])('und aus Summen unter der Fassung %s mit beiden Grenzen', (fassung) => {
		const a = zaehleSummenAus(
			{ momentaufnahme: HAUS, erfordernis: { ...EINFACH, fassung }, anwesende: ['p1', 'p2', 'p3', 'p5'] },
			{ ja: 2, nein: 1, enthaltung: 0 }
		);
		expect(a.angenommen).toBe(true);
		expect(a.ohneKopfstimme).toMatchObject({ kennung: 'K0', feststellbar: false, offenNachHandzaehlung: true });
	});
});
