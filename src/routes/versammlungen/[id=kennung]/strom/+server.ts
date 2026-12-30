import { error } from '@sveltejs/kit';
import { anmeldungAmStrom } from '#lib/server/auth.js';
import { oeffneVersammlungsstrom } from '#lib/server/versammlungsstand.js';
import { holeVersammlung } from '#lib/server/versammlungen.js';
import type { RequestHandler } from './$types';

/**
 * Der Ereignisstrom als Server-Sent-Events.
 *
 * Kein WebSocket: Der Fluss geht nur in eine Richtung, SSE kommt ohne
 * Zusatzbibliothek aus und überlebt einen Verbindungsabbruch von selbst — der
 * Browser verbindet neu, und der erste Beitrag ist wieder der volle Stand.
 * Genau das braucht ein Notebook im Saal-WLAN.
 *
 * Übertragen werden ausschliesslich Zahlen und Zustände (AD-11). Wer die
 * Adresse kennt, erfährt, wie viele anwesend sind — nicht, wer.
 */
export const GET: RequestHandler = async ({ cookies, locals, params }) => {
	if (!locals.benutzer) error(401, 'Nicht angemeldet');

	const versammlung = await holeVersammlung(locals.benutzer.operatorId, params.id);
	if (!versammlung) error(404, 'Versammlung nicht gefunden');

	return oeffneVersammlungsstrom(locals.benutzer.operatorId, params.id, anmeldungAmStrom(cookies, locals.benutzer));
};
