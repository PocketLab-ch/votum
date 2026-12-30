import { error } from '@sveltejs/kit';
import { holeVersammlungstag } from '#lib/server/versammlungstag.js';
import { holeAbendhaeuser } from '#lib/server/uebersicht.js';
import { anmeldungAmStrom } from '#lib/server/auth.js';
import { merke, oeffneStrom, type Stromnachricht } from '#lib/server/ereignisstrom.js';
import { ermittleStand } from '#lib/server/versammlungsstand.js';
import type { RequestHandler } from './$types';

/**
 * Der Ereignisstrom des gemeinsamen Abends (Auftraggeber, 23.08.2026).
 *
 * «Was nicht brauchbar ist, sind 5 Bildschirme für Präsentationen. Ein
 * gemeinsamer Abend hat auch einen gemeinsamen Bildschirm.»
 *
 * **Warum ein gebündelter Strom und nicht mehrere Verbindungen.** Der
 * naheliegende Weg wäre, im Browser je Haus ein `EventSource` zu öffnen. Über
 * HTTP/1.1 sind aber sechs Verbindungen je Herkunft das Limit — bei sechs
 * Häusern bliebe keine für die Seite selbst übrig, und der Monitor stünde
 * still, sobald jemand darauf klickt. Ein Strom trägt alle Häuser.
 *
 * **Ein Beitrag, alle Häuser.** Die Gegenseite bekommt bei jeder Änderung den
 * vollen Satz und muss nichts zusammenführen. Ein Teilbeitrag («Haus 3 hat sich
 * geändert») zwänge sie, den Rest im Gedächtnis zu halten — und ein Monitor,
 * der stundenlang läuft, hätte dann irgendwann einen Stand, den niemand mehr
 * nachvollziehen kann.
 */
export const GET: RequestHandler = async ({ cookies, locals, params }) => {
	if (!locals.benutzer) error(401, 'Nicht angemeldet');
	const operatorId = locals.benutzer.operatorId;

	const tag = await holeVersammlungstag(operatorId, params.id);
	if (!tag) error(404, 'Gemeinsame Versammlung nicht gefunden');

	const haeuser = await holeAbendhaeuser(operatorId, params.id);

	return oeffneStrom({
		...anmeldungAmStrom(cookies, locals.benutzer),
		beginne: async (strom) => {
			const staende = new Map<string, Stromnachricht>();
			const schicke = () =>
				strom.schicke({
					haeuser: haeuser.map((h) => ({
						meetingId: h.versammlungId,
						gemeinschaft: h.name,
						stand: staende.get(h.versammlungId) ?? null
					}))
				});

			// Der erste Beitrag ist der volle Satz — sonst bliebe der Monitor leer,
			// bis sich zufällig etwas ändert.
			for (const h of haeuser) {
				// Bei vielen Häusern sind das viele Abfragen; ist die Verbindung
				// schon wieder zu, braucht sie niemand mehr.
				if (!strom.offen) return;
				const stand = await ermittleStand(operatorId, h.versammlungId);
				if (stand) {
					staende.set(h.versammlungId, stand);
					merke(h.versammlungId, stand);
				}
			}
			schicke();

			for (const h of haeuser) {
				strom.hoere(h.versammlungId, (nachricht) => {
					staende.set(h.versammlungId, nachricht);
					schicke();
				});
			}
		}
	});
};
