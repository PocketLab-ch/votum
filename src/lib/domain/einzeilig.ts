/**
 * Ein Name ist eine Zeile (30.12.2026).
 *
 * Namen stehen im Protokoll, im Verlauf-PDF und in `MANIFEST.txt` mitten in
 * einer Zeile. Ein Umbruch darin ergäbe eine zusätzliche, die aussieht wie eine
 * eigene Angabe. Deshalb zwei Schranken. Am Eingang wird ein im Saal oder zu
 * einer Vollmacht getippter Name abgewiesen; bei Eigentümern, Personen und
 * Nutzniessern, die auch aus Tabellen kommen, wird der Umbruch zum Leerzeichen.
 * An der Ausgabe steht jeder auf einer Zeile, denn gespeicherte Namen sind im
 * Nachweis unveränderlich.
 *
 * Als Umbruch gelten alle Steuerzeichen (`\p{Cc}`, darunter U+0085) und die
 * Trennzeichen U+2028 und U+2029. Dieselbe Menge prüft Migration 211.
 *
 * **Dazu die Zeichen, die die Leserichtung umstellen** (U+202A bis U+202E, U+2066
 * bis U+2069): Mit ihnen zeigt eine Zeile ihre Wörter in anderer Folge, als sie
 * gespeichert sind. Hebräische und arabische Namen brauchen sie nicht, deren
 * Richtung steckt in den Buchstaben; die Verbinder persischer Namen (U+200C,
 * U+200D) bleiben. Dieselbe Menge prüft Migration 212.
 */
import { FachlicherFehler } from './fehler';

const STEUERZEICHEN = /[\p{Cc}\u2028\u2029]/u;
const RICHTUNGSZEICHEN = /[\u202A-\u202E\u2066-\u2069]/u;
const RICHTUNGSZEICHEN_ALLE = /[\u202A-\u202E\u2066-\u2069]/gu;
/** Ein Zwischenraum am Stück: So bleibt die Dauer auch bei langen Texten im Verhältnis zur Länge. */
const ZWISCHENRAUM = /[\s\p{Cc}\u2028\u2029]+/gu;

/** Weist einen Namen mit Steuerzeichen, Zeilenumbruch oder Richtungszeichen mit einem Satz ab. */
export function verlangeEinzeiligenNamen(name: string, feld: string): void {
	if (STEUERZEICHEN.test(name)) {
		throw new FachlicherFehler(
			'name_ungueltig',
			'Der Name enthält Steuerzeichen oder Zeilenumbrüche. Schreiben Sie ihn auf eine Zeile.',
			feld
		);
	}
	if (RICHTUNGSZEICHEN.test(name)) {
		throw new FachlicherFehler(
			'name_ungueltig',
			'Der Name enthält unsichtbare Zeichen, die die Leserichtung umstellen. Tippen Sie ihn neu, ' +
				'statt ihn einzufügen.',
			feld
		);
	}
}

/** Derselbe Text auf einer Zeile und ohne Richtungszeichen. Sonst bleibt er, wie er ist. */
export function einzeilig(text: string): string {
	const gerade = RICHTUNGSZEICHEN.test(text) ? text.replace(RICHTUNGSZEICHEN_ALLE, '').trim() : text;
	if (!STEUERZEICHEN.test(gerade)) return gerade;
	return gerade.replace(ZWISCHENRAUM, (z) => (STEUERZEICHEN.test(z) ? ' ' : z)).trim();
}

/**
 * Alle Texte eines Werts auf einer Zeile, ausser unter den Schlüsseln in
 * `mehrzeilig`.
 *
 * Aufgezählt sind die Texte, die Absätze haben dürfen, nicht die Namen: Kommt
 * ein Feld dazu und denkt niemand an diese Stelle, steht es auf einer Zeile.
 */
export function allesEinzeilig<T>(wert: T, mehrzeilig: ReadonlySet<string>): T {
	const gehe = (w: unknown): unknown => {
		if (typeof w === 'string') return einzeilig(w);
		if (Array.isArray(w)) return w.map(gehe);
		if (w !== null && typeof w === 'object' && Object.getPrototypeOf(w) === Object.prototype) {
			return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, mehrzeilig.has(k) ? v : gehe(v)]));
		}
		return w;
	};
	return gehe(wert) as T;
}
