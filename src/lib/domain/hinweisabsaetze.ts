/**
 * Lange Hinweise an einer Ergebniskarte in Absätzen (ab Fassung 2026-12-20, Schritt 8). Ein eigenes, leichtes Modul,
 * weil die Seite es im Browser braucht und `entscheidbaum.ts` dorthin nicht gehört.
 */
import type { Ergebnisknoten } from './regelwerk';

export type Hinweisabsaetze = NonNullable<Ergebnisknoten['hinweisabsaetze']>;

/**
 * Ein Hinweis in seinen Absätzen (ab 2026-12-20, Schritt 8): geteilt vor jedem Satzanfang, den `regeln` für diesen
 * Hinweis nennen. Ohne Regel ein Absatz. Die Absätze ergeben, mit einem Leerzeichen verbunden, wieder den Hinweis. Ein
 * Satzanfang, der in diesem Wortlaut fehlt (etwa unter einer Lesart, die den Hinweis umschreibt), bricht dort keinen
 * Absatz und nichts ab, denn die Seite soll nicht an einer Darstellung scheitern; dass in der Fassung jeder Anfang
 * trifft, prüft `tests/domain/fassung-2026-12-20.test.ts`.
 */
export function inAbsaetzen(hinweis: string, regeln: Hinweisabsaetze | undefined): string[] {
	const regel = regeln?.find((r) => hinweis.startsWith(r.hinweis));
	if (!regel) return [hinweis];
	const raus: string[] = [];
	let rest = hinweis;
	for (const anfang of regel.absaetze) {
		const bei = rest.indexOf(` ${anfang}`);
		if (bei < 0) continue;
		raus.push(rest.slice(0, bei));
		rest = rest.slice(bei + 1);
	}
	return [...raus, rest];
}
