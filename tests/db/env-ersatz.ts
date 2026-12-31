/**
 * Ersatz für `$app/env/private` in den Datenbanktests.
 *
 * SvelteKit stellt diesen Namensraum nur in seinem Vite-Plugin bereit; Vitest
 * lädt das Plugin nicht. Der Ersatz reicht die Umgebung durch, mit einer
 * entscheidenden Ausnahme: `DATABASE_URL` zeigt zwingend auf die
 * Prüfdatenbank.
 *
 * Ohne diese Umlenkung liefen die Tests gegen die Entwicklungsdatenbank. Sie
 * würden dort Prüfdaten hinterlassen, die sich aus dem nur anfügbaren Verlauf
 * nicht mehr entfernen liessen, und sie würden neben den Demo-Gemeinschaften
 * stehen, mit denen gearbeitet wird. Dass die Umlenkung greift, belegt
 * `tests/db/umlenkung.test.ts` an der Verbindung der Anwendung selbst.
 *
 * **Stellbar über `stelleUmgebung()`** (Umstieg auf `$app/env/private`,
 * 11.12.2026). Das alte Modul lieferte ein Objekt, in das die Tests schrieben;
 * das neue liefert einzelne Namen. Die Namen hier sind `let`, und Vitest liest
 * sie bei jedem Zugriff neu: Was ein Test stellt, sieht der Code unter Test
 * sofort. `DATABASE_URL` ist davon ausgenommen. Welche Namen es gibt, gibt
 * `src/env.ts` vor; `satisfies` unten macht einen vergessenen Namen zum
 * Typfehler, `tests/waechter/umgebungsvariablen.test.ts` einen fehlenden
 * Export zum roten Test.
 */
import type { variables } from '../../src/env';
import { appUrl } from './urls';

type Name = keyof typeof variables;
type Wert = string | undefined;
const aus = (name: Name): Wert => process.env[name];

export const DATABASE_URL: string = appUrl();
export let AUTHENTIK_CLIENT_ID = aus('AUTHENTIK_CLIENT_ID');
export let AUTHENTIK_CLIENT_SECRET = aus('AUTHENTIK_CLIENT_SECRET');
export let AUTHENTIK_ISSUER = aus('AUTHENTIK_ISSUER');
export let ORIGIN = aus('ORIGIN');
export let VERSAMMLUNG_ADRESSKOPFZEILE = aus('VERSAMMLUNG_ADRESSKOPFZEILE');
export let VERSAMMLUNG_DATEIEN = aus('VERSAMMLUNG_DATEIEN');
export let VERSAMMLUNG_ERINNERUNG = aus('VERSAMMLUNG_ERINNERUNG');
export let VERSAMMLUNG_IMMOTOOL_BETREIBER = aus('VERSAMMLUNG_IMMOTOOL_BETREIBER');
export let VERSAMMLUNG_IMMOTOOL_TOKEN = aus('VERSAMMLUNG_IMMOTOOL_TOKEN');
export let VERSAMMLUNG_IMMOTOOL_URL = aus('VERSAMMLUNG_IMMOTOOL_URL');
export let VERSAMMLUNG_SMTP_ABSENDER = aus('VERSAMMLUNG_SMTP_ABSENDER');
export let VERSAMMLUNG_SMTP_ABSENDERNAME = aus('VERSAMMLUNG_SMTP_ABSENDERNAME');
export let VERSAMMLUNG_SMTP_BENUTZER = aus('VERSAMMLUNG_SMTP_BENUTZER');
export let VERSAMMLUNG_SMTP_HOST = aus('VERSAMMLUNG_SMTP_HOST');
export let VERSAMMLUNG_SMTP_KENNWORT = aus('VERSAMMLUNG_SMTP_KENNWORT');
export let VERSAMMLUNG_SMTP_PORT = aus('VERSAMMLUNG_SMTP_PORT');
export let VOTUM_VERSION = aus('VOTUM_VERSION');

const setzer = {
	AUTHENTIK_CLIENT_ID: (w: Wert) => (AUTHENTIK_CLIENT_ID = w),
	AUTHENTIK_CLIENT_SECRET: (w: Wert) => (AUTHENTIK_CLIENT_SECRET = w),
	AUTHENTIK_ISSUER: (w: Wert) => (AUTHENTIK_ISSUER = w),
	ORIGIN: (w: Wert) => (ORIGIN = w),
	VERSAMMLUNG_ADRESSKOPFZEILE: (w: Wert) => (VERSAMMLUNG_ADRESSKOPFZEILE = w),
	VERSAMMLUNG_DATEIEN: (w: Wert) => (VERSAMMLUNG_DATEIEN = w),
	VERSAMMLUNG_ERINNERUNG: (w: Wert) => (VERSAMMLUNG_ERINNERUNG = w),
	VERSAMMLUNG_IMMOTOOL_BETREIBER: (w: Wert) => (VERSAMMLUNG_IMMOTOOL_BETREIBER = w),
	VERSAMMLUNG_IMMOTOOL_TOKEN: (w: Wert) => (VERSAMMLUNG_IMMOTOOL_TOKEN = w),
	VERSAMMLUNG_IMMOTOOL_URL: (w: Wert) => (VERSAMMLUNG_IMMOTOOL_URL = w),
	VERSAMMLUNG_SMTP_ABSENDER: (w: Wert) => (VERSAMMLUNG_SMTP_ABSENDER = w),
	VERSAMMLUNG_SMTP_ABSENDERNAME: (w: Wert) => (VERSAMMLUNG_SMTP_ABSENDERNAME = w),
	VERSAMMLUNG_SMTP_BENUTZER: (w: Wert) => (VERSAMMLUNG_SMTP_BENUTZER = w),
	VERSAMMLUNG_SMTP_HOST: (w: Wert) => (VERSAMMLUNG_SMTP_HOST = w),
	VERSAMMLUNG_SMTP_KENNWORT: (w: Wert) => (VERSAMMLUNG_SMTP_KENNWORT = w),
	VERSAMMLUNG_SMTP_PORT: (w: Wert) => (VERSAMMLUNG_SMTP_PORT = w),
	VOTUM_VERSION: (w: Wert) => (VOTUM_VERSION = w)
} satisfies Record<Exclude<Name, 'DATABASE_URL'>, (w: Wert) => Wert>;

type Stellbar = keyof typeof setzer;

/** Stellt Variablen für einen Test; `undefined` nimmt sie weg. */
export function stelleUmgebung(werte: Partial<Record<Stellbar, Wert>>): void {
	for (const [name, wert] of Object.entries(werte)) {
		if (!(name in setzer)) {
			// DATABASE_URL und Unbekanntes: Die Umlenkung bleibt, was sie ist.
			throw new Error(`${name} ist im Prüflauf nicht stellbar.`);
		}
		setzer[name as Stellbar](wert);
	}
}
