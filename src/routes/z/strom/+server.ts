import { error } from '@sveltejs/kit';
import { merkmalPruefwert } from '#lib/server/auth.js';
import { oeffneVersammlungsstrom } from '#lib/server/versammlungsstand.js';
import { leseKeks, loeseSitzungAuf } from '#lib/server/zugangssitzung.js';
import type { RequestHandler } from './$types';

/**
 * Der Ereignisstrom für das Telefon des Eigentümers.
 *
 * **Warum ein Strom und kein Takt.** Story 5.6 verlangt, dass die Frage innert
 * zwei Sekunden auf allen bestätigten Geräten steht. Ein Abfragetakt von vier
 * Sekunden verfehlt das, und ein Takt von zwei Sekunden erzeugt bei hundert
 * Telefonen dreissig Anfragen je Sekunde — mehr Last als hundert offene
 * Verbindungen, die still daliegen.
 *
 * Berechtigt über die Gerätesitzung, nicht über eine Anmeldung. Übertragen
 * werden Zahlen und Zustände (AD-11): Wer mitliest, erfährt, wie viele
 * abgestimmt haben — nie, wer wie.
 */
export const GET: RequestHandler = async ({ cookies }) => {
	const merkmal = leseKeks(cookies);
	if (!merkmal) error(401, 'Nicht angemeldet');

	const befund = await loeseSitzungAuf(merkmal);
	if (!befund.gueltig) error(401, befund.grund ?? 'Zugang gilt nicht');

	const operatorId = befund.operatorId as string;
	const meetingId = befund.meetingId as string;

	return oeffneVersammlungsstrom(operatorId, meetingId, {
		inhaber: `telefon:${merkmalPruefwert(merkmal)}`,
		hoechstens: 10,
		// Gibt die Sitzungsleitung den Zugang frei, endet auch die offene
		// Verbindung, nicht erst die nächste Formularaktion (20.08.2026).
		gilt: async () => (await loeseSitzungAuf(merkmal)).gueltig
	});
};
