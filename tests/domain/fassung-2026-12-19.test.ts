/**
 * Fassung 2026-12-19 und die Kerntexte aus Schritt 7: Zählpunkte (A-3, A-5, A-7, A-8, A-9), Wartezeit nach der Frist
 * (B), Abbruch (C) und die Frist «ab Versand» (D). Je neue Stelle der Satz da, die ältere Fassung unverändert.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { knotenVon, pruefeRegelwerk, type Ergebnisknoten } from '#lib/domain/regelwerk.js';
import { L9_JE_EINHEIT, L9_WERTQUOTEN, lesartVon, pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import {
	EINWAND_IM_SAAL_NUR_MILDER_C3B3,
	FOLGE_DER_WAHL_NUR_MILDER,
	FOLGE_DER_WAHL_UNKLAR_AUFHEBEN,
	FOLGE_DER_WAHL_UNKLAR_NOTWENDIG,
	FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH,
	FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH_ALLEIN,
	NEIN_IM_SAAL_UNTERSCHRIFT,
	erfordernisAusKnoten
} from '#lib/domain/entscheidbaum.js';
import { ZAEHLBASIS_WEG } from '#lib/domain/auszaehlung.js';
import { VON_HAND_EINWAND_ZEIGER_NUR_MILDER } from '#lib/domain/vonhand.js';
import {
	OHNE_KOEPFE_HINWEIS,
	pruefeReglementsregel,
	regelOhneKoepfeGiltFuer,
	wendeReglementAn,
	type Reglementsregel
} from '#lib/domain/reglement.js';
import { LESARTEN_VORGABE } from '#lib/domain/lesarten.js';
import { saetze } from '../../scripts/lib/textform.mjs';
import { satzlaengeInOrdnung } from './satzlaenge-schritt8';
import {
	KARTEN_712G_ABS_3,
	KARTE_L6,
	JE_EINHEIT_OHNE_WEG as JE_EINHEIT_OHNE_WEG_1218,
	JE_EINHEIT_OHNE_WEG_WEBSITE as JE_EINHEIT_OHNE_WEG_WEBSITE_1218
} from '#lib/rules/quorum-2026-12-18.js';
import {
	ABBRUCH,
	ANDERE_PERSON,
	AUSWEG_WARTEN,
	AUSWEG_WARTEN_ALT,
	DAGEGEN_GESTIMMT,
	ERSETZUNGEN,
	GERICHT,
	GERICHT_WAHL,
	GERICHT_WEBSITE,
	FUER_DIE_ANFECHTUNG,
	HILFE_F1_1,
	HILFE_F1_1_ALT,
	JE_EINHEIT_OHNE_WEG,
	JE_EINHEIT_OHNE_WEG_WEBSITE,
	MEHRERE_SAEUMIGE,
	NACH_DER_FRIST_WEBSITE,
	NUR_FAMILIE,
	NUR_JE_EIGENTUEMER,
	PARTNER_VOLLMACHT,
	PARTNER_WEBSITE,
	VERTRETER_NICHT_EIGENTUEMER,
	VOLLMACHT_AN_IHN,
	VOLLMACHT_AN_IHN_WEBSITE,
	VOLLMACHT_NICHT_EIGENTUEMER,
	VOR_K,
	WAS_SIE_DARF,
	ZUSTAENDIGKEIT_WARTEN,
	ZUSTAENDIGKEIT_WARTEN_ALT,
	begruendungAufDerWebsite,
	nachDieserFassung
} from '#lib/rules/quorum-2026-12-19.js';
import { MAPPE_QUALIFIZIERT_JE_EIGENTUEMER } from '#lib/domain/auszaehlmappe.js';

const NEU = holeRegelwerk('2026-12-19');
const VOR = holeRegelwerk('2026-12-18');
const ART_647D = 'ZGB Art. 647d Abs. 1';
const PROZESS = 'k-prozessfuehrung';
const ZUSTAENDIGKEIT = 'k-zustaendigkeit-gewoehnlich';
const AUSWEG = 'k-baulich-luxurioes-ausweg';
const knoten = (rw: typeof NEU, id: string): Ergebnisknoten => rw.knoten.find((k) => k.id === id)!;
const zahl = (text: string, teil: string) => text.split(teil).length - 1;
const datei = (pfad: string) => readFileSync(pfad, 'utf8');
const flach = (t: string) => t.replace(/\s+/g, ' ');

describe('Fassung 2026-12-19', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toEqual([]);
	});

	it('ändert sonst nichts gegenüber 2026-12-18', () => {
		const geaendert: string[] = [...KARTEN_712G_ABS_3, KARTE_L6, PROZESS, ZUSTAENDIGKEIT, AUSWEG];
		for (const k of NEU.knoten) if (!geaendert.includes(k.id)) expect(k, k.id).toEqual(knoten(VOR, k.id));
		for (const id of geaendert) expect(knoten(NEU, id), id).not.toEqual(knoten(VOR, id));
		for (const f of NEU.fragen) if (f.id !== 'f1-1') expect(f, f.id).toEqual(VOR.fragen.find((g) => g.id === f.id));
		const {
			knoten: _k1,
			fassung: _f1,
			freigabevermerk: _v1,
			fragen: _q1,
			wortlautErklaerungJeArtikel: w1,
			...geruest1
		} = NEU;
		const {
			knoten: _k0,
			fassung: _f0,
			freigabevermerk: _v0,
			fragen: _q0,
			wortlautErklaerungJeArtikel: w0,
			...geruest0
		} = VOR;
		expect(geruest1).toEqual(geruest0);
		expect({ ...w1, [ART_647D]: '' }).toEqual({ ...w0, [ART_647D]: '' });
	});

	it('nachDieserFassung führt jeden alten Wortlaut in den neuen und ist wiederholbar', () => {
		expect(ERSETZUNGEN).toHaveLength(13);
		for (const [alt, neu] of ERSETZUNGEN) {
			expect(nachDieserFassung(alt)).toBe(neu);
			expect(nachDieserFassung(nachDieserFassung(alt))).toBe(neu);
		}
		expect(nachDieserFassung(VOR.wortlautErklaerungJeArtikel![ART_647D])).toBe(
			NEU.wortlautErklaerungJeArtikel![ART_647D]
		);
	});
});

// ── A-3: Kern, an der Ausschlussklage ───────────────────────────────────────

describe('A-3: Regel allein nach Wertquoten an der Ermächtigung zur Ausschlussklage (Kern)', () => {
	it('Votum zählt dort unter «Köpfe zählen nicht» nach dem Gesetz', () => {
		// Seit Schritt 8 (S7F-R2-5) mit der Karte, die eine Regel zulassen muss, und der Ausschlussklage beim Namen.
		expect(OHNE_KOEPFE_HINWEIS).toContain('sonst zählt es nach dem Gesetz');
		// Die Karte rechnet das einfache Mehr aller Eigentümer ohne den Beklagten und ordnet Regeln ein; eine Regel ohne
		// Köpfe ist gegen ein Mehr mit Köpfen «gemischt» und wird nicht angewandt, fallgenau wie allgemein.
		const k = knotenVon(NEU, 'k-ausschlussklage')!;
		expect([k.typ, k.reglementsverhalten]).toEqual(['einfaches_mehr', 'einordnen']);
		expect(regelOhneKoepfeGiltFuer(NEU, k.geschaeftsart, k.id)).toEqual([]);
		for (const knotenId of [k.id, undefined]) {
			const regel: Reglementsregel = {
				...pruefeReglementsregel(
					{
						stwegId: 'stweg-erfunden',
						geschaeftsart: k.geschaeftsart,
						knotenId,
						kopfSchwelle: null,
						kopfbasis: 'anwesend_vertreten',
						quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
						quotenbasis: 'anwesend_vertreten',
						fundstelle: 'Art. 99 Reglement (erfunden)',
						enthaltungZaehltMit: true
					},
					NEU
				),
				id: 'r-1'
			};
			const vorschlag = erfordernisAusKnoten(NEU, k);
			const a = wendeReglementAn(vorschlag, [regel], null, LESARTEN_VORGABE);
			expect(a.vorbehalt, String(knotenId)).toBe('gemischt');
			// Das Erfordernis bleibt das des Gesetzes; dazu kommt nur die Einstellung der Gemeinschaft zur Zählweise (L13).
			const { typ, kopfbasis, kopfSchwelle, quotenbasis, quotenSchwelle, quelle } = a.erfordernis;
			expect({
				typ,
				kopfbasis,
				kopfSchwelle,
				quotenbasis,
				quotenSchwelle,
				quelle
			}).toEqual({
				typ: vorschlag.typ,
				kopfbasis: vorschlag.kopfbasis,
				kopfSchwelle: vorschlag.kopfSchwelle,
				quotenbasis: vorschlag.quotenbasis,
				quotenSchwelle: vorschlag.quotenSchwelle,
				quelle: vorschlag.quelle
			});
			expect(kopfSchwelle).not.toBeNull();
		}
	});

	it('steht überall hinter L9_JE_EINHEIT', () => {
		const lesarten = datei('src/lib/domain/lesarten.ts');
		const auszaehlung = datei('src/lib/domain/auszaehlung.ts');
		// Je Datei: jede Verwendung von L9_JE_EINHEIT trägt den Satz dahinter (vier und vier).
		expect(zahl(lesarten, '${L9_JE_EINHEIT}')).toBe(4);
		expect(zahl(lesarten, '${L9_JE_EINHEIT} ${L9_WERTQUOTEN}')).toBe(4);
		expect(zahl(auszaehlung, '${L9_JE_EINHEIT}')).toBe(4);
		expect(zahl(auszaehlung, '${L9_JE_EINHEIT} ${L9_WERTQUOTEN}')).toBe(3);
		// Codeprüfung M3: an der vierten Stelle hinter dem Satz mit «Sonst», der an «ist die Ermächtigung sicher» hängt.
		expect(auszaehlung).toContain('ist die Ermächtigung sicher. ${L9_JE_EINHEIT} Sonst ist ein');
		expect(auszaehlung).toContain('`Zustellung des Protokolls. ${L9_WERTQUOTEN} ` +');
		const beide = `${L9_JE_EINHEIT} ${L9_WERTQUOTEN}`;
		expect(lesartVon('L9')!.folgeMilderWahl).toContain(beide);
		expect(lesartVon('L10')!.stattNaechsterVersammlung).toContain(beide);
		expect(ZAEHLBASIS_WEG.endsWith(beide)).toBe(true);
		expect(L9_WERTQUOTEN).toBe(
			'Zählt Ihr Reglement das Mehr allein nach Wertquoten, ist ebenso nicht geklärt, ob das für diese Ermächtigung ' +
				'gilt. Votum zählt hier die Köpfe nach dem Gesetz. Ganz sicher ist sie, wenn die Ja-Stimmen zudem die ' +
				'Schwelle Ihres Reglements bei den Wertquoten erreichen. Das rechnen Sie selbst nach; die Wertquoten des ' +
				'Beklagten und der Angehörigen im Ausstand zählen dabei mit, wie ein Nein.'
		);
		expect(flach(datei('docs/versammlung-fuehren.md'))).toContain(`eingestellt ist. ${L9_WERTQUOTEN}`);
	});
});

// ── A-5, A-7, A-8a: Prozessführung ──────────────────────────────────────────

describe('A-5, A-7, A-8a: an der Prozessführung (Fassung)', () => {
	it('A-5: der Vertreter, der nicht Eigentümer ist, in den mehreren Säumigen, Anwendung und Website', () => {
		const satz = `(BGE 134 III 481 E. 3.8; SVIT-Kommentar Rz. 150 ad Art. 712m). ${VERTRETER_NICHT_EIGENTUEMER}`;
		expect(zahl(MEHRERE_SAEUMIGE, satz)).toBe(1);
		expect(zahl(knoten(NEU, PROZESS).begruendung!, satz)).toBe(1);
		const absatz = VOR_K[PROZESS]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!;
		expect(absatz.text).toContain(MEHRERE_SAEUMIGE);
		expect(JSON.stringify(VOR)).not.toContain(VERTRETER_NICHT_EIGENTUEMER);
	});

	it('A-5: an der Vollmacht an den Säumigen, Anwendung und Website', () => {
		const satz = `Die Stimme seines Vertreters ist ungültig (BGE 134 III 481 E. 3.8 und 3.9). ${VOLLMACHT_NICHT_EIGENTUEMER}`;
		for (const t of [VOLLMACHT_AN_IHN, VOLLMACHT_AN_IHN_WEBSITE]) expect(zahl(t, satz)).toBe(1);
		expect((knoten(NEU, PROZESS).hinweise ?? []).some((h) => h.includes(VOLLMACHT_AN_IHN))).toBe(true);
		expect(JSON.stringify(VOR)).not.toContain(VOLLMACHT_NICHT_EIGENTUEMER);
	});

	it('A-7: die eingetragene Partnerin, wenn das Reglement nur Familienmitglieder zulässt', () => {
		const satz = `durch sie nicht ausschliesst. ${NUR_FAMILIE} Rechnen Sie dann die Proben wie oben.`;
		for (const t of [PARTNER_VOLLMACHT, PARTNER_WEBSITE]) expect(zahl(t, satz)).toBe(1);
		expect((knoten(NEU, PROZESS).hinweise ?? []).some((h) => h.includes(satz))).toBe(true);
		expect(JSON.stringify(VOR)).not.toContain(NUR_FAMILIE.slice(0, 60));
	});

	it('A-8a: unterschrieben und dagegen gestimmt, Anwendung und Website', () => {
		expect(MEHRERE_SAEUMIGE).toContain(DAGEGEN_GESTIMMT);
		expect(MEHRERE_SAEUMIGE).not.toContain('holen Sie Rat ein, bevor sich die Bewirtschaftung auf das Blatt stützt');
		expect(knoten(NEU, PROZESS).begruendung).toContain(DAGEGEN_GESTIMMT);
		expect(knoten(VOR, PROZESS).begruendung).toContain(
			'holen Sie Rat ein, bevor sich die Bewirtschaftung auf das Blatt stützt'
		);
	});

	it('auf der Website über die Bausteine dieser Fassung', () => {
		const skript = datei('scripts/quorumsbaum-export.mjs');
		expect(skript).toContain("import { MEHRERE_SAEUMIGE, VOR_K } from '../src/lib/rules/quorum-2026-12-19.ts';");
		expect(skript).toContain(
			"import { PARTNER_WEBSITE, VOLLMACHT_AN_IHN_WEBSITE } from '../src/lib/rules/quorum-2026-12-19.ts';"
		);
		expect(skript).toContain("import { nachDieserFassung } from '../src/lib/rules/quorum-2026-12-20.ts';");
		// Seit Schritt 8 die Fassung 2026-12-20; die Bausteine dieser Fassung bleiben aus 2026-12-19.
		expect(skript).toContain('const rw = REGELWERK_2026_12_20;');
	});
});

describe('A-8b: wer im Saal Nein stimmte und unterschreibt (Kern)', () => {
	it('steht hinter der Verkündung, nicht zwischen «Fehlt eine Zustimmung» und «dann»', () => {
		expect(EINWAND_IM_SAAL_NUR_MILDER_C3B3).toContain(
			// Codeprüfung M3: hinter der Verkündung, «dann» hängt an «Fehlt eine Zustimmung».
			'Nein stimmte oder vor dem Unterschreiben ging. Verkünden Sie dann: an der Versammlung abgelehnt, weil ' +
				'Zustimmungen fehlen. Sagen Sie dazu, dass sie das Blatt bis zur Frist unterschreiben können; wer im Saal ' +
				'ist, erhält es gleich dort. Dass auch unterschreiben kann, wer im Saal Nein stimmte, ist nicht ' +
				'ausdrücklich entschieden. Hängt die Annahme an einer solchen Unterschrift, ist sie erst mit einem neuen ' +
				'Blatt an alle sicher.'
		);
	});
});

// ── A-9 ─────────────────────────────────────────────────────────────────────

describe('A-9: der sichere Weg zur Kopfstimme je Einheit (Fassung)', () => {
	it('sagt, was Votum verkündet, und dass offen ist, ob er nach der Frist sicher gilt', () => {
		expect(JE_EINHEIT_OHNE_WEG).toContain(NUR_JE_EIGENTUEMER);
		expect(JE_EINHEIT_OHNE_WEG).not.toContain('gilt er als angenommen, aber');
		expect(zahl(JSON.stringify(NEU), NUR_JE_EIGENTUEMER)).toBe(10);
		expect(zahl(JSON.stringify(NEU), JE_EINHEIT_OHNE_WEG)).toBe(10);
		expect(zahl(JSON.stringify(VOR), JE_EINHEIT_OHNE_WEG_1218)).toBe(10);
		expect(JSON.stringify(VOR)).not.toContain(NUR_JE_EIGENTUEMER.slice(0, 60));
		// Featureprüfung Schritt 7, Gegenprobe B: der Kern der Aussage wörtlich, nicht nur über die Konstante.
		expect(NUR_JE_EIGENTUEMER).toContain('verkündet Votum ihn als angenommen');
		expect(NUR_JE_EIGENTUEMER).toContain('Ob er nach Ablauf dieser Frist sicher gilt, ist nicht geklärt.');
		expect(NUR_JE_EIGENTUEMER).toContain('mit der Mehrheit nach beiden Zählungen bestätigen');
	});

	it('auf der Website hinter den beiden Richtungen der Anfechtung', () => {
		expect(JE_EINHEIT_OHNE_WEG_WEBSITE).toContain(`je innert eines Monats beim Gericht. ${NACH_DER_FRIST_WEBSITE}`);
		expect(JE_EINHEIT_OHNE_WEG_WEBSITE).not.toContain('Votum');
		const skript = datei('scripts/quorumsbaum-export.mjs');
		expect(skript).toContain(
			"import { ABBRUCH, EINSTELLUNG_647D_NEU, JE_EINHEIT_OHNE_WEG, JE_EINHEIT_OHNE_WEG_WEBSITE } from '../src/lib/rules/quorum-2026-12-19.ts';"
		);
		expect(skript).toContain('.replaceAll(JE_EINHEIT_OHNE_WEG, JE_EINHEIT_OHNE_WEG_WEBSITE)');
	});
});

// ── B ───────────────────────────────────────────────────────────────────────

describe('B: die Wochen nach der Frist', () => {
	it('an der gewöhnlichen Zuständigkeit an beiden Stellen (Fassung)', () => {
		const k = knoten(NEU, ZUSTAENDIGKEIT);
		expect((k.hinweise ?? []).filter((h) => h.endsWith(ZUSTAENDIGKEIT_WARTEN))).toHaveLength(1);
		expect((k.hinweiseUnterRegel ?? []).filter((u) => u.hinweis.endsWith(ZUSTAENDIGKEIT_WARTEN))).toHaveLength(1);
		expect(JSON.stringify(k)).not.toContain(ZUSTAENDIGKEIT_WARTEN_ALT);
		expect(zahl(JSON.stringify(knoten(VOR, ZUSTAENDIGKEIT)), ZUSTAENDIGKEIT_WARTEN_ALT)).toBe(2);
	});

	it('im Rechtssatz des Auswegs der luxuriösen Massnahme (Fassung)', () => {
		expect(knoten(NEU, AUSWEG).reglementsrecht).toContain(AUSWEG_WARTEN);
		expect(knoten(NEU, AUSWEG).reglementsrecht).not.toContain(AUSWEG_WARTEN_ALT);
		expect(knoten(VOR, AUSWEG).reglementsrecht).toContain(AUSWEG_WARTEN_ALT);
	});

	it('an den fünf Folgen der Wahl und an L12 (Kern)', () => {
		const schluss =
			'Sonst vollziehen Sie Beschlüsse, die nur sie erreichen, erst, wenn die Anfechtungsfrist für alle abgelaufen ' +
			'ist. Warten Sie danach noch einige Wochen, ob Post der Schlichtungsbehörde kommt.';
		for (const t of [
			FOLGE_DER_WAHL_NUR_MILDER,
			FOLGE_DER_WAHL_UNKLAR_AUFHEBEN,
			FOLGE_DER_WAHL_UNKLAR_NOTWENDIG,
			FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH,
			FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH_ALLEIN
		]) {
			expect(t).toContain(schluss);
			expect(t).not.toContain('erst nach Ablauf der Anfechtungsfrist');
		}
		expect(lesartVon('L12')!.ratNachAnnahme).toContain(
			'Vergeben Sie Aufträge erst, wenn alle eingetragenen Eigentümer unterschrieben haben. Sonst erst, wenn die ' +
				'Frist abgelaufen ist und einige Wochen danach keine Post der Schlichtungsbehörde gekommen ist. Was dabei ' +
				'gilt, steht in den Hinweisen der Karte «Luxuriöse bauliche Massnahme».'
		);
	});
});

// ── C ───────────────────────────────────────────────────────────────────────

describe('C: der Abbruch an der Hilfe zu f1-1 (Fassung)', () => {
	it('steht hinter der bisherigen Hilfe, die ältere Fassung bleibt', () => {
		const neu = NEU.fragen.find((f) => f.id === 'f1-1')!.hilfe!;
		expect(neu).toBe(HILFE_F1_1);
		expect(neu.endsWith(`wird sie wiederhergestellt? ${ABBRUCH}`)).toBe(true);
		expect(VOR.fragen.find((f) => f.id === 'f1-1')!.hilfe).toBe(HILFE_F1_1_ALT);
		expect(ABBRUCH).toContain('(ZGB Art. 647d Abs. 2, 647e Abs. 2)');
		expect(ABBRUCH).toContain('(ZGB Art. 647b Abs. 1; Rz. 112 ad Art. 712a)');
		expect(ABBRUCH).toContain('(ZGB Art. 648 Abs. 2; Rz. 150c ad Art. 712a)');
		// Featureprüfung Schritt 7, Gegenprobe B: die Aussagen wörtlich.
		for (const satz of [
			'Mit Ersatz zählt er wie der Ersatz.',
			'Ohne Ersatz ist nicht geklärt, wie er eingeteilt wird.',
			'ob man sie ersetzt, ist eine eigene Frage',
			'Verzichten Sie im Zweifel nur mit dem qualifizierten Mehr darauf'
		])
			expect(ABBRUCH).toContain(satz);
	});
});

// ── D ───────────────────────────────────────────────────────────────────────

describe('D: die Frist «ab Versand» (Kern, Maske, Doku)', () => {
	const OFFEN = 'Ob eine Regel Ihres Reglements «ab Versand» vorgeht, ist nicht geklärt; planen Sie mit dem Empfang.';

	it('an der Maske der Reglementsseite, ohne die Anfechtung nach der Regel des Reglements', () => {
		const maske = flach(datei('src/routes/gemeinschaften/[id=kennung]/reglement/+page.svelte'));
		expect(maske).toContain(
			`${OFFEN.slice(0, -1)}. Kommt die Einladung zu spät an, kann ein Beschluss angefochten werden.`
		);
		expect(maske).not.toContain('nach der Regel des Reglements zu spät kommt');
		expect(maske).not.toContain('genügt nach ihm eine Einladung');
	});

	it('im Handbuch und in der Doku mit Rz. 24a, 30 und ohne den alten Vorrang', () => {
		for (const pfad of ['docs/versammlung-fuehren.md', 'docs/dienste.md', 'docs/bauweise.md']) {
			const text = flach(datei(pfad));
			expect(text, pfad).toContain('(Rz. 24a, 30 ad Art. 712n)');
			expect(text, pfad).toContain('«ab Versand» vorgeht, ist nicht geklärt');
			expect(text, pfad).not.toMatch(/ab Versand, (?:gilt|genügt) nach ihm/);
		}
		expect(flach(datei('docs/bauweise.md'))).not.toContain('«Als Regel der Anwendung»; Rz. 23, 24 ad Art. 712n');
	});
});

// ── Liste D ─────────────────────────────────────────────────────────────────

describe('Liste D', () => {
	it('K6VP-R4-F-1: nach Ablauf der drei Monate, Anwendung und Website (Fassung)', () => {
		expect(JE_EINHEIT_OHNE_WEG).toContain(`über die Gerichtsferien länger. ${GERICHT}`);
		expect(JE_EINHEIT_OHNE_WEG_WEBSITE).toContain(`über die Gerichtsferien länger. ${GERICHT_WEBSITE}`);
		for (const t of [JE_EINHEIT_OHNE_WEG, JE_EINHEIT_OHNE_WEG_WEBSITE])
			expect(t).not.toContain('Ist einige Wochen danach keine Post des Gerichts');
		expect(zahl(JSON.stringify(NEU), GERICHT)).toBe(10);
		for (const t of [JE_EINHEIT_OHNE_WEG_1218, JE_EINHEIT_OHNE_WEG_WEBSITE_1218])
			expect(t).toContain('Ist einige Wochen danach keine Post des Gerichts');
	});

	it('K6VPM-R3-F-1: die Mappe sagt, dass eine Spalte «je Einheit» daneben ein anderes Mehr rechnet (Kern)', () => {
		expect(
			MAPPE_QUALIFIZIERT_JE_EIGENTUEMER.endsWith(
				'Die Zählung je Einheit rechnet diese Mappe nicht. Eine Spalte «je Einheit» neben einem solchen Traktandum rechnet ein anderes Mehr.'
			)
		).toBe(true);
	});

	it('K6C-R2-F-3, R3-F-2, R3-L-1: an der Prozessführung ohne Bewirtschaftung, Anwendung, Website, Handbuch (Fassung)', () => {
		const neu = knoten(NEU, PROZESS).begruendung!;
		const vor = knoten(VOR, PROZESS).begruendung!;
		const website = begruendungAufDerWebsite(
			'Führt die Bewirtschaftung für die Gemeinschaft einen Zivilprozess, braucht sie vorher die Ermächtigung der ' +
				'Versammlung (ZGB Art. 712t Abs. 2). Weiter.'
		);
		const handbuch = flach(datei('docs/versammlung-fuehren.md'));
		for (const t of [
			GERICHT_WAHL,
			`${ANDERE_PERSON} Nie aber die Gegenpartei`,
			`(Ehegatte, Verwandte in gerader Linie). ${WAS_SIE_DARF}`
		]) {
			expect(zahl(neu, t), t).toBe(1);
			expect(zahl(website, t), t).toBe(1);
			expect(handbuch, t).toContain(t);
			expect(vor, t).not.toContain(t);
		}
		expect(vor).toContain('hat kein Gericht entschieden.');
		expect(neu).not.toContain('ohne Wahl etwa eine Eigentümerin');
		expect(datei('scripts/quorumsbaum-export.mjs')).toContain(
			"import { begruendungAufDerWebsite } from '../src/lib/rules/quorum-2026-12-19.ts';"
		);
	});

	it('K6P N7: «Was heisst das?» auf /z bezieht die Kopfstimme je Einheit auf die Einstellung', () => {
		const seite = flach(datei('src/routes/z/+page.svelte'));
		expect(seite).toContain('Eine Stimme je Einheit; so ist es für diese Gemeinschaft eingestellt.');
		expect(seite).toContain('Zählt ein Traktandum je Eigentümer, steht das oben bei Ihren Kopfstimmen.');
		expect(seite).not.toContain('Diese Gemeinschaft hat es so vereinbart');
	});

	// Seit Schritt 8 auch in reglement.ts: Die fünf Sätze der Reglementsmaske sind geteilt (Kriterium 7).
	it('S4-2: unter src/lib/domain bleibt nur L17_GEGENSTAND in der Ausnahmeliste', () => {
		const zeilen = datei('scripts/texte-ausnahmen.tsv')
			.split('\n')
			.filter((z) => z.includes('K6VP-R3, 01.12.2026') && z.startsWith('src/lib/domain/'));
		expect(zeilen.map((z) => z.split('\t').slice(0, 2).join(' ').slice(0, 60))).toEqual([
			'src/lib/domain/lesarten.ts ob die Bezahlung einer Arbeit aus'
		]);
	});
});

// ── Codeprüfung ─────────────────────────────────────────────────────────────

describe('Codeprüfung Schritt 7', () => {
	it('M1: das Handbuch trägt die Sätze dieser Fassung und des Kerns', () => {
		const handbuch = flach(datei('docs/versammlung-fuehren.md'));
		for (const t of [
			// A-8a, mit Fassungsmarke und dem alten Rat für die älteren Fassungen.
			`Ab der Fassung 2026-12-19: ${DAGEGEN_GESTIMMT}`,
			'Bis 2026-12-18 heisst es dort «holen Sie Rat ein, bevor sich die Bewirtschaftung auf das Blatt stützt».',
			// A-5 an beiden Stellen, A-7.
			`Ab der Fassung 2026-12-19: ${VERTRETER_NICHT_EIGENTUEMER}`,
			`hinter «Die Stimme seines Vertreters ist ungültig»: ${VOLLMACHT_NICHT_EIGENTUEMER}`,
			`vor «Rechnen Sie dann die Proben wie oben» steht: ${NUR_FAMILIE}`,
			// A-8b ohne Fassungsmarke (Kern).
			'Zustimmungen fehlen». Dass auch unterschreiben kann, wer im Saal Nein stimmte, ist nicht ausdrücklich ' +
				'entschieden. Hängt die Annahme an einer solchen Unterschrift, ist sie erst mit einem neuen Blatt an alle sicher.',
			// Liste D 3 bis 5 mit Fassungsmarke.
			'ab der Fassung 2026-12-19 «hat das Bundesgericht nicht entschieden», «etwa eine Eigentümerin oder eine ' +
				'Anwältin» und «was die Vertreterin darf»'
		])
			expect(handbuch, t.slice(0, 50)).toContain(t);
		expect(handbuch).not.toContain('dann dagegen gestimmt, holen Sie Rat ein');
	});

	it('M2: «für die Anfechtung» hinter dem Satz zur Bestätigung, nur in der Anwendung', () => {
		expect(JE_EINHEIT_OHNE_WEG).toContain(FUER_DIE_ANFECHTUNG);
		expect(JE_EINHEIT_OHNE_WEG).not.toContain('hat dafür in der Regel');
		expect(zahl(JSON.stringify(NEU), FUER_DIE_ANFECHTUNG)).toBe(10);
		expect(JE_EINHEIT_OHNE_WEG_WEBSITE).toContain('Wer weder da noch vertreten war, hat dafür in der Regel');
	});
});

describe('Featureprüfung Schritt 7, Z1: der Hinweis über der Maske (Kern)', () => {
	it('trägt am Ende dieselben zwei Sätze wie der Abschnitt der Karte', () => {
		expect(NEIN_IM_SAAL_UNTERSCHRIFT).toBe(
			'Dass auch unterschreiben kann, wer im Saal Nein stimmte, ist nicht ausdrücklich entschieden. Hängt die ' +
				'Annahme an einer solchen Unterschrift, ist sie erst mit einem neuen Blatt an alle sicher.'
		);
		expect(
			VON_HAND_EINWAND_ZEIGER_NUR_MILDER.endsWith(
				`steht auf der Karte im Abschnitt «Wird im Saal eine Bestimmung eingewendet». ${NEIN_IM_SAAL_UNTERSCHRIFT}`
			)
		).toBe(true);
		expect(EINWAND_IM_SAAL_NUR_MILDER_C3B3).toContain(`erhält es gleich dort. ${NEIN_IM_SAAL_UNTERSCHRIFT}`);
	});
});

// ── Satzlänge ───────────────────────────────────────────────────────────────

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		const neu = [
			L9_WERTQUOTEN,
			VERTRETER_NICHT_EIGENTUEMER,
			VOLLMACHT_NICHT_EIGENTUEMER,
			NUR_FAMILIE,
			DAGEGEN_GESTIMMT,
			NUR_JE_EIGENTUEMER,
			NACH_DER_FRIST_WEBSITE,
			ZUSTAENDIGKEIT_WARTEN,
			AUSWEG_WARTEN,
			ABBRUCH,
			lesartVon('L12')!.ratNachAnnahme!,
			FOLGE_DER_WAHL_NUR_MILDER,
			EINWAND_IM_SAAL_NUR_MILDER_C3B3.slice(
				EINWAND_IM_SAAL_NUR_MILDER_C3B3.indexOf('Dass auch unterschreiben'),
				EINWAND_IM_SAAL_NUR_MILDER_C3B3.indexOf('an alle sicher.') + 'an alle sicher.'.length
			)
		];
		// Seit Schritt 8 misst der Satzteiler über «Bst.» und «i.V.m.» hinweg; die seither bekannten langen Sätze nimmt `satzlaengeInOrdnung` aus (S8-1).
		expect(neu.flatMap((t) => saetze(t)).filter((s) => !satzlaengeInOrdnung(s))).toEqual([]);
	});
});
