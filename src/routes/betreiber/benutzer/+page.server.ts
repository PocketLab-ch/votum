import { error, fail, type Cookies } from '@sveltejs/kit';
import { FachlicherFehler } from '#lib/domain/gemeinschaft.js';
import {
	ROLLEN,
	VERWALTUNG_VORBEHALTEN,
	darfStammdatenAendern,
	rolleInWorten,
	type Rolle
} from '#lib/domain/rollen.js';
import { MINDESTLAENGE } from '#lib/domain/kennwort.js';
import { datumLang, tagVon } from '#lib/domain/datum.js';
import { text } from '#lib/server/formular.js';
import {
	aendereRolle,
	holeKonten,
	legeKontoAn,
	setzeAngaben,
	setzeAusserDienst,
	setzeKennwort,
	setzeVerknuepfungsfenster,
	loeseVerknuepfung
} from '#lib/server/benutzer.js';
import { istEingerichtet } from '#lib/server/authentik.js';
import { SITZUNGS_COOKIE } from '#lib/server/auth.js';
import { bestaetigeMitKennwort, holeBestaetigung, holeBestaetigungslage, verlangeBestaetigung } from '#lib/server/bestaetigung.js';
import { BESTAETIGUNG_MINUTEN } from '#lib/domain/bestaetigung.js';
import type { Actions, PageServerLoad } from './$types';

/**
 * Konten führen (13.08.2026).
 *
 * Unter `/betreiber`, also im Verwaltungsbereich — der Rollenwächter in
 * `hooks.server.ts` schützt damit jede **Änderung** hier, ohne dass diese Datei
 * etwas dafür tun muss.
 *
 * **Das Lesen aber nicht**, und das ist hier zu wenig. Die allgemeine Regel
 * lautet: Lesen ist für beide Rollen offen, weil eine Sitzungsleitung ohne
 * Einsicht in die Stammdaten keine Versammlung führen könnte
 * (`domain/rollen.ts`). Eine Kontenliste ist aber keine Stammdatenliste — sie
 * sagt, wer überhaupt hereinkommt und mit welchen Rechten, samt der Angabe,
 * welches Konto gerade angemeldet ist. Das ist eine Auskunft über die
 * Zugangswege selbst, und die geht nur die Verwaltung an.
 *
 * Gefunden im Durchlauf vom 13.08.2026: Die Sitzungsleitung sah die ganze
 * Liste. Ändern konnte sie nichts — aber lesen genügt hier schon.
 *
 * **Was Zugang gibt, verlangt eine Bestätigung** (Entscheid 0103): Konto anlegen,
 * Kennwort setzen, Rolle oder Adresse ändern, erste Anmeldung öffnen, wieder in
 * Dienst stellen. Frei bleibt, was Zugang nimmt; ausser Dienst stellen soll
 * sofort gehen. Jede Aktion prüft es selbst, die Seite zeigt es nur an.
 */
export const load: PageServerLoad = async ({ locals, cookies, url }) => {
	if (!locals.benutzer) error(401, 'Nicht angemeldet');
	if (!darfStammdatenAendern(locals.benutzer.role)) error(403, VERWALTUNG_VORBEHALTEN);
	const konten = await holeKonten(locals.benutzer.operatorId);
	return {
		konten,
		bestaetigung: await holeBestaetigungslage(
			locals.benutzer,
			cookies.get(SITZUNGS_COOKIE),
			url.searchParams.get('bestaetigung')
		),
		eigenesKonto: locals.benutzer.id,
		rollen: ROLLEN.map((r) => ({ wert: r, name: rolleInWorten(r) })),
		mindestlaenge: MINDESTLAENGE,
		authentikEingerichtet: istEingerichtet()
	};
};

function handelnder(locals: App.Locals) {
	if (!locals.benutzer) error(401, 'Nicht angemeldet');
	return {
		operatorId: locals.benutzer.operatorId,
		userId: locals.benutzer.id,
		label: locals.benutzer.displayName
	};
}

/** Sagt ab, wenn diese Sitzung nicht bestätigt ist; der erste Schritt jeder Aktion, die Zugang gibt. */
async function bestaetigt({ locals, cookies }: { locals: App.Locals; cookies: Cookies }): Promise<void> {
	if (!locals.benutzer) error(401, 'Nicht angemeldet');
	await verlangeBestaetigung(locals.benutzer, cookies.get(SITZUNGS_COOKIE));
}

/** Ein fachlicher Fehler wird zur Meldung am Feld, nicht zu einem Absturz. */
async function versuche<T>(
	fn: () => Promise<T>,
	erfolg: (wert: T) => {
		hinweis: string;
		/** Der Einmalcode für die erste Anmeldung; er erscheint nur in dieser einen Antwort. */
		einmalcode?: { code: string; username: string; offenBis: string } | null;
	}
) {
	try {
		return erfolg(await fn());
	} catch (fehler) {
		if (fehler instanceof FachlicherFehler) {
			return fail(400, { fehler: { nachricht: fehler.message, feld: fehler.feld } });
		}
		throw fehler;
	}
}

