/**
 * Fassung 2026-12-09: Reste aus (c2) (Block c3b der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von
 * (c3b)»). Je Satz beide Richtungen: ab 2026-12-09 neu, 2026-12-08 wie vorher (AD-4); Kerntext für alle Fassungen,
 * wo die Fachfrage es trägt. Fachfragen `quellen/pruefung/berichte/2026-11-26-votum-c3b-fachfrage-fach.md`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { lesartVon, pruefeLesartenImRegelwerk, SCHRIFTLICH_AUSGESCHLOSSEN } from '#lib/domain/lesarten.js';
import {
	EINWAND_IM_SAAL_NUR_MILDER_C3B,
	EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF,
	ergebniskarte,
	FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH_ALLEIN,
	GESUCH_GENUEGT,
	GESUCH_RAT,
	HERKUNFT_FINDEN,
	HERKUNFT_FINDEN_ABWEICHUNG,
	RESTE_C2_AB,
	resteC2Ab,
	UNSICHERHEIT_BEENDEN_NOTWENDIG,
	UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT
} from '#lib/domain/entscheidbaum.js';
import { karteMitReglement, type Reglementsregel } from '#lib/domain/reglement.js';
import { VON_HAND_EINWAND_ZEIGER_NUR_MILDER } from '#lib/domain/vonhand.js';
import { KONSULTATIV_SATZ, KONSULTATIV_WERTUNG } from '#lib/domain/konsultativ.js';
import { WIDERSPRUCH_FOLGE_SCHWEIGEN } from '#lib/domain/auszaehlung.js';
import { saetze } from '../../scripts/lib/textform.mjs';
import { satzlaengeInOrdnung } from './satzlaenge-schritt8';
import {
	ALS_VEREINBARUNG,
	BLATT,
	ERSETZUNGEN,
	MEHRERE_SAEUMIGE,
	MEHRERE_SAEUMIGE_VOTUM,
	VERTRETENER,
	VOLLMACHT_AN_IHN,
	VOR_K
} from '#lib/rules/quorum-2026-12-09.js';
import { VOLLMACHT_AN_IHN as VOLLMACHT_AN_IHN_VORHER } from '#lib/rules/quorum-2026-11-15.js';
import { MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER } from '#lib/rules/quorum-2026-12-07.js';

const NEU = holeRegelwerk('2026-12-09');
const VOR = holeRegelwerk('2026-12-08');
const PROZESS = 'k-prozessfuehrung';
const ZWECK = 'k-zweckbestimmung';
const NOTWENDIG = 'k-baulich-notwendig';
const MIT_FRIST = ['k-zweckbestimmung', 'k-grundstueck-verkauf', 'k-sonderrecht-abgrenzen', 'k-vorkaufsrecht', 'k-aufhebung', 'k-reglement-andere-ordnung'];

const knoten = (rw: Regelwerk, id: string) => rw.knoten.find((x) => x.id === id)!;

/** Der Kasten ohne Regel, unter einer angewandten Regel, und der Abschnitt zum Einwand im Saal (wie 2026-12-07). */
function kaesten(rw: Regelwerk, id: string): { ohne: string; mit: string; saal: string } {
	const k = knoten(rw, id);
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

describe('Fassung 2026-12-09', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(RESTE_C2_AB).toBe('2026-12-09');
		expect(resteC2Ab('2026-12-09')).toBe(true);
		expect(resteC2Ab('2026-12-08')).toBe(false);
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
		// Kein Mehr, keine Frage und keine Lesart ändert sich.
		expect(NEU.fragen).toStrictEqual(VOR.fragen);
		for (const k of VOR.knoten) {
			const n = knoten(NEU, k.id);
			expect([n.typ, n.kopfbasis, n.reglementsverhalten], k.id).toStrictEqual([k.typ, k.kopfbasis, k.reglementsverhalten]);
		}
	});

	it('der Hinweis zur Vollmacht mit E. 3.8 und 3.9 (C2-F-1-2), nur an der Prozessführung', () => {
		expect(VOLLMACHT_AN_IHN).toBe(VOLLMACHT_AN_IHN_VORHER.replace('E. 3.8)', 'E. 3.8 und 3.9)'));
		expect(JSON.stringify(knoten(NEU, PROZESS).hinweise)).toContain(VOLLMACHT_AN_IHN);
		expect(JSON.stringify(NEU)).not.toContain(VOLLMACHT_AN_IHN_VORHER);
		expect(JSON.stringify(knoten(VOR, PROZESS).hinweise)).toContain(VOLLMACHT_AN_IHN_VORHER);
		expect(ERSETZUNGEN.map(([, , n]) => n)).toStrictEqual([1, 6, 6, 6, 1, 1]);
	});

	it('der Vertretene und das Blatt ohne Bewirtschaftung an den sechs Karten mit Frist (C2-R3-F-7, C2-L-14)', () => {
		for (const id of MIT_FRIST) {
			const weg = knoten(NEU, id).einstimmigkeitsweg ?? '';
			expect(weg, id).toContain(VERTRETENER);
			expect(weg, id).toContain(BLATT);
			expect(knoten(VOR, id).einstimmigkeitsweg ?? '', id).not.toContain('gleichlautenden Blatt. Stimmen');
		}
		// Am Sonderinhalt ohne Frist bleibt «demselben Blatt».
		expect(knoten(NEU, 'k-reglement-sonderinhalt').einstimmigkeitsweg).toContain('auf demselben Blatt.');
		expect(JSON.stringify(NEU).split(VERTRETENER).length - 1).toBe(6);
	});

	it('mehrere Säumige: die Beanstandung bindet nur die Anwesenden, zuerst gefragt (C2-R4-F-5, C2-R4-L-6, C2-R5-L-1)', () => {
		expect(MEHRERE_SAEUMIGE).toContain('Das bindet nur, wer selbst da ist. Wer fehlt, kann den Beschluss deswegen trotzdem anfechten (Rz. 223 ad Art. 712m)');
		expect(MEHRERE_SAEUMIGE).toContain('Über die Klage gegen einen Säumigen stimmen er');
		expect(MEHRERE_SAEUMIGE).toContain('einer anderen Person, die darüber mitstimmen darf.');
		expect(MEHRERE_SAEUMIGE.startsWith(MEHRERE_SAEUMIGE_VORHER.slice(0, 200))).toBe(true);
		expect(MEHRERE_SAEUMIGE_VOTUM.indexOf('deshalb zuerst nach einer Beanstandung')).toBeGreaterThan(0);
		expect(MEHRERE_SAEUMIGE_VOTUM.indexOf('deshalb zuerst nach einer Beanstandung')).toBeLessThan(
			MEHRERE_SAEUMIGE_VOTUM.indexOf('einen Folgeantrag an')
		);
		// Codeprüfung c3b, M1, M2, H1: Rückzugsgrund auch bei neuer Ankündigung, wo Mehr und Ausstand gesetzt werden,
		// und zuerst die Folgeanträge.
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('abgestimmt wurde oder sie neu angekündigt wird.');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('«Ein Folgeantrag zu einem angekündigten Antrag»; dort wählen Sie auch das Mehr.');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('Den Ausstand setzen Sie, wenn der Folgeantrag aufgerufen ist, unter «Jetzt möglich».');
		expect(MEHRERE_SAEUMIGE_VOTUM).not.toContain('setzen Sie dort Mehr und Ausstand');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('ziehen Sie zuerst schon angelegte Folgeanträge zurück und dann den angekündigten Antrag');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('lässt Votum bei diesem Folgeantrag ruhen');
		const begruendung = knoten(NEU, PROZESS).begruendung ?? '';
		expect(begruendung).toContain(`${MEHRERE_SAEUMIGE} ${MEHRERE_SAEUMIGE_VOTUM}`);
		expect(knoten(VOR, PROZESS).begruendung).toContain(MEHRERE_SAEUMIGE_VORHER);
		// Website: der Absatz «Bei ausstehenden Beiträgen» ohne den Satz zu Votum.
		const absatz = JSON.stringify(VOR_K[PROZESS]);
		expect(absatz).toContain(JSON.stringify(MEHRERE_SAEUMIGE).slice(1, -1));
		expect(absatz).not.toContain('In Votum gilt');
	});

	it('notwendige Massnahme: das Gesuch genügt, mit Beilagen und Rat, ab 2026-12-09 (C3B-F-1)', () => {
		const neu = kaesten(NEU, NOTWENDIG);
		const vor = kaesten(VOR, NOTWENDIG);
		for (const t of [neu.ohne, neu.mit]) {
			expect(t).toContain(GESUCH_GENUEGT);
			expect(t).toContain(GESUCH_RAT);
		}
		// Hinter der Frist, nicht davor (C3B-F-1-1).
		expect(neu.ohne.indexOf('Sicher ist, das Gesuch innert eines Monats')).toBeLessThan(neu.ohne.indexOf(GESUCH_GENUEGT));
		expect(neu.mit.indexOf('Sicher ist es innert eines Monats')).toBeLessThan(neu.mit.indexOf(GESUCH_GENUEGT));
		expect(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH_ALLEIN).toContain(GESUCH_GENUEGT);
		for (const t of [vor.ohne, vor.mit]) expect(t).not.toContain(GESUCH_GENUEGT);
		// Der Weg aus der Unsicherheit mit dem Vorbehalt des Reglements (C3B-F-5 (i)).
		expect(neu.ohne).toContain(UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT);
		expect(vor.ohne).toContain(UNSICHERHEIT_BEENDEN_NOTWENDIG);
	});

	it('Kasten unter einer Regel: der Protokollsatz nach beiden Zählweisen und die Frist für Abwesende (C2-L-13, C2-R2-L-11)', () => {
		const neu = kaesten(NEU, NOTWENDIG).mit;
		expect(neu).toContain('erreicht hätte. Rechnen Sie dabei die Köpfe nach den Anwesenden und nach allen Eigentümern.');
		expect(neu).toContain('kann die Ablehnung innert eines Monats anfechten. Für Abwesende ohne Vertretung beginnt die Frist in der Regel mit dem Erhalt des Protokolls.');
		const vor = kaesten(VOR, NOTWENDIG).mit;
		expect(vor).toContain('erreicht hätte. ');
		expect(vor).not.toContain('nach den Anwesenden und nach allen Eigentümern');
	});

	it('Zweckbestimmung: der Abschnitt im Saal ab 2026-12-09 (C3B-F-3, C3B-F-4-2)', () => {
		const neu = kaesten(NEU, ZWECK).saal;
		expect(neu).toBe(EINWAND_IM_SAAL_NUR_MILDER_C3B);
		expect(neu).toContain('unterschreibt für die Einheit der Eigentümer; bei der Zweckbestimmung stimmt er nicht mit (Rz. 46 ad Art. 712o)');
		expect(neu).toContain('(SVIT-Kommentar Rz. 22 ad Art. 712o)');
		expect(neu).toContain('Sicher ist sonst, dass an einer Versammlung alle dasselbe Blatt unterschreiben, selbst oder durch einen Vertreter mit einer Vollmacht');
		expect(neu).toContain('nimmt die Urkundsperson die Zustimmung dort auf (Rz. 58a ad Art. 712d)');
		expect(neu).toContain('ohne sie, bei der Person, die auf dem Blatt steht');
		expect(neu).toContain('Sie beginnt mit der Versammlung, für Abwesende ohne Vertretung in der Regel ab Erhalt des Protokolls. Sagen Sie das');
		// Nie, dass Nutzniesser unterschreiben müssen (C3B-F-3-2).
		expect(neu).not.toContain('lassen Sie auch ihn unterschreiben');
		expect(kaesten(VOR, ZWECK).saal).toBe(EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF);
	});

	it('Herkunft: die abweichende Fassung ab 2026-12-09 (C2-L-16, C3B-F-7)', () => {
		expect(kaesten(NEU, NOTWENDIG).ohne).toContain(HERKUNFT_FINDEN_ABWEICHUNG);
		expect(kaesten(VOR, NOTWENDIG).ohne).toContain(HERKUNFT_FINDEN);
		expect(HERKUNFT_FINDEN_ABWEICHUNG).toContain('Es gilt die zuletzt wirksam beschlossene Fassung, auch wenn sie nicht angemerkt ist.');
		expect(HERKUNFT_FINDEN_ABWEICHUNG).not.toContain('Fragen Sie beide');
	});

	it('Hinweis über der Maske: Name der Maske, Vertreter, Frist für Abwesende (C2-R3-L-9, C2-R5-L-3, C3B-F-4)', () => {
		expect(VON_HAND_EINWAND_ZEIGER_NUR_MILDER).toContain('Die Maske «Beschluss von Hand festhalten» brauchen Sie dafür nicht');
		expect(VON_HAND_EINWAND_ZEIGER_NUR_MILDER).not.toContain('Einen Beschluss von Hand braucht es');
		expect(VON_HAND_EINWAND_ZEIGER_NUR_MILDER).toContain('unterschreibt für ihn sicher nur mit einer schriftlichen Vollmacht');
		expect(VON_HAND_EINWAND_ZEIGER_NUR_MILDER).toContain('ab heute läuft, für Abwesende ohne Vertretung in der Regel ab Erhalt des Protokolls.');
	});

	it('schriftlicher Weg mit dem Vorbehalt des Reglements, Kerntext (C2-F-4-2, C2-F-N-2, C2-L-20)', () => {
		expect(SCHRIFTLICH_AUSGESCHLOSSEN('wird sie')).toContain('etwa unter «Zirkularbeschluss» oder «Beschlussfassung ohne Versammlung»');
		expect(lesartVon('L12')!.wahlen.map((w) => w.wirkung).join(' ')).toContain(
			'oder fassen Sie den Beschluss schriftlich mit allen, wenn Ihr Reglement das nicht ausschliesst'
		);
		expect(JSON.stringify(lesartVon('L6'))).toContain('Beschluss vor, wenn Ihr Reglement das nicht ausschliesst');
		for (const t of [KONSULTATIV_SATZ, KONSULTATIV_WERTUNG]) expect(t).toContain('oder, wenn das Reglement das nicht ausschliesst, ein schriftlicher');
		const auszaehlung = readFileSync('src/lib/domain/auszaehlung.ts', 'utf8');
		expect(auszaehlung).not.toContain('Wermelinger, Rz. 127 ad Art. 712m');
		expect(auszaehlung.split('Rz. 124, 126 ad Art. 712m').length - 1).toBe(2);
		const skript = readFileSync('scripts/quorumsbaum-export.mjs', 'utf8');
		expect(skript).not.toContain("'das, wenn alle denselben schriftlichen Antrag unterschreiben oder an einer Versammlung alle anwesend oder ' +");
	});

	it('der Widerspruch: die Folge des Schweigens dem Saal gesagt (C2-L-17)', () => {
		expect(WIDERSPRUCH_FOLGE_SCHWEIGEN).toBe(
			'Sagen Sie dem Saal schon bei der Frage, dass wer jetzt schweigt, das Recht zur Anfechtung verlieren kann.'
		);
	});

	it('neue Sätze nicht länger als die Hausgrenze', () => {
		const neue = [
			VOLLMACHT_AN_IHN,
			BLATT,
			ALS_VEREINBARUNG,
			MEHRERE_SAEUMIGE,
			MEHRERE_SAEUMIGE_VOTUM,
			EINWAND_IM_SAAL_NUR_MILDER_C3B,
			FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH_ALLEIN,
			UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT,
			HERKUNFT_FINDEN_ABWEICHUNG,
			VON_HAND_EINWAND_ZEIGER_NUR_MILDER,
			SCHRIFTLICH_AUSGESCHLOSSEN('wird sie'),
			KONSULTATIV_SATZ,
			KONSULTATIV_WERTUNG,
			WIDERSPRUCH_FOLGE_SCHWEIGEN,
			((t) => t.slice(t.indexOf('Fällt das Ergebnis'), t.indexOf('Wird im Saal bestritten')))(kaesten(NEU, NOTWENDIG).mit)
		];
		// Seit Schritt 8 misst der Satzteiler über «Bst.» und «i.V.m.» hinweg; die seither bekannten langen Sätze nimmt `satzlaengeInOrdnung` aus (S8-1).
		expect(neue.flatMap((t) => saetze(t)).filter((s) => !satzlaengeInOrdnung(s))).toEqual([]);
	});
});
