/**
 * Was nach einer geheimen Abstimmung hinausgeht, und unter wessen Namen steht,
 * was eine bevollmächtigte Person tut (01.01.2027).
 *
 * Geprüft wird an den Ausgaben selbst: Wand, Telefon, Seitendaten, Protokoll,
 * Auswertung und Paket.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('$app/env', () => ({ building: false, browser: false, dev: true, version: 'test' }));

import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import {
	eroeffneVersammlung,
	erstelleVersammlung,
	schliesseVersammlung,
	stelleAufTraktandum
} from '#lib/server/versammlungen.js';
import { NUR_DIE_VERTRETENE } from '#lib/server/ausuebung.js';
import { stelleAbendzusammenstellungZusammen } from '#lib/server/gemeinsamesprotokoll.js';
import { erstelleVersammlungstag, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erstelleTraktandum, haltErfordernisAmTraktandumFest, nimmTraktandumAuf, stelleRueckkommensantrag } from '#lib/server/traktanden.js';
import {
	ABSTIMMUNG_UNGENANNT,
	ANDERE_ABSTIMMUNG_LEITUNG,
	erfasseSummen,
	gibStimmenAb,
	haltBeschlussVonHandFest,
	holeErgebnis,
	oeffneAbstimmung,
	schliesseAbstimmung
} from '#lib/server/abstimmung.js';
import { holeAuswertung } from '#lib/server/auswertung.js';
import { ermittleStand } from '#lib/server/versammlungsstand.js';
import { stelleEntwurfZusammen, verwaltungskennungenAus } from '#lib/server/protokoll.js';
import { holePaket, versiegle } from '#lib/server/siegel.js';
import { leseVerlauf } from '#lib/server/verlaufsabfrage.js';
import { trageBetroffeneEin } from '#lib/server/betroffene.js';
import { erklaereAusstand } from '#lib/server/ausstand.js';
import {
	bestaetigeAnwesenheit,
	erfasseListe,
	holeUebersicht,
	lasseDurchDritteEin,
	lehneAnmeldungAb,
	meldeTeilnahmeAn,
	zieheNachBestaetigung
} from '#lib/server/anwesenheit.js';
import {
	bestaetigeVollmacht,
	erfasseVollmacht,
	holeParteien,
	vermerkeVorlage,
	widerrufeVollmacht
} from '#lib/server/vollmacht.js';
import { erklaere, holeEmpfehlungen, setzeWeisungen } from '#lib/server/selbstvollmacht.js';
import { erzeugeZugaenge } from '#lib/server/zugaenge.js';
import {
	ZUGANGS_COOKIE,
	gibCodeAus,
	loeseCodeEin,
	loeseSitzungAuf,
	widerrufeSitzungen
} from '#lib/server/zugangssitzung.js';
import { waehleErfordernis, type Erfordernis } from '#lib/domain/entscheidbaum.js';
import { EREIGNISARTEN } from '#lib/domain/verlauf.js';
import type { VonHandEingabe } from '#lib/domain/vonhand.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import { actions as zugang, load as zugangLaden } from '../../src/routes/z/+page.server';
import { actions as abendleitung, load as abendLaden } from '../../src/routes/tage/[id=kennung]/leitung/+page.server';
import { actions as leitung, load as leitungLaden } from '../../src/routes/versammlungen/[id=kennung]/leitung/+page.server';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';
import { halteSperre, warteAufWartende } from './rennen';

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

const EINFACH: Erfordernis = {
	reglementsverhalten: 'vereinbart',
	fassung: '2026-11-11',
	juristischGegengelesen: false,
	astId: 'a-bau',
	knotenId: 'k-baulich-notwendig',
	typ: 'einfaches_mehr',
	titel: 'Einfaches Mehr',
	rechtsgrundlage: 'ZGB Art. 647c',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'keine',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenSchwelle: null,
	zustimmungBetroffenerNoetig: false,
	pfad: [{ frageId: 'f-1', frageText: 'Frage?', antwortId: 'a-1', antwortText: 'Antwort' }],
	quelle: 'hergeleitet'
};
const GEHEIM = { geheim: true, geheimBeschlossen: true };
const DRITTE = 'Ruth Kunz';
const EINWAND: VonHandEingabe = {
	ergebnis: 'abgelehnt',
	zahlen: { erfassung: 'summen', koepfe: { ja: 3, nein: 1, enthaltung: 0 }, quoten: { ja: 750, nein: 250, enthaltung: 0 } },
	grund: 'eingewendete_bestimmung',
	einwand: 'Reglement Art. vierzehn: drei Viertel (Prüflauf)',
	einfuehrung: 'Beilage zum Begründungsakt (Prüflauf)'
};
/** Ein Zahlenspiegel auf einem Blatt: «3 Ja», «3 ja». */
const ZAHLEN_IM_BLATT = /\d (Ja|ja|Nein|nein)\b/;

const NAMEN = ['Aebi', 'Bucher', 'Christen', 'Duss'] as const;
type Name = (typeof NAMEN)[number];

interface Wunsch {
	knoten?: string;
	/** Duss besitzt nur einen Abstellplatz und hat je Einheit keine Kopfstimme. */
	jeEinheit?: boolean;
	eroeffnen?: boolean;
	/** Das Haus gehört zu einem gemeinsamen Abend. */
	abend?: boolean;
}

