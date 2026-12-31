import { error, fail } from '@sveltejs/kit';
import { BESTAETIGUNG_MINUTEN } from '#lib/domain/bestaetigung.js';
import { SITZUNGS_COOKIE } from '#lib/server/auth.js';
import { bestaetigeMitKennwort, holeBestaetigungslage, verlangeBestaetigung } from '#lib/server/bestaetigung.js';
import { FachlicherFehler } from '#lib/domain/fehler.js';
import { VERWALTUNG_VORBEHALTEN, darfStammdatenAendern } from '#lib/domain/rollen.js';
import { GEHEIMNIS_ERZEUGEN, GEHEIMNIS_VARIABLE, TresorFehler, tresorBereit } from '#lib/server/tresor.js';
import { GeraetecodeFehler } from '#lib/server/saalgeraet.js';
import {
	holeEigenesGeraet,
	holeGeraete,
	registriereGeraet,
	richteEigenesGeraetEin,
	widerrufeGeraet
} from '#lib/server/geraete.js';
import type { Actions, PageServerLoad } from './$types';

/**
 * Saalgeräte (18.09.2026).
 *
 * **Eine Seite für beide Rollen**, weil dieselbe Anwendung beides sein kann:
 * das Notebook, das im Saal steht, und die Stelle, die dorthin abgibt. Oben das
 * eigene Gerät, unten die Gegenstellen.
 *
 * **Der Verwaltung vorbehalten, auch das Lesen** — dieselbe Überlegung wie bei
 * den äusseren Diensten: Hier steht, wohin eine ganze Versammlung samt
 * Eigentümerliste gehen darf.
 */
export const load: PageServerLoad = async ({ locals, cookies, url }) => {
	if (!locals.benutzer) error(401, 'Nicht angemeldet');
	if (!darfStammdatenAendern(locals.benutzer.role)) error(403, VERWALTUNG_VORBEHALTEN);

	return {
		eigenes: await holeEigenesGeraet(),
		geraete: await holeGeraete(locals.benutzer.operatorId),
		bestaetigung: await holeBestaetigungslage(
			locals.benutzer,
			cookies.get(SITZUNGS_COOKIE),
			url.searchParams.get('bestaetigung')
		),
		/*
		 * Ohne Geheimnis in der Umgebung lässt sich der geheime Teil nicht ablegen.
		 * Die Seite sagt das **vor** dem Ausfüllen, nicht beim Speichern: Ein
		 * Formular, dessen Absenden an einer Voraussetzung scheitert, ist der Weg,
		 * Eingaben zu verlieren.
		 */
		tresor: { bereit: tresorBereit(), variable: GEHEIMNIS_VARIABLE, erzeugen: GEHEIMNIS_ERZEUGEN }
	};
};

function handelnderAus(benutzer: App.Locals['benutzer']) {
	return {
		operatorId: benutzer!.operatorId,
		userId: benutzer!.id,
		label: benutzer!.displayName
	};
}

export const actions: Actions = {
	ausweisen: async ({ request, locals, cookies }) => {
		if (!locals.benutzer) error(401, 'Nicht angemeldet');
		if (!darfStammdatenAendern(locals.benutzer.role)) error(403, VERWALTUNG_VORBEHALTEN);
		const formular = await request.formData();
		try {
			await bestaetigeMitKennwort(locals.benutzer, String(formular.get('eigenes') ?? ''), cookies.get(SITZUNGS_COOKIE));
			return { hinweis: `Bestätigt. Sie können jetzt ${BESTAETIGUNG_MINUTEN} Minuten lang Geräte eintragen.` };
		} catch (fehler) {
			if (fehler instanceof FachlicherFehler) return fail(400, { fehler: fehler.message, feld: fehler.feld });
			throw fehler;
		}
	},

	einrichten: async ({ locals, request }) => {
		if (!locals.benutzer) error(401, 'Nicht angemeldet');
		if (!darfStammdatenAendern(locals.benutzer.role)) error(403, VERWALTUNG_VORBEHALTEN);

		const formular = await request.formData();
		try {
			const eigenes = await richteEigenesGeraetEin(String(formular.get('name') ?? ''));
			return {
				hinweis: `Dieses Gerät heisst jetzt «${eigenes.name}». Übertragen Sie den Code auf die Stelle, die abgibt.`
			};
		} catch (fehler) {
			if (fehler instanceof TresorFehler) {
				return fail(400, { fehler: fehler.message, feld: 'name' });
			}
			if (fehler instanceof FachlicherFehler) {
				return fail(400, { fehler: fehler.message, feld: fehler.feld });
			}
			throw fehler;
		}
	},

	/** Mit Bestätigung (Entscheid 0109): Der Eintrag bestimmt, wohin eine Versammlung gehen kann. */
	eintragen: async ({ locals, request, cookies }) => {
		if (!locals.benutzer) error(401, 'Nicht angemeldet');
		if (!darfStammdatenAendern(locals.benutzer.role)) error(403, VERWALTUNG_VORBEHALTEN);

		const formular = await request.formData();
		try {
			await verlangeBestaetigung(locals.benutzer, cookies.get(SITZUNGS_COOKIE));
			const geraet = await registriereGeraet(
				handelnderAus(locals.benutzer),
				String(formular.get('name') ?? ''),
				String(formular.get('code') ?? '')
			);
			return {
				hinweis: `«${geraet.name}» ist eingetragen. Vergleichen Sie den Fingerabdruck mit dem auf dem Gerät, bevor Sie das erste Mal abgeben.`
			};
		} catch (fehler) {
			if (fehler instanceof GeraetecodeFehler) {
				return fail(400, { fehler: fehler.message, feld: 'code' });
			}
			if (fehler instanceof FachlicherFehler) {
				return fail(400, { fehler: fehler.message, feld: fehler.feld });
			}
			throw fehler;
		}
	},

	widerrufen: async ({ locals, request }) => {
		if (!locals.benutzer) error(401, 'Nicht angemeldet');
		if (!darfStammdatenAendern(locals.benutzer.role)) error(403, VERWALTUNG_VORBEHALTEN);

		const formular = await request.formData();
		try {
			await widerrufeGeraet(
				handelnderAus(locals.benutzer),
				String(formular.get('id') ?? ''),
				String(formular.get('grund') ?? '')
			);
			return { hinweis: 'Das Gerät ist widerrufen. An dieses Gerät wird nichts mehr abgegeben.' };
		} catch (fehler) {
			if (fehler instanceof FachlicherFehler) {
				return fail(400, { fehler: fehler.message, feld: fehler.feld });
			}
			throw fehler;
		}
	}
};
