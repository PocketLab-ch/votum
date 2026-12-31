/**
 * Die Erreichbarkeit äusserer Dienste (31.12.2026).
 *
 * Der Rahmen fragt sie bei jedem Laden jeder Seite. Ein Dienst, der nicht
 * antwortet, darf deshalb nur kurz aufhalten, und viele Seiten zugleich fragen
 * ihn einmal.
 */
import { createServer, type AddressInfo, type Server, type Socket } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ERREICHBARKEIT_ZEITLIMIT_MS } from '#lib/domain/anmeldewege.js';
import { erreichbarkeitsfrage } from '#lib/server/erreichbarkeit.js';
import { stelleUmgebung } from './env-ersatz';

const HOECHSTENS_MS = ERREICHBARKEIT_ZEITLIMIT_MS + 700;
let server: Server | null = null;
const offene = new Set<Socket>();

/** Ein Server, der Verbindungen annimmt und schweigt. */
async function schweigt(): Promise<{ port: number; verbindungen: () => number }> {
	let n = 0;
	server = createServer((s) => {
		n++;
		offene.add(s);
		s.on('error', () => {});
		s.on('close', () => offene.delete(s));
	});
	await new Promise<void>((r) => server!.listen(0, '127.0.0.1', r));
	return { port: (server.address() as AddressInfo).port, verbindungen: () => n };
}

afterEach(async () => {
	stelleUmgebung({
		VERSAMMLUNG_SMTP_HOST: undefined, VERSAMMLUNG_SMTP_PORT: undefined, VERSAMMLUNG_SMTP_ABSENDER: undefined,
		VERSAMMLUNG_IMMOTOOL_URL: undefined, VERSAMMLUNG_IMMOTOOL_TOKEN: undefined,
		AUTHENTIK_ISSUER: undefined, AUTHENTIK_CLIENT_ID: undefined, AUTHENTIK_CLIENT_SECRET: undefined
	});
	for (const s of offene) s.destroy();
	await new Promise<void>((r) => (server ? server.close(() => r()) : r()));
	server = null;
});

describe('Antwortet ein Dienst nicht', () => {
	it.each([
		['Mail', '#lib/server/mail.js', (port: number) => ({
			VERSAMMLUNG_SMTP_HOST: '127.0.0.1', VERSAMMLUNG_SMTP_PORT: String(port), VERSAMMLUNG_SMTP_ABSENDER: 'votum@example.ch'
		})],
		['immotool', '#lib/server/immotool.js', (port: number) => ({
			VERSAMMLUNG_IMMOTOOL_URL: `http://127.0.0.1:${port}`, VERSAMMLUNG_IMMOTOOL_TOKEN: 'erfunden'
		})],
		['Authentik', '#lib/server/authentik.js', (port: number) => ({
			AUTHENTIK_ISSUER: `http://127.0.0.1:${port}`, AUTHENTIK_CLIENT_ID: 'votum', AUTHENTIK_CLIENT_SECRET: 'erfunden'
		})]
	])('fragt %s einmal für alle Seiten und wartet höchstens rund zwei Sekunden', async (_, modul, umgebung) => {
		const s = await schweigt();
		stelleUmgebung(umgebung(s.port));
		const { pruefeErreichbarkeit } = (await import(/* @vite-ignore */ modul)) as {
			pruefeErreichbarkeit: () => Promise<string>;
		};
		const beginn = Date.now();
		const antworten = await Promise.all(Array.from({ length: 14 }, () => pruefeErreichbarkeit()));
		expect(Date.now() - beginn).toBeLessThan(HOECHSTENS_MS);
		expect(new Set(antworten)).toEqual(new Set(['nicht_erreichbar']));
		expect(s.verbindungen()).toBe(1);
	});
});

describe('Antwortet ein Dienst spät', () => {
	it('gilt er bei der nächsten Frage als erreichbar', async () => {
		vi.useFakeTimers();
		try {
			let laeufe = 0;
			const frage = erreichbarkeitsfrage(async () => {
				laeufe++;
				await new Promise((r) => setTimeout(r, ERREICHBARKEIT_ZEITLIMIT_MS + 1000));
				return true;
			});
			const erste = frage();
			await vi.advanceTimersByTimeAsync(ERREICHBARKEIT_ZEITLIMIT_MS);
			expect(await erste).toBe(false);
			expect(await frage()).toBe(false);
			await vi.advanceTimersByTimeAsync(1000);
			expect(await frage()).toBe(true);
			expect(laeufe).toBe(1);
		} finally {
			vi.useRealTimers();
		}
	});
});
