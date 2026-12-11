/**
 * Fassung 2026-12-04: Fristen, Wartezeit und Vollzug (Block b2a). Hier die Proben, dass nur die Kurzform der
 * Wartezeit an zwei Karten und der Wechsel an der Wahl im Regelwerk sich ändern, die Kurzform im Kern zeichengleich mit
 * der Fassung ist, die zwei neuen Sätze des Kastens erst ab dieser Fassung stehen und ältere Fassungen ihren Kasten
 * behalten (AD-4), die Website-Absätze die Ersetzungen tragen und kein neuer Satz länger als 180 Zeichen ist.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { lesartVon, pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { ergebniskarte, vollzugKlarAb } from '#lib/domain/entscheidbaum.js';
import {
	EINFUEHRUNG_NOCH_ANFECHTBAR,
	EINFUEHRUNG_NOCH_ANFECHTBAR_ZUSTELLEN,
	karteMitReglement,
	type Reglementsregel
} from '#lib/domain/reglement.js';
import { nachAblaufDerFrist, WARTEZEIT_KURZ, WARTEZEIT_KURZ_WAHL } from '#lib/domain/wartezeit.js';
import { nachDieserFassung } from '#lib/rules/quorum-2026-12-10.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	DRINGLICH,
	EIGENS,
	ERSETZUNGEN,
	MITTEILEN_NACH_DEM_WECHSEL,
	NACH_K,
	POST_NACH_DEM_WECHSEL,
	SCHLUSS,
	VOR_K,
	WARTEN_DANACH,
	WARTEN_DANACH_WAHL,
	WECHSEL_WAHL
} from '#lib/rules/quorum-2026-12-04.js';
import { VOR_K as VOR_K_VORHER } from '#lib/rules/quorum-2026-12-03.js';
import { NACH_K as NACH_K_VORHER } from '#lib/rules/quorum-2026-11-26.js';

const NEU = holeRegelwerk('2026-12-04');
const VOR = holeRegelwerk('2026-12-03');
const NOTWENDIG = 'k-baulich-notwendig';
const SECHS = VOR.knoten.filter((k) => k.reglementsverhalten === 'vereinbart').map((k) => k.id);

/** Der Kasten ohne Regel und unter einer angewandten Regel. */
function kaesten(rw: Regelwerk, id: string): { ohne: string; mit: string } {
	const k = rw.knoten.find((x) => x.id === id)!;
	const karte = ergebniskarte(rw, k);
	const e = { kopfbasis: k.kopfbasis, knotenId: k.id, reglementsverhalten: k.reglementsverhalten, typ: k.typ, fassung: rw.fassung };
	const regel = {
		id: 'r1',
		stwegId: 's1',
		geschaeftsart: 'organe',
		knotenId: k.id,
		kopfbasis: 'anwesend_vertreten',
		kopfSchwelle: { zaehler: 2, nenner: 3, art: 'mindestens' },
		quotenbasis: 'keine',
		quotenSchwelle: null,
		fundstelle: 'Reglement Art. 14',
		gueltigAb: '2020-01-01',
		gueltigBis: null
	} as unknown as Reglementsregel;
	const ohne = karteMitReglement(karte, null, null, null, null, undefined, e).reglementsvorbehalt ?? '';
	const mit = karteMitReglement(karte, regel, null, null, null, undefined, e).reglementsvorbehalt ?? '';
	return { ohne, mit };
}

describe('Fassung 2026-12-04', () => {
	it('ist die aktuelle und in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toEqual([]);
	});

	it('ändert gegenüber der Vorfassung nur die zwei Ersetzungen', () => {
		const ersetzt = JSON.parse(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(VOR)));
		expect({ ...NEU, freigabevermerk: '' }).toEqual({ ...ersetzt, fassung: '2026-12-04', freigabevermerk: '' });
		expect(NEU.freigabevermerk.startsWith(VOR.freigabevermerk)).toBe(true);
	});

	it('trägt die Kurzform des Kerns an beiden Karten, mit dem Wechsel an der Wahl (K5G6-L-8, B2A-F-3)', () => {
		// Bis zur Fassung 2026-12-08; seither trägt der Kern den Wortlaut der jüngsten Fassung, die sie ändert (Block c3a,
		// ab c3b2 2026-12-10; `wartezeit-nach-frist.test.ts`).
		expect(WARTEZEIT_KURZ).toBe(nachDieserFassung(WARTEN_DANACH));
		expect(WARTEZEIT_KURZ_WAHL).toBe(nachDieserFassung(WARTEN_DANACH_WAHL));
		const karte = (id: string) => JSON.stringify(NEU.knoten.find((k) => k.id === id));
		expect(karte('k-grenzfall-nutzung')).toContain(JSON.stringify(WARTEN_DANACH).slice(1, -1));
		expect(karte('k-bewirtschaftung-waehlen-erweitert')).toContain(
			JSON.stringify(`${WARTEN_DANACH_WAHL} ${WECHSEL_WAHL}`).slice(1, -1)
		);
		expect(WECHSEL_WAHL.endsWith(MITTEILEN_NACH_DEM_WECHSEL)).toBe(true);
	});

	it('setzt hinter dem Fristbeginn «nach Ablauf der Frist» statt «danach» (N10)', () => {
		for (const kurz of [WARTEZEIT_KURZ, WARTEZEIT_KURZ_WAHL]) {
			expect(nachAblaufDerFrist(kurz).startsWith('Warten Sie nach Ablauf der Frist ')).toBe(true);
			expect(nachAblaufDerFrist(kurz).slice('Warten Sie nach Ablauf der Frist '.length)).toBe(
				kurz.slice('Warten Sie danach '.length)
			);
		}
	});
});

