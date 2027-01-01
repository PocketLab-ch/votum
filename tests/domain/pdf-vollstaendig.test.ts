/**
 * Jedes Blatt zeigt seinen ganzen Text, und keine Zeile steht unter dem Rand.
 *
 * Gemessen wird am fertigen PDF: Wörter zählen und Grundlinien lesen. Die Fälle
 * tragen je Erzeuger so viel Text, wie die Eingänge zulassen
 * (`domain/textgrenzen.ts`), dazu viele Einheiten. Kommt ein Erzeuger dazu,
 * verlangt der erste Test einen Fall für ihn.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { PDFPage } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import { mm, umbrich } from '#lib/domain/textsatz.js';
import { INHALT_HOECHSTENS, KURZFASSUNG_HOECHSTENS, pruefeAntragstexte, TITEL_HOECHSTENS, WORTLAUT_HOECHSTENS } from '#lib/domain/textgrenzen.js';
import type { NummerierterKnoten } from '#lib/domain/traktandenbaum.js';
import type { Traktandum } from '#lib/domain/traktanden.js';
import type { Versammlung } from '#lib/domain/versammlung.js';
import { erzeugeAuswertung, type Auswertungsangaben } from '#lib/server/pdf/auswertung.js';
import { erzeugeProtokollPdf } from '#lib/server/pdf/protokoll.js';
import { erzeugeStimmnachweis, type Stimmnachweisangaben } from '#lib/server/pdf/stimmnachweis.js';
import { erzeugeStimmzettel } from '#lib/server/pdf/stimmzettel.js';
import { erzeugeTraktandenliste, type Ausprägung } from '#lib/server/pdf/traktandenliste.js';
import { erzeugeUnterschriftenliste } from '#lib/server/pdf/unterschriftenliste.js';
import { erzeugeVerlauf } from '#lib/server/pdf/verlauf.js';
import { erzeugeVollmachtsformular, vollmachtsformulareEinzeln } from '#lib/server/pdf/vollmachtsformular.js';
import { erzeugeWeisungsblatt } from '#lib/server/pdf/weisungsblatt.js';
import { erzeugeZugangskarte, erzeugeZugangskarten, type Kartenrahmen } from '#lib/server/pdf/zugangskarte.js';
import { platzierungenAllerSeiten, type Platzierung } from '../db/pdftext';

/** Nummerierte Wörter, zusammen höchstens `zeichen` lang: «a0001 a0002 …». */
function woerter(marke: string, zeichen: number): string[] {
	return Array.from({ length: Math.floor((zeichen + 1) / 6) }, (_, i) => `${marke}${String(i + 1).padStart(4, '0')}`);
}
const text = (marke: string, zeichen: number) => woerter(marke, zeichen).join(' ');

const versammlung = {
	id: 'v-1',
	operatorId: 'op-1',
	stwegId: 'stweg-1',
	zustand: 'entwurf',
	datum: '2026-09-15',
	uhrzeit: '19:00',
	ort: 'Erfundener Saal',
	art: 'ordentlich',
	stufe: 'erste',
	betriebsart: 'einfach',
	papierfrage: true,
	vorgaengerId: null
} as Versammlung;

const TITEL = text('t', TITEL_HOECHSTENS);
const KURZ = text('k', KURZFASSUNG_HOECHSTENS);
const ANTRAG = text('a', WORTLAUT_HOECHSTENS);
const INHALT = text('i', INHALT_HOECHSTENS);
const EINHEITEN = Array.from({ length: 120 }, (_, i) => `Wohnung${i + 1} im Erdgeschoss links`);

function knoten(u: Partial<Traktandum> = {}): NummerierterKnoten<Traktandum> {
	return {
		knoten: {
			id: 't-1',
			operatorId: 'op-1',
			meetingId: 'v-1',
			parentId: null,
			position: 1,
			titel: TITEL,
			kurzfassung: KURZ,
			inhalt: INHALT,
			art: 'abstimmung',
			antragswortlaut: ANTRAG,
			antragstellerart: 'bewirtschaftung',
			betroffeneParteiIds: [],
			verwaltungsGeschaeft: false,
			...u
		} as Traktandum,
		nummer: '1',
		tiefe: 1,
		manuell: false,
		fest: false,
		rang: 0
	};
}

