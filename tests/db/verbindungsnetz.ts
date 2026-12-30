/**
 * Kein Datenbanktest öffnet in einer offenen Transaktion eine zweite.
 *
 * Das Gegenstück zur Laufzeit zu `scripts/check-verbindungen.mjs`: Der Wächter
 * liest den Quelltext und sieht einen Aufruf über einen Parameter nicht. Dieses
 * Netz sieht jede zweite Transaktion, aber nur auf Wegen, die ein Test geht, und
 * keine Abfrage unmittelbar an `sql`. Warum die Regel gilt, steht an
 * `alsBetreiber` in `src/lib/server/db.ts`.
 *
 * Gemerkt wird je Test, nicht geworfen: Ein Fehler im verschachtelten Aufruf
 * könnte vom Code unter Test gefangen werden, und niemand sähe ihn.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { afterAll, afterEach, beforeAll, expect } from 'vitest';

type Beginn = (...angaben: unknown[]) => Promise<unknown>;

const offen = new AsyncLocalStorage<{ zu: boolean }>();
const gefunden: string[] = [];
const SATZ = 'In einer offenen Transaktion wurde eine zweite Verbindung geholt (db.ts, alsBetreiber).';
const UMHUELLT = Symbol.for('versammlung.verbindungsnetz');

/** Umhüllt `begin` des Vorrats; ein zweiter Aufruf für denselben ändert nichts. */
export function bewache(vorrat: { begin: unknown }): void {
	const ziel = vorrat as { begin: Beginn; [UMHUELLT]?: true };
	if (ziel[UMHUELLT]) return;
	ziel[UMHUELLT] = true;
	const echt = ziel.begin.bind(vorrat);
	ziel.begin = (...angaben) => {
		const aussen = offen.getStore();
		if (aussen && !aussen.zu) {
			const weg = (new Error().stack ?? '')
				.split('\n')
				.filter((z) => z.includes('/src/') && !z.includes('/db.ts'))
				.slice(0, 6)
				.map((z) => z.trim());
			gefunden.push(weg.join('\n    '));
		}
		const arbeit = angaben.pop() as (tx: unknown) => unknown;
		// Was erst nach dem Ende weiterläuft, steht nicht mehr in ihr.
		const marke = { zu: false };
		return echt(...angaben, (tx: unknown) => offen.run(marke, () => arbeit(tx))).finally(() => {
			marke.zu = true;
		});
	};
}

/** Nimmt heraus, was seit dem letzten Aufruf gefunden wurde. */
export function nimmGefundene(): string[] {
	return gefunden.splice(0);
}

// Erst im `beforeAll` einbinden; warum, steht in `waechter-netz.ts`.
beforeAll(async () => {
	const { sql } = await import('#lib/server/db.js');
	bewache(sql);
});
afterEach(() => {
	expect(nimmGefundene(), SATZ).toEqual([]);
});
afterAll(() => {
	expect(nimmGefundene(), `${SATZ} (Aufbau oder Abbau der Datei)`).toEqual([]);
});
