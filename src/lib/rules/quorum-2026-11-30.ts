/**
 * Fassung 2026-11-30: die Karten zu einer Einstimmigkeitsklausel im Reglement (Auftrag K5, Gruppe 3,
 * Teil B; Fassung aus `3aefd0bf` als Vorbild).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-11-29 abgeleitet. Die Fassungen bis 2026-11-29
 * bleiben unverändert. Kein Mehr, keine Lesart, kein Reglementsrecht ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - An `k-reglement-eigene-schranke` und `k-reglement-normal` der Hinweis zu Rz. 196 ad Art. 712m
 *    (B9 der Prüfdatei): Die Fachfrage (Nr 111) hatte den alten Satz als sachlich unzutreffend gemeldet
 *    (Rz. 196 verlangt keine Absicht und spricht von der Einführung, nicht vom Einsatz); der neue Satz
 *    nennt Rz. 40a ad Art. 712g dazu, die passgenaue Stelle für diese Karten.
 *  - An `k-reglement-eigene-schranke` im Hinweis «Zum Streit»: der Satz zur Anfechtung des als
 *    angenommen Festgehaltenen nennt den Kreis der Anfechtungsberechtigten und die Frist (B1; Befund
 *    der Laienprüfung F4c L6, Befund 5), und die Zusammenfassung der Lehre sagt «unbedeutende
 *    Änderungen» statt «beliebige Nebenpunkte» (B5; Laienprüfung F4c L6, Befund 11). Die Website trägt
 *    für den Hinweis einen eigenen, geprüften Wortlaut; der Export setzt die zwei Änderungen dort
 *    entsprechend (`SCHRANKE_ZUM_STREIT_WEBSITE` in `scripts/quorumsbaum-export.mjs`).
 *  - Am Weg zur Zustimmung aller der Karte `k-reglement-eigene-schranke` steht vorn der Rat, vor der
 *    Versammlung eine schriftliche Vollmacht einzuholen (B3; Laienprüfung F4c L6, Befund 6: der Rat
 *    kam erst im Saal). Nur an dieser Karte, deshalb eine gezielte Änderung am Knoten, keine
 *    Ersetzung (wie `wahlZuerst` in der Fassung 2026-11-29).
 *
 * Jede Ersetzung gilt im ganzen Regelwerk (`ERSETZUNGEN`), mit der Zahl der Stellen in der Vorfassung.
 *
 * Laien- und Fachprüfung, je als eigener Agent:
 * `quellen/pruefung/zu-pruefen-2026-11-21-votum-k5-g3*.md`, Berichte
 * `quellen/pruefung/berichte/2026-11-21-votum-k5-g3-{laien,fach}*.md` und
 * `…-votum-k5-g3-fachfrage-fach.md` (Vorfrage zu Rz. 196).
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_11_29, nachDieserFassung as nachDerVorfassung } from './quorum-2026-11-29';
import { EIGENE_SCHRANKE_ID } from './quorum-2026-11-05';

const VOR = REGELWERK_2026_11_29;

// ── Die Sätze vorher und nachher ─────────────────────────────────────────────
// Die bisherigen Sätze sind nicht exportiert: Diese Fassung zeigt sie nicht, und der Textwächter misst nur
// exportierte Konstanten.

// B1, Hinweis «Zum Streit», Anfechtung des als angenommen Festgehaltenen.
const ANFECHTBAR_VORHER = 'Wird er als angenommen festgehalten, ist er anfechtbar, falls die Klausel gilt.';
export const ANFECHTBAR =
	// Laienprüfung K5 G3, L-1: den Kreis aussprechen, sonst liest sich die Nein-Stimmende hinaus
	// (die Begriffsbestimmung im selben Hinweis gehört zur Ablehnung); Fachprüfung: Rz. 223, 230 ad Art. 712m.
	'Wird er als angenommen festgehalten, kann ihn anfechten, wer Nein gestimmt, sich enthalten hat oder ' +
	'weder da noch vertreten war. Die Frist beträgt einen Monat, seit er davon weiss (ZGB Art. 712m Abs. 2 ' +
	'i.V.m. Art. 75). Gilt die Klausel, hebt das Gericht ihn auf.';

// B5, dieselbe Karte, Hinweis «Zum Streit», die Zusammenfassung der Lehre.
const NEBENPUNKTE_VORHER =
	'Einstimmigkeit für die Änderung beliebiger Nebenpunkte vertrage sich dagegen nicht mit dem Gesetz. ' +
	'Ob Ihre Klausel deshalb bei einem Nebenpunkt nicht gilt, hat kein Gericht entschieden.';
export const NEBENPUNKTE =
	// Laienprüfung F4c L6, Befund 11 («Nebenpunkte» unerklärt); Fachprüfung K5 G3, Runde 1: «unbedeutende
	// Änderungen» gibt die Zusammenfassung der Lehre in BGer 5C.50/2004 E. 4.2 richtig wieder.
	'Einstimmigkeit auch für unbedeutende Änderungen vertrage sich dagegen nicht mit dem Gesetz. ' +
	'Ob Ihre Klausel deshalb bei einer unbedeutenden Änderung nicht gilt, hat kein Gericht entschieden.';

// B9, beide Reglementskarten, der Hinweis zu Rz. 196.
const RZ196_VORHER =
	'Wird eine Einstimmigkeitsklausel systematisch eingesetzt, um jede Änderung zu verhindern, kann das ' +
	'rechtsmissbräuchlich sein (Art. 712m Rz. 196).';
export const RZ196 =
	// Fachfrage Nr 111: Rz. 196 verlangt keine Absicht und spricht von der Einführung; Rz. 40a ad Art. 712g
	// ist die passgenaue Stelle für die Reglementsänderung. Fachprüfung K5 G3, F-6: «in der Regel» aus
	// Rz. 196; Laienprüfung L2-6: ohne das Beispiel, damit der Hinweis nicht die Klausel der Karte meint.
	'Verlangt das Reglement die Zustimmung aller nicht nur ausnahmsweise, sondern als Regel, kann schon ' +
	'diese Bestimmung rechtsmissbräuchlich sein. Eine solche Bestimmung lähmt in der Regel die Gemeinschaft ' +
	'(SVIT-Kommentar Art. 712m Rz. 196 und Art. 712g Rz. 40a). Ob sie gilt, entscheidet im Streitfall das ' +
	'Gericht.';

// B3, am Weg zur Zustimmung aller der eigenen Schranke, vorn.
export const VOLLMACHT_VOR_DER_VERSAMMLUNG =
	// Laienprüfung F4c L6, Befund 6; Laien K5 G3 L2-3, Fach F2-2: eine schriftliche Vollmacht, die Antrag,
	// geänderte Fassung und das Unterschreiben des Blatts deckt, wie der bestehende Satz im Weg verlangt.
	'Ist absehbar, dass jemand fehlt, bitten Sie ihn vor der Versammlung um eine schriftliche Vollmacht. ' +
	'Am sichersten nennt sie diesen Antrag, auch in geänderter Fassung, und das Unterschreiben des Blatts ' +
	'für den schriftlichen Beschluss (dazu unten). ';

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[ANFECHTBAR_VORHER, ANFECHTBAR, 1],
	[NEBENPUNKTE_VORHER, NEBENPUNKTE, 1],
	[RZ196_VORHER, RZ196, 2]
];

function fehler(text: string): never {
	throw new Error(`Fassung 2026-11-30: ${text}`);
}

// Ein neuer Satz, der einen späteren alten enthielte, würde von der späteren Ersetzung noch einmal getroffen.
ERSETZUNGEN.forEach(([, neu], i) => {
	for (const [alt] of ERSETZUNGEN.slice(i + 1)) if (neu.includes(alt)) fehler(`«${alt.slice(0, 50)}…» steckt in einem neuen Satz.`);
});

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-11-29). */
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
 * **B3: der Rat zur Vollmacht vorn am Weg der eigenen Schranke** (Laienprüfung F4c L6, Befund 6). Nur an
 * dieser Karte: Der Befund wurde an der Karte der eigenen Schranke gelesen (L6), und die Prüfungen nahmen den
 * Satz an dieser Stelle ab. An den übrigen Karten mit Zustimmung aller steht der Rat zur Vollmacht vor der
 * Versammlung weiterhin nicht; das bleibt Pendenz (`docs/pendenzen.md`, «Aus F4c, Block 1, Lesart L6»). Der
 * Rest des Wegs bleibt.
 */
