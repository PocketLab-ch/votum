/**
 * Die erste Anmeldung über Authentik, vom Anlegen des Kontos bis zur Sitzung.
 *
 * `anmeldewege.mjs` prüft nur den Hinweg, `kontoverknuepfung.mjs` nur, was die
 * Verwaltung bedient. Hier läuft der ganze Weg über den gebauten Stand:
 * Rückweg, Einmalcode, Kekse. Den Anbieter spielt dieser Lauf selbst, deshalb
 * muss der gebaute Stand ihn als `AUTHENTIK_ISSUER` führen. Gegen einen Stand
 * mit echtem Authentik bricht er im zweiten Schritt ab.
 *
 * Aufruf, im selben Container wie der gebaute Stand (dort liegt 127.0.0.1):
 *
 * ```
 * AUTHENTIK_ISSUER=http://127.0.0.1:9099 AUTHENTIK_CLIENT_ID=probe \
 *   AUTHENTIK_CLIENT_SECRET=probe PORT=3101 ORIGIN=http://127.0.0.1:3101 node build &
 * ZIEL=http://127.0.0.1:3101 KENNWORT=… node e2e/erstanmeldung.mjs
 * ```
 */
import { createServer } from 'node:http';
import { zugang } from './zugang.mjs';

const ZIEL = process.env.ZIEL?.replace(/\/+$/, '');
if (!ZIEL) {
	console.error('ZIEL fehlt: die Adresse des gebauten Stands, etwa ZIEL=http://127.0.0.1:3101.');
	process.exit(2);
}
const ANBIETER = 'http://127.0.0.1:9099';
const BENUTZER = process.env.BENUTZER ?? 'pruefer';
const KENNWORT = zugang('KENNWORT');
const MARKE = Date.now().toString().slice(-8);
const NAME = `prueflauf-erst${MARKE}`;
const PERSON = {
	sub: `kennung-erst-${MARKE}`,
	preferred_username: `erst.${MARKE}`,
	name: 'Prüflauf Erstanmeldung',
	email: `erst.${MARKE}@example.ch`
};

const anbieter = createServer((anfrage, antwort) => {
	const pfad = new URL(anfrage.url, ANBIETER).pathname;
	const inhalt =
		pfad === '/.well-known/openid-configuration'
			? {
					authorization_endpoint: `${ANBIETER}/authorize`,
					token_endpoint: `${ANBIETER}/token`,
					userinfo_endpoint: `${ANBIETER}/userinfo`
				}
			: pfad === '/token'
				? { access_token: 'probe' }
				: PERSON;
	antwort.setHeader('content-type', 'application/json');
	antwort.end(JSON.stringify(inhalt));
});
await new Promise((fertig) => anbieter.listen(9099, '127.0.0.1', fertig));

/** Ein Browser ohne Seite: merkt sich Kekse samt Pfad und folgt keiner Umleitung. */
function geraet() {
	const kekse = new Map();
	return async function ruf(weg, formular) {
		const url = new URL(weg, ZIEL);
		const cookie = [...kekse.values()]
			.filter((k) => url.pathname.startsWith(k.pfad))
			.map((k) => `${k.name}=${k.wert}`)
			.join('; ');
		const antwort = await fetch(url, {
			method: formular ? 'POST' : 'GET',
			redirect: 'manual',
			headers: { cookie, origin: ZIEL, accept: 'text/html' },
			body: formular ? new URLSearchParams(formular) : undefined
		});
		for (const zeile of antwort.headers.getSetCookie()) {
			const [paar, ...rest] = zeile.split(/;\s*/);
			const [name, wert] = [paar.slice(0, paar.indexOf('=')), paar.slice(paar.indexOf('=') + 1)];
			const pfad = rest.find((r) => /^path=/i.test(r))?.slice(5) ?? '/';
			const weg0 = rest.some((r) => /^max-age=0$/i.test(r)) || wert === '';
			if (weg0) kekse.delete(name);
			else kekse.set(name, { name, wert, pfad });
		}
		return { status: antwort.status, ort: antwort.headers.get('location') ?? '', text: await antwort.text() };
	};
}

let nummer = 0;
let rot = 0;
function schritt(gut, text) {
	nummer += 1;
	if (!gut) rot += 1;
	console.log(`${gut ? '✓' : '✗'} ${String(nummer).padStart(2, '0')} ${text}`);
	return gut;
}

/** Hin zum Anbieter und mit dessen Antwort zurück. */
async function ueberAuthentik(ruf) {
	const hin = await ruf('/anmelden/authentik?weiter=/tage');
	if (!hin.ort.startsWith(`${ANBIETER}/authorize`)) throw new Error(`führt nicht zum Anbieter dieses Laufs: ${hin.ort}`);
	const zustand = new URL(hin.ort).searchParams.get('state');
	return ruf(`/anmelden/authentik/zurueck?code=probe&state=${encodeURIComponent(zustand)}`);
}

