/**
 * Fassung 2026-11-29: lange Sätze an den Karten geteilt, ohne Änderung des Inhalts (Auftrag K5, Gruppe 2,
 * Teil A; Textwächter, höchstens 180 Zeichen je Satz).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-11-28 abgeleitet. Die Fassungen bis 2026-11-28
 * bleiben unverändert. Kein Mehr, keine Lesart, kein Reglementsrecht ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - An `k-bewirtschaftung-waehlen-erweitert` die Begründung (A1), der erste Hinweis (A2 bis A6), der
 *    Hinweis unter der Lesart L4 «Einfaches Mehr» (A5, A7a bis A7d) und der Absatz «zum Gesetz» unter einer
 *    Regel des Reglements (A8, dazu Laienprüfung Block C, Nachtrag Runde 3, N3-L-04, Punkt 2).
 *  - An `k-ausschlussklage` der Hinweis zu kleinen Gemeinschaften (A9), an `k-reglement-quoren` der Satz
 *    zum Zeitpunkt der Ausführung (A11), in der Erklärung zu ZGB Art. 647d Abs. 1 der Satz zur Zählung der
 *    Anwesenden (A10).
 *
 *  - Unter L4 «Einfaches Mehr» stehen im Ersatzhinweis der Wahlkarte zuerst die Sätze zur Wahl, der Absatz zur
 *    Übertragung und Rücknahme am Schluss, wie unter der Vorgabe seit 2026-11-17 (`wahlZuerst`, Laienprüfung
 *    K5G2-L-1). Nur die Reihenfolge; ausserhalb von `ERSETZUNGEN` und `nachDieserFassung`, die Website zeigt den
 *    Ersatzhinweis nicht.
 *
 * Jede Ersetzung gilt im ganzen Regelwerk (`ERSETZUNGEN`), mit der Zahl der Stellen in der Vorfassung: Ein
 * Satz steht im Hinweis, unter der Regel des Reglements und im Ersatz der Lesart, und `hinweisErsatz.alt`
 * muss danach weiter auf den Hinweis passen.
 *
 * Laien- und Fachprüfung, je als eigener Agent:
 * `quellen/pruefung/zu-pruefen-2026-11-20-votum-k5-g2*.md`, Berichte
 * `quellen/pruefung/berichte/2026-11-20-votum-k5-g2-{laien,fach}*.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_11_28, nachDieserFassung as nachDerVorfassung } from './quorum-2026-11-28';

const VOR = REGELWERK_2026_11_28;

// ── Die Sätze vorher und nachher ─────────────────────────────────────────────
// Die bisherigen Sätze sind nicht exportiert: Diese Fassung zeigt sie nicht, und der Textwächter misst nur
// exportierte Konstanten.

// A1, Begründung der Wahl mit erweiterten Kompetenzen.
const BESTELLUNG_VORHER =
	'Das Gesetz nennt die Bestellung einer Verwaltung, deren Befugnisse über die gewöhnliche Verwaltung ' +
	'hinausgehen, ausdrücklich bei den wichtigeren Verwaltungshandlungen (ZGB Art. 647b Abs. 1).';
export const BESTELLUNG =
	// Fachprüfung K5G2-F-1 (das Gesetz ordnet ein, nicht die Karte), Laienprüfung K5G2-L-4 («Wahl»).
	'Eine Verwaltung, deren Befugnisse über die gewöhnliche Verwaltung hinausgehen, nennt das Gesetz ' +
	'ausdrücklich. Es zählt ihre Wahl zu den wichtigeren Verwaltungshandlungen (ZGB Art. 647b Abs. 1).';

// A2, erster Hinweis, erster Satz. Vor A7a ersetzt, weil beide gleich beginnen.
const ERWEITERT_VORHER =
	'Darf die Bewirtschaftung nach Reglement oder Verwaltungsvertrag schon mehr als die gewöhnliche ' +
	'Verwaltung besorgen, etwa gemeinschaftliche Teile selbständig vermieten, verlangt Art. 647b Abs. 1 ZGB ' +
	'nach seinem Wortlaut auch für die Wahl das qualifizierte Mehr: Mehr als die Hälfte der Eigentümer ' +
	'stimmt zu, und sie halten zusammen mehr als die Hälfte aller Wertquoten.';
export const ERWEITERT =
	'Die Bewirtschaftung darf hier nach Reglement oder Verwaltungsvertrag schon mehr als die gewöhnliche ' +
	'Verwaltung besorgen, etwa gemeinschaftliche Teile selbständig vermieten. Für ihre Wahl verlangt ' +
	// Laienprüfung K5G2-L-3: «Das heisst» zeigt, dass der Satz das Mehr erklärt.
	'Art. 647b Abs. 1 ZGB deshalb nach seinem Wortlaut das qualifizierte Mehr. Das heisst: Mehr als die ' +
	'Hälfte der Eigentümer stimmt zu, und sie halten zusammen mehr als die Hälfte aller Wertquoten.';

// A3, erster Hinweis, Satz zum einfachen Mehr.
const NUR_EINFACH_VORHER =
	'Erreicht die Wahl nur das einfache Mehr, ist der Antrag nach dieser Karte abgelehnt; Sie können an ' +
	'einer weiteren, ordentlich einberufenen Versammlung mit mehr Vollmachten neu abstimmen.';
export const NUR_EINFACH =
	'Erreicht die Wahl nur das einfache Mehr, ist der Antrag nach dieser Karte abgelehnt. Sie können an ' +
	'einer weiteren, ordentlich einberufenen Versammlung mit mehr Vollmachten neu abstimmen.';

// A4, erster Hinweis, Anfechtung; wie schon im Hinweis unter «Einfaches Mehr».
const ANFECHTEN_VORHER =
	'Wer nicht zugestimmt hat, kann sie anfechten: beim Gericht, in der Regel zuerst mit einem Gesuch an ' +
	'die Schlichtungsbehörde, innert eines Monats, für Anwesende und Vertretene ab der Versammlung, für ' +
	'Abwesende in der Regel ab Erhalt des Protokolls.';
export const ANFECHTEN =
	'Wer nicht zugestimmt hat, kann sie anfechten: beim Gericht, in der Regel zuerst mit einem Gesuch an ' +
	'die Schlichtungsbehörde. Die Frist beträgt einen Monat, für Anwesende und Vertretene ab der ' +
	'Versammlung, für Abwesende in der Regel ab Erhalt des Protokolls.';

// A5, erster Hinweis und Hinweis unter «Einfaches Mehr», nur gesetzliche Aufgaben.
const NUR_GESETZLICH_VORHER =
	'Hat die Bewirtschaftung nur die Aufgaben, die das Gesetz jeder Bewirtschaftung gibt (namentlich ZGB ' +
	'Art. 712s und 712t), bleibt es nach dem SVIT-Kommentar beim einfachen Mehr (Rz. 44 ad Art. 712m).';
export const NUR_GESETZLICH =
	'Hat die Bewirtschaftung nur die Aufgaben, die das Gesetz jeder Bewirtschaftung gibt (namentlich ZGB ' +
	'Art. 712s und 712t), genügt das einfache Mehr. So sagt es der SVIT-Kommentar (Rz. 44 ad Art. 712m).';

// A6, erster Hinweis, Ernennung durch das Gericht.
const IM_AMT_VORHER =
	'Solange die bisherige Bewirtschaftung im Amt ist, steht dieser Weg nicht offen; läuft ihr Vertrag ' +
	'noch, setzen Sie die Wahl für eine Versammlung vor seinem Ende neu auf die Traktandenliste.';
export const IM_AMT =
	'Solange die bisherige Bewirtschaftung im Amt ist, steht dieser Weg nicht offen. Läuft ihr Vertrag ' +
	'noch, setzen Sie die Wahl für eine Versammlung vor seinem Ende neu auf die Traktandenliste.';

// A7a bis A7d, Hinweis unter der Lesart L4 «Einfaches Mehr».
const WORTLAUT_L4_VORHER =
	'Darf die Bewirtschaftung nach Reglement oder Verwaltungsvertrag schon mehr als die gewöhnliche ' +
	'Verwaltung besorgen, verlangt Art. 647b Abs. 1 ZGB nach seinem Wortlaut auch für die Wahl das ' +
	'qualifizierte Mehr.';
export const WORTLAUT_L4 =
	'Die Bewirtschaftung darf hier nach Reglement oder Verwaltungsvertrag schon mehr als die gewöhnliche ' +
	'Verwaltung besorgen. Nach dem Wortlaut von Art. 647b Abs. 1 ZGB braucht dann auch ihre Wahl das ' +
	'qualifizierte Mehr.';
const EINSTELLUNG_L4_VORHER =
	'In den Einstellungen Ihrer Gemeinschaft (Seite «Lesarten») ist gewählt, dass Votum dem SVIT-Kommentar ' +
	'(einem Fachbuch zum Stockwerkeigentum) folgt und das einfache Mehr genügen lässt (Rz. 46 ad Art. 712q).';
export const EINSTELLUNG_L4 =
	// Laienprüfung K5G2-L-2 (Votum rechnet hier das einfache Mehr), Fachprüfung K5G2-F-2 (auch bei solchen Befugnissen).
	'In den Einstellungen Ihrer Gemeinschaft (Seite «Lesarten») ist gewählt, dass Votum dem SVIT-Kommentar ' +
	'folgt, einem Fachbuch zum Stockwerkeigentum. Wie dieses lässt Votum deshalb das einfache Mehr auch bei ' +
	'solchen Befugnissen genügen (Rz. 46 ad Art. 712q).';
const SICHER_L4_VORHER =
	'Wer sicher gehen will, holt vor der Versammlung Vollmachten ein und wählt trotzdem mit qualifiziertem ' +
	'Mehr: Mehr als die Hälfte aller Eigentümer stimmt zu, auch der abwesenden, und sie halten zusammen ' +
	'mehr als die Hälfte aller Wertquoten.';
export const SICHER_L4 =
	'Wer sicher gehen will, holt vor der Versammlung Vollmachten ein und wählt trotzdem mit qualifiziertem ' +
	// Fachprüfung K5G2-F2-1: der sichere Weg, nicht die Erklärung des Begriffs.
	'Mehr. Sicher ist die Wahl, wenn mehr als die Hälfte aller Eigentümer zustimmt, die abwesenden ' +
	'mitgezählt, und sie zusammen mehr als die Hälfte aller Wertquoten halten.';
/** A7d; derselbe Satz steht in der Folge der milden Wahl zu L4 (`folgeMilderWahl` in `lesarten.ts`). */
const VERTRAG_UNTERZEICHNEN_VORHER =
	'Den Verwaltungsvertrag unterzeichnet die Gemeinschaft, wo es nicht eilt, erst, wenn die Frist für alle ' +
	'abgelaufen ist, also frühestens einen Monat, nachdem auch die Abwesenden das Protokoll erhalten haben.';
