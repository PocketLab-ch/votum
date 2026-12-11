/**
 * Fassung 2026-11-29 (K5, Gruppe 2, Teil A): lange Sätze geteilt, ohne Änderung des Inhalts. Hier die Proben,
 * dass jeder bisherige Satz verschwunden ist, der neue an genau denselben Stellen steht, die Zahl der Stellen
 * stimmt, `nachDieserFassung` abbildet, kein neuer Satz länger als 180 Zeichen ist und sonst nichts sich ändert.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk, lesartVon } from '#lib/domain/lesarten.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import { ERSETZUNGEN, VERTRAG_UNTERZEICHNEN, nachDieserFassung } from '#lib/rules/quorum-2026-11-29.js';
import { VERTRAG_UNTERZEICHNEN as VERTRAG_UNTERZEICHNEN_AKTUELL } from '#lib/rules/quorum-2026-12-08.js';
import { nachDieserFassung as nachDerVorfassung } from '#lib/rules/quorum-2026-11-28.js';

const NEU = holeRegelwerk('2026-11-29');
const VOR = holeRegelwerk('2026-11-28');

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

/** Die Wahlkarte ohne den Text ihres Ersatzhinweises unter L4, dessen Reihenfolge sich ändert. */
function ohneL4Ersatz(k: Regelwerk['knoten'][number]): Regelwerk['knoten'][number] {
	if (k.id !== 'k-bewirtschaftung-waehlen-erweitert' || !k.lesart) return k;
	return {
		...k,
		lesart: { ...k.lesart, andere: { ...k.lesart.andere, hinweisErsatz: k.lesart.andere.hinweisErsatz?.map((h) => ({ ...h, neu: '' })) } }
	};
}

