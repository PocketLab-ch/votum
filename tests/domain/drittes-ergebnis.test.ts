/**
 * Das dritte Ergebnis (Nr 20; Kaskade `2026-11-19-votum-pendenzen-kaskade.md`,
 * Block nach K5 Gruppe 6; Fachfrage `quellen`
 * `pruefung/berichte/2026-11-20-votum-k5-g2-fachfrage-fach.md`): dasselbe andere
 * Mehr mit den Köpfen der Anwesenden und Vertretenen, in drei Lagen.
 *
 *  - Lage 1: L2 «Qualifiziertes Mehr» unter «Alle Eigentümer» (F-1).
 *  - Lage 2: L4 und L11 «Einfaches Mehr» unter «Alle Eigentümer» (F-2).
 *  - Lage 3: Abweichung der Leitung mit anderem Mehr unter «Alle Eigentümer» (F-3).
 *
 * Zehn erfundene Eigentümer wie in `lesart-kopfzaehlweise.test.ts`; da oder
 * vertreten sind p1 bis p7. Unter `M` halten p1 bis p5 je 120, unter `KLEIN` je 80.
 */
import { describe, expect, it } from 'vitest';
import { holeRegelwerk } from '#lib/rules/index.js';
import { erfordernisAusKnoten, uebersteuere, type Erfordernis } from '#lib/domain/entscheidbaum.js';
import { LESARTEN_VORGABE, lesartVon, type Lesartenwahl } from '#lib/domain/lesarten.js';
import { wendeReglementAn } from '#lib/domain/reglement.js';
import {
	andereLesartenVon,
	andereLesartInWorten,
	dritteErgebnisseVon,
	L13_AN_DER_ABWEICHUNG,
	mitKeinemBeschluss,
	vergleicheZu,
	zaehleAus,
	zaehleSummenAus,
	type Auszaehlung,
	type ErgebnisNachAndererLesart
} from '#lib/domain/auszaehlung.js';
import { ausFestschreibung, festschreibung } from '#lib/domain/festschreibung.js';
import { mappenpostenAus } from '#lib/domain/auszaehlmappe.js';
import type { Snapshot, Vote, VoteChoice } from '#lib/domain/types.js';

const RW = holeRegelwerk('2026-12-01');
const ALLE: Lesartenwahl = { ...LESARTEN_VORGABE, L13: 'alle' };

function momentaufnahme(gross: number, klein: number): Snapshot {
	return {
		meetingId: 'v-1',
		takenAt: '2026-12-01T17:00:00.000Z',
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
			units: [
				{ unitId: `p${i + 1}-u`, label: `Whg ${i + 1}`, kind: 'unit' as const, countsAsHead: true, quota: i < 5 ? gross : klein }
			]
		}))
	};
}
/** p1 bis p5 je 120: Fünf Ja erreichen unter den Anwesenden 600 Wertquoten. */
const M = momentaufnahme(120, 80);
/** p1 bis p5 je 80: Fünf Ja erreichen nur 400 Wertquoten, das qualifizierte Mehr fehlt. */
const KLEIN = momentaufnahme(80, 120);
const DA = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];

function stimmen(wahlen: VoteChoice[]): Vote[] {
	return wahlen.map((choice, i) => ({
		partyId: `p${i + 1}`,
		unitId: `p${i + 1}-u`,
		choice,
		castAt: '2026-12-01T19:10:00.000Z',
		recordedByChair: false
	}));
}
const VIER_JA = stimmen(['yes', 'yes', 'yes', 'yes', 'no', 'no', 'no']);
const FUENF_JA = stimmen(['yes', 'yes', 'yes', 'yes', 'yes', 'no', 'no']);

function zaehle(e: Erfordernis, v: Vote[], m: Snapshot = M, geheim = false): Auszaehlung {
	return zaehleAus({ momentaufnahme: m, erfordernis: e, stimmen: v, anwesende: DA, imAusstand: [], ...(geheim ? { geheim: true } : {}) });
}

function hergeleitet(id: string, wahlen: Lesartenwahl): Erfordernis {
	const k = RW.knoten.find((x) => x.id === id)!;
	return wendeReglementAn(erfordernisAusKnoten(RW, k), [], null, wahlen).erfordernis;
}
/** Die Enthaltungsklausel des Reglements, erfunden (wie in `lesart-kopfzaehlweise.test.ts`). */
const KLAUSEL = { fundstelle: 'Art. 12 Abs. 3 Reglement (erfunden)' };
const L11_EINFACH = () => hergeleitet('k-prozessfuehrung', { ...ALLE, L11: 'einfach' });
const L4_EINFACH = () => hergeleitet('k-bewirtschaftung-waehlen-erweitert', { ...ALLE, L4: 'einfach' });
const L2_QUALIFIZIERT = () => hergeleitet('k-zustaendigkeit-gewoehnlich', { ...ALLE, L2: 'qualifiziert' });
const ABWEICHUNG = () =>
	uebersteuere(RW, hergeleitet('k-verwaltung-wichtig', ALLE), 'einfaches_mehr', 'So stand es in der Einladung', {
		kopfbasis: 'anwesend_vertreten'
	}).ergebnis!;

/** Der Rat von L13, wie er an der Abweichung der Leitung steht (Block c1, DE-L-6); jede Ersetzung greift genau einmal. */
function anDerAbweichung(rat: string): string {
	return L13_AN_DER_ABWEICHUNG.reduce((t, [alt, neu]) => {
		expect(t.split(alt).length - 1).toBe(1);
		return t.split(alt).join(neu);
	}, rat);
}