const liste = async (art: Ausprägung, traktanden?: NummerierterKnoten<Traktandum>[]) =>
	(
		await erzeugeTraktandenliste(art, {
			versammlung,
			gemeinschaftName: 'Erfundenweg 7',
			traktanden: traktanden ?? [knoten(), { ...knoten({ id: 't-2', titel: 'Zweites', inhalt: undefined, antragswortlaut: 'schluss' }), nummer: '2' }],
			einladung: { absender: 'Erfundene Bewirtschaftung', datum: '2026-08-20' }
		})
	).bytes;

const spiegel = { ja: 4, nein: 3, enthaltung: 0, ohneAbgabe: 0, nichtAnwesend: 0, basis: 7, schwelle: 4 };
function auswertungszeile(u: Record<string, unknown> = {}) {
	return {
		nummer: '1',
		tiefe: 1,
		titel: 'Fassade',
		art: 'abstimmung',
		spontan: false,
		durchgang: 1,
		frueherenDurchgaenge: 0,
		erfordernis: 'Mehr nach Köpfen',
		rechtsgrundlage: null,
		satz: 'Angenommen.',
		auszaehlung: {
			angenommen: true,
			koepfe: spiegel,
			quoten: { ...spiegel, basis: 1000, schwelle: null },
			betroffene: { noetig: false, ausstehend: [] },
			hinweise: []
		},
		stichentscheid: null,
		...u
	};
}
const auswertung = (zeilen: unknown[]) =>
	erzeugeAuswertung({
		versammlung,
		gemeinschaftName: 'Erfundenweg 7',
		zaehlweise: null,
		stichentscheid: null,
		erzeugtAm: '15. September 2026, 21:30',
		zeilen
	} as unknown as Auswertungsangaben);

const kartenrahmen: Kartenrahmen = {
	gemeinschaftName: 'Erfundenweg 7',
	datum: '2026-09-15',
	uhrzeit: '19:00',
	ort: 'Erfundener Saal',
	gesamtquote: 1000,
	zaehlweise: 'per_unit',
	betriebsart: 'gefuehrt'
};
const karte = {
	name: 'Erfundene Partei',
	ausgeuebtDurch: 'Erfundene Partei',
	istGemeinschaftlich: true,
	einheiten: EINHEITEN.map((label) => ({ label, quote: 1, traegtKopfstimme: true })),
	kopfstimmen: 120,
	wertquote: 120,
	code: 'ABCDEFGHJKMNPQRSTWXY',
	link: 'https://beispiel.invalid/z/ABCDEFGHJKMNPQRSTWXY',
	auchIn: ['Erfundenweg 9']
};

interface Fall {
	erzeuger: string;
	was: string;
	bytes: () => Promise<Uint8Array>;
	/** Jedes davon steht mindestens so oft auf dem Blatt, wie es hier vorkommt. Leer beim Stimmzettel: Er kürzt und sagt es. */
	erwartet: string[];
}

