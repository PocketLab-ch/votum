/**
 * Findet Stellen, die in einer offenen Transaktion eine zweite Verbindung aus
 * dem Vorrat holen. Aufrufer: `scripts/check-verbindungen.mjs`; Gegentest:
 * `tests/waechter/verbindungen.test.ts`.
 *
 * **Warum über den Aufrufgraphen und nicht über ein Muster im Text.** Die
 * zweite Verbindung steht selten dort, wo die Transaktion aufgeht, sondern
 * einige Funktionen tiefer, oft in einer anderen Datei. Gelesen wird deshalb
 * mit dem Compiler von TypeScript, der jeden Namen bis zu seiner Funktion
 * auflöst, auch über Einbindungen hinweg.
 *
 * **Was als «in einer Transaktion» gilt:** der Rückruf an `alsBetreiber`,
 * `ohneBindung`, `inTransaktion` und `sql.begin`, samt allem, was darin steht,
 * und jede Funktion mit einem Parameter vom Typ `TransactionSql` (auch über
 * einen Typnamen der Datei wie `Tx`). **Was als Verbindung gilt:** diese vier Öffner, jeder andere
 * Aufruf an `sql` (`` sql`…` ``, `sql.unsafe`, `sql.reserve`) und `sql` als Wert,
 * etwa als Argument. Auch ein blosses Abfragestück an `sql` zählt, obwohl es
 * keine Verbindung holt: Es gehört an `tx`, und die Regel bleibt so ohne
 * Ausnahme.
 *
 * **Was er nicht sieht:** einen Aufruf über einen Parameter (`arbeit(tx)`), eine
 * Funktion in einem Objekt oder aus einer Hülle (`const holeX = huelle(…)`),
 * einen benannten Rückruf ohne `tx`-Parameter und `sql` unter einem anderen
 * Namen (`const s = sql`). Öffnet dort jemand eine
 * Transaktion, sieht es `tests/db/verbindungsnetz.ts`, sofern ein Datenbanktest
 * den Weg geht. Eine Abfrage unmittelbar an `sql` auf einem solchen Weg sieht
 * keiner von beiden.
 */
import { relative, resolve } from 'node:path';
import ts from 'typescript';

const OEFFNER = ['alsBetreiber', 'ohneBindung', 'inTransaktion'];

/** @param {any} n */
const istFunktion = (n) =>
	ts.isFunctionDeclaration(n) ||
	ts.isFunctionExpression(n) ||
	ts.isArrowFunction(n) ||
	ts.isMethodDeclaration(n);

/**
 * @param {string} wurzel Das Verzeichnis mit `src/` und `package.json`.
 * @returns {{ dateien: string[], oeffnungen: number, stellen: { datei: string, zeile: number, weg: string[] }[] }}
 */
