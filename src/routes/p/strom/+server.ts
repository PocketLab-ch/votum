import { error } from '@sveltejs/kit';
import { merkmalPruefwert } from '#lib/server/auth.js';
import { oeffneVersammlungsstrom } from '#lib/server/versammlungsstand.js';
import { loeseAnzeigecodeAuf } from '#lib/server/versammlungen.js';
import { leseAnzeigeKeks } from '#lib/server/anzeigesitzung.js';
import type { RequestHandler } from './$types';

/**
 * Der Ereignisstrom für die Leinwand.
 *
 * Dieselbe Quelle wie für die Steuerungssicht, aber über den Anzeigecode
 * berechtigt statt über eine Anmeldung: Der Beamer ist niemand, der sich
 * anmeldet. Was fliesst, sind Zahlen und Zustände (AD-11).
 *
 * NFR-3: Bricht die Verbindung ab, verbindet der Browser von selbst neu, und
 * der erste Beitrag ist wieder der volle Stand — die Leinwand stellt sich damit
 * selbsttätig richtig.
 */
export const GET: RequestHandler = async ({ cookies }) => {
	const code = leseAnzeigeKeks(cookies);
	if (!code) error(401, 'Kein Code für die Leinwand');

	const befund = await loeseAnzeigecodeAuf(code);
	if (!befund.gueltig) error(401, befund.grund ?? 'Der Code gilt nicht');

	const operatorId = befund.operatorId as string;
	const meetingId = befund.meetingId as string;

	return oeffneVersammlungsstrom(operatorId, meetingId, {
		inhaber: `leinwand:${merkmalPruefwert(code)}`,
		// Der Code gehört nicht einem Gerät, sondern allen Wänden im Saal.
		hoechstens: 50,
		// Erneuert die Sitzungsleitung den Code, endet auch die offene Verbindung
		// (A3, Sicherheitsdurchgang 09.10.2026).
		gilt: async () => {
			const jetzt = await loeseAnzeigecodeAuf(code, { zaehlen: false });
			return jetzt.gueltig && jetzt.meetingId === meetingId;
		}
	});
};
