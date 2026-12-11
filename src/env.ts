/**
 * Die Umgebungsvariablen, die der Server über `$app/env/private` liest.
 *
 * **Warum die Datei nötig ist** (Umstieg auf SvelteKit 3, Durchstich auf Dev
 * 11.12.2026). Kit 3 liefert nur die Variablen, die hier stehen; alle übrigen
 * sind `undefined`. Ohne diese Datei las Votum keine einzige Variable, auch
 * nicht `DATABASE_URL`, und die Anmeldung endete mit 500.
 *
 * **Pflicht ist nur `DATABASE_URL`** (Block 3, 11.12.2026). Ohne sie gibt es
 * keine Anwendung, und bis dahin verband sich der Server still mit einer fest
 * eingetragenen lokalen Adresse ohne Kennwort. Jetzt bricht `node build` beim
 * Start mit `env_invalid` ab; beim Bau (`building`) fehlt sie zu Recht. Beide
 * Stapel setzen sie (`docker-compose.yml`, `compose.prod.yml`).
 *
 * **Alle übrigen bleiben frei, mit Grund:** Authentik, Mailausgang und
 * immotool sind äussere Dienste, ohne die eine Versammlung weiterläuft (AD-9);
 * `ORIGIN` fehlt am Entwicklungsserver, und die Herkunft fällt dort auf die
 * Adresse der Anfrage zurück; `VERSAMMLUNG_DATEIEN`, `VERSAMMLUNG_ERINNERUNG`,
 * `VERSAMMLUNG_ADRESSKOPFZEILE` und `VOTUM_VERSION` haben eine Vorgabe im Code.
 *
 * Dass jede gelesene Variable hier steht und der Ersatz der Datenbanktests
 * jede führt, prüft `tests/waechter/umgebungsvariablen.test.ts`. Die Zugriffe
 * über `process.env` (KI-Anbieter, Tresor, Zeitstempeldienst) gehen an Kit
 * vorbei und stehen nicht hier.
 */
import { defineEnvVars } from '@sveltejs/kit/env';
import { building } from '$app/env';

const frei = { schema: (wert: string | undefined) => wert };

const pflicht = {
	schema: (wert: string | undefined) => {
		if (!building && !wert?.trim()) throw new Error('fehlt; ohne sie gibt es keine Datenbank.');
		return wert;
	}
};

export const variables = defineEnvVars({
	AUTHENTIK_CLIENT_ID: frei,
	AUTHENTIK_CLIENT_SECRET: frei,
	AUTHENTIK_ISSUER: frei,
	DATABASE_URL: pflicht,
	ORIGIN: frei,
	VERSAMMLUNG_ADRESSKOPFZEILE: frei,
	VERSAMMLUNG_DATEIEN: frei,
	VERSAMMLUNG_ERINNERUNG: frei,
	VERSAMMLUNG_IMMOTOOL_TOKEN: frei,
	VERSAMMLUNG_IMMOTOOL_URL: frei,
	VERSAMMLUNG_SMTP_ABSENDER: frei,
	VERSAMMLUNG_SMTP_ABSENDERNAME: frei,
	VERSAMMLUNG_SMTP_BENUTZER: frei,
	VERSAMMLUNG_SMTP_HOST: frei,
	VERSAMMLUNG_SMTP_KENNWORT: frei,
	VERSAMMLUNG_SMTP_PORT: frei,
	VOTUM_VERSION: frei,
});
