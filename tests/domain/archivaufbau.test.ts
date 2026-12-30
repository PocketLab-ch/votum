/**
 * Ein Archiv, das bestätigt wird, liest jedes Programm gleich.
 */
import { describe, expect, it } from 'vitest';
import { eindeutigerName, liesAufbau, vergleichsform } from '#lib/domain/archivaufbau.js';
import { dosZeitstempel, packe } from '#lib/domain/archiv.js';
import { baueArchiv, type Abweichung, type Bauteil } from '../archivbauer';

const inhalt = (t: string) => new TextEncoder().encode(t);
const mehrdeutigkeit = (archiv: Uint8Array): string | null => {
	const aufbau = liesAufbau(archiv);
	return 'grund' in aufbau ? aufbau.grund : null;
};
/** Ein Zusatzfeld, das wie eine Zeitangabe beginnt und mit `ende` aufhört. */
const zusatzMit = (ende: Uint8Array) =>
	Uint8Array.from([0x55, 0x54, ende.length & 0xff, ende.length >> 8, ...ende]);
/** Der Wegweiser zu einem zweiten Abschluss, zwanzig Bytes lang. */
const WEGWEISER = Uint8Array.from([0x50, 0x4b, 6, 7, ...new Array(16).fill(0)]);
const A: Bauteil = { name: 'manifest.json', inhalt: inhalt('{"a":1}'.repeat(20)) };
const B: Bauteil = { name: 'daten/verlauf.json', inhalt: inhalt('[]') };
const zweiterName = (name: string) =>
	Uint8Array.from([0x75, 0x70, 5 + name.length, 0, 1, 0, 0, 0, 0, ...inhalt(name)]);
const zeitangabe = Uint8Array.from([0x55, 0x54, 5, 0, 1, 2, 3, 4, 5]);

describe('Eindeutig aufgebaut', () => {
	it.each<[string, Uint8Array]>([
		['das eigene Paket', packe([A, B], dosZeitstempel('2026-12-29T10:00:00'))],
		['verdichtet', baueArchiv([{ ...A, verdichtet: true }, B])],
		['mit Zeitangaben im Zusatzfeld', baueArchiv([{ ...A, zusatz: zeitangabe }, B])],
		['mit nachgestellten Längen', baueArchiv([{ ...A, verdichtet: true, nachgestellt: 'mit' }, B])],
		['ohne Kennzeichen davor', baueArchiv([{ ...A, verdichtet: true, nachgestellt: 'ohne' }, B])],
		['mit wiederholtem Namen im Zusatzfeld', baueArchiv([{ ...B, zusatz: zweiterName(B.name) }, A])],
		['zwei Schreibweisen eines Namens', baueArchiv([A, { ...B, name: 'Scan.JPG' }, { ...B, name: 'scan.jpg' }])],
		['Umlaute, zusammengesetzt und zerlegt', baueArchiv([{ ...B, name: 'M\u00fcller.pdf' }, { ...B, name: 'Mu\u0308ller.pdf' }])],
		['mit Rechten, wie Unix sie schreibt', baueArchiv([{ ...A, attribute: 0o100644 * 65536 }, B])],
		['mit einem Ordner als Eintrag', baueArchiv([{ name: 'daten/', inhalt: inhalt('') }, B, A])]
	])('besteht: %s', (_, archiv) => {
		expect(mehrdeutigkeit(archiv)).toBeNull();
	});
});

