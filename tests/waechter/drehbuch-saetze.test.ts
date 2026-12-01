/**
 * Die abgeschriebenen Sätze der Drehbücher gegen ihre Quelle (S4-6).
 *
 * **Der Anlass** (Featureprüfung Schritt 4, B5). `lesarten-l13` und
 * `qualifiziert-je-einheit` tragen die erwarteten Sätze von Hand, mit Absicht:
 * Ein Drehbuch, das sie aus der Quelle nähme, prüfte nur, dass die Seite zeigt,
 * was die Quelle sagt. Ändert sich ein Satz, merkt es aber niemand, bis das
 * Drehbuch von Hand läuft. Hier wird gemessen, dass jeder Satz in einem Text
 * unter `src/lib/domain` oder `src/lib/server` vorkommt oder
 * in der geltenden Fassung des Regelwerks. Nicht in den Fassungsdateien: Die
 * alten bleiben stehen, und ein abgelöster Satz stünde dort weiter.
 *
 * Gelesen werden Konstanten in Grossbuchstaben mit mindestens `MINDESTENS`
 * Zeichen. Verkettungen sind zusammengesetzt, eine Lücke (`${…}`) und ein
 * Bezeichner in der Kette stehen für beliebigen Text. Ein Satz, den erst die
 * Laufzeit baut oder der als Gegenteil («darf nicht mehr dastehen») erwartet
 * wird, steht mit Grund in `OHNE_QUELLE`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { holeRegelwerk } from '$lib/rules';

const MINDESTENS = 30;
const LUECKE = '\u0000';
const DREHBUECHER = ['lesarten-l13.mjs', 'qualifiziert-je-einheit.mjs'];

/** Je Drehbuch: Konstanten ohne Quelle, mit Grund. */
const OHNE_QUELLE: Record<string, Record<string, string>> = {
	'lesarten-l13.mjs': {
		AUSSTAND_BESCHLUSS_VORLAGE: 'mit Zahlen, zur Laufzeit gebaut',
		AUSSTAND_RUECKKOMMEN_VORLAGE: 'mit Zahlen, zur Laufzeit gebaut',
		GERICHT_FOLGT: 'mehrere Lücken (`${wort}`)',
		KLAUSEL_FUNDSTELLE: 'Eingabe des Drehbuchs',
		KLAUSEL_KARTE_2: 'Zweige eines Ternärs',
		L1_GLEICH: 'mehrere Lücken',
		L1_GLEICH_VORLAGE: 'Quelltext, im Drehbuch selbst an auszaehlung.ts gebunden',
		REGEL_FUNDSTELLE: 'Eingabe des Drehbuchs',
		REGEL_SICHER: 'Zweige eines Ternärs',
		T_REGLEMENT: 'Eingabe des Drehbuchs',
		VERLANGT_ANWESENDE: 'Teilsatz aus mehreren Lücken',
		W4A_2: 'abgelöst; das Drehbuch prüft, dass er fehlt',
		ZWEITES_VORLAGE: 'mit Zahlen, zur Laufzeit gebaut'
	},
	'qualifiziert-je-einheit.mjs': {
		VERGLEICH_LEITUNG: 'mehrere Lücken (`vergleichZaehltLeitung`)'
	}
};

function ganz(knoten: ts.Node): string | null {
	if (ts.isStringLiteralLike(knoten)) return knoten.text;
	if (ts.isTemplateExpression(knoten)) {
		return knoten.head.text + knoten.templateSpans.map((s) => LUECKE + s.literal.text).join('');
	}
	if (ts.isParenthesizedExpression(knoten)) return ganz(knoten.expression);
	if (ts.isBinaryExpression(knoten) && knoten.operatorToken.kind === ts.SyntaxKind.PlusToken) {
		return (ganz(knoten.left) ?? LUECKE) + (ganz(knoten.right) ?? LUECKE);
	}
	return null;
}