export const VERTRAG_UNTERZEICHNEN =
	'Den Verwaltungsvertrag unterzeichnet die Gemeinschaft, wo es nicht eilt, erst, wenn die Frist für alle ' +
	'abgelaufen ist. Das ist frühestens einen Monat, nachdem auch die Abwesenden das Protokoll erhalten haben.';

// A8, Absatz «zum Gesetz» unter einer Regel des Reglements (N3-L-04, Punkt 2: zweimal «auch»).
const SICHER_REGEL_VORHER =
	'Wer sicher gehen will, strebt das qualifizierte Mehr an; stimmt dabei mehr als die Hälfte aller ' +
	'Eigentümer zu, auch der abwesenden, kommt es auch auf den Streit um die Zählweise der Köpfe nicht an.';
export const SICHER_REGEL =
	'Wer sicher gehen will, strebt das qualifizierte Mehr an. Stimmt dabei mehr als die Hälfte aller ' +
	'Eigentümer zu, die abwesenden mitgezählt, kommt es auch auf den Streit um die Zählweise der Köpfe nicht an.';

// A9, Ausschlussklage, Hinweis zu kleinen Gemeinschaften.
const VERWANDTER_FALL_VORHER =
	'In einem verwandten Fall (zwei Eigentümer, Klage der Gemeinschaft gegen den einen) liess das ' +
	'Bundesgericht den verbleibenden Eigentümer allein entscheiden (BGer 5A_721/2021 E. 3.3); zur ' +
	'Ausschlussklage ist uns dazu kein Entscheid bekannt. Lassen Sie deshalb abstimmen, auch wenn nur eine ' +
	'Person stimmen darf, halten Sie im Protokoll fest, wer zugestimmt hat und wer im Ausstand war, und ' +
	'klären Sie das Vorgehen vor der Klage mit einer Anwältin oder einem Anwalt.';