async function lage(name: string, o: Wunsch = {}) {
	const g = await erstelleGemeinschaft(h(), {
		name,
		quotaDenominator: 1000,
		headCountMode: o.jeEinheit ? 'per_unit' : 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null,
		proxyByAccess: true,
		proxyByAccessSource: 'Art. 26 Reglement'
	} as never);
	for (const [i, wer] of NAMEN.entries()) {
		const nebenobjekt = o.jeEinheit === true && wer === 'Duss';
		const e = await erstelleEinheit(h(), {
			stwegId: g.id,
			kind: nebenobjekt ? 'parking' : 'unit',
			label: `Einheit ${i + 1}`,
			quotas: { stamm: 250 },
			countsAsHead: !nebenobjekt
		});
		const p = await erstelleEigentuemer(h(), {
			stwegId: g.id, kind: 'natural', displayName: wer, isCommunity: false, representativeName: null
		});
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
	}
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id, datum: '2028-03-01', uhrzeit: '19:00', ort: 'Prüfsaal',
		art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
	});
	const traktandum = async (titel: string, wortlaut: string) => {
		const t = await erstelleTraktandum(h(), {
			meetingId: v.id, titel, art: 'abstimmung', antragswortlaut: wortlaut, antragstellerart: 'bewirtschaftung'
		});
		const e = o.knoten ? waehleErfordernis(holeRegelwerk(), o.knoten).ergebnis : EINFACH;
		if (!e) throw new Error(`Knoten ${o.knoten} ohne Erfordernis`);
		await haltErfordernisAmTraktandumFest(h(), v.id, t.id, e);
		return t.id;
	};
	const t = await traktandum('Fassade', 'Die Fassade wird saniert.');
	const t2 = await traktandum('Hausordnung', 'Die Ruhezeit beginnt um 22 Uhr.');
	await gibVersammlungFrei(h(), v.id);
	const karten = await erzeugeZugaenge(h(), v.id);
	const moment = await holeParteien(betreiber, v.id);
	const p = Object.fromEntries(NAMEN.map((n) => [n, moment.find((m) => m.name === n)!])) as Record<
		Name, (typeof moment)[number]
	>;
	let tag = '';
	if (o.abend) {
		const a = await erstelleVersammlungstag(h(), {
			bezeichnung: `Abend ${name}`, datum: '2028-03-01', uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich'
		});
		tag = a.id;
		await nimmInTagAuf(h(), tag, v.id, 1);
	}
	if (o.eroeffnen !== false) await eroeffneVersammlung(h(), v.id);
	return {
		id: v.id, t, t2, p, tag,
		karte: async (n: Name) => {
			const e = await loeseCodeEin(karten.find((k) => k.partyId === p[n].parteiId)!.code);
			if (!e.merkmal) throw new Error(`Karte ${n}: ${e.ausgang}`);
			return e.merkmal;
		},
		ausgabecode: async (n: Name) => {
			const e = await loeseCodeEin((await gibCodeAus(h(), v.id, p[n].parteiId)).code);
			if (!e.merkmal) throw new Error(`Ausgabecode ${n}: ${e.ausgang}`);
			return e.merkmal;
		}
	};
}
type Lage = Awaited<ReturnType<typeof lage>>;

async function vollmacht(l: Lage, fuer: Name, an: Name) {
	const v = await erfasseVollmacht(h(), l.id, { vertreteneId: l.p[fuer].id, bevollmaechtigtId: l.p[an].id });
	await vermerkeVorlage(h(), l.id, v.id);
	return bestaetigeVollmacht(h(), l.id, v.id);
}

/** Lässt die dritte Person für `fuer` ein und gibt ihr Gerät zurück. */
async function dritte(l: Lage, fuer: Name) {
	await lasseDurchDritteEin(h(), l.id, {
		bevollmaechtigtName: DRITTE, vertritt: [l.p[fuer].id], nachweisVorgelegt: true
	});
	return l.ausgabecode(fuer);
}

type Wahl = 'yes' | 'no' | 'abstain';
async function stimmen(l: Lage, wahlen: Partial<Record<Name, Wahl>>) {
	await gibStimmenAb(
		h(), l.id,
		Object.entries(wahlen).map(([n, wahl]) => ({ parteiId: l.p[n as Name].parteiId, wahl: wahl as Wahl })),
		true, 'Prüflauf: von der Sitzungsleitung erfasst'
	);
}

const kekse = (merkmal: string) => ({
	get: (n: string) => (n === ZUGANGS_COOKIE ? merkmal : undefined),
	set: () => undefined,
	delete: () => undefined
});

/** Schickt ein Formular der Seite `/z` ab, wie es ein Gerät täte. */
async function amGeraet(
	aktion: 'stimmen' | 'veto' | 'weisungen' | 'widerrufen' | 'bevollmaechtigen',
	merkmal: string,
	felder: Record<string, string>
) {
	return (await zugang[aktion]({
		cookies: kekse(merkmal),
		request: new Request('http://pruefung.example/z', { method: 'POST', body: new URLSearchParams(felder) })
	} as never)) as { status?: number; gestimmt?: string; veto?: string; hinweis?: string; data?: { fehler?: { nachricht: string } } };
}

const telefonseite = (merkmal: string) =>
	zugangLaden({ cookies: kekse(merkmal), url: new URL('http://pruefung.example/z') } as never) as Promise<
		Record<string, never>
	>;

const anfrage = (id: string) =>
	({
		locals: { benutzer: { id: benutzer, operatorId: betreiber, username: 'pruefung', displayName: 'Prüflauf', role: 'admin' }, herkunft: null },
		params: { id },
		url: new URL('http://pruefung.example/abend')
	}) as never;

const entwurf = async (l: Lage) =>
	(await stelleEntwurfZusammen(betreiber, l.id, new Date().toISOString(), 'Prüflauf')).replace(/\s+/g, ' ');

async function paket(l: Lage) {
	await schliesseVersammlung(h(), l.id);
	await versiegle(h(), l.id, '2028-03-01 21:30:00');
	return leseDaten(l);
}

async function dateienVon(l: Lage) {
	const { entpacke } = await import('./zip');
	return entpacke((await holePaket(betreiber, l.id)) as Uint8Array);
}

/** Der Text des ersten Blatts im versiegelten Paket, dessen Pfad so beginnt. */
async function blattText(l: Lage, anfang: string) {
	const { platzierungenAllerSeiten } = await import('./pdftext');
	const [, blatt] = [...(await dateienVon(l))].find(([pfad]) => pfad.startsWith(anfang))!;
	return (await platzierungenAllerSeiten(blatt as Uint8Array)).flat().map((p) => p.text).join(' ').replace(/\s+/g, ' ');
}

const stimmnachweis = (l: Lage) => blattText(l, 'stimmnachweis/');

async function leseDaten(l: Lage) {
	const dateien = await dateienVon(l);
	return new Map(
		[...dateien].filter(([pfad]) => pfad.endsWith('.json')).map(([pfad, b]) => [pfad, new TextDecoder().decode(b as Uint8Array)])
	);
}

const verlauf = async (l: Lage, art: string) => (await leseVerlauf(betreiber, { versammlung: l.id, art: art as never })).zeilen;

beforeAll(async () => {
	betreiber = await pruefbetreiber('Geheim und Vertretung');
	benutzer = await pruefbenutzer(betreiber, 'geheimleitung');
});
afterAll(verbindungenSchliessen);

describe('Geheime Abstimmung: keine Zahlen in den Protokollen', () => {
	it('nennt, wer im Ausstand war, aber keine Bezugsgrösse', async () => {
		const l = await lage('Bezugsgrösse');
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		await erklaereAusstand(h(), l.id, l.t, l.p.Duss.parteiId, 'Prüflauf');
		await oeffneAbstimmung(h(), l.id, l.t, GEHEIM);
		await stimmen(l, { Aebi: 'yes', Bucher: 'yes', Christen: 'abstain' });
		await schliesseAbstimmung(h(), l.id);
		const text = await entwurf(l);
		expect(text).toContain('Im Ausstand: Duss, Wertquote 250');
		expect(text).not.toMatch(/umfasst die Bezugsgrösse|sind es \d+ statt/);
	});
});

