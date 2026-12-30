/**
 * Was der Betrieb beim Hochfahren wissen soll, ohne dass der Dienst stehen bleibt.
 *
 * Aufgerufen aus `hooks.server.ts`, das beim Start einmal ausgewertet wird. Der
 * Bau wertet es auch aus und braucht den Hinweis nicht.
 */
import { building, dev } from '$app/env';
import { ORIGIN, VERSAMMLUNG_ADRESSKOPFZEILE } from '$app/env/private';
import { hinweisOhneAdresskopfzeile } from '#lib/domain/anmeldeschutz.js';

export function warneBeimStart(): void {
	if (building || dev) return;
	const hinweis = hinweisOhneAdresskopfzeile(ORIGIN, VERSAMMLUNG_ADRESSKOPFZEILE);
	if (hinweis) console.warn(hinweis);
}
