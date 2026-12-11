/**
 * Fassung 2026-12-08: Wartezeit nach der Auszählung (Block c3a der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c3)», Stand `e425fc98`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-07 abgeleitet. Die Fassungen bis 2026-12-07 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Die Kurzform der Wartezeit** an den zwei Karten, die sie tragen (`WARTEN_DANACH`, `WARTEN_DANACH_WAHL` der
 *    Fassung 2026-12-04): Auch die gewöhnliche nennt den Weg über die Schlichtungsbehörde am Ort der Liegenschaft, wenn
 *    eine Bewirtschaftung nicht oder nicht sicher antwortet (Laien B2A-R3-L-2), und beide sagen bei der zweiten
 *    Nachfrage, wen man fragt: nach der Klagebewilligung das Gericht (Laien B2A-R2-L-5; Fachfrage C3A-F-3-1, ZPO
 *    Art. 209 Abs. 3, 222 Abs. 1). Abschrift im Kern: `WARTEZEIT_KURZ`, `WARTEZEIT_KURZ_WAHL` in `domain/wartezeit.ts`.
 *  - **Der Vertrag mit der neuen** an der Wahl (`WECHSEL_WAHL`): auch wenn die bisherige abberufen ist, und dass nach
 *    einer Aufhebung nur die geleistete Arbeit bezahlt wird (Fachfrage C3A-F-2-1; Rz. 94, 129, 130 ad Art. 712q); die
 *    Unterschrift erst nach der Nachfrage (`VERTRAG_UNTERZEICHNEN`, Laien C3A-R4-L-1).
 *  - Was sonst ab dieser Fassung gilt, ist Code und liest `EILAUSNAHME_AB` in `domain/auszaehlung.ts`: «wo es nicht
 *    eilt» und was eilt auch an «Mehr nicht feststellbar» und «Mehr verfehlt» ohne den Zweig der Lehre (Fach
 *    B2A-R2-F-3, Entscheid des Auftraggebers 25.11.2026; Fachfrage C3A-F-1-1).
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-25-votum-c3a-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-25-votum-c3a-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_07, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-07';
import { WARTEN_DANACH as WARTEN_DANACH_VORHER, WARTEN_DANACH_WAHL as WARTEN_DANACH_WAHL_VORHER } from './quorum-2026-12-04';
import { VERTRAG_UNTERZEICHNEN as VERTRAG_UNTERZEICHNEN_VORHER } from './quorum-2026-11-29';

const VOR = REGELWERK_2026_12_07;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-08: ${text}`);
}

/** Die gewöhnliche Kurzform mit dem Weg über die Schlichtungsbehörde und der zweiten Nachfrage beim Gericht. */
export const WARTEN_DANACH =
	'Warten Sie danach noch einige Wochen. Fragen Sie dann die Bewirtschaftung, nach einem Wechsel auch die ' +
	'bisherige, ob Post der Schlichtungsbehörde oder des Gerichts gekommen ist. Antwortet eine nicht oder nicht ' +
	'sicher, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen ' +
	'die Gemeinde; die für Miete ist es nicht. Wer am letzten Tag der Frist ein Gesuch einreicht, hat die Frist ' +
	'gewahrt; zugestellt wird es erst später, und das kann einige Wochen dauern. Rechnen Sie lieber zu lang als zu ' +
	'kurz. Ist nichts gekommen, vollziehen Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, ' +
	'bis das Verfahren endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate lang geklagt ' +
	'werden, über die Gerichtsferien länger: an Ostern und Weihnachten je gut zwei Wochen, im Sommer gut einen ' +
	'Monat. Einige Wochen nach Ablauf dieser Zeit fragen Sie die ' +
	'Bewirtschaftung erneut, ob Post des Gerichts gekommen ist. Antwortet eine nicht oder nicht sicher, fragen Sie ' +
	'beim Gericht am Ort der Liegenschaft nach. Ist nichts gekommen, vollziehen Sie.';