describe('Beschluss von Hand nach einer geheimen Abstimmung', () => {
	async function geheimAngenommen(name: string) {
		const l = await lage(name);
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		await oeffneAbstimmung(h(), l.id, l.t, GEHEIM);
		await stimmen(l, { Aebi: 'yes', Bucher: 'yes', Christen: 'yes', Duss: 'no' });
		await schliesseAbstimmung(h(), l.id);
		return l;
	}

	it('zeigt Wand, Telefon, Auswertung und Protokoll nur das Ergebnis, der Leitung auch die Zahlen', async () => {
		const l = await geheimAngenommen('Einwand nach geheim');
		const { durchgang } = await haltBeschlussVonHandFest(h(), l.id, l.t, EINWAND);
		const stand = await ermittleStand(betreiber, l.id);
		const ergebnis = stand!.abstimmung!.ergebnis!;
		expect(ergebnis.satz).toContain('Abgelehnt');
		expect(ergebnis.satz).not.toMatch(/\d/);
		expect([ergebnis.koepfe.ja, ergebnis.koepfe.nein, ergebnis.quoten.ja, ergebnis.quoten.nein]).toEqual([0, 0, 0, 0]);

		const telefon = await telefonseite(await l.karte('Aebi'));
		expect(JSON.stringify(telefon.ergebnis)).toContain('Abgelehnt');
		expect(JSON.stringify([telefon.ergebnis, telefon.verlauf])).not.toMatch(/\d Ja|\d Nein/);

		const zeile = (await holeAuswertung(betreiber, l.id))!.zeilen.find((z) => z.durchgangId === durchgang.id)!;
		expect(zeile.satz).not.toMatch(/\d/);

		const text = await entwurf(l);
		expect(text).not.toMatch(/Kopfstimmen: \d|Wertquoten[^:]*: \d/);
		expect(text).toContain('Reglement Art. vierzehn');

		// Nur Summen: Auf Einzelstimmen im Stimmnachweis verweist das Protokoll nicht.
		expect(text).not.toContain('Stimmnachweisblatt');

		// Die Leitung sieht die Zahlen weiter.
		expect((await holeErgebnis(betreiber, l.id, durchgang.id)).auszaehlung!.koepfe.ja).toBe(3);

		await paket(l);
		const blatt = await stimmnachweis(l);
		expect(blatt).toContain('Kopfstimmen: 3 Ja, 1 Nein, 0 Enthaltung');
		expect(blatt).not.toContain('im Ergebnissatz oben');
		const pdf = await blattText(l, 'Auswertung.pdf');
		expect(pdf).toContain('Fassade');
		expect(pdf).not.toMatch(ZAHLEN_IM_BLATT);
	});

	it('bei einer geheimen Handzählung stehen die Summen auf dem vertraulichen Blatt', async () => {
		const l = await lage('Geheime Handzählung');
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		await oeffneAbstimmung(h(), l.id, l.t, GEHEIM);
		await erfasseSummen(h(), l.id, { ja: 3, nein: 1, enthaltung: 0, vermerk: 'Zettel ohne Namen' } as never);
		await schliesseAbstimmung(h(), l.id);
		expect(await entwurf(l)).not.toContain('Stimmnachweisblatt');
		await paket(l);
		const blatt = await stimmnachweis(l);
		expect(blatt).toContain('Kopfstimmen: 3 Ja, 1 Nein, 0 Enthaltung');
		expect(blatt).not.toContain('im Ergebnissatz oben');
	});

	it('legt die Wahl je Partei in die vertrauliche Datei', async () => {
		const l = await geheimAngenommen('Einwand je Partei');
		await haltBeschlussVonHandFest(h(), l.id, l.t, {
			...EINWAND,
			zahlen: {
				erfassung: 'parteien',
				stimmen: NAMEN.map((n) => ({ parteiId: l.p[n].parteiId, wahl: n === 'Duss' ? 'no' : 'yes' }))
			}
		});
		const dateien = await paket(l);
		for (const [pfad, inhalt] of dateien) {
			if (pfad.startsWith('daten/geheime-')) continue;
			expect(inhalt, pfad).not.toMatch(/"wahl":\s*"(yes|no|abstain)"/);
		}
		const geheim = JSON.parse(dateien.get('daten/geheime-stimmen.json')!) as { vonHand: { stimmen: unknown[] } | null }[];
		expect(geheim.find((g) => g.vonHand)?.vonHand?.stimmen).toHaveLength(4);
		const blatt = await stimmnachweis(l);
		expect(blatt).toContain('Die Wahl je Partei');
		expect(blatt).toMatch(/Duss Nein|Nein Duss/);
		expect(await entwurf(l)).toContain('Stimmnachweisblatt');
	});
});

describe('Geheime Abstimmung: die übrigen Blätter und der gemeinsame Abend', () => {
	async function abstimmen(l: Lage, geheim: boolean) {
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		await oeffneAbstimmung(h(), l.id, l.t, geheim ? GEHEIM : {});
		await stimmen(l, { Aebi: 'yes', Bucher: 'yes', Christen: 'yes', Duss: 'no' });
		await schliesseAbstimmung(h(), l.id);
	}

	it('die Auswertung als PDF und das Telefon nennen keine Zahlen', async () => {
		for (const geheim of [true, false]) {
			const l = await lage(`Auswertungsblatt ${geheim}`);
			await abstimmen(l, geheim);
			const telefon = await telefonseite(await l.karte('Aebi'));
			expect(JSON.stringify(telefon.ergebnis)).toContain(geheim ? 'Geheim abgestimmt' : '3 Ja');
			if (geheim) expect(JSON.stringify([telefon.ergebnis, telefon.verlauf])).not.toMatch(/\d Ja|\d Nein/);
			await paket(l);
			// Gegenhälfte: Die offene Abstimmung trägt sie.
			expect(ZAHLEN_IM_BLATT.test(await blattText(l, 'Auswertung.pdf'))).toBe(!geheim);
		}
	});

	it('das gemeinsame Protokoll und die Leitungsseite des Abends nennen keine Zahlen und keine Namen dazu', async () => {
		const l = await lage('Abendprotokoll', { abend: true });
		await abstimmen(l, true);
		const text = async () =>
			JSON.stringify(await stelleAbendzusammenstellungZusammen(betreiber, l.tag, new Date().toISOString(), 'Prüflauf')).replace(/\s+/g, ' ');
		expect(await text()).toContain('Geheim abgestimmt');
		expect(await text()).not.toMatch(/\d Ja\b|\d Nein\b|\d von \d+ Kopfstimmen|Bezugsgrösse/);
		await haltBeschlussVonHandFest(h(), l.id, l.t, EINWAND);
		expect(await text()).toContain('Reglement Art. vierzehn');
		expect(await text()).not.toMatch(/\d Ja\b|\d Nein\b|\d von \d+ Kopfstimmen|Bezugsgrösse/);

		const seite = JSON.stringify(await abendLaden(anfrage(l.tag)));
		expect(seite).toContain('Abgelehnt');
		expect(seite).not.toMatch(/"ohneZustimmung"|"grund":"nein"|hat im Saal Nein gesagt/);
	});
});

