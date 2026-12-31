/**
 * Ein Verweis auf einer fremden Seite, im Browser angeklickt.
 *
 * Dient den Drehbüchern, die prüfen, dass ein solcher Aufruf die Unterlage liefert und
 * nichts festhält (`src/lib/server/eigenerabruf.ts`). Fremd heisst hier: anderer Name
 * desselben Rechners, `localhost` statt `127.0.0.1` oder umgekehrt.
 */
import { createServer } from 'node:http';

/** Ob der Browser an diese Adresse sagt, woher ein Aufruf kommt: nur `https` und der eigene Rechner. */
export function nenntHerkunft(ziel) {
	const u = new URL(ziel);
	return u.protocol === 'https:' || ['127.0.0.1', 'localhost'].includes(u.hostname);
}

/** Klickt auf einer fremden Seite den Verweis auf `adresse`; gibt Status und gemeldete Herkunft zurück. */
export async function vonFremderSeite(kontext, adresse) {
	const seite = `<!doctype html><title>Fremde Seite</title><a href="${adresse.replaceAll('&', '&amp;')}">Verweis</a>`;
	const dienst = createServer((_, a) => a.setHeader('content-type', 'text/html').end(seite));
	await new Promise((r) => dienst.listen(0, r));
	const name = new URL(adresse).hostname === 'localhost' ? '127.0.0.1' : 'localhost';
	const blatt = await kontext.newPage();
	try {
		await blatt.goto(`http://${name}:${dienst.address().port}/`);
		const antwort = kontext.waitForEvent('response', { predicate: (r) => r.url() === adresse, timeout: 30_000 });
		await blatt.click('a');
		// Nicht auf `finished()` warten: Eine PDF lädt der kopflose Browser herunter, und das
		// Ende meldet er dann nie. Der Vermerk steht, bevor die Antwort beginnt.
		const r = await antwort;
		return { status: r.status(), herkunft: (await r.request().allHeaders())['sec-fetch-site'] ?? '(fehlt)' };
	} finally {
		await blatt.close();
		dienst.close();
	}
}
