/**
 * Papier und Freigabe sagen die Kopfzahl, die Votum zählt (Schritt 5, Auftrag
 * `.auftraege/erledigt/2026-12-01-votum-schritt5-papier.md`, Kriterien 1 bis 6, 10 und 12). Wo es geht über die Routen, damit die
 * Verdrahtung mitgeprüft ist. Gemeinschaften und Namen sind erfunden.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { AKTUELLE_FASSUNG } from '#lib/rules/index.js';
import { koepfeAufPapier, VERGLEICH_ZAEHLT_PROTOKOLL } from '#lib/domain/auszaehlung.js';
import { EINSPRACHE_KNOTEN } from '#lib/domain/entscheidbaum.js';
import { EINBERUFUNGSZUSTAENDIGKEIT, HINWEIS_QUALIFIZIERT_JE_EIGENTUEMER, hinweisQualifiziertNoetig } from '#lib/domain/freigabe.js';
import { KOPF_VERGLEICH_ANDERS, zaehlweiseImKopf } from '#lib/domain/gemeinschaft.js';
import { LESARTEN_VORGABE } from '#lib/domain/lesarten.js';
import { kopfstimmenVorbehalt, VORBEHALT_EINSPRACHE, VORBEHALT_QUALIFIZIERT } from '#lib/domain/stimmkraft.js';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { erstelleVersammlung, holeVersammlung } from '#lib/server/versammlungen.js';
import { erhebeFreigabelage, gibVersammlungFrei, hinweisQualifiziert } from '#lib/server/freigabe.js';
import { erstelleTraktandum, setzeGewaehltesErfordernis } from '#lib/server/traktanden.js';
import { erzeugeKartensatz } from '#lib/server/kartensatz.js';
import { erzeugeZugangskarte, type Kartenrahmen } from '#lib/server/pdf/zugangskarte.js';
import { zaehlblattKoepfe, ZETTEL_GEHEIM } from '#lib/server/pdf/stimmzettel.js';
import { GET as stimmzettel } from '../../src/routes/versammlungen/[id=kennung]/stimmzettel.pdf/+server';
import { GET as unterschriftenliste } from '../../src/routes/versammlungen/[id=kennung]/unterschriftenliste.pdf/+server';
import { load as ladeFreigabe } from '../../src/routes/versammlungen/[id=kennung]/freigabe/+page.server';
import { load as ladeTag } from '../../src/routes/tage/[id=kennung]/freigeben/+page.server';
import { erstelleVersammlungstag, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import { PDFDocument } from 'pdf-lib';
import { platzierungenVonSeite, textVonSeite } from './pdftext';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;
const handelnder = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

beforeAll(async () => {
	betreiber = await pruefbetreiber('Kopfstimmen auf Papier');
	benutzer = await pruefbenutzer(betreiber, 'Prüflauf');
});
afterAll(verbindungenSchliessen);

type Einstellung = { headCountMode: 'per_owner' | 'per_unit'; qualifiedPerUnit?: boolean; gemeinschaftsart?: 'miteigentum' };

/** Erika Beispiel hat drei Wohnungen (je 100), zwei andere je eine (je 350): je Einheit 3 von 5, je Eigentümer 1 von 3. */
async function versammlung(
	name: string,
	e: Einstellung,
	{ bestand = [[100, 100, 100], [350], [350]], einsprache = false }: { bestand?: number[][]; einsprache?: boolean } = {}
) {
	const g = await erstelleGemeinschaft(handelnder(), {
		name,
		quotaDenominator: 1000,
		headCountMode: e.headCountMode,
		parkingCountsAsHead: false,
		headCountRuleSource: e.headCountMode === 'per_unit' ? 'Art. 99 Reglement (erfunden)' : undefined,
		parentStwegId: null,
		qualifiedPerUnit: e.qualifiedPerUnit,
		...(e.gemeinschaftsart ? { gemeinschaftsart: e.gemeinschaftsart } : {})
	});
	const parteien: string[] = [];
	for (const [nummer, quoten] of bestand.entries()) {
		const p = await erstelleEigentuemer(handelnder(), {
			stwegId: g.id,
			kind: 'natural',
			displayName: ['Erika Beispiel', 'Hans Probe', 'Ida Muster'][nummer],
			isCommunity: false,
			representativeName: null
		});
		parteien.push(p.id);
		for (const [i, quote] of quoten.entries()) {
			const u = await erstelleEinheit(handelnder(), {
				stwegId: g.id,
				kind: 'unit',
				label: `Whg ${nummer + 1}.${i + 1}`,
				quotas: { stamm: quote },
				countsAsHead: true
			});
			await ordneEigentumZu(handelnder(), u.id, p.id, '2020-01-01');
		}
	}
	const v = await erstelleVersammlung(handelnder(), {
		stwegId: g.id,
		datum: '2027-12-16',
		uhrzeit: '19:00',
		ort: 'Saal',
		art: 'ausserordentlich',
		anlass: 'Prüflauf',
		stufe: 'erste',
		betriebsart: 'gefuehrt'
	});
	const traktandum = async (titel: string, knoten: string | null, betroffeneParteiIds: string[] = []) => {
		const t = await erstelleTraktandum(handelnder(), {
			meetingId: v.id,
			parentId: null,
			titel,
			art: 'abstimmung',
			antragswortlaut: `${titel} wird beschlossen.`,
			antragstellerart: 'bewirtschaftung',
			betroffeneParteiIds
		},
		// Betroffene nimmt das Formular nur mit einem Mehr an, das sie kennt (Entscheid 0050).
		betroffeneParteiIds.length > 0 ? knoten : null);
		if (knoten) await setzeGewaehltesErfordernis(handelnder(), { meetingId: v.id, stwegId: g.id }, t.id, knoten, null);
	};
	await traktandum('Neue Heizung', 'k-verwaltung-wichtig');
	await traktandum('Jahresrechnung', 'k-verwaltung-gewoehnlich');
	await traktandum('Noch offen', null);
	await traktandum('Budget', 'k-verwaltung-gewoehnlich');
	if (einsprache) await traktandum('Einsprache gegen den Verkauf', EINSPRACHE_KNOTEN, [parteien[2]]);
	return { gemeinschaft: g.id, versammlung: v.id };
}

