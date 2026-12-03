/**
 * Sätze über der Hausgrenze, die erst seit Schritt 8 ganz gemessen werden (Pendenz S8-1): Bis dahin trennte der
 * Satzteiler (`scripts/lib/textform.mjs`) an «Bst.» und «i.V.m.», und jedes Stück blieb unter 180 Zeichen. Die Sätze
 * stehen in ausgelieferten Fassungen oder im Kern und sind in Laien- und Fachprüfung so abgenommen; kürzen braucht
 * eine neue Prüfung. Die Proben der Fassungen nehmen genau diese Sätze bis zu ihrer heutigen Länge aus, nicht mehr.
 */
import { HOECHSTE_SATZLAENGE } from '../../scripts/lib/textform.mjs';

const BEKANNT: readonly { anfang: string; zeichen: number }[] = [
	{ anfang: 'Das Gesuch geht direkt an das Gericht am Ort der Liegenschaft', zeichen: 208 },
	{ anfang: 'Wer weder da noch vertreten war, kann ihn', zeichen: 208 },
	{ anfang: 'Sicher ist er, wenn alle eingetragenen Eigentümer denselben Antrag schriftlich annehmen', zeichen: 201 }
];

/** Ob ein Satz die Hausgrenze einhält oder einer der seit Schritt 8 bekannten langen Sätze in seiner Länge ist. */
export function satzlaengeInOrdnung(satz: string): boolean {
	return satz.length <= HOECHSTE_SATZLAENGE || BEKANNT.some((b) => satz.startsWith(b.anfang) && satz.length <= b.zeichen);
}
