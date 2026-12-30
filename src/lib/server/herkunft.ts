/**
 * Die Adresse, unter der die Anwendung von aussen erreichbar ist (Audit B-15).
 *
 * `ORIGIN` ist dieselbe Variable, die adapter-node auswertet — es gibt also
 * genau einen Schalter und nicht zwei. Ausgewertet wird sie hier **zusätzlich in
 * der Anwendung selbst**, weil adapter-node sie nur im gebauten Stand liest.
 * Im Betrieb ist sie Pflicht (`src/env.ts`); fehlen darf sie nur am
 * Entwicklungsserver, und dort fällt die Herkunft auf die Anfrage zurück.
 *
 * Die Entscheidung selbst steht rein in `#lib/domain/herkunft.js` (AD-1); hier wird
 * nur gelesen.
 */
import { ORIGIN } from '$app/env/private';
import { oeffentlicheHerkunft } from '#lib/domain/herkunft.js';

export function herkunft(url: URL): string {
	return oeffentlicheHerkunft(ORIGIN, url.origin);
}

/**
 * Die feste Adresse allein — für Wege ohne Anfrage.
 *
 * Der Zeitgeber schreibt Links in Mails und hat kein `url`, aus dem sich eine
 * Herkunft ableiten liesse. Ohne feste Angabe gibt es hier deshalb keinen
 * Rückfall, sondern `null`: Ein geratener Absender in einer Mail wäre schlimmer
 * als ein fehlender Link.
 *
 * **Denselben Schalter lesen, nicht einen zweiten anlegen** (Code-Review
 * 02.09.2026). Die erste Fassung des Erinnerungslaufs las `process.env.ORIGIN`
 * direkt und normalisierte den Schrägstrich selbst nach. Wo `ORIGIN` nur über
 * eine von Vite geladene `.env` ankommt und nicht als echte Umgebungsvariable,
 * hätten QR-Codes die richtige Adresse getragen und die Erinnerung keine.
 */
export function festeHerkunft(): string | null {
	const fest = (ORIGIN ?? '').trim();
	return fest === '' ? null : oeffentlicheHerkunft(fest, '');
}