/** Jeder Text einer Quelldatei, Verkettungen zusammengesetzt. */
function texte(datei: string): string[] {
	const sf = ts.createSourceFile(datei, readFileSync(datei, 'utf8'), ts.ScriptTarget.Latest, true);
	const raus: string[] = [];
	const besuch = (k: ts.Node): void => {
		const t = ganz(k);
		if (t !== null && t.length >= 20) {
			raus.push(t);
			return;
		}
		ts.forEachChild(k, besuch);
	};
	besuch(sf);
	return raus;
}

/** Die Konstanten eines Drehbuchs, auch die Einträge einer Liste. */
function konstanten(datei: string): [string, string][] {
	const sf = ts.createSourceFile(datei, readFileSync(datei, 'utf8'), ts.ScriptTarget.Latest, true);
	const raus: [string, string][] = [];
	for (const s of sf.statements) {
		if (!ts.isVariableStatement(s)) continue;
		for (const d of s.declarationList.declarations) {
			if (!ts.isIdentifier(d.name) || !/^[A-Z][A-Z0-9_]+$/.test(d.name.text) || !d.initializer) continue;
			const werte = ts.isArrayLiteralExpression(d.initializer) ? [...d.initializer.elements] : [d.initializer];
			werte.forEach((w, i) => {
				const t = ganz(w);
				if (t !== null && t.length >= MINDESTENS) raus.push([werte.length > 1 ? `${d.name.getText()}[${i}]` : d.name.getText(), t]);
			});
		}
	}
	return raus;
}

/** Jeder Text unter einem Wert der geltenden Fassung. */
function werte(wert: unknown): string[] {
	if (typeof wert === 'string') return [wert];
	return wert && typeof wert === 'object' ? Object.values(wert).flatMap(werte) : [];
}

const QUELLEN = [
	...['src/lib/domain', 'src/lib/server'].flatMap((o) =>
		readdirSync(o)
			.filter((n) => n.endsWith('.ts'))
			.flatMap((n) => texte(join(o, n)))
	),
	...werte(holeRegelwerk())
];

/** Wie weit der Anfang von `satz` das Ende von `vorn` bildet. */
function anfangsstueck(satz: string, vorn: string): number {
	for (let n = Math.min(satz.length, vorn.length); n > 0; n--) if (vorn.endsWith(satz.slice(0, n))) return n;
	return 0;
}

/** Wie weit das Ende von `satz` den Anfang von `hinten` bildet. */
function endstueck(satz: string, hinten: string): number {
	for (let n = Math.min(satz.length, hinten.length); n > 0; n--) if (hinten.startsWith(satz.slice(-n))) return n;
	return 0;
}

/** Ob der Satz in einem Text steht, höchstens über eine Lücke hinweg, mit mindestens zwölf Zeichen auf jeder Seite. */
function steht(satz: string): boolean {
	return QUELLEN.some((q) => {
		const stuecke = q.split(LUECKE);
		return stuecke.some((stueck, i) => {
			if (stueck.includes(satz)) return true;
			if (i === 0) return false;
			const vorn = anfangsstueck(satz, stuecke[i - 1]);
			const hinten = endstueck(satz, stueck);
			return vorn >= 12 && hinten >= 12 && vorn + hinten <= satz.length;
		});
	});
}

describe.each(DREHBUECHER)('die Sätze in %s', (name) => {
	const alle = konstanten(join('e2e', name));

	it('werden gelesen', () => {
		expect(alle.length).toBeGreaterThanOrEqual(name.startsWith('lesarten') ? 40 : 6);
		expect(QUELLEN.length).toBeGreaterThan(3000);
	});

	it('stehen so in der Quelle, ausser die genannten', () => {
		const fehlen = alle.filter(([, satz]) => !steht(satz)).map(([k]) => k);
		expect(fehlen.sort()).toEqual(Object.keys(OHNE_QUELLE[name]).sort());
	});
});

it('eine geänderte Quelle fiele auf', () => {
	expect(steht('Dieses Ergebnis zählt die Köpfe je Einheit nach dem Reglement; das verkündete Ergebnis zählt nach dem Gesetz eine Stimme je Eigentümer.')).toBe(true);
	expect(steht('Dieses Ergebnis zählt die Köpfe je Einheit nach dem Reglement, das verkündete Ergebnis zählt nach dem Gesetz eine Stimme je Eigentümer.')).toBe(false);
});
