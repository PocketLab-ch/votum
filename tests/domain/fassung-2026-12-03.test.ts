/**
 * Fassung 2026-12-03: der Kasten «Reglement» an den sechs Karten mit vereinbarter Ordnung (Nr 133). Hier die
 * Proben, dass nur die sechs Rechtssätze und die Vollmacht sich ändern, jeder Rechtssatz die Bedingung genau
 * einmal im Kern trägt und keinen Vollzug mehr, der Kasten in allen Lagen die Bedingung einmal nennt und den
 * Kern vor «Hinterlegen Sie …», den Rest danach, ältere Fassungen ihren Kasten behalten (AD-4) und kein neuer Satz länger
 * als 180 Zeichen ist. Dass die Website die sechs Kurztexte gegen diese Rechtssätze gebunden trägt, prüft der
 * Export selbst (`REGLEMENT_WEBSITE`, Prüfsumme; im Prüflauf über `scripts/check-abzug.mjs`).
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { ergebniskarte, FOLGE_DER_WAHL_NUR_MILDER, kastenEinmalAb, vereinbartBedingung } from '#lib/domain/entscheidbaum.js';
import { EINFUEHRUNG_NOCH_ANFECHTBAR, karteMitReglement, type Reglementsregel } from '#lib/domain/reglement.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ANFECHTUNG_EINFUEHRUNG,
	BEDINGUNG,
	BEDINGUNG_ZWECK,
	ERSETZUNGEN,
	KERN_ERWEITERT,
	KERNE,
	MEHRERE_SAEUMIGE,
	RECHTSSAETZE,
	TRAKTANDUM_WEBSITE,
	TROTZDEM,
	ZAHL,
	VOLLMACHT_RAT,
	VOLLMACHT_WEG,
	VOLLZUG_ERWEITERT,
	VOLLZUG_VORHER,
	VOR_K
} from '#lib/rules/quorum-2026-12-03.js';
import { TRAKTANDUM_ANWENDUNG } from '#lib/rules/quorum-2026-12-02.js';
import { TRAKTANDUM as TRAKTANDUM_VORHER, VOR_K as VOR_K_VORHER } from '#lib/rules/quorum-2026-12-01.js';

const NEU = holeRegelwerk('2026-12-03');
const VOR = holeRegelwerk('2026-12-02');
const SECHS = Object.keys(RECHTSSAETZE);
const HINTERLEGEN = 'Hinterlegen Sie sie vor dem Versand der Einladung';
const SAAL = 'Wie Ihre Regel zustande kam, kann dieses Werkzeug nicht prüfen.';
const VOLLZUG = 'Erreicht ein angenommener Beschluss das gesetzliche Erfordernis nicht sicher';
/** Die Karten, an denen die Anwendung eine Regel der ganzen Geschäftsart nicht anwendet (`regelNurFallgenau`). */
const FALLGENAU = ['k-bewirtschaftung-erweitert', 'k-zweckbestimmung'];

/** Die Vorfassung mit den Ersetzungen dieser Fassung. */
const ersetzt = (): Regelwerk =>
	JSON.parse(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(VOR)));

const zahl = (text: string, teil: string) => text.split(teil).length - 1;

/** Der Kasten in den drei Lagen: ohne Regel, unter einer angewandten Regel, Regel der ganzen Geschäftsart. */
function kaesten(rw: Regelwerk, id: string): { ohne: string; mit: string; fall: string } {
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
		fundstelle: 'Reglement Art. 14'
	} as unknown as Reglementsregel;
	return {
		ohne: karteMitReglement(karte, null, null, null, null, undefined, e).reglementsvorbehalt ?? '',
		mit: karteMitReglement(karte, regel, null, null, null, undefined, e).reglementsvorbehalt ?? '',
		fall:
			karteMitReglement(karte, { ...regel, knotenId: null } as unknown as Reglementsregel, 'nur_fallgenau', null, null, undefined, e)
				.reglementsvorbehalt ?? ''
	};
}

