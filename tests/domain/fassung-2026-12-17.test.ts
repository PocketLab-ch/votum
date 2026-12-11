/**
 * Fassung 2026-12-17: Der Satz zur Wahl an der Prozessführung ohne Bewirtschaftung wird vorsichtiger (Entscheid 0085;
 * `quellen` Frage 103). Auftrag `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`, Block C.
 */
import { nachDieserFassung as nachDieserFassung_2026_12_19 } from '#lib/rules/quorum-2026-12-19.js';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { OHNE_BEWIRTSCHAFTUNG } from '#lib/rules/quorum-2026-12-15.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ERSETZUNGEN,
	WAHL_ALT,
	WAHL_NEU,
	begruendungAufDerWebsite,
	nachDieserFassung
} from '#lib/rules/quorum-2026-12-17.js';

const NEU = holeRegelwerk('2026-12-17');
const VOR = holeRegelwerk('2026-12-16');
const PROZESS = 'k-prozessfuehrung';
const WURZEL = join(__dirname, '..', '..');
const datei = (pfad: string) => readFileSync(join(WURZEL, pfad), 'utf8');
const knoten = (rw: Regelwerk, id: string) => rw.knoten.find((x) => x.id === id)!;
const begruendung = (rw: Regelwerk) => knoten(rw, PROZESS).begruendung;
const BISHER = 'Über die Wahl stimmt auch der Säumige mit (BGE 134 III 481 E. 3.5).';

