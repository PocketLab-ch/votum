/**
 * Verbindungswächter: In einer offenen Transaktion holt niemand eine zweite
 * Verbindung aus dem Vorrat.
 *
 * **Warum ein Wächter:** Ein Vorgang kommt mit einer Verbindung aus, und im
 * Code sieht eine Stelle, die über eine andere Funktion eine zweite holt,
 * harmlos aus. Mehr dazu an `alsBetreiber` in `db.ts`.
 *
 * **Der Ausweg** ist die Fassung mit `tx`: `holeXIn(tx, …)` oder `leseX(tx, …)`.
 * Gibt es sie noch nicht, wird die Funktion geteilt, die alte ist dann die
 * Hülle `alsBetreiber(operatorId, (tx) => holeXIn(tx, …))`.
 *
 * Die Regel und ihre Grenzen stehen in `lib/verbindungen.mjs`. Läuft in
 * `npm run pruefen`. Bricht mit Rückgabewert 1 ab.
 */
import { verschachtelteVerbindungen } from './lib/verbindungen.mjs';
import { mindestens } from './lib/pruefmenge.mjs';

const { dateien, oeffnungen, stellen } = verschachtelteVerbindungen(process.argv[2] ?? process.cwd());
mindestens(dateien, 300, 'Quelldateien unter src/');
// Findet er kaum noch Transaktionen, erkennt er `db.ts` nicht mehr und wäre
// immer grün. Gemessen am 29.12.2026: über 400.
mindestens(Array(oeffnungen).fill(0), 250, 'geöffnete Transaktionen unter src/');

if (stellen.length > 0) {
	console.error(`Verbindungen: ${stellen.length} Stelle(n) holen in einer offenen Transaktion eine zweite.\n`);
	for (const s of stellen) console.error(`  ${s.datei}:${s.zeile}\n    ${s.weg.join(' → ')}\n`);
	console.error(
		'  Richtig ist die Fassung mit `tx` (`holeXIn(tx, …)`, `leseX(tx, …)`).\n' +
			'  Warum: `alsBetreiber` in db.ts.'
	);
	process.exit(1);
}
console.log(
	`Verbindungen in Ordnung: ${oeffnungen} Transaktionen in ${dateien.length} Dateien, keine holt eine zweite Verbindung.`
);
