/**
 * Zeichen zählen, wie die Datenbank sie zählt.
 *
 * **Der Anlass** (26.08.2026, aus dem Code-Review am Vorsitzfeld). Eine
 * Eingabeschranke steht im Haus immer zweimal: als Satz im Kern («Der Name
 * braucht mindestens zwei Zeichen») und als `CHECK (length(btrim(spalte)) >= 2)`
 * in der Migration. Beide sagen «zwei Zeichen» — und meinen etwas anderes:
 *
 *   - `text.length` in JavaScript zählt **UTF-16-Einheiten**. Ein Zeichen
 *     ausserhalb der Grundebene, etwa ein Bildzeichen, besteht aus zwei davon.
 *   - `length()` in Postgres zählt **Zeichen**. Dasselbe Bildzeichen ist eins.
 *
 * Nachgemessen: `'😀'.length === 2`, `length(btrim('😀')) = 1`.
 *
 * **Warum das nicht bloss unsauber ist.** Bei einer Untergrenze ist die
 * Anwendung dadurch *lockerer* als die Datenbank: Ein Name aus einem einzigen
 * Bildzeichen kommt am Satz vorbei und läuft in die Schranke — und eine
 * verletzte `CHECK` ist keine Meldung, sondern eine rohe 500. Genau das, was
 * `docs/gestaltung.md` verbietet: «Eine Schranke der Datenbank ist keine
 * Fehlermeldung.» Bei einer Obergrenze ist es umgekehrt harmlos, aber die Zahl
 * im Satz stimmt trotzdem nicht.
 *
 * **Warum Zeichen und nicht Zeichengruppen.** Man könnte auch zählen, was ein
 * Leser als *ein* Zeichen sieht (`Intl.Segmenter`) — eine Familie aus vier
 * Figuren wäre dann eins. Das wäre eine dritte Zählung und wieder eine andere
 * als die der Datenbank. Massgebend ist, was die Schranke misst.
 */

/**
 * Zählt die Zeichen einer Zeichenkette so, wie Postgres `length()` sie zählt.
 *
 * Gezählt werden die UTF-16-Einheiten, und jedes Paar zählt einmal: genau der
 * Unterschied, um den es geht. Eine halbe Einheit ohne Gegenstück zählt für
 * sich, wie bei `[...text]`. Ohne eine Liste anzulegen, weil die Funktion vor
 * jeder Obergrenze läuft und die Länge des Textes noch niemand kennt.
 */
export function zeichenzahl(text: string): number {
	let zahl = text.length;
	for (let i = 1; i < text.length; i++) {
		const hier = text.charCodeAt(i);
		if (hier < 0xdc00 || hier > 0xdfff) continue;
		const davor = text.charCodeAt(i - 1);
		if (davor >= 0xd800 && davor <= 0xdbff) zahl--;
	}
	return zahl;
}
