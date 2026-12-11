/**
 * Fassung 2026-12-02: Pfandrecht, eigener Beschluss und Traktandum in der Begründung von
 * `k-prozessfuehrung` (F-1) und die Probe zur eingetragenen Partnerin an jedem Ergebnis (Nr 47). Hier die
 * Proben, dass die zwei Ersetzungen je an ihrer einen Stelle greifen, der Block hinter den geprüften Sätzen
 * steht und in der Reihenfolge der Website, die Website ihre Sätze behält, kein neuer Satz länger als 180
 * Zeichen ist und sonst nichts sich ändert. Dass die Website die drei Sätze genau einmal trägt, prüft der
 * Export selbst (`scripts/quorumsbaum-export.mjs`, Probe «F-1 auf der Website», im Prüflauf über
 * `scripts/check-abzug.mjs`).
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	AN_JEDEM_ERGEBNIS,
	NR47_ANWENDUNG,
	OHNE_ZAHLEN,
	EIGENER_BESCHLUSS,
	ERNEUERN,
	ERSETZUNGEN,
	F1_ANWENDUNG,
	PARTNER_ANWENDUNG,
	PFANDRECHT_ANWENDUNG,
	PROBE_SCHLUSS,
	TRAKTANDUM_ANWENDUNG,
	nachDieserFassung
} from '#lib/rules/quorum-2026-12-02.js';
import {
	PARTNER_ANWENDUNG as PARTNER_ANWENDUNG_VORHER,
	PARTNER_SAETZE,
	PARTNER_WEBSITE,
	PFANDRECHT,
	TRAKTANDUM,
	nachDieserFassung as nachDerVorfassung
} from '#lib/rules/quorum-2026-12-01.js';
import { IM_VORAUS_NUR_ANWENDUNG } from '#lib/rules/quorum-2026-11-24.js';

const NEU = holeRegelwerk('2026-12-02');
const VOR = holeRegelwerk('2026-12-01');
const PROZESS_ID = 'k-prozessfuehrung';

/** Jede Zeichenkette des Regelwerks mit ihrem Pfad; Knoten und Fragen mit Kennung statt Stelle. */
function texte(rw: Regelwerk): [string, string][] {
	const aus: [string, string][] = [];
	const lauf = (w: unknown, pfad: string): void => {
		if (typeof w === 'string') aus.push([pfad, w]);
		else if (Array.isArray(w)) w.forEach((x, i) => lauf(x, `${pfad}[${(x as { id?: string })?.id ?? i}]`));
		else if (w && typeof w === 'object') for (const [k, v] of Object.entries(w)) lauf(v, `${pfad}.${k}`);
	};
	lauf(rw, '');
	return aus;
}

/** Die Pfade, an denen ein Satz steht, je Vorkommen einmal. */
const stellen = (rw: Regelwerk, satz: string) =>
	texte(rw).flatMap(([pfad, t]) => Array<string>(t.split(satz).length - 1).fill(pfad));

/** Die Vorfassung mit den Ersetzungen dieser Fassung. */
const ersetzt = (): Regelwerk =>
	JSON.parse(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(VOR)));

const karte = (rw: Regelwerk) => rw.knoten.find((k) => k.id === PROZESS_ID)!;

