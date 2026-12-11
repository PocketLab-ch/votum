/**
 * Fassung 2026-12-07: Ausstand und Beschluss von Hand (Block c2 der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c)», Stand `00bf4ee6`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-06 abgeleitet. Die Fassungen bis 2026-12-06 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Mehrere säumige Eigentümer** an `k-prozessfuehrung` (Begründung in der Anwendung, Absatz «Bei ausstehenden
 *    Beiträgen» auf der Website): Der Ausschluss gilt auch für Ehegatte und Verwandte in gerader Linie des Beklagten,
 *    auch wenn sie selbst zahlen (Laien NR133-R3-L-5), und für alle von ihnen auch durch einen Vertreter und als
 *    Vertreter anderer (Fach NR133-R3-F-1; Fachfrage C2-F-1-1: BGE 134 III 481 E. 3.8, Rz. 150 ad Art. 712m); eine
 *    Vollmacht an einen von ihnen zählt dafür wie abwesend (E. 3.9, C2-F-1-2). Der Hinweis derselben Karte behält
 *    E. 3.8: Er steckt in den Ersetzungsketten der Website (Fassungen 2026-12-01, 2026-12-06; Codeprüfung c2, M1).
 *  - **Die Frist auf dem Blatt** im Weg zur Zustimmung aller an den sechs Karten mit Vereinbarung (Zweckbestimmung,
 *    Grundstück verkaufen, Sonderrecht abgrenzen, Vorkaufsrecht, Aufhebung, Reglement mit anderer Ordnung; Fach
 *    C2-F-1), dort auch das gleichlautende Blatt für die übrigen (Laien C2-R2-L-5). In der Anwendung an
 *    `k-prozessfuehrung` dazu der Weg über Folgeanträge (`MEHRERE_SAEUMIGE_VOTUM`, nicht auf der Website).
 *  - Was sonst ab dieser Fassung gilt, ist Code und liest `handUndAusstandAb` in `domain/entscheidbaum.ts` und
 *    `domain/reglement.ts`: der Protokollsatz unter einer Regel auch für die gemischte Bestimmung (NR133-R3-F-5), an
 *    der Zweckbestimmung der Prüfpunkt zum Reglement, Frist, Datum, Original und Rückzug beim schriftlichen Weg
 *    (B2B-R4-L-1, L-2, R1-F-6), an der notwendigen Massnahme das Gesuch ohne Schlichtung (B2B-R4-L-3).
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-25-votum-c2-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-25-votum-c2-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_06, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-06';
import { MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER } from './quorum-2026-12-03';
import { VOR_K as VOR_K_VORHER } from './quorum-2026-12-04';
import { PROZESS_ID } from './quorum-2026-11-26';

const VOR = REGELWERK_2026_12_06;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-07: ${text}`);
}

// ── Mehrere säumige Eigentümer: Angehörige und Vertretung ───────────────────

/**
 * Wortlaut der Fachfrage C2-F-1-1, geteilt, damit kein Satz über 180 Zeichen läuft. «auch wenn diese selbst zahlen»:
 * Art. 68 knüpft am Rechtsstreit des Angehörigen an, nicht an eigener Säumnis (C2, Frage 1 b). «einem von ihnen» lässt
 * offen, ob ein Angehöriger, der nicht Eigentümer ist, als Vertreter eines Dritten ausgeschlossen ist; der Hinweis der
 * Karte nimmt die strengere Seite (Grenze im Bestand, C2-F-1-1). «dafür»: für diese Abstimmung, nicht für die
 * Beschlussfähigkeit (L7; C2-F-1-2).
 */
