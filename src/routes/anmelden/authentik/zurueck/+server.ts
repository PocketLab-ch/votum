import { redirect } from '@sveltejs/kit';
import { keksSicher } from '#lib/server/keks.js';
import { merkmalStimmt, sicheresZiel } from '#lib/domain/anmeldewege.js';
import { GERAETE_COOKIE, legeSitzungAn } from '#lib/server/auth.js';
import { setzeAnmeldekekse } from '#lib/server/anmeldekekse.js';
import {
	ERSTANMELDUNG_COOKIE,
	ERSTANMELDUNG_PFAD,
	ERSTANMELDUNG_SEKUNDEN,
	merkePerson
} from '#lib/server/erstanmeldung.js';
import {
	findeBenutzer,
	holePerson,
	OIDC_KEKSPFAD,
	PRUEFER_COOKIE,
	ZIEL_COOKIE,
	ZUSTAND_COOKIE
} from '#lib/server/authentik.js';
import type { RequestHandler } from './$types';
import { herkunft } from '#lib/server/herkunft.js';

/**
 * Der Rückweg von Authentik.
 *
 * Reihenfolge der Prüfungen ist Absicht: erst das Zustandsmerkmal, dann der
 * Code. Wer den Rückweg von aussen anstösst, kommt so nicht einmal bis zum
 * Tausch des Codes.
 */
export const GET: RequestHandler = async ({ cookies, url }) => {
	const zustand = cookies.get(ZUSTAND_COOKIE);
	const pruefer = cookies.get(PRUEFER_COOKIE);
	const ziel = sicheresZiel(cookies.get(ZIEL_COOKIE));

	// Die Merkmale gehören zu genau einem Anlauf und werden sofort weggeräumt —
	// auch wenn es schiefgeht, damit ein zweiter Versuch nicht auf einem alten
	// Prüfer aufsetzt.
	for (const k of [ZUSTAND_COOKIE, PRUEFER_COOKIE, ZIEL_COOKIE]) {
		cookies.delete(k, { path: OIDC_KEKSPFAD, secure: keksSicher() });
	}

	if (url.searchParams.get('error')) {
		// Authentik hat abgelehnt — etwa weil die Person keine Berechtigung hat.
		redirect(303, '/anmelden?fehler=abgelehnt');
	}

	if (!merkmalStimmt(zustand, url.searchParams.get('state'))) {
		redirect(303, '/anmelden?fehler=merkmal');
	}

	const code = url.searchParams.get('code');
	if (!code || !pruefer) redirect(303, '/anmelden?fehler=unvollstaendig');

	let person;
	let benutzer;
	try {
		person = await holePerson(code, pruefer, `${herkunft(url)}/anmelden/authentik/zurueck`);
		benutzer = await findeBenutzer(person, null);
	} catch {
		redirect(303, '/anmelden?fehler=nicht_erreichbar');
	}

	// Kein Konto wird angelegt: Wer sich bei Authentik anmelden kann, ist damit
	// noch nicht berechtigt, eine Versammlung zu führen. Ohne verknüpftes Konto
	// geht es zum Einmalcode, und zwar für alle gleich, ob es ein Konto gibt oder nicht.
	if (!benutzer) {
		cookies.set(ERSTANMELDUNG_COOKIE, merkePerson(person, ziel), {
			path: ERSTANMELDUNG_PFAD,
			httpOnly: true,
			sameSite: 'lax',
			secure: keksSicher(),
			maxAge: ERSTANMELDUNG_SEKUNDEN
		});
		redirect(303, '/anmelden/erste');
	}

	const sitzung = await legeSitzungAn(benutzer, Date.now(), cookies.get(GERAETE_COOKIE) ?? null);
	if (!sitzung) redirect(303, '/anmelden?fehler=erste_abgelaufen');
	setzeAnmeldekekse(cookies, sitzung);

	redirect(303, ziel);
};