export const VERWANDTER_FALL =
	'In einem verwandten Fall (zwei Eigentümer, Klage der Gemeinschaft gegen den einen) liess das ' +
	'Bundesgericht den anderen Eigentümer allein entscheiden (BGer 5A_721/2021 E. 3.3). Zur ' +
	'Ausschlussklage ist uns dazu kein Entscheid bekannt. Lassen Sie deshalb abstimmen, auch wenn nur eine ' +
	'Person stimmen darf. Halten Sie im Protokoll fest, wer zugestimmt hat und wer im Ausstand war. Klären ' +
	'Sie das Vorgehen vor der Klage mit einer Anwältin oder einem Anwalt.';

// A10, Erklärung «Wortlaut und Rechtsprechung» zu ZGB Art. 647d Abs. 1.
const ANWESENDE_647D_VORHER =
	'Gezählt werden trotzdem die Köpfe der Anwesenden und Vertretenen: So hat es das Bundesgericht für ' +
	'nützliche bauliche Massnahmen bestätigt, der herrschenden Lehre folgend (BGE 144 III 510 E. 2.2.4; ' +
	'SVIT-Kommentar Rz. 181 und 190 f. ad Art. 712m).';
export const ANWESENDE_647D =
	'Gezählt werden trotzdem die Köpfe der Anwesenden und Vertretenen. So hat es das Bundesgericht für ' +
	// Laienprüfung K5G2-L-5: wer folgt.
	'nützliche bauliche Massnahmen bestätigt (BGE 144 III 510 E. 2.2.4). Das Bundesgericht folgt damit der ' +
	'herrschenden Lehre (SVIT-Kommentar Rz. 181 und 190 f. ad Art. 712m).';