describe('Geheime Abstimmung: keine Namen mit Stimmverhalten', () => {
	it('weder in den Seitendaten der Leitung noch in der Auswertung', async () => {
		const l = await lage('Seitendaten');
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		await oeffneAbstimmung(h(), l.id, l.t, GEHEIM);
		await stimmen(l, { Aebi: 'yes', Bucher: 'yes', Christen: 'yes', Duss: 'no' });
		await schliesseAbstimmung(h(), l.id);
		const seite = (await leitungLaden({
			locals: { benutzer: { id: benutzer, operatorId: betreiber, displayName: 'Prüflauf', role: 'chair' } },
			params: { id: l.id },
			depends: () => undefined,
			parent: async () => ({}),
			url: new URL(`http://pruefung.example/versammlungen/${l.id}/leitung`)
		} as never)) as { ergebnisse: { auszaehlung: { ohneZustimmung: unknown[]; koepfe: { ja: number } } }[] };
		const mit = seite.ergebnisse.filter((e) => e.auszaehlung);
		expect(mit).toHaveLength(1);
		expect(mit[0].auszaehlung.koepfe.ja).toBe(3);
		expect(JSON.stringify(mit[0].auszaehlung)).not.toContain('Duss');
	});

	it('nennt in der offenen Datei des Pakets keine Partei ohne Kopfstimme', async () => {
		const l = await lage('Ohne Kopfstimme', { jeEinheit: true });
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		const d = await oeffneAbstimmung(h(), l.id, l.t, GEHEIM);
		// Zwei zu eins angenommen; mit einem Kopf für Duss stünde es zwei zu zwei.
		await stimmen(l, { Aebi: 'yes', Bucher: 'yes', Christen: 'no', Duss: 'no' });
		await schliesseAbstimmung(h(), l.id);
		// Gegenhälfte: Die zweite Rechnung gibt es, und die Leitung sieht sie.
		expect((await holeErgebnis(betreiber, l.id, d.id)).auszaehlung!.ohneKopfstimme?.namenOhneKopfstimme).toEqual(['Duss']);
		const dateien = await paket(l);
		expect(dateien.get('daten/abstimmungen.json')).not.toMatch(/namenOhneKopfstimme/);
		expect(dateien.get('daten/geheime-stimmen.json')).toMatch(/namenOhneKopfstimme/);
	});

	it('zeigt der bevollmächtigten Person nicht, wie für die Vertretene schon gestimmt wurde', async () => {
		const l = await lage('Frühere Wahl');
		await vollmacht(l, 'Aebi', 'Bucher');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId, l.p.Duss.parteiId]);
		await stelleAufTraktandum(h(), l.id, l.t);
		const d = await oeffneAbstimmung(h(), l.id, l.t, GEHEIM);
		await stimmen(l, { Aebi: 'no' });
		const geraet = await l.karte('Bucher');
		type Block = { parteiId: string; bisher: Record<string, string>; schonGestimmt?: boolean };
		const block = async () =>
			((await telefonseite(geraet)).abstimmung as { parteien: Block[] }).parteien.find((p) => p.parteiId === l.p.Aebi.parteiId)!;
		expect(Object.values((await block()).bisher)).toEqual([]);
		expect((await block()).schonGestimmt).toBe(true);
		// Was dieses Gerät selbst abgab, sieht es weiter.
		await amGeraet('stimmen', geraet, { durchgang: d.id, [`wahl:${l.p.Aebi.parteiId}`]: 'yes' });
		expect(Object.values((await block()).bisher)).toEqual(['yes']);
	});

	it('auch nicht einer dritten Person an ihrem Gerät', async () => {
		const l = await lage('Frühere Wahl, dritte Person');
		const geraet = await dritte(l, 'Aebi');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		await stelleAufTraktandum(h(), l.id, l.t);
		const d = await oeffneAbstimmung(h(), l.id, l.t, GEHEIM);
		await stimmen(l, { Aebi: 'no' });
		const block = async () =>
			((await telefonseite(geraet)).abstimmung as { parteien: { bisher: Record<string, string>; schonGestimmt: boolean }[] }).parteien[0];
		const vorher = await block();
		expect(vorher.bisher).toEqual({});
		expect(vorher.schonGestimmt).toBe(true);
		await amGeraet('stimmen', geraet, { durchgang: d.id, wahl: 'yes' });
		expect(Object.values((await block()).bisher)).toEqual(['yes']);
	});
});

