/**
 * Der Einstieg des gebauten Stands.
 *
 * **Warum diese Datei existiert** (GP-V-3, Pentest nach dem Go-Public,
 * 12.11.2026). adapter-node liefert die statischen Dateien aus `build/client`
 * selbst aus (bis Fassung 5 mit sirv, seit 6 mit eigenem `static.js`),
 * **bevor** SvelteKits `handle`-Haken läuft. Die drei Sicherheitsköpfe aus
 * `src/lib/server/sicherheitskopfzeilen.ts` fehlen deshalb auf `/robots.txt`,
 * `/handbuch/…` und `/_app/immutable/…`. Ein Proxy davor setzt sie nicht zwingend, und der
 * Betrieb auf dem Notebook im Versammlungsraum hat gar keinen Proxy (AD-9,
 * AD-18). Dort wäre sonst nichts davon da.
 *
 * **Warum am HTTP-Server und nicht im Adapter oder in einer Route.** Eine Route
 * erreicht `/_app/immutable/…` nicht, weil der Adapter diese Dateien vor der
 * Anwendung ausliefert. Der Server sieht jede Antwort, statisch wie gerendert,
 * und die drei Köpfe sind für beide richtig. CSP und HSTS bleiben, wo sie
 * hingehören: Die Nonce-CSP gilt nur für gerenderte Antworten, und HSTS setzt
 * der Haken nur über TLS; die drei Köpfe hier gelten für jede Antwort, auch für
 * die statischen Dateien. `permissions-policy` bleibt ebenfalls beim Haken: Auf
 * einer statischen Datei gibt es keine Kamera und kein Mikrofon zu erlauben.
 *
 * **Warum eine Vorlage und kein eigener Einstieg neben `build/`.** `node build`
 * bleibt der Startbefehl in Dockerfile, Doku und Durchstichen.
 * `scripts/nachbau-einstieg.mjs` legt diese Datei nach dem Bau als
 * `build/index.js` ab und verschiebt den adapter-eigenen Einstieg nach
 * `build/adapter.js`; von dort kommt `server` samt Port, Socket-Aktivierung und
 * geordnetem Beenden.
 *
 * **Und die Methoden** (V1 des Pentests vor E5; gemessen 01.12.2026: statische
 * Dateien beantworteten auch POST, PUT, DELETE, OPTIONS und TRACE mit 200 und
 * dem Inhalt, weil sirv in adapter-node 5 die Methode nicht ansah; adapter-node
 * 6 antwortet selbst mit 405, die Prüfung hier bleibt als zweite Sicherung).
 * Eine Datei lässt sich nur
 * lesen; alles ausser GET und HEAD bekommt 405 mit `allow`. Gemeint sind nur
 * Pfade, hinter denen eine Datei liegt: Die Routen der Anwendung entscheiden
 * selbst (400 oder 405), und ein POST an eine Seite bleibt, was er ist.
 *
 * Die vorhandenen Zuhörer rufen wir dafür selbst auf, statt einen davorzusetzen:
 * Ein vorangestellter Zuhörer kann eine Antwort beenden, aber nicht verhindern,
 * dass der nächste noch einmal schreibt.
 */
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { server } from './adapter.js';

const ORT = dirname(fileURLToPath(import.meta.url));

/** Alle Dateien unter `ordner` als URL-Pfad; ein fehlender Ordner hat keine. */
function dateien(ordner, vor = '') {
	let eintraege;
	try {
		eintraege = readdirSync(ordner, { withFileTypes: true });
	} catch {
		return [];
	}
	return eintraege.flatMap((e) =>
		e.isDirectory() ? dateien(join(ordner, e.name), `${vor}/${e.name}`) : [`${vor}/${e.name}`]
	);
}

// Beim Start gelesen (adapter-node 6 legt seine Tabelle schon beim Bau an).
const STATISCH = new Set([...dateien(join(ORT, 'client')), ...dateien(join(ORT, 'prerendered'))]);

/**
 * Ob hinter diesem Pfad eine Datei liegt, gesucht in der Reihenfolge von sirv.
 * Das ist eine Obermenge dessen, was adapter-node 6 kennt (nur `.html` und
 * `index.html`), also strenger, nie lockerer. Auch die absolute Form ist mit
 * Absicht strenger: der Adapter findet unter ihr nichts.
 */
function istStatisch(url) {
	let pfad = (url ?? '/').split(/[?#]/)[0];
	// Die absolute Form (`TRACE http://host/pfad`) trägt den Pfad hinter dem Host.
	if (!pfad.startsWith('/')) pfad = URL.canParse(pfad) ? new URL(pfad).pathname : '/';
	if (pfad.includes('%')) {
		try {
			pfad = decodeURI(pfad);
		} catch {
			// Unlesbar kodiert: der Adapter nimmt den Pfad dann, wie er ist.
		}
	}
	const kurz = pfad.endsWith('/') ? pfad.slice(0, -1) : pfad;
	return [kurz, `${kurz}.html`, `${kurz}.htm`, `${kurz}/index`, `${kurz}/index.html`, `${kurz}/index.htm`].some((p) =>
		STATISCH.has(p)
	);
}

// Seit adapter-node 6 ist `server` der `http.Server` selbst; bis Fassung 5 war
// es ein Polka-Objekt mit `server.server`. Den Anfrage-Handler hängt
// adapter-node beim Import an, `listeners('request')` findet ihn also.
const http = server;
const zuhoerer = http.listeners('request');
http.removeAllListeners('request');
http.on('request', (req, res) => {
	res.setHeader('x-frame-options', 'DENY');
	res.setHeader('x-content-type-options', 'nosniff');
	res.setHeader('referrer-policy', 'same-origin');
	if (req.method !== 'GET' && req.method !== 'HEAD' && istStatisch(req.url)) {
		res.writeHead(405, { allow: 'GET, HEAD', connection: 'close' });
		res.end();
		return;
	}
	for (const z of zuhoerer) z.call(http, req, res);
});

export * from './adapter.js';
