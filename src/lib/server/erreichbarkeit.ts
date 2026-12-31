/**
 * Eine Erreichbarkeitsprüfung für alle, die gerade fragen.
 *
 * Der Rahmen fragt bei jedem Laden jeder Seite, ob die äusseren Dienste
 * antworten. Drei Zusagen, je Dienst:
 *
 *   - **Es läuft höchstens eine Prüfung.** Wer währenddessen fragt, bekommt ihre
 *     Antwort, statt selbst eine zu beginnen.
 *   - **Niemand wartet länger als `ERREICHBARKEIT_ZEITLIMIT_MS`.** Danach gilt der
 *     Dienst als nicht erreichbar, auch wenn die Prüfung noch läuft.
 *   - **Das Ergebnis wird gemerkt**, erreichbar länger als nicht erreichbar, damit
 *     ein wiederkehrendes Netz rasch auffällt.
 */
import { ERREICHBARKEIT_ZEITLIMIT_MS } from '#lib/domain/anmeldewege.js';

/**
 * So lange darf die Prüfung selbst dauern. Mehr als die Seite wartet: Antwortet ein
 * Dienst erst nach dem Zeitlimit, zählt es für die nächste Seite.
 */
export const PRUEFUNG_HOECHSTENS_MS = ERREICHBARKEIT_ZEITLIMIT_MS * 2;

const ERREICHBAR_MS = 60_000;
const NICHT_ERREICHBAR_MS = 15_000;

/**
 * So lange gilt eine Prüfung als laufend, die sich nie meldet. Ihre eigenen
 * Zeitgrenzen sind viel kürzer; das hier verhindert nur, dass ein Dienst bis zum
 * Neustart als nicht erreichbar gilt.
 */
const VERGESSEN_MS = 120_000;

export function erreichbarkeitsfrage(
	pruefe: (adresse: string) => Promise<boolean>
): (adresse?: string) => Promise<boolean> {
	const gemerkt = new Map<string, { wert: boolean; bis: number }>();
	const laufend = new Map<string, { antwort: Promise<boolean>; seit: number }>();

	return (adresse = '') => {
		const stand = gemerkt.get(adresse);
		if (stand && Date.now() < stand.bis) return Promise.resolve(stand.wert);
		const lauf = laufend.get(adresse);
		if (lauf && Date.now() - lauf.seit < VERGESSEN_MS) return lauf.antwort;

		const pruefung = pruefe(adresse).catch(() => false);
		let uhr: ReturnType<typeof setTimeout>;
		const zeitlimit = new Promise<boolean>((fertig) => {
			uhr = setTimeout(() => fertig(false), ERREICHBARKEIT_ZEITLIMIT_MS);
		});
		const merke = (wert: boolean) => {
			gemerkt.set(adresse, { wert, bis: Date.now() + (wert ? ERREICHBAR_MS : NICHT_ERREICHBAR_MS) });
			return wert;
		};
		const antwort = Promise.race([pruefung, zeitlimit]).then((wert) => {
			clearTimeout(uhr);
			return merke(wert);
		});
		const eintrag = { antwort, seit: Date.now() };
		laufend.set(adresse, eintrag);
		// Erst wenn die Prüfung selbst fertig ist, darf die nächste beginnen. Ihr
		// Ergebnis zählt auch nach dem Zeitlimit: Ein Dienst, der langsam antwortet,
		// ist erreichbar, und die nächste Seite soll das wissen.
		void Promise.all([pruefung, antwort]).then(([wert, gemeldet]) => {
			if (laufend.get(adresse) !== eintrag) return;
			laufend.delete(adresse);
			if (wert !== gemeldet) merke(wert);
		});
		return antwort;
	};
}
