/**
 * Block (c3h) der Kaskade `2026-11-19-votum-pendenzen-kaskade.md` («Schnitt von (c3h)»), Rest aus (c3g): Am Gleichstand
 * ohne Häkchen L8 sagt der Satz zum Weglassen, dass die Verwaltung im Vorsitz den Vorsitz abgibt, bevor sie den
 * Stichentscheid gibt, wie mit Häkchen (`EIGENE_SACHE_IM_VORSITZ`; Fach C3G-R7-F-1, Laien C3G-R6-L-4). Seit den
 * Prüfrunden c3h: vor dem Satz für den Saal, wie gewählt wird, Gleichstand und Ablehnung (Laien C3H-L-6, R2-L-2 bis
 * L-4; Fach C3H-R1-F-9, R2-F-3).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
	EIGENE_SACHE_BEHARREN,
	EIGENE_SACHE_IM_VORSITZ,
	VORLESEN_EIGENE_SACHE,
	VORLESEN_OHNE_ZWEITEN_SATZ,
	VORSITZ_WECHSEL_OHNE_HAEKCHEN,
	widerspruchVorlesen
} from '#lib/domain/auszaehlung.js';

const ohneLeerraum = (t: string) => t.replace(/\n> ?/g, ' ').replace(/\s+/g, ' ');
const v = VORLESEN_OHNE_ZWEITEN_SATZ;

describe('Der andere Vorsitz am Gleichstand ohne Häkchen (Fach C3G-R7-F-1, Laien C3G-R6-L-4)', () => {
	it('steht vor dem Satz für den Saal, hinter «lesen Sie diesen Text nicht vor» (Laien C3H-R2-L-4)', () => {
		const i = v.indexOf(VORSITZ_WECHSEL_OHNE_HAEKCHEN);
		expect(i).toBeGreaterThan(v.indexOf('lesen Sie diesen Text nicht vor: Sie gibt dann keinen Stichentscheid.'));
		expect(i).toBeLessThan(v.indexOf(`Sagen Sie statt des Satzes zum Vorlesen: «${VORLESEN_EIGENE_SACHE}».`));
	});
	it('wie gewählt wird, wer liest, Gleichstand und Ablehnung (Laien C3H-L-6, R2-L-3; Fach C3H-R1-F-9, R2-F-3)', () => {
		for (const teil of [
			'wählt die Versammlung jetzt für dieses Traktandum einen anderen Vorsitz (Art. 712n Rz. 76a). Beantragen kann das jede Eigentümerin im Saal oder wer eine vertritt.',
			'Ist ein anderer Vorsitz gewählt, liest er ab hier.',
			'Die Versammlung wählt ihn mit dem einfachen Mehr, wenn das Reglement nichts anderes sagt, ohne eigenes Traktandum; neu abgestimmt wird nicht.',
			'Steht es dabei gleich, ist der Wechsel abgelehnt; einen Stichentscheid gibt die Verwaltung auch dabei nicht.',
			'bis zum Eintrag «Kein Stichentscheid». Das gilt auch, wenn die Verwaltung widerspricht (Rz. 76a ad Art. 712n).'
		])
			expect(VORSITZ_WECHSEL_OHNE_HAEKCHEN, teil).toContain(teil);
	});
	it('das Beharren der Verwaltung entscheidet nur ein anderer Vorsitz (Fach C3H-R2-F-3, Laien R2-L-2)', () => {
		expect(v.endsWith(EIGENE_SACHE_BEHARREN)).toBe(true);
		expect(EIGENE_SACHE_BEHARREN.startsWith('Führt eine andere Person als die Verwaltung den Vorsitz, gilt: Widerspricht')).toBe(true);
		// Codeprüfung c3h, M3 und Durchgang 2 (N-b): mit Häkchen derselbe Weg, in Anwendung und Handbuch.
		const handbuch = ohneLeerraum(readFileSync('docs/versammlung-fuehren.md', 'utf8'));
		for (const teil of [
			'Beantragen kann das jede Eigentümerin im Saal oder wer eine vertritt.',
			'Die Versammlung wählt ihn mit dem einfachen Mehr, wenn das Reglement nichts anderes sagt, ohne eigenes Traktandum; neu abgestimmt wird nicht.',
			'Steht es bei der Wahl gleich, ist der Wechsel abgelehnt; einen Stichentscheid gibt die Verwaltung auch dabei nicht.',
			'Ebenso, wenn sich kein anderer Vorsitz findet oder die Versammlung den Wechsel ablehnt, auch wenn die Verwaltung widerspricht (Rz. 76a ad Art. 712n).',
			'Ist ein anderer Vorsitz gewählt, liest er ab hier.'
		])
			expect(EIGENE_SACHE_IM_VORSITZ, teil).toContain(teil);
		expect(handbuch).toContain('Führt eine andere Person als die Verwaltung den Vorsitz und besteht die Verwaltung auf ihrem Stichentscheid');
		expect(handbuch).toContain('neu abgestimmt wird nicht. Steht es bei der Wahl gleich, ist der Wechsel abgelehnt');
	});
	it('nur an der Verwaltung, nicht am Vorsitz', () => {
		expect(widerspruchVorlesen('die Verwaltung')).toContain(VORSITZ_WECHSEL_OHNE_HAEKCHEN);
		expect(widerspruchVorlesen('die Person im Vorsitz')).not.toContain(VORSITZ_WECHSEL_OHNE_HAEKCHEN);
	});
	it('mit derselben Fundstelle wie der Weg mit Häkchen', () => {
		expect(EIGENE_SACHE_IM_VORSITZ).toContain('bestimmt die Versammlung für dieses Traktandum zuerst einen anderen Vorsitz (Art. 712n Rz. 76a)');
	});
	it('im Handbuch wörtlich', () => {
		expect(ohneLeerraum(readFileSync('docs/versammlung-fuehren.md', 'utf8'))).toContain(VORSITZ_WECHSEL_OHNE_HAEKCHEN.trim());
	});
});
