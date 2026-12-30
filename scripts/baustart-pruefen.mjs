#!/usr/bin/env node
/**
 * Baut Votum, startet den gebauten Stand mit `node build` und fragt ihn ab.
 * Aufrufer: `npm run check:baustart`, als letzte Stufe von `npm run pruefen`
 * (Pre-Commit-Hook und Gitea-CI).
 *
 * **Warum es das gibt** (Umstieg auf SvelteKit 3, 11.12.2026). Drei Brüche
 * zeigte erst das laufende System, während Typprüfung und alle Tests grün
 * waren: `node build` stürzte beim Start ab (`scripts/server-einstieg.mjs`
 * erwartete `server.server`, adapter-node 6 exportiert den `http.Server`
 * selbst), `#lib` ohne Alias brach den Bau, und die Anmeldung über Authentik
 * endete auf dem Betrieb mit 500 (`redirect_external_not_allowed`), weil sich
 * kein Durchstich über den Anbieter anmeldet (Infra-Runbook Votum,
 * Störung 2026-12-11).
 *
 * **Was es prüft:** Der Bau gelingt, `node build` lauscht, die Anmeldeseite
 * antwortet 200, eine statische Datei trägt die Köpfe aus dem Aufsatz, und
 * beide Anmeldewege über den Anbieter (`/anmelden/authentik`, `/z/authentik`)
 * leiten mit 303 zum Anbieter weiter. Der Anbieter ist ein Ersatz auf
 * 127.0.0.1 an einem eigenen Port, also ein fremder Ursprung wie der echte
 * Anbieter: Kits Sperre gegen Umleitungen nach aussen greift hier genauso. Kein Zugang, kein
 * Netz nach aussen, keine Datenbank: Die geprüften Wege brauchen keine.
 * Dazu bricht der Start ohne `DATABASE_URL` und ohne `ORIGIN` ab (Pflicht in
 * `src/env.ts`).
 * Abkündigungen wie `env_module_deprecated` meldet Kit nur im
 * Entwicklungsmodus, am gebauten Stand nicht; dass `$env/*` nirgends mehr
 * steht, prüft `tests/waechter/umgebungsvariablen.test.ts`.
 *
 * **Was es nicht prüft:** den echten Anbieter samt seiner Discovery. Das tut
 * `e2e/anmeldewege.mjs` vor jeder Auslieferung gegen den gebauten Stand mit der
 * Dev-Umgebung.
 *
 * **Gebaut wird nach `build-baustart/`, nicht nach `build/`** (`VOTUM_BAUORDNER`,
 * vite.config.ts): Im Hauptverzeichnis läuft vor einer Auslieferung `node build`
 * auf 3101 aus `build/`, und ein Hook-Lauf tauschte ihm sonst die Dateien unter
 * einem laufenden Durchstich aus. Ausserhalb des Baums ginge es nicht, weil der
 * gebaute Stand seine Abhängigkeiten aus `node_modules` lädt. Der Ordner wird
 * danach entfernt. `.svelte-kit/output/` teilt der Bau weiter mit einem Bau
 * von Hand im selben Baum; der laufende Server liest ihn nicht.
 *
 * `--ohne-bau` nimmt den vorhandenen `build-baustart/` (von Hand).
 */