describe('Fassung 2026-12-02', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('führt die zwei Ersetzungen je an einer Stelle aus, beide an der Prozessführung', () => {
		expect(ERSETZUNGEN.map(([, , n]) => n)).toEqual([1, 1]);
		for (const [alt, neu] of ERSETZUNGEN) {
			// Beide hängen an: Der alte Wortlaut ist der Anfang oder ein Teil des neuen.
			const vorher = stellen(VOR, alt);
			expect(vorher).toHaveLength(1);
			expect(vorher[0]).toMatch(new RegExp(`^\\.knoten\\[${PROZESS_ID}\\]`));
			expect(stellen(NEU, neu)).toEqual(vorher);
			expect(stellen(VOR, neu)).toEqual([]);
		}
	});

	it('bildet mit `nachDieserFassung` jeden bisherigen Wortlaut auf den neuen ab', () => {
		for (const [alt, neu] of ERSETZUNGEN) {
			expect(nachDerVorfassung(alt)).toBe(alt);
			expect(nachDieserFassung(alt)).toBe(neu);
		}
	});

	it('trägt Pfandrecht, eigenen Beschluss und Traktandum in der Begründung, hinter den geprüften Sätzen (F-1)', () => {
		const b = karte(NEU).begruendung;
		const i = (t: string) => {
			const n = b.indexOf(t);
			expect(n, t).toBeGreaterThan(-1);
			return n;
		};
		// Satz davor und danach: der Schluss der Sätze nur für die Anwendung, dann der Eilweg.
		expect(IM_VORAUS_NUR_ANWENDUNG.trim().endsWith(ERNEUERN)).toBe(true);
		expect(b).toContain(`${ERNEUERN} ${F1_ANWENDUNG} In dringenden Fällen darf die Verwaltung handeln`);
		// In der Reihenfolge der Website, und hinter dem Satz zum Bundesgericht der Anwendung.
		expect(i('(BGer 5A_590/2011 E. 8.3; Rz. 89a ad Art. 712t)')).toBeLessThan(i(PFANDRECHT_ANWENDUNG));
		expect(i(PFANDRECHT_ANWENDUNG)).toBeLessThan(i(EIGENER_BESCHLUSS));
		expect(i(EIGENER_BESCHLUSS)).toBeLessThan(i(TRAKTANDUM_ANWENDUNG));
		// Kein «dabei», das auf die neuen Sätze zeigen könnte (K5G6-F-5); der Satz der Website fehlt hier.
		expect(b).not.toMatch(/\bdabei\b/);
		expect(b).not.toContain('Das Bundesgericht hat dabei');
		// Je genau einmal auf der Karte, und nur dort.
		for (const s of saetze(F1_ANWENDUNG) as string[]) {
			expect(stellen(NEU, s), s).toEqual([`.knoten[${PROZESS_ID}].begruendung`]);
			expect(stellen(VOR, s), s).toEqual([]);
		}
	});

	it('nimmt die Sätze der Website, bis auf «für die fälligen Beiträge» und Klage und Pfandrecht im Traktandum', () => {
		expect(PFANDRECHT).toContain(PFANDRECHT_ANWENDUNG.replace('für die fälligen Beiträge', 'für diese Beiträge'));
		expect(PFANDRECHT).toContain(EIGENER_BESCHLUSS);
		// Fachprüfung F1-F-2: Das Traktandum nennt auch, was beschlossen wird.
		expect(TRAKTANDUM.endsWith(` ${TRAKTANDUM_ANWENDUNG.replace(' und nennen Sie darin Klage und Pfandrecht', '')}`)).toBe(true);
		expect(TRAKTANDUM_ANWENDUNG).toContain('nennen Sie darin Klage und Pfandrecht');
	});

	it('nennt die Probe zur Partnerin an jedem Ergebnis, nur in der Anwendung (Nr 47)', () => {
		expect(PARTNER_ANWENDUNG).toBe(
			PARTNER_ANWENDUNG_VORHER.replace(PROBE_SCHLUSS, `${PROBE_SCHLUSS} ${NR47_ANWENDUNG}`)
				.replace('ob das Ergebnis an diesen Stimmen hängt.', 'ob ein Ergebnis an diesen Stimmen hängt.')
				.replace('Hängt das Ergebnis an diesen Stimmen', 'Hängt ein Ergebnis an diesen Stimmen')
		);
		// F1-R2-F-2: Prüfen und Rat an jedem Ergebnis, nicht nur am verkündeten.
		expect(PARTNER_ANWENDUNG).not.toContain('das Ergebnis an diesen Stimmen');
		expect(PARTNER_SAETZE).toContain('ob das Ergebnis an diesen Stimmen hängt.');
		expect(NR47_ANWENDUNG).toBe(`${AN_JEDEM_ERGEBNIS} ${OHNE_ZAHLEN}`);
		expect(PARTNER_ANWENDUNG).toContain(`wie ein Nein zählen. ${NR47_ANWENDUNG} Stimmt die Versammlung geheim ab`);
		// Wo Votum keine Zahlen zeigt, der sichere Weg (F1-L-1, F1-F-1): qualifiziertes Mehr, Köpfe aller Eigentümer.
		expect(OHNE_ZAHLEN).toContain('«dasselbe Ergebnis»');
		// Runde 2, Variante B: Köpfe und Wertquoten aller, auch unter L1, und das strengere Mehr des Reglements.
		expect(OHNE_ZAHLEN).toContain('mit diesen Stimmen als Nein mehr als die Hälfte aller Eigentümer zustimmt');
		expect(OHNE_ZAHLEN).toContain('mehr als die Hälfte aller Wertquoten');
		expect(OHNE_ZAHLEN).toContain('die abwesenden Eigentümer und die im Ausstand, mit Kopf und Wertquote');
		expect(OHNE_ZAHLEN).toContain('Verlangt eine hinterlegte Bestimmung Ihres Reglements ein strengeres Mehr');
		expect(JSON.stringify(karte(NEU).hinweise)).toContain(JSON.stringify(PARTNER_ANWENDUNG).slice(1, -1));
		// Die Website rechnet keine Ergebnisse und behält ihre Sätze.
		for (const s of saetze(NR47_ANWENDUNG) as string[]) {
			expect(PARTNER_SAETZE).not.toContain(s);
			expect(PARTNER_WEBSITE).not.toContain(s);
		}
	});

	it('hält jeden neuen Satz bei höchstens 180 Zeichen', () => {
		for (const s of [...saetze(F1_ANWENDUNG), ...saetze(PARTNER_ANWENDUNG)] as string[])
			expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});

	it('ändert sonst nichts: Mehr, Typen, Fragen und Lesarten wie in der Vorfassung', () => {
		const { fassung: _f1, freigabevermerk: v1, ...neu } = NEU;
		const { fassung: _f2, freigabevermerk: v2, ...vor } = ersetzt();
		expect(neu).toEqual(vor);
		expect(v1.startsWith(v2)).toBe(true);
		expect(NEU.fragen).toEqual(VOR.fragen);
		for (const k of NEU.knoten) {
			const v = VOR.knoten.find((x) => x.id === k.id)!;
			expect([k.typ, k.kopfbasis, k.quotenbasis, k.rechtsgrundlage, k.lesart], k.id).toEqual([
				v.typ,
				v.kopfbasis,
				v.quotenbasis,
				v.rechtsgrundlage,
				v.lesart
			]);
			if (k.id !== PROZESS_ID) expect(k, k.id).toEqual(v);
		}
	});

	it('lässt die Vorfassung unangetastet', () => {
		const b = karte(VOR).begruendung;
		expect(b).toContain(ERNEUERN);
		expect(b).not.toContain('definitive Eintragung des Pfandrechts');
		expect(JSON.stringify(VOR)).not.toContain(AN_JEDEM_ERGEBNIS);
	});

	it('nennt im Freigabevermerk, was die Anwendung neu trägt', () => {
		const zusatz = NEU.freigabevermerk.slice(VOR.freigabevermerk.length);
		expect(zusatz).toContain('definitive Eintragung des Pfandrechts');
		expect(zusatz).toContain('eigenes Traktandum, das Klage und Pfandrecht nennt');
		// Laienprüfung F1-L-5: auch Nr 47, wie die Vermerke davor jede Änderung nennen.
		expect(zusatz).toContain('an jedem Ergebnis');
		for (const s of saetze(zusatz.trim()) as string[]) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