const KNOTEN = ERSETZT.knoten.map((k) => {
	if (k.id !== EIGENE_SCHRANKE_ID) return k;
	if (!k.einstimmigkeitsweg?.startsWith('Das qualifizierte Mehr heisst:')) {
		fehler(`Der Weg von «${EIGENE_SCHRANKE_ID}» beginnt nicht wie erwartet.`);
	}
	return { ...k, einstimmigkeitsweg: `${VOLLMACHT_VOR_DER_VERSAMMLUNG}${k.einstimmigkeitsweg}` };
});

/**
 * Ein Wortlaut der Fassungen bis 2026-11-29, wie er in dieser Fassung lautet: die Ersetzungen der
 * Vorfassungen und die dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

/** Der neue Hinweis «Zum Streit» der eigenen Schranke, wie er in dieser Fassung steht, für den
 * Website-Abzug (`scripts/quorumsbaum-export.mjs`), der daraus den geprüften Wortlaut der Website ableitet. */
export const ZUM_STREIT =
	KNOTEN.find((k) => k.id === EIGENE_SCHRANKE_ID)?.hinweise?.find((h) => h.startsWith('Zum Streit:')) ??
	fehler(`«${EIGENE_SCHRANKE_ID}» trägt den Hinweis «Zum Streit» nicht mehr.`);

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_11_30 = {
	...ERSETZT,
	fassung: '2026-11-30',
	knoten: KNOTEN,

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-11-30 nennen die Karten zu einer Einstimmigkeitsklausel im Reglement die ' +
		'Anfechtung und ihre Frist, den Rat zur schriftlichen Vollmacht vor der Versammlung, die ' +
		'Zusammenfassung der Lehre durch das Bundesgericht zu unbedeutenden Änderungen und die Grenze des ' +
		'Rechtsmissbrauchs nach dem SVIT-Kommentar (Rz. 196 ad Art. 712m, Rz. 40a ad Art. 712g).'
} satisfies Regelwerk;
