/**
 * Fassung 2026-12-05: Reste am Kasten «Reglement» und die Familienwohnung (Block b2b). Hier die Proben, dass im
 * Regelwerk nur die Familienwohnung an der Ausschlussklage und zwei Rechtssätze sich ändern, die neuen Sätze im Kasten
 * und der eigene Abschnitt zum Einwand im Saal erst ab dieser Fassung stehen, die Vorfassung ihren Kasten behält
 * (AD-4) und kein neuer Satz länger als die Schranke ist.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import {
	EINWAND_IM_SAAL_NUR_MILDER,
	ergebniskarte,
	FOLGE_DER_WAHL_UNKLAR_AUFHEBEN,
	FOLGE_DER_WAHL_UNKLAR_NOTWENDIG,
	HERKUNFT_FINDEN,
	kastenResteAb,
	UNSICHERHEIT_BEENDEN_NOTWENDIG
} from '#lib/domain/entscheidbaum.js';
import {
	EINFUEHRUNG_NOCH_ANFECHTBAR_ALLE,
	EINFUEHRUNG_NOCH_ANFECHTBAR_ZUSTELLEN,
	karteMitReglement,
	type Reglementsregel
} from '#lib/domain/reglement.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ERSETZUNGEN,
	FAMILIENWOHNUNG,
	FAMILIENWOHNUNG_VORHER,
	WARTEZEIT_K,
	WARTEZEIT_KK,
	WEG_UEBER_DAS_REGLEMENT,
	ZWECK_BELEG
} from '#lib/rules/quorum-2026-12-05.js';
import { ERWEITERT_ID, STREIT_647B, ZWECK_ID } from '#lib/rules/quorum-2026-12-03.js';

const NEU = holeRegelwerk('2026-12-05');
const VOR = holeRegelwerk('2026-12-04');
const NOTWENDIG = 'k-baulich-notwendig';
const SECHS = VOR.knoten.filter((k) => k.reglementsverhalten === 'vereinbart').map((k) => k.id);

/** Der Kasten ohne Regel, unter einer angewandten Regel, und der Abschnitt zum Einwand im Saal. */
function kaesten(rw: Regelwerk, id: string): { ohne: string; mit: string; saal: string } {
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
	return { ohne, mit, saal: karte.einwandImSaal ?? '' };
}

describe('Fassung 2026-12-05', () => {
	it('ist die aktuelle und in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toEqual([]);
		expect(kastenResteAb('2026-12-04')).toBe(false);
		expect(kastenResteAb('2026-12-05')).toBe(true);
	});

	it('ändert gegenüber der Vorfassung nur die Familienwohnung und zwei Rechtssätze', () => {
		const ersetzt: Regelwerk = JSON.parse(
			ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(VOR))
		);
		const ohneZwei = (rw: Regelwerk) => ({
			...rw,
			fassung: '',
			freigabevermerk: '',
			knoten: rw.knoten.filter((k) => k.id !== ERWEITERT_ID && k.id !== ZWECK_ID)
		});
		expect(ohneZwei(NEU)).toEqual(ohneZwei(ersetzt));
		expect(NEU.freigabevermerk.startsWith(VOR.freigabevermerk)).toBe(true);

		const knoten = (rw: Regelwerk, id: string) => rw.knoten.find((k) => k.id === id)!;
		const erw = knoten(NEU, ERWEITERT_ID);
		expect(erw.reglementsrecht).toBe(
			knoten(VOR, ERWEITERT_ID).reglementsrecht!.replace(STREIT_647B, `${STREIT_647B} ${WEG_UEBER_DAS_REGLEMENT}`)
		);
		expect({ ...erw, reglementsrecht: '' }).toEqual({ ...knoten(VOR, ERWEITERT_ID), reglementsrecht: '' });
		const zweck = knoten(NEU, ZWECK_ID);
		expect(zweck.reglementskern).toContain(ZWECK_BELEG);
		expect(zweck.reglementsrecht!.startsWith(zweck.reglementskern!)).toBe(true);
		expect({ ...zweck, reglementsrecht: '', reglementskern: '' }).toEqual({
			...knoten(VOR, ZWECK_ID),
			reglementsrecht: '',
			reglementskern: ''
		});
	});

	it('nennt an der Ausschlussklage nicht mehr «umstritten», sondern Empfehlung und Gegenmeinung (N-1)', () => {
		const neu = JSON.stringify(NEU);
		expect(neu).not.toContain('Familienwohnung umstritten');
		expect(neu.split(FAMILIENWOHNUNG).length - 1).toBe(5);
		expect(JSON.stringify(VOR).split(FAMILIENWOHNUNG_VORHER).length - 1).toBe(5);
	});
});

