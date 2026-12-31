/**
 * Wo ein Freitext eine geheime Wahl verraten kann, sagt es die Seite (30.12.2026).
 *
 * Votum liest Freitexte nicht. Die Hinweise sind deshalb die ganze Umsetzung, und
 * ohne diesen Wächter fiele es niemandem auf, wenn einer verschwindet.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const lies = (pfad: string) => readFileSync(`src/${pfad}`, 'utf8').replace(/\s+/g, ' ');

describe('Freitexte bei geheimer Abstimmung', () => {
	it('beide Felder der Begründung tragen den Hinweis, und beide Leitungsseiten sagen, ob geheim ist', () => {
		const feld = lies('lib/components/Stimmerfassung.svelte');
		expect(feld.match(/\{#if geheim\}<span class="klein">\{GEHEIM_OHNE_WAHL\}/g)).toHaveLength(
			feld.match(/name="begruendung"/g)!.length
		);
		expect(feld).toContain('Verlauf und im offenen Teil des Abschlusspakets');
		expect(lies('routes/versammlungen/[id=kennung]/leitung/+page.svelte')).toContain('geheim={data.offen.geheim}');
		expect(lies('routes/tage/[id=kennung]/leitung/+page.svelte')).toContain('geheim={data.erfassungGeheim}');
	});

	it('die Siegelseite nennt die Stellen', () => {
		const seite = lies('routes/versammlungen/[id=kennung]/siegel/+page.svelte');
		for (const stelle of ['hochgeladenen Vollmachten', 'Bemerkung zu einer Vollmacht', 'die Begründung, wenn', 'nur, dass sie die Stimme erfasst hat'])
			expect(seite).toContain(stelle);
	});

	it('beide Vollmachtenseiten zeigen nach dem Bestätigen den Handgriff, der die Vollmacht nicht beendet', () => {
		for (const seite of ['versammlungen/[id=kennung]', 'tage/[id=kennung]'])
			expect(lies(`routes/${seite}/vollmachten/+page.server.ts`)).toMatch(/gerade_belegt.*nichtNachgefuehrtSatz\(v/);
	});
});
