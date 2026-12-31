/**
 * Wie lang freie Texte höchstens sind, für Maske, Server und Datenbank.
 *
 * Produktentscheid 30.12.2026: Antrag 5000 Zeichen, Inhalt 20 000, Protokoll
 * 500 000, Bemerkung zur Weisung 500. Eine A4-Seite fasst rund 3000 Zeichen; was
 * als Antrag länger ist, gehört als Unterlage angehängt. In der Maske hält
 * `laengengrenze.ts` das Feld an, ohne Eingefügtes abzuschneiden.
 *
 * **Die Grenze steht am Eingang, nie beim Setzen einer PDF.** Eine Absage dort
 * träfe auch das Versiegeln. Dieselben Zahlen stehen als `CHECK` an den Tabellen
 * (Migration 210), am Protokoll das Vierfache; wer eine ändert, ändert beide.
 */
import { FachlicherFehler } from './fehler';
import { zeichenzahl } from './zeichenzahl';

export const TITEL_HOECHSTENS = 300;
export const WORTLAUT_HOECHSTENS = 5_000;
export const INHALT_HOECHSTENS = 20_000;
export const KURZFASSUNG_HOECHSTENS = 600;
export const WEISUNGSBEMERKUNG_HOECHSTENS = 500;

/**
 * Für den bearbeiteten Protokolltext. Die Tabelle lässt das Vierfache zu: Den
 * Entwurf setzt Votum selbst aus Notizen und Anträgen zusammen, und an einer
 * Schranke scheitern darf er nicht.
 */
export const PROTOKOLL_HOECHSTENS = 500_000;

/** «20 000» statt «20000»; vierstellige Zahlen bleiben zusammen. */
function gegliedert(zahl: number): string {
	return zahl < 10_000 ? String(zahl) : String(zahl).replace(/\B(?=(\d{3})+$)/g, ' ');
}

/** Derselbe Satz am Feld im Browser und als Absage des Servers. */
export function satzZuLang(was: string, hoechstens: number, laenge: number): string {
	return `${was} ist länger als ${gegliedert(hoechstens)} Zeichen (${gegliedert(laenge)}).`;
}

/** Sagt ab, wenn der Text zu lang ist; `was` beginnt den Satz («Der Inhalt»). */
export function verlangeHoechstens(
	text: string | null | undefined,
	hoechstens: number,
	was: string,
	feld: string,
	ausweg = ''
): void {
	const laenge = zeichenzahl(text ?? '');
	if (laenge <= hoechstens) return;
	throw new FachlicherFehler(
		'zu_lang',
		satzZuLang(was, hoechstens, laenge) + (ausweg ? ` ${ausweg}` : ''),
		feld
	);
}

const ALS_UNTERLAGE = 'Kürzen Sie ihn, und legen Sie den vollen Text als Unterlage bei.';

/** Titel, Antragswortlaut, Inhalt und Kurzfassung eines Traktandums oder Geschäfts. */
export function pruefeAntragstexte(t: {
	titel: string;
	antragswortlaut?: string | null;
	inhalt?: string | null;
	kurzfassung?: string | null;
}): void {
	verlangeHoechstens(t.titel, TITEL_HOECHSTENS, 'Der Titel', 'titel');
	verlangeHoechstens(
		t.antragswortlaut,
		WORTLAUT_HOECHSTENS,
		'Der Antragswortlaut',
		'antragswortlaut',
		ALS_UNTERLAGE
	);
	verlangeHoechstens(t.inhalt, INHALT_HOECHSTENS, 'Der Inhalt', 'inhalt', ALS_UNTERLAGE);
	verlangeHoechstens(t.kurzfassung, KURZFASSUNG_HOECHSTENS, 'Die Kurzfassung', 'kurzfassung');
}