describe('Kasten «Reglement» ab 2026-12-05', () => {
	it('sagt ohne Regel an allen sechs Karten, wo man Begründungsakt und Protokolle bekommt (NR133-L-10)', () => {
		expect(SECHS).toHaveLength(6);
		for (const id of SECHS) {
			const { ohne } = kaesten(NEU, id);
			expect(ohne, id).toContain(HERKUNFT_FINDEN);
			// Direkt hinter dem Nachsehen, vor dem Hinterlegen.
			expect(ohne.indexOf('wie sie eingeführt wurde. Begründungsakt, Reglement')).toBeGreaterThan(-1);
			expect(kaesten(VOR, id).ohne, id).not.toContain('Grundbuchamt');
		}
	});

	it('sagt bei der Wahl, dass das Gericht eine Ablehnung nur aufhebt, ausser an der Zustimmung aller (B2B-F-2-2)', () => {
		for (const id of SECHS) {
			const { ohne } = kaesten(NEU, id);
			if (id === ZWECK_ID) expect(ohne, id).not.toContain('hebt die Ablehnung dann nur auf');
			// An der notwendigen Massnahme der Weg zum Gericht statt «hebt nur auf» (B2B-R1-F-1).
			else if (id === NOTWENDIG) {
				expect(ohne).toContain(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG);
				expect(ohne).not.toContain('hebt die Ablehnung dann nur auf');
			} else expect(ohne, id).toContain(FOLGE_DER_WAHL_UNKLAR_AUFHEBEN);
			expect(kaesten(VOR, id).ohne, id).not.toContain('hebt die Ablehnung dann nur auf');
		}
	});

	it('nennt nur an der notwendigen Massnahme ohne Regel den Weg aus der Unsicherheit (B2A-R1-L-7)', () => {
		for (const id of SECHS) {
			const { ohne } = kaesten(NEU, id);
			if (id !== NOTWENDIG) {
				expect(ohne, id).not.toContain(UNSICHERHEIT_BEENDEN_NOTWENDIG);
				continue;
			}
			expect(ohne).toContain(UNSICHERHEIT_BEENDEN_NOTWENDIG);
			expect(ohne.indexOf('Haben Sie eine strengere nicht')).toBeLessThan(ohne.indexOf('Die Unsicherheit, ob Ihre Regel'));
			expect(ohne.indexOf('Die Unsicherheit, ob Ihre Regel')).toBeLessThan(ohne.indexOf('Ein bestehendes Traktandum'));
		}
	});

	it('stellt unter einer Regel auch Nutzniesser und Wohnberechtigten zu, Frist ab dem Letzten (B2B-F-5)', () => {
		for (const id of SECHS) {
			const neu = kaesten(NEU, id).mit;
			const vor = kaesten(VOR, id).mit;
			expect(neu, id).toContain(EINFUEHRUNG_NOCH_ANFECHTBAR_ALLE);
			expect(neu, id).not.toContain(EINFUEHRUNG_NOCH_ANFECHTBAR_ZUSTELLEN);
			expect(vor, id).toContain(EINFUEHRUNG_NOCH_ANFECHTBAR_ZUSTELLEN);
		}
		expect(EINFUEHRUNG_NOCH_ANFECHTBAR_ALLE).toContain('nachdem der Letzte von ihnen es erhalten hat');
	});

	it('nennt an der Zweckbestimmung unter einer Regel nur den milderen Fall im Protokollsatz (N1, B2B-F-1-4)', () => {
		const neu = kaesten(NEU, ZWECK_ID).mit;
		expect(neu).toContain('Erreicht ein Antrag nur Ihre Bestimmung, nicht die Zustimmung aller');
		expect(neu).not.toContain('Scheitert ein Antrag nur an einer strengeren');
		expect(kaesten(VOR, ZWECK_ID).mit).toContain('Scheitert ein Antrag nur an einer strengeren');
		for (const id of SECHS.filter((x) => x !== ZWECK_ID)) {
			expect(kaesten(NEU, id).mit, id).toContain('Scheitert ein Antrag nur an einer strengeren');
		}
	});
});

describe('Abschnitt «Wird im Saal eine Bestimmung eingewendet» ab 2026-12-05', () => {
	it('hat an der Zweckbestimmung einen eigenen Wortlaut ohne die strengere Bestimmung (N1, B2B-F-1)', () => {
		expect(kaesten(NEU, ZWECK_ID).saal).toBe(EINWAND_IM_SAAL_NUR_MILDER);
		expect(EINWAND_IM_SAAL_NUR_MILDER).not.toMatch(/strenger/);
		expect(EINWAND_IM_SAAL_NUR_MILDER).toContain('hebt die Ablehnung dann nur auf');
		expect(kaesten(VOR, ZWECK_ID).saal).toContain('Drittens: Sie ist in jeder Hinsicht strenger');
	});

	it('bleibt an den übrigen fünf Karten wie in der Vorfassung', () => {
		for (const id of SECHS.filter((x) => x !== ZWECK_ID)) {
			expect(kaesten(NEU, id).saal, id).toBe(kaesten(VOR, id).saal);
		}
	});
});