const FAELLE: Fall[] = [
	{
		erzeuger: 'erzeugeTraktandenliste',
		was: 'Liste',
		bytes: () => liste('liste'),
		erwartet: [TITEL, KURZ, KURZ, INHALT, ANTRAG, 'schluss'].flatMap((t) => t.split(' '))
	},
	{
		erzeuger: 'erzeugeTraktandenliste',
		was: 'Einladung',
		bytes: () => liste('einladung'),
		erwartet: [TITEL, KURZ, KURZ, ANTRAG, 'schluss'].flatMap((t) => t.split(' '))
	},
	{
		erzeuger: 'erzeugeTraktandenliste',
		was: 'Beamer',
		bytes: () => liste('praesentation'),
		erwartet: [TITEL, KURZ, KURZ, ANTRAG, 'schluss'].flatMap((t) => t.split(' '))
	},
	{
		erzeuger: 'erzeugeProtokollPdf',
		was: 'Absatz, Aufzählung, Überschrift und Tabellenzelle',
		bytes: () =>
			erzeugeProtokollPdf(
				`# Protokoll\n\n${ANTRAG}\n- ${INHALT}\n## ${TITEL}\n| Bezeichnung | ${text('z', 9000)} |\nschluss`,
				'Fassung 1'
			),
		erwartet: [ANTRAG, INHALT, TITEL, text('z', 9000), 'schluss'].flatMap((t) => t.split(' '))
	},
	{
		erzeuger: 'erzeugeAuswertung',
		was: 'Begründungen, Hinweise und Beschlusstext',
		bytes: () =>
			auswertung(
				Array.from({ length: 6 }, (_, i) =>
					auswertungszeile({
						nummer: `${i + 1}`,
						titel: TITEL,
						beschlusstext: text('b', 600),
						stichentscheid: { wahl: 'yes', wer: text('w', 120), begruendung: text('g', 500) },
						auszaehlung: { ...auswertungszeile().auszaehlung, hinweise: [text('h', 3000)] }
					})
				)
			),
		erwartet: Array.from({ length: 6 }, () => [text('b', 600), text('w', 120), text('g', 500), text('h', 3000)])
			.flat()
			.flatMap((t) => t.split(' '))
	},
	{
		erzeuger: 'erzeugeStimmnachweis',
		was: 'langer Beschlusstext, lange Namen, viele Stimmen',
		bytes: () =>
			erzeugeStimmnachweis({
				gemeinschaftName: 'Erfundenweg 7',
				versammlung,
				zaehlweise: null,
				zeile: auswertungszeile({ titel: TITEL, satz: text('s', 6000), beschlusstext: text('b', 600) }),
				stimmen: Array.from({ length: 60 }, (_, i) => ({
					name: i === 30 ? text('n', 2400) : `Partei ${i}`,
					einheit: `Whg ${i}`,
					quote: 10,
					wahl: 'yes',
					gezaehlt: true,
					durchSitzungsleitung: false,
					zeitpunkt: '15.09.2026, 21:42',
					erfasstIso: '2026-09-15T19:42:00.000Z'
				})),
				parteiwahlen: null,
				pfadImPaket: 'stimmnachweis/T-1.pdf',
				erzeugtAm: '2026-09-15 21:30'
			} as unknown as Stimmnachweisangaben),
		erwartet: [text('s', 6000), text('b', 600), text('n', 2400)].flatMap((t) => t.split(' '))
	},
	{
		erzeuger: 'erzeugeStimmnachweis',
		was: 'Wahl je Partei, ein sehr langer Name',
		bytes: () =>
			erzeugeStimmnachweis({
				gemeinschaftName: 'Erfundenweg 7',
				versammlung,
				zaehlweise: null,
				zeile: auswertungszeile(),
				stimmen: [],
				parteiwahlen: Array.from({ length: 40 }, (_, i) => ({ name: i === 20 ? text('n', 6000) : `Partei${i}`, wahl: 'yes' })),
				pfadImPaket: 'stimmnachweis/T-1.pdf',
				erzeugtAm: '2026-09-15 21:30'
			} as unknown as Stimmnachweisangaben),
		erwartet: [...text('n', 6000).split(' '), 'Partei0', 'Partei39']
	},
	{
		erzeuger: 'erzeugeStimmzettel',
		was: 'langer Antrag und viele Einheiten',
		bytes: () =>
			erzeugeStimmzettel({
				gemeinschaftName: 'Erfundenweg 7',
				datum: '2026-09-15',
				uhrzeit: '19:00',
				ort: 'Erfundener Saal',
				gesamtquote: 1000,
				kopfstimmenGesamt: 5,
				kopfstimmenGesamtJeEigentuemer: 5,
				koepfeErsatz: 'gemeinschaft',
				posten: Array.from({ length: 12 }, (_, i) => ({
					nummer: `${i + 1}`,
					titel: TITEL,
					antrag: i % 2 ? ANTRAG : 'Kurzer Antrag.',
					erfordernis: 'Mehr der anwesenden Köpfe',
					gruppe: 'zettel' as const,
					quoteZaehlt: true
				})),
				parteien: [
					{
						name: 'Erfundene Partei',
						ausgeuebtDurch: 'Erfundene Partei',
						einheiten: EINHEITEN.slice(0, 20),
						kopfstimmen: 1,
						kopfstimmenJeEigentuemer: 1,
						wertquote: 200
					}
				]
			}),
		erwartet: []
	},
	{
		erzeuger: 'erzeugeUnterschriftenliste',
		was: 'eine Partei mit 120 Einheiten zwischen kurzen',
		bytes: () =>
			erzeugeUnterschriftenliste({
				gemeinschaftName: 'Erfundenweg 7',
				datum: '2026-09-15',
				uhrzeit: '19:00',
				ort: 'Erfundener Saal',
				stufe: 'erste',
				gesamtquote: 1000,
				kopfstimmenGesamt: 5,
				vorbehalt: text('v', 400),
				zeilen: Array.from({ length: 12 }, (_, i) => ({
					name: `Partei ${i}`,
					ausgeuebtDurch: 'Erfundene Vertretung',
					einheiten: i === 5 ? EINHEITEN : ['Attika'],
					kopfstimmen: 1,
					wertquote: 10,
					bereitsErfasst: false
				}))
			}),
		erwartet: [...EINHEITEN.map((e) => e.split(' ')[0]), ...text('v', 400).split(' ')]
	},
	{
		erzeuger: 'erzeugeVerlauf',
		was: 'ein Eintrag über mehrere Seiten',
		bytes: () =>
			erzeugeVerlauf({
				gemeinschaftName: 'Erfundenweg 7',
				versammlung,
				zeilen: Array.from({ length: 5 }, () => ({
					zeitpunkt: '2026-09-15T19:42:00.000Z',
					zeitquelle: 'system',
					eintrag: 'Traktandum erfasst',
					gegenstand: TITEL,
					person: 'Leitung Probe',
					angaben: INHALT
				})),
				pfadImPaket: 'unterlagen/Verlauf.pdf',
				erzeugtAm: '15. September 2026, 21:30'
			}),
		erwartet: Array.from({ length: 5 }, () => INHALT.split(' ')).flat()
	},
	{
		erzeuger: 'erzeugeVollmachtsformular',
		was: '120 Einheiten',
		bytes: () =>
			erzeugeVollmachtsformular({ gemeinschaftName: 'Erfundenweg 7', datum: '2026-09-15', uhrzeit: '19:00', ort: 'Saal', stufe: 'erste' }, [
				{ name: 'Erfundene Partei', einheiten: EINHEITEN },
				{ name: 'Andere Partei', einheiten: ['Attika'] }
			]),
		erwartet: EINHEITEN.map((e) => e.split(' ')[0])
	},
	{
		erzeuger: 'erzeugeWeisungsblatt',
		was: 'langer Antrag',
		bytes: () =>
			erzeugeWeisungsblatt({
				gemeinschaftName: 'Erfundenweg 7',
				hausName: 'Haus 4',
				vertreter: null,
				grundlage: null,
				datum: '2026-09-15',
				uhrzeit: '19:00',
				ort: 'Erfundener Saal',
				zeilen: [1, 2].map((n) => ({ nummer: `${n}`, titel: TITEL, antragswortlaut: ANTRAG, satz: 'schluss', beleg: null })),
				erzeugtAm: '15. September 2026'
			}),
		erwartet: [TITEL, TITEL, ANTRAG, ANTRAG, 'schluss', 'schluss'].flatMap((t) => t.split(' '))
	},
	{
		erzeuger: 'erzeugeZugangskarte',
		was: '120 Einheiten',
		bytes: () => erzeugeZugangskarte(kartenrahmen, karte),
		erwartet: EINHEITEN.map((e) => e.split(' ')[0])
	},
	{
		erzeuger: 'erzeugeZugangskarten',
		was: 'zwei Karten',
		bytes: () => erzeugeZugangskarten(kartenrahmen, [karte, karte]),
		erwartet: [...EINHEITEN, ...EINHEITEN].map((e) => e.split(' ')[0])
	}
];