/** Ein Ergebnis von vor dem Block: ohne die Felder des dritten Ergebnisses. */
function vonVorher(r: ErgebnisNachAndererLesart): ErgebnisNachAndererLesart {
	// Ohne `eilAusnahme`, wie ein Ergebnis aus einer Fassung vor 2026-12-08 (Block c3a).
	const { nachDerLehre: _l, nachBeidenVorgaben: _b, eilAusnahme: _e, ...alt } = r;
	return alt;
}

/**
 * **Die Sätze vor dem Block**, wörtlich vom Stand `efd11d4b` gemessen
 * (24.11.2026), für die Gegenprobe: Ein festgeschriebenes Ergebnis ohne die
 * neuen Felder zeigt sie unverändert.
 * Seit Block c1 am Rat zu L11 mit dem Satz zu den Köpfen je Einheit (Kerntext für alle Fassungen, F1-R3-F-1).
 * Seit Block c3e «Laden Sie sicherheitshalber trotzdem sofort zur weiteren Versammlung ein» statt «danach» (Codeprüfung
 * c3e, M1; Runde 5). Seit Block c3h dahinter, wer ohne Bewirtschaftung handelt (Fachfrage C3H-F-6-1). Seit Block B K6
 * der Satz zur Kopfstimme je Einheit mit dem Häkchen zum qualifizierten Mehr (Entscheid 0087).
 */