describe('Fassung 2026-11-29', () => {
	it('ist seit der Fassung 2026-11-30 nicht mehr die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('führt die vierzehn Ersetzungen aus Teil A, A2 vor A7a', () => {
		expect(ERSETZUNGEN.map(([, , n]) => n)).toEqual([1, 3, 3, 3, 4, 3, 1, 1, 1, 1, 1, 2, 1, 1]);
		const a2 = ERSETZUNGEN.findIndex(([alt]) => alt.includes('etwa gemeinschaftliche Teile selbständig vermieten'));
		const a7a = ERSETZUNGEN.findIndex(([alt]) => alt.startsWith('Darf die Bewirtschaftung') && !alt.includes('etwa'));
		expect(a2).toBeGreaterThan(-1);
		expect(a7a).toBeGreaterThan(a2);
		// Der Satz aus A7a steckt weder im alten noch im neuen Satz aus A2.
		expect(ERSETZUNGEN[a2][0]).not.toContain(ERSETZUNGEN[a7a][0]);
		expect(ERSETZUNGEN[a2][1]).not.toContain(ERSETZUNGEN[a7a][0]);
	});

	it.each(ERSETZUNGEN.map(([alt, neu, n]) => [alt.slice(0, 60), alt, neu, n] as const))(
		'«%s…» steht nicht mehr, der neue Satz an denselben Stellen',
		(_kurz, alt, neu, n) => {
			const vorher = stellen(VOR, alt);
			expect(vorher).toHaveLength(n);
			expect(stellen(NEU, alt)).toEqual([]);
			expect(stellen(NEU, neu)).toEqual(vorher);
			expect(stellen(VOR, neu)).toEqual([]);
		}
	);

	it('bildet mit `nachDieserFassung` jeden bisherigen Satz auf den neuen ab', () => {
		for (const [alt, neu] of ERSETZUNGEN) {
			// Die Ersetzungen der Vorfassungen gelten weiter: Hinter A7d hängt seit 2026-11-17 die Wartezeit.
			expect(nachDerVorfassung(alt)).toContain(alt);
			expect(nachDieserFassung(alt)).toBe(nachDerVorfassung(alt).split(alt).join(neu));
			expect(nachDieserFassung(alt)).not.toContain(alt);
		}
		// Ein Wortlaut aus der Fassung 2026-11-13 kommt durch die ganze Kette.
		const karte = (rw: Regelwerk) => JSON.stringify(rw.knoten.find((k) => k.id === 'k-bewirtschaftung-waehlen-erweitert'));
		const alt = holeRegelwerk('2026-11-13').knoten.find((k) => k.id === 'k-bewirtschaftung-waehlen-erweitert')!.begruendung;
		expect(karte(NEU)).toContain(nachDieserFassung(alt));
	});

	it('hält jeden neuen Satz bei höchstens 180 Zeichen', () => {
		for (const [, neu] of ERSETZUNGEN) {
			for (const s of saetze(neu) as string[]) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		}
	});

	it('ändert sonst nichts: Mehr, Typen, Fragen und Lesarten wie in der Vorfassung', () => {
		const { fassung: _f1, freigabevermerk: v1, ...neu } = NEU;
		const { fassung: _f2, freigabevermerk: v2, ...vor } = ersetzt();
		// Bis auf die Reihenfolge im Ersatzhinweis unter L4 «Einfaches Mehr» (eigener Test unten).
		expect({ ...neu, knoten: neu.knoten.map(ohneL4Ersatz) }).toEqual({ ...vor, knoten: vor.knoten.map(ohneL4Ersatz) });
		expect(v1.startsWith(v2)).toBe(true);
		expect(NEU.fragen).toEqual(VOR.fragen);
		for (const k of NEU.knoten) {
			const v = VOR.knoten.find((x) => x.id === k.id)!;
			expect([k.typ, k.kopfbasis, k.quotenbasis, k.rechtsgrundlage, k.lesart], k.id).toEqual([
				v.typ,
				v.kopfbasis,
				v.quotenbasis,
				v.rechtsgrundlage,
				v.lesart === undefined
					? undefined
					: expect.objectContaining({
							kennung: v.lesart.kennung,
							andere: expect.objectContaining({ typ: v.lesart.andere.typ, kopfbasis: v.lesart.andere.kopfbasis })
						})
			]);
		}
		// Geändert sind nur die drei Karten aus Teil A und die Erklärung zu Art. 647d Abs. 1.
		const geaendert = NEU.knoten
			.filter((k) => JSON.stringify(k) !== JSON.stringify(VOR.knoten.find((x) => x.id === k.id)))
			.map((k) => k.id);
		expect(geaendert.sort()).toEqual(['k-ausschlussklage', 'k-bewirtschaftung-waehlen-erweitert', 'k-reglement-quoren']);
	});

	it('stellt unter L4 «Einfaches Mehr» die Sätze zur Wahl vor den Absatz zur Übertragung (Laien K5G2-L-1)', () => {
		const neu = NEU.knoten.find((x) => x.id === 'k-bewirtschaftung-waehlen-erweitert')!.lesart!.andere.hinweisErsatz![0].neu;
		const vor = ersetzt().knoten.find((x) => x.id === 'k-bewirtschaftung-waehlen-erweitert')!.lesart!.andere.hinweisErsatz![0].neu;
		expect(vor.startsWith('Soll die Bewirtschaftung Kompetenzen über die gewöhnliche Verwaltung hinaus erhalten')).toBe(true);
		expect(neu.startsWith('Die Bewirtschaftung darf hier nach Reglement oder Verwaltungsvertrag')).toBe(true);
		expect(neu.endsWith('lesen Sie den Vertrag deshalb vor der Versammlung nach.')).toBe(true);
		expect(neu.indexOf('Den Verwaltungsvertrag unterzeichnet')).toBeLessThan(neu.indexOf('Soll die Bewirtschaftung Kompetenzen'));
		// Dieselben Sätze, nur in anderer Folge.
		const saetze = (s: string) => s.split(/(?<=[.!?»])\s+(?=[A-ZÄÖÜ])/).sort();
		expect(saetze(neu)).toEqual(saetze(vor));
	});

	it('lässt `hinweisErsatz.alt` der Lesart auf den Hinweis passen', () => {
		const k = NEU.knoten.find((x) => x.id === 'k-bewirtschaftung-waehlen-erweitert')!;
		const ersatz = k.lesart?.andere.hinweisErsatz ?? [];
		expect(ersatz.length).toBeGreaterThan(0);
		for (const { alt } of ersatz) expect(k.hinweise ?? []).toContain(alt);
	});

	it('trägt in der Folge der milden Wahl zu L4 denselben Satz zum Vertrag wie die Karte (A7d)', () => {
		const folge = lesartVon('L4')!.folgeMilderWahl!;
		// Seit der Fassung 2026-12-08 im Kern mit der Nachfrage (Block c3a, C3A-R4-L-1); die Karte dieser Fassung bleibt.
		expect(folge).toContain(VERTRAG_UNTERZEICHNEN_AKTUELL);
		expect(folge).not.toContain('abgelaufen ist, also frühestens');
		expect(JSON.stringify(NEU)).toContain(VERTRAG_UNTERZEICHNEN);
	});

	it('lässt die Vorfassung unangetastet', () => {
		for (const [alt] of ERSETZUNGEN) expect(JSON.stringify(VOR)).toContain(JSON.stringify(alt).slice(1, -1));
	});
});
