/**
 * Zeilenumbruch und Seitenaufteilung (Story 3.6, AD-1).
 *
 * Der Umbruch ist reine Rechnung: Text hinein, Zeilen heraus. Die Breite eines
 * Wortes kommt über eine übergebene Messfunktion — damit kennt der Kern keine
 * Schrift und keine PDF-Bibliothek, und der Umbruch lässt sich mit einer
 * Wertetabelle prüfen, ohne je ein PDF zu erzeugen.
 *
 * Warum das nicht der Bibliothek überlassen: pdf-lib bricht nicht um. Läge der
 * Umbruch trotzdem in der Schale, wäre die Frage «warum steht hier ein
 * Seitenumbruch mitten im Antragswortlaut» nur durch Ansehen des erzeugten PDF
 * zu beantworten.
 */

/** Misst die Breite einer Zeichenkette in derselben Einheit wie die Breitenangabe. */
export type Messer = (text: string) => number;

/**
 * Höchstens so viele Zeichen stehen auf einer Zeile und gehen in eine Messung.
 *
 * Zeichen ohne Breite füllen eine Zeile nie, und das Messen einer langen Folge
 * davon wächst mit dem Quadrat ihrer Länge. Die schmalste Zeile aus gewöhnlichen
 * Buchstaben (lauter «i» in 6 Punkt über A4) bleibt unter 300.
 */
export const ZEILE_HOECHSTENS = 400;

/**
 * Bricht einen Absatz auf die gegebene Breite um.
 *
 * Zeilenumbrüche im Text bleiben erhalten: In einem Antragswortlaut sind sie
 * gesetzt und keine Zufälligkeit.
 *
 * Jedes Wort wird einmal gemessen und addiert. Das geht auf, weil die Messung
 * nur Vorschubbreiten zusammenzählt; eine Zeile wird so nie neu vermessen.
 */
export function umbrich(text: string, breite: number, misst: Messer): string[] {
	const zeilen: string[] = [];
	const leerzeichen = misst(' ');

	for (const absatz of text.split('\n')) {
		const woerter = absatz.split(/\s+/).filter(Boolean);
		if (woerter.length === 0) {
			zeilen.push('');
			continue;
		}

		// Passt der Absatz auf eine Zeile, genügt eine Messung statt einer je Wort.
		// Im Verlauf ist das fast jede Zeile, und Messen ist das Teure am Satz.
		// zeichenzahl-frei: eine Schranke für den Aufwand, keine für die Eingabe
		const einzeilig = absatz.length <= ZEILE_HOECHSTENS ? woerter.join(' ') : null;
		if (einzeilig !== null && misst(einzeilig) <= breite) {
			zeilen.push(einzeilig);
			continue;
		}

		let aktuell = '';
		let belegt = 0;
		for (const wort of woerter) {
			// Länger als eine Zeile, in Zeichen oder Breite: eine Zusammensetzung wie
			// «Erneuerungsfondsbeitragsberechnung» oder eine lange Adresse. Es hart zu
			// trennen ist hässlich; es stehen zu lassen hiesse, dass es über den Rand
			// hinausläuft und teils unsichtbar wird.
			// zeichenzahl-frei: eine Schranke für den Aufwand, keine für die Eingabe
			const wortbreite = wort.length <= ZEILE_HOECHSTENS ? misst(wort) : Infinity;
			if (
				aktuell !== '' &&
				belegt + leerzeichen + wortbreite <= breite &&
				aktuell.length + 1 + wort.length <= ZEILE_HOECHSTENS
			) {
				aktuell += ` ${wort}`;
				belegt += leerzeichen + wortbreite;
				continue;
			}

			if (aktuell !== '') zeilen.push(aktuell);
			if (wortbreite > breite) {
				const teile = trenneHart(wort, breite, misst);
				const letzter = teile.pop()!;
				for (const teil of teile) zeilen.push(teil.text);
				aktuell = letzter.text;
				belegt = letzter.breite;
			} else {
				aktuell = wort;
				belegt = wortbreite;
			}
		}
		zeilen.push(aktuell);
	}

	return zeilen;
}

function trenneHart(wort: string, breite: number, misst: Messer): { text: string; breite: number }[] {
	const teile: { text: string; breite: number }[] = [];
	let text = '';
	let belegt = 0;
	for (const zeichen of wort) {
		const b = misst(zeichen);
		if (text !== '' && (belegt + b > breite || text.length + zeichen.length > ZEILE_HOECHSTENS)) {
			teile.push({ text, breite: belegt });
			text = '';
			belegt = 0;
		}
		text += zeichen;
		belegt += b;
	}
	teile.push({ text, breite: belegt });
	return teile;
}

/** Ein Block, der auf einer Seite Platz braucht. */
export interface Block {
	/** Höhe in derselben Einheit wie die Seitenhöhe. */
	hoehe: number;
	/**
	 * Ob der Block mit dem folgenden zusammenbleiben muss.
	 *
	 * Für Überschriften: Eine Traktandennummer allein am Seitenende, deren Inhalt
	 * auf der nächsten Seite steht, ist auf dem Beamer unlesbar und in der
	 * Einladung verwirrend.
	 */
	haeltZusammen?: boolean;
}

export interface Seitenaufteilung<T extends Block> {
	seiten: T[][];
}

/**
 * Teilt Blöcke auf Seiten auf.
 *
 * Ein Block mit `haeltZusammen` nimmt den nächsten mit: Passen beide zusammen
 * nicht mehr aufs Blatt, beginnen beide auf der nächsten Seite.
 */
export function teileAufSeiten<T extends Block>(
	bloecke: T[],
	nutzhoehe: number
): Seitenaufteilung<T> {
	const seiten: T[][] = [];
	let seite: T[] = [];
	let verbraucht = 0;

	for (let i = 0; i < bloecke.length; i++) {
		const b = bloecke[i];
		// Was mindestens noch auf dieselbe Seite muss.
		const gebunden = b.haeltZusammen && i + 1 < bloecke.length ? bloecke[i + 1].hoehe : 0;
		const noetig = b.hoehe + gebunden;

		if (verbraucht > 0 && verbraucht + noetig > nutzhoehe) {
			seiten.push(seite);
			seite = [];
			verbraucht = 0;
		}

		seite.push(b);
		verbraucht += b.hoehe;
	}

	if (seite.length > 0) seiten.push(seite);
	// Eine Aufteilung ohne Seite gibt es nicht: Ein leeres Blatt ist besser als
	// ein PDF ohne Seiten, das kein Betrachter öffnen kann.
	return { seiten: seiten.length > 0 ? seiten : [[]] };
}

/**
 * Millimeter in PDF-Punkte.
 *
 * Ein PDF rechnet in Punkten zu 1/72 Zoll. Papierformate und Ränder denkt man in
 * Millimetern; die Umrechnung an genau einer Stelle verhindert, dass irgendwo im
 * Aufbau eine Zahl steht, bei der niemand mehr weiss, welche Einheit gemeint ist.
 */
export function mm(millimeter: number): number {
	return (millimeter * 72) / 25.4;
}

/** A4 hochkant in Punkten. */
export const A4 = { breite: mm(210), hoehe: mm(297) };

/** A4 quer — für die Präsentationsfassung, weil ein Beamer breit ist. */
export const A4_QUER = { breite: mm(297), hoehe: mm(210) };
