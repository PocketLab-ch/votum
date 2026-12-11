/**
 * Miteigentum, zweiter Schnitt (Entscheid 0067; N6): die Karte nach allen, auch
 * an Art. 647d, die Sätze des Miteigentums statt des Stockwerkeigentums, die
 * Hinweise an den Karten der Gruppen C, D und E und die Frist nach der Ordnung.
 * Die Zählung am durchgehenden Weg prüft `tests/db/miteigentum.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { holeRegelwerk } from '#lib/rules/index.js';
import { ergebniskarte, karteImMiteigentum } from '#lib/domain/entscheidbaum.js';
import {
	knotenNachLesart,
	LESARTEN_VORGABE,
	lesartenImMiteigentum,
	mitKopfzaehlweise,
	zaehlweiseVeraltet
} from '#lib/domain/lesarten.js';
import {
	HINWEIS_FONDS,
	HINWEIS_NUR_STOCKWERKEIGENTUM,
	HINWEIS_WAHL_VERWALTUNG,
	KARTEN_FONDS,
	KARTEN_MEHRHEIT_ALLER,
	KARTEN_NUR_STOCKWERKEIGENTUM,
	KARTEN_OHNE_MITEIGENTUM,
	MITEIGENTUM_FRIST_AN_DER_KARTE,
	MITEIGENTUM_OHNE_FRIST,
	MITEIGENTUM_ORDNUNGSVORBEHALT,
	MITEIGENTUM_WORTLAUT
} from '#lib/domain/miteigentum.js';
import { fristvermerk, pruefeZehntagesfrist, vertagungImMiteigentum } from '#lib/domain/versammlung.js';

const rw = holeRegelwerk();
const knoten = (id: string) => {
	const k = rw.knoten.find((x) => x.id === id);
	if (!k) throw new Error(`Knoten ${id} fehlt`);
	return k;
};
const MITEIGENTUM = { ...LESARTEN_VORGABE, miteigentum: true };

describe('Die Listen der Karten', () => {
	it('nennen nur Karten, die es in der aktuellen Fassung gibt', () => {
		const ids = [
			...KARTEN_MEHRHEIT_ALLER,
			...KARTEN_NUR_STOCKWERKEIGENTUM,
			...KARTEN_FONDS,
			...Object.keys(KARTEN_OHNE_MITEIGENTUM)
		];
		for (const id of ids) expect(rw.knoten.some((k) => k.id === id), id).toBe(true);
	});
});

describe('Die Karte bei Miteigentum', () => {
	it('zählt an Art. 647d die Köpfe aller und erklärt den Wortlaut nach dem Miteigentum', () => {
		const k = knotenNachLesart(rw, knoten('k-baulich-nuetzlich'), MITEIGENTUM);
		expect(k.kopfbasis).toBe('alle_eigentuemer');
		const karte = ergebniskarte(rw, k);
		expect(karte.wortlautHinweis).toBe(MITEIGENTUM_WORTLAUT);
		expect(karteImMiteigentum(karte, false).reglementsvorbehalt).toBe(MITEIGENTUM_ORDNUNGSVORBEHALT);
		expect(`${karte.wortlautHinweis} ${karte.reglementsvorbehalt}`).not.toMatch(/712[gmp]|E\. 2\.2\.4|Begründungsakt/);
	});

	it('bleibt im Stockwerkeigentum an Art. 647d bei den Anwesenden (Gegenprobe)', () => {
		const k = knotenNachLesart(rw, knoten('k-baulich-nuetzlich'), LESARTEN_VORGABE);
		expect(k.kopfbasis).toBe('anwesend_vertreten');
		expect(ergebniskarte(rw, k).wortlautHinweis).not.toBe(MITEIGENTUM_WORTLAUT);
	});

	it('nennt an den Karten der Gruppen C, D und E zuerst den Hinweis auf die Ordnung', () => {
		const c = ergebniskarte(rw, knotenNachLesart(rw, knoten('k-bewirtschaftung-abberufen'), MITEIGENTUM));
		expect(c.hinweise[0]).toBe(HINWEIS_NUR_STOCKWERKEIGENTUM);
		const d = ergebniskarte(rw, knotenNachLesart(rw, knoten('k-erneuerungsfonds-errichten'), MITEIGENTUM));
		expect(d.hinweise[0]).toBe(HINWEIS_FONDS);
		const e = ergebniskarte(rw, knotenNachLesart(rw, knoten('k-wertquoten-aendern'), MITEIGENTUM));
		expect(e.hinweise[0]).toContain(KARTEN_OHNE_MITEIGENTUM['k-wertquoten-aendern']);
		// Im Stockwerkeigentum keiner.
		const haus = ergebniskarte(rw, knotenNachLesart(rw, knoten('k-bewirtschaftung-abberufen'), LESARTEN_VORGABE));
		expect(haus.hinweise).not.toContain(HINWEIS_NUR_STOCKWERKEIGENTUM);
	});

	it('zählt am Erfordernis fest nach allen, auch wenn «Anwesende» gewählt wäre', () => {
		const e = mitKopfzaehlweise(
			{ fassung: rw.fassung, typ: 'einfaches_mehr', rechtsgrundlage: 'ZGB Art. 647c', kopfbasis: 'anwesend_vertreten', miteigentum: true },
			'anwesende'
		);
		expect(e.kopfbasis).toBe('alle_eigentuemer');
	});
});

describe('Die Wahl einer Verwaltung und die Lesarten am Mehr bei Miteigentum (Z-1, Z-4)', () => {
	it('rechnet die Wahl nach Art. 647a Abs. 2 unter allen, mit eigenem Hinweis', () => {
		const k = knotenNachLesart(rw, knoten('k-bewirtschaftung-waehlen'), MITEIGENTUM);
		expect(k).toMatchObject({ rechtsgrundlage: 'ZGB Art. 647a Abs. 2', kopfbasis: 'alle_eigentuemer' });
		const karte = ergebniskarte(rw, k);
		expect(karte.hinweise[0]).toBe(HINWEIS_WAHL_VERWALTUNG);
		expect(karte.wortlautHinweis).toBe(MITEIGENTUM_WORTLAUT);
	});

	it('trägt keine Lesart am Mehr und keine Absätze zu Einwand und Reglementsrecht', () => {
		for (const k of rw.knoten.filter((x) => x.typ !== 'grenzfall')) {
			const m = knotenNachLesart(rw, k, { ...MITEIGENTUM, L4: 'einfach', L12: 'anwesende' });
			expect(m.lesart, k.id).toBeUndefined();
			const karte = karteImMiteigentum(ergebniskarte(rw, m), false);
			expect(karte.einwandImSaal, k.id).toBeUndefined();
			expect(karte.reglementsrecht, k.id).toBeUndefined();
			expect(karte.hinweise.join(' '), k.id).not.toContain('«Lesarten»');
		}
	});

	it('macht nach einem Wechsel der Art keinen Grenzfall veraltet (Codeprüfung Lauf 3, M5)', () => {
		const z = { fassung: rw.fassung, typ: 'grenzfall', rechtsgrundlage: 'ZGB Art. 647c', kopfbasis: 'anwesend_vertreten', quelle: 'hergeleitet', enthaltungZaehltMit: null, miteigentum: null };
		expect(zaehlweiseVeraltet(z, 'alle', true)).toBe(false);
		expect(zaehlweiseVeraltet({ ...z, typ: 'einfaches_mehr', rechtsgrundlage: 'ZGB Art. 712m Abs. 1 Ziff. 2' }, 'alle', true)).toBe(true);
	});

	it('nennt den Hinweis zur Monatsfrist nur, wo die Karte eine nennt, nicht wegen des Freigabevermerks', () => {
		const karte = karteImMiteigentum(ergebniskarte(rw, knotenNachLesart(rw, knoten('k-decharge'), MITEIGENTUM)), false);
		expect(karte.freigabevermerk).toMatch(/eines Monats/);
		expect(karte.hinweise).not.toContain(MITEIGENTUM_FRIST_AN_DER_KARTE);
		// Auch «einen Monat» zählt (Fachprüfung Runde 3, R3-Z-1).
		const prozess = karteImMiteigentum(ergebniskarte(rw, knotenNachLesart(rw, knoten('k-prozessfuehrung'), MITEIGENTUM)), false);
		expect(prozess.hinweise).toContain(MITEIGENTUM_FRIST_AN_DER_KARTE);
	});

	it('zeigt am Knoten mit L6 dasselbe Mehr wie die Herleitung (Codeprüfung Lauf 2, H2)', () => {
		const k = knotenNachLesart(rw, knoten('k-reglement-eigene-schranke'), { ...MITEIGENTUM, L6: 'gesetz' });
		const vorgabe = knotenNachLesart(rw, knoten('k-reglement-eigene-schranke'), MITEIGENTUM);
		expect(k.typ).toBe(vorgabe.typ);
		expect(lesartenImMiteigentum({ ...LESARTEN_VORGABE, L6: 'gesetz' }).L6).toBe(LESARTEN_VORGABE.L6);
	});

	it('stellt die Lesarten am Mehr auf die Vorgabe, L9 und L13 auf «alle»', () => {
		expect(lesartenImMiteigentum({ ...LESARTEN_VORGABE, L4: 'einfach', L12: 'anwesende', L13: 'anwesende' })).toMatchObject({
			L4: LESARTEN_VORGABE.L4,
			L12: LESARTEN_VORGABE.L12,
			L9: 'alle',
			L13: 'alle'
		});
	});
});

describe('Die Frist zur zweiten Versammlung bei Miteigentum', () => {
	it('kennt ohne Frist der Ordnung keine und schreibt keinen Vermerk', () => {
		const b = pruefeZehntagesfrist('2027-03-01', '2027-03-03', null, true);
		expect(b).toMatchObject({ eingehalten: true, hinweis: MITEIGENTUM_OHNE_FRIST });
		expect(fristvermerk('2027-03-01', '2027-03-03', { tage: null, fundstelle: null, miteigentum: true })).toBeNull();
	});

	it('rechnet die Frist der Ordnung ab dem Tag nach der ersten, auch eine kürzere als zehn Tage', () => {
		expect(pruefeZehntagesfrist('2027-03-01', '2027-03-08', 7, true).eingehalten).toBe(false);
		expect(pruefeZehntagesfrist('2027-03-01', '2027-03-09', 7, true).eingehalten).toBe(true);
		const vermerk = fristvermerk('2027-03-01', '2027-03-20', { tage: 30, fundstelle: 'Art. 18 lit. d', miteigentum: true });
		expect(vermerk).toContain('30 volle Tage');
		expect(vermerk).not.toMatch(/712p|Art\. 75/);
	});

	it('vertagt ohne eigene Regel der zweiten in eine neue erste und nennt keinen Art. 712p', () => {
		const v = vertagungImMiteigentum({
			fundstelleErste: 'Art. 18 lit. d der Ordnung',
			eigeneZweite: false,
			zeitweiseBeschlussfaehig: false,
			fristTage: null,
			ersteAm: '2027-03-01'
		});
		expect(v).toMatchObject({ grund: 'Nicht beschlussfähig (Art. 18 lit. d der Ordnung).', neueErste: true });
		expect(JSON.stringify(v)).not.toContain('712p');
	});
});