const VORHER = {
	l11_leitung:
		"Nach der Lesart, die für Ihre Gemeinschaft eingestellt ist («Einfaches Mehr»), ist der Antrag angenommen. Nach der anderen Lesart («Qualifiziertes Mehr»: mehr als die Hälfte aller Eigentümer (unabhängig davon, wer erscheint) und mehr als die Hälfte aller Wertquoten) wäre er abgelehnt: 5 Ja von 10 Kopfstimmen, nötig 6; 600 Ja von 1000 Wertquoten, nötig 501. Dieses zweite Ergebnis zählt die Köpfe unter allen Eigentümern, wie es für diese Versammlung eingestellt war. Die herrschende Lehre, die Auffassung der meisten Fachleute, zählt nur die Anwesenden und Vertretenen. Er gilt ab heute, bis ein Gericht ihn aufhebt. Wer nicht zugestimmt hat, kann ihn beim Gericht anfechten, innert eines Monats, seit er davon weiss: wer hier oder vertreten ist, ab heute, wer weder da noch vertreten war, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. Art. 75). Folgt das Gericht der anderen Lesart, kann es ihn aufheben, auch rückwirkend für einen Prozess, der schon läuft (SVIT-Kommentar Rz. 234 ad Art. 712m). Sicher ist die Ermächtigung im Streit um das Mehr, wenn eine weitere Versammlung sie mit dem qualifizierten Mehr bestätigt. Stimmt dort mehr als die Hälfte aller Eigentümer zu, kommt es auch auf die Zählweise der Köpfe nicht an. Zählt Ihre Gemeinschaft je Einheit und ist dazu «Gilt auch für das qualifizierte Mehr» eingestellt, zählen Sie auch hier je Einheit. Zählt sie je Einheit, fehlt dort aber dieses Häkchen, ist der Beschluss ganz sicher nur, wenn er die Mehrheit je Eigentümer und je Einheit gezählt erreicht. Beide Einstellungen stehen auf der Seite der Gemeinschaft im Kasten «So wird gezählt». Je Einheit zählen Einstellplätze und andere Nebenobjekte nur, wenn auch «Nebenobjekte tragen eine eigene Kopfstimme» eingestellt ist. Je Eigentümer hat auch eine Stimme, wem nur ein Einstellplatz als eigene Einheit gehört. Läuft schon eine Frist für die Klage, etwa eine des Gerichts oder eine Verjährung, handelt die Bewirtschaftung in dieser Frist und wartet nicht auf die weitere Versammlung. Gibt es keine Bewirtschaftung, handelt, wer im Beschluss dazu bestimmt ist. Ist niemand bestimmt, handelt im dringenden Fall eine Eigentümerin für die Gemeinschaft (ZGB Art. 647 Abs. 2 Ziff. 2). Läuft eine Frist des Gerichts, beantragt sie vor ihrem Ablauf eine Erstreckung (ZPO Art. 144 Abs. 2). Droht die Verjährung, unterbricht sie diese, bei Geld mit einer Betreibung, sonst mit einem Schlichtungsgesuch (OR Art. 135 Ziff. 2). Laden Sie sicherheitshalber trotzdem sofort zur weiteren Versammlung ein, nicht erst, wenn die Bewirtschaftung gehandelt hat. Bitten Sie die Abwesenden vorher um eine Vollmacht. Wie die Bewirtschaftung jetzt vorgeht und wann eine weitere Versammlung nötig wird, steht in den Hinweisen der Karte «Bewirtschaftung zur Prozessführung ermächtigen».",
	l11_protokoll:
		"Nach der anderen Auslegung («Qualifiziertes Mehr»: mehr als die Hälfte aller Eigentümer, auch der abwesenden, und mehr als die Hälfte aller Wertquoten), die ebenfalls in Frage kommt, wäre der Antrag abgelehnt gewesen: 5 Ja von 10 Kopfstimmen, nötig 6; 600 Ja von 1000 Wertquoten, nötig 501. Dieses zweite Ergebnis zählt die Köpfe unter allen Eigentümern; die herrschende Lehre, die Auffassung der meisten Fachleute, zählt nur die Anwesenden und Vertretenen.",
	l4_leitung:
		"Nach der Lesart, die für Ihre Gemeinschaft eingestellt ist («Einfaches Mehr»), ist der Antrag angenommen. Nach der anderen Lesart («Qualifiziertes Mehr»: mehr als die Hälfte aller Eigentümer (unabhängig davon, wer erscheint) und mehr als die Hälfte aller Wertquoten) wäre er abgelehnt: 5 Ja von 10 Kopfstimmen, nötig 6; 600 Ja von 1000 Wertquoten, nötig 501. Dieses zweite Ergebnis zählt die Köpfe unter allen Eigentümern, wie es für diese Versammlung eingestellt war. Die herrschende Lehre, die Auffassung der meisten Fachleute, zählt nur die Anwesenden und Vertretenen. Wer nicht zugestimmt hat, kann den Beschluss beim Gericht anfechten, innert eines Monats, seit er davon weiss: wer hier oder vertreten ist, ab heute, wer weder da noch vertreten war, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. Art. 75). Folgt das Gericht der anderen Lesart, hebt es ihn auf. Er gilt ab heute; ohne Anfechtung ist er nach Ablauf dieser Fristen nicht mehr angreifbar.",
	l4_protokoll:
		"Nach der anderen Auslegung («Qualifiziertes Mehr»: mehr als die Hälfte aller Eigentümer, auch der abwesenden, und mehr als die Hälfte aller Wertquoten), die ebenfalls in Frage kommt, wäre der Antrag abgelehnt gewesen: 5 Ja von 10 Kopfstimmen, nötig 6; 600 Ja von 1000 Wertquoten, nötig 501. Dieses zweite Ergebnis zählt die Köpfe unter allen Eigentümern; die herrschende Lehre, die Auffassung der meisten Fachleute, zählt nur die Anwesenden und Vertretenen.",
	a_leitung:
		// Seit c3b2 die Kurzform mit der Vertretung in der Schlichtung (Kerntext für alle Fassungen, Fachfrage C3B2-F-2-1).
		"Nach dem hier gewählten Mehr (mehr als die Hälfte der Anwesenden oder Vertretenen) ist der Antrag angenommen. Nach dem Mehr, das Votum aus Gesetz, Reglement und der Einstellung Ihrer Gemeinschaft zur Zählweise der Köpfe herleitet (mehr als die Hälfte aller Eigentümer (unabhängig davon, wer erscheint) und mehr als die Hälfte aller Wertquoten), wäre er abgelehnt: 5 Ja von 10 Kopfstimmen, nötig 6; 600 Ja von 1000 Wertquoten, nötig 501. Dieses zweite Ergebnis zählt die Köpfe unter allen Eigentümern, wie es für diese Versammlung eingestellt war. Die herrschende Lehre, die Auffassung der meisten Fachleute, zählt nur die Anwesenden und Vertretenen. Verkündet bleibt das Ergebnis nach dem hier gewählten Mehr; zählen Sie nicht neu aus. Als gültiges Mehr leitet Votum das aus Gesetz, Reglement und der Einstellung Ihrer Gemeinschaft zur Zählweise der Köpfe her; weicht Ihre Wahl davon ab, entscheidet im Streit das Gericht, welches gilt. Wer nicht zugestimmt hat, kann den Beschluss beim Gericht anfechten, innert eines Monats, seit er davon weiss: wer hier oder vertreten ist, ab heute, wer weder da noch vertreten war, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. Art. 75); hebt das Gericht ihn auf, gilt er als nicht gefasst, auch rückwirkend. Führen Sie ihn deshalb erst aus, wenn diese Fristen abgelaufen sind. Warten Sie danach noch einige Wochen. Fragen Sie dann die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post der Schlichtungsbehörde oder des Gerichts gekommen ist. Antwortet eine nicht oder nicht sicher, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde; die für Miete ist es nicht. Wer am letzten Tag der Frist ein Gesuch einreicht, hat die Frist gewahrt; zugestellt wird es erst später, und das kann einige Wochen dauern. Rechnen Sie lieber zu lang als zu kurz. Ist nichts gekommen, vollziehen Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate lang geklagt werden, über die Gerichtsferien länger: an Ostern und Weihnachten je gut zwei Wochen, im Sommer gut einen Monat. Einige Wochen nach Ablauf dieser Zeit fragen Sie die Bewirtschaftung erneut, ob Post des Gerichts gekommen ist. Antwortet eine nicht oder nicht sicher, fragen Sie beim Gericht am Ort der Liegenschaft nach. Hat jemand anders die Gemeinschaft in der Schlichtung vertreten, etwa ein Anwalt, fragen Sie auch ihn. Ist nichts gekommen, vollziehen Sie. Ohne Anfechtung bleibt der Beschluss in der Regel bestehen. Sie können den Antrag auch an einer weiteren Versammlung erneut stellen, mit dem Mehr, das Votum aus Gesetz, Reglement und der Einstellung Ihrer Gemeinschaft zur Zählweise der Köpfe herleitet, in der Einladung."
};

const ERREICHT_ZAHLEN = '5 Ja von 7 Kopfstimmen, nötig 4; 600 Ja von 1000 Wertquoten, nötig 501';
const VERFEHLT_ZAHLEN = '5 Ja von 7 Kopfstimmen, nötig 4; 400 Ja von 1000 Wertquoten, nötig 501';
const AUFHEBEN =
	'Ein Gericht würde den Beschluss wegen des Mehrs deshalb in der Regel nur aufheben, wenn es wie die andere Lesart das qualifizierte Mehr verlangt und dabei die Köpfe aller Eigentümer zählt.';