describe('Das Gerät einer dritten Person', () => {
	it('ändert keine Weisungen, erteilt nichts und nimmt nichts zurück', async () => {
		const l = await lage('Weisungen vom fremden Gerät');
		const v = await erklaere(betreiber, l.id, l.p.Aebi.parteiId, {
			bevollmaechtigtName: DRITTE, weisungen: [{ traktandumId: l.t, wahl: 'nein' }]
		}, null);
		await vermerkeVorlage(h(), l.id, v.id);
		await bestaetigeVollmacht(h(), l.id, v.id);
		const geraet = await l.ausgabecode('Aebi');
		const antwort = await amGeraet('weisungen', geraet, { [`weisung:${l.t}`]: 'ja' });
		expect(antwort.status).toBe(400);
		expect((await holeEmpfehlungen(betreiber, v.id)).map((e) => e.wahl)).toEqual(['nein']);
		expect((await telefonseite(geraet)).selbstvollmacht).toMatchObject({ erlaubt: false });
		// Die Eigentümerin selbst kann es mit ihrer Karte.
		await widerrufeSitzungen(h(), l.id, l.p.Aebi.parteiId);
		expect((await amGeraet('weisungen', await l.karte('Aebi'), { [`weisung:${l.t}`]: 'ja' })).hinweis).toMatch(/gespeichert/);
	});

	it('nimmt vor der Eröffnung auch die Vollmacht nicht zurück und erteilt keine', async () => {
		const l = await lage('Zurücknehmen vom fremden Gerät', { eroeffnen: false });
		const v = await erklaere(betreiber, l.id, l.p.Aebi.parteiId, { bevollmaechtigtName: DRITTE }, null);
		await vermerkeVorlage(h(), l.id, v.id);
		await bestaetigeVollmacht(h(), l.id, v.id);
		const geraet = await l.ausgabecode('Aebi');
		for (const aktion of ['widerrufen', 'bevollmaechtigen'] as const) {
			expect((await amGeraet(aktion, geraet, { bevollmaechtigtName: 'Kurt Beispiel' })).data?.fehler?.nachricht, aktion).toBe(NUR_DIE_VERTRETENE);
		}
		await widerrufeSitzungen(h(), l.id, l.p.Aebi.parteiId);
		expect((await amGeraet('widerrufen', await l.karte('Aebi'), {})).hinweis).toMatch(/zurückgenommen/);
	});

	it('steht beim Entscheid als Betroffene mit Namen in Verlauf und Protokoll', async () => {
		const l = await lage('Entscheid durch Dritte', { knoten: 'k-nutzungsrecht-zuteilung' });
		const geraet = await dritte(l, 'Duss');
		await erfasseListe(h(), l.id, [l.p.Aebi.parteiId, l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		await stelleAufTraktandum(h(), l.id, l.t);
		await trageBetroffeneEin(h(), l.id, l.t, [l.p.Duss.parteiId]);
		await erklaereAusstand(h(), l.id, l.t, l.p.Duss.parteiId, 'Sie wird entschädigt.');
		const d = await oeffneAbstimmung(h(), l.id, l.t);
		expect((await amGeraet('veto', geraet, { durchgang: d.id, partei: l.p.Duss.parteiId, entscheid: 'ja' })).veto).toBe('ja');
		await stimmen(l, { Aebi: 'yes', Bucher: 'yes', Christen: 'yes' });
		await schliesseAbstimmung(h(), l.id);
		const [eintrag] = await verlauf(l, EREIGNISARTEN.vetoErfasst);
		expect(eintrag.angaben).toMatchObject({ partei: 'Duss', weg: 'durch ihre Vertretung', vertretung: DRITTE, erfasstDurch: DRITTE });
		const text = await entwurf(l);
		expect(text).toContain(`Duss (durch ihre Vertretung ${DRITTE}) zugestimmt`);
		expect(text).not.toContain('am eigenen Gerät');
	});

	it('steht an der Stimme, und die der Partei selbst nicht', async () => {
		const l = await lage('Stimme durch Dritte');
		const geraet = await dritte(l, 'Aebi');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		await stelleAufTraktandum(h(), l.id, l.t);
		const d = await oeffneAbstimmung(h(), l.id, l.t);
		await amGeraet('stimmen', geraet, { durchgang: d.id, wahl: 'yes' });
		await amGeraet('stimmen', await l.karte('Bucher'), { durchgang: d.id, wahl: 'yes' });
		const zeilen = await admin<{ name: string; cast_by_name: string | null }[]>`
			SELECT p.display_name AS name, v.cast_by_name FROM vote v JOIN snapshot_party p ON p.id = v.snapshot_party_id
			 WHERE v.round_id = ${d.id} ORDER BY 1`;
		expect(zeilen.map((z) => [z.name, z.cast_by_name])).toEqual([['Aebi', DRITTE], ['Bucher', null]]);
		await schliesseAbstimmung(h(), l.id);
		expect((await paket(l)).get('daten/stimmen.json')).toContain(DRITTE);
		expect(await stimmnachweis(l)).toContain(`mit Vollmacht abgegeben durch ${DRITTE}`);
	});
});

describe('Weisungen', () => {
	it('sind nach der Abstimmung fest, und der Verlauf nennt Traktandum und Wahl', async () => {
		const l = await lage('Erledigtes Traktandum');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId, l.p.Duss.parteiId]);
		const v = await erklaere(betreiber, l.id, l.p.Aebi.parteiId, {
			bevollmaechtigtName: DRITTE, weisungen: [{ traktandumId: l.t, wahl: 'ja' }]
		}, null);
		await stelleAufTraktandum(h(), l.id, l.t);
		await oeffneAbstimmung(h(), l.id, l.t);
		await stimmen(l, { Bucher: 'yes' });
		await schliesseAbstimmung(h(), l.id);
		await setzeWeisungen(betreiber, l.id, l.p.Aebi.parteiId, [
			{ traktandumId: l.t, wahl: 'nein' }, { traktandumId: l.t2, wahl: 'nein' }
		], null);
		expect(new Map((await holeEmpfehlungen(betreiber, v.id)).map((e) => [e.traktandumId, e.wahl]))).toEqual(
			new Map([[l.t, 'ja'], [l.t2, 'nein']])
		);
		const eintraege = await verlauf(l, EREIGNISARTEN.weisungenErteilt);
		expect(eintraege[0].angaben).toMatchObject({
			anzahl: 2, weisungen: [{ traktandum: 'Fassade', wahl: 'Ja' }, { traktandum: 'Hausordnung', wahl: 'Nein' }]
		});
	});

	it('sind wieder frei, sobald neu abgestimmt wird: nach einem Rückkommen und ohne Beschluss', async () => {
		const wahl = async (v: { id: string }) => (await holeEmpfehlungen(betreiber, v.id)).map((e) => e.wahl);
		const aufbau = async (name: string) => {
			const l = await lage(name);
			await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId, l.p.Duss.parteiId]);
			const v = await erklaere(betreiber, l.id, l.p.Aebi.parteiId, {
				bevollmaechtigtName: DRITTE, weisungen: [{ traktandumId: l.t, wahl: 'ja' }]
			}, null);
			await stelleAufTraktandum(h(), l.id, l.t);
			await oeffneAbstimmung(h(), l.id, l.t);
			await stimmen(l, { Bucher: 'yes', Christen: 'yes' });
			const d = await schliesseAbstimmung(h(), l.id);
			const weise = (w: string) => setzeWeisungen(betreiber, l.id, l.p.Aebi.parteiId, [{ traktandumId: l.t, wahl: w }], null);
			return { l, v, d, weise };
		};
		const r = await aufbau('Weisung nach Rückkommen');
		await r.weise('nein');
		expect(await wahl(r.v)).toEqual(['ja']);
		const antrag = await stelleRueckkommensantrag(h(), r.l.id, r.l.t);
		await stelleAufTraktandum(h(), r.l.id, antrag.id);
		await oeffneAbstimmung(h(), r.l.id, antrag.id);
		await stimmen(r.l, { Bucher: 'yes', Christen: 'yes', Duss: 'yes' });
		await schliesseAbstimmung(h(), r.l.id);
		await r.weise('nein');
		expect(await wahl(r.v)).toEqual(['nein']);

		// Ohne Beschluss: der festgeschriebene Grund genügt, wie ihn eine konsultative Abstimmung trägt.
		// Nach einem Widerspruch wird nicht mehr abgestimmt, und die Weisung bleibt.
		for (const [grund, danach] of [['konsultativ', 'nein'], ['weggang', 'nein'], ['widerspruch', 'ja']] as const) {
			const k = await aufbau(`Weisung ohne Beschluss, ${grund}`);
			await admin.begin(async (tx) => {
				await tx`SET LOCAL session_replication_role = replica`;
				await tx`UPDATE voting_round SET result_json = jsonb_set(result_json, '{auszaehlung,keinBeschluss}', jsonb_build_object('grund', ${grund}::text)) WHERE id = ${k.d.id}`;
			});
			await k.weise('nein');
			expect(await wahl(k.v), grund).toEqual([danach]);
		}
	});

	it('bleiben fest, wenn nach einem Rückkommen ein anderer Antrag an die Stelle tritt', async () => {
		const l = await lage('Weisung und Folgeantrag');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId, l.p.Duss.parteiId]);
		const v = await erklaere(betreiber, l.id, l.p.Aebi.parteiId, {
			bevollmaechtigtName: DRITTE, weisungen: [{ traktandumId: l.t, wahl: 'ja' }]
		}, null);
		const beschliesse = async (traktandum: string) => {
			await stelleAufTraktandum(h(), l.id, traktandum);
			await oeffneAbstimmung(h(), l.id, traktandum);
			await stimmen(l, { Bucher: 'yes', Christen: 'yes', Duss: 'yes' });
			await schliesseAbstimmung(h(), l.id);
		};
		await beschliesse(l.t);
		await beschliesse((await stelleRueckkommensantrag(h(), l.id, l.t)).id);
		const f = await nimmTraktandumAuf(h(), {
			meetingId: l.id, parentId: l.t, titel: 'Nur die Wetterseite', art: 'abstimmung',
			antragswortlaut: 'Saniert wird nur die Wetterseite.', antragstellerart: 'bewirtschaftung', betroffeneParteiIds: []
		}, 'folgeantrag');
		await haltErfordernisAmTraktandumFest(h(), l.id, f.id, EINFACH);
		await beschliesse(f.id);
		const weise = async (w: string) => {
			await setzeWeisungen(betreiber, l.id, l.p.Aebi.parteiId, [{ traktandumId: l.t, wahl: w }, { traktandumId: f.id, wahl: w }], null);
			return new Map((await holeEmpfehlungen(betreiber, v.id)).map((e) => [e.traktandumId, e.wahl]));
		};
		expect(await weise('nein')).toEqual(new Map([[l.t, 'ja']]));
		// Ein weiteres Rückkommen macht beide wieder frei: Über beide lässt sich neu abstimmen.
		await beschliesse((await stelleRueckkommensantrag(h(), l.id, l.t)).id);
		expect(await weise('nein')).toEqual(new Map([[l.t, 'nein'], [f.id, 'nein']]));
	});

	it('bleiben zu einem Folgeantrag fest, der vor dem Grundantrag entschieden wurde', async () => {
		// Nach dem Rückkommen auf den Grundantrag wird über diesen Folgeantrag nicht neu abgestimmt.
		const l = await lage('Folgeantrag zuerst');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId, l.p.Duss.parteiId]);
		const f = await nimmTraktandumAuf(h(), {
			meetingId: l.id, parentId: l.t, titel: 'Nur die Wetterseite', art: 'abstimmung',
			antragswortlaut: 'Saniert wird nur die Wetterseite.', antragstellerart: 'bewirtschaftung', betroffeneParteiIds: []
		}, 'folgeantrag');
		await haltErfordernisAmTraktandumFest(h(), l.id, f.id, EINFACH);
		const v = await erklaere(betreiber, l.id, l.p.Aebi.parteiId, {
			bevollmaechtigtName: DRITTE, weisungen: [{ traktandumId: l.t, wahl: 'ja' }, { traktandumId: f.id, wahl: 'ja' }]
		}, null);
		const stimmeAb = async (traktandum: string, wahl: Wahl) => {
			await stelleAufTraktandum(h(), l.id, traktandum);
			await oeffneAbstimmung(h(), l.id, traktandum);
			await stimmen(l, { Bucher: wahl, Christen: wahl, Duss: wahl });
			await schliesseAbstimmung(h(), l.id);
		};
		await stimmeAb(f.id, 'no');
		await stimmeAb(l.t, 'yes');
		await stimmeAb((await stelleRueckkommensantrag(h(), l.id, l.t)).id, 'yes');
		await setzeWeisungen(betreiber, l.id, l.p.Aebi.parteiId, [{ traktandumId: l.t, wahl: 'nein' }, { traktandumId: f.id, wahl: 'nein' }], null);
		expect(new Map((await holeEmpfehlungen(betreiber, v.id)).map((e) => [e.traktandumId, e.wahl]))).toEqual(
			new Map([[l.t, 'nein'], [f.id, 'ja']])
		);
	});

	it('zu einer geheimen Abstimmung stehen im Verlauf ohne Wahl', async () => {
		const l = await lage('Weisung geheim');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId, l.p.Duss.parteiId]);
		await erklaere(betreiber, l.id, l.p.Aebi.parteiId, {
			bevollmaechtigtName: DRITTE, weisungen: [{ traktandumId: l.t, wahl: 'ja' }]
		}, null);
		await stelleAufTraktandum(h(), l.id, l.t);
		await oeffneAbstimmung(h(), l.id, l.t, GEHEIM);
		await stimmen(l, { Bucher: 'yes' });
		await schliesseAbstimmung(h(), l.id);
		const [aufDerSeite] = await verlauf(l, EREIGNISARTEN.weisungenErteilt);
		expect(aufDerSeite.angaben).toMatchObject({ weisungen: [{ traktandum: 'Fassade', wahl: 'vertraulich, geheime Abstimmung' }] });
		const offen = (await paket(l)).get('daten/verlauf.json')!;
		const weisung = (JSON.parse(offen) as { art: string; angaben: unknown }[]).filter((z) => z.art === EREIGNISARTEN.weisungenErteilt);
		expect(weisung).toHaveLength(1);
		expect(JSON.stringify(weisung[0].angaben)).toContain('Fassade');
		expect(JSON.stringify(weisung[0].angaben)).not.toMatch(/"[Jj]a"/);
		const blatt = await blattText(l, 'Verlauf.pdf');
		expect(blatt).toMatch(/Wahl: vertraulich, geheime Abstimmung/);
		expect(blatt).not.toMatch(/Wahl: Ja/);
	});
});

