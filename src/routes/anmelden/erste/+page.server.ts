import { fail, redirect } from '@sveltejs/kit';
import { sicheresZiel } from '#lib/domain/anmeldewege.js';
import { GERAETE_COOKIE, legeSitzungAn } from '#lib/server/auth.js';
import { gesperrtInWorten } from '#lib/server/anmeldeversuche.js';
import { setzeAnmeldekekse } from '#lib/server/anmeldekekse.js';
import {
	ERSTANMELDUNG_COOKIE,
	ERSTANMELDUNG_PFAD,
	loeseEinmalcodeEin,
	wartendePerson
} from '#lib/server/erstanmeldung.js';
import { keksSicher } from '#lib/server/keks.js';
import type { Actions, PageServerLoad } from './$types';

/**
 * Die erste Anmeldung über Authentik: der Einmalcode der Verwaltung (Entscheid 0091).
 *
 * Hierher kommt jede Person, die Authentik bestätigt hat und die hier kein
 * verknüpftes Konto hat, auch wenn es gar keines gibt. Die Seite sagt nicht,
 * welcher der beiden Fälle vorliegt, und auch nach einem Fehlversuch nicht,
 * woran es lag: Das steht im Verlauf des Kontos, bei der Verwaltung.
 */
export const load: PageServerLoad = async ({ cookies }) => {
	const person = wartendePerson(cookies.get(ERSTANMELDUNG_COOKIE));
	if (!person) redirect(303, '/anmelden?fehler=erste_abgelaufen');
	return { benutzername: person.benutzername };
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const daten = await request.formData();
		const code = String(daten.get('code') ?? '').trim();
		if (!code) return fail(400, { fehler: 'Bitte den Einmalcode eingeben.' });

		const ergebnis = await loeseEinmalcodeEin(cookies.get(ERSTANMELDUNG_COOKIE), code);
		if (ergebnis.art === 'gesperrt') {
			return fail(429, { fehler: gesperrtInWorten(ergebnis.verbleibendSekunden) });
		}
		if (ergebnis.art === 'abgelehnt') {
			return fail(400, {
				fehler:
					'Mit diesem Code lässt sich kein Konto verbinden. Prüfen Sie die Eingabe. Stimmt sie, ' +
					'verlangen Sie bei der Verwaltung einen neuen Code und nennen Sie dabei Ihre ' +
					'E-Mail-Adresse bei Authentik.'
			});
		}

		const sitzung =
			ergebnis.art === 'verknuepft'
				? await legeSitzungAn(ergebnis.benutzer, Date.now(), cookies.get(GERAETE_COOKIE) ?? null)
				: null;
		cookies.delete(ERSTANMELDUNG_COOKIE, { path: ERSTANMELDUNG_PFAD, secure: keksSicher() });
		if (ergebnis.art !== 'verknuepft' || !sitzung) {
			redirect(303, '/anmelden?fehler=erste_abgelaufen');
		}
		setzeAnmeldekekse(cookies, sitzung);
		redirect(303, sicheresZiel(ergebnis.ziel));
	}
};
