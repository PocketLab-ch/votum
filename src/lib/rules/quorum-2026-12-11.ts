/**
 * Fassung 2026-12-11: Reste aus (c3b), schriftlicher Weg und Zweckbestimmung (Block c3b3 der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c3b3)», Stand `6b150a8c`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-10 abgeleitet. Die Fassungen bis 2026-12-10 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich; der Rat
 * von L13 nach einer Ablehnung notwendiger Arbeiten ist Kerntext (`domain/lesarten.ts`) und ändert sich für alle.
 *
 * **Was sich ändert:**
 *
 *  - **Das Blatt an den sechs Karten mit Frist** (`BLATT`, Fassung 2026-12-09): was nach der Frist gilt, auch auf dem
 *    Blatt, und dass die Frist nicht verlängert wird (Laien C2-R2-L-9; Fachfrage C3B3-F-1-1, F-1-2).
 *  - **Angenommen am Eingang, gefasst mit der letzten Unterschrift** im Weg derselben sechs Karten (Laien C2-R3-L-10;
 *    Fachfrage C3B3-F-2-1). Nur dort: Die übrigen Wege nennen keine Frist, ihr Satz «Gefasst ist der Beschluss erst
 *    mit der letzten Unterschrift.» bleibt.
 *  - **Das Notariat schon in der Vorbereitung** im Weg an `k-zweckbestimmung` (Laien C3B-R2-L-6; Fachfrage C3B3-F-N-1),
 *    zusätzlich zum Satz im Abschnitt für den Saal.
 *  - Was sonst ab dieser Fassung gilt, ist Code und liest `RESTE_C3B_AB` in `domain/entscheidbaum.ts`.
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-26-votum-c3b3-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b3-fachfrage-fach.md`.
 */
