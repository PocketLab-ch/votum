/**
 * Vor Schritten, die Zugang zu einem Konto geben, und vor dem Eintragen eines
 * Saalgeräts bestätigt die angemeldete Person sich noch einmal (Entscheide 0103, 0109).
 *
 * Eine Sitzung dauert bis zu zwölf Stunden, und ein Gerät steht auch einmal
 * offen da. Lesen und Versammlungen führen geht damit weiter; ein Konto anlegen
 * oder ein Kennwort setzen nur, wer sich eben ausgewiesen hat.
 */

import { FachlicherFehler } from './fehler';

/** So lange gilt eine Bestätigung. Sie verlängert sich nicht von selbst. */
export const BESTAETIGUNG_MINUTEN = 15;

/** Bis wann eine Bestätigung gilt, oder `null`, wenn es keine gültige gibt. */
export function bestaetigtBis(bestaetigtAm: Date | null, jetzt: Date): Date | null {
	if (!bestaetigtAm) return null;
	const bis = new Date(bestaetigtAm.getTime() + BESTAETIGUNG_MINUTEN * 60_000);
	return bis > jetzt ? bis : null;
}

/** Die Absage vor einem Schritt, der eine Bestätigung verlangt. */
export function nichtBestaetigt(): FachlicherFehler {
	return new FachlicherFehler(
		'nicht_bestaetigt',
		'Bestätigen Sie zuerst auf dieser Seite, dass Sie es sind. Geändert wurde nichts.',
		'bestaetigung'
	);
}

/** Was eine Seite zeigt, auf der bestätigt wird (`Bestaetigung.svelte`). */
export interface Bestaetigungslage {
	bis: string | null;
	minuten: number;
	mitKennwort: boolean;
	mitAuthentik: boolean;
	/** Wie die zentrale Anmeldung ausging, wenn sie eben zurückführt. */
	ausgang: string | null;
}

/** Die Seiten, auf denen bestätigt wird; die erste gilt, wenn keine genannt ist. */
export const BESTAETIGUNGSSEITEN = ['/betreiber/benutzer', '/betreiber/saalgeraete'] as const;

/** Wohin eine Bestätigung über den zentralen Dienst zurückführt, nie auf eine andere Seite. */
export function bestaetigungsziel(
	pfad: string | null | undefined,
	ausgang: 'gelungen' | 'gescheitert' | 'nicht_erreichbar'
): string {
	const seite = BESTAETIGUNGSSEITEN.find((s) => s === pfad) ?? BESTAETIGUNGSSEITEN[0];
	return `${seite}?bestaetigung=${ausgang}`;
}

/** Uhren zweier Rechner laufen nicht gleich; so viel Abweichung ist erlaubt. */
const UHRENSPIEL_MS = 60_000;

/**
 * Ob eine Anmeldung beim zentralen Dienst älter ist als das Abmelden an diesem Gerät.
 *
 * Nur die Untergrenze zählt: Geht die Uhr des Dienstes vor, soll niemand deswegen
 * draussen bleiben. Nennt er keinen Zeitpunkt, gilt die Anmeldung.
 */
export function vorDemAbmelden(angemeldetUm: Date | null | undefined, abgemeldetUm: number): boolean {
	return Boolean(angemeldetUm) && abgemeldetUm > 0 && angemeldetUm!.getTime() < abgemeldetUm - UHRENSPIEL_MS;
}

/**
 * Ob die Anmeldung beim zentralen Dienst für diese Bestätigung geschah.
 *
 * Massgebend ist der Zeitpunkt, den der Dienst selbst nennt: Er liegt nicht vor
 * dem Beginn der Bestätigung. Nennt er keinen, zählt sie nicht.
 */
export function frischAngemeldet(angemeldetUm: Date | null, begonnen: Date, jetzt: Date): boolean {
	if (!angemeldetUm) return false;
	const t = angemeldetUm.getTime();
	return t >= begonnen.getTime() - UHRENSPIEL_MS && t <= jetzt.getTime() + UHRENSPIEL_MS;
}