describe('Fassung 2026-12-03', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
		expect(kastenEinmalAb('2026-12-02')).toBe(false);
		expect(kastenEinmalAb('2026-12-03')).toBe(true);
	});

	it('ändert genau die Rechtssätze der sechs Karten mit vereinbarter Ordnung und die Vollmacht', () => {
		expect(SECHS.sort()).toEqual(NEU.knoten.filter((k) => k.reglementsverhalten === 'vereinbart').map((k) => k.id).sort());
		const vor = ersetzt();
		for (const k of NEU.knoten) {
			const v = vor.knoten.find((x) => x.id === k.id)!;
			if (SECHS.includes(k.id)) {
				expect(k.reglementsrecht).toBe(RECHTSSAETZE[k.id]);
				expect(k.reglementsrecht).not.toBe(v.reglementsrecht);
				expect(k.reglementskern).toBe(KERNE[k.id][0]);
				expect(k.reglementsrecht).toBe(`${KERNE[k.id][0]} ${KERNE[k.id][1]}`);
				const { reglementsrecht: _r, reglementskern: _k, ...ohneRecht } = k;
				const { reglementsrecht: _rv, ...ohneRechtVorher } = v;
				expect(ohneRecht).toEqual(ohneRechtVorher);
			} else expect(k, k.id).toEqual(v);
		}
		const { fassung: _f1, freigabevermerk: _v1, knoten: _k1, ...neu } = NEU;
		const { fassung: _f2, freigabevermerk: _v2, knoten: _k2, ...rest } = vor;
		expect(neu).toEqual(rest);
		expect(NEU.freigabevermerk.startsWith(VOR.freigabevermerk)).toBe(true);
		// Kein anderer Knoten trägt einen Kern.
		expect(NEU.knoten.filter((k) => k.reglementskern).map((k) => k.id).sort()).toEqual([...SECHS].sort());
		// Die Vollmacht: 17 Wege und ein Rat, nirgends mehr «auch in geänderter Fassung».
		expect(zahl(JSON.stringify(NEU), VOLLMACHT_WEG)).toBe(17);
		expect(zahl(JSON.stringify(NEU), VOLLMACHT_RAT)).toBe(1);
		expect(JSON.stringify(NEU)).not.toContain('auch in geänderter Fassung');
	});

	it('nennt in jedem Kern die Bedingung einmal, ohne Vollzug, mit der Gegenstimme und der Anfechtung', () => {
		for (const id of SECHS) {
			const r = RECHTSSAETZE[id];
			const [kern, rest] = KERNE[id];
			expect(zahl(r, 'Rechtmässig ist eine solche'), id).toBe(1);
			expect(kern.endsWith(id === 'k-zweckbestimmung' ? BEDINGUNG_ZWECK : BEDINGUNG), id).toBe(true);
			expect(rest, id).not.toContain('Rechtmässig');
			// Der Rest trägt die Belege, die Gegenstimme (NR133-F-2) und die Anfechtung, auch an der Zweckbestimmung (F-1).
			expect(rest, id).toContain(TROTZDEM);
			expect(rest, id).toContain(ANFECHTUNG_EINFUEHRUNG);
			// Wann eine Bestimmung strenger ist, an den Karten mit qualifiziertem Mehr (NR133-L-3).
			expect(kern.includes(ZAHL), id).toBe(NEU.knoten.find((k) => k.id === id)!.typ === 'qualifiziertes_mehr');
			expect(r, id).not.toContain('Als Leitung vollziehen Sie');
			expect(r, id).not.toContain('Bedingung oben');
			expect(r, id).not.toContain('halten Sie das im Protokoll fest und vollziehen');
			expect(r, id).not.toContain('nützlichen Massnahme wendet der Kommentar dann');
		}
		// An der erweiterten Bewirtschaftung die Regel für Organe im Kern, und was «vollziehen» heisst am Ende.
		expect(KERN_ERWEITERT).toContain('Eine Regel für die Organe oder für Wahlen');
		expect(KERN_ERWEITERT).toContain('wichtigere Verwaltungshandlungen im Allgemeinen');
		expect(RECHTSSAETZE['k-bewirtschaftung-erweitert'].endsWith(VOLLZUG_ERWEITERT)).toBe(true);
	});

	it('stellt im Kasten den Kern vor das Tun und den Rest danach, die Bedingung in jeder Lage einmal', () => {
		for (const id of SECHS) {
			const [kern, rest] = KERNE[id];
			const bedingungVorher = vereinbartBedingung(NEU.knoten.find((k) => k.id === id)!.rechtsgrundlage);
			const { ohne, mit, fall } = kaesten(NEU, id);
			for (const [lage, text] of Object.entries({ ohne, mit })) {
				expect(zahl(text, 'Rechtmässig ist'), `${id}, ${lage}`).toBe(1);
				expect(text, `${id}, ${lage}`).not.toContain(bedingungVorher);
				expect(zahl(text, kern), `${id}, ${lage}`).toBe(1);
				expect(zahl(text, rest), `${id}, ${lage}`).toBe(1);
				expect(text, `${id}, ${lage}`).not.toContain(VOLLZUG_VORHER);
			}
			// Ohne Regel: Kern, dann «Hinterlegen Sie», dann der Rest (NR133-L-1).
			expect(ohne.indexOf(kern)).toBeLessThan(ohne.indexOf(HINTERLEGEN));
			expect(ohne.indexOf(HINTERLEGEN)).toBeLessThan(ohne.indexOf(rest));
			// Unter der Regel: Kern, dann der Saal, der Satz zur Einführung vor dem Vollzug, dann der Rest.
			expect(mit.indexOf(kern)).toBeLessThan(mit.indexOf(SAAL));
			expect(zahl(mit, EINFUEHRUNG_NOCH_ANFECHTBAR), id).toBe(1);
			expect(mit.indexOf(EINFUEHRUNG_NOCH_ANFECHTBAR)).toBeLessThan(mit.indexOf(VOLLZUG));
			expect(mit.indexOf(VOLLZUG)).toBeLessThan(mit.indexOf(rest));
			expect(mit, id).toContain('oder erreicht er nur eine mildere, halten Sie im Protokoll fest');
			expect(zahl(ohne, EINFUEHRUNG_NOCH_ANFECHTBAR), id).toBe(0);
			// Die Regel der ganzen Geschäftsart trägt den Rechtssatz ganz, einmal, wie bisher.
			if (FALLGENAU.includes(id)) expect(zahl(fall, RECHTSSAETZE[id]), `${id}, Geschäftsart`).toBe(1);
		}
		// An der Zweckbestimmung ohne den Rat, eine strengere zu hinterlegen (NR133-L-8).
		expect(kaesten(NEU, 'k-zweckbestimmung').ohne).not.toContain('Sicherer ist, eine strengere zu hinterlegen');
		expect(kaesten(NEU, 'k-baulich-nuetzlich').ohne).toContain('Sicherer ist, eine strengere zu hinterlegen');
		// Die Klärung zur Regel für Organe steht vor «Hinterlegen Sie» (R3-L-2).
		const { ohne } = kaesten(NEU, 'k-bewirtschaftung-erweitert');
		expect(ohne.indexOf('Eine Regel für die Organe')).toBeLessThan(ohne.indexOf(HINTERLEGEN));
	});

	it('lässt den Kasten der Vorfassung, wie er war (AD-4)', () => {
		for (const id of SECHS) {
			const knoten = VOR.knoten.find((k) => k.id === id)!;
			const { ohne, mit } = kaesten(VOR, id);
			const bedingung = vereinbartBedingung(knoten.rechtsgrundlage);
			expect(ohne.indexOf(bedingung), id).toBeGreaterThan(-1);
			expect(ohne.indexOf(bedingung)).toBeLessThan(ohne.indexOf(HINTERLEGEN));
			expect(ohne.indexOf(HINTERLEGEN)).toBeLessThan(ohne.indexOf(knoten.reglementsrecht!));
			expect(mit, id).toContain(bedingung);
			expect(mit, id).not.toContain(EINFUEHRUNG_NOCH_ANFECHTBAR);
		}
	});

	it('trägt das Traktandum mit Klage und Pfandrecht auf der Website, und je säumigen Eigentümer eines', () => {
		expect(TRAKTANDUM_WEBSITE).toBe(TRAKTANDUM_VORHER.replace(/Kündigen Sie .*$/, `${TRAKTANDUM_ANWENDUNG} ${MEHRERE_SAEUMIGE}`));
		const absatz = (v: typeof VOR_K) => v['k-prozessfuehrung'].find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!.text;
		expect(zahl(absatz(VOR_K), `${TRAKTANDUM_ANWENDUNG} ${MEHRERE_SAEUMIGE}`)).toBe(1);
		// In der Anwendung derselbe Satz hinter dem Traktandum der Begründung (F1-L-4).
		const begruendung = NEU.knoten.find((k) => k.id === 'k-prozessfuehrung')!.begruendung;
		expect(zahl(begruendung, `${TRAKTANDUM_ANWENDUNG} ${MEHRERE_SAEUMIGE}`)).toBe(1);
		expect(absatz(VOR_K_VORHER)).not.toContain(TRAKTANDUM_ANWENDUNG);
		const { 'k-prozessfuehrung': _neu, ...uebrige } = VOR_K;
		const { 'k-prozessfuehrung': _alt, ...uebrigeVorher } = VOR_K_VORHER;
		expect(uebrige).toEqual(uebrigeVorher);
	});

	it('hält jeden neuen Satz bei höchstens 180 Zeichen', () => {
		// Neu ist ein Satz, der in keinem Rechtssatz der Vorfassung steht; ein wörtlich übernommener bleibt, wie er war.
		const alt = VOR.knoten.map((k) => k.reglementsrecht ?? '').join(' ');
		const neu = SECHS.flatMap((id) => saetze(RECHTSSAETZE[id]) as string[]).filter((s) => !alt.includes(s));
		expect(neu.length).toBeGreaterThan(0);
		for (const s of [
			...neu,
			...(saetze(EINFUEHRUNG_NOCH_ANFECHTBAR) as string[]),
			...(saetze(MEHRERE_SAEUMIGE) as string[]),
			...(saetze(FOLGE_DER_WAHL_NUR_MILDER) as string[])
		])
			expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