async function pdf(route: unknown, id: string): Promise<{ seiten: string[]; text: string }> {
	const antwort = await (route as (e: unknown) => Promise<Response>)({
		locals: { benutzer: { operatorId: betreiber, id: benutzer, displayName: 'Prüflauf' } },
		params: { id },
		request: new Request('https://votum.example/')
	});
	const bytes = new Uint8Array(await antwort.arrayBuffer());
	const anzahl = (await PDFDocument.load(bytes)).getPageCount();
	const seiten = await Promise.all(Array.from({ length: anzahl }, (_, i) => textVonSeite(bytes, i)));
	return { seiten, text: seiten.join(' ').replace(/\s+/g, ' ') };
}
async function papiere(
	name: string,
	e: Einstellung,
	opt: Parameters<typeof versammlung>[2] & { nachFreigabe?: (gemeinschaft: string) => Promise<unknown> } = {}
) {
	const { gemeinschaft, versammlung: id } = await versammlung(name, e, opt);
	await gibVersammlungFrei(handelnder(), id);
	if (opt.nachFreigabe) await opt.nachFreigabe(gemeinschaft);
	return { zettel: await pdf(stimmzettel, id), liste: await pdf(unterschriftenliste, id) };
}
const anzahl = (text: string, gesucht: string) => text.split(gesucht).length - 1;

const HAUS = { headCountMode: 'per_unit' as const, qualifiedPerUnit: false };
const erfordernis = (typ: 'einfaches_mehr' | 'qualifiziertes_mehr' | 'grenzfall', knotenId = 'k-x') => ({
	typ,
	knotenId,
	fassung: AKTUELLE_FASSUNG
});

