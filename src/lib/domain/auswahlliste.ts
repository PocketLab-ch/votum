import { FachlicherFehler } from './fehler.js';

/**
 * Wie viele Parteien eine Auswahl aus einem Formular höchstens nennt, je
 * Versammlung. Gerechnet wird mit Sälen bis 200 Parteien; wer darüber liegt,
 * hakt in zwei Durchgängen ab.
 */
export const HOECHSTE_AUSWAHL = 500;

/** Dasselbe über alle Häuser eines gemeinsamen Abends, vor dem Aufteilen. */
export const HOECHSTE_AUSWAHL_ABEND = 5_000;

/**
 * Eine Auswahl von Kennungen ohne Doppelte und mit Obergrenze.
 *
 * Jede Kennung kostet ihre Abfragen in **einer** Transaktion, und so lange
 * hält sie eine Verbindung aus dem Vorrat der ganzen Anwendung. Gezählt wird
 * vor dem Zusammenlegen: Eine Liste mit tausend gleichen Einträgen kommt aus
 * keiner Maske.
 */
export function begrenzteAuswahl(kennungen: string[], feld: string, hoechstens = HOECHSTE_AUSWAHL): string[] {
	if (kennungen.length > hoechstens) {
		throw new FachlicherFehler(
			'zu_viele',
			`Höchstens ${hoechstens} auf einmal. Gewählt waren ${kennungen.length}.`,
			feld
		);
	}
	return [...new Set(kennungen)];
}

/**
 * Die Häkchen, die jemand neu gesetzt hat: ohne die, mit denen die Seite geladen
 * wurde. Eine Liste kann lange offen stehen; ein altes Häkchen sagt dann nichts
 * über jetzt, und für die Anwesenheit hiesse es «eben selbst eingetroffen».
 */
export function neuAngekreuzt(gewaehlt: readonly string[], vorher: readonly string[]): string[] {
	const schon = new Set(vorher);
	return gewaehlt.filter((k) => !schon.has(k));
}