export const actions: Actions = {
	/** Nicht «bestaetigen»: So heisst im Haus der Einlass, und `papiereingang.test.ts` sucht danach. */
	ausweisen: async ({ request, locals, cookies }) => {
		if (!locals.benutzer) error(401, 'Nicht angemeldet');
		const benutzer = locals.benutzer;
		const d = await request.formData();
		return versuche(
			() => bestaetigeMitKennwort(benutzer, String(d.get('eigenes') ?? ''), cookies.get(SITZUNGS_COOKIE)),
			() => ({ hinweis: `Bestätigt. Sie können Konten jetzt ${BESTAETIGUNG_MINUTEN} Minuten lang ändern.` })
		);
	},

	anlegen: async ({ request, locals, cookies }) => {
		const d = await request.formData();
		return versuche(
			async () => {
				await bestaetigt({ locals, cookies });
				return legeKontoAn(handelnder(locals), {
					username: text(d.get('username')),
					displayName: text(d.get('displayName')),
					email: text(d.get('email')),
					rolle: text(d.get('rolle')) as Rolle,
					kennwort: String(d.get('kennwort') ?? ''),
					wiederholung: String(d.get('wiederholung') ?? '')
				});
			},
			(konto) => ({
				hinweis: `Konto «${konto.username}» ist angelegt.`,
				einmalcode:
					istEingerichtet() && konto.einmalcode && konto.verknuepfungOffenBis
						? {
								code: konto.einmalcode,
								username: konto.username,
								offenBis: konto.verknuepfungOffenBis
							}
						: null
			})
		);
	},

	kennwort: async ({ request, locals, cookies }) => {
		const d = await request.formData();
		return versuche(
			async () => {
				await bestaetigt({ locals, cookies });
				return setzeKennwort(
					handelnder(locals),
					text(d.get('konto')),
					String(d.get('kennwort') ?? ''),
					String(d.get('wiederholung') ?? '')
				);
			},
			({ entwertet }) => ({
				hinweis:
					'Das Kennwort ist gesetzt.' +
					(entwertet > 0
						? ` ${entwertet} angemeldete ${entwertet === 1 ? 'Sitzung wurde' : 'Sitzungen wurden'} beendet.`
						: '')
			})
		);
	},

	rolle: async ({ request, locals, cookies }) => {
		const d = await request.formData();
		return versuche(
			async () => {
				await bestaetigt({ locals, cookies });
				return aendereRolle(handelnder(locals), text(d.get('konto')), text(d.get('rolle')) as Rolle);
			},
			() => ({ hinweis: 'Die Rolle ist geändert.' })
		);
	},

	angaben: async ({ request, locals, cookies }) => {
		if (!locals.benutzer) error(401, 'Nicht angemeldet');
		const bis = await holeBestaetigung(locals.benutzer, cookies.get(SITZUNGS_COOKIE));
		const d = await request.formData();
		return versuche(
			() =>
				setzeAngaben(
					handelnder(locals),
					text(d.get('konto')),
					text(d.get('displayName')),
					text(d.get('email')),
					bis !== null
				),
			() => ({ hinweis: 'Name und Adresse sind gespeichert.' })
		);
	},

	/**
	 * Öffnet oder schliesst das Fenster für die Erstverknüpfung.
	 *
	 * **Der Hinweis nennt das Datum und nicht «erledigt».** Wer ein Fenster
	 * öffnet, muss jemandem sagen können, bis wann er sich anmelden soll; eine
	 * Meldung ohne die Frist zwänge dazu, sie in der Liste nachzuschlagen.
	 */
	verknuepfung: async ({ request, locals, cookies }) => {
		const d = await request.formData();
		const offen = text(d.get('offen')) === 'ja';
		return versuche(
			async () => {
				if (offen) await bestaetigt({ locals, cookies });
				return setzeVerknuepfungsfenster(handelnder(locals), text(d.get('konto')), offen);
			},
			({ offenBis, einmalcode, username }) => ({
				hinweis: offenBis
					? `Die erste Anmeldung über Authentik steht bis zum ${datumLang(tagVon(offenBis))} offen.`
					: 'Die Erstverknüpfung ist geschlossen.',
				einmalcode: offenBis && einmalcode ? { code: einmalcode, username, offenBis } : null
			})
		);
	},

	/**
	 * Löst die Verknüpfung eines fremden oder des eigenen Kontos.
	 *
	 * **Die eigene Sitzung wird hier NICHT geschont**, anders als auf «Mein
	 * Konto». Wer von der Kontenliste aus löst, handelt als Verwaltung an einem
	 * Konto — im Zweifel, weil die Identität dahinter nicht mehr stimmt. Dass
	 * dabei auch die eigene Anmeldung endet, wenn es das eigene Konto ist, ist die
	 * sichere Richtung; der schonende Weg steht unter «Mein Konto» offen.
	 */
	loesen: async ({ request, locals }) => {
		const d = await request.formData();
		return versuche(
			() => loeseVerknuepfung(handelnder(locals), text(d.get('konto'))),
			({ entwertet }) => ({
				hinweis:
					'Die Verknüpfung mit Authentik ist gelöst.' +
					(entwertet > 0
						? ` ${entwertet} angemeldete ${entwertet === 1 ? 'Sitzung wurde' : 'Sitzungen wurden'} beendet.`
						: '')
			})
		);
	},

	dienst: async ({ request, locals, cookies }) => {
		const d = await request.formData();
		const ausserDienst = text(d.get('ausserDienst')) === 'ja';
		return versuche(
			async () => {
				if (!ausserDienst) await bestaetigt({ locals, cookies });
				return setzeAusserDienst(handelnder(locals), text(d.get('konto')), ausserDienst);
			},
			({ entwertet }) => ({
				hinweis: ausserDienst
					? 'Das Konto steht ausser Dienst.' +
						(entwertet > 0 ? ` ${entwertet} angemeldete Sitzung${entwertet === 1 ? '' : 'en'} beendet.` : '')
					: 'Das Konto ist wieder in Dienst.'
			})
		);
	}
};