describe('Welche Zahl gilt (koepfeAufPapier)', () => {
	it('am qualifizierten Mehr je Eigentümer nur ohne Häkchen und ab der Fassung 2026-12-16', () => {
		expect(koepfeAufPapier(erfordernis('qualifiziertes_mehr'), HAUS)).toBe('je_eigentuemer');
		expect(koepfeAufPapier(erfordernis('qualifiziertes_mehr'), { ...HAUS, qualifiedPerUnit: true })).toBe('gemeinschaft');
		expect(koepfeAufPapier({ ...erfordernis('qualifiziertes_mehr'), fassung: '2026-12-15' }, HAUS)).toBe('gemeinschaft');
		expect(koepfeAufPapier(erfordernis('einfaches_mehr'), HAUS)).toBe('gemeinschaft');
	});
	it('offenes Mehr und Ersatzzettel nennen beide, ausser mit Häkchen', () => {
		expect(koepfeAufPapier(null, HAUS)).toBe('offen');
		expect(koepfeAufPapier(erfordernis('grenzfall'), HAUS)).toBe('offen');
		expect(koepfeAufPapier(null, { ...HAUS, qualifiedPerUnit: true })).toBe('gemeinschaft');
	});
	it('an der Einsprache nach L3, auch mit Häkchen', () => {
		const e = erfordernis('einfaches_mehr', EINSPRACHE_KNOTEN);
		expect(koepfeAufPapier({ ...e, einspracheLesart: 'je_eigentuemer' }, { ...HAUS, qualifiedPerUnit: true })).toBe('je_eigentuemer');
		expect(koepfeAufPapier({ ...e, einspracheLesart: 'je_einheit' }, HAUS)).toBe('gemeinschaft');
	});
	it('in einer Gemeinschaft je Eigentümer gibt es nur eine Zahl', () => {
		for (const e of [null, erfordernis('qualifiziertes_mehr'), erfordernis('grenzfall')]) {
			expect(koepfeAufPapier(e, { headCountMode: 'per_owner' })).toBe('gemeinschaft');
		}
	});
});