describe('Kasten «Reglement» ab 2026-12-04', () => {
	it('nennt unter einer Regel an allen sechs Karten den Weg hinaus, die Vorfassung nicht (NR133-R3-L-1)', () => {
		expect(SECHS).toHaveLength(6);
		expect(vollzugKlarAb('2026-12-03')).toBe(false);
		expect(vollzugKlarAb('2026-12-04')).toBe(true);
		for (const id of SECHS) {
			const neu = kaesten(NEU, id).mit;
			const vor = kaesten(VOR, id).mit;
			expect(neu, id).toContain(EINFUEHRUNG_NOCH_ANFECHTBAR_ZUSTELLEN);
			expect(neu, id).not.toContain(EINFUEHRUNG_NOCH_ANFECHTBAR);
			expect(vor, id).toContain(EINFUEHRUNG_NOCH_ANFECHTBAR);
			expect(vor, id).not.toContain('Lässt sich nicht belegen, dass er es erhalten hat');
			// Sonst nichts anders am Kasten unter der Regel.
			expect(neu.replace(EINFUEHRUNG_NOCH_ANFECHTBAR_ZUSTELLEN, '')).toBe(vor.replace(EINFUEHRUNG_NOCH_ANFECHTBAR, ''));
		}
	});

	it('sagt ohne Regel nur an der notwendigen Massnahme, was mit einer nicht hinterlegten strengeren geschieht (R3-L-3)', () => {
		for (const id of SECHS) {
			const neu = kaesten(NEU, id).ohne;
			const vor = kaesten(VOR, id).ohne;
			if (id !== NOTWENDIG) {
				expect(neu, id).toBe(vor);
				continue;
			}
			expect(neu).toContain('Haben Sie eine strengere nicht hinterlegt, weil ihre Einführung nicht feststeht');
			expect(neu).toContain('was einen bis dahin drohenden Schaden abwendet');
			expect(vor).not.toContain('Haben Sie eine strengere nicht hinterlegt');
			// Hinter «… nur, wenn ihre Einführung feststeht.» und vor dem Traktandum.
			expect(neu.indexOf('wenn ihre Einführung feststeht.')).toBeLessThan(neu.indexOf('Haben Sie eine strengere nicht'));
			expect(neu.indexOf('Haben Sie eine strengere nicht')).toBeLessThan(neu.indexOf('Ein bestehendes Traktandum'));
		}
	});
});

describe('Website-Absätze der Fassung 2026-12-04', () => {
	const absatz = (vork: typeof VOR_K) =>
		(vork['k-prozessfuehrung'] ?? []).find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!.text;

	it('«Bei ausstehenden Beiträgen»: die Bewirtschaftung im Amt, die Frist des Gerichts vorn, der Fall ohne sie am Schluss', () => {
		const neu = absatz(VOR_K);
		expect(neu).toContain(EIGENS);
		expect(neu).toContain(DRINGLICH);
		expect(neu.endsWith(SCHLUSS)).toBe(true);
		expect(absatz(VOR_K_VORHER)).not.toContain('die jeweils im Amt ist');
		// Die übrigen Absätze der Karte und die übrigen Karten bleiben.
		expect({ ...VOR_K, 'k-prozessfuehrung': [] }).toEqual({ ...VOR_K_VORHER, 'k-prozessfuehrung': [] });
	});

	it('«Ist der Wechsel dringlich»: die Mitteilung nach der Rückfrage bei der Schlichtungsbehörde (R1-L-8)', () => {
		const neu = NACH_K['k-bewirtschaftung-waehlen-erweitert'].text;
		expect(neu).toContain(POST_NACH_DEM_WECHSEL);
		expect(neu.indexOf('Antwortet eine nicht')).toBeLessThan(neu.indexOf('Läuft ein Verfahren'));
		expect({ ...NACH_K, 'k-bewirtschaftung-waehlen-erweitert': null }).toEqual({
			...NACH_K_VORHER,
			'k-bewirtschaftung-waehlen-erweitert': null
		});
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		const neu = [
			WARTEN_DANACH,
			WARTEN_DANACH_WAHL,
			WECHSEL_WAHL,
			EIGENS,
			DRINGLICH,
			SCHLUSS,
			POST_NACH_DEM_WECHSEL,
			EINFUEHRUNG_NOCH_ANFECHTBAR_ZUSTELLEN,
			// L13 nach einer Annahme, seit b2a wie die Kurzform (Codeprüfung b2a, 1).
			lesartVon('L13')?.nachAnnahme ?? '',
			lesartVon('L13')?.nachAnnahmeBeiDerWahl ?? '',
			// Am Kasten ohne Regel nur die Sätze, die der Vorfassung fehlen; der Bestand hat längere.
			...saetze(kaesten(NEU, NOTWENDIG).ohne).filter((x: string) => !kaesten(VOR, NOTWENDIG).ohne.includes(x))
		];
		for (const t of neu) for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
