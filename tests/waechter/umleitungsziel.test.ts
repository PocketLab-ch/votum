/**
 * Wächter: Jede Umleitung zielt erkennbar auf einen eigenen Pfad, oder sie
 * erlaubt ein fremdes Ziel ausdrücklich.
 *
 * **Der Anlass** (Umstieg auf SvelteKit 3, Ausrollen 11.12.2026). Kit 3 lehnt
 * `redirect()` auf eine fremde Adresse ohne `{ external: … }` ab. Die Anmeldung
 * über Authentik endete auf dem Betrieb mit 500; Typprüfung, Bau, Tests und
 * alle Durchstiche waren grün, weil keiner sich über Authentik anmeldet. Ob ein
 * Ziel fremd ist, entscheidet sich zur Laufzeit; der Wächter verlangt deshalb,
 * dass es im Code erkennbar ist.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const WURZEL = join(process.cwd(), 'src');

/**
 * Ziele, die kein Literal sind, aber nachweislich ein eigener Pfad, je an die
 * Dateien gebunden, in denen das geprüft ist.
 */
const EIGENE_ZIELE: { ziel: RegExp; dateien: string[]; grund: string }[] = [
	{ ziel: /^sicheresZiel\(/, dateien: [], grund: 'lässt nur Pfade der Anwendung durch (#lib/domain/anmeldewege)' },
	{ ziel: /^bestaetigungsziel\(/, dateien: [], grund: 'wählt aus BESTAETIGUNGSSEITEN (#lib/domain/bestaetigung)' },
	{ ziel: /^zurueckweg\(/, dateien: [], grund: 'baut einen Pfad unter /versammlungen/<id>/ (pruefeRueckweg)' },
	{
		ziel: /^ziel$/,
		dateien: [
			'src/routes/gemeinschaften/[id=kennung]/einspielen/+page.server.ts',
			'src/routes/anmelden/authentik/zurueck/+server.ts'
		],
		grund: 'in einspielen ein Pfad unter /gemeinschaften/<id>/, in anmelden/authentik/zurueck aus sicheresZiel'
	}
];

function dateien(verzeichnis: string): string[] {
	return readdirSync(verzeichnis).flatMap((name) => {
		const voll = join(verzeichnis, name);
		if (statSync(voll).isDirectory()) return dateien(voll);
		return /\.(ts|svelte)$/.test(name) && !name.endsWith('.d.ts') ? [voll] : [];
	});
}

/** Kommentare entfernen, Zeilen erhalten (Zeilennummern bleiben gültig). */
function ohneKommentare(text: string): string {
	return text
		.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
		// Nur ganze Kommentarzeilen und «// » mit Leerzeichen: ein «//» in einer
		// Zeichenkette (`'//fremd'`, `https://`) bleibt stehen.
		.replace(/^\s*\/\/.*$/gm, '')
		.replace(/\s\/\/\s.*$/gm, '');
}

/** Ein eigener Pfad als Literal: beginnt mit «/», aber nicht mit «//». */
const EIGENER_PFAD = /^['`]\/(?!\/)/;

/**
 * Jeder Aufruf von `redirect(` über den ganzen Dateitext, auch umgebrochen,
 * mit Status als Zahl oder Ausdruck. Der Aufruf endet an der schliessenden
 * Klammer derselben Tiefe.
 */
const AUFRUFE = dateien(WURZEL).flatMap((pfad) => {
	const ort = relative(process.cwd(), pfad);
	const text = ohneKommentare(readFileSync(pfad, 'utf8'));
	const funde: { ort: string; zeile: number; ziel: string; aufruf: string }[] = [];
	for (const m of text.matchAll(/(?<![.\w$])redirect\s*\(/g)) {
		let tiefe = 1;
		let i = m.index! + m[0].length;
		while (i < text.length && tiefe > 0) {
			if (text[i] === '(') tiefe++;
			else if (text[i] === ')') tiefe--;
			i++;
		}
		const aufruf = text.slice(m.index!, i);
		const innen = aufruf.slice(aufruf.indexOf('(') + 1, -1);
		// Zweites Argument: nach dem ersten Komma auf oberster Ebene.
		const teile: string[] = [];
		let start = 0;
		let t = 0;
		for (let k = 0; k < innen.length; k++) {
			const c = innen[k];
			if ('([{'.includes(c)) t++;
			else if (')]}'.includes(c)) t--;
			else if (c === ',' && t === 0) {
				teile.push(innen.slice(start, k));
				start = k + 1;
			}
		}
		teile.push(innen.slice(start));
		if (teile.length < 2) continue; // `redirect(` als Name ohne Ziel, etwa im Import
		funde.push({
			ort,
			zeile: text.slice(0, m.index).split('\n').length,
			ziel: teile[1].trim(),
			aufruf: aufruf.replace(/\s+/g, ' ')
		});
	}
	return funde;
});

describe('Umleitungsziel', () => {
	it('findet Umleitungen überhaupt (sonst wäre der Wächter blind)', () => {
		expect(AUFRUFE.length).toBeGreaterThan(40);
	});

	it('zielt auf einen eigenen Pfad oder erlaubt das fremde Ziel ausdrücklich', () => {
		const funde = AUFRUFE.filter(({ ort, ziel, aufruf }) => {
			if (EIGENER_PFAD.test(ziel)) return false;
			// Bedingung, deren beide Zweige eigene Pfade sind.
			const zweige = /^[^?]+\?\s*(['`][^'`]*['`])\s*:\s*(['`][^'`]*['`])$/.exec(ziel);
			if (zweige && EIGENER_PFAD.test(zweige[1]) && EIGENER_PFAD.test(zweige[2])) return false;
			// Nur eine Liste erlaubter Ursprünge; `external: true` erlaubte jedes Ziel.
			if (/external:\s*\[|external:\s*anbieterUrsprung\(\)/.test(aufruf)) return false;
			return !EIGENE_ZIELE.some(
				(e) => e.ziel.test(ziel) && (e.dateien.length === 0 || e.dateien.includes(ort))
			);
		}).map(({ ort, zeile, aufruf }) => `${ort}:${zeile}: ${aufruf}`);
		expect(
			funde,
			'eigenen Pfad als Literal schreiben, in EIGENE_ZIELE begründen oder { external: [...] } setzen'
		).toEqual([]);
	});
});