describe('Stimmzettel und Zählblatt über die Route', () => {
	it('ohne Häkchen: 1 von 3 am qualifizierten, 3 von 5 am einfachen Mehr, beide wo offen und auf dem Ersatz', async () => {
		const { zettel } = await papiere('Zettel ohne Häkchen', { headCountMode: 'per_unit' });
		// Erika Beispiel: drei einfache Mehr (auch die Wahl der Stimmenzähler, die Votum anlegt), ein qualifiziertes, ein
		// offenes; ihre zwei Seiten haben acht Plätze, also drei Ersatzzettel.
		expect(anzahl(zettel.text, '1 Kopfstimme von 3 (je Eigentümer) · Wertquote 300 von 1000')).toBe(1);
		expect(anzahl(zettel.text, '3 Kopfstimmen von 5 · Wertquote 300 von 1000')).toBe(3);
		expect(anzahl(zettel.text, '3 Kopfstimmen von 5, beim qualifizierten Mehr nach dem Gesetz 1 von 3 · Wertquote 300 von 1000')).toBe(4);
		// Das Zählblatt ist die erste Seite.
		expect(anzahl(zettel.seiten[0].replace(/\s+/g, ' '), zaehlblattKoepfe(3, 5))).toBe(1);
		// Unter dem richtigen Traktandum, nicht unter dem offenen.
		expect(zettel.seiten[0].replace(/\s+/g, ' ')).toContain(`Neue Heizung ${zaehlblattKoepfe(3, 5)}`);
		expect(zettel.seiten[0]).toContain('5 Kopfstimmen');
	});
	it('auch wer je Einheit und je Eigentümer eine Stimme hat, sieht am offenen Mehr beide Gesamtzahlen', async () => {
		const { zettel } = await papiere('Zettel mit einer Einheit', { headCountMode: 'per_unit' });
		expect(zettel.text).toContain('1 Kopfstimme von 5, beim qualifizierten Mehr nach dem Gesetz 1 von 3 · Wertquote 350 von 1000');
	});
	it('wo beide Zahlen gleich sind, steht am offenen Mehr nur eine', async () => {
		const { zettel } = await papiere('Zettel gleich', { headCountMode: 'per_unit' }, { bestand: [[300], [350], [350]] });
		expect(zettel.text).toContain('1 Kopfstimme von 3 · Wertquote 300 von 1000');
		expect(zettel.text).not.toContain('beim qualifizierten Mehr');
	});
	it('die Einsprache nach L3 zählt auf dem Zettel je Eigentümer, auch mit Häkchen (Kriterium 1)', async () => {
		const { zettel } = await papiere('Zettel Einsprache', { headCountMode: 'per_unit', qualifiedPerUnit: true }, { einsprache: true });
		expect(anzahl(zettel.text, '1 Kopfstimme von 3 (je Eigentümer) · Wertquote 300 von 1000')).toBe(1);
		expect(zettel.seiten[0].replace(/\s+/g, ' ')).toContain(`Einsprache gegen den Verkauf ${zaehlblattKoepfe(3, 5)}`);
	});
	it('die Momentaufnahme gilt: Das Häkchen nach der Freigabe ändert kein Papier (AD-3)', async () => {
		const { zettel, liste } = await papiere('Papier eingefroren', { headCountMode: 'per_unit' }, {
			nachFreigabe: (g) => admin`UPDATE stweg SET qualified_per_unit = true WHERE id = ${g}`
		});
		expect(anzahl(zettel.text, '1 Kopfstimme von 3 (je Eigentümer) · Wertquote 300 von 1000')).toBe(1);
		expect(liste.text).toContain(VORBEHALT_QUALIFIZIERT);
	});
	it('mit Häkchen nennt jeder Zettel 3 von 5', async () => {
		const { zettel } = await papiere('Zettel mit Häkchen', { headCountMode: 'per_unit', qualifiedPerUnit: true });
		// Alle acht Plätze von Erika Beispiel, auch der offene und die drei Ersatzzettel (Featureprüfung, T-1).
		expect(anzahl(zettel.text, '3 Kopfstimmen von 5 · Wertquote 300 von 1000')).toBe(8);
		expect(zettel.text).not.toContain('je Eigentümer)');
		expect(zettel.text).not.toContain('beim qualifizierten Mehr');
		expect(zettel.seiten[0]).not.toContain('zählen die Köpfe je Eigentümer');
	});
	it('je Eigentümer bleibt die Zeile, wie sie war', async () => {
		const { zettel } = await papiere('Zettel je Eigentümer', { headCountMode: 'per_owner' });
		expect(zettel.text).toContain('1 Kopfstimme von 3 · Wertquote 300 von 1000');
		expect(zettel.text).not.toContain('(je Eigentümer)');
		expect(zettel.text).not.toContain('beim qualifizierten Mehr');
		expect(zettel.seiten[0]).not.toContain('zählen die Köpfe je Eigentümer');
		// Zeile an Zeile, nichts dazwischen (Featureprüfung, 6f).
		expect(zettel.seiten[0].replace(/\s+/g, ' ')).toMatch(/\d+ Neue Heizung \d+ /);
	});
});

describe('Die Zeile auf dem Zählblatt', () => {
	it('ohne «statt», wo die Summe gleich ist', () => {
		expect(zaehlblattKoepfe(3, 5)).toBe('Hier zählen die Köpfe je Eigentümer: insgesamt 3 Kopfstimmen statt 5.');
		expect(zaehlblattKoepfe(7, 7)).toBe('Hier zählen die Köpfe je Eigentümer: insgesamt 7 Kopfstimmen.');
	});
});