describe('Eine Stimme gehört zur gezeigten Frage', () => {
	it('und landet nicht auf der nächsten, die inzwischen offen ist', async () => {
		const l = await lage('Nächste Frage');
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		const erste = await oeffneAbstimmung(h(), l.id, l.t);
		const geraet = await l.karte('Aebi');
		// Das Gerät hält nach dem Vergleich des Durchgangs beim Lesen der Vollmachten an.
		const sperre = await halteSperre((tx) => tx`LOCK TABLE proxy IN ACCESS EXCLUSIVE MODE`);
		const stimme = amGeraet('stimmen', geraet, { durchgang: erste.id, wahl: 'yes' });
		await warteAufWartende(1);
		await admin`UPDATE voting_round SET state = 'geschlossen', closed_at = now(), closed_by = ${benutzer}, attendance_json = '{}' WHERE id = ${erste.id}`;
		const [zweite] = await admin<{ id: string }[]>`
			INSERT INTO voting_round (operator_id, meeting_id, agenda_item_id, ordinal, state, opened_by, requirement_json)
			SELECT operator_id, meeting_id, ${l.t2}, 1, 'offen', opened_by, requirement_json FROM voting_round WHERE id = ${erste.id}
			RETURNING id`;
		await sperre.loesen();
		expect((await stimme).status).toBe(400);
		const [{ n }] = await admin<{ n: number }[]>`SELECT count(*)::int AS n FROM vote WHERE round_id = ${zweite.id}`;
		expect(n).toBe(0);
	});

	it('auch nicht aus den Formularen der Leitung, weder einzeln noch als Summe', async () => {
		const l = await lage('Formular der Leitung');
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		const erste = await oeffneAbstimmung(h(), l.id, l.t);
		await schliesseAbstimmung(h(), l.id);
		await stelleAufTraktandum(h(), l.id, l.t2);
		const zweite = await oeffneAbstimmung(h(), l.id, l.t2);
		const sende = async (aktion: 'stellvertretend' | 'erfassen' | 'summen', durchgang: string) => {
			const felder: Record<string, string> = {
				durchgang, begruendung: 'Prüflauf: Telefon ausgefallen', partei: l.p.Aebi.parteiId, wahl: 'yes',
				[`wahl:${l.p.Aebi.parteiId}`]: 'yes', ja: '1', nein: '0', enthaltung: '0', vermerk: 'Prüflauf'
			};
			return (await leitung[aktion]({
				locals: { benutzer: { id: benutzer, operatorId: betreiber, displayName: 'Prüflauf', role: 'chair' } },
				params: { id: l.id },
				request: new Request('http://pruefung.example/', { method: 'POST', body: new URLSearchParams(felder) })
			} as never)) as { status?: number; data?: { fehler?: { nachricht: string } } };
		};
		for (const aktion of ['stellvertretend', 'erfassen', 'summen'] as const) {
			// Auch eine Seite ohne die Angabe, etwa eine vor dem Ausrollen geladene, erfasst nichts.
			expect((await sende(aktion, erste.id)).data?.fehler?.nachricht, aktion).toBe(ANDERE_ABSTIMMUNG_LEITUNG);
			expect((await sende(aktion, '')).data?.fehler?.nachricht, `${aktion}, ohne Angabe`).toBe(ABSTIMMUNG_UNGENANNT);
		}
		const [{ n }] = await admin<{ n: number }[]>`SELECT count(*)::int AS n FROM vote WHERE round_id = ${zweite.id}`;
		expect(n).toBe(0);
		// Gegenhälfte: Zur offenen Abstimmung geht es.
		expect(await sende('stellvertretend', zweite.id)).toMatchObject({ hinweis: expect.stringContaining('Stimme erfasst') });
	});
});

