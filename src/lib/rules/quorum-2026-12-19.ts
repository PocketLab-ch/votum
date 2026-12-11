/**
 * Fassung 2026-12-19: Zählpunkte, Wartezeit und Abbruch (Schritt 7 vor der ersten Versammlung, Blöcke A, B und C).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-18 abgeleitet. Die Fassungen bis 2026-12-18 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten und keine Lesart dieser Fassung ändert sich; an den Fragen ändert sich
 * nur die Hilfe zu `f1-1` (C).
 *
 * **Was sich ändert:**
 *
 *  - **A-5, mehrere Säumige** (`MEHRERE_SAEUMIGE`, Anwendung und Website): ob ein Ehegatte oder Verwandter, der nicht
 *    Eigentümer ist, als Vertreter anderer ausgeschlossen ist, ist nicht geklärt; ebenso an der Vollmacht an den
 *    Säumigen (`VOLLMACHT_AN_IHN`, Anwendung und Website).
 *  - **A-7, die eingetragene Partnerin**, wenn das Reglement nur Familienmitglieder als Vertreter zulässt
 *    (`PARTNER_VOLLMACHT`, Anwendung und Website).
 *  - **A-8a, das Blatt an der Prozessführung:** wer unterschrieben und an der Versammlung dagegen gestimmt hat
 *    (`MEHRERE_SAEUMIGE`, Anwendung und Website).
 *  - **A-9, der sichere Weg zur Kopfstimme je Einheit:** was Votum verkündet und ob der Beschluss nach Ablauf der
 *    Frist sicher gilt (`JE_EINHEIT_OHNE_WEG`, `JE_EINHEIT_OHNE_WEG_WEBSITE`). `VERGLEICH_ZAEHLT_PROTOKOLL` bleibt
 *    (S7F-6, S7L-9).
 *  - **B, die Wartezeit nach der Frist** (S4-1): an der gewöhnlichen Zuständigkeit an beiden Stellen und im Rechtssatz
 *    des Auswegs der luxuriösen Massnahme.
 *  - **C, der Abbruch** an der Hilfe der Frage `f1-1` (`HILFE_F1_1`).
 *  - **Liste D:** am sicheren Weg zur Kopfstimme je Einheit «nach Ablauf dieser drei Monate» (K6VP-R4-F-1); an der
 *    Prozessführung ohne Bewirtschaftung «das Bundesgericht» (K6C-R2-F-3), «etwa eine Eigentümerin oder eine
 *    Anwältin» (K6C-R3-F-2) und «was die Vertreterin darf» (K6C-R3-L-1), Anwendung und Website.
 *
 * Die Teile im Kern (A-3 `L9_WERTQUOTEN`, A-8b, B an `FOLGE_DER_WAHL_…` und L12) gelten nach Hausregel für alle
 * Fassungen und stehen in `domain/lesarten.ts` und `domain/entscheidbaum.ts`.
 *
 * Grundlage der Sätze: Fachfragen zu Schritt 7 mit Fach- und Laienprüfung (Befunde S7F-1 bis 4, 6, 7 Teil 1, 8, 9;
 * S7L-1 bis 4, 7, 8, 12, 13).
 *
 * **Weitergereicht** werden die Bausteine, die 2026-12-18 weiterreicht; was sich hier ändert, steht neu.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import {
	REGELWERK_2026_12_18,
	JE_EINHEIT_OHNE_WEG as JE_EINHEIT_OHNE_WEG_VORHER,
	JE_EINHEIT_OHNE_WEG_WEBSITE as JE_EINHEIT_OHNE_WEG_WEBSITE_VORHER,
	MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER,
	PARTNER_VOLLMACHT as PARTNER_VOLLMACHT_VORHER,
	PARTNER_WEBSITE as PARTNER_WEBSITE_VORHER,
	VOLLMACHT_AN_IHN as VOLLMACHT_AN_IHN_VORHER,
	VOLLMACHT_AN_IHN_WEBSITE as VOLLMACHT_AN_IHN_WEBSITE_VORHER,
	VOR_K as VOR_K_VORHER,
	begruendungAufDerWebsite as begruendungAufDerWebsiteVorher,
	nachDieserFassung as nachDerVorfassung
} from './quorum-2026-12-18';

export {
	EINSTELLUNG_647D_NEU,
	MEHRERE_SAEUMIGE_VOTUM,
	PARTNER_RAT_WEBSITE,
	RAT_BEI,
	VERLAENGERN,
	eintragungAufDerWebsite
} from './quorum-2026-12-18';

const VOR = REGELWERK_2026_12_18;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-19: ${text}`);
}

/** Ersetzt `alt` genau einmal in `text`, sonst bricht das Laden ab. */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`${wo}: «${alt.slice(0, 50)}…» steht ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── A-5: Ehegatte oder Verwandter, der nicht Eigentümer ist ─────────────────

/** Der Satz in `MEHRERE_SAEUMIGE`, hinter dem der neue steht (Fassung 2026-12-07). */
const VERTRETER_ANDERER = '(BGE 134 III 481 E. 3.8; SVIT-Kommentar Rz. 150 ad Art. 712m).';
/** S7F-1, S7L-1: Art. 68 trifft den Vertreter nur, wenn er selbst betroffen ist; ob das hier so ist, ist offen. */
export const VERTRETER_NICHT_EIGENTUEMER =
	'Ob ein Ehegatte oder Verwandter, der nicht Eigentümer ist, als Vertreter anderer ausgeschlossen ist, ist nicht ' +
	'geklärt. Zählen Sie seine Stimme dafür nicht und hängt die Annahme daran, lassen Sie die Ermächtigung bestätigen.';
const A5_TEIL = [VERTRETER_ANDERER, `${VERTRETER_ANDERER} ${VERTRETER_NICHT_EIGENTUEMER}`] as const;

/** Der Satz in `VOLLMACHT_AN_IHN` (Fassung 2026-12-12), hinter dem der neue steht. */
const STIMME_UNGUELTIG = 'Die Stimme seines Vertreters ist ungültig (BGE 134 III 481 E. 3.8 und 3.9).';
/** Dasselbe an der Vollmacht an den Säumigen, kurz, weil der Satz davor die Personen nennt. */
export const VOLLMACHT_NICHT_EIGENTUEMER =
	'Ist der Ehegatte oder Verwandte selbst nicht Eigentümer, ist das nicht geklärt; hängt die Annahme daran, lassen ' +
	'Sie die Ermächtigung bestätigen.';
const A5B_TEIL = [STIMME_UNGUELTIG, `${STIMME_UNGUELTIG} ${VOLLMACHT_NICHT_EIGENTUEMER}`] as const;

// ── A-7: die eingetragene Partnerin, wenn das Reglement nur Familienmitglieder zulässt ──

const PROBEN = 'durch sie nicht ausschliesst. Rechnen Sie dann die Proben wie oben.';
/**
 * S7F-3, S7L-3. Der erste Satz ist mit Strichpunkt 187 Zeichen lang (`check:texte`, Schranke 180); deshalb geteilt,
 * mit Punkt statt Strichpunkt, sonst wörtlich.
 */
export const NUR_FAMILIE =
	'Lässt es nur Familienmitglieder zu, ist nicht sicher, ob die eingetragene Partnerin dazugehört. Bitten Sie dann, ' +
	'die Vollmacht einer Person zu geben, die das Reglement ausdrücklich nennt. Legt sie die Vollmacht trotzdem vor, ' +
	'lassen Sie sie stimmen.';
const A7_TEIL = [PROBEN, `durch sie nicht ausschliesst. ${NUR_FAMILIE} Rechnen Sie dann die Proben wie oben.`] as const;

// ── A-8a: unterschrieben und dagegen gestimmt ───────────────────────────────

/** Wörtlich aus `DRINGEND` der Fassung 2026-12-14. */
const DAGEGEN_GESTIMMT_ALT =
	'Hat jemand unterschrieben und an der Versammlung dagegen gestimmt, holen Sie Rat ein, bevor sich die ' +
	'Bewirtschaftung auf das Blatt stützt.';
/** S7F-4, S7L-4: ob die Unterschrift noch zählt, ist offen; der sichere Weg und der Rat nur bei laufender Frist. */
export const DAGEGEN_GESTIMMT =
	'Hat jemand unterschrieben und an der Versammlung dagegen gestimmt, ist nicht geklärt, ob seine Unterschrift noch ' +
	'zählt. Sicher ist dann ein neues Blatt an alle oder eine weitere Versammlung. Läuft eine Frist des Gerichts, ' +
	'holen Sie sofort Rat ein.';

/** Anwendung und Website: die mehreren Säumigen mit A-5 und A-8a. */
export const MEHRERE_SAEUMIGE = einmal(
	einmal(MEHRERE_SAEUMIGE_VORHER, A5_TEIL[0], A5_TEIL[1], '«MEHRERE_SAEUMIGE», Vertreter'),
	DAGEGEN_GESTIMMT_ALT,
	DAGEGEN_GESTIMMT,
	'«MEHRERE_SAEUMIGE», Blatt'
);

export const VOLLMACHT_AN_IHN = einmal(VOLLMACHT_AN_IHN_VORHER, A5B_TEIL[0], A5B_TEIL[1], '«VOLLMACHT_AN_IHN»');
export const VOLLMACHT_AN_IHN_WEBSITE = einmal(
	VOLLMACHT_AN_IHN_WEBSITE_VORHER,
	A5B_TEIL[0],
	A5B_TEIL[1],
	'«VOLLMACHT_AN_IHN_WEBSITE»'
);
export const PARTNER_VOLLMACHT = einmal(PARTNER_VOLLMACHT_VORHER, A7_TEIL[0], A7_TEIL[1], '«PARTNER_VOLLMACHT»');
export const PARTNER_WEBSITE = einmal(PARTNER_WEBSITE_VORHER, A7_TEIL[0], A7_TEIL[1], '«PARTNER_WEBSITE»');

// ── A-9: der sichere Weg zur Kopfstimme je Einheit ──────────────────────────

/** Wörtlich aus `JE_EINHEIT_OHNE_WEG` der Fassung 2026-12-18. */
const NUR_JE_EIGENTUEMER_ALT =
	'Reicht er nur je Eigentümer, gilt er als angenommen, aber wer nicht zugestimmt hat, kann ihn innert eines Monats ' +
	'beim Gericht anfechten.';
/** S7F-7 Teil 1, S7L-7: was Votum verkündet, nicht was gilt; ob er nach der Frist sicher ist, ist offen. */
export const NUR_JE_EIGENTUEMER =
	'Reicht er nur je Eigentümer, verkündet Votum ihn als angenommen, und wer nicht zugestimmt hat, kann ihn innert ' +
	'eines Monats beim Gericht anfechten. Ob er nach Ablauf dieser Frist sicher gilt, ist nicht geklärt. Ist er teuer ' +
	'oder schwer rückgängig zu machen, lassen Sie ihn vor dem Umsetzen mit der Mehrheit nach beiden Zählungen ' +
	'bestätigen.';

/**
 * Liste D, K6VP-R4-F-1 (Fachprüfung K6VP Runde 4, Wortlaut der Fachprüfung): «einige Wochen danach» liess sich auf das
 * Scheitern der Schlichtung beziehen statt auf das Ende der drei Monate.
 */
const GERICHT_ALT = 'Ist einige Wochen danach keine Post des Gerichts gekommen, setzen Sie ihn um.';
export const GERICHT =
	'Ist einige Wochen nach Ablauf dieser drei Monate keine Post des Gerichts gekommen, setzen Sie ihn um.';
const GERICHT_WEBSITE_ALT = 'Ist einige Wochen danach keine Post des Gerichts gekommen, setzen Sie den Beschluss um.';
export const GERICHT_WEBSITE =
	'Ist einige Wochen nach Ablauf dieser drei Monate keine Post des Gerichts gekommen, setzen Sie den Beschluss um.';

/**
 * Laien S7L-R2-3 (Codeprüfung M2): Hinter dem neuen Satz zur Bestätigung zeigte «dafür» auf das Bestätigen statt auf
 * die Anfechtung. Nur in der Anwendung; auf der Website steht davor die Anfechtung.
 */
const FUER_DIE_ANFECHTUNG_ALT = 'bestätigen. Wer weder da noch vertreten war, hat dafür in der Regel';
export const FUER_DIE_ANFECHTUNG = 'bestätigen. Wer weder da noch vertreten war, hat für die Anfechtung in der Regel';

export const JE_EINHEIT_OHNE_WEG = (
	[
		[NUR_JE_EIGENTUEMER_ALT, NUR_JE_EIGENTUEMER, '«JE_EINHEIT_OHNE_WEG»'],
		[FUER_DIE_ANFECHTUNG_ALT, FUER_DIE_ANFECHTUNG, '«JE_EINHEIT_OHNE_WEG», Anfechtung'],
		[GERICHT_ALT, GERICHT, '«JE_EINHEIT_OHNE_WEG», Gericht']
	] as const
).reduce((t: string, [alt, neu, wo]) => einmal(t, alt, neu, wo), JE_EINHEIT_OHNE_WEG_VORHER);

const BEIDE_RICHTUNGEN = 'je innert eines Monats beim Gericht.';
/** Auf der Website, wo niemand für die Leserin zählt: ob er nach der Frist sicher gilt, und was daraus folgt. */
export const NACH_DER_FRIST_WEBSITE =
	'Ob ein so angenommener Beschluss nach Ablauf dieser Frist sicher gilt, ist nicht geklärt. Wer ihn nicht will, ' +
	'ficht deshalb trotzdem innert eines Monats an.';
export const JE_EINHEIT_OHNE_WEG_WEBSITE = einmal(
	einmal(
		JE_EINHEIT_OHNE_WEG_WEBSITE_VORHER,
		BEIDE_RICHTUNGEN,
		`${BEIDE_RICHTUNGEN} ${NACH_DER_FRIST_WEBSITE}`,
		'«JE_EINHEIT_OHNE_WEG_WEBSITE»'
	),
	GERICHT_WEBSITE_ALT,
	GERICHT_WEBSITE,
	'«JE_EINHEIT_OHNE_WEG_WEBSITE», Gericht'
);

// ── Liste D an der Prozessführung ohne Bewirtschaftung (`WAHL_NEU` der Fassung 2026-12-17, `VERTRETERIN` 2026-12-15) ──

/** K6C-R2-F-3: belegbar ist, dass das Bundesgericht es nicht entschieden hat; kantonale Entscheide fehlen im Bestand. */
const GERICHT_WAHL_ALT =
	'Ob das auch gilt, wenn die Gewählte den Prozess gegen einen Eigentümer führen soll, hat kein Gericht entschieden.';
export const GERICHT_WAHL =
	'Ob das auch gilt, wenn die Gewählte den Prozess gegen einen Eigentümer führen soll, hat das Bundesgericht nicht ' +
	'entschieden.';
/**
 * K6C-R3-F-2 (Wortlaut der Fachprüfung): «eine andere Person» schloss Dritte ein, die vor Gericht berufsmässig nur als
 * Anwältin auftreten dürfen (ZPO Art. 68 Abs. 2).
 */
const ANDERE_PERSON_ALT = 'Vertreten kann die Gewählte oder eine andere Person, ohne Wahl etwa eine Eigentümerin.';
export const ANDERE_PERSON =
	'Vertreten kann die Gewählte oder eine andere Person, etwa eine Eigentümerin oder eine Anwältin.';
/** K6C-R3-L-1 (Wortlaut der Laienprüfung): «sie» zeigte auf die Gegenpartei im Satz davor. */
const WAS_SIE_DARF_ALT = 'Nennen Sie im Beschluss, was sie darf.';
export const WAS_SIE_DARF = 'Nennen Sie im Beschluss, was die Vertreterin darf.';
const WAHL_TEILE = [
	[GERICHT_WAHL_ALT, GERICHT_WAHL],
	[ANDERE_PERSON_ALT, ANDERE_PERSON],
	[WAS_SIE_DARF_ALT, WAS_SIE_DARF]
] as const;

/** Die Begründung der Website wie in der Fassung 2026-12-17, mit den drei Sätzen dieser Fassung. */
export function begruendungAufDerWebsite(text: string): string {
	return WAHL_TEILE.reduce(
		(t, [alt, neu]) => einmal(t, alt, neu, `Begründung der Website, «${alt.slice(0, 30)}»`),
		begruendungAufDerWebsiteVorher(text)
	);
}

// ── B: die Wartezeit nach der Frist (S4-1) ──────────────────────────────────

/** An der gewöhnlichen Zuständigkeit (`ANFECHTUNG_ZUSTAENDIGKEIT` der Fassung 2026-10-30), Hinweis und unter einer Regel. */
export const ZUSTAENDIGKEIT_WARTEN_ALT =
	'Wenden Sie den Beschluss, wo es nicht eilt, erst an, wenn diese Frist für alle abgelaufen ist.';
export const ZUSTAENDIGKEIT_WARTEN =
	'Wenden Sie den Beschluss, wo es nicht eilt, erst an, wenn diese Frist für alle abgelaufen ist und einige Wochen ' +
	'danach keine Post der Schlichtungsbehörde gekommen ist.';

/** Im Rechtssatz des Auswegs der luxuriösen Massnahme. */
export const AUSWEG_WARTEN_ALT =
	'Als Leitung vollziehen Sie einen Beschluss, der auf der Bestimmung beruht, wo es nicht eilt, erst nach Ablauf ' +
	'seiner eigenen Anfechtungsfrist.';
/**
 * In einem Satz wären es 231 Zeichen (`check:texte`, Schranke 180); geteilt wie `JE_EINHEIT_OHNE_WEG_WEBSITE` der
 * Fassung 2026-12-18 («Warten Sie danach noch einige Wochen, ob Post der Schlichtungsbehörde kommt»).
 */
export const AUSWEG_WARTEN =
	'Als Leitung vollziehen Sie einen Beschluss, der auf der Bestimmung beruht, wo es nicht eilt, erst, wenn seine ' +
	'eigene Anfechtungsfrist für alle abgelaufen ist. Warten Sie danach noch einige Wochen, ob Post der ' +
	'Schlichtungsbehörde kommt.';

// ── C: der Abbruch an der Hilfe zu f1-1 ─────────────────────────────────────

const F1_1 = 'f1-1';
/** S7F-8, S7L-12, S7L-13; S7F-9: die Grundlagen bei der Zustimmung der Betroffenen und beim Wegfall einer Nutzung. */
export const ABBRUCH =
	'Geht es um einen Abbruch: Mit Ersatz zählt er wie der Ersatz. Ohne Ersatz ist nicht geklärt, wie er eingeteilt ' +
	'wird. Ist die Anlage gefährlich oder behördlich zu entfernen, ist der Abbruch notwendig; ob man sie ersetzt, ist ' +
	'eine eigene Frage. Verzichten Sie im Zweifel nur mit dem qualifizierten Mehr darauf und antworten Sie hier mit ' +
	'Nein. Wer die Anlage nutzt und durch den Abbruch erheblich und dauernd beeinträchtigt wird, muss zustimmen, ' +
	'ausser der Abbruch ist notwendig (ZGB Art. 647d Abs. 2, 647e Abs. 2). Fällt eine Nutzung ganz weg, etwa der ' +
	'Spielplatz, braucht es nach dem SVIT-Kommentar das qualifizierte Mehr (ZGB Art. 647b Abs. 1; Rz. 112 ad ' +
	'Art. 712a). Ändert sich dadurch der Charakter der ganzen Liegenschaft, müssen alle zustimmen (ZGB Art. 648 ' +
	'Abs. 2; Rz. 150c ad Art. 712a).';
export const HILFE_F1_1_ALT = VOR.fragen.find((f) => f.id === F1_1)?.hilfe ?? fehler(`«${F1_1}» hat keine Hilfe.`);
if (HILFE_F1_1_ALT.includes('Abbruch')) fehler(`Die Hilfe zu «${F1_1}» spricht schon vom Abbruch.`);
export const HILFE_F1_1 = `${HILFE_F1_1_ALT} ${ABBRUCH}`;

// ── Das Regelwerk ───────────────────────────────────────────────────────────

/**
 * Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. Teilsätze statt ganzer Konstanten, weil
 * dieselben Sätze in mehreren Konstanten der Vorfassungen stehen (wie in der Fassung 2026-12-15).
 */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[A5_TEIL[0], A5_TEIL[1], 1],
	[A5B_TEIL[0], A5B_TEIL[1], 1],
	[A7_TEIL[0], A7_TEIL[1], 1],
	[DAGEGEN_GESTIMMT_ALT, DAGEGEN_GESTIMMT, 1],
	// An Art. 647d Abs. 1, den vier Karten zu Art. 712g Abs. 3 (Hinweis und unter einer Regel) und unter L6.
	[NUR_JE_EIGENTUEMER_ALT, NUR_JE_EIGENTUEMER, 10],
	// Codeprüfung M2 (Laien S7L-R2-3): erst hinter dem Satz oben vorhanden, deshalb danach.
	[FUER_DIE_ANFECHTUNG_ALT, FUER_DIE_ANFECHTUNG, 10],
	[ZUSTAENDIGKEIT_WARTEN_ALT, ZUSTAENDIGKEIT_WARTEN, 2],
	[AUSWEG_WARTEN_ALT, AUSWEG_WARTEN, 1],
	[HILFE_F1_1_ALT, HILFE_F1_1, 1],
	// Liste D: K6VP-R4-F-1 an denselben zehn Stellen wie A-9; an der Prozessführung K6C-R2-F-3, R3-F-2, R3-L-1.
	[GERICHT_ALT, GERICHT, 10],
	[GERICHT_WAHL_ALT, GERICHT_WAHL, 1],
	[ANDERE_PERSON_ALT, ANDERE_PERSON, 1],
	[WAS_SIE_DARF_ALT, WAS_SIE_DARF, 1]
];

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-12-01). */
function ersetzeUeberall<T>(wert: T, alt: string, neu: string, zaehler: { n: number }): T {
	if (typeof wert === 'string') {
		const teile = wert.split(alt);
		zaehler.n += teile.length - 1;
		return teile.join(neu) as T;
	}
	if (Array.isArray(wert)) return wert.map((w) => ersetzeUeberall(w, alt, neu, zaehler)) as T;
	if (wert && typeof wert === 'object') {
		return Object.fromEntries(Object.entries(wert).map(([k, w]) => [k, ersetzeUeberall(w, alt, neu, zaehler)])) as T;
	}
	return wert;
}

let ersetzt: Regelwerk = VOR;
for (const [alt, neu, erwartet] of ERSETZUNGEN) {
	const z = { n: 0 };
	ersetzt = ersetzeUeberall(ersetzt, alt, neu, z);
	if (z.n !== erwartet) fehler(`«${alt.slice(0, 50)}…» steht ${z.n}-mal statt ${erwartet}-mal.`);
}

/**
 * Ein Wortlaut der Fassungen bis 2026-12-18, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen. Weil hier Teilsätze
 * ersetzt werden, deren neuer Wortlaut den alten enthält, nur dort, wo der neue noch nicht steht.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) if (!t.includes(neu)) t = t.split(alt).join(neu);
	return t;
}

// ── Website ─────────────────────────────────────────────────────────────────

const ABSATZ = 'Bei ausstehenden Beiträgen';
const PROZESS_ID = 'k-prozessfuehrung';

/** Der Absatz der Website mit den mehreren Säumigen dieser Fassung; sonst wie in der Fassung 2026-12-18. */
export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) =>
		a.vorspann === ABSATZ
			? {
					...a,
					text: einmal(a.text, MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, `«${ABSATZ}»`)
				}
			: a
	)
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt die mehreren Säumigen nicht.');

export const REGELWERK_2026_12_19 = {
	...ersetzt,
	fassung: '2026-12-19',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-19 sagt die Prozessführung, dass offen ist, ob ein Ehegatte oder Verwandter, der nicht ' +
		'Eigentümer ist, als Vertreter ausgeschlossen ist, und ob die Unterschrift zählt, wenn jemand an der Versammlung ' +
		'dagegen gestimmt hat; die eingetragene Partnerin, wenn das Reglement nur Familienmitglieder zulässt. Der sichere ' +
		'Weg zur Kopfstimme je Einheit sagt, dass Votum den Beschluss verkündet und offen ist, ob er nach der Frist ' +
		'sicher gilt. Die gewöhnliche Zuständigkeit und der Ausweg der luxuriösen Massnahme nennen die Wochen nach der ' +
		'Frist, die Frage nach der Erhaltung den Abbruch. Nach gescheiterter Schlichtung wird bis einige Wochen nach Ablauf ' +
		'der drei Monate gewartet; an der Prozessführung ohne Bewirtschaftung vertritt etwa eine Eigentümerin oder eine ' +
		'Anwältin.'
} satisfies Regelwerk;
