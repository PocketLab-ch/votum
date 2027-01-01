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
 * (Migrationen 210 und 212 bis 214), am Protokoll das Vierfache; wer eine ändert, ändert beide.
 */
import { FachlicherFehler } from './fehler';
import { zeichenzahl } from './zeichenzahl';

export const TITEL_HOECHSTENS = 300;
export const WORTLAUT_HOECHSTENS = 5_000;
export const INHALT_HOECHSTENS = 20_000;
export const KURZFASSUNG_HOECHSTENS = 600;
export const WEISUNGSBEMERKUNG_HOECHSTENS = 500;
/**
 * Für die Begründungen, die Votum ins Protokoll setzt: Neuabstimmung, Abbruch,
 * Stichentscheid und erfasste Stimme (Produktentscheid 31.12.2026, Entscheid 0104).
 * Die übrigen getippten Gründe einer Versammlung haben dieselbe Grenze (`pruefeGrund`).
 */
export const BEGRUENDUNG_HOECHSTENS = 500;
/** Der Name beim Stichentscheid, wie bei Vorsitz und Protokollführung (Migration 214). */
export const STICHENTSCHEID_NAME_HOECHSTENS = 120;

/**
 * Mehr Akzente als so viele trägt kein Buchstabe. Unicode selbst hält für jede
 * Schrift 30 hintereinander für genug (UAX 15, «Stream-Safe Text Format»).
 */
const AKZENTE_HOECHSTENS = 30;
const AKZENTFOLGE = new RegExp(`\\p{M}{${AKZENTE_HOECHSTENS + 1}}`, 'u');

/**
 * Für den bearbeiteten Protokolltext. Die Tabelle lässt das Vierfache zu: Den
 * Entwurf setzt Votum selbst aus Notizen und Anträgen zusammen, und an einer
 * Schranke scheitern darf er nicht.
 */
export const PROTOKOLL_HOECHSTENS = 500_000;

/** «20 000» statt «20000»; vierstellige Zahlen bleiben zusammen. */
function gegliedert(zahl: number): string {
	// eslint-disable-next-line regexp/no-super-linear-move -- eine Zahl hat höchstens 17 Ziffern
	return zahl < 10_000 ? String(zahl) : String(zahl).replace(/\B(?=(\d{3})+$)/g, ' ');
}

/** Derselbe Satz am Feld im Browser und als Absage des Servers. */
export function satzZuLang(was: string, hoechstens: number, laenge: number, ausweg = ''): string {
	return `${was} ist länger als ${gegliedert(hoechstens)} Zeichen (${gegliedert(laenge)}).${ausweg ? ` ${ausweg}` : ''}`;
}

/**
 * Sagt ab, wenn an einem Buchstaben mehr Akzente stehen, als eine Schrift kennt.
 * Steht eine solche Folge schon im gespeicherten Text (`bestand`), geht er durch:
 * Sonst liesse sich auch jede andere Änderung daran nicht mehr speichern. Das
 * gibt nur das Protokoll mit, weil Votum seinen Entwurf selbst zusammensetzt; in
 * den übrigen Feldern steht getippter Text, und die Absage nennt den Ausweg.
 */
export function verlangeGewoehnlicheAkzente(
	text: string | null | undefined,
	was: string,
	feld: string,
	bestand = ''
): void {
	if (!AKZENTFOLGE.test(text ?? '') || AKZENTFOLGE.test(bestand)) return;
	throw new FachlicherFehler(
		'akzentfolge',
		`${was} enthält eine Folge von mehr als ${AKZENTE_HOECHSTENS} Akzenten an einem Buchstaben. ` +
			'Löschen Sie die Stelle und tippen Sie sie neu.',
		feld
	);
}

/** Sagt ab, wenn der Text zu lang ist oder Akzente häuft; `was` beginnt den Satz («Der Inhalt»). */
export function verlangeHoechstens(
	text: string | null | undefined,
	hoechstens: number,
	was: string,
	feld: string,
	ausweg = '',
	bestand = ''
): void {
	const laenge = zeichenzahl(text ?? '');
	if (laenge <= hoechstens) {
		verlangeGewoehnlicheAkzente(text, was, feld, bestand);
		return;
	}
	throw new FachlicherFehler(
		'zu_lang',
		satzZuLang(was, hoechstens, laenge, ausweg),
		feld
	);
}

/** Der Ausweg bei Antrag und Inhalt; am Feld derselbe wie in der Absage. */
export const ALS_UNTERLAGE = 'Kürzen Sie ihn, und legen Sie den vollen Text als Unterlage bei.';

export function pruefeBegruendung(text: string | null | undefined): void {
	verlangeHoechstens(text?.trim(), BEGRUENDUNG_HOECHSTENS, 'Die Begründung', 'begruendung');
}

/**
 * Für die getippten Gründe und Vermerke einer Versammlung, die im Protokoll, im Verlauf
 * oder im Abschlusspaket stehen (Migration 213). Der Grund zu Freigaberücknahme,
 * Betriebsart und Reglementsprüfung steht nur im Verlauf; dort gibt es keinen `CHECK`.
 */
export function pruefeGrund(text: string | null | undefined, was = 'Der Grund', feld = 'grund'): void {
	verlangeHoechstens(text?.trim(), BEGRUENDUNG_HOECHSTENS, was, feld);
}

/**
 * Ein Text ohne die Zeichen, die am Ende stehen und zu `schluss` passen.
 *
 * Von hinten gelesen statt mit einem Ausdruck gesucht: Dessen Dauer wächst mit
 * dem Quadrat der Länge, wenn solche Zeichen mitten im Text in langer Folge
 * stehen.
 */
export function ohneSchluss(text: string, schluss: RegExp): string {
	let ende = text.length;
	while (ende > 0 && schluss.test(text[ende - 1])) ende--;
	return text.slice(0, ende);
}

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
