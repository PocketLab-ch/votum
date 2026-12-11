/**
 * Fassung 2026-11-27 (VK-L-3, K4 der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`): An
 * der Ermächtigung zur Prozessführung ein Hinweis zu ausstehenden Beiträgen, nur in der Anwendung. Hier
 * die Proben, dass kein Mehr und kein anderer Text sich ändert, dass der Hinweis die geprüften Sätze der
 * Website trägt und dass der Website-Abzug ihn nicht trägt.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Ergebnisknoten, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { ANFANG, AUSSTEHENDE_BEITRAEGE, PROZESS_ID, SCHLUSS } from '#lib/rules/quorum-2026-11-27.js';
import { VOR_K } from '#lib/rules/quorum-2026-11-26.js';

const NEU = holeRegelwerk('2026-11-27');
const VOR = holeRegelwerk('2026-11-26');
const knoten = (rw: Regelwerk, id: string): Ergebnisknoten => rw.knoten.find((k) => k.id === id)!;
const saetze = (t: string) => t.split(/(?<=\.)\s+(?=[A-ZÄÖÜ«])/);

describe('Fassung 2026-11-27', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('ändert kein Mehr und ausser dem einen Hinweis keinen Text', () => {
		const { fassung: _f1, freigabevermerk: v1, knoten: k1, ...neu } = NEU;
		const { fassung: _f2, freigabevermerk: v2, knoten: k2, ...vor } = VOR;
		expect(neu).toEqual(vor);
		expect(v1.startsWith(v2)).toBe(true);
		expect(v1).toContain('In der Fassung 2026-11-27');
		expect(k1.map((k) => k.id)).toEqual(k2.map((k) => k.id));
		for (const k of k1) {
			const alt = knoten(VOR, k.id);
			if (k.id !== PROZESS_ID) {
				expect(k).toEqual(alt);
				continue;
			}
			const { hinweise: h1, ...rest1 } = k;
			const { hinweise: h2, ...rest2 } = alt;
			expect(rest1).toEqual(rest2);
			expect(h1).toEqual([...(h2 ?? []), AUSSTEHENDE_BEITRAEGE]);
		}
	});

	it('trägt die Sätze des geprüften Website-Absatzes, bis auf Anfang und Schluss', () => {
		const website = VOR_K[PROZESS_ID].find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!.text;
		expect(AUSSTEHENDE_BEITRAEGE.startsWith(ANFANG)).toBe(true);
		expect(AUSSTEHENDE_BEITRAEGE.endsWith(` ${SCHLUSS}`)).toBe(true);
		const mitte = AUSSTEHENDE_BEITRAEGE.slice(ANFANG.length, -SCHLUSS.length - 1);
		expect(saetze(mitte).length).toBe(7);
		for (const s of saetze(mitte)) expect(website).toContain(s);
		// K4-F-2: «dringlich» nicht im Sinn der Website, der Eilweg der Begründung genannt.
		expect(AUSSTEHENDE_BEITRAEGE).not.toContain('ist die Sache mit dieser Frist dringlich');
		expect(SCHLUSS).toContain('als dringenden Fall klagen und die Ermächtigung nachholen (ZGB Art. 712t Abs. 2');
		// VK-L-3: Pfandrecht für drei abgeschlossene Rechnungsjahre und die Frist nach der Eintragung.
		expect(AUSSTEHENDE_BEITRAEGE).toContain('nur die Beiträge der letzten drei Jahre (ZGB Art. 712i Abs. 1)');
		expect(AUSSTEHENDE_BEITRAEGE).toContain('abgeschlossene Rechnungsjahre, nicht das laufende');
		expect(AUSSTEHENDE_BEITRAEGE).toContain('fällt die vorläufige Eintragung weg (ZPO Art. 263)');
		// Ohne «solche», ohne die Sätze, die die Begründung schon trägt, und ohne den Übergang zu K.
		expect(AUSSTEHENDE_BEITRAEGE).not.toContain('keine solche Frist');
		expect(AUSSTEHENDE_BEITRAEGE).not.toContain('im Voraus');
		expect(AUSSTEHENDE_BEITRAEGE).not.toContain('Auch gegen diesen Beschluss');
		expect(knoten(NEU, PROZESS_ID).begruendung).toContain('Erneuern Sie deshalb die Ermächtigung');
	});

	it('nimmt den Hinweis aus dem Website-Abzug, der dort den Absatz trägt, aus dem er stammt', () => {
		const exportSkript = readFileSync('scripts/quorumsbaum-export.mjs', 'utf-8');
		const nurAnwendung = exportSkript.slice(exportSkript.indexOf('const NUR_ANWENDUNG = new Set(['));
		expect(nurAnwendung.slice(0, nurAnwendung.indexOf(']);'))).toContain('AUSSTEHENDE_BEITRAEGE');
	});
});