describe('Fassung 2026-12-17', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('sagt an der Prozessführung, was für die Wahl belegt ist und was nicht, und rät den sicheren Weg (Kriterium 1)', () => {
		const text = begruendung(NEU);
		expect(text).not.toContain(BISHER);
		expect(text).toContain('Ob der Säumige über diese Wahl mitstimmt, ist nicht geklärt.');
		// Fachprüfung K6C-F-4: belegt ist die gewöhnliche Wahl, auch der Gewählten; offen ist sie gegen einen Eigentümer.
		expect(text).toContain('Belegt ist, dass bei der Wahl einer Verwaltung alle mitstimmen, auch wer gewählt wird (BGE 134 III 481 E. 3.5).');
		expect(text).toContain('Ob das auch gilt, wenn die Gewählte den Prozess gegen einen Eigentümer führen soll, hat kein Gericht entschieden.');
		// Der Rat aus Entscheid 0085: auch ohne seine Stimme reichen, und die Vertreterin in der Ermächtigung bestimmen.
		expect(text).toContain('Planen Sie die Wahl deshalb so, dass sie auch ohne die Stimmen des Säumigen und seiner Angehörigen zustande kommt.');
		expect(text).toContain('Dazu gehören auch Stimmen, die sie mit einer Vollmacht für andere abgeben.');
		expect(text).toContain('Bestimmen Sie zudem in der Ermächtigung in jedem Fall mit Namen, wer die Gemeinschaft in diesem Prozess vertritt, auch wenn die Wahl zustande kommt.');
		expect(text).toContain('Stellen Sie auch dann den eigenen Antrag zu Betreibung und vorläufiger Eintragung, der weiter unten steht.');
		// Runde 2 (Laien K6C-R2-L-1): wer vertreten kann und die Grenze für beide Fälle, vor dem Umfang der Vollmacht.
		expect(text).toContain('Vertreten kann die Gewählte oder eine andere Person, ohne Wahl etwa eine Eigentümerin. Nie aber die Gegenpartei oder einer ihrer Angehörigen (Ehegatte, Verwandte in gerader Linie). Nennen Sie im Beschluss, was sie darf.');
		expect(text.split('Gegenpartei').length - 1).toBe(begruendung(VOR).split('Gegenpartei').length - 1);
		// K6C-F-3: der Vorbehalt bei hängigem Verfahren ist nur Analogie und steht nicht im Text.
		expect(text).not.toContain('Rz. 144 ad Art. 712m');
		// Der Satz steht im Absatz ohne Bewirtschaftung, nach der Wahl und vor dem Umfang der Vollmacht; der Antrag, auf den
		// er zeigt, steht dahinter.
		const wahl = text.indexOf('Stimmen Sie darüber vor der Ermächtigung ab; dann gilt diese Karte für sie wie für eine Bewirtschaftung.');
		const neu = text.indexOf(WAHL_NEU);
		expect(wahl).toBeGreaterThan(-1);
		expect(neu).toBeGreaterThan(wahl);
		expect(text.indexOf('Nennen Sie im Beschluss, was sie darf.')).toBeGreaterThan(neu);
		expect(text.indexOf('Für Betreibung, Rechtsöffnung und die vorläufige Eintragung genügt ein eigener Antrag')).toBeGreaterThan(neu);
	});

	it('ändert nur die Begründung der Prozessführung, sonst gleich 2026-12-16 (Kriterium 3)', () => {
		expect(ERSETZUNGEN).toHaveLength(1);
		for (const k of NEU.knoten) if (k.id !== PROZESS) expect(k, k.id).toEqual(knoten(VOR, k.id));
		const { begruendung: b1, ...rest1 } = knoten(NEU, PROZESS);
		const { begruendung: b0, ...rest0 } = knoten(VOR, PROZESS);
		expect(rest1).toEqual(rest0);
		expect(b1).toBe(b0.replace(WAHL_ALT, WAHL_NEU));
		expect(NEU.fragen).toEqual(VOR.fragen);
		const { knoten: _k1, fassung: _f1, freigabevermerk: v1, ...geruest1 } = NEU;
		const { knoten: _k0, fassung: _f0, freigabevermerk: v0, ...geruest0 } = VOR;
		expect(geruest1).toEqual(geruest0);
		expect(v1.startsWith(v0)).toBe(true);
	});

	it('lässt die Fassungen bis 2026-12-16 beim alten Satz', () => {
		expect(begruendung(VOR)).toContain(BISHER);
		expect(begruendung(holeRegelwerk('2026-12-15'))).toContain(BISHER);
		expect(OHNE_BEWIRTSCHAFTUNG).toContain(BISHER);
	});

	it('nachDieserFassung setzt den Satz ein und ist wiederholbar', () => {
		expect(nachDieserFassung(OHNE_BEWIRTSCHAFTUNG)).toContain(WAHL_NEU);
		expect(nachDieserFassung(OHNE_BEWIRTSCHAFTUNG)).not.toContain(BISHER);
		expect(nachDieserFassung(nachDieserFassung(OHNE_BEWIRTSCHAFTUNG))).toBe(nachDieserFassung(OHNE_BEWIRTSCHAFTUNG));
	});

	it('neue Sätze höchstens bis zur Schranke', () => {
		// Wie die anderen Fassungstests (Codeprüfung K6C, N2): `saetze` trennt nicht nach «E.», «Rz.» oder «Art.».
		for (const satz of saetze(WAHL_NEU)) expect(satz.length, satz).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});

	it('auf der Website derselbe Satz: Begründung und Schlüssel des Abzugs aus dieser Fassung', () => {
		const website = begruendungAufDerWebsite(
			'Führt die Bewirtschaftung für die Gemeinschaft einen Zivilprozess, braucht sie vorher die Ermächtigung der ' +
				'Versammlung (ZGB Art. 712t Abs. 2). Weiter.'
		);
		expect(website).toContain(WAHL_NEU);
		expect(website).not.toContain(BISHER);
		const skript = datei('scripts/quorumsbaum-export.mjs');
		// Seit Schritt 7 zieht der Abzug die Fassung 2026-12-19 und ihre Begründung, die diesen Satz an drei Stellen
		// ergänzt (Liste D; `fassung-2026-12-19.test.ts`).
		// Seit Schritt 8 bezieht der Export die Fassung 2026-12-20.
		expect(skript).toContain("import { REGELWERK_2026_12_20 } from '../src/lib/rules/quorum-2026-12-20.ts';");
		expect(skript).toContain("import { begruendungAufDerWebsite } from '../src/lib/rules/quorum-2026-12-19.ts';");
		expect(skript).toContain("import { nachDieserFassung } from '../src/lib/rules/quorum-2026-12-20.ts';");
		expect(skript).toContain('const rw = REGELWERK_2026_12_20;');
	});

	it('das Handbuch trägt den neuen Satz, nicht mehr den alten', () => {
		const handbuch = datei('docs/versammlung-fuehren.md').replace(/\s+/g, ' ');
		// Seit Schritt 7 (Liste D) im Wortlaut der Fassung 2026-12-19 (`fassung-2026-12-19.test.ts`).
		expect(handbuch).toContain(nachDieserFassung_2026_12_19(WAHL_NEU));
		expect(handbuch).not.toContain(BISHER);
	});
});