export const MEHRERE_SAEUMIGE =
	'Zahlen mehrere Eigentümer nicht, kündigen Sie am sichersten für jeden ein eigenes Traktandum an, das ihn oder ' +
	// Laien C2-L-1: Ist die Einladung schon gemeinsam verschickt, gilt sie; zwei Traktanden verlangt das Gesetz nicht
	// (Antwort der Fachprüfung zu F1-L-4). Der Ausstand gilt je Beschluss.
	// Runde 2 (Fach C2-R2-F-3): «in der Regel», und nennt das Traktandum die Säumigen nicht, die Frage nach einer
	// Beanstandung (Rz. 40, 40a ad Art. 712n; BGE 114 II 193 E. 5b).
	'seine Einheit nennt. Ist die Einladung schon mit einem gemeinsamen Traktandum verschickt, genügt es in der Regel; ' +
	'stimmen Sie dann über jede Klage einzeln ab. Nennt das Traktandum die Säumigen oder ihre Einheiten nicht, fragen ' +
	'Sie vor der Abstimmung, ob jemand die Ankündigung beanstandet (Rz. 40, 40a ad ' +
	// Laien C2-R3-L-2: was dann; der sichere Weg ist die neue Ankündigung (BGE 114 II 193 E. 5b).
	// Runde 4 (Laien C2-R4-L-1): wann, und wo die Antwort hingehört.
	'Art. 712n). Beanstandet es jemand, stimmen Sie über diese Klagen nicht ab und kündigen Sie sie für eine weitere ' +
	// Runde 5 (Laien C2-R5-L-4, Fach C2-R5-F-3): das Komma, und «im Protokoll», weil der Satz auch auf der Website steht.
	'Versammlung je einzeln an, wenn es eilt, für eine ausserordentliche. Halten Sie Frage und Antwort im Protokoll ' +
	'fest. Über die Klage gegen ihn stimmen er, sein Ehegatte und seine Verwandten in gerader Linie ' +
	// Laien C2-L-11: die Beispiele wie im Hinweis der Karte, auf der Website fehlten sie.
	'nicht mit, auch wenn diese selbst zahlen (ZGB Art. 68 und 712m Abs. 2). Verwandte in gerader Linie sind etwa ' +
	'Eltern, Kinder oder Enkel. Diese Personen stimmen darüber weder selbst noch ' +
	'durch einen Vertreter noch als Vertreter anderer (BGE 134 III 481 E. 3.8; SVIT-Kommentar Rz. 150 ad Art. 712m). ' +
	'Wer einem von ihnen eine Vollmacht gegeben hat, zählt dafür wie ein Abwesender (BGE 134 III 481 E. 3.9). ' +
	// Laien C2-L-11: «er» zeigte hinter dem Satz zur Vollmacht auf den, der sie gegeben hat.
	'Über die Klage gegen einen anderen Säumigen stimmt der eine mit, ausser der andere ist sein Ehegatte oder ein ' +
	'Verwandter in gerader Linie.';

/**
 * Wie es in Votum geht, nur in der Anwendung (Fach C2-R2-F-4, Laien C2-R2-L-1): Der Ausstand gilt je Traktandum; ein
 * Folgeantrag zu einem angekündigten Gegenstand ist ein eigenes Traktandum mit Abstimmung (Handbuch, «Ein Traktandum
 * aufnehmen»). Runde 3 (Fach C2-R3-F-2, Laien C2-R3-L-1, hoch): je Klage, auch für die erste, und vor der ersten
 * Abstimmung, denn ein Folgeantrag geht nur vor dem Grundantrag (`taugtAlsGrundantrag`). Zurückziehen lässt sich der
 * Grundantrag erst ohne offene Folgeanträge (`hindernisFuerRueckzug`), aber auch nach einem angenommenen (Runde 4); ist
 * einer angenommen, nennt ihn das Protokoll gegenstandslos (`folgeantraegeAngenommenSatz`).
 */
export const MEHRERE_SAEUMIGE_VOTUM =
	'In Votum gilt der Ausstand je Traktandum. Legen Sie deshalb vor der ersten Abstimmung je Klage, auch für die erste, ' +
	'einen Folgeantrag an («Eine weitere Sache aufnehmen») und setzen Sie dort Mehr und Ausstand. Stimmen Sie nur über ' +
	// Runde 4 (Fach C2-R4-F-1, Laien C2-R4-L-3): Votum nimmt den Rückzug auch nach einem angenommenen Folgeantrag an;
	// das Protokoll nennte die Ermächtigung dann nicht gefasst.
	'diese ab, nicht über den angekündigten Antrag. Ist einer davon angenommen, ziehen Sie den angekündigten nicht ' +
	'zurück; das Protokoll nennt ihn dann gegenstandslos. Ist keiner angenommen, ziehen Sie ihn zurück, mit dem Grund, ' +
	// Runde 5 (Fach C2-R5-F-2, Laien C2-R5-L-1): auch nach einer Beanstandung.
	'dass über jede Klage einzeln abgestimmt wurde oder sie neu angekündigt wird.';

