/**
 * Die Umgebungsvariablen, die der Server über `$app/env/private` liest.
 *
 * **Warum die Datei nötig ist** (Umstieg auf SvelteKit 3, Durchstich auf Dev
 * 11.12.2026). Kit 3 liefert nur die Variablen, die hier stehen; alle übrigen
 * sind `undefined`. Ohne diese Datei las Votum keine einzige Variable, auch
 * nicht `DATABASE_URL`, und die Anmeldung endete mit 500.
 *
 * **Pflicht ist `DATABASE_URL`** (Block 3, 11.12.2026). Ohne sie gibt es
 * keine Anwendung, und bis dahin verband sich der Server still mit einer fest
 * eingetragenen lokalen Adresse ohne Kennwort. Jetzt bricht `node build` beim
 * Start mit `env_invalid` ab; beim Bau (`building`) fehlt sie zu Recht. Beide
 * Stapel setzen sie (`docker-compose.yml`, `compose.prod.yml`).
 *
 * **Pflicht im Betrieb ist auch `ORIGIN`** (Entscheid des Auftraggebers
 * 12.12.2026). Fehlt sie, fallen QR-Code, gedruckte Karten und der Rückweg
 * der Anmeldung auf die Adresse der Anfrage zurück, und `keksSicher()` gibt
 * hinter https `false`: Die Anmeldekekse verlören ihr `Secure`, ohne dass es
 * jemand merkt. Unsere Betriebsarten setzen sie schon (`compose.prod.yml` mit
 * `${ORIGIN:?…}`, `scripts/einrichten.sh`); die Sperre hier gilt dem, der das
 * quelloffene Abbild an Compose vorbei startet. Frei bleibt sie beim Bau und am
 * Entwicklungsserver (`dev`), wo sie fehlt und die Herkunft auf die Anfrage
 * zurückfallen darf.
 *
 * **Alle übrigen bleiben frei, mit Grund:** Authentik, Mailausgang und
 * immotool sind äussere Dienste, ohne die eine Versammlung weiterläuft (AD-9);
 * `VERSAMMLUNG_DATEIEN`, `VERSAMMLUNG_ERINNERUNG`,
 * `VERSAMMLUNG_ADRESSKOPFZEILE` und `VOTUM_VERSION` haben eine Vorgabe im Code.
 *
 * Dass jede gelesene Variable hier steht und der Ersatz der Datenbanktests
 * jede führt, prüft `tests/waechter/umgebungsvariablen.test.ts`. Die Zugriffe
 * über `process.env` (KI-Anbieter, Tresor, Zeitstempeldienst) gehen an Kit
 * vorbei und stehen nicht hier.
 */
import { defineEnvVars } from '@sveltejs/kit/env';
import { building, dev } from '$app/env';

const frei = { schema: (wert: string | undefined) => wert };

const pflicht = {
	schema: (wert: string | undefined) => {
		if (!building && !wert?.trim()) throw new Error('fehlt; ohne sie gibt es keine Datenbank.');
		return wert;
	}
};

const pflichtImBetrieb = {
	schema: (wert: string | undefined) => {
		if (!building && !dev && !wert?.trim()) {
			throw new Error('fehlt; die Adresse, unter der die Anwendung erreichbar ist (etwa https://versammlung.example.ch).');
		}
		return wert;
	}
};

export const variables = defineEnvVars({
	AUTHENTIK_CLIENT_ID: frei,
	AUTHENTIK_CLIENT_SECRET: frei,
	AUTHENTIK_ISSUER: frei,
	DATABASE_URL: pflicht,
	ORIGIN: pflichtImBetrieb,
	VERSAMMLUNG_ADRESSKOPFZEILE: frei,
	VERSAMMLUNG_DATEIEN: frei,
	VERSAMMLUNG_ERINNERUNG: frei,
	VERSAMMLUNG_IMMOTOOL_BETREIBER: frei,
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
