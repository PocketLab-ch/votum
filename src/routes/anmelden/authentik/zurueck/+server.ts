import { redirect } from '@sveltejs/kit';
import { keksSicher } from '#lib/server/keks.js';
import { merkmalStimmt, sicheresZiel } from '#lib/domain/anmeldewege.js';
import { GERAETE_COOKIE, legeSitzungAn, SITZUNGS_COOKIE } from '#lib/server/auth.js';
import { bestaetigeMitAuthentik } from '#lib/server/bestaetigung.js';
import { bestaetigungsziel, vorDemAbmelden } from '#lib/domain/bestaetigung.js';
import { setzeAnmeldekekse } from '#lib/server/anmeldekekse.js';
import {
	ERSTANMELDUNG_COOKIE,
	ERSTANMELDUNG_PFAD,
	ERSTANMELDUNG_SEKUNDEN,
	merkePerson
} from '#lib/server/erstanmeldung.js';
import {
	ABGEMELDET_COOKIE,
	BESTAETIGUNG_COOKIE,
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
export const GET: RequestHandler = async ({ cookies, url, locals }) => {
	const zustand = cookies.get(ZUSTAND_COOKIE);
	const pruefer = cookies.get(PRUEFER_COOKIE);
	const ziel = sicheresZiel(cookies.get(ZIEL_COOKIE));
	const bestaetigung = cookies.get(BESTAETIGUNG_COOKIE);
	const gescheitert = (grund: string) => {
		if (bestaetigung) redirect(303, bestaetigungsziel(ziel, 'gescheitert'));
		redirect(303, `/anmelden?fehler=${grund}`);
	};

	// Die Merkmale gehören zu genau einem Anlauf und werden sofort weggeräumt —
	// auch wenn es schiefgeht, damit ein zweiter Versuch nicht auf einem alten
	// Prüfer aufsetzt.
	for (const k of [ZUSTAND_COOKIE, PRUEFER_COOKIE, ZIEL_COOKIE, BESTAETIGUNG_COOKIE]) {
		cookies.delete(k, { path: OIDC_KEKSPFAD, secure: keksSicher() });
	}

	if (url.searchParams.get('error')) {
		// Authentik hat abgelehnt — etwa weil die Person keine Berechtigung hat.
		gescheitert('abgelehnt');
	}

	if (!merkmalStimmt(zustand, url.searchParams.get('state'))) {
		gescheitert('merkmal');
	}

	const code = url.searchParams.get('code');
	if (!code || !pruefer) return gescheitert('unvollstaendig');

	let person;
	let benutzer;
	let bestaetigt = false;
	let nichtNeu = false;
	try {
		person = await holePerson(code, pruefer, `${herkunft(url)}/anmelden/authentik/zurueck`);
		if (bestaetigung) {
			// Eine Bestätigung meldet niemanden an: Sie gilt der laufenden Sitzung oder gar nicht.
			bestaetigt =
				locals.benutzer !== null &&
				(await bestaetigeMitAuthentik(locals.benutzer, person, bestaetigung, cookies.get(SITZUNGS_COOKIE)));
		} else {
			// Nach einem Abmelden an diesem Gerät zählt nur eine neue Anmeldung. Nennt
			// der Dienst ihren Zeitpunkt nicht, bleibt es beim Verlangen der Maske.
			nichtNeu = vorDemAbmelden(person.angemeldetUm, Number(cookies.get(ABGEMELDET_COOKIE)));
			if (!nichtNeu) benutzer = await findeBenutzer(person, null);
		}
	} catch {
		return gescheitert('nicht_erreichbar');
	}
	if (bestaetigung) redirect(303, bestaetigungsziel(ziel, bestaetigt ? 'gelungen' : 'gescheitert'));
	if (nichtNeu) redirect(303, '/anmelden?fehler=nicht_neu');
	cookies.delete(ABGEMELDET_COOKIE, { path: OIDC_KEKSPFAD, secure: keksSicher() });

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
