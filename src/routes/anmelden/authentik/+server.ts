import { redirect } from '@sveltejs/kit';
import { keksSicher } from '#lib/server/keks.js';
import { bestaetigungsziel } from '#lib/domain/bestaetigung.js';
import { sicheresZiel } from '#lib/domain/anmeldewege.js';
import {
	ABGEMELDET_COOKIE,
	BESTAETIGUNG_COOKIE,
	beginneAnmeldung,
	istEingerichtet,
	OIDC_KEKSPFAD,
	PRUEFER_COOKIE,
	ZIEL_COOKIE,
	ZUSTAND_COOKIE,
	anbieterUrsprung
} from '#lib/server/authentik.js';
import { SITZUNGS_COOKIE } from '#lib/server/auth.js';
import { beginneBestaetigung } from '#lib/server/bestaetigung.js';
import type { RequestHandler } from './$types';
import { herkunft } from '#lib/server/herkunft.js';

/**
 * Startet die Anmeldung bei Authentik.
 *
 * Zustandsmerkmal und PKCE-Prüfer landen in kurzlebigen, streng gesetzten
 * Keksen: Sie gehören zu diesem einen Anlauf und dürfen ihn nicht überleben.
 * In einer Sitzung im Speicher zu halten ginge auch — aber dann bräuchte es
 * eine Sitzung, bevor jemand angemeldet ist, und genau das soll es nicht geben.
 *
 * **`?bestaetigen`** ist derselbe Anlauf für jemanden, der schon angemeldet ist
 * und sich vor einem heiklen Schritt noch einmal ausweist (Entscheide 0103 und 0109). Es
 * bleibt bei einer Rückadresse, weil sie bei Authentik eingetragen ist; auf welche Seite
 * es danach geht, sagt `weiter`, beschränkt auf `BESTAETIGUNGSSEITEN`.
 */
export const GET: RequestHandler = async ({ cookies, url, locals }) => {
	if (!istEingerichtet()) redirect(303, '/anmelden?fehler=nicht_eingerichtet');
	const sitzung = url.searchParams.has('bestaetigen') && locals.benutzer ? cookies.get(SITZUNGS_COOKIE) : undefined;

	const rueckweg = `${herkunft(url)}/anmelden/authentik/zurueck`;

	let anlauf;
	try {
		anlauf = await beginneAnmeldung(rueckweg, {
			erneut: Boolean(sitzung) || cookies.get(ABGEMELDET_COOKIE) !== undefined
		});
	} catch {
		// Nicht erreichbar oder falsch eingerichtet: zurück zur Anmeldeseite, die
		// dann die lokale Anmeldung anbietet (AD-9). Kein Fehlerbildschirm — wer
		// vor dem Saal steht, braucht einen Weg hinein, keine Diagnose.
		if (sitzung) redirect(303, bestaetigungsziel(url.searchParams.get('weiter'), 'nicht_erreichbar'));
		redirect(303, '/anmelden?fehler=nicht_erreichbar');
	}

	const kurz = {
		path: OIDC_KEKSPFAD,
		httpOnly: true,
		sameSite: 'lax' as const,
		secure: keksSicher(),
		maxAge: 600
	};
	cookies.set(ZUSTAND_COOKIE, anlauf.zustand, kurz);
	cookies.set(PRUEFER_COOKIE, anlauf.pruefer, kurz);
	cookies.set(ZIEL_COOKIE, sicheresZiel(url.searchParams.get('weiter')), kurz);
	if (sitzung) cookies.set(BESTAETIGUNG_COOKIE, beginneBestaetigung(sitzung), kurz);
	else cookies.delete(BESTAETIGUNG_COOKIE, { path: OIDC_KEKSPFAD, secure: keksSicher() });

	redirect(303, anlauf.url, { external: anbieterUrsprung() });
};
