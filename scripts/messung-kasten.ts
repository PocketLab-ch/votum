/**
 * Messung der Kästen «Reglement» je Karte einer Fassung (Schritt 8, Kriterium 1).
 *
 * Gemessen wird am Ergebnis, nicht am Quelltext: einmal `ergebniskarte` allein, einmal die Karte ohne hinterlegte Regel,
 * wie die Seite sie zeigt (`karteMitReglement` mit `null`). Sätze geteilt wie in `npm run check:texte`
 * (`scripts/lib/textform.mjs`, `saetze`). Ab der Fassung mit gegliedertem Kasten zählt die Spalte «offen» nur, was ohne
 * Aufklappen sichtbar ist.
 *
 * Aufruf im Worktree, im Container (die `node_modules` tragen das musl-Binding):
 *
 *   docker run --rm -v "$PWD:/app" -w /app node:24-alpine ./node_modules/.bin/vite-node scripts/messung-kasten.ts -- 2026-12-19
 *
 * Ausgabe: eine Markdown-Tabelle, absteigend nach Zeichen.
 */
import { holeRegelwerk } from '#lib/rules/index.js';
import { erfordernisAusKnoten, ergebniskarte, type Ergebniskarte } from '#lib/domain/entscheidbaum.js';
import { karteMitReglement } from '#lib/domain/reglement.js';
// @ts-expect-error: reines JavaScript ohne Typen
import { HOECHSTE_SATZLAENGE, saetze } from './lib/textform.mjs';

const fassung = process.argv.slice(2).find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
if (!fassung) throw new Error('Fassung als Argument angeben, etwa 2026-12-19.');
const rw = holeRegelwerk(fassung);

function offenerTeil(karte: Ergebniskarte): string {
	const kasten = (karte as { reglementskasten?: { gilt: string; tun: string | null } }).reglementskasten;
	return kasten ? [kasten.gilt, kasten.tun].filter(Boolean).join(' ') : karte.reglementsvorbehalt;
}

function mass(text: string): { zeichen: number; saetze: number; lang: number } {
	const s = (saetze(text) as string[]).filter((x) => x.trim().length > 0);
	return { zeichen: text.length, saetze: s.length, lang: s.filter((x) => x.length > HOECHSTE_SATZLAENGE).length };
}

const zeilen = rw.knoten
	.map((k) => {
		const roh = ergebniskarte(rw, k);
		const gezeigt = karteMitReglement(roh, null, null, null, null, undefined, erfordernisAusKnoten(rw, k));
		return {
			id: k.id,
			verhalten: k.reglementsverhalten ?? '–',
			roh: mass(roh.reglementsvorbehalt ?? ''),
			gezeigt: mass(gezeigt.reglementsvorbehalt ?? ''),
			offen: mass(offenerTeil(gezeigt) ?? '')
		};
	})
	.filter((z) => z.roh.zeichen > 0)
	.sort((a, b) => b.gezeigt.zeichen - a.gezeigt.zeichen);

console.log(`Fassung ${rw.fassung}, ${zeilen.length} Karten mit Kasten.\n`);
console.log('| Karte | Verhalten | Zeichen roh | Zeichen gezeigt | Sätze gezeigt | davon über 180 | offen: Sätze | offen: über 180 |');
console.log('|---|---|---:|---:|---:|---:|---:|---:|');
for (const z of zeilen) {
	console.log(
		`| \`${z.id}\` | ${z.verhalten} | ${z.roh.zeichen} | ${z.gezeigt.zeichen} | ${z.gezeigt.saetze} | ${z.gezeigt.lang} | ` +
			`${z.offen.saetze} | ${z.offen.lang} |`
	);
}
const summe = (f: (z: (typeof zeilen)[number]) => number) => zeilen.reduce((s, z) => s + f(z), 0);
console.log(
	`\nSumme: ${summe((z) => z.gezeigt.zeichen)} Zeichen, ${summe((z) => z.gezeigt.saetze)} Sätze, ` +
		`${summe((z) => z.gezeigt.lang)} über ${HOECHSTE_SATZLAENGE}; offen ${summe((z) => z.offen.saetze)} Sätze, ` +
		`${summe((z) => z.offen.lang)} über ${HOECHSTE_SATZLAENGE}.`
);

/*
 * Mit `--saetze <id>[,<id>…]` oder `--saetze alle` zusätzlich die Sätze der genannten Karten, nummeriert, mit Herkunft: «kern» aus
 * `reglementskern`, «recht» aus dem Rest von `reglementsrecht`, sonst «code» (Stand, Handlung, Standardsätze).
 */
const saetzeArg = process.argv.indexOf('--saetze');
if (saetzeArg > 0) {
	const wahl = process.argv[saetzeArg + 1];
	for (const id of wahl === 'alle' ? zeilen.map((z) => z.id) : wahl.split(',')) {
		const k = rw.knoten.find((x) => x.id === id);
		if (!k) throw new Error(`«${id}» fehlt in Fassung ${rw.fassung}.`);
		const text = karteMitReglement(ergebniskarte(rw, k), null, null, null, null, undefined, erfordernisAusKnoten(rw, k))
			.reglementsvorbehalt;
		const kern = k.reglementskern ?? '';
		const recht = k.reglementsrecht ?? '';
		console.log(`\n### \`${id}\`\n`);
		(saetze(text) as string[]).forEach((s, i) => {
			const herkunft = kern.includes(s) ? 'kern' : recht.includes(s) ? 'recht' : 'code';
			console.log(`${i + 1}. [${herkunft}, ${s.length}] ${s}`);
		});
	}
}