describe('Lage 2: L4 und L11 «Einfaches Mehr» unter «Alle Eigentümer» (F-2)', () => {
	it('L11, erreicht: Ausgang mit Zahlen und der Rat ohne weitere Versammlung für das Mehr', () => {
		const r = zaehle(L11_EINFACH(), FUENF_JA).andereLesart!;
		expect(r.nachDerLehre).toEqual({
			angenommen: true,
			abweichend: false,
			koepfe: { ja: 5, basis: 7, schwelle: 4, erreicht: true },
			quoten: { ja: 600, basis: 1000, schwelle: 501, erreicht: true }
		});
		const w = andereLesartInWorten(r, false);
		expect(w.leitung).toContain(
			`zählt nur die Anwesenden und Vertretenen. So gezählt wäre auch das qualifizierte Mehr erreicht: ${ERREICHT_ZAHLEN}. ${AUFHEBEN} Er gilt ab heute`
		);
		expect(w.leitung).toContain(lesartVon('L11')!.ratNachAnnahmeNachDerLehre!);
		expect(w.leitung).not.toContain('Sicher ist die Ermächtigung im Streit um das Mehr');
		// Runde 1: bedingt wie der Kartenhinweis, mit den Wertquoten, Rückwirkung ohne «der anderen Lesart» (DE-F-2, DE-L-1, DE-L-2).
		expect(w.leitung).toContain(
			'Geht eine Anfechtung ein, lassen Sie die Ermächtigung an einer weiteren Versammlung bestätigen, und bitten Sie die Abwesenden vorher um eine Vollmacht.'
		);
		expect(w.leitung).toContain('halten sie mehr als die Hälfte aller Wertquoten');
		expect(w.leitung).not.toContain('Folgt das Gericht der anderen Lesart');
		expect(w.leitung).toContain('Hebt ein Gericht ihn auf, wirkt das zurück, auch für einen Prozess, der schon läuft');
		expect(w.protokoll).toBe(
			VORHER.l11_protokoll + ` So gezählt wäre auch das qualifizierte Mehr erreicht gewesen: ${ERREICHT_ZAHLEN}.`
		);
		// Entscheid 0062: das Protokoll ohne Einstellung.
		expect(w.protokoll).not.toContain('eingestellt');
		expect(w.protokoll).not.toContain('wegen des Mehrs deshalb');
	});

	it('L11, verfehlt: Ausgang mit Zahlen, der Rat von vorher', () => {
		const r = zaehle(L11_EINFACH(), FUENF_JA, KLEIN).andereLesart!;
		expect(r.nachDerLehre?.angenommen).toBe(false);
		const w = andereLesartInWorten(r, false);
		expect(w.leitung).toContain(
			`zählt nur die Anwesenden und Vertretenen. Auch so gezählt wäre das qualifizierte Mehr an den Wertquoten gescheitert: ${VERFEHLT_ZAHLEN}. Er gilt ab heute`
		);
		expect(w.leitung).toContain(lesartVon('L11')!.ratNachAnnahme!);
		expect(w.leitung).not.toContain(AUFHEBEN);
		expect(w.protokoll).toContain(`Auch so gezählt wäre das qualifizierte Mehr an den Wertquoten gescheitert: ${VERFEHLT_ZAHLEN}.`);
	});

	it('verfehlt an den Köpfen: die Fassung ohne «an den Wertquoten», Leitung und Protokoll (Durchgang 2, N2)', () => {
		// Unter der Enthaltungsklausel zählt das einfache Mehr ohne die Enthaltungen; das qualifizierte nicht.
		const k = RW.knoten.find((x) => x.id === 'k-prozessfuehrung')!;
		const e = wendeReglementAn(erfordernisAusKnoten(RW, k), [], KLAUSEL, { ...ALLE, L11: 'einfach' }).erfordernis;
		const r = zaehle(e, stimmen(['yes', 'yes', 'yes', 'no', 'no', 'abstain', 'abstain'])).andereLesart!;
		expect(r.nachDerLehre).toMatchObject({ angenommen: false, koepfe: { erreicht: false } });
		const w = andereLesartInWorten(r, false);
		expect(w.leitung).toContain('Auch so gezählt wäre das qualifizierte Mehr nicht erreicht: 3 Ja von 7 Kopfstimmen, nötig 4;');
		expect(w.protokoll).toContain('Auch so gezählt wäre das qualifizierte Mehr nicht erreicht gewesen: 3 Ja von 7 Kopfstimmen, nötig 4;');
		expect(w.leitung).not.toContain('an den Wertquoten');
	});

	it('L4: «Folgt das Gericht der anderen Lesart, hebt es ihn auf» nur, wo das Mehr auch nach der Lehre fehlt', () => {
		const erreicht = andereLesartInWorten(zaehle(L4_EINFACH(), FUENF_JA).andereLesart!, false).leitung;
		expect(erreicht).toContain(`${AUFHEBEN} Wer nicht zugestimmt hat, kann den Beschluss beim Gericht anfechten`);
		expect(erreicht).not.toContain('Folgt das Gericht der anderen Lesart, hebt es ihn auf.');
		const verfehlt = andereLesartInWorten(zaehle(L4_EINFACH(), FUENF_JA, KLEIN).andereLesart!, false).leitung;
		expect(verfehlt).toContain('Folgt das Gericht der anderen Lesart, hebt es ihn auf.');
	});

	it('geheim: der Ausgang ohne Zahlen', () => {
		const r = zaehle(L11_EINFACH(), FUENF_JA, M, true).andereLesart!;
		const w = andereLesartInWorten(r, true);
		expect(w.leitung).toContain('So gezählt wäre auch das qualifizierte Mehr erreicht. Ein Gericht würde den Beschluss wegen des Mehrs');
		expect(w.protokoll).toContain('So gezählt wäre auch das qualifizierte Mehr erreicht gewesen.');
		expect(w.protokoll).not.toContain('Kopfstimmen');
	});

	it('Gegenprobe: ein Ergebnis ohne das Feld zeigt die Sätze von vorher, wörtlich', () => {
		const l11 = andereLesartInWorten(vonVorher(zaehle(L11_EINFACH(), FUENF_JA).andereLesart!), false);
		expect(l11.leitung).toBe(VORHER.l11_leitung);
		expect(l11.protokoll).toBe(VORHER.l11_protokoll);
		const l4 = andereLesartInWorten(vonVorher(zaehle(L4_EINFACH(), FUENF_JA).andereLesart!), false);
		expect(l4.leitung).toBe(VORHER.l4_leitung);
		expect(l4.protokoll).toBe(VORHER.l4_protokoll);
	});

	it('nicht unter der Vorgabe zu L13 und nicht an L2 «Einfaches Mehr» (Fachprüfung Runde 1, Lage 4)', () => {
		expect(zaehle(hergeleitet('k-prozessfuehrung', { ...LESARTEN_VORGABE, L11: 'einfach' }), FUENF_JA).andereLesart?.nachDerLehre).toBeUndefined();
		const l2 = zaehle(hergeleitet('k-zustaendigkeit-gewoehnlich', ALLE), FUENF_JA);
		expect(dritteErgebnisseVon(l2)).toEqual([]);
		expect(vergleicheZu(hergeleitet('k-zustaendigkeit-gewoehnlich', ALLE), M).some((v) => v.worte.kennung.endsWith('+L13'))).toBe(false);
	});

	it('aus Summen ohne Wertquoten kein drittes Ergebnis und die Sätze von vorher', () => {
		const a = zaehleSummenAus({ momentaufnahme: M, erfordernis: L11_EINFACH(), anwesende: DA, imAusstand: [] }, { ja: 5, nein: 2, enthaltung: 0 });
		expect(a.andereLesart?.nachDerLehre).toBeUndefined();
		expect(andereLesartInWorten(a.andereLesart!, false).leitung).not.toContain('So gezählt');
	});
});

