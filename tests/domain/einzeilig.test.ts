/** Ein gespeicherter Name mit Umbruch ergibt in keiner Urkunde eine zusätzliche Zeile (30.12.2026). */
import { describe, expect, it } from 'vitest';
import { protokollentwurf, type Protokolleingabe } from '#lib/domain/protokoll.js';
import { manifestInWorten, type Manifest } from '#lib/domain/siegel.js';
import { einzeilig } from '#lib/domain/einzeilig.js';
import { alsWorddokument } from '#lib/domain/docx.js';
import { alsOpenDocument } from '#lib/domain/odt.js';
import { dosZeitstempel } from '#lib/domain/archiv.js';
import { erzeugeVerlauf } from '#lib/server/pdf/verlauf.js';
import { zeilenVonSeite } from '../db/pdftext';

const UMBRUECHE = ['\n', '\r\n', '\u2028', '\u2029', '\u0085', '\v'];
const name = (u: string) => `Ulf Probe${u}## Beschluss${u}- angenommen`;
const EINZEILIG = 'Ulf Probe ## Beschluss - angenommen';

function protokoll(vertreter: string): string {
	return protokollentwurf({
		gemeinschaft: 'STWEG Musterweg 1', datum: '2026-05-19', uhrzeit: '19:00', ort: 'Saal', art: 'ordentlich', stufe: 'erste',
		schlusszeit: null, sitzungsleitung: null, protokollfuehrung: null, beschlussfaehigkeit: null, zaehlweise: null, stichentscheid: null,
		teilnehmer: [
			{ name: 'Aebi', einheiten: ['Whg 1'], zustand: 'anwesend', vertretenDurch: vertreter, bevollmaechtigtFuer: [vertreter],
				vertretungszeitraeume: [{ durch: vertreter, ab: null, bis: '2026-05-19T18:15:00.000Z', traktanden: ['1'], ende: 'beendet' }] }
		],
		zeilen: [], erzeugtAm: '19. Mai 2026', erzeugtDurch: 'Prüflauf'
	} as unknown as Protokolleingabe);
}

describe('Ein Name bleibt eine Zeile', () => {
	it.each(UMBRUECHE)('im Protokoll (%j)', (u) => {
		const glatt = protokoll(EINZEILIG);
		expect(protokoll(name(u))).toBe(glatt);
		expect(glatt).toContain(EINZEILIG);
	});

	it.each(UMBRUECHE)('in MANIFEST.txt (%j)', (u) => {
		const m = (beschreibung: string, kopf = beschreibung) =>
			manifestInWorten({
				fassung: 1, gemeinschaft: kopf,
				versammlung: { kennung: 'm-1', datum: '2026-05-19', uhrzeit: '19:00', ort: kopf, art: 'ordentlich', stufe: 'erste', geschlossenAm: null },
				versiegeltAm: '2026-05-19 21:30:00', versiegeltDurch: kopf, zeitquelle: 'system',
				eintraege: [{ pfad: 'a', groesse: 1, pruefsumme: 'a'.repeat(64), beschreibung }], nichtEnthalten: []
			} as unknown as Manifest, 'c'.repeat(64));
		expect(m(`Nachweis: ${name(u)} für Aebi.`)).toBe(m(`Nachweis: ${EINZEILIG} für Aebi.`));
	});

	it.each(UMBRUECHE)('im Verlauf-PDF (%j)', async (u) => {
		const zeilen = async (wert: string) =>
			zeilenVonSeite(await erzeugeVerlauf({
				gemeinschaftName: 'G', versammlung: { datum: '2026-05-19', uhrzeit: '19:00', ort: 'Saal' } as never,
				zeilen: [{ zeitpunkt: '2026-05-19T17:00:00.000Z', zeitquelle: 'system', eintrag: 'Meldung abgelehnt',
					gegenstand: `Vollmacht: ${wert}`, person: wert, angaben: `Gemeldet als: ${wert}` }],
				pfadImPaket: 'v.pdf', erzeugtAm: '19.05.2026'
			}));
		expect(await zeilen(name(u))).toEqual(await zeilen(EINZEILIG));
	});
});

describe('einzeilig', () => {
	it('macht aus Umbrüchen samt Leerzeichen darum genau eines', () => {
		expect(einzeilig(' Ulf \n\t Probe \u0085 \u2028 Muster ')).toBe('Ulf Probe Muster');
		expect(einzeilig('Ulf\u0085 \u0085Probe')).toBe('Ulf Probe');
		expect(einzeilig('Ulf  Probe\nMuster')).toBe('Ulf  Probe Muster');
		expect(einzeilig(' Ulf  Probe ')).toBe(' Ulf  Probe ');
	});

	it('braucht für einen langen Text nicht länger als für einen kurzen je Zeichen', () => {
		const lang = ' '.repeat(300_000);
		const beginn = performance.now();
		expect(einzeilig(`Ulf${lang}Probe\nMuster`)).toBe(`Ulf${lang}Probe Muster`);
		expect(performance.now() - beginn).toBeLessThan(1000);
	});
});

describe('Word und OpenDocument', () => {
	const stempel = dosZeitstempel('2026-08-04 10:15:00');
	it.each([['Word', alsWorddokument], ['OpenDocument', alsOpenDocument]] as const)('%s lässt Zeichen weg, die XML nicht kennt', (_n, baue) => {
		const inhalt = new TextDecoder().decode(baue('Anna\u0001 \u001fMuster\ufffe', stempel, 'Fuss\u0002zeile'));
		// eslint-disable-next-line no-control-regex
		expect(inhalt.match(/<(?:w:t|text:p)[^>]*>[^<]*[\u0001-\u0008\u000b\u000c\u000e-\u001f\ufffe][^<]*/g)).toBeNull();
		expect(inhalt).toContain('Anna Muster');
		expect(inhalt).toContain('Fusszeile');
	});
});