describe('Der Vorbehalt auf Karte und Liste', () => {
	it('nennt das qualifizierte Mehr ohne Häkchen, sonst die Einsprache, sonst nichts', () => {
		expect(kopfstimmenVorbehalt({ headCountMode: 'per_owner' }, false)).toBeNull();
		expect(kopfstimmenVorbehalt(HAUS, false)).toBe(VORBEHALT_QUALIFIZIERT);
		expect(kopfstimmenVorbehalt({ ...HAUS, qualifiedPerUnit: true }, false)).toBe(VORBEHALT_EINSPRACHE);
		expect(kopfstimmenVorbehalt({ ...HAUS, qualifiedPerUnit: true }, true)).toBeNull();
		// L3 aus der Momentaufnahme (Featureprüfung, T-2).
		const mitL3 = (L3: 'je_eigentuemer' | 'je_einheit') => ({ ...HAUS, qualifiedPerUnit: true, lesarten: { ...LESARTEN_VORGABE, L3 } });
		expect(kopfstimmenVorbehalt(mitL3('je_einheit'), false)).toBeNull();
		expect(kopfstimmenVorbehalt(mitL3('je_eigentuemer'), false)).toBe(VORBEHALT_EINSPRACHE);
	});
	it('steht auf der Unterschriftenliste nur, wo er zutrifft', async () => {
		const ohne = await papiere('Liste ohne Häkchen', { headCountMode: 'per_unit' });
		expect(ohne.liste.text).toContain(`Die Kopfstimmen gelten je Einheit. ${VORBEHALT_QUALIFIZIERT}`);
		const mit = await papiere('Liste mit Häkchen', { headCountMode: 'per_unit', qualifiedPerUnit: true });
		expect(mit.liste.text).toContain(`Die Kopfstimmen gelten je Einheit. ${VORBEHALT_EINSPRACHE}`);
		const miteigentum = await papiere('Liste Miteigentum', { headCountMode: 'per_unit', qualifiedPerUnit: true, gemeinschaftsart: 'miteigentum' });
		expect(miteigentum.liste.text).not.toContain('Die Kopfstimmen gelten');
		const je = await papiere('Liste je Eigentümer', { headCountMode: 'per_owner' });
		expect(je.liste.text).not.toContain('Die Kopfstimmen gelten');
		// Nichts zwischen Summe und Fuss (Featureprüfung, 6e).
		expect(je.liste.text).toMatch(/3 Kopfstimmen · 1000 Wertquoten (Seite 1 von 1|Die Unterschrift auf dieser Liste)/);
	});
	it('kommt mit dem Kartensatz auf die Karte', async () => {
		for (const [name, e, soll] of [
			['Karte ohne Häkchen', { headCountMode: 'per_unit' }, VORBEHALT_QUALIFIZIERT],
			['Karte mit Häkchen', { headCountMode: 'per_unit', qualifiedPerUnit: true }, VORBEHALT_EINSPRACHE],
			['Karte je Eigentümer', { headCountMode: 'per_owner' }, null],
			['Karte Miteigentum', { headCountMode: 'per_unit', qualifiedPerUnit: true, gemeinschaftsart: 'miteigentum' }, null]
		] as [string, Einstellung, string | null][]) {
			const { gemeinschaft, versammlung: id } = await versammlung(name, e);
			await gibVersammlungFrei(handelnder(), id);
			// Die Momentaufnahme gilt, nicht die Einstellung danach.
			if (soll === VORBEHALT_QUALIFIZIERT) await admin`UPDATE stweg SET qualified_per_unit = true WHERE id = ${gemeinschaft}`;
			expect((await erzeugeKartensatz(handelnder(), id, 'https://x.ch')).rahmen.vorbehalt, name).toBe(soll);
		}
	});
	it('steht auf der Zugangskarte, und die Karte wird nicht länger', async () => {
		const rahmen: Kartenrahmen = {
			gemeinschaftName: 'Prüfhaus',
			datum: '2027-12-16',
			uhrzeit: '19:00',
			ort: 'Saal',
			gesamtquote: 1000,
			zaehlweise: 'per_unit',
			betriebsart: 'gefuehrt'
		};
		const inhalt = {
			name: 'Erika Beispiel',
			ausgeuebtDurch: 'Erika Beispiel',
			istGemeinschaftlich: false,
			einheiten: [1, 2, 3].map((i) => ({ label: `Whg 1.${i}`, quote: 100, traegtKopfstimme: true })),
			kopfstimmen: 3,
			wertquote: 300,
			code: 'ABCDEFGHJKMNPQRSTWXY',
			link: 'https://x.ch/z/ABCDEFGHJKMNPQRSTWXY'
		};
		const mit = await erzeugeZugangskarte({ ...rahmen, vorbehalt: VORBEHALT_QUALIFIZIERT }, inhalt);
		expect((await textVonSeite(mit)).replace(/\s+/g, ' ')).toContain(VORBEHALT_QUALIFIZIERT);
		expect((await PDFDocument.load(mit)).getPageCount()).toBe(1);
		expect(await textVonSeite(await erzeugeZugangskarte(rahmen, inhalt))).not.toContain('je Eigentümer zählen');
		// Je Eigentümer bleibt der Satz wörtlich (Featureprüfung, 6d).
		expect((await textVonSeite(await erzeugeZugangskarte({ ...rahmen, zaehlweise: 'per_owner' }, inhalt))).replace(/\s+/g, ' ')).toContain(
			'Eine Kopfstimme je Eigentümer, unabhängig von der Zahl der Einheiten. Stimmt etwas davon nicht'
		);
		// Codeprüfung Schritt 5, N5: Die unterste Zeile liegt mit Vorbehalt nicht tiefer als ohne.
		const viele = {
			...inhalt,
			istGemeinschaftlich: true,
			einheiten: Array.from({ length: 8 }, (_, i) => ({ label: `Whg ${i}`, quote: 10, traegtKopfstimme: true })),
			auchIn: ['Prüfhaus Nord']
		};
		const unten = async (vorbehalt: string | null) =>
			Math.min(...(await platzierungenVonSeite(await erzeugeZugangskarte({ ...rahmen, vorbehalt }, viele))).map((z) => z.y));
		const ohneVorbehalt = await unten(null);
		for (const v of [VORBEHALT_QUALIFIZIERT, VORBEHALT_EINSPRACHE]) expect(await unten(v)).toBeGreaterThanOrEqual(ohneVorbehalt - 1);
	});
});

