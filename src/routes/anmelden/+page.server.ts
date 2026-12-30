import { fail, redirect } from '@sveltejs/kit';
import { anmelden, GERAETE_COOKIE } from '#lib/server/auth.js';
import { setzeAnmeldekekse } from '#lib/server/anmeldekekse.js';
import { gesperrtInWorten } from '#lib/server/anmeldeversuche.js';
import { anmeldewege, sicheresZiel } from '#lib/domain/anmeldewege.js';
import { istEingerichtet, pruefeErreichbarkeit, vermerkeRueckfall } from '#lib/server/authentik.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.benutzer) redirect(303, sicheresZiel(url.searchParams.get('weiter')));

	// Die Erreichbarkeit wird beim Öffnen der Seite geprüft, mit Zeitlimit
	// (AD-9). Erst wenn sie feststeht, weiss die Seite, welche Wege sie anbietet
	// — und im Versammlungsraum ohne Netz ist die Antwort in zwei Sekunden da.
	const erreichbarkeit = await pruefeErreichbarkeit();

	return {
		weiter: sicheresZiel(url.searchParams.get('weiter')),
		wege: anmeldewege({ eingerichtet: istEingerichtet(), erreichbarkeit }),
		fehlerAusOidc: url.searchParams.get('fehler')
	};
};

export const actions: Actions = {
	default: async ({ request, cookies, url, locals }) => {
		const daten = await request.formData();
		const username = String(daten.get('username') ?? '').trim();
		const kennwort = String(daten.get('kennwort') ?? '');
		const weiter = String(daten.get('weiter') ?? '/');

		if (!username || !kennwort) {
			return fail(400, { fehler: 'Bitte Benutzername und Kennwort eingeben.', username });
		}

		// Die Herkunft kommt aus dem Wächter — dort entscheidet sich, ob ihr zu
		// trauen ist (siehe `hooks.server.ts`).
		const ergebnis = await anmelden(
			username,
			kennwort,
			Date.now(),
			locals.herkunft,
			cookies.get(GERAETE_COOKIE) ?? null
		);

		if (ergebnis.art === 'gesperrt') {
			return fail(429, {
				fehler: gesperrtInWorten(ergebnis.verbleibendSekunden),
				username
			});
		}

		if (ergebnis.art === 'abgelehnt') {
			// Bewusst keine Unterscheidung, ob der Benutzer existiert.
			return fail(401, { fehler: 'Benutzername oder Kennwort stimmt nicht.', username });
		}

		setzeAnmeldekekse(cookies, ergebnis);

		// Wurde ausgewichen, weil die zentrale Anmeldung nicht erreichbar ist,
		// gehört das in den Verlauf (AD-9). Nur dann — wo Authentik gar nicht
		// eingerichtet ist, ist die lokale Anmeldung der vorgesehene Weg.
		const wege = anmeldewege({
			eingerichtet: istEingerichtet(),
			erreichbarkeit: await pruefeErreichbarkeit()
		});
		if (wege.rueckfall) {
			await vermerkeRueckfall({
				operatorId: ergebnis.benutzer.operatorId,
				userId: ergebnis.benutzer.id,
				label: ergebnis.benutzer.displayName
			});
		}

		redirect(303, sicheresZiel(weiter));
	}
};