describe('Lage 1: L2 «Qualifiziertes Mehr» unter «Alle Eigentümer» (F-1)', () => {
	it('nach beiden Standardeinstellungen angenommen: eine Zeile mit Zahlen hinter dem zweiten «dasselbe»', () => {
		const a = zaehle(L2_QUALIFIZIERT(), VIER_JA);
		expect(a.angenommen).toBe(false);
		expect(a.andereLesart?.abweichend).toBe(false);
		const r = a.andereKopfzaehlweise!;
		expect(r.abweichend).toBe(false);
		expect(r.nachBeidenVorgaben).toMatchObject({ angenommen: true, abweichend: true, wahlAmMehr: 'Einfaches Mehr', amMehrAbweichend: false });
		const w = andereLesartInWorten(r, false);
		expect(w.leitung).toMatch(
			/^Nach der anderen Zählweise \(«Anwesende und Vertretene»\) dasselbe Ergebnis\. Nach beiden Standardeinstellungen zusammen \(«Einfaches Mehr» und «Anwesende und Vertretene»\) wäre der Antrag angenommen: 4 Ja von 7 Kopfstimmen, nötig 4\. Wer nicht Nein gestimmt hat, kann auch die Ablehnung beim Gericht anfechten/
		);
		expect(w.leitung).toContain(lesartVon('L13')!.nachAblehnung!);
		expect(w.protokoll).toBe(
			'Nach der anderen Zählweise («Anwesende und Vertretene») wäre das Ergebnis dasselbe gewesen. ' +
				'Nach beiden anderen Auslegungen zusammen wäre der Antrag angenommen gewesen: 4 Ja von 7 Kopfstimmen, nötig 4. ' +
				'Gezählt ist dabei nach dem einfachen Mehr, mit den Köpfen nur der Anwesenden und Vertretenen, wie die ' +
				'herrschende Lehre, die Auffassung der meisten Fachleute, sie zählt. ' +
				lesartVon('L13')!.protokollNachAblehnung
		);
		// Die Zeile zu L2 bleibt, wie sie war.
		expect(andereLesartInWorten(a.andereLesart!, false).leitung).toBe('Nach der anderen Lesart («Einfaches Mehr») dasselbe Ergebnis.');
		// Geheim: ohne Zahlen.
		expect(andereLesartInWorten(r, true).leitung).toContain('wäre der Antrag angenommen. Wer nicht Nein');
		// Gegenprobe: ohne das Feld das «dasselbe» von vorher.
		expect(andereLesartInWorten(vonVorher(r), false).leitung).toBe('Nach der anderen Zählweise («Anwesende und Vertretene») dasselbe Ergebnis.');
	});

	it('keine Zeile, wo ein zweites Ergebnis schon abweicht oder auch das dritte ablehnt', () => {
		// Fünf Ja: Nach L13 «Anwesende und Vertretene» wäre er schon angenommen; der Satz dazu trägt den Rat.
		const fuenf = zaehle(L2_QUALIFIZIERT(), FUENF_JA).andereKopfzaehlweise!;
		expect(fuenf.abweichend).toBe(true);
		expect(andereLesartInWorten(fuenf, false).leitung).not.toContain('Standardeinstellungen');
		// Drei Ja: auch nach beiden Standardeinstellungen abgelehnt.
		const drei = zaehle(L2_QUALIFIZIERT(), stimmen(['yes', 'yes', 'yes', 'no', 'no', 'no', 'no'])).andereKopfzaehlweise!;
		expect(drei.nachBeidenVorgaben?.abweichend).toBe(false);
		expect(andereLesartInWorten(drei, false).leitung).toBe('Nach der anderen Zählweise («Anwesende und Vertretene») dasselbe Ergebnis.');
	});
});

