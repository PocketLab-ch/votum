import { error } from '@sveltejs/kit';
import { holeSiegel, oeffnePaket } from '#lib/server/siegel.js';
import { holeVersammlung } from '#lib/server/versammlungen.js';
import { schreibeVerlauf } from '#lib/server/audit.js';
import { alsBetreiber } from '#lib/server/db.js';
import { EREIGNISARTEN, ereignis } from '#lib/domain/verlauf.js';
import type { RequestHandler } from './$types';

/**
 * Das Abschlusspaket zum Herunterladen (FR-51).
 *
 * Es liegt unter seiner Prüfsumme in der Ablage und wird unverändert
 * ausgeliefert — jedes Neuerzeugen ergäbe andere Bytes und damit ein anderes
 * Siegel.
 *
 * **Ein POST und kein Verweis, und kein Paket ohne Eintrag** (Entscheid 0111), wie beim
 * einzelnen Stimmnachweis: Das Paket trägt alle Blätter mit Namen. Der Eintrag steht vor
 * der Auslieferung und bezeugt, dass das Paket abgeschickt wurde, nicht, dass es ankam.
 */
export const POST: RequestHandler = async ({ locals, params }) => {
	if (!locals.benutzer) error(401, 'Nicht angemeldet');

	const versammlung = await holeVersammlung(locals.benutzer.operatorId, params.id);
	if (!versammlung) error(404, 'Versammlung nicht gefunden');

	const siegel = await holeSiegel(locals.benutzer.operatorId, params.id);
	if (!siegel) error(404, 'Diese Versammlung ist noch nicht versiegelt.');

	// Zuerst öffnen: Fehlt die Datei in der Ablage, stünde sonst ein Eintrag ohne Paket da.
	const { strom, groesse } = await oeffnePaket(siegel);

	const { operatorId, id: userId, displayName: label } = locals.benutzer;
	try {
		await alsBetreiber(operatorId, (tx) =>
			schreibeVerlauf(
				tx,
				{ operatorId, userId, label },
				ereignis(EREIGNISARTEN.abschlusspaketHeruntergeladen, { art: 'meeting', id: params.id }, {
					pruefsumme: siegel.paketPruefsumme
				})
			)
		);
	} catch (fehler) {
		// Den Strom schliessen, sonst bliebe die Datei offen; gemeldet wird der erste Fehler.
		await strom.cancel().catch(() => {});
		throw fehler;
	}

	return new Response(strom, {
		headers: {
			'content-length': String(groesse),
			'content-type': 'application/zip',
			'content-disposition': `attachment; filename="Abschlusspaket-${versammlung.datum}.zip"`,
			/*
			 * **`no-store` und nicht «unveränderlich»** (FP-2, Produktentscheid
			 * 12.11.2026). Das Paket ist zwar unverändert, doch es trägt
			 * Stimmberechtigtenstand, Anwesenheit, Vollmachten und Nachweise. Auf
			 * einem geteilten Gerät im Saal bliebe es nach dem Abmelden bis zu
			 * einem Jahr im Browser. Der Zwischenspeicher hat hier keinen Nutzen:
			 * Das Paket wird heruntergeladen, nicht in einer Seite angezeigt.
			 */
			'cache-control': 'private, no-store'
		}
	});
};
