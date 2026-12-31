/**
 * Wächter: Jede Absendung wird auf der Seite angewendet, auf der das Formular
 * steht.
 *
 * **Der Anlass** (Umstieg auf SvelteKit 3, Codeprüfung 11.12.2026). Seit
 * Kit 3 navigiert `update()` nach dem Absenden zur Adresse der Aktion, sobald
 * sie nicht die aktuelle ist. Ein Formular mit `action="?/aktion"` ersetzt im
 * Browser den ganzen Abfrageteil, und auf einer Seite mit `?stichtag=…` liesse
 * jede Absendung den Filter fallen. Bis Kit 2 blieb das Ergebnis an Ort und
 * Stelle; darauf sind die Masken gebaut. Kein Test der Anwendung sieht das,
 * weil es nur im Browser geschieht.
 *
 * Drei Wege führen zum Standardverhalten von Kit: blosses `use:enhance`, ein
 * `update()` ohne `navigate: false` und ein Rückruf, der nichts zurückgibt.
 * Der Wächter erkennt sie in den Formen, die im Haus vorkommen. Nicht sehen
 * kann er eine SubmitFunction in einer Variablen, die in einem Zweig nichts
 * zurückgibt, ein bedingtes `return` im Rückruf und `update` als Referenz.
 * Deshalb führt er die eigenen Rückrufe als Positivliste (`EIGENE` unten):
 * Ein neuer wird rot und braucht den Blick bei der Codeprüfung, bevor er auf
 * die Liste kommt. Die Liste vertraut dem Namen, nicht dem Rumpf: Wer einen
 * eingetragenen Rückruf ändert, prüft ihn bei der Codeprüfung selbst. Ein
 * Baumwächter über den Svelte-Parser hätte geschätzt 150 bis 200 Zeilen
 * gekostet, für eine Lücke ohne Fall (Entscheid 12.12.2026). Der
 * Ersatz ist `anOrt` oder `absenden()` aus `src/lib/absenden.ts`, dort steht
 * die Begründung.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const WURZEL = join(process.cwd(), 'src');

function dateien(verzeichnis: string): string[] {
	return readdirSync(verzeichnis).flatMap((name) => {
		const voll = join(verzeichnis, name);
		if (statSync(voll).isDirectory()) return dateien(voll);
		return /\.(svelte|ts)$/.test(name) ? [voll] : [];
	});
}

/** Zeilen ohne Kommentare: `//`, Zeilen eines Blockkommentars, HTML-Kommentare nicht. */
function codezeilen(text: string): { nr: number; zeile: string }[] {
	return text
		.split('\n')
		.map((zeile, i) => ({ nr: i + 1, zeile }))
		.filter(({ zeile }) => !/^\s*(\/\/|\*|\/\*)/.test(zeile));
}

/**
 * Die eigenen Rückrufe, alle am 11.12.2026 von Hand durchgesehen: Jeder Weg
 * endet in `update({ …, navigate: false })` oder ruft `update` nicht.
 * `Rückruf` steht für eine Pfeilfunktion direkt im Attribut, sonst der Name.
 * Die vier `nach…` sind Konstanten aus `absenden({…})`; sie stehen hier, weil
 * der Wächter nur den Namen im Attribut sieht.
 * Wer hier einträgt, hat den neuen Rückruf auf diese Frage geprüft.
 */
const EIGENE = [
	'src/lib/components/Antragspruefung.svelte: Rückruf',
	'src/lib/components/Antragspruefung.svelte: merkeAbweichung',
	'src/lib/components/Papierentscheid.svelte: nachNachtrag',
	'src/lib/components/Papierentscheid.svelte: nachRuecknahme',
	...Array(13).fill('src/routes/betreiber/dienste/+page.svelte: handlung'),
	...Array(2).fill('src/routes/tage/[id=kennung]/geschaefte/+page.svelte: Rückruf'),
	'src/routes/versammlungen/[id=kennung]/anwesenheit/+page.svelte: nachEinlass',
	'src/routes/versammlungen/[id=kennung]/anwesenheit/+page.svelte: nachPruefung',
	'src/routes/versammlungen/[id=kennung]/einlass/+page.svelte: nachEinlass',
	'src/routes/versammlungen/[id=kennung]/einlass/+page.svelte: nachPruefung',
	'src/routes/versammlungen/[id=kennung]/protokoll/+page.svelte: Rückruf',
	'src/routes/versammlungen/[id=kennung]/traktanden/[traktandumId]/erfordernis/+page.svelte: Rückruf',
	'src/routes/versammlungen/[id=kennung]/vorbereitung/+page.svelte: Rückruf',
	// Reicht an `anOrt` durch und sperrt nur die Knöpfe (30.12.2026).
	...Array(3).fill('src/routes/z/+page.svelte: mitKarte')
];

