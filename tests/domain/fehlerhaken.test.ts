/**
 * Der Fehlerhaken unter SvelteKit 3.
 *
 * **Der Anlass** (Umstieg auf Kit 3, 11.12.2026). Kit 3 übergibt `kind` und
 * `error`; `status` und `message` neben `error` gibt es im Bau nicht mehr.
 * Die alte Fassung las sie trotzdem, Typprüfung und alle Tests blieben grün,
 * und im Betrieb wäre jede Fehlermeldung `undefined` geworden, ein
 * unerwarteter Fehler ohne Kennung und Stapel durchgerutscht. Neu kommen
 * ausserdem die Fehler aus `error(...)` an, die der Haken nicht verändern darf.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import { handleError } from '#lib/server/fehlerhaken.js';

function anfrage(route: string | null): RequestEvent {
	return {
		route: { id: route },
		request: new Request('http://beispiel.test/z/GEHEIMCODE', { method: 'POST' })
	} as unknown as RequestEvent;
}

let zeilen: string[];
beforeEach(() => {
	zeilen = [];
	vi.spyOn(console, 'error').mockImplementation((...teile: unknown[]) => {
		zeilen.push(teile.map(String).join(' '));
	});
});
afterEach(() => vi.restoreAllMocks());

describe('handleError unter SvelteKit 3', () => {
	it('lässt Fehler aus error(...) unverändert und ohne Zeile', async () => {
		const antwort = await handleError({
			kind: 'app',
			error: { status: 403, message: 'Nicht erlaubt' } as App.Error,
			event: anfrage('/z/[code]')
		});
		expect(antwort).toBeUndefined();
		expect(zeilen).toEqual([]);
	});

	it('bleibt beim 404 ohne Route stumm', async () => {
		const antwort = await handleError({
			kind: 'framework',
			error: { status: 404, message: 'Not Found' },
			event: anfrage(null)
		});
		expect(antwort).toBeUndefined();
		expect(zeilen).toEqual([]);
	});

	it('schreibt bei einer Absage mit Route eine Kurzzeile und lässt die Meldung stehen', async () => {
		const antwort = await handleError({
			kind: 'framework',
			error: { status: 405, message: 'Method Not Allowed' },
			event: anfrage('/z/[code]')
		});
		expect(antwort).toBeUndefined();
		expect(zeilen).toHaveLength(1);
		expect(zeilen[0]).toMatch(/^\[405\] \S+ POST \/z\/\[code\]$/);
	});

	it('schreibt beim 404 MIT Route eine Kurzzeile (unbekannte Formularaktion)', async () => {
		const antwort = await handleError({
			kind: 'framework',
			error: { status: 404, message: 'No action with name gibtesnicht found' },
			event: anfrage('/anmelden')
		});
		expect(antwort).toBeUndefined();
		expect(zeilen).toHaveLength(1);
		expect(zeilen[0]).toMatch(/^\[404\] \S+ POST \/anmelden$/);
	});

	it('gibt einem unerwarteten Fehler Kennung, Status 500 und Stapel, ohne Pfad', async () => {
		const antwort = await handleError({
			kind: 'unknown',
			error: new Error('Verbindung weg'),
			event: anfrage('/z/[code]')
		});
		expect(antwort).toMatchObject({ status: 500, message: expect.stringMatching(/^Unerwarteter Fehler \([0-9a-f]{8}\)$/) });
		const kennung = /\(([0-9a-f]{8})\)/.exec((antwort as { message: string }).message)![1];
		expect(zeilen[0]).toMatch(new RegExp(`^\\[500 ${kennung}\\] \\S+ POST /z/\\[code\\]$`));
		expect(zeilen[1]).toContain('Verbindung weg');
		expect(zeilen.join('\n')).not.toContain('GEHEIMCODE');
	});

	it('schreibt bei einem SvelteKit-Fehler mit 500 dessen Meldung statt [object Object]', async () => {
		await handleError({
			kind: 'framework',
			error: { status: 500, message: 'Interner Kit-Fehler' },
			event: anfrage('/start')
		});
		expect(zeilen[1]).toBe('Interner Kit-Fehler');
	});
});