export function verschachtelteVerbindungen(wurzel) {
	const basis = resolve(wurzel);
	const db = resolve(basis, 'src/lib/server/db.ts');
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
	/** @param {any} name @param {string} gesucht */
	const ausDb = (name, gesucht) => {
		const s = ziel(name);
		return s?.name === gesucht && !!s.declarations?.some((d) => resolve(d.getSourceFile().fileName) === db);
	};
	/** @param {any} name @returns {any} */
	const funktionZu = (name) => {
		for (const d of ziel(name)?.declarations ?? []) {
			if ((ts.isFunctionDeclaration(d) || ts.isMethodDeclaration(d)) && d.body) return d;
			if (ts.isVariableDeclaration(d) && d.initializer && istFunktion(d.initializer)) return d.initializer;
		}
		return null;
	};
	/** @param {any} aufruf */
	const oeffner = (aufruf) => {
		const e = aufruf.expression;
		if (ts.isIdentifier(e)) return OEFFNER.find((o) => ausDb(e, o)) ?? null;
		if (
			ts.isPropertyAccessExpression(e) &&
			['begin', 'reserve'].includes(e.name.text) &&
			ts.isIdentifier(e.expression) &&
			ausDb(e.expression, 'sql')
		) {
			return `sql.${e.name.text}`;
		}
		return null;
	};
	/** `tx: postgres.TransactionSql`, unmittelbar oder über `type Tx = …` der Datei. @param {any} p */
	const nimmtTx = (p) => {
		if (!p.type) return false;
		if (/\bTransactionSql\b/.test(p.type.getText())) return true;
		if (!ts.isTypeReferenceNode(p.type) || !ts.isIdentifier(p.type.typeName)) return false;
		return !!ziel(p.type.typeName)?.declarations?.some(
			(d) => ts.isTypeAliasDeclaration(d) && /\bTransactionSql\b/.test(d.type.getText())
		);
	};

	/** Funktionen, die selbst eine Verbindung holen, mit dem Namen des Wegs. @type {Map<any, any>} */
	const unmittelbar = new Map();
	/** Wer wen ruft. @type {Map<any, Set<any>>} */
	const ruft = new Map();
	/** Aufrufe in einer offenen Transaktion. @type {{ knoten: any, name: string, funktion: any }[]} */
	const darin = [];
	let oeffnungen = 0;

	const gelesen = new Set(dateien);
	for (const datei of programm.getSourceFiles()) {
		const pfad = resolve(datei.fileName);
		if (!gelesen.has(pfad) || pfad === db) continue;
		/** @param {any} n @param {any[]} umgebend @param {boolean} offen */
		const gehe = (n, umgebend, offen) => {
			if (ts.isImportDeclaration(n) || ts.isTypeNode(n)) return;
			let innen = umgebend;
			let offenInnen = offen;
			if (istFunktion(n)) {
				innen = [...umgebend, n];
				const eltern = n.parent;
				if (n.parameters.some(nimmtTx)) offenInnen = true;
				if (ts.isCallExpression(eltern) && eltern.arguments.some((a) => a === n) && oeffner(eltern)) offenInnen = true;
			}
			/** @param {string} name @param {any} funktion */
			const merke = (name, funktion) => {
				for (const f of umgebend) {
					if (!funktion) {
						if (!unmittelbar.has(f)) unmittelbar.set(f, name);
						continue;
					}
					if (!ruft.has(f)) ruft.set(f, new Set());
					ruft.get(f)?.add(funktion);
				}
				if (offen) darin.push({ knoten: n, name, funktion });
			};
			if (ts.isIdentifier(n) && n.text === 'sql' && ausDb(n, 'sql')) {
				const e = n.parent;
				const alsObjekt = ts.isPropertyAccessExpression(e) && e.expression === n;
				if (ts.isTaggedTemplateExpression(e)) merke('sql`…`', null);
				else if (!alsObjekt) merke('sql als Wert', null);
				// `begin` und `reserve` zählt der Zweig darunter, `sql.options` ist keine Abfrage.
				else if (ts.isCallExpression(e.parent) && e.parent.expression === e && !['begin', 'reserve'].includes(e.name.text))
					merke(`sql.${e.name.text}`, null);
			}
			if (ts.isCallExpression(n)) {
				const o = oeffner(n);
				if (o) {
					oeffnungen++;
					merke(o, null);
				}
			}
			// Auch ein bloss genannter Name zählt: `liste.map(holeX)` ruft ihn.
			if (ts.isIdentifier(n) && !(istFunktion(n.parent) && n.parent.name === n)) {
				const f = funktionZu(n);
				if (f && !umgebend.includes(f)) merke(n.text, f);
			}
			ts.forEachChild(n, (k) => gehe(k, innen, offenInnen));
		};
		gehe(datei, [], false);
	}

	/** Funktion → der nächste Schritt auf dem Weg zur Verbindung. */
	const holt = new Map(unmittelbar);
	for (let weiter = true; weiter; ) {
		weiter = false;
		for (const [f, ziele] of ruft) {
			if (holt.has(f)) continue;
			const naechstes = [...ziele].find((z) => holt.has(z));
			if (naechstes) {
				holt.set(f, naechstes);
				weiter = true;
			}
		}
	}
	/** @param {any} f */
	const benannt = (f) =>
		f.name?.getText() ?? (ts.isVariableDeclaration(f.parent) ? f.parent.name.getText() : 'Rückruf');
	/** @param {any} f @returns {string[]} */
	const wegVon = (f) => {
		/** @type {string[]} */
		const weg = [];
		while (typeof f !== 'string') {
			weg.push(benannt(f));
			f = holt.get(f);
		}
		return [...weg, f];
	};

	const stellen = darin
		.filter((s) => !s.funktion || holt.has(s.funktion))
		.map((s) => {
			const datei = s.knoten.getSourceFile();
			return {
				datei: relative(basis, datei.fileName).replaceAll('\\', '/'),
				zeile: datei.getLineAndCharacterOfPosition(s.knoten.getStart()).line + 1,
				weg: s.funktion ? wegVon(s.funktion) : [s.name]
			};
		});
	return { dateien, oeffnungen, stellen };
}