describe('Website-Abzug ab 2026-12-05 (Codeprüfung b2b, 4)', () => {
	// Wie `k5-g6-kerntexte.test.ts` am Quelltext: Der Abzug läuft nur mit vite-node. Ohne diese Probe blieben die
	// Sätze, auf denen drei gestrichene Pendenzen beruhen, beim Wegfall grün.
	const skript = readFileSync('scripts/quorumsbaum-export.mjs', 'utf-8');

	it('nennt an der Zustellung des alten Protokolls die Empfänger und das nicht abgeholte Einschreiben (R1-L-4, R2-F-5)', () => {
		expect(skript).toContain("'Es geht an den heutigen Eigentümer der Einheit, an jeden, wenn sie mehreren gehört, und an einen Nutzniesser ' +");
		expect(skript).toContain("'oder Wohnberechtigten. Wissen Sie nicht, wer damals fehlte, stellen Sie es allen heutigen Eigentümern, ' +");
		expect(skript).toContain("'Einschreiben nicht ab, stellen Sie es noch einmal so zu, dass der Tag belegt ist, etwa gegen Quittung. Diese ' +");
	});

	it('trennt an der notwendigen Massnahme beim milderen Mehr den drohenden Schaden vom Rest (B2A-R1-F-2)', () => {
		expect(skript).toContain('${SICHER(true, true)}');
		expect(skript).toContain("'Erreicht er nur das mildere Mehr Ihres Reglements, lassen Sie bis zum Ablauf der Anfechtungsfrist nur ' +");
	});

	it('beendet die Unsicherheit mit Nutzniessern, ohne «gilt sie», und an der notwendigen Massnahme mit eigenem Schluss (B2B-F-6)', () => {
		// Seit Block c3b4 (Laien C3B-L-7) ohne «bleibt wie oben», das im Kasten nach unten zeigte.
		expect(skript).toContain("'Regel zu, kommt es nicht mehr darauf an, wie sie damals eingeführt wurde, und Sie zählen nach ihr. Ob eine solche ' +");
		expect(skript).toContain("'Regel hier überhaupt zulässig ist, klärt das nicht. Heben alle sie auf, gilt das Gesetz. Sicher ist ' +");
		expect(skript).not.toContain('gilt sie, gleich wie sie damals eingeführt wurde');
		// Seit Block c3b mit dem Vorbehalt des Reglements davor (Fachfrage C3B-F-5 (h)).
		// Seit Block c3b4 (C3B4-F-3-1) mit der Einheit mehrerer dazwischen.
		expect(skript).toContain("'schriftlichen Antrag unterschreiben und Ihr Reglement das nicht ausschliesst. ' +");
		expect(skript).toContain("'Antrag nennt. Hat jemand an einer Einheit eine ' +");
		expect(skript).toContain("'Nutzniessung oder ein Wohnrecht, braucht es auch ' +");
		expect(skript).toContain("'Ob eine so beschlossene Aufhebung danach trägt, bleibt offen; sicher ist nur die Zustimmung aller.';");
		expect(skript).toContain("? 'steht: Zählen Sie nach dem Gesetz, und verfehlt ein angenommener Antrag die Regel, lassen Sie bis dahin nur ' +");
	});

	it('nimmt die Wartezeit der Website-Form aus dieser Fassung, mit der bisherigen Bewirtschaftung (R1-L-11)', () => {
		// Ab der Fassung 2026-12-10 (c3b2) aus jener, die sie aus dieser ableitet (`fassung-2026-12-10.test.ts`).
		expect(skript).toContain("import { WARTEZEIT_K, WARTEZEIT_KK } from '../src/lib/rules/quorum-2026-12-10.ts';");
		expect(WARTEZEIT_K).toContain('nach einem Wechsel auch die bisherige, ob Post der Schlichtungsbehörde');
		expect(WARTEZEIT_K).toContain('nach einem Wechsel auch die bisherige, ob Post vom Gericht');
		expect(WARTEZEIT_KK).toContain('nach einem Wechsel auch die bisherige, ob Post');
		expect(JSON.stringify(NEU)).toContain(JSON.stringify(WARTEZEIT_K).slice(1, -1));
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		const neu = [
			FAMILIENWOHNUNG,
			WEG_UEBER_DAS_REGLEMENT,
			HERKUNFT_FINDEN,
			FOLGE_DER_WAHL_UNKLAR_AUFHEBEN,
			FOLGE_DER_WAHL_UNKLAR_NOTWENDIG,
			UNSICHERHEIT_BEENDEN_NOTWENDIG,
			EINFUEHRUNG_NOCH_ANFECHTBAR_ALLE,
			EINWAND_IM_SAAL_NUR_MILDER
		];
		for (const t of neu) {
			for (const s of saetze(t)) {
				if (s.startsWith('Ob Sie eine Bestimmung hinterlegen')) continue;
				expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
			}
		}
	});
});