describe('Die Formulare der Abendleitung', () => {
	it('gelten ebenso nur für die gezeigte Abstimmung', async () => {
		const l = await lage('Formular am Abend', { abend: true });
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		const erste = await oeffneAbstimmung(h(), l.id, l.t);
		await schliesseAbstimmung(h(), l.id);
		await stelleAufTraktandum(h(), l.id, l.t2);
		const zweite = await oeffneAbstimmung(h(), l.id, l.t2);
		const sende = async (aktion: 'stellvertretend' | 'erfassen' | 'summen', durchgang: string) =>
			(await abendleitung[aktion]({
				...(anfrage(l.tag) as object),
				request: new Request('http://pruefung.example/', {
					method: 'POST',
					body: new URLSearchParams({
						versammlung: l.id, durchgang, begruendung: 'Prüflauf: Telefon ausgefallen', partei: l.p.Aebi.parteiId, wahl: 'yes',
						[`wahl:${l.p.Aebi.parteiId}`]: 'yes', ja: '1', nein: '0', enthaltung: '0', vermerk: 'Prüflauf'
					})
				})
			} as never)) as { data?: { fehler?: string }; hinweis?: string };
		for (const aktion of ['stellvertretend', 'erfassen', 'summen'] as const) {
			expect((await sende(aktion, erste.id)).data?.fehler, aktion).toBe(ANDERE_ABSTIMMUNG_LEITUNG);
			expect((await sende(aktion, '')).data?.fehler, `${aktion}, ohne Angabe`).toBe(ABSTIMMUNG_UNGENANNT);
		}
		expect((await sende('stellvertretend', zweite.id)).hinweis).toContain('Stimme erfasst');
	});
});

