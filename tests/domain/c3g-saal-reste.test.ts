/**
 * Block (c3g) der Kaskade `2026-11-19-votum-pendenzen-kaskade.md` («Schnitt von (c3g)»): Saal-Reste ohne Fassung.
 * Zählblatt und Mappe sagen dasselbe zum Aufbewahren, die Mappe sagt die Ansage zu einem Geschäft der Verwaltung vor der
 * Abstimmung, und das Häkchen L8 erklärt, was es ausser dem Stichentscheid trägt. L8 mit Einzelstimmen prüft
 * `lesart-verwaltungsvollmacht.test.ts`, die Reihenfolge am Hinweis `c3f-kein-stichentscheid.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
	VOR_DER_ABSTIMMUNG_OHNE,
	VOR_DER_ABSTIMMUNG_SONST,
	ZETTEL_AUFBEWAHREN,
	baueAuszaehlmappe,
	stichentscheidMappensatz,
	type Mappenposten
} from '#lib/domain/auszaehlmappe.js';
import {
	EIGENE_SACHE_BEHARREN,
	HAEKCHEN_VERWALTUNG_ORT,
	HAEKCHEN_VERWALTUNG_WIRKUNG,
	STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG,
	VORLESEN_TROTZDEM,
	VORLESEN_OHNE_ZWEITEN_SATZ,
	WIDERSPRUCH_DANACH_UEBRIGE,
	VORLESEN_EIGENE_SACHE,
	EIGENE_SACHE_IM_VORSITZ,
	STICHENTSCHEID_VERWALTER_UMSTRITTEN,
	widerspruchVorlesen,
	eigeneSacheKartensatz
} from '#lib/domain/auszaehlung.js';
import { ZETTEL_GEHEIM } from '#lib/server/pdf/stimmzettel.js';
import type { Stichentscheid } from '#lib/domain/types.js';
import type { Zelle } from '#lib/domain/xlsx.js';
import type { Erfordernis } from '#lib/domain/entscheidbaum.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import { erfordernisAusKnoten } from '#lib/domain/entscheidbaum.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';

const ohneLeerraum = (t: string) => t.replace(/\n> ?/g, ' ').replace(/\s+/g, ' ');
const handbuch = ohneLeerraum(readFileSync('docs/versammlung-fuehren.md', 'utf8'));
const kurz = (t: string) => {
	for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
};

const RW = holeRegelwerk();
const DECHARGE: Erfordernis = erfordernisAusKnoten(RW, RW.knoten.find((k) => k.id === 'k-decharge')!);

const POSTEN: Mappenposten = {
	nummer: '1',
	titel: 'Fassade',
	erfordernis: 'Einfaches Mehr',
	kopfbasis: 'anwesend_vertreten',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenbasis: 'keine',
	quotenSchwelle: null,
	stichentscheidMoeglich: true
};

function texte(stichentscheid: Stichentscheid, vorDerAbstimmung?: { nummer: string; titel: string; satz: string }[]): string[] {
	const blatt = baueAuszaehlmappe({
		gemeinschaftName: 'Prüf',
		datum: '1. Januar 2026',
		uhrzeit: '19:00',
		ort: 'Saal',
		gesamtquote: 1000,
		jeEinheit: false,
		parteien: [
			{ name: 'Partei Probe A', kopfstimmen: 1, wertquote: 500 },
			{ name: 'Partei Probe B', kopfstimmen: 1, wertquote: 500 }
		],
		posten: [POSTEN],
		stichentscheid,
		...(vorDerAbstimmung ? { vorDerAbstimmung } : {})
	});
	return blatt.zeilen.map((z: Zelle[]) => (z[0]?.art === 'text' ? (z[0] as { wert: string }).wert : ''));
}

describe('Aufbewahren der Zettel (Codeprüfung c3d, N6; Laien C3D-R3-L-4, R3-L-6)', () => {
	it('Zählblatt, Mappe und Handbuch mit demselben Satz', () => {
		expect(ZETTEL_GEHEIM.endsWith(ZETTEL_AUFBEWAHREN)).toBe(true);
		expect(texte('keiner').some((t) => t.endsWith(ZETTEL_AUFBEWAHREN))).toBe(true);
		expect(handbuch).toContain(ZETTEL_AUFBEWAHREN);
		expect(ZETTEL_AUFBEWAHREN).toContain('Geht es um die Bewirtschaftung selbst, bewahrt eine Eigentümerin den Umschlag auf');
		// «Öffnen Sie» sprach die Leitung an, die den Umschlag dann nicht hat.
		expect(ZETTEL_AUFBEWAHREN).not.toContain('Öffnen Sie');
		// Runde 1 (Fach C3G-F-1): beim Nachzählen sieht, wer zählt, auch die Zettel mit der Wertquote.
		// Runde 3 (Fach C3G-R3-F-1; Entscheid des Auftraggebers 27.11.2026): wie nachgezählt wird, regelt die Verwaltung.
		expect(ZETTEL_AUFBEWAHREN).toContain('Wie nachgezählt wird, regelt die Verwaltung.');
		// Runde 4 (Fach C3G-R4-F-1): wer sie nicht schon gesehen hat, sieht sie auch beim Nachzählen nicht.
		expect(ZETTEL_AUFBEWAHREN).toContain('Zettel mit der Wertquote sieht dabei niemand, der sie nicht schon beim Zählen gesehen hat');
		// Was nach Ablauf der Frist geschieht, regelt die Verwaltung (Entscheid des Auftraggebers 27.11.2026).
		expect(ZETTEL_AUFBEWAHREN).not.toMatch(/vernicht|zurückgeben|nach Ablauf/);
		kurz(ZETTEL_AUFBEWAHREN);
	});
});

describe('Die Ansage vor der Abstimmung in der Mappe (Laien C3F-R2-L-8, R3-L-3)', () => {
	const satz = eigeneSacheKartensatz(DECHARGE, 'verwalter', true)!;

	it('steht vor der Anleitung, je Traktandum mit dem Häkchen, im Wortlaut der Anwendung', () => {
		const t = texte('verwalter', [{ nummer: '4', titel: 'Entlastung', satz }]);
		const vor = t.indexOf('Vor der Abstimmung');
		expect(vor).toBeGreaterThan(0);
		expect(vor).toBeLessThan(t.indexOf('So tragen Sie ein — nur in die gelben Felder'));
		expect(t[vor + 1]).toBe(`4 Entlastung: ${satz}`);
		expect(t[vor + 2]).toBe(VOR_DER_ABSTIMMUNG_SONST);
		expect(satz).toContain('Sagen Sie das der Versammlung, bevor Sie abstimmen lassen.');
	});

	it('ohne Häkchen der Verweis auf den Absatz zum Gleichstand, ohne Person kein Abschnitt', () => {
		const t = texte('vorsitz');
		expect(t[t.indexOf('Vor der Abstimmung') + 1]).toBe(VOR_DER_ABSTIMMUNG_OHNE);
		expect(t.some((z) => z.includes('So lesen Sie das Ergebnis'))).toBe(true);
		for (const s of ['keiner', 'wertquote'] as const) expect(texte(s), s).not.toContain('Vor der Abstimmung');
		kurz(VOR_DER_ABSTIMMUNG_OHNE);
		kurz(VOR_DER_ABSTIMMUNG_SONST);
		// Runde 2 (Fach C3G-R2-F-3): der Rechtsstreit auch in der Mappe, nicht unter «In allen anderen Fällen».
		// Runde 3 (Laien C3G-R3-L-1, Fach C3G-R3-F-2): die Geschäfte beim Namen in beiden Zeilen.
		for (const t of [VOR_DER_ABSTIMMUNG_OHNE, VOR_DER_ABSTIMMUNG_SONST]) {
			expect(t).toContain('um die Entschädigung der Verwaltung, einen Vertrag oder Rechtsstreit mit ihr oder ihre Entlastung');
		}
		for (const s of ['verwalter', 'vorsitz'] as const) {
			expect(stichentscheidMappensatz(s)).toContain('einen Vertrag oder Rechtsstreit mit ihr oder ihre Entlastung');
		}
	});

	it('die Route gibt die Sätze aus `eigeneSacheKartensatz` weiter, auch an Traktanden ohne Rechnung', () => {
		const route = readFileSync('src/routes/versammlungen/[id=kennung]/auszaehlung.xlsx/+server.ts', 'utf8');
		expect(route).toContain('eigeneSacheKartensatz(t.knoten.erfordernis, momentaufnahme.tieBreak');
		expect(route).toContain('vorDerAbstimmung,');
	});
});

describe('Das Häkchen L8: Vollmachten und Rechtsstreit (Laien C3F-L-13; Entscheid des Auftraggebers 27.11.2026)', () => {
	it('in der Maske der Gemeinschaft, am Traktandum und im Handbuch', () => {
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG).toContain(`${HAEKCHEN_VERWALTUNG_ORT} ${HAEKCHEN_VERWALTUNG_WIRKUNG}`);
		// Runde 1 (Fach C3G-F-3, F-4; Laien C3G-L-3): der Rechtsstreit mit Art. 68, beide Bedingungen, die Frage der Seite.
		// Runde 2 (Fach C3G-R2-F-2): Art. 68 nur für die Eigentümerin, sonst die eigene Sache als Folgerung.
		expect(HAEKCHEN_VERWALTUNG_WIRKUNG).toContain('Als Eigentümerin schliesst ZGB Art. 68 sie aus, sonst entschiede sie in eigener Sache (Folgerung).');
		expect(HAEKCHEN_VERWALTUNG_WIRKUNG).toContain('die als Vollmachten der Verwaltung vermerkt sind');
		expect(HAEKCHEN_VERWALTUNG_WIRKUNG).toContain('«Ruhen die Vollmachten der Verwaltung …?»');
		expect(HAEKCHEN_VERWALTUNG_WIRKUNG).not.toContain('L8');
		// Laien C3G-L-5: die Anfechtung der Annahme vor dem Häkchen, nicht hinter dem Rechtsstreit.
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG.endsWith(HAEKCHEN_VERWALTUNG_WIRKUNG)).toBe(true);
		expect(readFileSync('src/lib/components/TraktandumFormular.svelte', 'utf8')).toContain('{HAEKCHEN_VERWALTUNG_WIRKUNG}');
		expect(handbuch).toContain(`${HAEKCHEN_VERWALTUNG_ORT} ${HAEKCHEN_VERWALTUNG_WIRKUNG}`);
		kurz(HAEKCHEN_VERWALTUNG_WIRKUNG);
	});
});

describe('Der Satz zum Vorlesen, wenn die Leitung den Stichentscheid trotzdem einträgt (Laien C3F-R3-L-5)', () => {
	it('steht im Satz zum Beharren, mit der Folge des Schweigens', () => {
		expect(EIGENE_SACHE_BEHARREN).toContain(`Sie können sagen: «${VORLESEN_TROTZDEM}».`);
		expect(VORLESEN_TROTZDEM).toContain('Wer schweigt, kann das Recht verlieren');
		kurz(EIGENE_SACHE_BEHARREN);
		kurz(VORLESEN_TROTZDEM);
	});
});

describe('Der Satz zum Weglassen am Vorlesen und der Rechtsstreit ohne Häkchen (Laien C3G-R4-L-1; Fach C3G-R3-F-3, R4-F-2)', () => {
	it('sagt, was die Leitung bei einem Geschäft der Verwaltung tut, statt sie den Satz lesen zu lassen', () => {
		expect(VORLESEN_OHNE_ZWEITEN_SATZ).not.toContain('und nie bei');
		// Runde 5 (Laien C3G-R5-L-1): «diesen Text», ein Satz für den Saal, und nicht der Stichentscheid danach.
		expect(VORLESEN_OHNE_ZWEITEN_SATZ).toContain('lesen Sie diesen Text nicht vor: Sie gibt dann keinen Stichentscheid.');
		// Seit Block c3h (Laien C3H-R3-L-6): «statt des Satzes zum Vorlesen», weil davor der Wechsel des Vorsitzes steht.
		expect(VORLESEN_OHNE_ZWEITEN_SATZ).toContain(`Sagen Sie statt des Satzes zum Vorlesen: «${VORLESEN_EIGENE_SACHE}».`);
		expect(VORLESEN_OHNE_ZWEITEN_SATZ).toContain('Tragen Sie dann nach der Frage «Kein Stichentscheid» ein, nicht den Stichentscheid.');
		// Runde 5 (Fach C3G-R5-F-1): das Beharren der Verwaltung, und das Handbuch beschränkt den Entscheid der Verwaltung.
		// Runde 6 (Fach C3G-R6-F-2): der ganze Satz zum Beharren, mit dem Satz zum Vorlesen.
		expect(VORLESEN_OHNE_ZWEITEN_SATZ.endsWith(EIGENE_SACHE_BEHARREN)).toBe(true);
		// Runde 6 (Laien C3G-R6-L-1, Fach R6-F-1): danach beim Verwalter nur für die übrigen Traktanden.
		const hinweisOhne = readFileSync('src/lib/components/Ergebnisnachgang.svelte', 'utf8');
		expect(hinweisOhne).toContain('{WIDERSPRUCH_DANACH_UEBRIGE}');
		// Codeprüfung c3g, Durchgang 3: die Lage, nicht nur die Zahl; Vorsitz mit dem allgemeinen Satz, Verwalter mit «übrige».
		const vorsitzZweig = hinweisOhne.indexOf("{widerspruchVorlesen('die Person im Vorsitz')}");
		const verwalterZweig = hinweisOhne.indexOf("{widerspruchVorlesen('die Verwaltung')}");
		expect(vorsitzZweig).toBeGreaterThan(-1);
		expect(hinweisOhne.indexOf('{WIDERSPRUCH_DANACH}', vorsitzZweig)).toBeLessThan(verwalterZweig);
		expect(hinweisOhne.indexOf('{WIDERSPRUCH_DANACH_UEBRIGE}')).toBeGreaterThan(verwalterZweig);
		expect(WIDERSPRUCH_DANACH_UEBRIGE.startsWith('Bei allen anderen Traktanden gilt: ')).toBe(true);
		expect(handbuch).toContain('Bei allen anderen Traktanden entscheidet nach der Frage die Verwaltung');
		// Codeprüfung c3g, N1: das Handbuch mit dem Rechtsstreit beim Stichentscheid des Verwalters.
		expect(handbuch).toContain('Folgerung. Dasselbe gilt bei einem Rechtsstreit mit ihr (ZGB Art. 68).');
		// Codeprüfung c3g, N2: kein Eintrag vor der Frage an den Saal.
		expect(EIGENE_SACHE_IM_VORSITZ).not.toMatch(/trägt .*«Kein Stichentscheid» selbst ein/);
		expect(widerspruchVorlesen('die Verwaltung')).toContain(VORLESEN_OHNE_ZWEITEN_SATZ);
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN).toContain('Dasselbe gilt bei einem Rechtsstreit mit ihr (ZGB Art. 68).');
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG).not.toContain('Dasselbe gilt bei einem Rechtsstreit');
		expect(handbuch).toContain(VORLESEN_OHNE_ZWEITEN_SATZ);
		kurz(VORLESEN_OHNE_ZWEITEN_SATZ);
	});
});
