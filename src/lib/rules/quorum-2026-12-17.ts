/**
 * Fassung 2026-12-17: Der Satz zur Wahl an der Prozessführung ohne Bewirtschaftung wird vorsichtiger (Block C des
 * Auftrags `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`; Entscheid 0085; `quellen` Frage 103).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-16 abgeleitet. Die Fassungen bis 2026-12-16 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich; alles
 * steht an `k-prozessfuehrung`, im Absatz ohne Bewirtschaftung (`VERTRETERIN` der Fassung 2026-12-15).
 *
 * **Was sich ändert:** «Über die Wahl stimmt auch der Säumige mit (BGE 134 III 481 E. 3.5)» sagte ohne Vorbehalt, was
 * für die gewöhnliche Wahl belegt ist: BGE 134 III 481 E. 3.5 und Rz. 144 ad Art. 712m lassen bei der Wahl eines Organs
 * alle mitstimmen; ob das auch für den gilt, gegen den die Gewählte den Prozess führen soll, sagt keine Stelle, und
 * Handschin/Wyttenbach S. 63 f. wollen Art. 68 auch bei Wahlen anwenden. Der Satz sagt nun, dass es offen ist, und rät,
 * die Wahl so zu planen, dass sie auch ohne seine Stimme reicht, und die Vertreterin in jedem Fall in der Ermächtigung
 * zu bestimmen, mit wer vertreten kann und der Grenze für beide Fälle (Laien- und Fachprüfung, Runden 1 bis 3).
 * Anwendung, Website und Handbuch tragen denselben Wortlaut.
 *
 * **Weitergereicht** werden nur die Bausteine, die 2026-12-16 selbst weiterreicht (aus 2026-12-15); die Sätze
 * `JE_EINHEIT_*` holt, wer sie braucht, weiter aus 2026-12-16 (Codeprüfung K6C, Hinweis).
 *
 * Prüfung: `quellen/pruefung/zu-pruefen-2026-11-28-votum-k6c{,-runde2,-runde3}.md`, Berichte unter
 * `quellen/pruefung/berichte/2026-11-28-votum-k6c-*`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import {
	REGELWERK_2026_12_16,
	begruendungAufDerWebsite as begruendungAufDerWebsiteVorher,
	nachDieserFassung as nachDerVorfassung
} from './quorum-2026-12-16';

export {
	MEHRERE_SAEUMIGE,
	MEHRERE_SAEUMIGE_VOTUM,
	PARTNER_VOLLMACHT,
	PARTNER_RAT_WEBSITE,
	PARTNER_WEBSITE,
	RAT_BEI,
	VERLAENGERN,
	VOLLMACHT_AN_IHN,
	VOLLMACHT_AN_IHN_WEBSITE,
	VOR_K,
	eintragungAufDerWebsite
} from './quorum-2026-12-16';

const VOR = REGELWERK_2026_12_16;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-17: ${text}`);
}

// ── Die Wahl ohne Bewirtschaftung ───────────────────────────────────────────

/**
 * Wörtlich aus `VERTRETERIN` der Fassung 2026-12-15: der Satz zur Wahl, der nächste, der die Bestimmung in der
 * Ermächtigung nur für den Fall ohne Wahl rät, und die Grenze, die nur an ihm hing.
 */
export const WAHL_ALT =
	'Über die Wahl stimmt auch der Säumige mit (BGE 134 III 481 E. 3.5). Steht sie nicht in der Einladung oder kommt sie ' +
	'nicht zustande, bestimmen Sie in der Ermächtigung, wer die Gemeinschaft in diesem Prozess vertritt, etwa eine ' +
	'Eigentümerin. Das ist nicht die Gegenpartei und keiner ihrer Angehörigen (Ehegatte, Verwandte in gerader Linie).';