import type { Ergebnisknoten, Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_10, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-10';
import { BLATT as BLATT_VORHER } from './quorum-2026-12-09';

const VOR = REGELWERK_2026_12_10;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-11: ${text}`);
}

// ── Das Blatt ───────────────────────────────────────────────────────────────

/** Fachfrage C3B3-F-1-1: Die Folge gehört auf das Blatt, sonst trägt sie Rz. 128 ad Art. 712m nicht. */
export const BLATT =
	`${BLATT_VORHER} Schreiben Sie dazu, dass der Antrag nicht angenommen ist, wenn bis dahin nicht jedes Blatt ` +
	// C3B3-F-1-2: «nicht», nicht «nicht selbst»; C3B3-F-1-1: die Unterschriften zählen für einen neuen Versuch nicht.
	// Runde 1 (Laien C3B3-L-7): ohne Verlängerung kostet eine zu knappe Frist eine Runde; die Länge wie an der
	// Zweckbestimmung, kürzer als die Anfechtungsfrist der Ablehnung.
	// Runde 2 (Fach C3B3-R2-F-5): «kürzer als einen Monat» trägt nur an der Zweckbestimmung, dort steht es im Saal.
	'eingegangen ist. Verlängern lässt sich die Frist nicht; wählen Sie sie deshalb nicht zu knapp, etwa drei Wochen. ' +
	'Für einen neuen Versuch braucht es ein neues Blatt für alle, auch für die, die schon unterschrieben haben. ' +
	// Runde 2 (Laien C3B3-R2-L-2): der Hinweis zur Signatur schon bei der Vorbereitung.
	// Runde 3 (Fach C3B3-R3-F-5): mit dem Zeitstempel (OR Art. 14 Abs. 2bis); Laien R3-L-4: nicht «besser», mit Grund.
	'Eine signierte Datei genügt nur, wenn der Validator des Bundes, validator.admin.ch, Signatur und Zeitstempel als ' +
	'qualifiziert bestätigt. Wer bei einem ausländischen Anbieter signiert, schickt das Original; der Validator ' +
	'bestätigt nur Anbieter, die in der Schweiz anerkannt sind.';

// ── Der Weg an den sechs Karten mit Frist ───────────────────────────────────

/** Der Satz in `schriftlich` der Fassung 2026-10-29, an jedem Weg zur Zustimmung aller. */
export const GEFASST_VORHER = 'Gefasst ist der Beschluss erst mit der letzten Unterschrift.';
/** Fachfrage C3B3-F-2-1: Rz. 128 trägt den Zeitpunkt, die Bedingung steht auf dem Blatt. */
export const GEFASST =
	'Angenommen ist der Antrag nur, wenn alle Blätter bis zur Frist eingegangen sind; gefasst ist er dann mit der ' +
	'letzten Unterschrift.';

const ZWECK_ID = 'k-zweckbestimmung';
/** Wie der Satz im Abschnitt für den Saal (`EINWAND_IM_SAAL_NUR_MILDER`), hier für die Vorbereitung. */
export const NOTARIAT =
	// Runde 1 (Laien C3B3-L-10): was man mitbringt; Fach C3B3-R1-F-3: was gilt, wenn es sie braucht.
	'Fragen Sie das Notariat schon vor der Versammlung, mit Begründungsakt und Antrag, ob die Änderung eine ' +
	'öffentliche Beurkundung braucht (SVIT-Kommentar Rz. 58a ad Art. 712d). So kann das Blatt gleich danach ' +
	// Runde 2 (Laien C3B3-R2-L-3): was dann geschieht, wie im Saal.
	// Runde 3 (Fach C3B3-R3-F-4): beide Wege nach Rz. 58a; Laien R3-L-3: was die Abwesenden tun.
	'hinausgehen. Braucht es eine Beurkundung, ersetzen die Unterschriften sie nicht. Dann unterzeichnen alle die ' +
	'Urkunde, oder die Urkundsperson hält die Zustimmung an der Versammlung fest. Fragen Sie das Notariat auch, wie ' +
	'die Abwesenden zustimmen.';

/** Runde 3 (Fach C3B3-R3-F-6): an der Zweckbestimmung entsteht das Blatt vor der Versammlung, C liest man erst im Saal. */
export const KUERZER =
	'Wählen Sie die Frist hier kürzer als einen Monat; so steht vor Ablauf der Anfechtungsfrist fest, ob der Antrag ' +
	'angenommen ist.';

/** Ersetzt `alt` genau einmal in `text`, sonst bricht das Laden ab. */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`${wo}: «${alt.slice(0, 50)}…» steht ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Das Regelwerk ───────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [[BLATT_VORHER, BLATT, 6]];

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

/** Der Weg eines Knotens mit Frist auf dem Blatt; die übrigen bleiben, wie sie sind. */
function mitFrist(k: Ergebnisknoten): Ergebnisknoten {
	const weg = k.einstimmigkeitsweg;
	if (!weg || !weg.includes(BLATT)) return k;
	let neu = einmal(weg, GEFASST_VORHER, GEFASST, `«${k.id}», Weg`);
	if (k.id === ZWECK_ID) neu = einmal(neu, BLATT, `${BLATT} ${KUERZER} ${NOTARIAT}`, `«${k.id}», Blatt`);
	return { ...k, einstimmigkeitsweg: neu };
}

const knoten = ersetzt.knoten.map(mitFrist);
const mitNeuemWeg = knoten.filter((k, i) => k !== ersetzt.knoten[i]).map((k) => k.id);
if (mitNeuemWeg.length !== 6 || !mitNeuemWeg.includes(ZWECK_ID)) {
	fehler(`Der Weg mit Frist auf dem Blatt steht an ${mitNeuemWeg.length} Karten statt an sechs (${mitNeuemWeg.join(', ')}).`);
}

/**
 * Ein Wortlaut der Fassungen bis 2026-12-10, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen. Der Weg der sechs Karten
 * geht als Ganzes auf die Website (`einstimmigkeitsweg`), nicht über diese Funktion.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

export const REGELWERK_2026_12_11 = {
	...ersetzt,
	fassung: '2026-12-11',

	knoten,

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-11 sagt das Blatt an den Karten mit Frist, was nach der Frist gilt, und dass sie nicht ' +
		// Codeprüfung c3b3, Hinweis: was der Text sagt, nicht was eine frühere Runde sagte.
		'verlängert wird. An der Zweckbestimmung steht, wer das Blatt erhält, was ins Protokoll kommt und wer das ' +
		'Ergebnis mitteilt.'
} satisfies Regelwerk;
