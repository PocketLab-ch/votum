/**
 * Kam dieser Aufruf aus Votum selbst?
 *
 * Der Verlauf hält fest, wer eine Unterlage geholt hat und wann. Das stimmt nur,
 * wenn die Person sie in Votum geholt hat. Ein Verweis auf einer anderen Seite oder
 * in einem Mailprogramm liefert die Unterlage ebenso, vermerkt wird er nicht.
 *
 * Der Browser sagt es in `Sec-Fetch-Site` (am 31.12.2026 in Chromium 148 und Firefox
 * 150 gemessen, beide gleich):
 *
 *   - `same-origin`: ein Verweis oder Knopf in Votum.
 *   - `cross-site`, `same-site`: eine andere Seite, auch über eine Weiterleitung.
 *   - `none`: Adresszeile, Lesezeichen oder ein Verweis aus einem anderen Programm.
 *     Diese drei lassen sich nicht unterscheiden, deshalb zählt keiner.
 *   - **Fehlt sie, zählt der Aufruf.** Browser schicken sie nur über `https://` und an
 *     das eigene Gerät. Im Saal über `http://` liesse sich sonst kein Schritt der
 *     Vorbereitung erledigen.
 *
 * Für Handlungen genügt das nicht: Was ohne Eintrag nicht geschehen darf, ist ein POST
 * (`stimmnachweis/[datei]`, `abschlusspaket.zip`). Dass kein GET am Vermerk vorbeischreibt, prüft
 * `tests/waechter/abrufe.test.ts`.
 */
export function istEigenerAbruf(anfrage: Request): boolean {
	const woher = anfrage.headers.get('sec-fetch-site');
	return woher === null || woher === 'same-origin';
}
