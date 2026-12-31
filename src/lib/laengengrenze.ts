/**
 * Hält ein Textfeld an, das länger ist, als der Server annimmt.
 *
 * **Statt `maxlength`.** Das schneidet Eingefügtes ab, ohne es zu sagen: Wer
 * einen Reglementsartikel als Antrag einfügt, liesse über einen Satz abstimmen,
 * der mittendrin endet. Hier bleibt der ganze Text stehen, der Browser sagt
 * denselben Satz wie der Server, und abgeschickt wird erst, wenn er passt.
 *
 * Was schon beim Laden zu lang war, darf bleiben oder kürzer werden: ein
 * Protokollentwurf, den Votum selbst zusammengesetzt hat.
 *
 * ```svelte
 * <textarea name="inhalt" {@attach laengengrenze(INHALT_HOECHSTENS, 'Der Inhalt')}></textarea>
 * ```
 */
import type { Attachment } from 'svelte/attachments';
import { satzZuLang } from '#lib/domain/textgrenzen.js';
import { zeichenzahl } from '#lib/domain/zeichenzahl.js';

/** Wie der Server zählt: Ein Formular schickt jeden Zeilenumbruch als zwei Zeichen. */
const laengeAn = (text: string) => zeichenzahl(text.replaceAll('\n', '\r\n'));

export function laengengrenze(
	hoechstens: number,
	was: string,
	/** Was zu tun ist, wo es mehr gibt als Kürzen (`ALS_UNTERLAGE`). */
	ausweg = ''
): Attachment<HTMLInputElement | HTMLTextAreaElement> {
	return (feld) => {
		const beimLaden = laengeAn(feld.value);
		const pruefe = () => {
			const laenge = laengeAn(feld.value);
			const zuLang = laenge > hoechstens && laenge > beimLaden;
			const vorher = feld.validationMessage;
			feld.setCustomValidity(zuLang ? satzZuLang(was, hoechstens, laenge, ausweg) : '');
			// Einmal zeigen, wenn es kippt, nicht bei jedem Anschlag.
			if (zuLang && vorher === '') feld.reportValidity();
		};
		// `change` auch für einen Text, den die Seite selbst einsetzt (`SicherndesFeld`).
		const anlaesse = ['input', 'change'];
		for (const a of anlaesse) feld.addEventListener(a, pruefe);
		return () => {
			for (const a of anlaesse) feld.removeEventListener(a, pruefe);
		};
	};
}