describe('Vertreten anwesend', () => {
	const stand = async (l: Lage, n: Name) =>
		(await holeUebersicht(betreiber, l.id))!.staende.find((s) => s.name === n)!;
	const ereignisse = async (l: Lage, n: Name) =>
		(
			await admin<{ kind: string }[]>`
				SELECT kind FROM attendance_event WHERE meeting_id = ${l.id} AND snapshot_party_id = ${l.p[n].id} ORDER BY occurred_at, id`
		).map((z) => z.kind);

	it('bleibt, wer sich im Augenblick des Einlasses der bevollmächtigten Person selbst anmeldet', async () => {
		const l = await lage('Anmeldung beim Einlass');
		await vollmacht(l, 'Aebi', 'Bucher');
		// Der Einlass ist begonnen und wartet an der Zeile der handelnden Person.
		const sperre = await halteSperre((tx) => tx`SELECT 1 FROM app_user WHERE id = ${benutzer} FOR UPDATE`);
		const einlass = bestaetigeAnwesenheit(h(), l.id, l.p.Bucher.parteiId, 'gescannt');
		await warteAufWartende(1);
		let fertig = false;
		const anmeldung = meldeTeilnahmeAn(betreiber, l.id, l.p.Aebi.parteiId).finally(() => (fertig = true));
		await warteAufWartende(2, () => fertig);
		await sperre.loesen();
		await Promise.all([einlass, anmeldung]);
		expect(await stand(l, 'Aebi')).toMatchObject({ zustand: 'anwesend', weg: 'vertretung' });
		// Nacheinander heisst: Die Anmeldung trifft eine Anwesende und schreibt nichts mehr.
		expect(await ereignisse(l, 'Aebi')).toEqual(['eingetroffen']);
	});

	it('bleibt auch, wer im Augenblick des Einlasses abgelehnt wird', async () => {
		const l = await lage('Ablehnung beim Einlass');
		await meldeTeilnahmeAn(betreiber, l.id, l.p.Aebi.parteiId);
		await vollmacht(l, 'Aebi', 'Bucher');
		const sperre = await halteSperre((tx) => tx`SELECT 1 FROM app_user WHERE id = ${benutzer} FOR UPDATE`);
		const einlass = bestaetigeAnwesenheit(h(), l.id, l.p.Bucher.parteiId, 'gescannt');
		await warteAufWartende(1);
		const ablehnung = lehneAnmeldungAb(h(), l.id, l.p.Aebi.parteiId, 'Prüflauf').catch((e: Error) => e);
		await warteAufWartende(2);
		await sperre.loesen();
		await Promise.all([einlass, ablehnung]);
		expect(await stand(l, 'Aebi')).toMatchObject({ zustand: 'anwesend', weg: 'vertretung' });
		expect(await ablehnung).toMatchObject({ kennung: 'nicht_wartend' });
		expect(await ereignisse(l, 'Aebi')).toEqual(['angemeldet', 'eingetroffen']);
	});

	it('wer eine Vollmacht hält, lässt sich nicht selbst vertreten', async () => {
		const l = await lage('Kette beim Erfassen');
		await vollmacht(l, 'Bucher', 'Aebi');
		await expect(
			erfasseVollmacht(h(), l.id, { vertreteneId: l.p.Aebi.id, bevollmaechtigtId: l.p.Christen.id })
		).rejects.toMatchObject({ kennung: 'vertritt_selbst' });
		// Am Telefon ohne Namen anderer.
		const meldung = await erklaere(betreiber, l.id, l.p.Aebi.parteiId, { bevollmaechtigtId: l.p.Christen.id }, null).catch((e: Error) => e.message);
		expect(meldung).toEqual(expect.any(String));
		expect(meldung).not.toMatch(/Bucher|Christen/);
	});

	it('zwei erfasste Vollmachten ergeben beim Bestätigen keine Kette, gleich welche zuerst', async () => {
		for (const zuerst of ['B an A', 'A an C'] as const) {
			const l = await lage(`Kette beim Bestätigen, ${zuerst}`);
			const erfasst = async (fuer: Name, an: Name) => {
				const v = await erfasseVollmacht(h(), l.id, { vertreteneId: l.p[fuer].id, bevollmaechtigtId: l.p[an].id });
				await vermerkeVorlage(h(), l.id, v.id);
				return v.id;
			};
			const ba = await erfasst('Bucher', 'Aebi');
			const ac = await erfasst('Aebi', 'Christen');
			const [eins, zwei] = zuerst === 'B an A' ? [ba, ac] : [ac, ba];
			await bestaetigeVollmacht(h(), l.id, eins);
			await expect(bestaetigeVollmacht(h(), l.id, zwei)).rejects.toMatchObject({
				kennung: zuerst === 'B an A' ? 'vertritt_selbst' : 'selbst_vertreten'
			});
		}
	});

	it('eine bestehende Kette lässt sich nicht bestätigen und macht niemanden anwesend', async () => {
		const l = await lage('Kette im Bestand');
		await bestaetigeAnwesenheit(h(), l.id, l.p.Christen.parteiId, 'gescannt');
		await vollmacht(l, 'Aebi', 'Christen');
		await zieheNachBestaetigung(h(), l.id, l.p.Christen.id);
		const [b] = await admin<{ id: string }[]>`
			INSERT INTO proxy (operator_id, meeting_id, represented_id, holder_id, declared_via, proof_shown, created_by, created_by_label)
			VALUES (${betreiber}, ${l.id}, ${l.p.Bucher.id}, ${l.p.Aebi.id}, 'leitung', true, ${benutzer}, 'Prüflauf') RETURNING id`;
		await expect(bestaetigeVollmacht(h(), l.id, b.id)).rejects.toMatchObject({ kennung: 'selbst_vertreten' });
		await admin`UPDATE proxy SET state = 'bestaetigt', confirmed_at = now(), confirmed_by = ${benutzer}, confirmed_by_label = 'Prüflauf' WHERE id = ${b.id}`;
		expect((await zieheNachBestaetigung(h(), l.id, l.p.Aebi.id)).mitgebracht).toEqual([]);
		expect((await stand(l, 'Bucher')).zustand).not.toBe('anwesend');
	});
});

describe('Einen Zugang beenden, während der Code eingelöst wird', () => {
	/**
	 * Das Einlösen hat die Sitzung angelegt und wartet am Zugang; das Beenden kommt dahinter.
	 * Wer nach dem Lösen zuerst drankommt, legt PostgreSQL nicht fest (das Einlösen hält die
	 * Zeile schon über den Fremdschlüssel). Gewinnt das Beenden, gilt der Code nicht mehr, und
	 * es gibt nichts zu prüfen; wiederholt wird, bis das Einlösen zuerst war.
	 */
	async function beimEinloesen(aufbau: (nr: number) => Promise<{ l: Lage; beenden: () => Promise<unknown> }>) {
		for (let nr = 1; nr <= 15; nr++) {
			const { l, beenden } = await aufbau(nr);
			const { code } = await gibCodeAus(h(), l.id, l.p.Aebi.parteiId);
			const sperre = await halteSperre((tx) => tx`
				SELECT 1 FROM meeting_access WHERE meeting_id = ${l.id} AND snapshot_party_id = ${l.p.Aebi.id} FOR NO KEY UPDATE`);
			const einloesen = loeseCodeEin(code);
			await warteAufWartende(1);
			const ende = beenden();
			await warteAufWartende(2);
			await sperre.loesen();
			await ende;
			const e = await einloesen;
			if (e.ausgang === 'neu') return (await loeseSitzungAuf(e.merkmal!)).gueltig;
		}
		throw new Error('Das Einlösen kam in fünfzehn Versuchen nie zuerst.');
	}

	it('beim Freigeben durch die Leitung bleibt kein Gerät angemeldet', async () => {
		const gueltig = await beimEinloesen(async (nr) => {
			const l = await lage(`Freigeben beim Einlösen ${nr}`);
			return { l, beenden: () => widerrufeSitzungen(h(), l.id, l.p.Aebi.parteiId) };
		});
		expect(gueltig).toBe(false);
	});

	it('beim Ende der Vollmacht einer dritten Person ebenso', async () => {
		const gueltig = await beimEinloesen(async (nr) => {
			const l = await lage(`Widerruf beim Einlösen ${nr}`);
			const v = await erfasseVollmacht(h(), l.id, { vertreteneId: l.p.Aebi.id, bevollmaechtigtName: DRITTE });
			await vermerkeVorlage(h(), l.id, v.id);
			await bestaetigeVollmacht(h(), l.id, v.id);
			return { l, beenden: () => widerrufeVollmacht(h(), l.id, v.id, 'Prüflauf') };
		});
		expect(gueltig).toBe(false);
	});
});

describe('Die Verwaltung im Protokoll', () => {
	it('Vollmachten der Verwaltung zählen ab der Bestätigung, auch nach ihrem Ende', () => {
		const v = (bevollmaechtigtName: string, bestaetigtAm: string | null) => ({ istVerwaltung: true, bevollmaechtigtName, bestaetigtAm });
		expect(verwaltungskennungenAus([v('Erfundene Verwaltung', null)]).size).toBe(0);
		expect(verwaltungskennungenAus([v('Erfundene Verwaltung', '2028-03-01T18:00:00.000Z')]).size).toBe(1);
	});
});