/** Die Fusszeilen stehen mit Absicht unter dem Satzspiegel. */
const FUSS = /Seite \d+ von \d+$|^Die Unterschrift auf dieser Liste/;
/** Darunter steht keine Zeile des Inhalts. Die Zugangskarte nützt das Blatt weiter aus, der Zettel ist ein Viertelblatt mit 8 mm Rand. */
const RAND = mm(14);
const RAENDER: Record<string, number> = { erzeugeStimmzettel: mm(8), erzeugeZugangskarte: mm(8), erzeugeZugangskarten: mm(8) };

const oft = (liste: string[]) => {
	const karte = new Map<string, number>();
	for (const w of liste) karte.set(w, (karte.get(w) ?? 0) + 1);
	return karte;
};

/** Zwei Zeilen an derselben Kante, die sich überdecken. */
function ueberdeckte(seite: Platzierung[]): string[] {
	const spalten = new Map<number, Platzierung[]>();
	for (const p of seite) {
		const x = Math.round(p.x);
		spalten.set(x, [...(spalten.get(x) ?? []), p]);
	}
	return [...spalten.values()].flatMap((zeilen) => {
		const sortiert = zeilen.sort((a, b) => b.y - a.y);
		return sortiert.flatMap((z, i) => {
			const davor = sortiert[i - 1];
			return davor && davor.y - z.y < 0.8 * z.groesse ? [`«${davor.text}» auf «${z.text}»`] : [];
		});
	});
}