// A11, Quoren im Reglement ändern, Zeitpunkt der Ausführung.
const AUSFUEHREN_VORHER =
	'Führen Sie den Beschluss, wenn die Sache nicht dringlich ist, nicht vor Ablauf dieser Frist aus; für ' +
	'Abwesende ohne Vertretung beginnt sie in der Regel erst, wenn sie das Protokoll erhalten haben.';
export const AUSFUEHREN =
	'Führen Sie den Beschluss, wenn die Sache nicht dringlich ist, nicht vor Ablauf dieser Frist aus. Für ' +
	'Abwesende ohne Vertretung beginnt sie in der Regel erst, wenn sie das Protokoll erhalten haben.';

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. A2 vor A7a. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[BESTELLUNG_VORHER, BESTELLUNG, 1],
	[ERWEITERT_VORHER, ERWEITERT, 3],
	[NUR_EINFACH_VORHER, NUR_EINFACH, 3],
	[ANFECHTEN_VORHER, ANFECHTEN, 3],
	[NUR_GESETZLICH_VORHER, NUR_GESETZLICH, 4],
	[IM_AMT_VORHER, IM_AMT, 3],
	[WORTLAUT_L4_VORHER, WORTLAUT_L4, 1],
	[EINSTELLUNG_L4_VORHER, EINSTELLUNG_L4, 1],
	[SICHER_L4_VORHER, SICHER_L4, 1],
	[VERTRAG_UNTERZEICHNEN_VORHER, VERTRAG_UNTERZEICHNEN, 1],
	[SICHER_REGEL_VORHER, SICHER_REGEL, 1],
	[VERWANDTER_FALL_VORHER, VERWANDTER_FALL, 2],
	[ANWESENDE_647D_VORHER, ANWESENDE_647D, 1],
	[AUSFUEHREN_VORHER, AUSFUEHREN, 1]
];

function fehler(text: string): never {
	throw new Error(`Fassung 2026-11-29: ${text}`);
}

// Ein neuer Satz, der einen späteren alten enthielte, würde von der späteren Ersetzung noch einmal getroffen.
ERSETZUNGEN.forEach(([, neu], i) => {
	for (const [alt] of ERSETZUNGEN.slice(i + 1)) if (neu.includes(alt)) fehler(`«${alt.slice(0, 50)}…» steckt in einem neuen Satz.`);
});

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-11-28). */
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
const ERSETZT = ersetzt as typeof VOR;

/*
 * **Unter L4 «Einfaches Mehr» zuerst, was die Wahl betrifft** (Laienprüfung K5G2-L-1): Der Ersatzhinweis begann
 * mit dem Absatz zur Übertragung und Rücknahme von Kompetenzen; der Rat zum Vertrag stand erst danach. Wie unter
 * der Vorgabe seit 2026-11-17 steht der Absatz jetzt am Schluss. Nur die Reihenfolge ändert sich.
 */
const WAHLKARTE = 'k-bewirtschaftung-waehlen-erweitert';
function wahlZuerst(text: string): string {
	const i = text.indexOf(WORTLAUT_L4);
	if (i <= 0 || text.indexOf(WORTLAUT_L4, i + 1) !== -1) fehler('Der Hinweis unter L4 «Einfaches Mehr» lautet nicht wie erwartet.');
	return `${text.slice(i)} ${text.slice(0, i).trimEnd()}`;
}
const KNOTEN = ERSETZT.knoten.map((k) => {
	if (k.id !== WAHLKARTE) return k;
	const ersatz = k.lesart?.andere.hinweisErsatz;
	if (!k.lesart || ersatz?.length !== 1) fehler(`«${WAHLKARTE}» trägt nicht genau einen Ersatzhinweis.`);
	return {
		...k,
		lesart: {
			...k.lesart,
			andere: { ...k.lesart.andere, hinweisErsatz: [{ ...ersatz[0], neu: wahlZuerst(ersatz[0].neu) }] }
		}
	};
});

/**
 * Ein Wortlaut der Fassungen bis 2026-11-28, wie er in dieser Fassung lautet: die Ersetzungen der
 * Vorfassungen und die dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_11_29 = {
	...ERSETZT,
	fassung: '2026-11-29',
	knoten: KNOTEN,

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-11-29 sind lange Sätze an mehreren Karten in kürzere geteilt; der Inhalt bleibt ' +
		'derselbe.'
} satisfies Regelwerk;