import { spawn, spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORDNER = 'build-baustart';
const ZEITLIMIT_START_MS = 30_000;
const ZEITLIMIT_ANFRAGE_MS = 15_000;
const OHNE_BAU = process.argv.includes('--ohne-bau');

function fehler(text) {
	console.error(`check:baustart: ${text}`);
	process.exitCode = 1;
}

/** Ein Ersatz für den Anbieter: nur das Konfigurationsdokument. */
function ersatzAnbieter() {
	const server = createServer((anfrage, antwort) => {
		const ursprung = `http://127.0.0.1:${server.address().port}`;
		if (anfrage.url === '/application/o/pruef/.well-known/openid-configuration') {
			antwort.writeHead(200, { 'content-type': 'application/json' });
			antwort.end(
				JSON.stringify({
					issuer: `${ursprung}/application/o/pruef/`,
					authorization_endpoint: `${ursprung}/application/o/authorize/`,
					token_endpoint: `${ursprung}/application/o/token/`,
					userinfo_endpoint: `${ursprung}/application/o/userinfo/`
				})
			);
			return;
		}
		antwort.writeHead(404).end();
	});
	return new Promise((fertig) => server.listen(0, '127.0.0.1', () => fertig(server)));
}

/** Ein freier Port auf 127.0.0.1. */
function freierPort() {
	return new Promise((fertig) => {
		const s = createServer();
		s.listen(0, '127.0.0.1', () => {
			const { port } = s.address();
			s.close(() => fertig(port));
		});
	});
}

async function wartenBisBereit(adresse, prozess) {
	const ende = Date.now() + ZEITLIMIT_START_MS;
	while (Date.now() < ende) {
		if (prozess.exitCode !== null) return false;
		try {
			// Die Köpfe des Aufsatzes prüft der Lauf danach eigens, mit eigener Meldung.
			const a = await fetch(`${adresse}/robots.txt`, { signal: AbortSignal.timeout(2000) });
			if (a.ok) return true;
		} catch {
			/* noch nicht da */
		}
		await new Promise((r) => setTimeout(r, 300));
	}
	return false;
}

function aufraeumen() {
	if (!OHNE_BAU) rmSync(join(WURZEL, ORDNER), { recursive: true, force: true });
}

if (!OHNE_BAU) {
	const bau = spawnSync('npm', ['run', 'build'], {
		cwd: WURZEL,
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024,
		timeout: 10 * 60 * 1000,
		env: { ...process.env, VOTUM_BAUORDNER: ORDNER }
	});
	if (bau.status !== 0) {
		console.error(`${bau.stdout ?? ''}\n${bau.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n'));
		fehler(`Der Bau schlug fehl (Exit ${bau.status}${bau.error ? `, ${bau.error.message}` : ''}).`);
		aufraeumen();
		process.exit(1);
	}
}

const anbieter = await ersatzAnbieter();
const anbieterUrsprung = `http://127.0.0.1:${anbieter.address().port}`;
const port = await freierPort();
const adresse = `http://127.0.0.1:${port}`;

// Nur, was die geprüften Wege brauchen; der Rest der Umgebung bleibt draussen.
// Die Werte für den Anbieter sind Wegwerfwerte für den Ersatz.
const umgebung = {
	PATH: process.env.PATH,
	HOME: process.env.HOME,
	NODE_ENV: 'production',
	HOST: '127.0.0.1',
	PORT: String(port),
	ORIGIN: adresse,
	AUTHENTIK_ISSUER: `${anbieterUrsprung}/application/o/pruef/`,
	AUTHENTIK_CLIENT_ID: 'baustart',
	AUTHENTIK_CLIENT_SECRET: 'baustart-wegwerfwert',
	VOTUM_VERSION: 'baustart',
	// Pflicht (src/env.ts). Eine Adresse, an der nichts lauscht: Die geprüften
	// Wege fragen die Datenbank nicht.
	DATABASE_URL: 'postgres://baustart@127.0.0.1:1/baustart'
};
let protokoll = '';
const server = spawn(process.execPath, [ORDNER], { cwd: WURZEL, env: umgebung });
server.stdout.on('data', (d) => (protokoll += d));
server.stderr.on('data', (d) => (protokoll += d));

// Ein abgebrochener Lauf (Strg-C, beendeter Hook) nimmt ab hier den Server mit
// und lässt keinen Bauordner liegen. Während des Baus blockiert `spawnSync`;
// bricht der Lauf dort ab, bleibt `build-baustart/` liegen (in .gitignore,
// .dockerignore und den Ausschlüssen der Wächter) und der nächste Lauf
// überschreibt ihn.
for (const signal of ['SIGINT', 'SIGTERM']) {
	process.on(signal, () => {
		server.kill('SIGTERM');
		anbieter.close();
		aufraeumen();
		process.exit(1);
	});
}

const abfragen = (weg) =>
	fetch(`${adresse}${weg}`, { redirect: 'manual', signal: AbortSignal.timeout(ZEITLIMIT_ANFRAGE_MS) });

try {
	if (!(await wartenBisBereit(adresse, server))) {
		fehler(`node build antwortet nicht (Exit ${server.exitCode ?? 'läuft noch'}).`);
	} else {
		const anmelden = await abfragen('/anmelden');
		if (anmelden.status !== 200) fehler(`/anmelden antwortet ${anmelden.status}, erwartet 200.`);

		const datei = await abfragen('/robots.txt');
		if (datei.status !== 200 || datei.headers.get('x-content-type-options') !== 'nosniff') {
			fehler(`/robots.txt: ${datei.status}, ohne die Köpfe aus scripts/server-einstieg.mjs.`);
		}

		for (const weg of ['/anmelden/authentik', '/z/authentik']) {
			const antwort = await abfragen(weg);
			const ziel = antwort.headers.get('location') ?? '';
			if (antwort.status !== 303 || !ziel.startsWith(`${anbieterUrsprung}/application/o/authorize/?`)) {
				fehler(`${weg} antwortet ${antwort.status} nach «${ziel}», erwartet 303 zum Anbieter.`);
			}
		}
	}

	// Pflichtvariablen: Ohne DATABASE_URL oder ORIGIN darf der gebaute Stand
	// nicht starten (`src/env.ts`).
	for (const name of ['DATABASE_URL', 'ORIGIN']) {
		const { [name]: _weg, ...ohneSie } = umgebung;
		const ohne = spawnSync(process.execPath, [ORDNER], {
			cwd: WURZEL,
			encoding: 'utf8',
			timeout: ZEITLIMIT_START_MS,
			env: { ...ohneSie, PORT: String(await freierPort()) }
		});
		if (ohne.status === 0 || ohne.status === null || !new RegExp(`env_invalid[\\s\\S]*${name}`).test(`${ohne.stdout}${ohne.stderr}`)) {
			fehler(`node build ohne ${name}: Exit ${ohne.status}, erwartet Abbruch mit env_invalid.`);
		}
	}
} catch (f) {
	fehler(`Abfrage am gebauten Stand gescheitert: ${f.cause?.code ?? f.message}`);
} finally {
	server.kill('SIGTERM');
	anbieter.close();
	aufraeumen();
}

if (process.exitCode) {
	console.error('--- Protokoll von node build ---');
	console.error(protokoll.trim().split('\n').slice(-30).join('\n'));
} else {
	console.log('check:baustart: Bau, Start, beide Anmeldewege zum Anbieter und Pflichtvariablen in Ordnung.');
}
