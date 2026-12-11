/**
 * Die Datenbanktests laufen gegen die Prüfdatenbank, auch über die Verbindung
 * der Anwendung selbst.
 *
 * **Warum es diesen Test gibt** (Umstieg auf `$app/env/private`, Block 3,
 * 11.12.2026). `src/lib/server/db.ts` liest `DATABASE_URL` aus
 * `$app/env/private`. In den Datenbanktests ersetzt `vitest.config.db.ts`
 * dieses Modul durch `tests/db/env-ersatz.ts`, der `DATABASE_URL` auf die
 * Prüfdatenbank umlenkt. Bis hierhin war das nur angenommen: Die Hilfen der
 * Tests (`helfer.ts`) bauen ihre Verbindung selbst aus `appUrl()`, und keine
 * Prüfung fragte die Verbindung der Anwendung, wo sie landet. Fiele die
 * Umlenkung weg, etwa durch einen Alias auf den falschen Namen, schrieben die
 * Tests in die Entwicklungsdatenbank; in den nur anfügbaren Verlauf, aus dem
 * sich nichts entfernen lässt.
 */
import { describe, expect, it } from 'vitest';
import { sql } from '#lib/server/db.js';
import { DATABASE_URL } from '$app/env/private';
import { PRUEFDATENBANK } from './urls';

describe('Umlenkung auf die Prüfdatenbank', () => {
	it('die Verbindung der Anwendung hängt an der Prüfdatenbank dieses Laufs', async () => {
		const [{ name }] = await sql<{ name: string }[]>`SELECT current_database() AS name`;
		expect(name).toBe(PRUEFDATENBANK);
	});

	it('der Ersatz liefert dieselbe Adresse, die die Anwendung liest', () => {
		expect(new URL(DATABASE_URL ?? '').pathname).toBe(`/${PRUEFDATENBANK}`);
	});

	it('die Entwicklungsdatenbank ist nicht dieselbe (sonst bewiese der Test nichts)', () => {
		// Gesetzt von scripts/pruefen.sh (aus dem Dev-Container) und der Gitea-CI.
		expect(process.env.DATABASE_URL, 'DATABASE_URL der Umgebung fehlt').toBeTruthy();
		expect(new URL(process.env.DATABASE_URL ?? '').pathname).not.toBe(`/${PRUEFDATENBANK}`);
	});
});
