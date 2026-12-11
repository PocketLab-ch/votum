/**
 * Fassung 2026-12-05: Reste am Kasten «Reglement» und die Familienwohnung (Block b2b der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, Stand `7fb7b7aa`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-04 abgeleitet. Die Fassungen bis 2026-12-04 bleiben
 * unverändert; die neuen Sätze im Kasten «Reglement» und im Abschnitt «Wird im Saal eine Bestimmung eingewendet» liest
 * `kastenResteAb` in `entscheidbaum.ts` und `reglement.ts`. Kein Mehr, kein Reglementsverhalten, keine Frage und keine
 * Lesart ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Familienwohnung an der Ausschlussklage** (Fachfrage A der Gruppe 6, N-1; Fachfrage B2B-F-4-3): Rz. 216 ad
 *    Art. 712a trägt «umstritten» nicht, die Hauslinie hat diese Lesart am 18.10.2026 berichtigt (`quellen`
 *    `themen/stockwerkeigentum/fragen.md`, Frage 45). Rz. 216 empfiehlt, auch die Zustimmung des Ehegatten zum
 *    Verkauf zu verlangen, und führt Kohler an, nach dem sich der Ausschluss auch gegen den Ehegatten richten muss;
 *    gehört die Wohnung beiden, entscheidet das, ob sie in der Zahl bleibt. An allen fünf Stellen der Karte.
 *  - **Weg über das Reglement an der erweiterten Bewirtschaftung** (Fachprüfung NR133-F-9; Fachfrage B2B-F-2-1): Rz. 40
 *    und 125 ad Art. 712g, das Mehr der Reglementsänderung grundsätzlich nicht erschweren, und dass der Kommentar
 *    offenlässt, ob das eine eigens für diese Erweiterung strengere Bestimmung trifft.
 *  - **Zweckbestimmung, die direkte Stelle** (Fachfrage B2B, Nebenbefund N-2): Rz. 38 ad Art. 712g neben Rz. 40b.
 *  - **Die Wartezeit der Website-Form** an `k-reglement-quoren` und auf der Website: nach einem Wechsel auch die
 *    bisherige Bewirtschaftung fragen (B2B-R1-L-11, R1-F-4; Wahl des Auftraggebers 25.11.2026).
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-25-votum-b2b-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-25-votum-b2b-fachfrage-fach.md`.
 */
