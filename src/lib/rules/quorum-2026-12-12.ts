/**
 * Fassung 2026-12-12: Säumige, Unsicherheit, L13, Stichentscheid (Block c3b4 der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c3b3)», Stand `619f9429`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-11 abgeleitet. Die Fassungen bis 2026-12-11 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Mehrere Säumige** an `k-prozessfuehrung` (`MEHRERE_SAEUMIGE`, Anwendung und Website): was «wie ein Abwesender»
 *    bewirkt und was in die Einladung gehört (Laien C3B-L-4; Fachfrage C3B4-F-1); wann die Bewirtschaftung eine neu
 *    angekündigte Klage einreicht, mit dem dringenden Fall (Laien C3B2-R3-L-2; C3B4-F-2).
 *  - **Was Votum mit der ruhenden Vollmacht bei den Köpfen tut** (`MEHRERE_SAEUMIGE_VOTUM`, nur Anwendung; C3B4-F-1-1).
 *  - **Die Vollmacht an den Säumigen** (`VOLLMACHT_AN_IHN`, Anwendung und Website): Ehegatte und Verwandte in gerader
 *    Linie statt «Angehörige», und der Hinweis für die Einladung (Laien C3B-L-4; C3B4-F-1-3, F-1-4).
 *  - **Das Blatt an den sechs Karten mit Frist** (`BLATT`): Ort und Datum bei jeder Unterschrift, wer einen neuen
 *    Versuch schickt und mit welcher Frist (Laien C3B3-L-8, L-9; C3B4-F-5, F-6-1).
 *  - Was sonst ab dieser Fassung gilt, ist Code und liest `RESTE_C3B4_AB` in `domain/entscheidbaum.ts`.
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-26-votum-c3b4-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b4-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_11, BLATT as BLATT_VORHER, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-11';
import { MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER, VOR_K as VOR_K_VORHER } from './quorum-2026-12-10';
import {
	MEHRERE_SAEUMIGE_VOTUM as MEHRERE_SAEUMIGE_VOTUM_VORHER,
	VOLLMACHT_AN_IHN as VOLLMACHT_AN_IHN_VORHER
} from './quorum-2026-12-09';

const VOR = REGELWERK_2026_12_11;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-12: ${text}`);
}

/** Ersetzt `alt` genau einmal in `text`, sonst bricht das Laden ab. */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`${wo}: «${alt.slice(0, 50)}…» steht ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Mehrere säumige Eigentümer ──────────────────────────────────────────────

/** Die Stellen in `MEHRERE_SAEUMIGE` der Fassung 2026-12-10, die sich ändern. */
const ABWESENDER =
	'Wer einem von ihnen eine Vollmacht gegeben hat, zählt dafür wie ein Abwesender (BGE 134 III 481 E. 3.9). Wer das vermeiden will, gibt die Vollmacht für diese ' +
	'Abstimmung einer anderen Person, die darüber mitstimmen darf. ';
const EINREICHEN =
	'Die Bewirtschaftung reicht sie, wenn es nicht eilt, erst nach der Versammlung ein, an der darüber abgestimmt wird. ';

/**
 * Anwendung und Website. Fachfrage C3B4-F-1-1 (mittel): Die Ermächtigung braucht nach dem Kommentar in der Regel das
 * qualifizierte Mehr nach Köpfen und Wertquoten (Rz. 74, 89a ad Art. 712t; vom Bundesgericht offengelassen); die
 * Wertquoten zählen am ganzen Stockwerkeigentum (Rz. 191 ad Art. 712m), bei den Köpfen ist es offen (Rz. 181 ad
 * Art. 712m; Hauslinie Frage 83). F-1-2: ohne «nur, wenn es knapp ist». F-1-3: der Hinweis in der Einladung ist
 * zulässig (Rz. 26 bis 31 ad Art. 712m), ohne Namen, und taugt nur beim Traktandum, das den Säumigen nennt.
 * C3B4-F-2-1 (mittel): Die Frist des Pfandrechts wahrt die vorläufige Eintragung, ein summarisches Verfahren ohne
 * Ermächtigung (Rz. 51, 67 ad Art. 712i; ZPO Art. 249 Bst. d Ziff. 5); dringend ist es erst, wenn auch die Erstreckung
 * nicht reicht (Rz. 77, 78 ad Art. 712t); der schriftliche Beschluss aller, die mitstimmen dürfen (Rz. 125 ad
 * Art. 712m).
 */
export const MEHRERE_SAEUMIGE = einmal(
	einmal(
		MEHRERE_SAEUMIGE_VORHER,
		ABWESENDER,
		// Runde 1 (Fach C3B4-R1-F-2): E. 3.9 sagt nur, die Stimme sei ungültig, nicht «wie ein Abwesender».
		'Wer einem von ihnen eine Vollmacht gegeben hat, für den stimmt dabei niemand; die Stimme seines Vertreters ist ' +
			'ungültig (BGE 134 III 481 E. 3.8, 3.9). Das kann das Ergebnis ändern. Zählen auch die Wertquoten, wie nach ' +
			'dem SVIT-Kommentar in der Regel bei der Ermächtigung zur Klage (Rz. 74 ad Art. 712t), zählt seine Wertquote ' +
			'wie ein Nein. Ob er bei den Köpfen wie ein Nein zählt, ist nicht geklärt. ' +
			// Runde 1 (Fach C3B4-R1-F-1, Laien C3B4-L-4): wem man die Vollmacht nicht gibt, sonst läuft der Rat leer.
			'Raten Sie deshalb in der Einladung beim Traktandum, das den Säumigen nennt, die Vollmacht dafür nicht ihm, ' +
			'seinem Ehegatten oder einem Verwandten in gerader Linie zu geben. ',
		'«MEHRERE_SAEUMIGE», Abwesender'
	),
	EINREICHEN,
	'Die Bewirtschaftung reicht sie erst ein, wenn eine weitere Versammlung sie dazu ermächtigt hat. Es genügt auch, ' +
		// Runde 1 (Fach C3B4-R1-F-3, Laien C3B4-L-1): wie das Blatt aussieht (Rz. 127, 128 ad Art. 712m).
		'wenn alle, die darüber mitstimmen dürfen, zugestimmt haben, je Klage auf einem eigenen Blatt mit dem Wortlaut ' +
		// Runde 2 (Laien C3B4-R2-L-1): auch der Scan; Runde 3 (Fach C3B4-R3-F-2): zu ihm sagt Rz. 128 nichts, wie C.
		'(Rz. 125 ad Art. 712m). Es zählt das unterschriebene Original oder eine qualifiziert signierte Datei. Eine ' +
		'E-Mail genügt nicht (Rz. 128 ad Art. 712m); ob ein Scan genügt, ist nicht geklärt. Schliesst Ihr Reglement schriftliche Beschlüsse aus, geht dieser Weg nicht ' +
		'(Rz. 127 ad Art. 712m). ' +
		// Runde 1 (Laien C3B4-L-2): welche Frist; Fach C3B4-R1-F-6: ohne Bewirtschaftung (Art. 712i Abs. 2).
		'Das Pfandrecht der Gemeinschaft sichert nur die Beiträge der letzten drei Jahre (ZGB Art. 712i Abs. 1). Droht ' +
		'ein Beitrag aus dieser Zeit zu fallen, sichert die Bewirtschaftung ihn mit der vorläufigen Eintragung, ohne ' +
		'Ermächtigung (ZPO Art. 249 Bst. d Ziff. 5). Ohne Bewirtschaftung verlangt sie ein Eigentümer, den ein ' +
		'Mehrheitsbeschluss oder das Gericht dazu ermächtigt hat (ZGB Art. 712i Abs. 2). ' +
		// Codeprüfung c3b4, D-1: ein Massstab für «dringend» je Karte. Was bei einer Frist des Gerichts gilt und wann
		// es dringlich ist, sagt der Bestand derselben Karte (`EILWEG`, Fassung 2026-11-22; `ERSTRECKUNG`, 2026-11-26);
		// hier nur, was dort fehlt: das Blatt aller (Rz. 78 ad Art. 712t, Fach C3B4-R1-F-4). D-5: ohne «sie» am Satzanfang.
		// Runde 4 (Fach C3B4-R4-F-2, Laien R4-L-2): der Rat am Satz, der das Klagen erlaubt.
		'Vorher klagen darf die Bewirtschaftung nur in einem dringenden Fall, am besten auf anwaltlichen Rat, und lässt ' +
		// Runde 4 (Laien C3B4-R4-L-3): den Satz nennen, eine Stelle «dringende Fälle» gibt es nicht.
		'die Ermächtigung dann nachholen (ZGB Art. 712t Abs. 2). Wann es dringend ist und was bei einer Frist des ' +
		'Gerichts gilt, steht in dieser Karte beim Satz «In dringenden Fällen darf die Verwaltung handeln». ' +
		// Runde 4 (Fach C3B4-R4-F-1, Laien R4-L-1, Wortlaut der Fachprüfung): welche Versammlung, wie in Runde 2 und 3.
		'Dringend ist es nicht, solange eine sofort einberufene ausserordentliche Versammlung oder ein Blatt aller, die ' +
		'mitstimmen dürfen, noch rechtzeitig käme (Rz. 78 ad Art. 712t). ' +
		// Runde 1 (Fach C3B4-R1-F-5, Laien C3B4-L-3), Runde 2 (Fach R2-F-1), Runde 3 (Fach R3-F-1, Laien R3-L-3).
		'Verneint das Gericht die Dringlichkeit, tritt es ' +
		'womöglich auf die Klage nicht ein (Rz. 109, 110 ad Art. 712t). Kommt die Ermächtigung nicht innert der Frist, ' +
		'die es dafür setzt, können die Kosten an der Bewirtschaftung hängen bleiben (Rz. 79 ad Art. 712t). ',
	'«MEHRERE_SAEUMIGE», Einreichen'
);

const RUHT = 'zählt den Vertretenen dort wie einen Abwesenden; bei den übrigen gilt sie. ';
/** Runde 2 (Laien C3B4-R2-L-5): wie in `MEHRERE_SAEUMIGE` dieser Fassung, nicht «wie einen Abwesenden». */
const RUHT_NEU = 'für den Vertretenen stimmt dort niemand; bei den übrigen gilt sie. ';

/** Nur in der Anwendung. C3B4-F-1-1: Votum zählt ihn bei den Köpfen nicht mit und nennt das Ergebnis nach Rz. 181 als zweites (B3). */
export const MEHRERE_SAEUMIGE_VOTUM = einmal(
	MEHRERE_SAEUMIGE_VOTUM_VORHER,
	RUHT,
	`${RUHT_NEU}Bei den Köpfen zählt Votum ihn nicht mit; ändert sich das Ergebnis, wenn er wie ein Nein zählte, nennt ` +
		// Runde 1 (Laien C3B4-L-5): was verkündet wird und was ins Protokoll kommt (`vertretungImAusstandInWorten`).
		// Runde 2 (Fach C3B4-R2-F-5): die Ermächtigung prüft das Gericht von Amtes wegen (BGer 5A_721/2021 E. 3.2.1).
		'Votum das nach der Auszählung. Verkündet wird das Ergebnis, wie Votum es zählt; das Protokoll nennt dann beide. ' +
		// Runde 3 (Laien C3B4-R3-L-2): wer Nein stimmte, unterschreibt kaum; auch der Weg über eine weitere Versammlung.
		'Hängt die Annahme daran, lassen Sie die Ermächtigung bestätigen, bevor die Bewirtschaftung klagt: an einer ' +
		'weiteren Versammlung oder mit einem Blatt aller, die mitstimmen dürfen. ',
	'«MEHRERE_SAEUMIGE_VOTUM»'
);

/**
 * Anwendung und Website. C3B4-F-1-4: die engere Fassung trägt (Art. 68 ZGB nennt Ehegatten und Verwandte in gerader
 * Linie; für die eingetragene Partnerin gilt an derselben Karte eigener Rat). C3B4-F-1-3: der Hinweis in der Einladung.
 */
export const VOLLMACHT_AN_IHN =
	// Runde 1 (Fach C3B4-R1-F-1, F-2): wem man die Vollmacht nicht gibt, und was E. 3.8 und 3.9 tragen.
	'Wer ihm, seinem Ehegatten oder einem Verwandten in gerader Linie eine Vollmacht gegeben hat, für den stimmt bei ' +
	'dieser Abstimmung niemand. Die Stimme seines Vertreters ist ungültig (BGE 134 III 481 E. 3.8 und 3.9). Raten Sie ' +
	'deshalb in der Einladung beim Traktandum zur Klage, die Vollmacht dafür nicht diesen Personen zu geben.';
if (!VOLLMACHT_AN_IHN_VORHER.startsWith('Wer ihm oder einem seiner Angehörigen eine Vollmacht gegeben hat'))
	fehler('«VOLLMACHT_AN_IHN» der Fassung 2026-12-09 ist anders gebaut.');

const ABSATZ = 'Bei ausstehenden Beiträgen';
const PROZESS_ID = 'k-prozessfuehrung';

/** Der Absatz der Website mit den mehreren Säumigen dieser Fassung; sonst wie in der Fassung 2026-12-10. */
export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) =>
		a.vorspann === ABSATZ ? { ...a, text: einmal(a.text, MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, `«${ABSATZ}»`) } : a
	)
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt die mehreren Säumigen nicht.');

// ── Das Blatt ───────────────────────────────────────────────────────────────

const VERSUCH = 'Für einen neuen Versuch braucht es ein neues Blatt für alle, auch für die, die schon unterschrieben haben.';

/**
 * C3B4-F-6-1: Ort und Datum bei der Unterschrift, sonst ist der Eingang die einzige sichere Angabe. C3B4-F-5-1: jeder
 * Eigentümer kann einen neuen Versuch anstossen (Art. 66 Abs. 2 schränkt es nicht ein; Rz. 22, 45b ad Art. 712q);
 * F-5-2: für dessen Frist gibt es keine Vorgabe.
 */
export const BLATT = einmal(
	einmal(
		BLATT_VORHER,
		'auf einem Blatt zum Unterschreiben vor.',
		'auf einem Blatt zum Unterschreiben vor, mit einer Zeile für Ort und Datum bei jeder Unterschrift.',
		'«BLATT», Ort und Datum'
	),
	VERSUCH,
	// Codeprüfung c3b4, D-5: geschickt wird das Blatt, nicht der Versuch.
	'Einen neuen Versuch kann jeder Eigentümer anstossen. Am einfachsten schickt die Bewirtschaftung oder, ohne sie, ' +
		'die Person, die auf dem Blatt steht, ein neues Blatt an alle. Es geht auch an die, die schon unterschrieben ' +
		'haben, wieder mit einer Frist von etwa drei Wochen.',
	'«BLATT», neuer Versuch'
);

// ── Das Regelwerk ───────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, 1],
	[MEHRERE_SAEUMIGE_VOTUM_VORHER, MEHRERE_SAEUMIGE_VOTUM, 1],
	[VOLLMACHT_AN_IHN_VORHER, VOLLMACHT_AN_IHN, 1],
	[BLATT_VORHER, BLATT, 6]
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
 * Ein Wortlaut der Fassungen bis 2026-12-11, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

export const REGELWERK_2026_12_12 = {
	...ersetzt,
	fassung: '2026-12-12',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-12 sagt die Prozessführung bei mehreren Säumigen, was eine Vollmacht an eine ' +
		'Person im Ausstand bewirkt, was in die Einladung gehört und wann die Bewirtschaftung eine neu angekündigte Klage ' +
		'einreicht. Das Blatt nennt Ort und Datum und wer einen neuen Versuch schickt; an der notwendigen Massnahme ' +
		'sagt der Weg aus der Unsicherheit, was die Zustellung bringt.'
} satisfies Regelwerk;