describe('Der Hinweis an der Freigabe', () => {
	it('steht genau bei qualifiziertem Mehr ohne Häkchen in einer Gemeinschaft je Einheit', async () => {
		for (const [name, e, soll] of [
			['Hinweis ja', { headCountMode: 'per_unit' }, true],
			['Hinweis nein, Häkchen', { headCountMode: 'per_unit', qualifiedPerUnit: true }, false],
			['Hinweis nein, je Eigentümer', { headCountMode: 'per_owner' }, false]
		] as [string, Einstellung, boolean][]) {
			const { versammlung: id } = await versammlung(name, e);
			const v = await holeVersammlung(betreiber, id);
			expect(await hinweisQualifiziert(betreiber, v!), name).toBe(soll);
			// Weder Hindernis noch «Auffällig», sonst stünde er im Verlauf (Featureprüfung, T-4).
			const { befund } = await erhebeFreigabelage(betreiber, id);
			const texte = [...befund.hindernisse, ...befund.hinweise].map((h) => h.text).join(' ');
			expect(texte, name).not.toContain('Gilt auch für das qualifizierte Mehr');
			expect(befund.moeglich, name).toBe(true);
		}
	});
	it('kommt auf beide Freigabeseiten, im Entwurf und nicht nach der Freigabe', async () => {
		const { gemeinschaft, versammlung: id } = await versammlung('Hinweis auf den Seiten', { headCountMode: 'per_unit' });
		const laden = (load: unknown, seite: string) =>
			(load as (e: unknown) => Promise<{ mitHinweisQualifiziert: boolean; zeilen: { mitHinweisQualifiziert: boolean; stwegId: string | null }[] }>)({
				locals: { benutzer: { operatorId: betreiber, id: benutzer, displayName: 'Prüflauf' } },
				params: { id: seite }
			});
		const tag = await erstelleVersammlungstag(handelnder(), {
			bezeichnung: 'Abend mit Hinweis',
			datum: '2027-12-16',
			uhrzeit: '19:00',
			ort: 'Saal',
			art: 'ausserordentlich',
			anlass: 'Prüflauf'
		});
		await nimmInTagAuf(handelnder(), tag.id, id, 0);
		const mitHaken = await versammlung('Ohne Hinweis auf dem Tag', { headCountMode: 'per_unit', qualifiedPerUnit: true });
		await nimmInTagAuf(handelnder(), tag.id, mitHaken.versammlung, 1);
		expect((await laden(ladeFreigabe, id)).mitHinweisQualifiziert).toBe(true);
		expect((await laden(ladeTag, tag.id)).zeilen).toMatchObject([
			{ mitHinweisQualifiziert: true, stwegId: gemeinschaft },
			{ mitHinweisQualifiziert: false }
		]);
		await gibVersammlungFrei(handelnder(), id);
		expect((await laden(ladeFreigabe, id)).mitHinweisQualifiziert).toBe(false);
		expect((await laden(ladeTag, tag.id)).zeilen[0].mitHinweisQualifiziert).toBe(false);
	});
	it('nicht bei zurückgezogenem Traktandum und nicht bei Kenntnisnahme', () => {
		const e = erfordernis('qualifiziertes_mehr') as never;
		expect(hinweisQualifiziertNoetig([{ art: 'abstimmung', erfordernis: e }], HAUS)).toBe(true);
		expect(hinweisQualifiziertNoetig([{ art: 'abstimmung', erfordernis: e, rueckzug: {} }], HAUS)).toBe(false);
		expect(hinweisQualifiziertNoetig([{ art: 'kenntnisnahme', erfordernis: e }], HAUS)).toBe(false);
		// Nur, wo wirklich je Eigentümer gezählt wird: nicht vor der Fassung 2026-12-16, nicht an der Einsprache (L3 geht vor).
		const alt = { ...erfordernis('qualifiziertes_mehr'), fassung: '2026-12-15' } as never;
		const einsprache = erfordernis('qualifiziertes_mehr', EINSPRACHE_KNOTEN) as never;
		for (const x of [alt, einsprache]) expect(hinweisQualifiziertNoetig([{ art: 'abstimmung', erfordernis: x }], HAUS)).toBe(false);
	});
	it('und der Freigabesatz stehen in beiden Seiten', () => {
		for (const [datei, hinweis] of [
			['src/routes/versammlungen/[id=kennung]/freigabe/+page.svelte', '{#if data.mitHinweisQualifiziert}'],
			['src/routes/tage/[id=kennung]/freigeben/+page.svelte', '{#each offen.filter((z) => z.mitHinweisQualifiziert) as z (z.id)}']
		]) {
			const text = readFileSync(datei, 'utf8');
			for (const s of [hinweis, '{HINWEIS_QUALIFIZIERT_JE_EIGENTUEMER}', '{EINBERUFUNGSZUSTAENDIGKEIT}']) expect(text, datei).toContain(s);
		}
	});
});