describe('Jedes Blatt vollständig', () => {
	it('kennt jeden Erzeuger unter src/lib/server/pdf', () => {
		const ordner = new URL('../../src/lib/server/pdf/', import.meta.url);
		const erzeuger = readdirSync(ordner)
			.filter((d) => d.endsWith('.ts'))
			.flatMap((d) => [...readFileSync(new URL(d, ordner), 'utf8').matchAll(/^export async function (erzeuge\w+)/gm)].map((t) => t[1]));
		expect(erzeuger.length).toBeGreaterThan(8);
		expect([...new Set(FAELLE.map((f) => f.erzeuger))].sort()).toEqual(erzeuger.sort());
	});

	it.each(FAELLE)('$erzeuger, $was: jedes Wort steht da, keine Zeile unter dem Rand', async ({ erzeuger, bytes, erwartet }) => {
		const seiten = await platzierungenAllerSeiten(await bytes());
		// Nur, was auf dem Blatt steht: Unter der Kante gezeichneter Text liegt in der Datei, aber niemand sieht ihn.
		const da = oft(seiten.flat().filter((p) => p.y > 0).flatMap((p) => p.text.split(/[\s,:]+/)));
		const verloren = [...oft(erwartet)].filter(([w, n]) => (da.get(w) ?? 0) < n).map(([w]) => w);
		expect(verloren).toEqual([]);

		const rand = RAENDER[erzeuger] ?? RAND;
		const darunter = seiten.flat().filter((p) => p.y < rand && !FUSS.test(p.text));
		expect(darunter.map((p) => `${Math.round(p.y)}: ${p.text}`)).toEqual([]);
		expect(seiten.flatMap(ueberdeckte)).toEqual([]);
	});

	it('Folgeseiten von Zugangskarte und Vollmacht nennen die Partei; die Teile gehören zur richtigen', async () => {
		const [blattKarte] = (await platzierungenAllerSeiten(await erzeugeZugangskarte(kartenrahmen, karte))).slice(-1);
		expect(blattKarte[0].text).toContain('Zugangskarte · Erfundene Partei');

		const rahmen = { gemeinschaftName: 'Erfundenweg 7', datum: '2026-09-15', uhrzeit: '19:00', ort: 'Saal', stufe: 'erste' as const };
		const teile = await vollmachtsformulareEinzeln(rahmen, [
			{ name: 'Erste Partei', einheiten: ['Attika'] },
			{ name: 'Grosse Partei', einheiten: EINHEITEN },
			{ name: 'Letzte Partei', einheiten: ['Keller'] }
		]);
		const gelesen = await Promise.all(teile.map(platzierungenAllerSeiten));
		expect(gelesen.map((s) => s.length)).toEqual([1, 2, 1]);
		for (const [i, name] of ['Erste Partei', 'Grosse Partei', 'Letzte Partei'].entries()) {
			for (const seite of gelesen[i]) expect(seite.map((p) => p.text).join(' ')).toContain(name);
		}
	});

	it('Zugangskarte: der Übergang auf die zweite Seite verliert nichts', async () => {
		const rechteck = vi.spyOn(PDFPage.prototype, 'drawRectangle');
		for (let n = 7; n <= 34; n += 3) {
			const einheiten = karte.einheiten.slice(0, n);
			rechteck.mockClear();
			const seiten = await platzierungenAllerSeiten(await erzeugeZugangskarte(kartenrahmen, { ...karte, einheiten }));
			const zeilen = seiten.flat().filter((p) => p.y >= mm(8)).map((p) => p.text);
			expect(zeilen.filter((t) => t.startsWith('Wohnung'))).toHaveLength(n);
			expect(zeilen.join(' ')).toContain('Bringen Sie sie zusammen mit.');
			expect(seiten.flatMap(ueberdeckte)).toEqual([]);
			// Der QR-Code besteht aus Rechtecken; auch sie bleiben auf dem Blatt.
			expect(rechteck.mock.calls.length).toBeGreaterThan(100);
			expect(Math.min(...rechteck.mock.calls.map(([r]) => r?.y ?? 0))).toBeGreaterThan(mm(8));
		}
		rechteck.mockRestore();
	});

	it('Zugangskarte: bis acht Einheiten bleibt es bei einer Seite', async () => {
		const seiten = async (n: number) =>
			(await platzierungenAllerSeiten(await erzeugeZugangskarte(kartenrahmen, { ...karte, einheiten: karte.einheiten.slice(0, n) }))).length;
		expect([await seiten(1), await seiten(8)]).toEqual([1, 1]);
	});

	it('Auswertung: Kopfstimmen und Wertquoten stehen in jeder Lage auf dem Blatt', async () => {
		for (const davor of [0, 2, 4, 5]) {
			const fuell = Array.from({ length: davor }, () => auswertungszeile());
			const zeilen = [5, 10, 20, 30, 40].map((n) =>
				auswertungszeile({ beschlusstext: Array.from({ length: n }, (_, i) => `Punkt ${i}`).join('\n') })
			);
			const seiten = await platzierungenAllerSeiten(await auswertung([...fuell, ...zeilen]));
			const sichtbar = seiten.flat().filter((p) => p.y >= RAND);
			expect(sichtbar.filter((p) => p.text.startsWith('Kopfstimmen:'))).toHaveLength(davor + 5);
			expect(sichtbar.filter((p) => p.text.startsWith('Wertquoten:'))).toHaveLength(davor + 5);
		}
	});
});