/**
 * Entscheid 0085; `quellen` Frage 103, «Die Wahl einer Verwaltung». Fachprüfung K6C-F-4: belegt ist die Wahl einer
 * Verwaltung allgemein, mit der Gewählten und ihrem Ehemann (BGE 134 III 481 E. 3.5, 3.8; Rz. 144 ad Art. 712m); offen
 * ist, ob sie ein «Rechtsstreit» nach Art. 68 ist, wenn die Gewählte gegen einen Eigentümer prozessieren soll.
 * K6C-F-3: der Vorbehalt bei hängigem Verfahren (Rz. 144) nur als Analogie, deshalb nicht im Text.
 * Die Angehörigen, weil Art. 68 sie einschliesst; die Stimmen aus Vollmachten in seiner Hand (K6C-F-2; BGE 134 III 481
 * E. 3.8). In jedem Fall die Bestimmung in der Ermächtigung, über die er nicht mitstimmt (Rz. 125 ad Art. 712m), statt
 * nur, wenn die Wahl an ihm hängt (K6C-F-2, Laien K6C-L-1, L-2), mit Namen (K6C-F-5); ebenso der eigene Antrag zu
 * Betreibung und Eintragung, den die Wahl sonst entbehrlich scheinen lässt (K6C-F-1). Runde 2 (Laien K6C-R2-L-1; Fach
 * R2-F-1): wer vertreten kann und die Grenze für beide Fälle, vor dem Umfang der Vollmacht.
 */
export const WAHL_NEU =
	'Ob der Säumige über diese Wahl mitstimmt, ist nicht geklärt. Belegt ist, dass bei der Wahl einer Verwaltung alle ' +
	'mitstimmen, auch wer gewählt wird (BGE 134 III 481 E. 3.5). Ob das auch gilt, wenn die Gewählte den Prozess gegen ' +
	'einen Eigentümer führen soll, hat kein Gericht entschieden. Planen Sie die Wahl deshalb so, dass sie auch ohne die ' +
	'Stimmen des Säumigen und seiner Angehörigen zustande kommt. Dazu gehören auch Stimmen, die sie mit einer Vollmacht ' +
	'für andere abgeben. Bestimmen Sie zudem in der Ermächtigung in jedem Fall mit Namen, wer die Gemeinschaft in diesem ' +
	'Prozess vertritt, auch wenn die Wahl zustande kommt. Darüber stimmt der Säumige nicht mit (Rz. 125 ad Art. 712m). ' +
	'Stellen Sie auch dann den eigenen Antrag zu Betreibung und vorläufiger Eintragung, der weiter unten steht. ' +
	'Vertreten kann die Gewählte oder eine andere Person, ohne Wahl etwa eine Eigentümerin. Nie aber die Gegenpartei ' +
	'oder einer ihrer Angehörigen (Ehegatte, Verwandte in gerader Linie).';

// ── Das Regelwerk ───────────────────────────────────────────────────────────

/** Je Paar: der alte Wortlaut, der neue, und wie oft er im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [[WAHL_ALT, WAHL_NEU, 1]];

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-12-16). */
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
 * Ein Wortlaut der Fassungen bis 2026-12-16, wie er in dieser Fassung lautet (für den Website-Abzug, dessen Schlüssel
 * den Wortlaut der Anwendung tragen). Der neue Wortlaut enthält den alten nicht; zweimal anwenden ändert nichts.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Website ─────────────────────────────────────────────────────────────────

/** Die Begründung der Website mit dem Absatz ohne Bewirtschaftung, wie in der Fassung 2026-12-15, mit dem Satz zur Wahl dieser Fassung. */
export function begruendungAufDerWebsite(text: string): string {
	const t = begruendungAufDerWebsiteVorher(text);
	const teile = t.split(WAHL_ALT);
	if (teile.length !== 2) fehler(`Begründung der Website: der Satz zur Wahl steht ${teile.length - 1}-mal statt einmal.`);
	return teile.join(WAHL_NEU);
}

export const REGELWERK_2026_12_17 = {
	...ersetzt,
	fassung: '2026-12-17',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-17 sagt die Prozessführung ohne Bewirtschaftung, dass offen ist, ob der Säumige über die ' +
		'Wahl einer Bewirtschaftung mitstimmt, und wie die Wahl auch ohne seine Stimme trägt.'
} satisfies Regelwerk;
