/**
 * Musterwortlaute je Geschäftsart (23.08.2026, Prüflauf I, B-18).
 *
 * «Für elf Traktanden habe ich elf Anträge frei formuliert. Die Anwendung kennt
 * die Geschäftsart, den Titel und den Betrag.»
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { antragsmuster, FAELLE_MIT_MUSTER, hatMuster } from '#lib/domain/antragsmuster.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import { AUSSERHALB_ID, ENTNAHME_ID, VEREINBART_ID } from '#lib/rules/quorum-2026-11-20.js';

describe('antragsmuster', () => {
	it('schreibt einen führenden Artikel klein', () => {
		// «beschliesst Die Sanierung» wäre ein Fehler, den jeder sieht und der
		// doch durchginge, weil man den Vorschlag überfliegt.
		const satz = antragsmuster('baulich_notwendig', 'Die Sanierung der Tiefgaragen-Einfahrt');
		expect(satz).toMatch(/beschliesst die Sanierung der Tiefgaragen-Einfahrt/);
	});

	it('lässt jedes andere Wort in Ruhe', () => {
		// Im Deutschen bleibt ein Substantiv auch mitten im Satz gross;
		// «beschliesst dachsanierung» sähe nach Tippfehler aus.
		expect(antragsmuster('baulich_notwendig', 'Dachsanierung Haus B')).toMatch(
			/beschliesst Dachsanierung Haus B/
		);
	});

	it('lässt den Titel weg, wo er nicht in den Satz passt', () => {
		// «beschliesst Hausordnung anpassen in der vorliegenden Fassung» — der
		// Titel ist hier eine Handlung, kein Gegenstand.
		const satz = antragsmuster('hausordnung', 'Hausordnung anpassen')!;
		expect(satz).not.toMatch(/anpassen/);
		expect(satz).toMatch(/vorliegende Fassung der Hausordnung/);
	});

	it('lässt den Betrag als sichtbare Lücke', () => {
		// Eine erfundene Zahl wäre schlimmer als eine Lücke: Sie stünde im
		// Beschluss und läse sich wie geprüft.
		expect(antragsmuster('baulich_notwendig', 'Dachsanierung')).toMatch(/… Franken/);
	});

	it('kommt ohne Titel aus', () => {
		expect(antragsmuster('jahresgeschaefte', '')).toMatch(/genehmigt …/);
	});

	it('lässt keinen Platzhalter stehen', () => {
		// Ein «{titel}» im Antragswortlaut stünde später im Protokoll.
		for (const art of ['baulich_notwendig', 'hausordnung', 'organe', 'reglement'] as const) {
			expect(antragsmuster(art, 'Probe'), art).not.toMatch(/[{}]/);
			expect(antragsmuster(art, ''), art).not.toMatch(/[{}]/);
		}
	});

	it('schweigt, wo sich nichts vorschlagen lässt', () => {
		// Für Sonderfälle wäre jedes Muster eine Behauptung.
		expect(antragsmuster('sonderfall', 'Ausschlussklage')).toBeNull();
		expect(hatMuster('sonderfall')).toBe(false);
		expect(antragsmuster(null, 'Irgendwas')).toBeNull();
	});

	it('kennt die häufigen Arten', () => {
		for (const art of [
			'baulich_notwendig',
			'baulich_nuetzlich',
			'baulich_luxurioes',
			'jahresgeschaefte',
			'organe',
			'reglement'
		] as const) {
			expect(hatMuster(art), art).toBe(true);
		}
	});

	it('macht aus jedem Muster einen ganzen Satz', () => {
		// Ein Vorschlag, der mit einem Halbsatz endet, wird nicht redigiert,
		// sondern abgeschickt.
		for (const art of ['baulich_notwendig', 'organe', 'hausordnung'] as const) {
			const satz = antragsmuster(art, 'Probe')!;
			expect(satz.startsWith('Die Versammlung'), art).toBe(true);
			expect(satz.trimEnd().endsWith('.'), art).toBe(true);
		}
	});

	it('legt die Bezahlung aus dem Erneuerungsfonds in keinen Antrag über eine Arbeit (Fassung 2026-11-20)', () => {
		// Die Bezahlung ist ein zweiter Beschluss mit eigenem Mehr (Rz. 139 ad Art. 712l);
		// im Antrag der Arbeit rechnete Votum nur deren Mehr.
		for (const art of ['baulich_notwendig', 'baulich_nuetzlich', 'baulich_luxurioes'] as const) {
			expect(antragsmuster(art, 'die Dachsanierung'), art).not.toMatch(/Erneuerungsfonds|Fonds/);
		}
	});

	/**
	 * **Die Bezahlung aus dem Fonds hat ein eigenes Muster** (17.11.2026,
	 * Codeprüfung zur Fassung 2026-11-20). Nach der Geschäftsart allein schlug
	 * Votum dort «die dafür nötigen Verträge abzuschliessen» vor.
	 */
	describe('Bezahlung aus dem Erneuerungsfonds', () => {
		it.each([ENTNAHME_ID, VEREINBART_ID, AUSSERHALB_ID])('schlägt an «%s» die Bezahlung vor', (fall) => {
			const satz = antragsmuster('verwaltung_wichtig', 'Dachsanierung', fall)!;
			expect(satz).toContain('aus dem Erneuerungsfonds zu bezahlen');
			expect(satz).not.toMatch(/Verträge/);
			// Ohne Titel: «Dachsanierung» ergäbe hier keinen Gegenstand.
			expect(satz).not.toContain('Dachsanierung');
			expect(satz.startsWith('Die Versammlung')).toBe(true);
		});

		it('lässt die übrigen wichtigeren Verwaltungshandlungen beim Muster der Art', () => {
			expect(antragsmuster('verwaltung_wichtig', 'Probe', 'k-irgendein-fall')).toMatch(/nötigen Verträge/);
			expect(antragsmuster('verwaltung_wichtig', 'Probe')).toMatch(/nötigen Verträge/);
			// Nur eigene Schlüssel: «constructor» fände sonst eine Funktion in der Prototypenkette.
			expect(antragsmuster('verwaltung_wichtig', 'Probe', 'constructor')).toMatch(/nötigen Verträge/);
		});

		it('kennt nur Fälle, die es in der neuesten Fassung gibt, alle unter verwaltung_wichtig', () => {
			// Hiesse eine Karte um, schwiege das Muster still, und es käme wieder das der Art.
			const rw = holeRegelwerk();
			for (const fall of FAELLE_MIT_MUSTER) {
				expect(rw.knoten.find((k) => k.id === fall)?.geschaeftsart, fall).toBe('verwaltung_wichtig');
			}
			expect([...FAELLE_MIT_MUSTER].sort()).toEqual([ENTNAHME_ID, VEREINBART_ID, AUSSERHALB_ID].sort());
		});

		it('bekommt an beiden Formularen den gewählten Fall', () => {
			// Ohne `fall=` an einer der beiden Stellen bliebe dort das alte Muster stehen.
			// Mit dem Wert, nicht nur dem Attribut: `fall={null}` blieb sonst grün (Featureprüfung 17.11.2026).
			for (const [datei, wert] of [
				['src/lib/components/TraktandumFormular.svelte', 'fall={gewaehlterFall || null}'],
				['src/routes/tage/[id=kennung]/geschaefte/+page.svelte', 'fall={neuFall || null}']
			] as const) {
				const quelle = readFileSync(datei, 'utf-8');
				const stelle = quelle.slice(quelle.indexOf('<Antragsvorschlag'));
				expect(stelle.slice(0, stelle.indexOf('/>')), datei).toContain(wert);
			}
		});
	});
});

