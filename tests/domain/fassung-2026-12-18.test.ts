/**
 * Fassung 2026-12-18 und die Vergleichsergebnisse: der sichere Weg zur Kopfstimme je Einheit auch an Art. 647d Abs. 1
 * und Art. 712g Abs. 3, der Satz in der Auszählmappe, und die Zählweise eines zweiten Ergebnisses, das anders zählt als
 * das gezählte. Auftrag `.auftraege/2026-11-28-votum-k6-vor-prod.md`, Kriterien 1 bis 4 und 6.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Ergebnisknoten } from '#lib/domain/regelwerk.js';
import {
	LESARTEN_VORGABE,
	L11_JE_EINHEIT,
	L11_JE_EINHEIT_QUALIFIZIERT,
	erfordernisNachAndererLesart,
	knotenNachLesart,
	pruefeLesartenImRegelwerk,
	wendeLesartAn,
	type Lesartenwahl
} from '#lib/domain/lesarten.js';
import {
	erfordernisAus,
	ergebniskarte,
	laufe,
	qualifiziertJeEigentuemer,
	uebersteuere,
	waehleErfordernis,
	zaehlweiseFuer,
	type Erfordernis
} from '#lib/domain/entscheidbaum.js';
import {
	VERGLEICH_ZAEHLT_PROTOKOLL,
	vergleichZaehltImProtokoll,
	andereLesartInWorten,
	einsprachelesartProtokollsatz,
	qualifiziertProtokollsatz,
	vergleichZaehlt,
	vergleichZaehltLeitung,
	zaehleAus
} from '#lib/domain/auszaehlung.js';
import {
	MAPPE_KOEPFE_GEZAEHLT,
	MAPPE_QUALIFIZIERT_JE_EIGENTUEMER,
	baueAuszaehlmappe,
	einspracheMappensatz,
	koepfeGezaehlt,
	mappenpostenAus
} from '#lib/domain/auszaehlmappe.js';
import { JE_EINHEIT_QUALIFIZIERT } from '#lib/rules/quorum-2026-12-16.js';
import {
	EINSTELLUNG_647D_ALT,
	EINSTELLUNG_647D_NEU,
	ERSETZUNGEN,
	JE_EINHEIT_OHNE_WEG,
	JE_EINHEIT_OHNE_WEG_WEBSITE,
	KARTEN_712G_ABS_3,
	KARTE_L6,
	nachDieserFassung
} from '#lib/rules/quorum-2026-12-18.js';
import { readFileSync } from 'node:fs';
import type { Snapshot, Vote, VoteChoice } from '#lib/domain/types.js';

const NEU = holeRegelwerk('2026-12-18');
const VOR = holeRegelwerk('2026-12-17');
const ART_647D = 'ZGB Art. 647d Abs. 1';
const knoten = (rw: typeof NEU, id: string): Ergebnisknoten => rw.knoten.find((k) => k.id === id)!;
const zahl = (text: string, teil: string) => text.split(teil).length - 1;
const karte = (rw: typeof NEU, id: string, wahlen: Lesartenwahl = LESARTEN_VORGABE) =>
	ergebniskarte(rw, knotenNachLesart(rw, knoten(rw, id), wahlen));

describe('Fassung 2026-12-18', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toEqual([]);
	});

	it('sagt an Art. 647d Abs. 1, dass je Eigentümer gezählt wird und der Beschluss nur nach beiden Zählungen sicher ist (Kriterium 1)', () => {
		const text = karte(NEU, 'k-baulich-nuetzlich').wortlautHinweis!;
		expect(zahl(text, JE_EINHEIT_OHNE_WEG)).toBe(1);
		expect(JE_EINHEIT_OHNE_WEG).toContain('zählt Votum die Köpfe hier je Eigentümer');
		expect(JE_EINHEIT_OHNE_WEG).toContain('ganz sicher nur, wenn er die Mehrheit je Eigentümer und je Einheit gezählt erreicht');
		// An Art. 647d ohne «mehr als die Hälfte aller Eigentümer» (BGE 144 III 510 E. 2.2.4; Fach K6B-R5-F-1).
		expect(JE_EINHEIT_OHNE_WEG).not.toContain('aller Eigentümer');
		// Laien K6VP-L-1, Fach K6VP-F-1: was gilt, wenn er nur je Eigentümer reicht.
		// Runde 2 (Fach K6VP-R2-F-1; Laien K6VP-R2-L-2): Fristbeginn für Abwesende und Wartezeit danach.
		for (const t of [JE_EINHEIT_OHNE_WEG, JE_EINHEIT_OHNE_WEG_WEBSITE]) {
			expect(t).toContain('Wer weder da noch vertreten war, hat dafür in der Regel einen Monat ab Erhalt des Protokolls');
			// Runde 3 (Fach K6VP-R3-F-1): der Fall mit Gesuch und die Klagefrist nach der Schlichtung.
			expect(t).toContain('Ist ein Gesuch gekommen, setzen Sie nur um, was eilt');
			expect(t).toContain('Scheitert die Schlichtung, kann noch drei Monate lang geklagt werden');
		}
		// Laien K6VP-R2-L-1: auf der Website beide Richtungen.
		expect(JE_EINHEIT_OHNE_WEG_WEBSITE).toContain('als abgelehnt, wer nicht Nein gestimmt hat');
		expect(karte(VOR, 'k-baulich-nuetzlich').wortlautHinweis).not.toContain(JE_EINHEIT_OHNE_WEG);
	});

	it('sagt es an den Karten zu Art. 712g Abs. 3, unter einer Regel beim gesetzlichen Erfordernis (Kriterium 1)', () => {
		for (const id of KARTEN_712G_ABS_3) {
			const k = knoten(NEU, id);
			expect(k.typ, id).toBe('qualifiziertes_mehr');
			expect(k.hinweise?.at(-1), id).toBe(JE_EINHEIT_OHNE_WEG);
			expect(k.hinweiseUnterRegel?.at(-1), id).toEqual({ hinweis: JE_EINHEIT_OHNE_WEG, zumGesetz: true });
			expect(JSON.stringify(knoten(VOR, id)), id).not.toContain(JE_EINHEIT_OHNE_WEG.slice(0, 60));
		}
		const l6 = knoten(NEU, KARTE_L6).lesart!.andere.einstimmigkeitsweg!;
		expect(zahl(l6, `Unterschriften nur derer, die gefehlt haben, machen ihn nicht sicher. ${JE_EINHEIT_OHNE_WEG}`)).toBe(1);
		// Fach K6VP-F-4: nicht zwischen dem qualifizierten Mehr und «dieses Mehr».
		expect(l6.indexOf(JE_EINHEIT_OHNE_WEG)).toBeGreaterThan(l6.indexOf('erreicht er es nicht, kommt er nicht zustande'));
	});

	it('lässt jede gesetzliche qualifizierte Karte ohne Satz zur Kopfstimme je Einheit hinter sich (Kriterium 1)', () => {
		const ohne = NEU.knoten
			.filter((k) => k.typ === 'qualifiziertes_mehr')
			.filter((k) => {
				const text = JSON.stringify(k) + (karte(NEU, k.id).wortlautHinweis ?? '');
				return !text.includes(JE_EINHEIT_OHNE_WEG.slice(0, 80)) && !text.includes(JE_EINHEIT_QUALIFIZIERT.slice(0, 80));
			})
			.map((k) => k.id);
		expect(ohne).toEqual([]);
	});

	it('lässt JE_EINHEIT_QUALIFIZIERT an den bestehenden Stellen unberührt (Kriterium 1)', () => {
		const vorher = zahl(JSON.stringify(VOR), JSON.stringify(JE_EINHEIT_QUALIFIZIERT).slice(1, -1));
		// Featureprüfung K6VP, N-6: nicht auf leerem Bestand grün.
		expect(vorher).toBeGreaterThan(0);
		expect(zahl(JSON.stringify(NEU), JSON.stringify(JE_EINHEIT_QUALIFIZIERT).slice(1, -1))).toBe(vorher);
	});

	it('zeigt den Satz an der sichtbaren Karte zu 712g Abs. 3 und unter L6 «Nach dem Gesetz» (Featureprüfung K6VP, N-6)', () => {
		for (const id of KARTEN_712G_ABS_3) expect(karte(NEU, id).hinweise, id).toContain(JE_EINHEIT_OHNE_WEG);
		const l6 = karte(NEU, KARTE_L6, { ...LESARTEN_VORGABE, L6: 'gesetz' }).einstimmigkeitsweg ?? '';
		expect(zahl(l6, JE_EINHEIT_OHNE_WEG)).toBe(1);
		expect(karte(VOR, KARTE_L6, { ...LESARTEN_VORGABE, L6: 'gesetz' }).einstimmigkeitsweg).not.toContain(JE_EINHEIT_OHNE_WEG);
	});

	it('nennt an Art. 647d die Wahl zu L13, nicht die Kopfstimme je Einheit (Kriterium 3)', () => {
		const text = NEU.wortlautErklaerungJeArtikel![ART_647D];
		expect(text).not.toContain(EINSTELLUNG_647D_ALT);
		expect(text).toContain(EINSTELLUNG_647D_NEU);
		expect(EINSTELLUNG_647D_NEU).toContain('unter den Anwesenden und Vertretenen oder unter allen Eigentümern');
		expect(text).not.toMatch(/Einstellung Ihrer Gemeinschaft zur Zählweise gilt/);
		expect(VOR.wortlautErklaerungJeArtikel![ART_647D]).toContain(EINSTELLUNG_647D_ALT);
	});

	it('ändert sonst nichts gegenüber 2026-12-17 (Kriterium 6)', () => {
		const geaendert = [...KARTEN_712G_ABS_3, KARTE_L6];
		for (const k of NEU.knoten) if (!geaendert.includes(k.id)) expect(k, k.id).toEqual(knoten(VOR, k.id));
		expect(NEU.fragen).toEqual(VOR.fragen);
		const { knoten: _k1, fassung: _f1, freigabevermerk: _v1, wortlautErklaerungJeArtikel: w1, ...geruest1 } = NEU;
		const { knoten: _k0, fassung: _f0, freigabevermerk: _v0, wortlautErklaerungJeArtikel: w0, ...geruest0 } = VOR;
		expect(geruest1).toEqual(geruest0);
		expect({ ...w1, [ART_647D]: '' }).toEqual({ ...w0, [ART_647D]: '' });
	});

	it('nachDieserFassung setzt die Erklärung ein und ist wiederholbar', () => {
		const alt = VOR.wortlautErklaerungJeArtikel![ART_647D];
		expect(ERSETZUNGEN).toHaveLength(1);
		expect(nachDieserFassung(alt)).toBe(NEU.wortlautErklaerungJeArtikel![ART_647D]);
		expect(nachDieserFassung(nachDieserFassung(alt))).toBe(nachDieserFassung(alt));
	});

	it('auf der Website mit dem Reglement statt der Einstellung', () => {
		const skript = readFileSync('scripts/quorumsbaum-export.mjs', 'utf8');
		expect(skript).toContain('.replaceAll(JE_EINHEIT_OHNE_WEG, JE_EINHEIT_OHNE_WEG_WEBSITE)');
		expect(skript).toContain('`${EINSTELLUNG_647D_NEU} `');
		expect(JE_EINHEIT_OHNE_WEG_WEBSITE).not.toContain('Votum');
		expect(JE_EINHEIT_OHNE_WEG_WEBSITE).not.toContain('eingestellt');
	});

	it('das Handbuch nennt die Karten zu Art. 647d und 712g Abs. 3 und die Vergleichsergebnisse', () => {
		const handbuch = readFileSync('docs/versammlung-fuehren.md', 'utf8').replace(/\s+/g, ' ');
		expect(handbuch).toContain('Ab der Fassung 2026-12-18 sagen es auch die Karten zu nützlichen baulichen Massnahmen');
		expect(handbuch).toContain('nach welcher Zählweise es die Köpfe rechnet');
	});
});

describe('Die Karte der gewöhnlichen Zuständigkeit unter L2 «Qualifiziertes Mehr»', () => {
	const L2 = (wahl: 'einfach' | 'qualifiziert'): Lesartenwahl => ({ ...LESARTEN_VORGABE, L2: wahl });

	it('trägt am qualifizierten Mehr den Satz zum Häkchen, nicht «zählen Sie auch hier je Einheit»', () => {
		const text = karte(NEU, 'k-zustaendigkeit-gewoehnlich', L2('qualifiziert')).wortlautHinweis!;
		expect(text).toContain(L11_JE_EINHEIT_QUALIFIZIERT);
		expect(text).not.toContain(L11_JE_EINHEIT);
	});

	it('bleibt am einfachen Mehr und in der Fassung 2026-12-17, wie es war', () => {
		expect(karte(NEU, 'k-zustaendigkeit-gewoehnlich', L2('einfach')).wortlautHinweis).toContain(L11_JE_EINHEIT);
		expect(karte(VOR, 'k-zustaendigkeit-gewoehnlich', L2('qualifiziert')).wortlautHinweis).toContain(L11_JE_EINHEIT);
	});
});

describe('Auszählmappe (Kriterium 2)', () => {
	it('sagt, wann ein solcher Beschluss ganz sicher ist, und dass sie je Einheit nicht rechnet', () => {
		expect(MAPPE_QUALIFIZIERT_JE_EIGENTUEMER).toContain(
			'Ganz sicher ist ein solcher Beschluss nur, wenn er die Mehrheit je Eigentümer und je Einheit gezählt erreicht.'
		);
		expect(MAPPE_QUALIFIZIERT_JE_EIGENTUEMER).toContain('Die Zählung je Einheit rechnet diese Mappe nicht.');
		// Kein Verweis auf die Karte: Im Totalausfall liegt sie nicht vor (Fach K6B-R5-F-2).
		expect(MAPPE_QUALIFIZIERT_JE_EIGENTUEMER).not.toContain('Karte');
	});
});

// ── M1: Vergleichsergebnisse (Kriterium 4) ──────────────────────────────────

/** Partei A hat drei Wohnungen, B und C je eine; die Gemeinschaft zählt je Einheit, ohne Häkchen. */
const HAUS: Snapshot = {
	meetingId: 'v-1',
	takenAt: '2026-12-20T17:00:00.000Z',
	headCountMode: 'per_unit',
	parkingCountsAsHead: false,
	headCountRuleSource: null,
	tieBreak: 'keiner',
	totalQuota: 1000,
	parties: [
		{
			partyId: 'a',
			displayName: 'Partei A',
			representativeName: null,
			isCommunity: false,
			units: [1, 2, 3].map((i) => ({ unitId: `a-${i}`, label: `Whg A${i}`, kind: 'unit' as const, countsAsHead: true, quota: 100 }))
		},
		...['b', 'c'].map((p) => ({
			partyId: p,
			displayName: `Partei ${p.toUpperCase()}`,
			representativeName: null,
			isCommunity: false,
			units: [{ unitId: `${p}-1`, label: `Whg ${p}`, kind: 'unit' as const, countsAsHead: true, quota: 350 }]
		}))
	]
};