/**
 * Was in `use:enhance={…}` steht: `absenden(` und `anOrt` sind geprüft, alles
 * andere eigen. Ein umgebrochenes `use:enhance={` am Zeilenende sähe der
 * Ausdruck nicht; es gilt als `umgebrochen` und steht nie auf der Liste.
 */
function eigeneRueckrufe(ort: string, text: string): string[] {
	return codezeilen(text).flatMap(({ zeile }) =>
		/use:enhance=\{\s*$/.test(zeile) ? [`${ort}: umgebrochen`] : [...zeile.matchAll(/use:enhance=\{\s*(async\b|\(|[A-Za-z_$][\w$]*)/g)]
			.map((m) => (m[1] === '(' || m[1] === 'async' ? 'Rückruf' : m[1]))
			.filter((anfang) => anfang !== 'absenden' && anfang !== 'anOrt')
			.map((anfang) => `${ort}: ${anfang}`)
	);
}

const ALLE = dateien(WURZEL).map((pfad) => ({ ort: relative(process.cwd(), pfad), text: readFileSync(pfad, 'utf8') }));

describe('Absendeort', () => {
	it('findet Formulare überhaupt (sonst wäre der Wächter blind)', () => {
		const mitEnhance = ALLE.filter((d) => d.text.includes('use:enhance={'));
		expect(mitEnhance.length).toBeGreaterThan(20);
	});

	it('kennt kein blosses use:enhance', () => {
		const funde = ALLE.flatMap(({ ort, text }) =>
			codezeilen(text)
				.filter(({ zeile }) => /use:enhance(?=[\s>/]|$)/.test(zeile))
				.map(({ nr }) => `${ort}:${nr}`)
		);
		expect(funde, 'use:enhance={anOrt} oder absenden(…) setzen').toEqual([]);
	});

	it('ruft update() nur mit navigate: false', () => {
		const funde = ALLE.flatMap(({ ort, text }) =>
			codezeilen(text)
				.filter(({ zeile }) => /(?<![.\w])update\(/.test(zeile) && !zeile.includes('navigate: false'))
				.map(({ nr, zeile }) => `${ort}:${nr}: ${zeile.trim()}`)
		);
		expect(funde, 'update({ …, navigate: false })').toEqual([]);
	});

	it('kennt nur durchgesehene eigene Rückrufe (Positivliste)', () => {
		const funde = ALLE.flatMap(({ ort, text }) => eigeneRueckrufe(ort, text)).sort();
		expect(funde, 'neuen Rückruf auf navigate: false prüfen und in EIGENE eintragen, oder absenden() nehmen').toEqual(
			[...EIGENE].sort()
		);
	});

	it('erkennt einen neuen eigenen Rückruf (Gegenprobe am Wegwerftext)', () => {
		const text = '<form use:enhance={eigener}></form>\n<form use:enhance={() => async ({ update }) => update()}></form>\n<form use:enhance={anOrt}></form>\n<form use:enhance={absenden({ reset: false })}></form>\n<form use:enhance={\n\tanOrt}></form>';
		expect(eigeneRueckrufe('x.svelte', text)).toEqual(['x.svelte: eigener', 'x.svelte: Rückruf', 'x.svelte: umgebrochen']);
	});

	it('lässt keinen Rückruf in use:enhance ohne Rückgabe', () => {
		// `use:enhance={() => { … }}` mit Block: Ohne `return` nimmt Kit sein
		// eigenes `update()`, und das navigiert.
		const funde = ALLE.flatMap(({ ort, text }) =>
			[...text.matchAll(/use:enhance=\{(?:async\s*)?\([^)]*\)\s*=>\s*\{([\s\S]*?)\n\s*\}\}/g)]
				.filter((m) => !/\breturn\b/.test(m[1]))
				.map((m) => `${ort}: ${m[0].split('\n')[0].trim()}`)
		);
		expect(funde, 'Rückruf gibt `async ({ update }) => update({ navigate: false })` zurück').toEqual([]);
	});
});