describe('Mehr als eine Lesart', () => {
	it.each<[string, Bauteil[], Abweichung, RegExp]>([
		['derselbe Name zweimal', [A, B, { ...B, inhalt: inhalt('[1]') }], {}, /kommt mehrmals vor/],
		['ein anderer Name vor der Datei', [A, { ...B, imKopf: { name: 'daten/verlauf.jso_' } }], {}, /zwei verschiedene/],
		['ein anderes Verfahren vor der Datei', [A, { ...B, imKopf: { verfahren: 8 } }], {}, /zwei verschiedene/],
		['eine andere Länge vor der Datei', [A, { ...B, imKopf: { groesse: 1 } }], {}, /verschiedene Längen/],
		['eine andere Prüfsumme vor der Datei', [A, { ...B, imKopf: { crc: 7 } }], {}, /verschiedene Längen/],
		['eine Datei, die das Verzeichnis nicht nennt', [A, { ...B, ohneVerzeichnis: true }], {}, /nicht nennt/],
		['dieselbe Stelle unter zwei Namen', [A, { ...A, name: 'zweite.json', wie: 0 }], {}, /zwei verschiedene/],
		['Daten vor der ersten Datei', [A, B], { davor: inhalt('PK') }, /nicht nennt/],
		['Daten vor dem Verzeichnis', [A, B], { vorVerzeichnis: inhalt('xx') }, /nicht nennt/],
		['Daten nach dem Verzeichnis', [A, B], { vorAbschluss: inhalt('xx') }, /endet nicht dort/],
		['eine falsche Länge des Verzeichnisses', [A, B], { verzeichnislaenge: 46 }, /endet nicht dort/],
		['zu wenige Einträge gezählt', [A, B], { anzahl: 1 }, /mehr Dateien/],
		['zu viele Einträge gezählt', [A, B], { anzahl: 3 }, /weniger Dateien/],
		['eine Bemerkung am Schluss', [A, B], { bemerkung: inhalt('hallo') }, /Ende des Verzeichnisses/],
		['eine Bemerkung an einer Datei', [A, { ...B, bemerkung: 'x' }], {}, /Bemerkung/],
		['ein zweiter Name im Zusatzfeld', [A, { ...B, zusatz: zweiterName('daten/anders.json') }], {}, /Zusatzangaben/],
		['ein zweites Verzeichnis im Zusatzfeld', [A, { ...B, zusatzVerzeichnis: zusatzMit(WEGWEISER) }], {}, /zweites Verzeichnis/],
		['ein unbekanntes Zusatzfeld', [A, { ...B, zusatz: Uint8Array.from([1, 0, 0, 0]) }], {}, /Zusatzangaben/],
		['ein Zusatzfeld, das nicht aufgeht', [A, { ...B, zusatz: Uint8Array.from([0x55, 0x54, 9, 0, 1]) }], {}, /Zusatzangaben/],
		['eine Verknüpfung', [A, { ...B, attribute: 0o120777 * 65536 }], {}, /keine gewöhnliche Datei/],
		['ein Ordner, der eine Datei ist', [A, { ...B, attribute: 0x10 }], {}, /keine gewöhnliche Datei/],
		['unverdichtet ohne Länge davor', [A, { ...B, nachgestellt: 'mit' }], {}, /verschiedene Längen/],
		['ein doppelter Schrägstrich', [A, { ...B, name: 'daten//verlauf.json' }], {}, /verschieden lesen/],
		['ein Ordner, der wie eine Datei heisst', [{ name: 'daten/verlauf.json/', inhalt: inhalt('') }, A, B], {}, /zugleich Datei und Ordner/],
		['eine Datei, die wie ein Ordner heisst', [A, { ...B, name: 'Daten' }, B], {}, /zugleich Datei und Ordner/],
		['ein leerer Ordner mit verdecktem Namen', [A, { name: 'daten/verlauf.json\u007f/', inhalt: inhalt('') }, B], {}, /Ordnername/],
		['ein übermässig tiefer Pfad', [A, { ...B, name: `${'a/'.repeat(20)}b` }], {}, /übermässig tief/],
		['ein übermässig langer Name', [A, { ...B, name: 'a\u0301\u0323'.repeat(500) }], {}, /übermässig lang/],
		['ein Doppelpunkt im Namen', [A, { ...B, name: 'daten/verlauf.json::$DATA' }], {}, /verschieden lesen/],
		['mehr als tausend Einträge', Array.from({ length: 1001 }, (_, i) => ({ name: `${i}`, inhalt: inhalt('') })), {}, /mehr als 1000/],
		['ein Steuerzeichen im Namen', [A, { ...B, name: 'Auswertung.pdf\u0000x' }], {}, /verschieden lesen/],
		['ein Weg nach oben im Namen', [A, { ...B, name: '../verlauf.json' }], {}, /verschieden lesen/]
	])('fällt auf: %s', (_, teile, ab, grund) => {
		expect(mehrdeutigkeit(baueArchiv(teile, ab))).toMatch(grund);
	});

	it('liest auch Bruchstücke und Zufall zu Ende', () => {
		const ganz = baueArchiv([{ ...A, verdichtet: true }, B]);
		for (let n = 0; n < ganz.length; n++) expect(mehrdeutigkeit(ganz.subarray(0, n))).not.toBeNull();
		// Jedes einzelne Byte verfälscht: Es darf durchgehen oder auffallen, aber nie werfen.
		for (let i = 0; i < ganz.length; i++) {
			for (const wert of [0x00, 0x7f, 0xff]) {
				const anders = ganz.slice();
				anders[i] = wert;
				expect(() => mehrdeutigkeit(anders)).not.toThrow();
			}
		}
	});
});

describe('Namen, die auf anderen Systemen zusammenfallen', () => {
	it.each([
		['daten/abstimmungen.json', 'Daten/ABSTIMMUNGEN.json'],
		['daten/abstimmungen.json', 'daten/abstimmungen.json.'],
		['daten/abstimmungen.json', 'daten /abstimmungen.json '],
		['daten/abstimmungen.json', 'daten/ab\u017ftimmungen.json'],
		['M\u00fcller.pdf', 'Mu\u0308ller.pdf']
	])('«%s» und «%s»', (a, b) => {
		expect(vergleichsform(a)).toBe(vergleichsform(b));
	});

	it('verschluckt eine Marke am Anfang des Namens nicht', () => {
		const aufbau = liesAufbau(baueArchiv([{ ...A, name: '\ufeffmanifest.json' }]));
		expect('dateien' in aufbau && aufbau.dateien[0].name).toBe('\ufeffmanifest.json');
	});

	it.each(['a\u007f.json', 'a\u200c.json', 'a.json;1', 'ABSTIM~1.JSO', 'M\ufffdller.pdf'])(
		'kennt «%s» als mehrdeutig',
		(name) => {
			expect(eindeutigerName(name)).toBe(false);
		}
	);

	it('hält verschiedene Namen auseinander', () => {
		expect(eindeutigerName('__MACOSX/._manifest.json')).toBe(true);
		expect(vergleichsform('daten/a.json')).not.toBe(vergleichsform('daten/b.json'));
	});
});
