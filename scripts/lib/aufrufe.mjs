/**
 * Der Quelltext unter `src/` mit aufgelösten Namen, für Wächter, die einem Aufruf bis
 * zu seiner Funktion folgen (`verbindungen.mjs`, `abrufe.mjs`).
 */
import { resolve } from 'node:path';
import ts from 'typescript';

/** @param {any} n */
export const istFunktion = (n) =>
	ts.isFunctionDeclaration(n) ||
	ts.isFunctionExpression(n) ||
	ts.isArrowFunction(n) ||
	ts.isMethodDeclaration(n);

/** @param {string} wurzel Das Verzeichnis mit `src/` und `package.json`. */
export function leseQuelltext(wurzel) {
	const basis = resolve(wurzel);
	const dateien = ts.sys
		.readDirectory(resolve(basis, 'src'), ['.ts'])
		.map((d) => resolve(d))
		.filter((d) => !d.endsWith('.d.ts'));
	// Eigene Optionen statt der `tsconfig.json`: Die erbt von einer Datei, die
	// erst `svelte-kit sync` erzeugt. `#lib/…` löst `package.json` auf.
	const programm = ts.createProgram(dateien, {
		target: ts.ScriptTarget.ESNext,
		module: ts.ModuleKind.ESNext,
		moduleResolution: ts.ModuleResolutionKind.Bundler,
		allowImportingTsExtensions: true,
		noEmit: true,
		skipLibCheck: true,
		types: []
	});
	const pruefer = programm.getTypeChecker();

	/** @param {any} name */
	const ziel = (name) => {
		const s = pruefer.getSymbolAtLocation(name);
		return s && s.flags & ts.SymbolFlags.Alias ? pruefer.getAliasedSymbol(s) : s;
	};
	/** @param {any} name @param {string} gesucht @param {string} datei */
	const kommtAus = (name, gesucht, datei) => {
		const s = ziel(name);
		return s?.name === gesucht && !!s.declarations?.some((d) => resolve(d.getSourceFile().fileName) === datei);
	};
	/** @param {any} name @returns {any} */
	const funktionZu = (name) => {
		for (const d of ziel(name)?.declarations ?? []) {
			if ((ts.isFunctionDeclaration(d) || ts.isMethodDeclaration(d)) && d.body) return d;
			if (ts.isVariableDeclaration(d) && d.initializer && istFunktion(d.initializer)) return d.initializer;
		}
		return null;
	};
	return { basis, dateien, programm, ziel, kommtAus, funktionZu };
}