/** An der Wahl: wen man bei der zweiten Nachfrage fragt. */
export const WARTEN_DANACH_WAHL =
	'Warten Sie danach noch einige Wochen. Fragen Sie dann die bisherige Bewirtschaftung, ob Post der ' +
	'Schlichtungsbehörde oder des Gerichts gekommen ist. Zugestellt wird ihr, solange sie im Amt ist, und oft auch ' +
	'danach; ist die neue schon im Amt, fragen Sie auch diese. Antwortet eine nicht oder nicht sicher, fragen Sie bei ' +
	'der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde; die für ' +
	'Miete ist es nicht. Wer am letzten Tag der Frist ein Gesuch einreicht, hat die Frist gewahrt; zugestellt wird es ' +
	'erst später, und das kann einige Wochen dauern. Rechnen Sie lieber zu lang als zu kurz. Ist nichts gekommen, ' +
	'vollziehen Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren ' +
	'endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate lang geklagt werden, über die ' +
	'Gerichtsferien länger: an Ostern und Weihnachten je gut zwei Wochen, im Sommer gut einen Monat. Einige Wochen ' +
	'nach Ablauf dieser Zeit fragen Sie die bisherige Bewirtschaftung erneut, ' +
	'ist die neue im Amt, auch diese, ob Post des Gerichts gekommen ist. Antwortet eine nicht oder nicht sicher, ' +
	'fragen Sie beim Gericht am Ort der Liegenschaft nach. Ist nichts gekommen, vollziehen Sie.';

/** Der Anfang von `WECHSEL_WAHL` bis 2026-12-07. */
export const VERTRAG_VORHER =
	'Endet der Vertrag der bisherigen Bewirtschaftung vorher und führt sonst niemand die laufende Verwaltung, eilt ' +
	'der Vertrag mit der neuen. Vereinbaren Sie darin, dass er endet, wenn das Gericht die Wahl aufhebt.';
/** Abschrift im Kern: `VERTRAG_MIT_DER_NEUEN`. */
export const VERTRAG =
	'Ist die bisherige Bewirtschaftung abberufen oder endet ihr Vertrag vorher, und führt sonst niemand die laufende ' +
	'Verwaltung, eilt der Vertrag mit der neuen. Rechnen Sie dabei die Zeit ein, die die neue für die Übernahme ' +
	'braucht, etwa für die Vollmachten bei der Bank. Vereinbaren Sie darin, dass er endet, wenn ein Gericht die Wahl ' +
	'aufhebt, und dass dann nur die bis dahin geleistete Arbeit bezahlt wird.';

/**
 * Wann der Verwaltungsvertrag unterzeichnet wird (Laienprüfung Runde 4, C3A-R4-L-1): Der Satz nannte den Ablauf der
 * Frist, die Nachfrage kommt aber Wochen danach; wer ihn las, unterschrieb vor der Nachfrage. Derselbe Satz an L4 im Kern.
 */
export const VERTRAG_UNTERZEICHNEN =
	'Den Verwaltungsvertrag unterzeichnet die Gemeinschaft, wo es nicht eilt, erst, wenn die Frist für alle abgelaufen ' +
	'ist und die Nachfrage unten nichts ergeben hat. Die Frist endet frühestens einen Monat, nachdem auch die ' +
	'Abwesenden das Protokoll erhalten haben.';

/**
 * Nur an der Karte (Laienprüfung Runde 5, C3A-R5-L-1): Dort steht, wann der Vertrag eilt, erst nach den Nachfragen;
 * an L4 im Kern steht er unmittelbar dahinter. Vor dem Vertragssatz, damit «Warten Sie danach» am Ende der Frist hängt
 * (Codeprüfung c3a, 8).
 */
export const WANN_DER_VERTRAG_EILT = 'Wann der Vertrag mit der neuen Bewirtschaftung eilt, steht weiter unten.';

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[WARTEN_DANACH_VORHER, WARTEN_DANACH, 1],
	[WARTEN_DANACH_WAHL_VORHER, WARTEN_DANACH_WAHL, 1],
	[VERTRAG_VORHER, VERTRAG, 1],
	[VERTRAG_UNTERZEICHNEN_VORHER, `${WANN_DER_VERTRAG_EILT} ${VERTRAG_UNTERZEICHNEN}`, 1]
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
 * Ein Wortlaut der Fassungen bis 2026-12-07, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

export const REGELWERK_2026_12_08 = {
	...ersetzt,
	fassung: '2026-12-08',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-08 nennt die Wartezeit nach der Anfechtungsfrist den Weg über die Schlichtungsbehörde ' +
		'und bei der zweiten Nachfrage das Gericht; an der Wahl steht der Vertrag mit der neuen Bewirtschaftung auch nach ' +
		'einer Abberufung. Nach der Auszählung darf, was eilt, auch dort vor Ablauf der Frist ausgeführt werden, wo das ' +
		'Mehr aus Gesetz und Reglement verfehlt oder nicht feststellbar ist.'
} satisfies Regelwerk;
