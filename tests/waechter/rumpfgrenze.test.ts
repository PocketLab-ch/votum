import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

/**
 * Wächter: Ohne Anmeldung kommt nur ein kleiner Rumpf bis zu einer Route.
 *
 * Geschickt wird durch den echten Haken, an **jede** Route unter `src/routes`,
 * ohne Sitzung und ohne `content-length`. Erlaubt sind zwei Ausgänge: Der
 * Anmeldewächter antwortet, oder die Grenze (413). Öffnet jemand eine Seite auf
 * einem anderen Weg als über `OFFENE_PFADE`, oder fällt die Grenze aus dem
 * Haken, erreicht der grosse Rumpf die Route, und dieser Test nennt sie.
 */
vi.mock('$app/env/private', () => ({ VERSAMMLUNG_ADRESSKOPFZEILE: undefined }));
vi.mock('#lib/server/auth.js', () => ({
	SITZUNGS_COOKIE: 'versammlung_sitzung',
	sitzungAufloesen: async () => null
}));
vi.mock('#lib/server/startwarnung.js', () => ({ warneBeimStart: () => {} }));
vi.mock('#lib/server/zeitgeber.js', () => ({ starteZeitgeber: () => {} }));
vi.mock('#lib/server/fehlerhaken.js', () => ({ handleError: () => {} }));

import { handle } from '../../src/hooks.server';
import { OFFENE_PFADE } from '#lib/domain/oeffentlich.js';
import { OFFENER_RUMPF_HOECHSTENS } from '#lib/server/rumpfgrenze.js';

const STUECK = 16 * 1024;
const GROSS = 4 * 1024 * 1024;

/** Alle Routen als Kennung, wie `event.route.id` sie nennt. */
function routen(ordner = 'src/routes', kennung = ''): string[] {
	const namen = readdirSync(ordner);
	const hier = namen.some((n) => /^\+(page|server)\b/.test(n)) ? [kennung || '/'] : [];
	return hier.concat(
		namen
			.filter((n) => statSync(join(ordner, n)).isDirectory())
			.flatMap((n) => routen(join(ordner, n), `${kennung}/${n}`))
	);
}

/** Schickt `groesse` Bytes in Stücken und sagt, was gelesen wurde und was ankam. */
async function schicke(
	pfad: string,
	route: string | null,
	groesse: number,
	kopf: Record<string, string> = {},
	stueck = STUECK
) {
	let gelesen = 0;
	let angekommen: number | null = null;
	const request = new Request(`http://votum.test${pfad}`, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded', ...kopf },
		body: new ReadableStream({
			pull(steuerung) {
				if (gelesen >= groesse) return steuerung.close();
				const n = Math.min(stueck, groesse - gelesen);
				gelesen += n;
				steuerung.enqueue(new Uint8Array(n).fill(97));
			}
		}),
		duplex: 'half'
	} as RequestInit);
	const event = {
		request,
		url: new URL(request.url),
		params: {},
		route: { id: route },
		cookies: { get: () => undefined },
		locals: {},
		isDataRequest: false,
		getClientAddress: () => '192.0.2.7'
	};
	const antwort = await handle({
		event,
		resolve: async (e: typeof event) => {
			angekommen = (await e.request.arrayBuffer()).byteLength;
			return new Response('ok');
		}
	} as unknown as Parameters<typeof handle>[0]);
	return { antwort, gelesen, angekommen };
}

describe('Wächter: kleiner Rumpf ohne Anmeldung', () => {
	const alle = routen();

	it('sieht die Routen', () => {
		expect(alle.length).toBeGreaterThan(80);
		expect(alle).toContain('/e/[merkmal]');
	});

	it('lässt an keine Route ohne Anmeldung einen grossen Rumpf', async () => {
		const durch: string[] = [];
		let begrenzt = 0;
		for (const route of alle) {
			const pfad = route.replace(/\[[^\]]+\]/g, 'x');
			const { antwort, gelesen, angekommen } = await schicke(pfad, route, GROSS);
			if (antwort.status === 413) begrenzt++;
			else if (antwort.status !== 303) durch.push(`${route}: ${antwort.status}`);
			if (angekommen !== null) durch.push(`${route}: ${angekommen} Bytes angekommen`);
			if (gelesen > OFFENER_RUMPF_HOECHSTENS + 2 * STUECK) durch.push(`${route}: ${gelesen} Bytes gelesen`);
		}
		expect(durch).toEqual([]);
		expect(begrenzt).toBeGreaterThanOrEqual(5);
	});

	it.each(OFFENE_PFADE)('sagt %s mit angekündigter Grösse ab, ohne zu lesen', async (pfad) => {
		const { antwort, gelesen, angekommen } = await schicke(pfad, null, GROSS, {
			'content-length': String(GROSS)
		});
		expect(antwort.status).toBe(413);
		expect(angekommen).toBeNull();
		// Ein Stück holt der Strom beim Anlegen von sich aus.
		expect(gelesen).toBeLessThanOrEqual(STUECK);
	});

	it('greift auch, wenn der Pfad kodiert geschickt wird', async () => {
		const { angekommen } = await schicke('/%65/x', '/e/[merkmal]', GROSS);
		expect(angekommen).toBeNull();
	});

	it('reicht einen Rumpf genau an der Grenze unverändert weiter', async () => {
		const an = await schicke('/e/x', '/e/[merkmal]', OFFENER_RUMPF_HOECHSTENS);
		expect(an.antwort.status).toBe(200);
		expect(an.angekommen).toBe(OFFENER_RUMPF_HOECHSTENS);
		const darueber = await schicke('/e/x', '/e/[merkmal]', OFFENER_RUMPF_HOECHSTENS + 1);
		expect(darueber.antwort.status).toBe(413);
	});

	it('nimmt auch einzelne Bytes an und zählt sie zusammen', async () => {
		const an = await schicke('/e/x', '/e/[merkmal]', 5000, {}, 1);
		expect(an.angekommen).toBe(5000);
		const darueber = await schicke('/e/x', '/e/[merkmal]', OFFENER_RUMPF_HOECHSTENS + 1, {}, 1);
		expect(darueber.antwort.status).toBe(413);
	});

	it('gibt einem Formular mit `use:enhance` die Absage als JSON', async () => {
		const { antwort } = await schicke('/z', '/z', GROSS, { 'x-sveltekit-action': 'true' });
		expect(antwort.status).toBe(413);
		expect(await antwort.json()).toMatchObject({ type: 'error' });
	});
});
