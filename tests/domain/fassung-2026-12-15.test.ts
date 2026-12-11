/**
 * Fassung 2026-12-15: Prozessführung ohne Bewirtschaftung (Block c3h der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`,
 * «Schnitt von (c3h)»). Je Satz beide Richtungen: ab 2026-12-15 neu, 2026-12-14 wie vorher (AD-4). Fachfragen
 * `quellen/pruefung/berichte/2026-11-27-votum-c3h-fachfrage-fach.md`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk, lesartVon } from '#lib/domain/lesarten.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	EINTRAGUNG_OHNE,
	ERSETZUNGEN,
	MEHRERE_SAEUMIGE,
	OHNE_BEWIRTSCHAFTUNG,
	PARTNER_WEBSITE,
	RAT_BEI,
	VERLAENGERN,
	VOR_K,
	begruendungAufDerWebsite,
	nachDieserFassung
} from '#lib/rules/quorum-2026-12-15.js';
import {
	MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER,
	RAT_BEI as RAT_BEI_VORHER,
	VERLAENGERN as VERLAENGERN_VORHER,
	PARTNER_WEBSITE as PARTNER_WEBSITE_VORHER
} from '#lib/rules/quorum-2026-12-14.js';
import { nachDieserFassung as nachDieserFassung_2026_12_19 } from '#lib/rules/quorum-2026-12-19.js';
import { ERSETZUNGEN as ERSETZUNGEN_2026_12_20 } from '#lib/rules/quorum-2026-12-20.js';

// Seit Schritt 8 (Fassung 2026-12-20, S8L-3) nennt der Hinweis zur Partnerin zweimal «an den Stimmen der Partnerin»;
// das Handbuch folgt der aktuellen Karte.
const nachSchritt8 = (t: string) => ERSETZUNGEN_2026_12_20.reduce((x, [alt, neu]) => x.split(alt).join(neu), t);

const NEU = holeRegelwerk('2026-12-15');
const VOR = holeRegelwerk('2026-12-14');
const PROZESS = 'k-prozessfuehrung';
const WURZEL = join(__dirname, '..', '..');
const datei = (pfad: string) => readFileSync(join(WURZEL, pfad), 'utf8');

const knoten = (rw: Regelwerk, id: string) => rw.knoten.find((x) => x.id === id)!;
const roh = (t: string) => JSON.stringify(t).slice(1, -1);
const prozess = (rw: Regelwerk) => JSON.stringify(knoten(rw, PROZESS));
const ERSTER_SATZ =
	'Führt die Bewirtschaftung für die Gemeinschaft einen Zivilprozess, braucht sie vorher die Ermächtigung der ' +
	'Versammlung (ZGB Art. 712t Abs. 2).';

describe('Fassung 2026-12-15', () => {
	it('ist die aktuelle und in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('ändert nur Texte, und nur an der Prozessführung', () => {
		const gerüst = (rw: Regelwerk) => rw.knoten.map((k) => [k.id, k.typ, k.kopfbasis, k.reglementsverhalten]);
		expect(gerüst(NEU)).toEqual(gerüst(VOR));
		expect(NEU.fragen).toEqual(VOR.fragen);
		for (const k of NEU.knoten) if (k.id !== PROZESS) expect(k, k.id).toEqual(knoten(VOR, k.id));
		expect(knoten(NEU, PROZESS).titel).toBe(knoten(VOR, PROZESS).titel);
	});

	it('jede Ersetzung greift einmal, und nur in der neuen Fassung', () => {
		for (const [alt, neu, n] of ERSETZUNGEN) {
			expect(JSON.stringify(VOR).split(roh(alt)).length - 1, alt.slice(0, 40)).toBe(n);
			expect(JSON.stringify(VOR).includes(roh(neu)), alt.slice(0, 40)).toBe(false);
			expect(prozess(NEU)).toContain(roh(neu));
		}
	});

	// Codeprüfung c3h, N3: nur für Wortlaute der Vorfassungen gedacht; die der Vorfassung 2026-12-14 ist selbst nicht idempotent.
	it('nachDieserFassung setzt den ersten Satz nicht doppelt ein', () => {
		const einmal = nachDieserFassung(ERSTER_SATZ);
		expect(nachDieserFassung(einmal)).toBe(einmal);
		expect(einmal.split('Hat Ihre Gemeinschaft keine Bewirtschaftung').length - 1).toBe(1);
	});
});

describe('Ohne Bewirtschaftung, am Anfang der Begründung (Fachfrage C3H-F-1, F-2, «Zum Schluss»)', () => {
	const begruendung = () => knoten(NEU, PROZESS).begruendung;

	it('steht gleich hinter dem ersten Satz, nur ab 2026-12-15', () => {
		expect(begruendung().startsWith(`${ERSTER_SATZ} ${OHNE_BEWIRTSCHAFTUNG}`)).toBe(true);
		expect(knoten(VOR, PROZESS).begruendung).not.toContain('Hat Ihre Gemeinschaft keine Bewirtschaftung');
	});

	it('wer als Bewirtschaftung gilt, in beide Richtungen (C3H-F-1-1)', () => {
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('wen die Versammlung zur Verwaltung gewählt oder das Gericht eingesetzt hat, auch eine Eigentümerin');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Ein Ausschuss, eine Person, der die Versammlung nur einzelne Aufgaben übertragen hat, oder Eigentümer, die ohne Wahl verwalten, sind es nicht');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('deren Vertrag abgelaufen ist (Rz. 70 ad Art. 712q)');
		// F-1-6: die Wahl als anderer Weg; Runde 1 (Fach C3H-R1-F-1, Laien L-2): angekündigt, Reglement, vor der Ermächtigung.
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Die Versammlung kann eine Bewirtschaftung wählen, auch eine Eigentümerin, in einem eigenen Traktandum, das die Wahl ankündigt.');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Dafür genügt das einfache Mehr, wenn Ihr Reglement nichts anderes sagt (Rz. 46 ad Art. 712q). Stimmen Sie darüber vor der Ermächtigung ab');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Steht sie nicht in der Einladung oder kommt sie nicht zustande, bestimmen Sie in der Ermächtigung');
	});

	it('die Vertreterin, ihr Umfang und die Ankündigung (C3H-F-1-2 bis F-1-4)', () => {
		for (const teil of [
			'Bei ausstehenden Beiträgen sind das Schlichtung, Klage und die definitive Eintragung des Pfandrechts, bei einem Prozess gegen die Gemeinschaft die Verteidigung.',
			'einen Vergleich schliessen, ein Rechtsmittel ergreifen und eine Anwältin beauftragen darf. Nennen Sie auch, bis zu welchem Betrag sie Geld der Gemeinschaft ausgeben darf',
			// Runde 1 (Fach C3H-R1-F-3, Laien L-1, L-7): die ersten Schritte mit dem einfachen Mehr vorweg.
			'Für Betreibung, Rechtsöffnung und die vorläufige Eintragung genügt ein eigener Antrag mit dem einfachen Mehr, der dieselbe Person bestimmt und einen Betrag nennt.',
			'der Säumige und seine Angehörigen stimmen auch darüber nicht mit',
			'Steht die Person fest, nennen Sie sie.',
			'Der Beschluss zur Klage braucht dasselbe Mehr wie die Ermächtigung.',
			'Vor Gericht legt die Vertreterin einen Auszug daraus als Vollmacht vor (Rz. 31, 76, 103 ad Art. 712t)',
			'Das ist nicht die Gegenpartei und keiner ihrer Angehörigen (Ehegatte, Verwandte in gerader Linie).'
		])
			expect(OHNE_BEWIRTSCHAFTUNG, teil).toContain(teil);
		expect(OHNE_BEWIRTSCHAFTUNG).not.toContain('Nennen Sie die Person im Traktandum');
	});

	it('was nicht übergeht: Befugnisse ohne Ermächtigung und der dringende Fall, beide Wörter (Bedingungen 1 und 2)', () => {
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Wo diese Karte von der Bewirtschaftung oder der Verwaltung spricht');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('darf sie nur, soweit der Beschluss es nennt');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('im dringenden Fall gilt ohne Bewirtschaftung nicht, was weiter unten für sie steht');
		// Der Verweis «weiter unten» trifft: Die Sätze zum dringenden Fall der Bewirtschaftung stehen dahinter.
		expect(begruendung().indexOf('In dringenden Fällen darf die Verwaltung handeln')).toBeGreaterThan(
			begruendung().indexOf(OHNE_BEWIRTSCHAFTUNG)
		);
	});

	it('der dringende Fall: zuerst das Mildere, die Genehmigung sofort (C3H-F-2-1 bis F-2-3)', () => {
		const betreibung = OHNE_BEWIRTSCHAFTUNG.indexOf('unterbricht sie bei Geld schon eine Betreibung, sonst ein Schlichtungsgesuch');
		const erstreckung = OHNE_BEWIRTSCHAFTUNG.indexOf('Läuft eine Frist des Gerichts, auch gegen die Gemeinschaft');
		const klage = OHNE_BEWIRTSCHAFTUNG.indexOf('Ob sie so auch für die Gemeinschaft klagen darf, ist nicht geklärt.');
		expect(betreibung).toBeGreaterThan(-1);
		expect(erstreckung).toBeGreaterThan(betreibung);
		expect(klage).toBeGreaterThan(erstreckung);
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Lassen Sie die Klage sofort genehmigen');
		// Runde 1: wer betreibt (Fach R1-F-4), Zeitpunkt (Laien L-4), auch gegen die Gemeinschaft (R1-F-2), Vertreterin (R1-F-8).
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Ist noch niemand dafür bestimmt, darf eine Eigentümerin die Verjährung so für die Gemeinschaft unterbrechen');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Ist die Erstreckung kurz vor Ablauf nicht gewährt, darf eine Eigentümerin tun');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Läuft eine Frist des Gerichts, auch gegen die Gemeinschaft, etwa für die Antwort auf eine Klage, beantragt eine Eigentümerin vor Ablauf');
		// Runde 4 (Fach C3H-R4-F-2, F-3): nach dem Schlichtungsgesuch die Genehmigung; die Nachfrist erstrecken.
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Ein Schlichtungsgesuch lassen Sie vor der Verhandlung genehmigen, die innert zwei Monaten stattfindet (ZPO Art. 203 Abs. 1).');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Reicht die Frist dafür nicht, beantragen Sie vor ihrem Ablauf auch für sie eine Erstreckung (ZPO Art. 144 Abs. 2).');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('Bestimmen Sie dabei, wer die Gemeinschaft weiter vertritt, mit dem Umfang oben.');
		expect(OHNE_BEWIRTSCHAFTUNG).not.toContain('darf nach dem Gesetz nur eine Bewirtschaftung');
		expect(OHNE_BEWIRTSCHAFTUNG).toContain('können die Kosten an der Eigentümerin hängen bleiben, die geklagt hat');
	});
});

describe('Die eigens geänderten Stellen (C3H-F-B-1, F-B-2, F-3-1)', () => {
	it('die vorläufige Eintragung braucht ohne Bewirtschaftung vorher einen Beschluss (F-B-1)', () => {
		expect(prozess(NEU)).toContain(roh(`Die Bewirtschaftung braucht dafür keine Ermächtigung. ${EINTRAGUNG_OHNE}`));
		expect(EINTRAGUNG_OHNE).toContain('Dafür genügt das einfache Mehr (ZGB Art. 712i Abs. 2; Rz. 17 ad Art. 712i)');
		expect(EINTRAGUNG_OHNE).toContain('genügt das Reglement (Rz. 18 ad Art. 712i)');
		// Runde 1 (Fach C3H-R1-F-5): der Weg über das Gericht.
		expect(EINTRAGUNG_OHNE).toContain('Kommt er nicht zustande, kann jede Eigentümerin das Gericht bitten, sie dazu zu ermächtigen.');
		expect(prozess(NEU)).toContain('Ohne Bewirtschaftung gilt dafür, was in dieser Karte ab dem Satz «Droht die Verjährung, unterbricht sie bei Geld» steht.');
		expect(OHNE_BEWIRTSCHAFTUNG.startsWith('Hat Ihre Gemeinschaft keine Bewirtschaftung')).toBe(true);
		expect(OHNE_BEWIRTSCHAFTUNG.endsWith('Was folgt, gilt für jede Gemeinschaft, ohne Bewirtschaftung mit den zwei Ausnahmen oben.')).toBe(true);
		// Runde 5: die Ziele der Verweise stehen im Absatz.
		// Codeprüfung c3h, Durchgang 2 (N-b): als Satzanfang und nur einmal.
		for (const ziel of ['Droht die Verjährung, unterbricht sie bei Geld', 'Verlangt das Gericht eine Vollmacht, genehmigen Sie']) {
			expect(OHNE_BEWIRTSCHAFTUNG.split(ziel).length - 1, ziel).toBe(1);
			expect(OHNE_BEWIRTSCHAFTUNG, ziel).toContain(`. ${ziel}`);
		}
		expect(VERLAENGERN).toContain('beim Satz «Verlangt das Gericht eine Vollmacht, genehmigen Sie» steht.');
		expect(prozess(VOR)).not.toContain(roh(EINTRAGUNG_OHNE));
	});

	it('die Erstreckung nach einer Ablehnung mit der Eigentümerin, die die Eintragung verlangt hat (F-B-2)', () => {
		expect(VERLAENGERN).toContain('Gibt es keine Bewirtschaftung, vereinbaren Sie es mit einer Eigentümerin, am besten mit der, die die vorläufige Eintragung verlangt hat.');
		expect(VERLAENGERN_VORHER).not.toContain('vereinbaren Sie es mit einer Eigentümerin');
	});

	it('der Rat ohne Bewirtschaftung mit eigenem Antrag, die Kosten offen (F-3-1)', () => {
		expect(RAT_BEI).toContain('gibt ihn, wen der Beschluss zum Prozess bestimmt hat');
		expect(RAT_BEI).toContain('kündigen Sie in der Einladung einen eigenen Antrag an, über den Sie vor der Abstimmung über die Klage abstimmen');
		expect(RAT_BEI).toContain('Ob die Gemeinschaft ihn dann bezahlt, ist nicht geklärt');
		expect(RAT_BEI).not.toContain('auf eigene Rechnung');
		expect(RAT_BEI).not.toContain('sonst klären Sie vor der Versammlung, wer ihn geben darf');
		expect(RAT_BEI_VORHER).toContain('sonst klären Sie vor der Versammlung, wer ihn geben darf');
		// Der Auftrag der Bewirtschaftung bleibt für den Fall mit ihr.
		expect(RAT_BEI).toContain('Den Auftrag gibt am besten die Bewirtschaftung');
	});
});

describe('Äusserung und Einladung (Laien C3E-R4-L-2, R4-L-3; C3H-F-4-1, F-5-1)', () => {
	it('die zehn Tage ab Erhalt, als Rat', () => {
		expect(MEHRERE_SAEUMIGE).toContain(
			'mit einer Frist von etwa zehn Tagen, sich dazu zu äussern. Rechnen Sie die zehn Tage wie bei der Einladung unten ab Erhalt'
		);
		expect(MEHRERE_SAEUMIGE_VORHER).not.toContain('Rechnen Sie die zehn Tage');
	});

	it('die Adresse im Ausland: zuerst die in der Schweiz, dann mehr Zeit', () => {
		const ausland = MEHRERE_SAEUMIGE.indexOf('Wohnt jemand im Ausland, schicken Sie die Einladung an die Adresse in der Schweiz');
		expect(ausland).toBeGreaterThan(MEHRERE_SAEUMIGE.indexOf('oft erst Tage später ab.'));
		expect(MEHRERE_SAEUMIGE).toContain('lassen ihm mehr Zeit als sonst (Rz. 24a, 26 ad Art. 712n)');
		expect(MEHRERE_SAEUMIGE_VORHER).not.toContain('im Ausland');
	});
});

describe('Website', () => {
	it('die Begründung trägt denselben Absatz', () => {
		const website = 'Führt die Bewirtschaftung für die Gemeinschaft einen Zivilprozess, braucht sie vorher die Ermächtigung der Versammlung (ZGB Art. 712t Abs. 2). Diese Ermächtigung ist eine wichtigere Verwaltungshandlung.';
		expect(begruendungAufDerWebsite(website)).toContain(`${ERSTER_SATZ} ${OHNE_BEWIRTSCHAFTUNG} Diese Ermächtigung`);
		expect(() => begruendungAufDerWebsite('ohne den ersten Satz')).toThrow();
		expect(datei('scripts/quorumsbaum-export.mjs')).toContain('begruendungAufDerWebsite(');
	});

	it('der Absatz «Bei ausstehenden Beiträgen» mit Äusserung, Ausland und vorläufiger Eintragung', () => {
		const absatz = VOR_K[PROZESS]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!;
		expect(absatz.text).toContain(MEHRERE_SAEUMIGE);
		expect(absatz.text).toContain(`Die Bewirtschaftung braucht dafür keine Ermächtigung. ${EINTRAGUNG_OHNE}`);
	});

	it('die Sätze zur eingetragenen Partnerin mit Rat und Erstreckung dieser Fassung', () => {
		expect(PARTNER_WEBSITE).toContain(RAT_BEI);
		expect(PARTNER_WEBSITE).toContain('vereinbaren Sie es mit einer Eigentümerin');
		expect(PARTNER_WEBSITE_VORHER).not.toContain('vereinbaren Sie es mit einer Eigentümerin');
	});
});

describe('Handbuch und Kern', () => {
	it('das Handbuch trägt die Sätze dieser Fassung', () => {
		const handbuch = datei('docs/versammlung-fuehren.md').replace(/\s+/g, ' ');
		// Seit der Fassung 2026-12-17 (Block C K6) mit dem Satz zur Wahl jener Fassung, seit 2026-12-19 (Schritt 7,
		// Liste D) mit deren drei Ergänzungen; das Handbuch folgt der aktuellen Karte.
		for (const t of [nachDieserFassung_2026_12_19(OHNE_BEWIRTSCHAFTUNG), EINTRAGUNG_OHNE, RAT_BEI, VERLAENGERN])
			expect(handbuch, t.slice(0, 40)).toContain(nachSchritt8(t));
		expect(handbuch).toContain('ab der Fassung 2026-12-15 rechnen Sie die zehn Tage wie bei der Einladung ab Erhalt');
		expect(handbuch).toContain('Ab 2026-12-15: Wohnt jemand im Ausland');
	});

	it('der Rat an L11 sagt, wer ohne Bewirtschaftung handelt, in allen Fassungen (C3H-F-6-1)', () => {
		const l11 = lesartVon('L11')!;
		for (const rat of [l11.ratNachAnnahme!, l11.ratNachAnnahmeNachDerLehre!])
			expect(rat).toContain('wartet nicht auf die weitere Versammlung. Gibt es keine Bewirtschaftung, handelt, wer im Beschluss dazu bestimmt ist. Ist niemand bestimmt, handelt im dringenden Fall eine Eigentümerin für die Gemeinschaft (ZGB Art. 647 Abs. 2 Ziff. 2). Läuft eine Frist des Gerichts, beantragt sie vor ihrem Ablauf eine Erstreckung (ZPO Art. 144 Abs. 2). Droht die Verjährung, unterbricht sie diese, bei Geld mit einer Betreibung, sonst mit einem Schlichtungsgesuch (OR Art. 135 Ziff. 2).');
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		for (const t of [OHNE_BEWIRTSCHAFTUNG, EINTRAGUNG_OHNE, MEHRERE_SAEUMIGE, RAT_BEI, VERLAENGERN, PARTNER_WEBSITE])
			for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
