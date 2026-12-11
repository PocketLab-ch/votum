/**
 * Rechnung zur Probe `kasten-eingefroren.test.ts` und zum Skript `scripts/kasten-eingefroren.ts`: je Fassung eine
 * Prüfsumme über den Kasten «Reglement» jedes Knotens, in den Lagen, die die Seiten zeigen. Ein eigener Ort, damit
 * Probe und Skript nicht auseinanderlaufen.
 *
 * **Die Lagen** (Codeprüfung Block 2, M2): der Kasten aus `ergebniskarte`, ohne hinterlegte Regel, im Miteigentum, mit
 * Enthaltungsklausel, mit einer strengeren und einer milderen hinterlegten Regel (`vorbehaltInWorten` und die
 * angewandte Regel), mit Regel und Klausel zusammen, und je Knoten unter den Lesarten, die die Herleitung umstellen
 * (`knotenNachLesart`: Miteigentum, L2, L3, L4, L6, L9, L11, L12, L13, L17); dazu eine gemischte Regel und eine ohne Köpfe,
 * eine mit Punkten in der Fundstelle. Alle Fundstellen sind erfunden.
 */
import { createHash } from 'node:crypto';
import type { Ergebnisknoten, Regelwerk } from '#lib/domain/regelwerk.js';
import { erfordernisAusKnoten, ergebniskarte, karteImMiteigentum, type Ergebniskarte } from '#lib/domain/entscheidbaum.js';
import { LESARTEN_VORGABE, knotenNachLesart, type Lesartenlage } from '#lib/domain/lesarten.js';
import { karteMitEnthaltung, karteMitReglement, wendeReglementAn } from '#lib/domain/reglement.js';

type Regel = Parameters<typeof wendeReglementAn>[1][number];

export const WAHLEN: Lesartenlage[] = [
	LESARTEN_VORGABE,
	{ ...LESARTEN_VORGABE, miteigentum: true },
	{ ...LESARTEN_VORGABE, L2: 'qualifiziert', L4: 'einfach', L3: 'je_einheit', L6: 'gesetz' },
	{ ...LESARTEN_VORGABE, L9: 'anwesende', L11: 'einfach', L12: 'anwesende', L13: 'alle', L17: 'svit' }
];

function regeln(rw: Regelwerk, k: Ergebnisknoten): Regel[] {
	const e = erfordernisAusKnoten(rw, k);
	const grund = {
		id: 'r1',
		stwegId: 's1',
		geschaeftsart: k.geschaeftsart,
		fundstelle: 'Reglement Art. 9 (erfunden)',
		kopfbasis: e.kopfbasis,
		quotenbasis: e.quotenbasis,
		quotenSchwelle: e.quotenSchwelle,
		enthaltungZaehltMit: true
	};
	return [
		{ ...grund, kopfSchwelle: { zaehler: 3, nenner: 4, art: 'mindestens' } } as unknown as Regel,
		{ ...grund, id: 'r2', kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' }, quotenSchwelle: null } as unknown as Regel,
		// Codeprüfung Schritt 8, Block 3, N2: auch eine gemischte Regel und eine ohne Köpfe; die Fundstelle mit Punkten.
		{
			...grund,
			id: 'r3',
			fundstelle: 'Reglement Art. 12 lit. b, Beschluss vom 1. Mai (erfunden)',
			kopfbasis: 'anwesend_vertreten',
			kopfSchwelle: { zaehler: 3, nenner: 4, art: 'mindestens' },
			quotenbasis: 'anwesend_vertreten',
			quotenSchwelle: { zaehler: 1, nenner: 3, art: 'mindestens' }
		} as unknown as Regel,
		{ ...grund, id: 'r4', kopfbasis: null, kopfSchwelle: null, quotenbasis: 'anwesend_vertreten', quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' } } as unknown as Regel
	];
}

/** Die Karten eines Knotens unter einer Wahl, in fester Reihenfolge. */
export function kartenUnterWahl(rw: Regelwerk, k: Ergebnisknoten, wahl: Lesartenlage): Ergebniskarte[] {
	const enthaltung = { fundstelle: 'Reglement Art. 7 (erfunden)' };
	const knoten = knotenNachLesart(rw, k, wahl);
	const e = erfordernisAusKnoten(rw, knoten);
	const roh = ergebniskarte(rw, knoten);
	const ohne = karteMitReglement(roh, null, null, null, null, undefined, e);
	const mitKlausel = wendeReglementAn(e, [], enthaltung, wahl);
	const karten: Ergebniskarte[] = [roh, ohne, karteImMiteigentum(ohne, false), karteMitEnthaltung(ohne, mitKlausel.enthaltung)];
	for (const regel of regeln(rw, knoten)) {
		for (const einstellung of [null, enthaltung]) {
			const a = wendeReglementAn(e, [regel], einstellung, wahl);
			const mit = karteMitReglement(roh, a.regel, a.vorbehalt, null, null, a.lesart, a.erfordernis, a.verdraengt, a.fondsregel);
			karten.push(karteMitEnthaltung(mit, a.enthaltung));
			karten.push(karteImMiteigentum(mit, a.regel !== null));
		}
	}
	return karten;
}

function kaestenUnterWahl(rw: Regelwerk, k: Ergebnisknoten, wahl: Lesartenlage): string[] {
	return kartenUnterWahl(rw, k, wahl).map((karte) => karte.reglementsvorbehalt);
}

/** Die Kästen eines Knotens in allen Lagen, in fester Reihenfolge. */
export function kaestenEinesKnotens(rw: Regelwerk, k: Ergebnisknoten): string[] {
	const raus: string[] = [];
	for (const wahl of WAHLEN) {
		// Nicht jede Wahl passt an jeden Knoten; dann bricht die Herleitung ab, und die Lage fällt für ihn weg.
		try {
			raus.push(...kaestenUnterWahl(rw, k, wahl));
		} catch {
			raus.push('(Wahl passt nicht)');
		}
	}
	return raus;
}

export function kastenpruefsummen(fassungen: readonly Regelwerk[]): Record<string, string> {
	const raus: Record<string, string> = {};
	for (const rw of fassungen) {
		const teile = rw.knoten.map((k) => [k.id, ...kaestenEinesKnotens(rw, k)]);
		raus[rw.fassung] = createHash('sha256').update(JSON.stringify(teile)).digest('hex');
	}
	return raus;
}