import type { Ergebnisknoten, Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_04, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-04';
import { ERWEITERT_ID, STREIT_647B, ZWECK_ID } from './quorum-2026-12-03';
import { WARTEZEIT_K as WARTEZEIT_K_VORHER, WARTEZEIT_KK as WARTEZEIT_KK_VORHER } from './quorum-2026-11-21';

const VOR = REGELWERK_2026_12_04;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-05: ${text}`);
}

/** Ersetzt genau einmal, sonst bricht die Fassung ab (Muster `einmal` der Fassung 2026-12-01). */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`«${alt.slice(0, 50)}…» steht in ${wo} ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Die Familienwohnung an der Ausschlussklage ──────────────────────────────

/** Der Satz der Fassungen 2026-10-11 bis 2026-12-04 (`GEMEINSAME_WOHNUNG_KERN`, `GEMEINSAME_WOHNUNG_UNTER_REGEL`). */
export const FAMILIENWOHNUNG_VORHER =
	'Gegen wen sich die Klage richten muss, hängt von der Eigentumsform ab und ist bei einer Familienwohnung ' +
	'umstritten (Art. 712a Rz. 216); klären Sie es vor der Einladung, etwa mit der Anwältin oder dem Anwalt, die für ' +
	'die Klage vorgesehen sind, und richten Sie den Antrag danach.';

/**
 * Wortlaut der Fachfrage B2B-F-4-3. «Gehört die Wohnung beiden»: Nach dem Produktentscheid vom 30.09.2026 bleibt eine
 * Wohnung in der Zahl, wenn sich der Antrag nur gegen einen ihrer Eigentümer richtet, und fällt heraus, wenn er sich
 * gegen alle richtet. Folgt die Anwältin Kohler, braucht es eine Einladung gegen beide (BGE 114 II 193 E. 5b).
 * Runde 1 (Laienprüfung B2B-R1-L-3): Der Antrag steht in der Klage, «Familienwohnung» ist die Wohnung, in der das
 * Ehepaar lebt, auch wenn sie nur einem gehört (ZGB Art. 169); dazu eingetragene Partner (L-12; Rz. 112 ad
 * Art. 712c). Runde 2 (Fachprüfung B2B-R2-F-1): nicht «mitbeklagt», sondern gegen wen sich der Ausschluss richtet; nach
 * der Empfehlung ist der Ehegatte für die Zustimmung auch Partei, ausgeschlossen wird nur der Beklagte. Sonst stellte
 * die Leitung in der Maske auf «alle Eigentümer der Wohnung beklagt» und zählte zu milde. Runde 3 (R3-F-1): die
 * Gütergemeinschaft, bei der sich die Klage ohnehin gegen beide richtet (Rz. 216 ad Art. 712a). Runde 4 (R4-F-1): nur
 * bei Gesamteigentum im Grundbuch, denn auch in Gütergemeinschaft kann die Wohnung Eigengut sein (ZGB Art. 225).
 */
export const FAMILIENWOHNUNG =
	'Gegen wen sich die Klage richten muss, hängt von der Eigentumsform ab (Art. 712a Rz. 216). Lebt der Beklagte mit ' +
	'seinem Ehegatten in der Wohnung, auch wenn sie nur ihm gehört, ist es eine Familienwohnung. Dann empfiehlt der ' +
	'Kommentar, in der Klage auch zu verlangen, dass der Ehegatte dem Verkauf zustimmt; ausgeschlossen wird nur der ' +
	'Beklagte. Nach einer anderen Lehrmeinung richtet sich der Ausschluss dann auch gegen den Ehegatten (Kohler, ' +
	'angeführt in Rz. 216). Gehört die Wohnung beiden in Gütergemeinschaft, im Grundbuch als Gesamteigentum, richtet ' +
	'sich die Klage ohnehin gegen beide. Gehört sie beiden zu Miteigentum, entscheidet das, ob sie in der Zahl bleibt. ' +
	'Für eingetragene Partner gilt eine entsprechende Regel (Art. 14 PartG). Klären Sie das vor der Einladung, etwa ' +
	'mit der Anwältin oder dem Anwalt, die für die Klage vorgesehen sind, und richten Sie den Antrag danach.';

// ── Die Wartezeit der Website-Form an `k-reglement-quoren` ──────────────────

/**
 * Nach einem Wechsel auch die bisherige Bewirtschaftung fragen, wie die Anwendung seit 2026-12-04 (Kurzform) und
 * 2026-12-05 (lange Form) überall (Laienprüfung B2B-R1-L-11, Fachprüfung B2B-R1-F-4; Rz. 118 ad Art. 712t). K steht im
 * Regelwerk an `k-reglement-quoren` und auf der Website an jeder Karte mit Wartezeit, KK auf der Website an jeder
 * weiteren Stelle derselben Karte (`mitWartezeit`). Ab dieser Fassung, Wahl des Auftraggebers 25.11.2026; ältere
 * Fassungen behalten die Form der Fassung 2026-11-21 (AD-4).
 */
export const WARTEZEIT_K = einmal(
	einmal(
		WARTEZEIT_K_VORHER,
		'Fragen Sie die Bewirtschaftung vor der Umsetzung, ob Post',
		'Fragen Sie die Bewirtschaftung vor der Umsetzung, nach einem Wechsel auch die bisherige, ob Post',
		'WARTEZEIT_K'
	),
	'fragen Sie die Bewirtschaftung, ob Post vom Gericht',
	'fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post vom Gericht',
	'WARTEZEIT_K'
);
export const WARTEZEIT_KK = einmal(
	WARTEZEIT_KK_VORHER,
	'fragen Sie die Bewirtschaftung, ob Post',
	'fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post',
	'WARTEZEIT_KK'
);

// ── Der Weg über das Reglement an der erweiterten Bewirtschaftung ────────────

/**
 * Hinter dem Streit um Art. 647b Abs. 1 (`STREIT_647B`), nur an dieser Karte. Wortlaut der Fachfrage B2B-F-2-1: Rz. 40
 * ad Art. 712g spricht vom Mehr der Reglementsänderung allgemein, Rz. 125 sagt «grundsätzlich» und nennt Steinauer
 * als Gegenstimme; ob eine eigens für diese Erweiterung strengere Bestimmung bindet, sagt der Kommentar nicht. Am
 * Rat, eine strengere zu hinterlegen, ändert das nichts (B2B-F-2-2).
 */
export const WEG_UEBER_DAS_REGLEMENT =
	'Werden die Kompetenzen im Reglement selbst erweitert, ist das zugleich eine Änderung des Reglements. Deren Mehr ' +
	'darf ein Reglement nach dem SVIT-Kommentar grundsätzlich nicht erschweren (Rz. 40 und 125 ad Art. 712g; anders ' +
	'Steinauer). Ob das auch eine Bestimmung trifft, die eigens für diese Erweiterung strenger ist, sagt der Kommentar ' +
	'nicht.';

// ── Die Zweckbestimmung: die direkte Stelle ─────────────────────────────────

const ZWECK_BELEG_VORHER = '(SVIT-Kommentar Rz. 40b ad Art. 712g)';
/** Rz. 38 sagt, dass Art. 648 Abs. 2 die Abweichung zulässt, Rz. 40b, dass sie einstimmig verankert werden muss (N-2). */
export const ZWECK_BELEG = '(SVIT-Kommentar Rz. 38 und 40b ad Art. 712g)';

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung über das ganze Regelwerk: alt, neu, wie oft sie in der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[FAMILIENWOHNUNG_VORHER, FAMILIENWOHNUNG, 5],
	[WARTEZEIT_K_VORHER, WARTEZEIT_K, 1]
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

/** Die zwei Karten mit geändertem Rechtssatz; Kern und Rechtssatz beginnen weiter gleich (`kastenEinmalAb`). */
function rechtssatzNeu(k: Ergebnisknoten): Ergebnisknoten {
	if (k.id === ERWEITERT_ID) {
		const recht = k.reglementsrecht ?? fehler(`«${ERWEITERT_ID}» hat keinen Rechtssatz.`);
		return { ...k, reglementsrecht: einmal(recht, STREIT_647B, `${STREIT_647B} ${WEG_UEBER_DAS_REGLEMENT}`, ERWEITERT_ID) };
	}
	if (k.id === ZWECK_ID) {
		const recht = k.reglementsrecht ?? fehler(`«${ZWECK_ID}» hat keinen Rechtssatz.`);
		const kern = k.reglementskern ?? fehler(`«${ZWECK_ID}» hat keinen Kern.`);
		return {
			...k,
			reglementsrecht: einmal(recht, ZWECK_BELEG_VORHER, ZWECK_BELEG, ZWECK_ID),
			reglementskern: einmal(kern, ZWECK_BELEG_VORHER, ZWECK_BELEG, ZWECK_ID)
		};
	}
	return k;
}

const knoten = ersetzt.knoten.map(rechtssatzNeu);
for (const id of [ERWEITERT_ID, ZWECK_ID]) {
	if (!knoten.some((k) => k.id === id)) fehler(`«${id}» fehlt.`);
}

/**
 * Ein Wortlaut der Fassungen bis 2026-12-04, wie er in dieser Fassung lautet. Für den Website-Abzug, dessen
 * Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_12_05 = {
	...ersetzt,
	knoten,
	fassung: '2026-12-05',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-05 sagt der Kasten «Reglement», wo Sie Begründungsakt und alte Protokolle bekommen und ' +
		'wem Sie ein altes Protokoll zustellen. An der Zweckbestimmung sagt der Abschnitt zum Einwand im Saal, was gilt, ' +
		'wenn dort eine mildere Bestimmung eingewendet wird. An der Ausschlussklage steht, was bei einer ' +
		'Familienwohnung zu klären ist. Nach Ablauf der Anfechtungsfrist fragen Sie nach einem Wechsel auch die ' +
		'bisherige Bewirtschaftung nach Post.'
} satisfies Regelwerk;