function stimmen(wahl: Record<string, VoteChoice>): Vote[] {
	return HAUS.parties.flatMap((p) =>
		p.units.map((u) => ({
			partyId: p.partyId,
			unitId: u.unitId,
			choice: wahl[p.partyId],
			castAt: '2026-12-20T19:10:00.000Z',
			recordedByChair: false
		}))
	);
}

/** A Nein, B und C Ja: je Eigentümer 2 von 3, je Einheit 2 von 5. */
const B_UND_C = stimmen({ a: 'no', b: 'yes', c: 'yes' });

function wahlDerBewirtschaftung(L4: 'einfach' | 'qualifiziert', fassung = '2026-12-18') {
	const rw = holeRegelwerk(fassung);
	return wendeLesartAn(erfordernisAus(rw, laufe(rw, 'a-organe', ['f2-1-waehlen', 'f2-1-kompetenzen-ja'])), {
		...LESARTEN_VORGABE,
		L4
	});
}

const auszaehlung = (e: Erfordernis, m: Snapshot = HAUS, votes = B_UND_C) =>
	zaehleAus({ momentaufnahme: m, erfordernis: e, stimmen: votes, anwesende: ['a', 'b', 'c'] });

describe('Ein Vergleichsergebnis mit qualifiziertem Mehr zählt anders als das Hauptergebnis (Kriterium 4, M1)', () => {
	it('Zahlenfall: L4 «Einfaches Mehr» zählt je Einheit, das qualifizierte Mehr zum Vergleich je Eigentümer', () => {
		const e = wahlDerBewirtschaftung('einfach');
		expect(e.knotenId).toBe('k-bewirtschaftung-waehlen-erweitert');
		expect(zaehlweiseFuer(e, HAUS)).toBe('per_unit');
		expect(zaehlweiseFuer(erfordernisNachAndererLesart(e)!, HAUS)).toBe('per_owner');
		const a = auszaehlung(e);
		expect(a.koepfe).toMatchObject({ ja: 2, basis: 5 });
		expect(a.angenommen).toBe(false);
		expect(a.andereLesart).toMatchObject({ wahl: 'Qualifiziertes Mehr', koepfe: { ja: 2, basis: 3 }, angenommen: true });
		expect(a.andereLesart?.vergleichZaehlt).toBe('je_eigentuemer');
	});

	it('und umgekehrt: L4 «Qualifiziertes Mehr» zählt je Eigentümer, das einfache Mehr zum Vergleich je Einheit', () => {
		const a = auszaehlung(wahlDerBewirtschaftung('qualifiziert'));
		expect(a.koepfe).toMatchObject({ ja: 2, basis: 3 });
		expect(a.andereLesart).toMatchObject({ wahl: 'Einfaches Mehr', koepfe: { ja: 2, basis: 5 } });
		expect(a.andereLesart?.vergleichZaehlt).toBe('je_einheit');
	});

	it('die Sätze an Leitung und Protokoll sagen, nach welcher Zählweise das Vergleichsergebnis rechnet', () => {
		const a = auszaehlung(wahlDerBewirtschaftung('einfach'));
		const worte = andereLesartInWorten(a.andereLesart!, false);
		expect(worte.leitung).toContain('2 Ja von 3 Kopfstimmen');
		expect(worte.leitung.endsWith(` ${vergleichZaehltLeitung('Qualifiziertes Mehr', 'je_eigentuemer')}`)).toBe(true);
		expect(worte.leitung).toContain('Dabei zählen die Köpfe nach «Qualifiziertes Mehr» je Eigentümer, im gezählten Ergebnis je Einheit.');
		expect(worte.protokoll!.endsWith(` ${VERGLEICH_ZAEHLT_PROTOKOLL.je_eigentuemer}`)).toBe(true);
		expect(VERGLEICH_ZAEHLT_PROTOKOLL.je_eigentuemer).not.toContain('eingestellt');
		// Laien K6VP-L-2, Fach K6VP-F-2: auch das verkündete Ergebnis mit seiner Grundlage.
		expect(VERGLEICH_ZAEHLT_PROTOKOLL.je_eigentuemer).toMatch(/Das verkündete Ergebnis richtet sich nach einem anderen Mehr und zählt die Köpfe je Einheit nach dem Reglement\.$/);
		// Schritt 5 (Fach K6VP-F-2, Teil 2): die Bedingung zum Reglement; der geprüfte Wortlaut (quellen, K6P Runde 2).
		expect(VERGLEICH_ZAEHLT_PROTOKOLL.je_eigentuemer.startsWith('Dieses Ergebnis zählt die Köpfe nach dem Gesetz, eine Stimme je Eigentümer. So zählt man beim qualifizierten Mehr, ')).toBe(true);
		expect(VERGLEICH_ZAEHLT_PROTOKOLL.je_eigentuemer).toContain('wenn das Reglement die Zählung je Einheit nicht klar auch dafür vorsieht');
		expect(vergleichZaehltLeitung('X', 'je_einheit')).toContain('Am gesetzlichen qualifizierten Mehr');
		// Die Zeile im Protokoll entsteht beim Auszählen aus demselben Satz.
		expect((a.protokollhinweise ?? []).map((h) => h.satz)).toContain(worte.protokoll);

		const umgekehrt = andereLesartInWorten(auszaehlung(wahlDerBewirtschaftung('qualifiziert')).andereLesart!, false);
		expect(umgekehrt.leitung).toContain('Dabei zählen die Köpfe nach «Einfaches Mehr» je Einheit, im gezählten Ergebnis je Eigentümer.');
		expect(umgekehrt.protokoll!.endsWith(` ${VERGLEICH_ZAEHLT_PROTOKOLL.je_einheit}`)).toBe(true);
	});

	it('auch am Mehr aus Gesetz und Reglement, wenn die Leitung das einfache Mehr gesetzt hat', () => {
		const e: Erfordernis = {
			fassung: '2026-12-18',
			juristischGegengelesen: false,
			astId: 'a-verwaltung',
			knotenId: 'k-verwaltung-wichtig',
			typ: 'einfaches_mehr',
			titel: 'Wichtigere Verwaltungshandlung',
			rechtsgrundlage: 'ZGB Art. 647b Abs. 1',
			kopfbasis: 'anwesend_vertreten',
			quotenbasis: 'keine',
			kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
			quotenSchwelle: null,
			zustimmungBetroffenerNoetig: false,
			pfad: [],
			quelle: 'gewaehlt',
			gesetzlich: {
				typ: 'qualifiziertes_mehr',
				titel: 'Wichtigere Verwaltungshandlung',
				kopfbasis: 'anwesend_vertreten',
				kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
				quotenbasis: 'alle_quoten',
				quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
				zustimmungBetroffenerNoetig: false
			}
		};
		const a = auszaehlung(e);
		expect(a.koepfe).toMatchObject({ ja: 2, basis: 5 });
		expect(a.nachGesetzUndReglement).toMatchObject({ kennung: 'A', koepfe: { ja: 2, basis: 3 }, vergleichZaehlt: 'je_eigentuemer' });
		expect(andereLesartInWorten(a.nachGesetzUndReglement!, false).leitung).toContain(
			vergleichZaehltLeitung('Mehr aus Gesetz und Reglement', 'je_eigentuemer')
		);
		// Codeprüfung Schritt 5, M1: kein Protokollsatz, also auch nichts im Kopf.
		expect(andereLesartInWorten(a.nachGesetzUndReglement!, false).protokoll).toBeNull();
		expect(vergleichZaehltImProtokoll(a)).toBe(false);
		expect(vergleichZaehltImProtokoll(auszaehlung(wahlDerBewirtschaftung('einfach')))).toBe(true);
		expect(vergleichZaehltImProtokoll(auszaehlung(wahlDerBewirtschaftung('qualifiziert')))).toBe(true);
	});

	it('ohne Satz mit Häkchen, unter «je Eigentümer», vor der Fassung 2026-12-16 und bei gleicher Zählweise', () => {
		const ohneSatz = (r: ReturnType<typeof auszaehlung>['andereLesart']) => {
			expect(r?.vergleichZaehlt).toBeUndefined();
			expect(andereLesartInWorten(r!, false).leitung).not.toContain('Dabei zählen die Köpfe');
		};
		ohneSatz(auszaehlung(wahlDerBewirtschaftung('einfach'), { ...HAUS, qualifiedPerUnit: true }).andereLesart);
		ohneSatz(auszaehlung(wahlDerBewirtschaftung('einfach'), { ...HAUS, headCountMode: 'per_owner' }).andereLesart);
		ohneSatz(auszaehlung(wahlDerBewirtschaftung('einfach', '2026-12-15')).andereLesart);
	});
});