describe('Lage 3: Abweichung der Leitung mit anderem Mehr (F-3)', () => {
	it('erreicht: der Grund, der bleibt, und der abwägende Rat von L13 statt der Vollzugssperre', () => {
		const r = zaehle(ABWEICHUNG(), FUENF_JA).nachGesetzUndReglement!;
		expect(r.nachZaehlweise).toBe('mit');
		expect(r.nachDerLehre?.angenommen).toBe(true);
		const leitung = andereLesartInWorten(r, false).leitung;
		expect(leitung).toContain(
			`zählt nur die Anwesenden und Vertretenen. So gezählt hätte der Antrag auch dieses Mehr erreicht: ${ERREICHT_ZAHLEN}. Verkündet bleibt`
		);
		expect(leitung).toContain(
			'auch rückwirkend. Angreifbar bleibt er vor allem, weil die Zählweise der Köpfe umstritten ist. Dass vor der Abstimmung ein milderes Mehr genannt war, führt in der Regel nur zur Aufhebung, wenn es das Ergebnis beeinflussen konnte. Ein Urteil genau zu diesem Fall ist uns nicht bekannt. ' +
				anDerAbweichung(lesartVon('L13')!.nachAnnahme!)
		);
		// Block c1 (DE-L-6): ohne «Die Zählung folgt der herrschenden Lehre», mit «Eilt die Sache» und dem Vertrag.
		expect(leitung).not.toContain('Die Zählung folgt der herrschenden Lehre');
		expect(leitung).toContain('für die Auflösung eines schon geschlossenen Vertrags.');
		expect(leitung).not.toContain('Führen Sie ihn deshalb erst aus');
		expect(andereLesartInWorten(r, false).protokoll).toBeNull();
	});

	it('verfehlt: Ausgang mit Zahlen, die Vollzugssperre von vorher', () => {
		const r = zaehle(ABWEICHUNG(), FUENF_JA, KLEIN).nachGesetzUndReglement!;
		expect(r.nachDerLehre?.angenommen).toBe(false);
		const leitung = andereLesartInWorten(r, false).leitung;
		expect(leitung).toContain(`Auch so gezählt hätte der Antrag dieses Mehr an den Wertquoten verfehlt: ${VERFEHLT_ZAHLEN}. Verkündet bleibt`);
		// Runde 1, DE-F-3 (F-5): die Sperre, wo es nicht eilt, und die Folge, wo es eilt.
		expect(leitung).toContain('Führen Sie ihn deshalb, wo es nicht eilt, erst aus, wenn diese Fristen abgelaufen sind.');
		expect(leitung).toContain(
			// Seit Block c1 mit dem Vertrag wie im Fall «erreicht» (Codeprüfung c1, 11). Fassung 2026-12-01: ohne `eilAusnahme`.
			'Eilt die Sache, darf er ausgeführt werden, denn er gilt. Hebt ein Gericht ihn auf, kann das Kosten nach sich ziehen, etwa für einen Rückbau oder für die Auflösung eines schon geschlossenen Vertrags. Das hergeleitete Mehr verfehlt er an den Wertquoten, wie auch immer die Köpfe gezählt werden. Ohne Anfechtung bleibt'
		);
		// Ab 2026-12-08 mit Umfang und Mass (Block c3a, C3A-F-1-1), gleich hinter «wo es nicht eilt» (C3A-L-1).
		const neu = andereLesartInWorten({ ...r, eilAusnahme: true }, false).leitung;
		expect(neu).toContain(
			'Führen Sie ihn deshalb, wo es nicht eilt, erst aus, wenn diese Fristen abgelaufen sind und die Nachfrage unten nichts ergeben hat. Was eilt, darf auch vor Ablauf der Fristen ausgeführt werden, denn der Beschluss gilt, bis ein Gericht ihn aufhebt. Es eilt, wenn durch das Warten ein Schaden droht, etwa weil Wasser ins Gebäude dringt oder eine Frist einer Behörde abläuft. Dass die Arbeit früher fertig wäre oder ein Angebot bald verfällt, genügt in der Regel nicht. Halten Sie im Protokoll fest, warum es eilt. Hebt ein Gericht den Beschluss auf, kann das Kosten nach sich ziehen, etwa für einen Rückbau oder für die Auflösung eines schon geschlossenen Vertrags. Warten Sie nach Ablauf der Fristen für alle'
		);
		expect(neu).toContain('Ist nichts gekommen, vollziehen Sie. Das hergeleitete Mehr verfehlt er an den Wertquoten, wie auch immer die Köpfe gezählt werden. Ohne Anfechtung bleibt');
		expect(leitung).not.toContain('Angreifbar bleibt er');
	});

	it('Gegenprobe: ohne das Feld der Satz von vorher, wörtlich', () => {
		expect(andereLesartInWorten(vonVorher(zaehle(ABWEICHUNG(), FUENF_JA).nachGesetzUndReglement!), false).leitung).toBe(VORHER.a_leitung);
		expect(andereLesartInWorten(vonVorher(zaehle(ABWEICHUNG(), FUENF_JA, KLEIN).nachGesetzUndReglement!), false).leitung).toContain(
			'Führen Sie ihn deshalb erst aus, wenn diese Fristen abgelaufen sind.'
		);
	});

	it('an der Wahl einer Bewirtschaftung: Zustellung an die bisherige, auch im Zweig «nur» (DE-F-4, DE-L-7)', () => {
		const l13 = lesartVon('L13')!;
		// Die Ersetzung greift.
		// Seit b2a zuerst die bisherige, dann auch die neue (B2A-F-3-3), und das Ende wie die Kurzform.
		expect(l13.nachAnnahmeBeiDerWahl).toContain('Einige Wochen danach fragen Sie die bisherige Bewirtschaftung, ob Post');
		expect(l13.nachAnnahmeBeiDerWahl).toContain('Ihr wird zugestellt, solange sie im Amt ist, und oft auch danach.');
		expect(l13.nachAnnahmeBeiDerWahl).toContain('Antwortet eine nicht oder nicht sicher, fragen Sie bei der Schlichtungsbehörde');
		expect(l13.nachAnnahmeBeiDerWahl).not.toBe(l13.nachAnnahme);
		// Seit c3a mit der Stelle der zweiten Nachfrage (C3A-F-3-1).
		expect(l13.nachAnnahme).toContain('Fragen Sie die Bewirtschaftung einige Wochen nach Ablauf dieser Zeit erneut, ob Post des Gerichts gekommen ist');
		expect(l13.nachAnnahme).not.toContain('keine Mitteilung der Schlichtungsbehörde oder des Gerichts eingegangen ist');
		expect(l13.nachAnnahmeBeiDerWahl).not.toContain('nach einem Wechsel auch die bisherige');
		const wahl = hergeleitet('k-bewirtschaftung-waehlen-erweitert', ALLE);
		const mit = uebersteuere(RW, wahl, 'einfaches_mehr', 'So stand es in der Einladung', { kopfbasis: 'anwesend_vertreten' }).ergebnis!;
		const r = zaehle(mit, FUENF_JA).nachGesetzUndReglement!;
		expect([r.nachZaehlweise, r.wahlDerBewirtschaftung, r.nachDerLehre?.angenommen]).toEqual(['mit', true, true]);
		const leitung = andereLesartInWorten(r, false).leitung;
		expect(leitung).toContain(anDerAbweichung(l13.nachAnnahmeBeiDerWahl!));
		expect(leitung).not.toContain(l13.nachAnnahme!);
		// Zweig «nur» (Pendenz K5 G6, N5): dasselbe Mehr, die Köpfe unter den Anwesenden.
		const nur = uebersteuere(RW, wahl, wahl.typ, 'So stand es in der Einladung', { kopfbasis: 'anwesend_vertreten' }).ergebnis!;
		const rn = zaehle(nur, FUENF_JA).nachGesetzUndReglement!;
		expect([rn.nachZaehlweise, rn.abweichend]).toEqual(['nur', true]);
		expect(andereLesartInWorten(rn, false).leitung).toContain(l13.nachAnnahmeBeiDerWahl!);
		// Codeprüfung Nr 20, M1: auch am zweiten Ergebnis zu L13 unter den Standardeinstellungen an der Wahl.
		const vorgabe = zaehle(hergeleitet('k-bewirtschaftung-waehlen-erweitert', LESARTEN_VORGABE), FUENF_JA).andereKopfzaehlweise!;
		expect([vorgabe.abweichend, vorgabe.wahlDerBewirtschaftung]).toEqual([true, true]);
		expect(andereLesartInWorten(vorgabe, false).leitung).toContain(l13.nachAnnahmeBeiDerWahl!);
		// Ein Ergebnis von vorher ohne das Merkmal: der Rat von vorher.
		const { wahlDerBewirtschaftung: _w, ...alt } = vorgabe;
		expect(andereLesartInWorten(alt, false).leitung).toContain(l13.nachAnnahme!);
		// Gegenprobe: an `k-verwaltung-wichtig` die gewöhnliche Fassung.
		expect(andereLesartInWorten(zaehle(ABWEICHUNG(), FUENF_JA).nachGesetzUndReglement!, false).leitung).toContain(
			anDerAbweichung(l13.nachAnnahme!)
		);
	});
});