let kontoId = null;
const verwaltung = geraet();
try {
	const an = await verwaltung('/anmelden', { username: BENUTZER, kennwort: KENNWORT, weiter: '/' });
	if (!schritt(an.status === 303, `Verwaltung angemeldet (${an.status})`)) throw new Error('ohne Verwaltung kein Lauf');

	const satz = `Pruef-Satz-${MARKE}-xZq`;
	const vorher = await verwaltung('/betreiber/benutzer?/anlegen', {
		displayName: PERSON.name, username: NAME, email: PERSON.email, rolle: 'chair', kennwort: satz, wiederholung: satz
	});
	schritt(vorher.status === 400 && /Bestätigen Sie zuerst/.test(vorher.text), `Ohne Bestätigung entsteht kein Konto (${vorher.status})`);
	const bestaetigt = await verwaltung('/betreiber/benutzer?/ausweisen', { eigenes: KENNWORT });
	schritt(bestaetigt.status === 200, `Die Verwaltung bestätigt sich mit ihrem Kennwort (${bestaetigt.status})`);
	const neu = await verwaltung('/betreiber/benutzer?/anlegen', {
		displayName: PERSON.name, username: NAME, email: PERSON.email, rolle: 'chair', kennwort: satz, wiederholung: satz
	});
	const code = /[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}(?=<)/.exec(neu.text)?.[0];
	schritt(Boolean(code), 'Das neue Konto zeigt der Verwaltung einen Einmalcode');

	const person = geraet();
	const zurueck = await ueberAuthentik(person);
	schritt(zurueck.status === 303 && zurueck.ort === '/anmelden/erste', `Der Rückweg führt zum Einmalcode (${zurueck.ort})`);
	const seite = await person('/anmelden/erste');
	schritt(seite.status === 200 && seite.text.includes(PERSON.preferred_username), 'Die Seite nennt, wer angemeldet ist');
	schritt(!seite.text.includes(NAME), 'Sie nennt das Konto nicht');
	schritt((await person('/betreiber/benutzer')).status === 303, 'Bis dahin besteht keine Sitzung');

	const falsch = await person('/anmelden/erste', { code: 'ZZZZ-ZZZZ-ZZZZ' });
	schritt(falsch.status === 400, `Ein falscher Code wird abgewiesen (${falsch.status})`);
	const richtig = await person('/anmelden/erste', { code: code ?? '' });
	schritt(richtig.status === 303 && richtig.ort === '/tage', `Der richtige führt ans Ziel (${richtig.status} ${richtig.ort})`);
	schritt((await person('/konto')).status === 200, 'Danach besteht die Sitzung');

	await person('/abmelden', {});
	const nachAbmelden = await person('/anmelden/authentik');
	schritt(new URL(nachAbmelden.ort).searchParams.get('prompt') === 'login', 'Nach dem Abmelden verlangt Authentik das Kennwort neu');
	const wieder = await ueberAuthentik(person);
	schritt(wieder.status === 303 && wieder.ort === '/tage', `Danach geht es wieder hinein (${wieder.ort})`);
	const spaeter = await person('/anmelden/authentik');
	schritt(!new URL(spaeter.ort).searchParams.has('prompt'), 'Und der nächste Anlauf verlangt es nicht mehr');

	const verlauf = await person('/verlauf?bereich=user');
	schritt(verlauf.status === 200 && !verlauf.text.includes(PERSON.email), 'Die Sitzungsleitung liest im Verlauf keine Kontoereignisse');

	const zweites = await ueberAuthentik(geraet());
	schritt(zweites.status === 303 && zweites.ort === '/tage', `Die zweite Anmeldung braucht keinen Code (${zweites.ort})`);

	PERSON.sub = `kennung-fremd-${MARKE}`;
	const fremd = geraet();
	await ueberAuthentik(fremd);
	const nochmals = await fremd('/anmelden/erste', { code: code ?? '' });
	schritt(nochmals.status === 400, `Derselbe Code gilt kein zweites Mal (${nochmals.status})`);

	const liste = await verwaltung('/betreiber/benutzer');
	const id = new RegExp(`id:"([0-9a-f-]{36})",username:"${NAME}"`).exec(liste.text)?.[1];
	kontoId = id ?? null;
} catch (f) {
	schritt(false, f.message);
} finally {
	if (kontoId) await verwaltung('/betreiber/benutzer?/dienst', { konto: kontoId, ausserDienst: 'ja' });
	else console.log(`Hinweis: Das Konto ${NAME} steht noch im Dienst.`);
	anbieter.close();
}
console.log(rot === 0 ? `\nGrün: ${nummer} Schritte.` : `\nRot: ${rot} von ${nummer} Schritten.`);
process.exit(rot === 0 ? 0 : 1);