describe('Die Zeile «Köpfe gezählt» der Auszählmappe (Featureprüfung K6VP, M-2)', () => {
	const l5 = { neuAnZweiter: false, wahl: 'erste' } as const;
	const mappe = (es: Erfordernis[], m: Snapshot = HAUS) => {
		const posten = es.map((e, i) => mappenpostenAus({ nummer: `${i + 1}`, titel: 'Wahl' }, e, m, l5)!);
		const blatt = baueAuszaehlmappe({
			gemeinschaftName: 'Prüf (erfunden)',
			datum: '20. Dezember 2026',
			uhrzeit: '19:00',
			ort: 'Saal',
			gesamtquote: 1000,
			jeEinheit: m.headCountMode === 'per_unit',
			parteien: m.parties.map((p) => ({
				name: p.displayName,
				kopfstimmen: p.units.length,
				kopfstimmenJeEigentuemer: 1,
				wertquote: p.units.reduce((q, u) => q + u.quota, 0)
			})),
			posten
		});
		const wert = (z: (typeof blatt.zeilen)[number][number]) => (z?.art === 'text' ? z.wert : '');
		const zeile = (name: string) => blatt.zeilen.find((r) => wert(r[0]) === name)?.slice(5).map(wert) ?? null;
		return { blatt, koepfe: zeile(MAPPE_KOEPFE_GEZAEHLT), kopf: zeile('Traktandum'), text: JSON.stringify(blatt) };
	};

	it('sagt in beiden Richtungen je Spalte, wie sie zählt, in eigener Zelle', () => {
		const einfach = mappe([wahlDerBewirtschaftung('einfach')]);
		expect(einfach.kopf!.slice(0, 2)).toEqual(['1 Wahl', '1 zum Vergleich']);
		expect(einfach.koepfe!.slice(0, 2)).toEqual(['je Einheit', 'je Eigentümer']);
		expect(mappe([wahlDerBewirtschaftung('qualifiziert')]).koepfe!.slice(0, 2)).toEqual(['je Eigentümer', 'je Einheit']);
		// Die Spalten sind 18 Zeichen breit und brechen nicht um (Codeprüfung K6VPM, H1).
		for (const w of einfach.koepfe!) expect(w.length).toBeLessThanOrEqual(18);
	});

	it('sagt an einem älteren Traktandum derselben Mappe «je Einheit» (Laien K6VPM-L-1)', () => {
		const { kopf, koepfe } = mappe([wahlDerBewirtschaftung('qualifiziert', '2026-12-15'), wahlDerBewirtschaftung('qualifiziert')]);
		const zweites = kopf!.indexOf('2 Wahl');
		expect(koepfe!.slice(0, zweites).every((w) => w === 'je Einheit')).toBe(true);
		expect(koepfe![zweites]).toBe('je Eigentümer');
	});

	it('fehlt mit Häkchen, unter «je Eigentümer» und vor der Fassung 2026-12-16', () => {
		for (const { koepfe, text } of [
			mappe([wahlDerBewirtschaftung('einfach')], { ...HAUS, qualifiedPerUnit: true }),
			mappe([wahlDerBewirtschaftung('einfach')], { ...HAUS, headCountMode: 'per_owner' }),
			mappe([wahlDerBewirtschaftung('einfach', '2026-12-15')])
		]) {
			expect(text).toContain('zum Vergleich');
			expect(koepfe).toBeNull();
		}
	});

	it.each([
		['je_einheit', 'per_unit', 'je Einheit'],
		['je_eigentuemer', 'per_owner', 'je Eigentümer']
	] as const)('Einsprache mit von Hand gesetztem qualifiziertem Mehr, L3 «%s» (Fach K6VPM-F-1)', (einspracheLesart, zaehlweise, wort) => {
		const vorschlag = { ...waehleErfordernis(NEU, 'k-einsprache').ergebnis!, einspracheLesart };
		const e = uebersteuere(NEU, vorschlag, 'qualifiziertes_mehr', 'Das Reglement verlangt es so.').ergebnis;
		expect([e.typ, e.knotenId]).toEqual(['qualifiziertes_mehr', 'k-einsprache']);
		expect(zaehlweiseFuer(e, HAUS)).toBe(zaehlweise);
		expect(qualifiziertJeEigentuemer(e, HAUS)).toBe(false);
		expect(einsprachelesartProtokollsatz(e, HAUS)).not.toBeNull();
		expect(qualifiziertProtokollsatz(e, HAUS)).toBeNull();
		// Anker: dasselbe Mehr an einem anderen Knoten trägt ihn.
		expect(qualifiziertProtokollsatz({ ...e, knotenId: 'k-verwaltung-wichtig' }, HAUS)).not.toBeNull();
		// Die Mappe: der Satz zur Einsprache mit den 14 Tagen, nicht der zum qualifizierten Mehr.
		const { text, koepfe } = mappe([e]);
		expect(text).toContain('innert 14 Tagen');
		expect(text).toContain(einspracheMappensatz(einspracheLesart).slice(0, 60));
		expect(text).not.toContain(MAPPE_QUALIFIZIERT_JE_EIGENTUEMER);
		expect(koepfe![0]).toBe(wort);
	});

	it('spricht nicht von Köpfen, wo eine Seite keine zählt (Codeprüfung K6VPM, M1)', () => {
		const q = waehleErfordernis(NEU, 'k-verwaltung-wichtig').ergebnis!;
		const ohne: Erfordernis = { ...q, typ: 'reglementsmehr', kopfSchwelle: null };
		expect(vergleichZaehlt(q, { ...ohne, kopfSchwelle: q.kopfSchwelle }, HAUS)).toBe('je_einheit');
		expect(vergleichZaehlt(q, ohne, HAUS)).toBeNull();
		expect(vergleichZaehlt(ohne, q, HAUS)).toBeNull();
		expect(koepfeGezaehlt(mappenpostenAus({ nummer: '1', titel: 'W' }, ohne, HAUS, l5)!)).toBe('nicht gezählt');
	});
});