describe('Die Dauer des Setzens', () => {
	/** U+0301, ein Akzent ohne eigene Breite. */
	const AKZENT = '\u0301';

	it('misst nie mehr als eine Zeile am Stück, auch ohne Breite', () => {
		let laengste = 0;
		let aufwand = 0;
		const misst = (t: string) => {
			laengste = Math.max(laengste, t.length);
			aufwand += t.length;
			return t.replaceAll(AKZENT, '').length;
		};
		const eingabe = 'a'.repeat(80) + AKZENT.repeat(INHALT_HOECHSTENS - 80);
		const zeilen = umbrich(eingabe, 100, misst);
		expect(zeilen.join('')).toBe(eingabe);
		expect(Math.max(...zeilen.map((z) => z.length))).toBeLessThanOrEqual(400);
		expect(laengste).toBeLessThanOrEqual(400);
		expect(aufwand).toBeLessThan(10 * INHALT_HOECHSTENS);
	});

	it('misst in einem Absatz jedes Wort einmal, nicht die ganze Zeile neu', () => {
		const eingabe = Array.from({ length: 5_000 }, (_, i) => `w${i}`).join(' ');
		let aufwand = 0;
		umbrich(eingabe, 300, (t) => {
			aufwand += t.length;
			return t.length;
		});
		expect(aufwand).toBeLessThan(3 * eingabe.length);
	});

	it('hält 400 Zeichen je Zeile auch über mehrere Wörter ohne Breite', () => {
		const eingabe = Array.from({ length: 30 }, () => AKZENT.repeat(390)).join(' ');
		const zeilen = umbrich(eingabe, 100, (t) => t.replaceAll(AKZENT, '').length);
		expect(zeilen.join(' ')).toBe(eingabe);
		expect(Math.max(...zeilen.map((z) => z.length))).toBeLessThanOrEqual(400);
	});

	it('setzt den längsten Inhalt aus Akzenten in höchstens 400 Zeichen je Zeile', async () => {
		const eingabe = 'a' + AKZENT.repeat(INHALT_HOECHSTENS - 1);
		const beginn = performance.now();
		const seiten = await platzierungenAllerSeiten(await erzeugeProtokollPdf(eingabe, 'Fassung 1'));
		// Gemessen 0,1 s; der Abstand fängt einen belasteten Rechner auf.
		expect(performance.now() - beginn).toBeLessThan(3_000);
		const zeilen = seiten.flat().filter((p) => p.text.includes(AKZENT));
		expect(zeilen).toHaveLength(INHALT_HOECHSTENS / 400);
	});

	it('weist eine lange Folge von Akzenten am Eingang ab, gewöhnliche Schrift nicht', () => {
		const pruefe = (antragswortlaut: string) => () => pruefeAntragstexte({ titel: 'Fassade', antragswortlaut });
		expect(pruefe('a' + AKZENT.repeat(31))).toThrow('mehr als 30 Akzenten');
		expect(pruefe(('e' + AKZENT).repeat(2000))).not.toThrow();
		expect(pruefe('Việt Nam, Łódź, שָׁלוֹם'.normalize('NFD'))).not.toThrow();
	});

	it('gibt beim Protokoll zwischendurch Luft', async () => {
		let zuletzt = performance.now();
		let laengste = 0;
		const beginn = zuletzt;
		const takt = setInterval(() => {
			const jetzt = performance.now();
			laengste = Math.max(laengste, jetzt - zuletzt);
			zuletzt = jetzt;
		}, 1);
		await erzeugeProtokollPdf('x\n'.repeat(20_000), 'Fassung 1');
		clearInterval(takt);
		expect(laengste / (performance.now() - beginn)).toBeLessThan(0.3);
	}, 20_000);

	it('gibt bei einer Traktandenliste mit vielen langen Inhalten zwischendurch Luft', async () => {
		const umlaeufe = async (anzahl: number) => {
			const luft = vi.spyOn(globalThis, 'setImmediate');
			await liste('liste', Array.from({ length: anzahl }, (_, i) => knoten({ id: `t-${i}` })));
			const n = luft.mock.calls.length;
			luft.mockRestore();
			return n;
		};
		const eines = await umlaeufe(1);
		expect(eines).toBeGreaterThanOrEqual(1);
		expect(await umlaeufe(6)).toBeGreaterThanOrEqual(6 * eines);
	}, 20_000);

	it('gibt auch innerhalb eines einzigen langen Absatzes Luft', async () => {
		const luft = vi.spyOn(globalThis, 'setImmediate');
		const seiten = await platzierungenAllerSeiten(await erzeugeProtokollPdf(text('p', 50_000), 'Fassung 1'));
		const umlaeufe = luft.mock.calls.length;
		luft.mockRestore();
		const zeilen = seiten.flat().length - seiten.length;
		expect(zeilen).toBeGreaterThan(400);
		expect(umlaeufe).toBeGreaterThanOrEqual(Math.floor(zeilen / 100));
	});
});

describe('Der Spaltenkopf im Stimmnachweis', () => {
	it.each(['langer Beschlusstext, lange Namen, viele Stimmen', 'Wahl je Partei, ein sehr langer Name'])(
		'steht auf jeder Seite der Tabelle genau einmal: %s',
		async (was) => {
			const fall = FAELLE.find((f) => f.erzeuger === 'erzeugeStimmnachweis' && f.was === was)!;
			const seiten = (await platzierungenAllerSeiten(await fall.bytes())).map((s) => s.map((p) => p.text));
			const mitTabelle = seiten.filter((s) => s.some((t) => /^Partei ?\d+$|^n\d{4}/.test(t)));
			expect(mitTabelle.length).toBeGreaterThan(2);
			for (const s of mitTabelle) expect(s.filter((t) => t === 'Stimmpartei')).toHaveLength(1);
		}
	);
});