describe('Rechnung und zweiter Weg', () => {
	const LAGEN: [string, () => Erfordernis][] = [
		['Lage 1', L2_QUALIFIZIERT],
		['Lage 2, L11', L11_EINFACH],
		['Lage 2, L4', L4_EINFACH],
		['Lage 3', ABWEICHUNG]
	];
	const WAHLEN: VoteChoice[] = ['yes', 'no', 'abstain'];
	/** Alle 3^7 Stimmbilder der sieben Anwesenden. */
	const BILDER: Vote[][] = Array.from({ length: 3 ** 7 }, (_, n) =>
		stimmen(Array.from({ length: 7 }, (_, i) => WAHLEN[Math.floor(n / 3 ** i) % 3]))
	);

	it.each(LAGEN)('%s: dieselbe Zahl wie die Spalte der Auszählmappe, und nie strenger als das zweite Ergebnis', (lage, e) => {
		const spalte = vergleicheZu(e(), M).find((v) => v.worte.kennung.endsWith('+L13'))!;
		expect(spalte).toBeDefined();
		for (const m of [M, KLEIN]) {
			for (const v of BILDER) {
				const a = zaehle(e(), v, m);
				if (a.stichentscheidOffen) continue;
				const dritte = dritteErgebnisseVon(a);
				expect(dritte.map((d) => d.kennung)).toEqual([spalte.worte.kennung]);
				const d = dritte[0].ergebnis;
				// Der zweite Weg: dieselben Stimmen nach dem Erfordernis der Spalte.
				const b = zaehle(spalte.erfordernis, v, m);
				expect(d.angenommen).toBe(b.angenommen);
				expect(d.koepfe?.ja).toBe(b.koepfe.ja);
				expect(d.abweichend).toBe(b.angenommen !== a.angenommen);
				// Monotonie: Wer unter allen das Kopfmehr erreicht, erreicht es unter den Anwesenden.
				for (const r of andereLesartenVon(a)) {
					if (r.feststellbar && r.angenommen && (r.nachDerLehre || r.kennung === 'L2')) expect(d.angenommen).toBe(true);
				}
				// In Lage 1 rechnet das Hauptergebnis beide strengeren Wahlen; in Lage 2 und 3 ist das dritte strenger.
				if (lage === 'Lage 1' && a.angenommen) expect(d.angenommen).toBe(true);
			}
		}
	});

	it('Festschreibung: das Feld übersteht den Weg über JSON', () => {
		const a = zaehle(L11_EINFACH(), FUENF_JA);
		const zurueck = ausFestschreibung(JSON.parse(JSON.stringify(festschreibung(a))));
		expect(zurueck?.andereLesart?.nachDerLehre).toEqual(a.andereLesart?.nachDerLehre);
		expect(andereLesartInWorten(zurueck!.andereLesart!, false)).toEqual(andereLesartInWorten(a.andereLesart!, false));
	});

	it('ohne Beschluss fällt auch der Protokollsatz mit dem dritten Ergebnis weg', () => {
		// Codeprüfung Nr 20, N1: je Lage die Stimmen, unter denen der Satz entsteht, und vorher die Probe, dass er steht.
		for (const [e, v] of [
			[L11_EINFACH(), FUENF_JA],
			[L2_QUALIFIZIERT(), VIER_JA]
		] as const) {
			const neu = (h: { satz: string }) => h.satz.includes('So gezählt') || h.satz.includes('beiden anderen Auslegungen');
			const a = zaehle(e, v);
			expect((a.protokollhinweise ?? []).filter(neu)).toHaveLength(1);
			const ohne = mitKeinemBeschluss(a, { grund: 'konsultativ' } as never);
			expect((ohne.protokollhinweise ?? []).some(neu)).toBe(false);
		}
	});

	it('Auszählmappe: eine Spalte je drittes Ergebnis, mit der Wahl in Worten', () => {
		const posten = mappenpostenAus({ nummer: '1', titel: 'Prozess' }, L11_EINFACH(), M, { neuAnZweiter: false, wahl: 'erste' })!;
		expect(posten.vergleiche?.map((v) => [v.kennung, v.wahl])).toEqual([
			['L11', 'Qualifiziertes Mehr'],
			['L11+L13', 'Qualifiziertes Mehr, Köpfe nur der Anwesenden und Vertretenen']
		]);
		const abw = mappenpostenAus({ nummer: '2', titel: 'Vertrag' }, ABWEICHUNG(), M, { neuAnZweiter: false, wahl: 'erste' })!;
		expect(abw.vergleiche?.at(-1)?.wahl).toBe('Mehr aus Gesetz und Reglement, Köpfe nur der Anwesenden und Vertretenen');
	});

	it('Wächter: das dritte Ergebnis genau an den drei geprüften Lagen, über alle Knoten und Wahlen (Codeprüfung Nr 20, H1)', () => {
		const lagen = new Set<string>();
		// Jede Lesart mit Wahlen, nicht eine Auswahl (Durchgang 2, N1), und mit und ohne Enthaltungsklausel.
		const kennungen = Object.keys(LESARTEN_VORGABE).filter((k) => (lesartVon(k)?.wahlen.length ?? 0) > 1);
		for (const k of RW.knoten) {
			for (const kennung of kennungen) {
				for (const w of lesartVon(kennung)!.wahlen) {
					for (const l13 of ['anwesende', 'alle'] as const) {
						for (const klausel of [null, KLAUSEL]) {
							let e: Erfordernis;
							try {
								e = wendeReglementAn(erfordernisAusKnoten(RW, k), [], klausel, { ...LESARTEN_VORGABE, L13: l13, [kennung]: w.wert } as Lesartenwahl).erfordernis;
							} catch {
								continue;
							}
							for (const v of vergleicheZu(e, M)) if (v.worte.kennung.endsWith('+L13')) lagen.add(`${k.id} ${kennung}=${w.wert} L13=${l13} ${v.worte.kennung}`);
						}
					}
				}
			}
		}
		expect([...lagen].sort()).toEqual([
			'k-bewirtschaftung-waehlen-erweitert L4=einfach L13=alle L4+L13',
			'k-erneuerungsfonds-entnahme L17=svit L13=alle L17+L13',
			'k-prozessfuehrung L11=einfach L13=alle L11+L13',
			'k-zustaendigkeit-gewoehnlich L2=qualifiziert L13=alle L2+L13'
		]);
		// Lage 3 nur über die Abweichung der Leitung, nie aus der Herleitung allein.
		expect(vergleicheZu(ABWEICHUNG(), M).map((v) => v.worte.kennung)).toContain('A+L13');
		// L17 «Nach dem SVIT-Kommentar» unter «Alle Eigentümer»: seit Block c1 das dritte Ergebnis im gewöhnlichen Zweck
		// (Fachfrage C1, Frage 7), nicht an der vereinbarten weiteren Verwendung (C1-F-7-1: der Wächter um diesen Knoten).
		const l17 = hergeleitet('k-erneuerungsfonds-entnahme', { ...ALLE, L17: 'svit' });
		expect(zaehle(l17, FUENF_JA).andereLesart?.anderesNachZaehlweiseAlle).toBe(true);
		expect(zaehle(l17, FUENF_JA).andereLesart?.nachDerLehre).toEqual({
			angenommen: true,
			abweichend: false,
			koepfe: { ja: 5, basis: 7, schwelle: 4, erreicht: true },
			quoten: { ja: 600, basis: 1000, schwelle: 501, erreicht: true }
		});
		const vereinbart = hergeleitet('k-erneuerungsfonds-entnahme-vereinbart', { ...ALLE, L17: 'svit' });
		expect(vergleicheZu(vereinbart, M).some((v) => v.worte.kennung.endsWith('+L13'))).toBe(false);
		expect(zaehle(vereinbart, FUENF_JA).andereLesart?.nachDerLehre).toBeUndefined();
	});

	it('im Miteigentum kein drittes Ergebnis (Entscheid 0067)', () => {
		for (const e of [L11_EINFACH(), L2_QUALIFIZIERT(), ABWEICHUNG()]) {
			expect(vergleicheZu({ ...e, miteigentum: true }, M).some((v) => v.worte.kennung.endsWith('+L13'))).toBe(false);
		}
	});
});
