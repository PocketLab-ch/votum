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
 * zurückgibt, und ein bedingtes `return` im Rückruf; dort hilft nur der
 * Blick bei der Codeprüfung. Der Ersatz ist `anOrt` aus
 * `src/lib/absenden.ts`, dort steht die Begründung.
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
