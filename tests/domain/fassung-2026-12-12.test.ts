/**
 * Fassung 2026-12-12: Säumige, Unsicherheit, L13, Stichentscheid (Block c3b4 der Kaskade
 * `2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c3b3)»). Je Satz beide Richtungen: ab 2026-12-12 neu,
 * 2026-12-11 wie vorher (AD-4); Kerntext für alle Fassungen, wo die Fachfrage es trägt. Fachfragen
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b4-fachfrage-fach.md`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { lesartVon, pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import {
	EINWAND_IM_SAAL_NUR_MILDER_C3B3,
	EINWAND_IM_SAAL_NUR_MILDER_C3B4,
	ergebniskarte,
	RESTE_C3B4_AB,
	resteC3b4Ab,
	UNSICHERHEIT_BEENDEN_NOTWENDIG_C3B4,
	UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT
} from '#lib/domain/entscheidbaum.js';
import { WIDERSPRUCH_DANACH, widerspruchVorlesen } from '#lib/domain/auszaehlung.js';
import { KOSTEN_DER_AUFHEBUNG } from '#lib/domain/wartezeit.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	BLATT,
	ERSETZUNGEN,
	MEHRERE_SAEUMIGE,
	MEHRERE_SAEUMIGE_VOTUM,
	VOLLMACHT_AN_IHN,
	VOR_K
} from '#lib/rules/quorum-2026-12-12.js';
import { BLATT as BLATT_VORHER } from '#lib/rules/quorum-2026-12-11.js';
import { MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER } from '#lib/rules/quorum-2026-12-10.js';

const NEU = holeRegelwerk('2026-12-12');
const VOR = holeRegelwerk('2026-12-11');
const ZWECK = 'k-zweckbestimmung';
const NOTWENDIG = 'k-baulich-notwendig';
const MIT_FRIST = ['k-zweckbestimmung', 'k-grundstueck-verkauf', 'k-sonderrecht-abgrenzen', 'k-vorkaufsrecht', 'k-aufhebung', 'k-reglement-andere-ordnung'];
const WURZEL = join(__dirname, '..', '..');
const datei = (pfad: string) => readFileSync(join(WURZEL, pfad), 'utf8');

const knoten = (rw: Regelwerk, id: string) => rw.knoten.find((x) => x.id === id)!;
const roh = (t: string) => JSON.stringify(t).slice(1, -1);
const saal = (rw: Regelwerk, id: string) => ergebniskarte(rw, knoten(rw, id)).einwandImSaal ?? '';
const kasten = (rw: Regelwerk, id: string) => ergebniskarte(rw, knoten(rw, id)).reglementsvorbehalt ?? '';

describe('Fassung 2026-12-12', () => {
	it('ist die aktuelle und in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('ändert nur Texte: dieselben Knoten, Fragen und Mehrheiten wie 2026-12-11', () => {
		const gerüst = (rw: Regelwerk) => rw.knoten.map((k) => [k.id, k.typ, k.kopfbasis, k.reglementsverhalten]);
		expect(gerüst(NEU)).toEqual(gerüst(VOR));
		expect(NEU.fragen.map((f) => f.id)).toEqual(VOR.fragen.map((f) => f.id));
	});

	it('jede Ersetzung greift so oft wie erwartet, die alte steht nicht mehr da', () => {
		for (const [alt, neu, n] of ERSETZUNGEN) {
			expect(JSON.stringify(VOR).split(roh(alt)).length - 1, alt.slice(0, 40)).toBe(n);
			expect(JSON.stringify(NEU).split(roh(neu)).length - 1, neu.slice(0, 40)).toBe(n);
			expect(JSON.stringify(NEU).includes(roh(alt)), alt.slice(0, 40)).toBe(false);
		}
	});

	it('der Schalter beginnt mit dieser Fassung', () => {
		expect(RESTE_C3B4_AB).toBe('2026-12-12');
		expect(resteC3b4Ab('2026-12-12')).toBe(true);
		expect(resteC3b4Ab('2026-12-11')).toBe(false);
		expect(resteC3b4Ab(undefined)).toBe(false);
	});
});

describe('Mehrere Säumige und die Vollmacht (Laien C3B-L-4, C3B2-R3-L-2; Fachfrage C3B4-F-1, F-2)', () => {
	it('was «wie ein Abwesender» bewirkt, mit den Wertquoten, und die Einladung (F-1-1, F-1-3)', () => {
		expect(MEHRERE_SAEUMIGE).toContain('für den stimmt dabei niemand; die Stimme seines Vertreters ist ungültig (BGE 134 III 481 E. 3.8, 3.9). Das kann das Ergebnis ändern.');
		// Runde 1 (Fach C3B4-R1-F-2): nicht mehr «wie ein Abwesender» als entschieden.
		expect(MEHRERE_SAEUMIGE).not.toContain('zählt dafür wie ein Abwesender');
		expect(MEHRERE_SAEUMIGE).toContain('(Rz. 74 ad Art. 712t), zählt seine Wertquote wie ein Nein. Ob er bei den Köpfen wie ein Nein zählt, ist nicht geklärt.');
		expect(MEHRERE_SAEUMIGE).toContain('Raten Sie deshalb in der Einladung beim Traktandum, das den Säumigen nennt, die Vollmacht dafür nicht ihm, seinem Ehegatten oder einem Verwandten in gerader Linie zu geben.');
		// F-1-2: keine Wertung zur Knappheit; F-1-1: nicht «wie in der Regel» beim Mehr der Anwesenden.
		expect(MEHRERE_SAEUMIGE).not.toContain('knapp');
		expect(MEHRERE_SAEUMIGE).not.toContain('Wer das vermeiden will');
		expect(MEHRERE_SAEUMIGE_VORHER).toContain('Wer das vermeiden will');
	});

	it('wann die Bewirtschaftung eine neu angekündigte Klage einreicht, mit dem dringenden Fall (F-2-1, F-2-2)', () => {
		expect(MEHRERE_SAEUMIGE).not.toContain('reicht sie, wenn es nicht eilt, erst nach der Versammlung ein');
		expect(MEHRERE_SAEUMIGE).toContain('je Klage auf einem eigenen Blatt mit dem Wortlaut (Rz. 125 ad Art. 712m). Es zählt das unterschriebene Original oder eine qualifiziert signierte Datei. Eine E-Mail genügt nicht (Rz. 128 ad Art. 712m); ob ein Scan genügt, ist nicht geklärt.');
		expect(MEHRERE_SAEUMIGE).toContain('Schliesst Ihr Reglement schriftliche Beschlüsse aus, geht dieser Weg nicht (Rz. 127 ad Art. 712m).');
		expect(MEHRERE_SAEUMIGE).toContain('Das Pfandrecht der Gemeinschaft sichert nur die Beiträge der letzten drei Jahre (ZGB Art. 712i Abs. 1).');
		expect(MEHRERE_SAEUMIGE).toContain('Mehrheitsbeschluss oder das Gericht dazu ermächtigt hat (ZGB Art. 712i Abs. 2).');
		expect(MEHRERE_SAEUMIGE).toContain('Ermächtigung (ZPO Art. 249 Bst. d Ziff. 5).');
		expect(MEHRERE_SAEUMIGE).toContain('Vorher klagen darf die Bewirtschaftung nur in einem dringenden Fall, am besten auf anwaltlichen Rat, und lässt die Ermächtigung dann nachholen (ZGB Art. 712t Abs. 2). Wann es dringend ist und was bei einer Frist des Gerichts gilt, steht in dieser Karte beim Satz «In dringenden Fällen darf die Verwaltung handeln».');
		expect(MEHRERE_SAEUMIGE).toContain('Dringend ist es nicht, solange eine sofort einberufene ausserordentliche Versammlung oder ein Blatt aller, die mitstimmen dürfen, noch rechtzeitig käme (Rz. 78 ad Art. 712t).');
		// Codeprüfung c3b4, D-1: ein Massstab je Karte; die Erstreckung und «dringlich» sagt der Bestand derselben Karte.
		expect(MEHRERE_SAEUMIGE).not.toContain('verlangt die Bewirtschaftung vor deren Ablauf eine Erstreckung');
		expect(MEHRERE_SAEUMIGE).not.toContain('Dringend ist es erst');
		expect(JSON.stringify(knoten(NEU, 'k-prozessfuehrung'))).toContain('In dringenden Fällen darf die Verwaltung handeln');
		expect(MEHRERE_SAEUMIGE).toContain('Verneint das Gericht die Dringlichkeit, tritt es womöglich auf die Klage nicht ein (Rz. 109, 110 ad Art. 712t). Kommt die Ermächtigung nicht innert der Frist, die es dafür setzt, können die Kosten an der Bewirtschaftung hängen bleiben (Rz. 79 ad Art. 712t).');
		// Das erste «wenn es nicht eilt» (neu ankündigen, Fassung 2026-12-09) bleibt.
		expect(MEHRERE_SAEUMIGE.split('wenn es nicht eilt').length - 1).toBe(1);
	});

	it('in Votum: die ruhende Vollmacht bei den Köpfen (F-1-1)', () => {
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('Bei den Köpfen zählt Votum ihn nicht mit; ändert sich das Ergebnis, wenn er wie ein Nein zählte, nennt Votum das nach der Auszählung. Verkündet wird das Ergebnis, wie Votum es zählt; das Protokoll nennt dann beide.');
		const prozess = JSON.stringify(knoten(NEU, 'k-prozessfuehrung'));
		expect(prozess).toContain(roh(`${MEHRERE_SAEUMIGE} ${MEHRERE_SAEUMIGE_VOTUM}`));
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('für den Vertretenen stimmt dort niemand; bei den übrigen gilt sie.');
		expect(MEHRERE_SAEUMIGE_VOTUM).not.toContain('wie einen Abwesenden');
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('lassen Sie die Ermächtigung bestätigen, bevor die Bewirtschaftung klagt: an einer weiteren Versammlung oder mit einem Blatt aller, die mitstimmen dürfen.');
	});

	it('die Vollmacht an den Säumigen: Ehegatte und Verwandte statt «Angehörige» (F-1-4)', () => {
		expect(VOLLMACHT_AN_IHN).toContain('Wer ihm, seinem Ehegatten oder einem Verwandten in gerader Linie eine Vollmacht gegeben hat');
		expect(VOLLMACHT_AN_IHN).not.toContain('Angehörig');
		expect(VOLLMACHT_AN_IHN).toContain('Raten Sie deshalb in der Einladung beim Traktandum zur Klage, die Vollmacht dafür nicht diesen Personen zu geben.');
		expect(JSON.stringify(knoten(VOR, 'k-prozessfuehrung'))).toContain('Wer ihm oder einem seiner Angehörigen eine Vollmacht gegeben hat');
	});

	it('die Website nimmt denselben Absatz', () => {
		const absatz = VOR_K['k-prozessfuehrung']!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!;
		expect(absatz.text).toContain(MEHRERE_SAEUMIGE);
		const skript = datei('scripts/quorumsbaum-export.mjs');
		// Seit 2026-12-13 (c3c), 2026-12-14 (c3e), 2026-12-15 (c3h) und 2026-12-19 (Schritt 7) von der Folgefassung, die
		// diesen Absatz weiterführt (`fassung-2026-12-14.test.ts`).
		expect(skript).toContain("import { MEHRERE_SAEUMIGE, VOR_K } from '../src/lib/rules/quorum-2026-12-19.ts';");
	});
});

describe('Das Blatt und der Abschnitt im Saal (Laien C3B3-L-8, L-9; Fachfrage C3B4-F-5, F-6)', () => {
	it('das Blatt: Ort und Datum, wer den neuen Versuch schickt, an den sechs Karten', () => {
		expect(BLATT).toContain('auf einem Blatt zum Unterschreiben vor, mit einer Zeile für Ort und Datum bei jeder Unterschrift.');
		expect(BLATT).toContain('Einen neuen Versuch kann jeder Eigentümer anstossen. Am einfachsten schickt die Bewirtschaftung oder, ohne sie, die Person, die auf dem Blatt steht, ein neues Blatt an alle');
		expect(BLATT).toContain('wieder mit einer Frist von etwa drei Wochen.');
		expect(BLATT_VORHER).not.toContain('Ort und Datum');
		for (const id of MIT_FRIST) {
			expect(knoten(NEU, id).einstimmigkeitsweg, id).toContain(BLATT);
			expect(knoten(VOR, id).einstimmigkeitsweg, id).toContain(BLATT_VORHER);
		}
	});

	it('im Saal ab 2026-12-12 der neue Abschnitt, 2026-12-11 der bisherige', () => {
		expect(saal(NEU, ZWECK)).toBe(EINWAND_IM_SAAL_NUR_MILDER_C3B4);
		expect(saal(VOR, ZWECK)).toBe(EINWAND_IM_SAAL_NUR_MILDER_C3B3);
		const t = EINWAND_IM_SAAL_NUR_MILDER_C3B4;
		expect(t).toContain('Verlängern Sie die Frist nicht. Einen neuen Versuch kann jeder Eigentümer anstossen.');
		expect(t).toContain('Die Mitteilung nennt den Tag, an dem das letzte Blatt eingegangen ist, und den Tag der letzten Unterschrift; an ihm ist der Beschluss gefasst.');
		expect(t).toContain('Ist der Antrag angenommen und braucht es keine Urkunde, kann ab der Mitteilung vollzogen werden.');
		// F-6-2: kein Satz zur Anfechtungsfrist gegen den schriftlichen Beschluss.
		expect(t).not.toContain('ab Erhalt der Mitteilung');
	});
});

describe('Der Weg aus der Unsicherheit (Laien C3B-L-7, C3B-R2-L-7; Fachfrage C3B4-F-3)', () => {
	it('ab 2026-12-12 an der notwendigen Massnahme mit Abstufung, 2026-12-11 wie vorher', () => {
		expect(kasten(NEU, NOTWENDIG)).toContain(UNSICHERHEIT_BEENDEN_NOTWENDIG_C3B4);
		expect(kasten(VOR, NOTWENDIG)).toContain(UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT);
		const t = UNSICHERHEIT_BEENDEN_NOTWENDIG_C3B4;
		expect(t).toContain('Ganz beenden lässt sich die Unsicherheit über die Einführung Ihrer Regel nur, wenn alle Eigentümer');
		expect(t).toContain('Stimmen nicht alle zu, verkleinern Sie die Unsicherheit nur.');
		expect(t).toContain('Mit der Zustellung beginnt für jeden die Frist von einem Monat, die Einführung anzufechten (Rz. 230 ad Art. 712m).');
		expect(t).toContain('Gehört eine Einheit mehreren, unterschreiben alle den Antrag oder einer mit schriftlicher Vollmacht der übrigen, die diesen Antrag nennt (Rz. 22 ad Art. 712o).');
		expect(t).not.toContain('bleibt wie oben');
		expect(t).toContain('Ist eine so eingeführte Regel nur anfechtbar, gilt sie danach; ist sie nichtig, nützt die Zustellung nichts.');
	});

	it('auf der Website ohne «bleibt wie oben», mit der Einheit mehrerer', () => {
		const skript = datei('scripts/quorumsbaum-export.mjs');
		expect(skript).not.toContain('bleibt wie oben');
		expect(skript).toContain("'<strong>Ganz beenden lässt sich die Unsicherheit über die Einführung Ihrer Regel</strong> nur mit der Zustimmung ' +");
		expect(skript).not.toContain('<strong>Die Unsicherheit, ob Ihre Regel gilt, beenden Sie</strong>');
		expect(skript).toContain("'Gehört eine Einheit mehreren, unterschreiben alle oder einer mit schriftlicher Vollmacht der übrigen, die diesen ' +");
	});
});

describe('Kerntext für alle Fassungen', () => {
	it('H-b: «den Beschluss» statt «ihn» hinter dem Mass für «eilt»', () => {
		const l13 = lesartVon('L13')!;
		expect(l13.nachAnnahme).toContain('einer Behörde abläuft. Hebt ein Gericht den Beschluss später auf, kann das Kosten');
		expect(l13.nachAnnahmeBeiDerWahl).toContain('Hebt ein Gericht den Beschluss später auf, kann das Kosten oder einen Rückbau nach sich ziehen. Ist die bisherige');
		expect(KOSTEN_DER_AUFHEBUNG.startsWith('Hebt ein Gericht den Beschluss auf,')).toBe(true);
	});

	it('H-a: ein Wortlaut für «wer die Klausel vereinbart»', () => {
		expect(lesartVon('L13')!.nachAnnahmeBeiDerWahl).toContain('wird noch in dieser Versammlung bestimmt, wer sie mit der neuen vereinbart');
		expect(lesartVon('L13')!.nachAnnahmeBeiDerWahl).not.toContain('noch heute');
		expect(datei('docs/versammlung-fuehren.md')).toContain('bestimmen Sie noch in dieser Versammlung, wer sie mit der neuen');
	});

	it('der Stichentscheid nach einem Widerspruch, mit einem Satz zum Vorlesen (C3B-L-15; C3B4-F-4)', () => {
		expect(WIDERSPRUCH_DANACH).toBe('Ein Widerspruch hält den Stichentscheid nicht auf: Tragen Sie den Stichentscheid danach ein. Wer widersprochen hat, kann den Beschluss deswegen anfechten, in der Regel zuerst mit einem Gesuch an die Schlichtungsbehörde.');
		expect(widerspruchVorlesen('die Verwaltung')).toContain('Ob sie hier so entscheiden darf, ist umstritten.');
		expect(widerspruchVorlesen('die Person im Vorsitz')).toContain('ist nicht geklärt.');
		expect(widerspruchVorlesen('die Verwaltung')).toContain('Wer schweigt, kann das Recht verlieren, den Beschluss deswegen anzufechten.»');
		const svelte = datei('src/lib/components/Ergebnisnachgang.svelte');
		// Seit c3g beim Verwalter die Fassung für die übrigen Traktanden (Laien C3G-R6-L-1).
		expect(svelte.split('{WIDERSPRUCH_DANACH}').length - 1).toBe(1);
		expect(svelte.split('{WIDERSPRUCH_DANACH_UEBRIGE}').length - 1).toBe(1);
		// Codeprüfung c3b4, D-6: je Zweig das richtige Argument, der Vorsitz vor dem Verwalter wie im Svelte-Block.
		const vorsitz = svelte.indexOf("{widerspruchVorlesen('die Person im Vorsitz')}");
		const verwaltung = svelte.indexOf("{widerspruchVorlesen('die Verwaltung')}");
		expect(vorsitz).toBeGreaterThan(-1);
		expect(verwaltung).toBeGreaterThan(vorsitz);
		expect(svelte.slice(vorsitz, verwaltung)).toContain('{:else}');
	});

	it('die Notmassnahme: auch was die Bewirtschaftung geantwortet hat (C3B3-L-11; C3B4-F-7-1)', () => {
		const r = lesartVon('L13')!.ratNachAblehnungBeiNotwendigenArbeiten!;
		expect(r).toContain('zu erreichen versucht hat und was sie geantwortet hat. Er hält auch fest, was er veranlasst hat und warum es nicht warten konnte');
		expect(datei('scripts/quorumsbaum-export.mjs')).toContain("'hat. Halten Sie auch fest, was Sie veranlasst haben und warum es nicht warten ' +");
	});

	it('der Validator: ohne «kostenlos», «nicht vollständig», eIDAS nicht gleichgestellt (Codeprüfung c3b3, M2; C3B4-F-8)', () => {
		const komponente = datei('src/lib/components/Signaturwege.svelte');
		const handbuch = datei('docs/versammlung-fuehren.md');
		// Codeprüfung c3b4, C-3, C-4: «Die 8» ohne «wie ein Abwesender (E. 3.9)», und die geregelten Siegel bleiben.
		expect(handbuch).not.toContain('Er zählt wie ein Abwesender (E. 3.9)');
		expect(komponente).toContain('Ebenso prüft er ein geregeltes elektronisches Siegel; es ersetzt die');
		for (const t of [komponente, handbuch]) {
			expect(t).not.toContain('kostenlos');
			expect(t).toContain('nicht vollständig prüfen');
			expect(t).toContain('Nur eine solche');
			expect(t).not.toMatch(/Beide(s)? sind gültig/);
		}
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		const rat = lesartVon('L13')!.ratNachAblehnungBeiNotwendigenArbeiten!;
		expect(rat.indexOf('Wer selbst handelt')).toBeGreaterThan(-1);
		const neu = [
			MEHRERE_SAEUMIGE,
			MEHRERE_SAEUMIGE_VOTUM,
			VOLLMACHT_AN_IHN,
			BLATT,
			EINWAND_IM_SAAL_NUR_MILDER_C3B4,
			UNSICHERHEIT_BEENDEN_NOTWENDIG_C3B4,
			WIDERSPRUCH_DANACH,
			rat.slice(rat.indexOf('Wer selbst handelt'))
		];
		for (const t of neu) for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
