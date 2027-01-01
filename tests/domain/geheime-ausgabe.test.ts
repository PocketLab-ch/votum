/**
 * Was von einer geheimen Auszählung hinausgeht, und wer als Vertretung genannt wird.
 */
import { describe, expect, it } from 'vitest';
import { auszaehlungZurAusgabe, ergebnisInWorten, gegenrechnungen, vetoWegInWorten, type Auszaehlung } from '#lib/domain/auszaehlung.js';
import { sperrgrundVertretene } from '#lib/domain/vollmacht.js';
import type { Erfordernis } from '#lib/domain/entscheidbaum.js';

const spiegel = { ja: 2, nein: 1, enthaltung: 0, ohneAbgabe: 0, nichtAnwesend: 0, basis: 3, schwelle: 2, erreicht: true };
const auszaehlung = (u: Partial<Auszaehlung> = {}): Auszaehlung => ({
	koepfe: spiegel,
	quoten: spiegel,
	betroffene: {
		noetig: true, form: 'nachher', zugestimmt: ['p-aebi'], fehlend: [], vorab: [], ausstehend: [], veto: [], erfuellt: true
	},
	ohneZustimmung: [{ parteiId: 'p-duss', name: 'Duss', grund: 'nein' }],
	angenommen: true,
	durchStichentscheid: false,
	stichentscheidOffen: false,
	stichentscheidArt: null,
	geheim: true,
	hinweise: ['«Duss» hat je Einheit verschieden gestimmt.'],
	ohneKopfstimme: { kennung: 'K0', namenOhneKopfstimme: ['Duss'] } as never,
	mitKopfImSaal: ['p-duss'],
	vonHand: { erfassung: 'parteien', stimmen: [{ partei: 'p-duss', wahl: 'no' }] },
	...u
});

describe('Eine geheime Auszählung', () => {
	it('geht ohne Namen mit Stimmverhalten in die Auswertung, mit den Zahlen', () => {
		const a = auszaehlungZurAusgabe(auszaehlung(), 'auswertung');
		expect(JSON.stringify(a)).not.toMatch(/Duss|p-duss|p-aebi/);
		expect(a.koepfe.ja).toBe(2);
		expect(a.vonHand).toEqual({ erfassung: 'parteien' });
	});

	it('behält für die Leitung Hinweise und Warnung, nicht die Liste der Nichtzustimmenden', () => {
		const a = auszaehlungZurAusgabe(auszaehlung(), 'leitung');
		expect(a.hinweise).toHaveLength(1);
		expect(a.ohneKopfstimme).toBeDefined();
		expect(a.ohneZustimmung).toEqual([]);
		expect(JSON.stringify(a)).not.toMatch(/p-duss|p-aebi/);
	});

	it('nennt von einer zweiten Rechnung nur den Ausgang, samt der dritten darin', () => {
		const mitZahlen = { ja: 1, basis: 2, schwelle: 2, erreicht: false };
		const zweite = { kennung: 'L8', angenommen: false, abweichend: true, koepfe: mitZahlen, quoten: null, dritte: { koepfe: mitZahlen } };
		const a = auszaehlung({ andereVerwaltungsvollmacht: zweite as never });
		const ohneZahlen = { ...zweite, koepfe: { erreicht: false }, dritte: { koepfe: { erreicht: false } } };
		expect(auszaehlungZurAusgabe(a, 'auswertung').andereVerwaltungsvollmacht).toEqual(ohneZahlen);
		expect(auszaehlungZurAusgabe(a, 'leitung').andereVerwaltungsvollmacht).toEqual(zweite);
		expect(gegenrechnungen(a)).toEqual({ andereVerwaltungsvollmacht: zweite, ohneKopfstimme: a.ohneKopfstimme });
		expect(gegenrechnungen(auszaehlung({ ohneKopfstimme: null }))).toBeNull();
	});

	it('lässt ein unbekanntes Feld weg', () => {
		const a = auszaehlungZurAusgabe({ ...auszaehlung(), neuesFeld: 'Duss' } as never, 'leitung');
		expect(a).not.toHaveProperty('neuesFeld');
	});

	it('eine offene bleibt, wie sie ist', () => {
		const offen = auszaehlung({ geheim: false });
		expect(auszaehlungZurAusgabe(offen, 'auswertung')).toBe(offen);
	});

	it('nennt beim Beschluss von Hand nur das Ergebnis', () => {
		const e = {} as Erfordernis;
		expect(ergebnisInWorten(auszaehlung(), e)).toBe('Angenommen.');
		expect(ergebnisInWorten(auszaehlung({ geheim: false }), e)).toContain('2 Ja');
	});
});

describe('Warum eine Partei keine Vollmacht erteilen kann', () => {
	it('steht in der Auswahl, auch wenn sie selbst jemanden vertritt', () => {
		const frei = { anwesend: false, bevollmaechtigtAn: undefined, vertritt: [] };
		expect(sperrgrundVertretene(frei)).toBeNull();
		expect(sperrgrundVertretene({ ...frei, vertritt: ['Bucher', 'Christen'] })).toBe('vertritt selbst Bucher, Christen');
		expect(sperrgrundVertretene({ ...frei, bevollmaechtigtAn: 'Duss' })).toContain('Duss');
		expect(sperrgrundVertretene({ ...frei, anwesend: true })).toContain('anwesend');
	});
});

describe('Wer gehandelt hat', () => {
	it('steht beim Entscheid mit Namen, wo er festgehalten ist', () => {
		expect(vetoWegInWorten({ weg: 'telefon', durchVertretung: true, vertretung: 'Ruth Kunz' })).toBe(
			'durch ihre Vertretung Ruth Kunz'
		);
		expect(vetoWegInWorten({ weg: 'telefon', durchVertretung: true })).toBe('durch ihre Vertretung');
		expect(vetoWegInWorten({ weg: 'telefon', durchVertretung: false })).toBe('am eigenen Gerät');
	});

});
