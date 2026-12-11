/**
 * Die beiden Anmeldewege über den Anbieter, am GEBAUTEN Stand mit der echten
 * Einrichtung.
 *
 * **Warum es das gibt** (Störung 11.12.2026, Infra-Runbook Votum). Nach dem
 * Umstieg auf SvelteKit 3 endete `/anmelden/authentik` am Betrieb mit 500
 * (`redirect_external_not_allowed`). Prüflauf, Bau und fünf Durchstiche waren
 * grün, weil sich keiner über den Anbieter anmeldet. `check:baustart` im
 * Prüflauf fängt dieselbe Klasse mit einem Ersatz für den Anbieter; dieser
 * Durchstich prüft den echten: Discovery erreichbar, Anmeldeadresse beim
 * eingerichteten Anbieter, Umleitung erlaubt.
 *
 * | Weg | Erwartung |
 * |---|---|
 * | `/anmelden/authentik` | 303 zur Anmeldeadresse des Anbieters, Rückweg `/anmelden/authentik/zurueck` |
 * | `/z/authentik` | 303 dorthin, Rückweg `/z/authentik/zurueck` |
 *
 * Ein 303 zurück auf die eigene Anmeldeseite (`?fehler=nicht_erreichbar`,
 * `/z?stand=authentik_aus`) ist hier rot: Er heisst, der Anbieter war nicht
 * erreichbar oder nicht eingerichtet, und dann misst der Lauf nichts.
 *
 * Der Durchstich folgt der Umleitung nicht: Der Anbieter kennt den Rückweg
 * eines gebauten Stands auf 3101 nicht und würde ihn abweisen. Ein Konto
 * braucht er deshalb auch nicht.
 *
 * ## Aufruf
 *
 * Gegen den gebauten Stand im Container des Dev-Stapels, aufgesetzt wie in
 * `docs/agents/entwicklung.md`, «Durchstiche gegen den gebauten Stand»:
 *
 * ```
 * ZIEL=http://$IP:3101 ANBIETER=$(docker compose exec -T app printenv AUTHENTIK_ISSUER) \
 *   node e2e/anmeldewege.mjs
 * ```
 *
 * `ANBIETER` ist die Adresse aus `AUTHENTIK_ISSUER` (kein Geheimnis); ohne sie
 * prüft der Lauf nur, dass das Ziel ausserhalb des gebauten Stands liegt.
 */
const ZIEL = process.env.ZIEL?.replace(/\/+$/, '');
if (!ZIEL) {
	console.error(
		'ZIEL fehlt: die Adresse des gebauten Stands, etwa ZIEL=http://<adresse>:3101. ' +
			'Gegen den Entwicklungsserver misst dieser Lauf nicht, was er soll.'
	);
	process.exit(2);
}
const ANBIETER = process.env.ANBIETER?.trim();
const anbieterUrsprung = ANBIETER ? new URL(ANBIETER).origin : null;

let rot = 0;
let nummer = 0;
function schritt(gut, text) {
	nummer += 1;
	console.log(`${gut ? '✓' : '✗'} ${String(nummer).padStart(2, '0')} ${text}`);
	if (!gut) rot += 1;
}

for (const weg of ['/anmelden/authentik', '/z/authentik']) {
	let antwort;
	try {
		antwort = await fetch(`${ZIEL}${weg}`, { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
	} catch (f) {
		schritt(false, `${weg}: keine Antwort (${f.cause?.code ?? f.message}). Läuft node build unter ZIEL?`);
		continue;
	}
	const ort = antwort.headers.get('location') ?? '';
	let ziel = null;
	try {
		if (ort) ziel = new URL(ort, ZIEL);
	} catch {
		/* unten rot */
	}
	const extern = ziel !== null && ziel.origin !== new URL(ZIEL).origin;
	const beimAnbieter = anbieterUrsprung ? ziel?.origin === anbieterUrsprung : extern;
	schritt(
		antwort.status === 303 && beimAnbieter,
		`${weg}: ${antwort.status} ${ziel ? `nach ${ziel.origin}${ziel.pathname}` : ort ? `nach «${ort}»` : 'ohne Umleitung'}` +
			(antwort.status === 303 && !extern ? ' (zurück auf den eigenen Stand: Anbieter nicht erreichbar oder nicht eingerichtet?)' : '')
	);
	if (!(antwort.status === 303 && beimAnbieter)) continue;

	const p = ziel.searchParams;
	const rueckweg = p.get('redirect_uri') ?? '';
	schritt(
		p.get('response_type') === 'code' &&
			p.get('code_challenge_method') === 'S256' &&
			Boolean(p.get('state')) &&
			Boolean(p.get('client_id')) &&
			rueckweg.endsWith(`${weg}/zurueck`),
		`${weg}: Anlauf mit Code, PKCE, Zustand und Rückweg …${weg}/zurueck`
	);
	const kekse = antwort.headers.getSetCookie().map((k) => k.split('=')[0]);
	schritt(
		kekse.length >= 2,
		`${weg}: Kekse für den Anlauf gesetzt (${kekse.length})`
	);
}

console.log(rot === 0 ? `\nGrün: ${nummer} Schritte.` : `\nRot: ${rot} von ${nummer} Schritten.`);
process.exit(rot === 0 ? 0 : 1);