describe('Satzlängen der neuen Texte', () => {
	it('bleiben unter der Hausgrenze', () => {
		for (const t of [
			VORBEHALT_QUALIFIZIERT,
			VORBEHALT_EINSPRACHE,
			KOPF_VERGLEICH_ANDERS,
			HINWEIS_QUALIFIZIERT_JE_EIGENTUEMER,
			EINBERUFUNGSZUSTAENDIGKEIT,
			VERGLEICH_ZAEHLT_PROTOKOLL.je_eigentuemer,
			ZETTEL_GEHEIM
		]) {
			for (const satz of saetze(t)) expect(satz.length, satz).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		}
	});
	it('der Freigabesatz nennt neben dem Reglement auch den Beschluss', () => {
		expect(EINBERUFUNGSZUSTAENDIGKEIT).toContain('bestimmen weder Reglement noch ein Beschluss der Versammlung jemanden');
		expect(EINBERUFUNGSZUSTAENDIGKEIT).not.toContain('bestimmt das Reglement niemanden');
	});
});

describe('Der Protokollkopf nennt das anders zählende Vergleichsergebnis', () => {
	it('nur wo eines da ist, sonst zeichengleich; je Eigentümer nie', () => {
		const ohne = zaehlweiseImKopf('per_unit', false, 'Art. 14');
		expect(zaehlweiseImKopf('per_unit', false, 'Art. 14', false, false, true)).toBe(`${ohne} ${KOPF_VERGLEICH_ANDERS}`);
		expect(ohne).not.toContain(KOPF_VERGLEICH_ANDERS);
		expect(zaehlweiseImKopf('per_owner', false, null, false, false, true)).not.toContain(KOPF_VERGLEICH_ANDERS);
	});
});
