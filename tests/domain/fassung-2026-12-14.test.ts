/**
 * Fassung 2026-12-14: Prozessführung (Block c3e der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von
 * (c3e)»). Je Satz beide Richtungen: ab 2026-12-14 neu, 2026-12-13 wie vorher (AD-4). Fachfragen
 * `quellen/pruefung/berichte/2026-11-27-votum-c3e-fachfrage-fach.md`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ERSETZUNGEN,
	MEHRERE_SAEUMIGE,
	MEHRERE_SAEUMIGE_VOTUM,
	PARTNER_RAT_WEBSITE,
	PARTNER_VOLLMACHT,
	PARTNER_WEBSITE,
	RAT_BEI,
	VERLAENGERN,
	VOR_K,
	VOLLMACHT_AN_IHN,
	VOLLMACHT_AN_IHN_WEBSITE
} from '#lib/rules/quorum-2026-12-14.js';
import {
	MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER,
	MEHRERE_SAEUMIGE_VOTUM as MEHRERE_SAEUMIGE_VOTUM_VORHER,
	PARTNER_WEBSITE as PARTNER_WEBSITE_VORHER,
	RAT_BEI as RAT_BEI_VORHER,
	VERLAENGERN as VERLAENGERN_VORHER,
	PARTNER_VOLLMACHT as PARTNER_VOLLMACHT_VORHER,
	VOLLMACHT_AN_IHN as VOLLMACHT_AN_IHN_VORHER
} from '#lib/rules/quorum-2026-12-13.js';
import { lesartVon } from '#lib/domain/lesarten.js';
import { RAT_BEI as RAT_BEI_2026_12_15, VERLAENGERN as VERLAENGERN_2026_12_15 } from '#lib/rules/quorum-2026-12-15.js';
import { ERSETZUNGEN as ERSETZUNGEN_2026_12_20 } from '#lib/rules/quorum-2026-12-20.js';

// Seit Schritt 8 (Fassung 2026-12-20, S8L-3) nennt der Hinweis zur Partnerin zweimal «an den Stimmen der Partnerin»;
// das Handbuch folgt der aktuellen Karte.
const nachSchritt8 = (t: string) => ERSETZUNGEN_2026_12_20.reduce((x, [alt, neu]) => x.split(alt).join(neu), t);

const NEU = holeRegelwerk('2026-12-14');
const VOR = holeRegelwerk('2026-12-13');
const PROZESS = 'k-prozessfuehrung';
const WURZEL = join(__dirname, '..', '..');
const datei = (pfad: string) => readFileSync(join(WURZEL, pfad), 'utf8');

const knoten = (rw: Regelwerk, id: string) => rw.knoten.find((x) => x.id === id)!;
const roh = (t: string) => JSON.stringify(t).slice(1, -1);
const prozess = (rw: Regelwerk) => JSON.stringify(knoten(rw, PROZESS));

describe('Fassung 2026-12-14', () => {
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
	});

	it('jede Ersetzung greift einmal, die alte steht nicht mehr da', () => {
		for (const [alt, neu, n] of ERSETZUNGEN) {
			expect(JSON.stringify(VOR).split(roh(alt)).length - 1, alt.slice(0, 40)).toBe(n);
			if (!neu.startsWith(alt)) expect(JSON.stringify(NEU).includes(roh(alt)), alt.slice(0, 40)).toBe(false);
			expect(prozess(NEU)).toContain(roh(neu));
		}
	});
});

describe('Das Blatt an der Prozessführung (Codeprüfung c3c, N2; Fachfrage C3E-F-1 bis F-4)', () => {
	it('die Folge auf dem Blatt, gemessen an allen, die mitstimmen dürfen (C3E-F-1-1)', () => {
		// Runde 1 (Fach C3E-R1-F-1): es zählt der Eingang, und wo.
		expect(MEHRERE_SAEUMIGE).toContain(
			'Schreiben Sie auf das Blatt, bis wann es unterschrieben eingegangen sein muss und wo: bei der Bewirtschaftung oder, ' +
				'gibt es keine, bei einer Person, die Sie auf dem Blatt nennen. Das ist nicht der Säumige und keiner seiner ' +
				'Angehörigen. Wer die Blätter entgegennimmt, hält auf jedem den Tag des Eingangs fest. Ist bis dahin nicht von allen, die über diese Klage mitstimmen dürfen, ' +
				'ein unterschriebenes Blatt eingegangen, ist die Ermächtigung auf diesem Weg nicht erteilt. Auch das gehört auf ' +
				'das Blatt (Rz. 128 ad Art. 712m).'
		);
		expect(MEHRERE_SAEUMIGE).toContain('Die Frist des Blatts lässt sich nicht verlängern. Kommt es nicht vollständig zurück, entscheidet die Versammlung');
		expect(MEHRERE_SAEUMIGE).not.toContain('jedes Blatt');
		// Hinter den Sätzen, wer unterschreibt, vor der Form.
		const folge = MEHRERE_SAEUMIGE.indexOf('Schreiben Sie auf das Blatt, bis wann');
		expect(folge).toBeGreaterThan(MEHRERE_SAEUMIGE.indexOf('am besten für diesen Antrag (Rz. 22 ad Art. 712o).'));
		expect(folge).toBeLessThan(MEHRERE_SAEUMIGE.indexOf('Es zählt das unterschriebene Original'));
		expect(MEHRERE_SAEUMIGE_VORHER).not.toContain('Schreiben Sie auf das Blatt, bis wann');
	});

	it('die Einladungsfrist des Reglements, Posttage und Beleg (C3E-F-3-1, F-3-2)', () => {
		expect(MEHRERE_SAEUMIGE).toContain(
			'Einladungsfrist Ihres Reglements, ab Erhalt gerechnet. Nennt es für ausserordentliche Versammlungen eine eigene, ' +
				'gilt diese; nennt es gar keine, lassen Sie in der Regel mindestens zehn Tage (Rz. 26, 27, 29 ad Art. 712n).'
		);
		expect(MEHRERE_SAEUMIGE).toContain('Rechnen Sie die Frist vom spätesten Erhalt an, mit einigen Tagen für die Post');
		expect(MEHRERE_SAEUMIGE).toContain('Wäre die Versammlung so zu spät für die Klage,');
		// Runde 2 (Fach C3E-R2-F-1): die Form des Reglements.
		expect(MEHRERE_SAEUMIGE).toContain('Schreibt Ihr Reglement für die Einladung eine Form vor, etwa das Einschreiben, halten Sie sie ein (Rz. 23, 24 ad Art. 712n). Rechnen Sie bei einem Einschreiben für die Abholung sieben Tage dazu.');
		expect(MEHRERE_SAEUMIGE).toContain('Kommt auch das zu spät und das Blatt nicht vollständig zurück, ist der Fall dringend');
		expect(MEHRERE_SAEUMIGE).toContain('eine Erstreckung (ZPO Art. 132 Abs. 1, 144 Abs. 2; Rz. 79 ad Art. 712t). Erstrecken heisst, das Gericht verlängert die Frist.');
		expect(MEHRERE_SAEUMIGE_VORHER).toContain('Ihres Reglements, ab Erhalt gerechnet. Nennt es keine,');
	});

	it('im dringenden Fall holt die angesetzte Versammlung nach (C3C-R5-F-1, C3E-F-4)', () => {
		expect(MEHRERE_SAEUMIGE).toContain('holt die angesetzte Versammlung die Ermächtigung nach (Rz. 77, 79 ad Art. 712t)');
		expect(MEHRERE_SAEUMIGE).toContain('nennen Sie im Traktandum auch die Genehmigung einer dann schon eingereichten Klage');
		expect(MEHRERE_SAEUMIGE).toContain('(Rz. 78 ad Art. 712t). Beim Blatt zählt dazu die Zeit für die Anhörung des Säumigen davor.');
		expect(MEHRERE_SAEUMIGE_VORHER).toContain('(Rz. 78 ad Art. 712t); was dann gilt, steht weiter unten.');
		// Codeprüfung c3e, N4: dieselbe Folge wie bei der Bestätigung.
		expect(MEHRERE_SAEUMIGE).toContain('Kommt die Ermächtigung nicht innert der Frist, die es dafür setzt, gilt die Klage als nicht eingereicht (ZPO Art. 132 Abs. 1). Die Kosten können dann');
		expect(MEHRERE_SAEUMIGE_VORHER).not.toContain('Kommt die Ermächtigung nicht innert der Frist, die es dafür setzt, gilt die Klage');
	});

	it('die Versammlung vor dem Ende des Blatts, die Vollmacht neutral (C3E-F-2)', () => {
		expect(MEHRERE_SAEUMIGE).toContain('Liegt sie vor dem Ende des Blatts, entscheidet sie, und das Blatt bleibt offen.');
		expect(MEHRERE_SAEUMIGE).toContain('gilt es zusätzlich und hängt an keiner Zählung');
		expect(MEHRERE_SAEUMIGE).toContain('holen Sie Rat ein, bevor sich die Bewirtschaftung auf das Blatt stützt');
		expect(MEHRERE_SAEUMIGE).toContain('Kommen die Blätter aller, die mitstimmen dürfen, rechtzeitig unterschrieben zurück, sagen Sie die Versammlung wieder ab.');
		expect(MEHRERE_SAEUMIGE).toContain('dass sich vertreten lassen kann, wer nicht kommen kann');
		expect(MEHRERE_SAEUMIGE).not.toContain('Wer zustimmt und nicht kommen kann');
		expect(MEHRERE_SAEUMIGE_VORHER).toContain('Wer zustimmt und nicht kommen kann, gibt für die Versammlung eine Vollmacht.');
	});

	it('die Website nimmt denselben Absatz', () => {
		const absatz = VOR_K[PROZESS]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!;
		expect(absatz.text).toContain(MEHRERE_SAEUMIGE);
		const skript = datei('scripts/quorumsbaum-export.mjs');
		// Seit Schritt 7 die Fassung 2026-12-19, ihre Schlüssel und ihre Bausteine (Vertreter, Blatt, Partnerin).
		expect(skript).toContain("import { MEHRERE_SAEUMIGE, VOR_K } from '../src/lib/rules/quorum-2026-12-19.ts';");
		// Seit Schritt 8 bezieht der Export die Fassung 2026-12-20.
		expect(skript).toContain("import { REGELWERK_2026_12_20 } from '../src/lib/rules/quorum-2026-12-20.ts';");
		expect(skript).toContain("import { PARTNER_WEBSITE, VOLLMACHT_AN_IHN_WEBSITE } from '../src/lib/rules/quorum-2026-12-19.ts';");
		expect(skript).toContain("import { nachDieserFassung } from '../src/lib/rules/quorum-2026-12-20.ts';");
	});
});

describe('Die Bestätigung bei laufender Frist (Laien C3C-R8-L-1 bis L-3; Fachfrage C3E-F-5)', () => {
	it('am Ende des Absatzes, hinter den Schritten im Saal (C3C-R8-L-2)', () => {
		const schritte = MEHRERE_SAEUMIGE_VOTUM.indexOf('Stimmen Sie nur über die Folgeanträge ab');
		const bestaetigung = MEHRERE_SAEUMIGE_VOTUM.indexOf('Zur Bestätigung, wenn die Annahme an der Zählweise hängt');
		expect(schritte).toBeGreaterThan(-1);
		expect(bestaetigung).toBeGreaterThan(schritte);
		// Runde 1 (Laien C3E-R1-L-1): der Verweis nennt die Ausnahme.
		// Codeprüfung c3e, M2: nicht «am Ende», dahinter folgen in der Begründung die Sätze zum dringenden Fall.
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('Wie, und was gilt, wenn schon eine Frist des Gerichts läuft, steht weiter unten, hinter den Schritten im Saal.');
		const begruendung = knoten(NEU, PROZESS).begruendung;
		expect(begruendung.lastIndexOf('In dringenden Fällen darf die Verwaltung handeln')).toBeGreaterThan(begruendung.indexOf('Zur Bestätigung, wenn'));
		expect(begruendung).not.toContain('am Ende dieses Absatzes');
		expect(MEHRERE_SAEUMIGE_VOTUM_VORHER.indexOf('Läuft schon die Frist')).toBeLessThan(
			MEHRERE_SAEUMIGE_VOTUM_VORHER.indexOf('Stimmen Sie nur über die Folgeanträge ab')
		);
	});

	it('gleich statt danach, wer die Frist erfährt, die Folge, und die abgelehnte Bestätigung bleibt', () => {
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('leiten Sie die Bestätigung deshalb sofort ein, nicht erst nach der Klage');
		expect(MEHRERE_SAEUMIGE_VOTUM).not.toContain('Die Bestätigung holen Sie danach trotzdem ein.');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('Das gilt auch, wenn das Protokoll das andere Ergebnis nennt. Ob das Gericht die Ermächtigung dann gelten lässt, ist nicht geklärt');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('bitten Sie sie, Ihnen die Frist sofort zu sagen');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('gilt die Klage als nicht eingereicht (ZPO Art. 132 Abs. 1). Dann fällt auch die vorläufige Eintragung dahin');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('Lehnt eine weitere Versammlung die Bestätigung ab, entscheidet die Bewirtschaftung nur auf Rat');
		expect(MEHRERE_SAEUMIGE_VOTUM_VORHER).toContain('Die Bestätigung holen Sie danach trotzdem ein.');
	});

	it('steht nur in der Anwendung, nicht auf der Website', () => {
		const absatz = VOR_K[PROZESS]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!;
		expect(absatz.text).not.toContain('Zur Bestätigung, wenn die Annahme an der Zählweise hängt');
	});
});

describe('Rat, Erstreckung, Partnerin (Laien C3C-L-10, C3C-R8-L-4; Codeprüfung c3c, H5; C3E-F-6 bis F-9)', () => {
	it('wer den Rat in Auftrag gibt und wer ihn bezahlt (C3E-F-7)', () => {
		expect(RAT_BEI.startsWith(RAT_BEI_VORHER)).toBe(true);
		expect(RAT_BEI).toContain('Den Auftrag gibt am besten die Bewirtschaftung, im Rahmen dessen, was sie ohne Beschluss ausgeben darf; das steht meist in ihrem Vertrag.');
		expect(RAT_BEI).toContain('(ZGB Art. 712h Abs. 2 Ziff. 2)');
		expect(RAT_BEI).toContain('Gibt es keine Bewirtschaftung, gibt ihn, wer zum Prozess ermächtigt ist');
		expect(prozess(VOR)).not.toContain('ohne Beschluss ausgeben darf');
	});

	it('überall «Erstreckung», an der ersten Stelle erklärt (C3E-F-6)', () => {
		expect(VERLAENGERN).toContain('eine Erstreckung der Frist beantragt, also eine Verlängerung, bis');
		expect(VERLAENGERN).toContain('Ob das Gericht die Frist erstreckt, entscheidet es (ZPO Art. 144 Abs. 2).');
		expect(prozess(NEU)).not.toMatch(/Verlängerung der Frist beantragt|Frist verlängert/);
		expect(VERLAENGERN_VORHER).toContain('eine Verlängerung der Frist beantragt, bis');
	});

	it('die Vollmacht an die Partnerin nach dem Reglement (C3E-F-8)', () => {
		// Runde 1 (Fach C3E-R1-F-2, Laien C3E-R1-L-2): frei, solange das Reglement sie nicht ausschliesst.
		expect(PARTNER_VOLLMACHT).toContain('auch wenn sie selbst nicht Eigentümerin ist, sofern Ihr Reglement die Vertretung durch sie nicht ausschliesst. Rechnen Sie dann die Proben wie oben.');
		expect(PARTNER_VOLLMACHT_VORHER).not.toContain('Ihr Reglement');
	});

	it('die Website: dieselben Sätze, mit «einem solchen Prozess» (C3E-F-9)', () => {
		expect(PARTNER_RAT_WEBSITE).toContain('in jeder Einladung mit einem solchen Prozess, allgemein und ohne Namen');
		expect(PARTNER_WEBSITE).toContain(PARTNER_RAT_WEBSITE);
		expect(PARTNER_WEBSITE).toContain(RAT_BEI);
		expect(PARTNER_WEBSITE).toContain('Ob das Gericht die Frist erstreckt, entscheidet es (ZPO Art. 144 Abs. 2).');
		expect(PARTNER_WEBSITE).toContain('sofern Ihr Reglement die Vertretung durch sie nicht ausschliesst');
		expect(PARTNER_WEBSITE).toContain('Hängt das Ergebnis an den Stimmen der Partnerin, holen Sie Rat ein');
		expect(PARTNER_WEBSITE_VORHER).toContain('in jeder Einladung mit einer solchen Klage');
	});

	it('der Rat zur Vollmacht an Ehegatten und Verwandte ebenso weit (Codeprüfung c3e, N3)', () => {
		for (const t of [VOLLMACHT_AN_IHN, VOLLMACHT_AN_IHN_WEBSITE]) expect(t).toContain('in der Einladung beim Traktandum zu einem solchen Prozess, die Vollmacht dafür nicht diesen Personen zu geben.');
		expect(VOLLMACHT_AN_IHN_VORHER).toContain('beim Traktandum zur Klage,');
		expect(prozess(NEU)).toContain(roh(VOLLMACHT_AN_IHN));
	});
});

describe('Handbuch', () => {
	it('trägt die Sätze dieser Fassung', () => {
		const handbuch = datei('docs/versammlung-fuehren.md').replace(/\s+/g, ' ');
		// Seit 2026-12-15 (c3h) Rat und Erstreckung im Wortlaut der Folgefassung (`fassung-2026-12-15.test.ts`).
		for (const t of [RAT_BEI_2026_12_15, VERLAENGERN_2026_12_15, PARTNER_VOLLMACHT])
			expect(handbuch, t.slice(0, 40)).toContain(nachSchritt8(t));
		expect(handbuch).toContain('Ab der Fassung 2026-12-14');
		// Codeprüfung c3e, N1, N2, N3: Blatt, Bestätigung und Vollmacht wie die Karte.
		for (const t of [
			'Leiten Sie die Bestätigung deshalb sofort ein, nicht erst nach der Klage; ein Blatt, das schon läuft, genügt, wenn es vollständig zurückkommt.',
			'bitten Sie sie, Ihnen die Frist sofort zu sagen.',
			'Wäre die Versammlung so zu spät für die Klage,',
			'(ab 2026-12-14: kommt das Blatt nicht vollständig zurück)',
			'wer die Blätter entgegennimmt, hält auf jedem den Tag des Eingangs fest.',
			'Nimmt sie an, teilen Sie das allen mit;',
			'Schicken Sie die Einladung dann zusätzlich so, dass die Zustellung erfasst wird;',
			'bitten Sie sie, Ihnen die Frist sofort zu sagen.',
			VOLLMACHT_AN_IHN
		])
			expect(handbuch, t.slice(0, 40)).toContain(t);
		expect(handbuch).not.toContain('steht das am Ende des Absatzes');
	});

	it('der Rat an L11 lädt sofort ein, nicht erst nach der Klage (Codeprüfung c3e, M1; Kern)', () => {
		expect(lesartVon('L11')!.ratNachAnnahme!).toContain('Laden Sie sicherheitshalber trotzdem sofort zur weiteren Versammlung ein, nicht erst, wenn die Bewirtschaftung gehandelt hat. Bitten Sie die Abwesenden vorher um eine Vollmacht.');
		expect(lesartVon('L11')!.ratNachAnnahme!).not.toContain('danach trotzdem');
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		for (const t of [MEHRERE_SAEUMIGE, MEHRERE_SAEUMIGE_VOTUM, RAT_BEI, VERLAENGERN, PARTNER_VOLLMACHT, PARTNER_WEBSITE])
			for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