/**
 * Im Weg derselben Karten: auch die übrigen mit einem gleichlautenden Blatt (Laien C2-R2-L-5). Mit dem Satz davor, den
 * nur die sechs Karten mit Vereinbarung tragen, nicht `k-reglement-sonderinhalt` (dort ohne Frist).
 */
const DAVOR = 'auch wer schon zugestimmt hat (ZGB Art. 66 Abs. 2 i.V.m. Art. 712m Abs. 2). ';
export const UEBRIGE_VORHER = `${DAVOR}Die Anwesenden unterschreiben das vorbereitete Blatt gleich im Saal, die übrigen dasselbe Blatt danach.`;
export const UEBRIGE =
	`${DAVOR}Die Anwesenden unterschreiben das vorbereitete Blatt gleich im Saal, die übrigen danach dasselbe Blatt oder ` +
	'ein gleichlautendes mit derselben Frist.';

/**
 * Der Weg zur Zustimmung aller an den Karten mit Vereinbarung (`wegFuer`, Fassung 2026-10-29): die Frist auf dem Blatt,
 * bevor jemand unterschreibt, am Eingang gemessen (Fachprüfung C2-F-1; Hauslinie Frage 38). Sonst führen Weg und
 * Abschnitt zum Einwand an der Zweckbestimmung zu zwei verschiedenen Blättern.
 */
export const BLATT_VORHER = 'Bereiten Sie den Antrag im Wortlaut auf einem Blatt zum Unterschreiben vor.';
export const BLATT =
	'Bereiten Sie den Antrag im Wortlaut auf einem Blatt zum Unterschreiben vor. Schreiben Sie darauf eine Frist, bis ' +
	'zu der jedes Blatt unterschrieben bei der Bewirtschaftung eingegangen sein muss.';

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[MEHRERE_SAEUMIGE_VORHER, `${MEHRERE_SAEUMIGE} ${MEHRERE_SAEUMIGE_VOTUM}`, 1],
	[BLATT_VORHER, BLATT, 6],
	[UEBRIGE_VORHER, UEBRIGE, 6]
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
 * Ein Wortlaut der Fassungen bis 2026-12-06, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Website: der Absatz «Bei ausstehenden Beiträgen» ────────────────────────

const ABSATZ = 'Bei ausstehenden Beiträgen';

/** Der Absatz der Website mit den mehreren Säumigen dieser Fassung; sonst wie in der Fassung 2026-12-04. */
export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) => {
		if (a.vorspann !== ABSATZ) return a;
		const teile = a.text.split(MEHRERE_SAEUMIGE_VORHER);
		if (teile.length !== 2) fehler(`Der Absatz «${ABSATZ}» nennt die mehreren Säumigen ${teile.length - 1}-mal.`);
		return { ...a, text: teile.join(MEHRERE_SAEUMIGE) };
	})
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt die mehreren Säumigen nicht.');

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_12_07 = {
	...ersetzt,
	fassung: '2026-12-07',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-07 sagt die Karte zur Prozessführung, dass bei mehreren säumigen Eigentümern auch ' +
		'die Angehörigen und Vertreter des Beklagten nicht mitstimmen. Die Karte zur Zweckbestimmung nennt Frist, Datum ' +
		'und Rücklauf beim schriftlichen Weg, die zur notwendigen Massnahme das Gesuch ans Gericht ohne Schlichtung. An ' +
		'den Karten mit Vereinbarung steht im Weg zur Zustimmung aller die Frist auf dem Blatt.'
} satisfies Regelwerk;
