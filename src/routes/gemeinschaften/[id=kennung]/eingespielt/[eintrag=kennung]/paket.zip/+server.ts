import { istKalendertag } from '#lib/domain/datum.js';
import { error } from '@sveltejs/kit';
import { holeEingespielte1, oeffnePaketdatei } from '#lib/server/einspielen.js';
import { FachlicherFehler } from '#lib/domain/gemeinschaft.js';
import type { RequestHandler } from './$types';

/**
 * Das aufgenommene Paket herunterladen — unverändert.
 *
 * Genau dieselben Bytes, die eingespielt wurden. Wer prüfen will, ob hier
 * dasselbe liegt wie damals im Saal, lädt es und rechnet auf der Prüfseite nach.
 * Ohne diesen Weg wäre die Aufnahme eine Einbahnstrasse — und ein Nachweis, den
 * man nicht herausgeben kann, ist im Streitfall keiner.
 */
export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.benutzer) error(401, 'Nicht angemeldet');

	const eintrag = await holeEingespielte1(locals.benutzer.operatorId, params.eintrag);
	if (!eintrag || eintrag.stwegId !== params.id) error(404, 'Nicht gefunden');

	let datei: Awaited<ReturnType<typeof oeffnePaketdatei>>;
	try {
		datei = await oeffnePaketdatei(locals.benutzer.operatorId, params.eintrag);
	} catch (fehler) {
		// Die Prüfsumme stimmt nicht mehr: Das ist kein Fehler der Anfrage,
		// sondern ein Befund über die Ablage — und er gehört gesagt, nicht als
		// leerer Download getarnt.
		if (fehler instanceof FachlicherFehler) error(409, fehler.message);
		throw fehler;
	}
	if (!datei) error(404, 'Nicht gefunden');

	const datum = String(eintrag.manifest.versammlung?.datum);
	const name = istKalendertag(datum) ? `Abschlusspaket-${datum}.zip` : 'Abschlusspaket.zip';
	return new Response(datei.strom, {
		headers: {
			'content-length': String(datei.groesse),
			'content-type': 'application/zip',
			'content-disposition': `attachment; filename="${name}"`,
			'cache-control': 'no-store'
		}
	});
};
