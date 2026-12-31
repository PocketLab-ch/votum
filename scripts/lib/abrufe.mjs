/**
 * Findet Aufrufe (GET und Ladefunktionen), die in den Verlauf schreiben, ohne vorher
 * `istEigenerAbruf` zu fragen. Aufrufer: `tests/waechter/abrufe.test.ts`.
 */
import { relative, resolve } from 'node:path';
import ts from 'typescript';
import { istFunktion, leseQuelltext } from './aufrufe.mjs';

/**
 * @param {string} wurzel
 * @returns {{ abrufe: number, gesperrt: number, stellen: { datei: string, zeile: number, weg: string[] }[] }}
 */
export function schreibendeAbrufe(wurzel) {
	const { basis, dateien, programm, kommtAus, funktionZu } = leseQuelltext(wurzel);
	const audit = resolve(basis, 'src/lib/server/audit.ts');
	const abruf = resolve(basis, 'src/lib/server/eigenerabruf.ts');

	/** Was eine Funktion ruft, einmal gelesen. @type {Map<any, { schreibt: boolean, ziele: Map<any, string> }>} */
	const gelesen = new Map();
	/** @param {any} f */
	const lies = (f) => {
		const schon = gelesen.get(f);
		if (schon) return schon;
		const aus = { schreibt: false, ziele: new Map() };
		/** @param {any} n */
		const gehe = (n) => {
			if (ts.isTypeNode(n)) return;
			if (ts.isIdentifier(n) && !(istFunktion(n.parent) && n.parent.name === n)) {
				if (kommtAus(n, 'schreibeVerlauf', audit)) aus.schreibt = true;
				const g = funktionZu(n);
				if (g && !aus.ziele.has(g)) aus.ziele.set(g, n.text);
			}
			ts.forEachChild(n, gehe);
		};
		gehe(f);
		gelesen.set(f, aus);
		return aus;
	};
	/** Der Weg von einer Funktion bis zum Schreiben, oder `null`. @type {Map<any, string[] | null>} */
	const bekannt = new Map();
	/** @param {any} funktion @returns {string[] | null} */
	const wegZumVerlauf = (funktion) => {
		const schon = bekannt.get(funktion);
		if (schon !== undefined) return schon;
		/** @type {{ f: any, weg: string[] }[]} */
		const reihe = [{ f: funktion, weg: [] }];
		const gesehen = new Set([funktion]);
		for (const { f, weg } of reihe) {
			const { schreibt, ziele } = lies(f);
			if (schreibt) {
				bekannt.set(funktion, [...weg, 'schreibeVerlauf']);
				return [...weg, 'schreibeVerlauf'];
			}
			for (const [g, name] of ziele) {
				// Wer nachweislich nicht hinführt, führt auch von hier aus nicht hin.
				if (gesehen.has(g) || bekannt.get(g) === null) continue;
				gesehen.add(g);
				reihe.push({ f: g, weg: [...weg, name] });
			}
		}
		// Keine von ihnen führt hin, sonst wäre die Suche oben zu Ende gewesen.
		for (const f of gesehen) bekannt.set(f, null);
		return null;
	};
	/** Ob die Bedingung den eigenen Abruf verlangt: allein oder mit `&&` verbunden. @param {any} e @returns {boolean} */
	const verlangtEigenen = (e) => {
		if (ts.isParenthesizedExpression(e)) return verlangtEigenen(e.expression);
		if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)
			return verlangtEigenen(e.left) || verlangtEigenen(e.right);
		return ts.isCallExpression(e) && ts.isIdentifier(e.expression) && kommtAus(e.expression, 'istEigenerAbruf', abruf);
	};

	let abrufe = 0;
	let gesperrt = 0;
	/** @type {{ datei: string, zeile: number, weg: string[] }[]} */
	const stellen = [];
	for (const pfad of dateien) {
		const name = relative(basis, pfad).replaceAll('\\', '/');
		const gesucht = /^src\/routes\/.*\+server\.ts$/.test(name) ? 'GET' : /\+(page|layout)\.server\.ts$/.test(name) ? 'load' : null;
		if (!gesucht) continue;
		const quelle = /** @type {any} */ (programm.getSourceFile(pfad));
		/** @param {any} n */
		const gehe = (n) => {
			if (ts.isTypeNode(n)) return;
			if (ts.isIfStatement(n) && verlangtEigenen(n.expression)) {
				gesperrt++;
				gehe(n.expression);
				if (n.elseStatement) gehe(n.elseStatement);
				return;
			}
			if (ts.isIdentifier(n)) {
				const f = kommtAus(n, 'schreibeVerlauf', audit) ? [] : funktionZu(n) && wegZumVerlauf(funktionZu(n));
				if (f)
					stellen.push({ datei: name, zeile: quelle.getLineAndCharacterOfPosition(n.getStart()).line + 1, weg: [n.text, ...f] });
			}
			ts.forEachChild(n, gehe);
		};
		for (const s of quelle.statements) {
			if (ts.isFunctionDeclaration(s) && s.name?.text === gesucht && s.body) {
				abrufe++;
				gehe(s.body);
			}
			if (!ts.isVariableStatement(s)) continue;
			for (const d of s.declarationList.declarations) {
				if (!ts.isIdentifier(d.name) || d.name.text !== gesucht || !d.initializer) continue;
				abrufe++;
				gehe(d.initializer);
			}
		}
	}
	return { abrufe, gesperrt, stellen };
}
