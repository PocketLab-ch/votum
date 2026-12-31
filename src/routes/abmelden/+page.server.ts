import { redirect } from '@sveltejs/kit';
import { merkeAbmeldung } from '#lib/server/abmeldekekse.js';
import { abmelden, SITZUNGS_COOKIE } from '#lib/server/auth.js';
import { keksSicher } from '#lib/server/keks.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ cookies, locals }) => {
		await abmelden(cookies.get(SITZUNGS_COOKIE), locals.benutzer);
		cookies.delete(SITZUNGS_COOKIE, { path: '/', secure: keksSicher() });
		// Abgemeldet wird nur hier; bei Authentik läuft die Anmeldung für die übrigen
		// Programme weiter. Der nächste Anlauf an diesem Gerät verlangt deshalb das
		// Kennwort.
		merkeAbmeldung(cookies);
		redirect(303, '/anmelden');
	}
};
