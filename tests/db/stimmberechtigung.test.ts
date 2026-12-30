/**
 * Wer im Augenblick der Abgabe stimmen darf: Eintreffen, Vollmacht und Gerät
 * zusammen, über die Wege, die im Saal wirklich gegangen werden (`/z`, Einlass,
 * Vollmachtenseite).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('$app/env', () => ({ building: false, browser: false, dev: true, version: 'test' }));

import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung, stelleAufTraktandum } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erstelleTraktandum, haltErfordernisAmTraktandumFest } from '#lib/server/traktanden.js';
import { gibStimmenAb, oeffneAbstimmung, schliesseAbstimmung } from '#lib/server/abstimmung.js';
import { holeAuswertung } from '#lib/server/auswertung.js';
import { trageBetroffeneEin } from '#lib/server/betroffene.js';
import { erfasseVeto } from '#lib/server/veto.js';
import { DRITTGERAET_ABGEMELDET, listenfolgen, mitVertretung } from '#lib/server/einlassaktionen.js';
import { holeOderErzeugeSaalmerkmal, holeOffeneSaalmeldungen, meldeUeberSaal, ordneSaalmeldungZu } from '#lib/server/saaleinstieg.js';
import { erstelleVersammlungstag, lasseEin, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import { erstellePerson, verknuepfePartei } from '#lib/server/personen.js';
import { erklaereAusstand } from '#lib/server/ausstand.js';
import {
	bestaetigeAnwesenheit,
	erfasseListe,
	erfasseVerlassenDerVersammlung,
	holeUebersicht,
	lasseDurchDritteEin,
	lasseEinMitVertretungen,
	zieheNachBestaetigung
} from '#lib/server/anwesenheit.js';
import {
	bestaetigeVollmacht,
	erfasseVollmacht,
	holeParteien,
	holeVollmachten,
	vermerkeVorlage,
	widerrufeVollmacht
} from '#lib/server/vollmacht.js';
import { erklaere, widerrufeEigene } from '#lib/server/selbstvollmacht.js';
import { erzeugeZugaenge } from '#lib/server/zugaenge.js';
import { gibCodeAus, loeseCodeEin, loeseSitzungAuf } from '#lib/server/zugangssitzung.js';
import { vollmachtsschluessel } from '#lib/domain/vollmacht.js';
import { waehleErfordernis, type Erfordernis } from '#lib/domain/entscheidbaum.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import { actions as zugang } from '../../src/routes/z/+page.server';
import { actions as anwesenheitsseite } from '../../src/routes/versammlungen/[id=kennung]/anwesenheit/+page.server';
import { actions as abendvollmachten } from '../../src/routes/tage/[id=kennung]/vollmachten/+page.server';
import { actions as vollmachtenseite } from '../../src/routes/versammlungen/[id=kennung]/vollmachten/+page.server';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';
import { halteSperre, warteAufWartende } from './rennen';

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

const ERFORDERNIS: Erfordernis = {
	fassung: '2026-07-30',
	juristischGegengelesen: false,
	astId: 'a-verwaltung',
	knotenId: 'k-gewoehnliche-verwaltung',
	typ: 'einfaches_mehr',
	titel: 'Einfaches Mehr',
	rechtsgrundlage: 'ZGB Art. 712m Abs. 2',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'keine',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenSchwelle: null,
	zustimmungBetroffenerNoetig: false,
	pfad: [{ frageId: 'f-1', frageText: 'Frage?', antwortId: 'a-1', antwortText: 'Antwort' }],
	quelle: 'hergeleitet'
};

const NAMEN = ['Aebi', 'Bucher', 'Christen', 'Duss'] as const;
type Name = (typeof NAMEN)[number];

function erfordernis(knoten: string) {
	const e = waehleErfordernis(holeRegelwerk(), knoten).ergebnis;
	if (!e) throw new Error(`Knoten ${knoten} ohne Erfordernis`);
	return e;
}

async function lage(
	name: string,
	o: { knoten?: string; eroeffnen?: boolean; grenze?: number; ueberZugang?: boolean } = {}
) {
	const g = await erstelleGemeinschaft(h(), {
		name,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null,
		proxyLimit: o.grenze,
		proxyLimitRuleSource: o.grenze ? 'Art. 20 Reglement' : undefined,
		proxyByAccess: o.ueberZugang ?? false,
		proxyByAccessSource: o.ueberZugang ? 'Art. 26 Reglement' : undefined
	} as never);
	for (const [i, wer] of NAMEN.entries()) {
		const e = await erstelleEinheit(h(), {
			stwegId: g.id, kind: 'unit', label: `Whg ${i + 1}`, quotas: { stamm: 250 }, countsAsHead: true
		});
		const p = await erstelleEigentuemer(h(), {
			stwegId: g.id, kind: 'natural', displayName: wer, isCommunity: false, representativeName: null
		});
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
	}
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id, datum: '2027-03-01', uhrzeit: '19:00', ort: 'Prüfsaal',
		art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
	});
	const t = await erstelleTraktandum(h(), {
		meetingId: v.id, titel: 'Antrag', art: 'abstimmung',
		antragswortlaut: 'Der Antrag wird angenommen.', antragstellerart: 'bewirtschaftung'
	});
	await haltErfordernisAmTraktandumFest(h(), v.id, t.id, o.knoten ? erfordernis(o.knoten) : ERFORDERNIS);
	await gibVersammlungFrei(h(), v.id);
	const karten = await erzeugeZugaenge(h(), v.id);
	const moment = await holeParteien(betreiber, v.id);
	const p = Object.fromEntries(NAMEN.map((n) => [n, moment.find((m) => m.name === n)!])) as Record<
		Name, (typeof moment)[number]
	>;
	if (o.eroeffnen !== false) await eroeffneVersammlung(h(), v.id);
	const karte = async (n: Name) => {
		const e = await loeseCodeEin(karten.find((k) => k.partyId === p[n].parteiId)!.code);
		if (!e.merkmal) throw new Error(`Karte ${n}: ${e.ausgang}`);
		return e.merkmal;
	};
	const ausgabecode = async (n: Name) => {
		const e = await loeseCodeEin((await gibCodeAus(h(), v.id, p[n].parteiId)).code);
		if (!e.merkmal) throw new Error(`Ausgabecode ${n}: ${e.ausgang}`);
		return e.merkmal;
	};
	return { id: v.id, t: t.id, p, karte, ausgabecode };
}
type Lage = Awaited<ReturnType<typeof lage>>;

async function vollmacht(l: Lage, fuer: Name, an: Name | { dritte: string }) {
	const v = await erfasseVollmacht(h(), l.id, {
		vertreteneId: l.p[fuer].id,
		...(typeof an === 'string' ? { bevollmaechtigtId: l.p[an].id } : { bevollmaechtigtName: an.dritte })
	});
	await vermerkeVorlage(h(), l.id, v.id);
	return bestaetigeVollmacht(h(), l.id, v.id);
}

async function eroeffneRunde(l: Lage) {
	await stelleAufTraktandum(h(), l.id, l.t);
	return (await oeffneAbstimmung(h(), l.id, l.t)).id;
}

/** Schickt das Formular der Seite `/z` ab, wie es ein Gerät täte. */
async function amGeraet(aktion: 'stimmen' | 'veto', merkmal: string, felder: Record<string, string>) {
	const daten = new FormData();
	for (const [k, w] of Object.entries(felder)) daten.set(k, w);
	const cookies = { get: () => merkmal, set: () => undefined, delete: () => undefined };
	return (await zugang[aktion]({
		cookies,
		request: new Request('http://pruefung/z', { method: 'POST', body: daten })
	} as never)) as { status?: number; gestimmt?: string; veto?: string; data?: { fehler?: { nachricht: string } } };
}

const offene = async (l: Lage, n: Name) =>
	(await holeVollmachten(betreiber, l.id)).filter(
		(v) => v.vertreteneId === l.p[n].id && ['erfasst', 'bestaetigt'].includes(v.zustand)
	);

beforeAll(async () => {
	betreiber = await pruefbetreiber('Stimmberechtigung');
	benutzer = await pruefbenutzer(betreiber, 'stimmleitung');
});
afterAll(verbindungenSchliessen);

describe('Das eigene Eintreffen beendet die Vollmacht auf jedem Weg', () => {
	it('Häkchenliste, und die bevollmächtigte Person stimmt danach nicht mehr', async () => {
		const l = await lage('Liste');
		await vollmacht(l, 'Aebi', 'Bucher');
		await erfasseListe(h(), l.id, [l.p.Aebi.parteiId, l.p.Bucher.parteiId]);
		const runde = await eroeffneRunde(l);
		const antwort = await amGeraet('stimmen', await l.karte('Bucher'), {
			durchgang: runde, [`wahl:${l.p.Aebi.parteiId}`]: 'yes'
		});
		expect({ offen: (await offene(l, 'Aebi')).length, status: antwort.status }).toEqual({ offen: 0, status: 400 });
	});

	it('das erneute Absenden der Liste lässt die Vollmachten der Vertretenen stehen', async () => {
		// Die Liste zeigt Vertretene angekreuzt und schickt sie mit.
		const l = await lage('Liste erneut');
		await vollmacht(l, 'Aebi', 'Bucher');
		const erste = await erfasseListe(h(), l.id, [l.p.Bucher.parteiId]);
		expect(erste).toMatchObject({ erfasst: 1, mitgebracht: ['Aebi'], vollmachtBeendet: [] });
		const zweite = await erfasseListe(h(), l.id, [l.p.Aebi.parteiId, l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		expect(zweite).toMatchObject({ erfasst: 1, schonAnwesend: 2, vollmachtBeendet: [] });
		expect(await offene(l, 'Aebi')).toHaveLength(1);
	});

	it('ein Häkchen von vorhin zählt nicht als neues Eintreffen', async () => {
		// Die Liste lag offen, inzwischen ging Bucher und mit ihm die vertretene Aebi.
		const l = await lage('Liste veraltet');
		await vollmacht(l, 'Aebi', 'Bucher');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId]);
		await erfasseVerlassenDerVersammlung(h(), l.id, l.p.Bucher.parteiId, 'Prüflauf');
		const daten = new FormData();
		for (const n of ['Aebi', 'Bucher'] as const) daten.append('vorher', l.p[n].parteiId);
		for (const n of ['Aebi', 'Bucher', 'Christen'] as const) daten.append('partei', l.p[n].parteiId);
		await anwesenheitsseite.liste({
			locals: { benutzer: { id: benutzer, operatorId: betreiber, displayName: 'Prüflauf' } },
			params: { id: l.id },
			request: new Request('http://pruefung/', { method: 'POST', body: daten })
		} as never);
		expect((await holeUebersicht(betreiber, l.id))!.anwesendeParteiIds).toEqual([l.p.Christen.parteiId]);
		expect(await offene(l, 'Aebi')).toHaveLength(1);
	});

	it('ein neues Häkchen bei einer Partei, die inzwischen vertreten ist, wird gemeldet', async () => {
		const l = await lage('Liste überholt');
		await vollmacht(l, 'Aebi', 'Bucher');
		await bestaetigeAnwesenheit(h(), l.id, l.p.Bucher.parteiId, 'gescannt');
		const e = await erfasseListe(h(), l.id, [l.p.Aebi.parteiId]);
		expect(e).toMatchObject({ erfasst: 0, vollmachtBeendet: [], nurVertreten: ['Aebi'] });
		expect(listenfolgen(e)).toContain('die Vollmacht gilt weiter: Aebi');
	});

	it('Saalmeldung, mit Hinweis an die Leitung', async () => {
		const l = await lage('Saalmeldung');
		await vollmacht(l, 'Aebi', 'Bucher');
		await meldeUeberSaal(await holeOderErzeugeSaalmerkmal(betreiber, l.id), 'Aebi');
		const [meldung] = await holeOffeneSaalmeldungen(betreiber, l.id);
		const e = await ordneSaalmeldungZu(h(), l.id, meldung.id, l.p.Aebi.parteiId);
		expect(mitVertretung(e)).toContain('Die Vertretung durch Bucher ist damit beendet');
		expect(await offene(l, 'Aebi')).toHaveLength(0);
	});

	it('Einlass am gemeinsamen Abend, mit Hinweis an die Leitung', async () => {
		const l = await lage('Abend', { eroeffnen: false });
		const tag = await erstelleVersammlungstag(h(), {
			bezeichnung: 'Prüfabend', datum: '2027-03-01', uhrzeit: '19:00', ort: 'Prüfsaal'
		});
		await nimmInTagAuf(h(), tag.id, l.id, 0);
		const person = await erstellePerson(h(), { name: 'Aebi', email: 'aebi.e2e@pocketlab.ch' });
		await verknuepfePartei(h(), l.p.Aebi.parteiId, person.id);
		await eroeffneVersammlung(h(), l.id);
		await vollmacht(l, 'Aebi', { dritte: 'Ruth Kunz' });
		await l.ausgabecode('Aebi');
		const befund = await lasseEin(h(), tag.id, person.id);
		expect(befund.zeilen[0].folgen).toContain('Die Vertretung durch Ruth Kunz ist damit beendet');
		expect(befund.zeilen[0].folgen).toContain(DRITTGERAET_ABGEMELDET);
		expect(await offene(l, 'Aebi')).toHaveLength(0);
	});

	it('wer nach seiner Vertretung selbst eintrifft, stimmt am eigenen Gerät', async () => {
		const l = await lage('Nachzügler');
		await vollmacht(l, 'Aebi', 'Bucher');
		await bestaetigeAnwesenheit(h(), l.id, l.p.Bucher.parteiId, 'gescannt');
		await bestaetigeAnwesenheit(h(), l.id, l.p.Aebi.parteiId, 'gescannt');
		const runde = await eroeffneRunde(l);
		expect((await amGeraet('stimmen', await l.karte('Aebi'), { durchgang: runde, wahl: 'yes' })).gestimmt).toBe('yes');
	});

	it('auch, wenn Eintreffen und Vollmacht gleichzeitig erfasst werden', async () => {
		// Die Höchstzahl lässt den Einlass nach der Prüfung der Anwesenheit an der
		// Versammlungszeile warten; das Eintreffen selbst hält diese Sperre nicht auf.
		const l = await lage('Rennen', { grenze: 3 });
		const sperre = await halteSperre((tx) => tx`SELECT id FROM meeting WHERE id = ${l.id} FOR NO KEY UPDATE`);
		const einlass = lasseEinMitVertretungen(h(), l.id, l.p.Bucher.parteiId, {
			vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		}).catch((e: Error) => e);
		await warteAufWartende(1);
		const selbst = bestaetigeAnwesenheit(h(), l.id, l.p.Aebi.parteiId, 'gescannt').catch((e: Error) => e);
		await Promise.race([selbst, new Promise((r) => setTimeout(r, 1500))]);
		await sperre.loesen();
		await Promise.all([einlass, selbst]);
		expect((await holeUebersicht(betreiber, l.id))!.anzahlAnwesend).toBe(2);
		expect(await offene(l, 'Aebi')).toHaveLength(0);
	});
});

describe('Bestätigen ist kein Eintreffen', () => {
	it('die Vollmachtenseite macht niemanden anwesend, der nicht da ist', async () => {
		const l = await lage('Bestätigen');
		const v = await erfasseVollmacht(h(), l.id, { vertreteneId: l.p.Aebi.id, bevollmaechtigtId: l.p.Bucher.id });
		await vermerkeVorlage(h(), l.id, v.id);
		const daten = new FormData();
		daten.set('id', v.id);
		await vollmachtenseite.bestaetigen({
			locals: { benutzer: { id: benutzer, operatorId: betreiber, displayName: 'Prüflauf' } },
			params: { id: l.id },
			request: new Request('http://pruefung/', { method: 'POST', body: daten })
		} as never);
		expect((await holeUebersicht(betreiber, l.id))!.anzahlAnwesend).toBe(0);
	});
});

describe('Bestätigen mit der bevollmächtigten Person im Saal', () => {
	it('gemeinsamer Abend: zieht nach, und nur wenn die Person da ist', async () => {
		for (const da of [true, false]) {
			const l = await lage(`Abend bestätigen ${da}`);
			const tag = await erstelleVersammlungstag(h(), {
				bezeichnung: `Prüfabend ${da}`, datum: '2027-03-01', uhrzeit: '19:00', ort: 'Prüfsaal'
			});
			await nimmInTagAuf(h(), tag.id, l.id, 0);
			if (da) await bestaetigeAnwesenheit(h(), l.id, l.p.Bucher.parteiId, 'gescannt');
			const v = await erfasseVollmacht(h(), l.id, { vertreteneId: l.p.Aebi.id, bevollmaechtigtId: l.p.Bucher.id });
			await vermerkeVorlage(h(), l.id, v.id);
			const daten = new FormData();
			daten.set('id', v.id);
			daten.set('meeting', l.id);
			const antwort = (await abendvollmachten.bestaetigen({
				locals: { benutzer: { id: benutzer, operatorId: betreiber, displayName: 'Prüflauf' } },
				params: { id: tag.id },
				request: new Request('http://pruefung/', { method: 'POST', body: daten })
			} as never)) as { hinweis: string };
			expect(antwort.hinweis.includes('Aebi gilt damit als anwesend')).toBe(da);
			expect((await holeUebersicht(betreiber, l.id))!.anzahlAnwesend).toBe(da ? 2 : 0);
		}
	});

	it('zieht die Vertretene sofort nach', async () => {
		const l = await lage('Bestätigen im Saal');
		await bestaetigeAnwesenheit(h(), l.id, l.p.Bucher.parteiId, 'gescannt');
		await vollmacht(l, 'Aebi', 'Bucher');
		expect(await zieheNachBestaetigung(h(), l.id, l.p.Bucher.id)).toMatchObject({ mitgebracht: ['Aebi'] });
	});
});

describe('Wer vertreten wird, stimmt nicht daneben am eigenen Gerät', () => {
	it('die Karte der vertretenen Partei gibt keine Stimme ab', async () => {
		const l = await lage('Vertretene');
		await vollmacht(l, 'Aebi', 'Bucher');
		await bestaetigeAnwesenheit(h(), l.id, l.p.Bucher.parteiId, 'gescannt');
		const runde = await eroeffneRunde(l);
		expect((await amGeraet('stimmen', await l.karte('Aebi'), { durchgang: runde, wahl: 'no' })).status).toBe(400);
	});

	it('ebenso wenig einen Entscheid als Betroffene', async () => {
		const l = await lage('Betroffene', { knoten: 'k-nutzungsrecht-zuteilung' });
		await vollmacht(l, 'Duss', 'Bucher');
		await bestaetigeAnwesenheit(h(), l.id, l.p.Bucher.parteiId, 'gescannt');
		await stelleAufTraktandum(h(), l.id, l.t);
		await trageBetroffeneEin(h(), l.id, l.t, [l.p.Duss.parteiId]);
		await erklaereAusstand(h(), l.id, l.t, l.p.Duss.parteiId, 'Sie wird entschädigt.');
		const runde = (await oeffneAbstimmung(h(), l.id, l.t)).id;
		const antwort = await amGeraet('veto', await l.karte('Duss'), {
			durchgang: runde, partei: l.p.Duss.parteiId, entscheid: 'nein'
		});
		expect(antwort.status).toBe(400);
	});

	it('Sonderfall bleibt: die Drittperson stimmt mit dem Ausgabecode', async () => {
		const l = await lage('Drittperson');
		await lasseDurchDritteEin(h(), l.id, {
			bevollmaechtigtName: 'Ruth Kunz', vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		});
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		const runde = await eroeffneRunde(l);
		const geraet = await l.ausgabecode('Aebi');
		expect((await amGeraet('stimmen', geraet, { durchgang: runde, wahl: 'yes' })).gestimmt).toBe('yes');
	});

	it('Drittperson: die Karte zu Hause stimmt auch dann nicht', async () => {
		const l = await lage('Drittperson Karte');
		await lasseDurchDritteEin(h(), l.id, {
			bevollmaechtigtName: 'Ruth Kunz', vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		});
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		const runde = await eroeffneRunde(l);
		expect((await amGeraet('stimmen', await l.karte('Aebi'), { durchgang: runde, wahl: 'no' })).status).toBe(400);
	});

	it('Drittperson: ein Code von vor der Vollmacht gehört der Partei und stimmt nicht', async () => {
		const l = await lage('Früher Code');
		const frueher = await l.ausgabecode('Aebi');
		await lasseDurchDritteEin(h(), l.id, {
			bevollmaechtigtName: 'Ruth Kunz', vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		});
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		const runde = await eroeffneRunde(l);
		expect((await amGeraet('stimmen', frueher, { durchgang: runde, wahl: 'no' })).status).toBe(400);
	});

	it('Drittperson: ein vorher ausgegebener Code lässt sich nach dem Bestätigen nicht einlösen', async () => {
		const l = await lage('Offener Code');
		const a = await gibCodeAus(h(), l.id, l.p.Aebi.parteiId);
		expect(a.vertretenDurch).toBeNull();
		await lasseDurchDritteEin(h(), l.id, {
			bevollmaechtigtName: 'Ruth Kunz', vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		});
		expect((await loeseCodeEin(a.code)).gelungen).toBe(false);
		// Der nächste ist für die bevollmächtigte Person, und das steht am Code.
		expect((await gibCodeAus(h(), l.id, l.p.Aebi.parteiId)).vertretenDurch).toEqual({ name: 'Ruth Kunz', dritte: true, bestaetigt: true });
	});

	it('die bevollmächtigte Person stimmt nur, solange sie da ist', async () => {
		const l = await lage('Weggang');
		await vollmacht(l, 'Aebi', 'Bucher');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		const runde = await eroeffneRunde(l);
		const geraet = await l.karte('Bucher');
		const fuerAebi = { durchgang: runde, [`wahl:${l.p.Aebi.parteiId}`]: 'yes' };
		expect((await amGeraet('stimmen', geraet, fuerAebi)).gestimmt).toBe('yes');
		await erfasseVerlassenDerVersammlung(h(), l.id, l.p.Bucher.parteiId, 'Prüflauf');
		expect((await amGeraet('stimmen', geraet, fuerAebi)).status).toBe(400);
	});

	it('die Schreibstellen weisen auch ohne die Seite ab', async () => {
		const l = await lage('Schreibstelle', { knoten: 'k-nutzungsrecht-zuteilung' });
		await vollmacht(l, 'Duss', 'Bucher');
		await erfasseListe(h(), l.id, [l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		await stelleAufTraktandum(h(), l.id, l.t);
		await trageBetroffeneEin(h(), l.id, l.t, [l.p.Duss.parteiId]);
		await erklaereAusstand(h(), l.id, l.t, l.p.Duss.parteiId, 'Sie wird entschädigt.');
		await oeffneAbstimmung(h(), l.id, l.t);
		const veto = (ausgeuebtVonId: string | null) =>
			erfasseVeto(h(), l.id, l.t, l.p.Duss.parteiId, {
				entscheid: 'nein', weg: 'telefon', erfasstDurch: 'Prüflauf', ausgeuebtVonId
			});
		await expect(veto(null)).rejects.toMatchObject({ kennung: 'vertreten' });
		// Die Stimme an einer Partei ohne Ausstand, sonst wiese schon dieser ab.
		const s = await lage('Schreibstelle Stimme');
		await vollmacht(s, 'Aebi', 'Bucher');
		await erfasseListe(h(), s.id, [s.p.Bucher.parteiId, s.p.Christen.parteiId]);
		await eroeffneRunde(s);
		await expect(
			gibStimmenAb(h(), s.id, [{ parteiId: s.p.Aebi.parteiId, wahl: 'no' }], false)
		).rejects.toMatchObject({ kennung: 'vertreten' });
		expect((await veto(l.p.Bucher.id)).entscheid).toBe('nein');
	});

	it('Stimme und Veto-Entscheid verlangen, dass die vertretene Partei als anwesend gilt', async () => {
		// Bestätigt, aber nicht nachgezogen, etwa weil das Nachziehen nicht an die Reihe kam.
		const l = await lage('Nicht nachgezogen', { knoten: 'k-nutzungsrecht-zuteilung' });
		await erfasseListe(h(), l.id, [l.p.Aebi.parteiId, l.p.Bucher.parteiId, l.p.Christen.parteiId]);
		await vollmacht(l, 'Duss', 'Bucher');
		await stelleAufTraktandum(h(), l.id, l.t);
		await trageBetroffeneEin(h(), l.id, l.t, [l.p.Duss.parteiId]);
		await erklaereAusstand(h(), l.id, l.t, l.p.Duss.parteiId, 'Sie wird entschädigt.');
		await oeffneAbstimmung(h(), l.id, l.t);
		await expect(
			erfasseVeto(h(), l.id, l.t, l.p.Duss.parteiId, {
				entscheid: 'ja', weg: 'telefon', erfasstDurch: 'Prüflauf', ausgeuebtVonId: l.p.Bucher.id
			})
		).rejects.toMatchObject({ kennung: 'nicht_anwesend' });
		await expect(
			gibStimmenAb(h(), l.id, [{ parteiId: l.p.Duss.parteiId, wahl: 'yes', ausgeuebtVon: l.p.Bucher.id }], false)
		).rejects.toMatchObject({ kennung: 'nicht_anwesend' });
	});

	it('nach einem Widerruf der Leitung ist das Gerät der Drittperson abgemeldet, und sie liest es', async () => {
		const l = await lage('Drittperson Widerruf');
		await lasseDurchDritteEin(h(), l.id, {
			bevollmaechtigtName: 'Ruth Kunz', vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		});
		const geraet = await l.ausgabecode('Aebi');
		const [v] = await offene(l, 'Aebi');
		expect((await widerrufeVollmacht(h(), l.id, v.id, 'Prüflauf')).geraetAbgemeldet).toBe(true);
		expect((await loeseSitzungAuf(geraet)).gueltig).toBe(false);
	});

	it('mit der Vollmacht verfällt auch ein noch nicht eingelöster Code', async () => {
		const l = await lage('Offener Code am Ende');
		await lasseDurchDritteEin(h(), l.id, {
			bevollmaechtigtName: 'Ruth Kunz', vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		});
		const { code } = await gibCodeAus(h(), l.id, l.p.Aebi.parteiId);
		const e = await bestaetigeAnwesenheit(h(), l.id, l.p.Aebi.parteiId, 'gescannt');
		expect(e.geraetAbgemeldet).toBe(true);
		expect((await loeseCodeEin(code)).gelungen).toBe(false);
	});

	it('endet ihre Vollmacht, ist ihr Gerät abgemeldet', async () => {
		const l = await lage('Drittperson Ende');
		await lasseDurchDritteEin(h(), l.id, {
			bevollmaechtigtName: 'Ruth Kunz', vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		});
		const geraet = await l.ausgabecode('Aebi');
		await bestaetigeAnwesenheit(h(), l.id, l.p.Aebi.parteiId, 'gescannt');
		const befund = await loeseSitzungAuf(geraet);
		expect(befund.gueltig).toBe(false);
		expect(befund.grund).toContain('Die Vollmacht');
		await l.karte('Aebi');
	});
});

describe('Geheime Abstimmung mit Betroffenen', () => {
	it('die Auswertung sagt nicht, welche Betroffene Ja gestimmt hat', async () => {
		const l = await lage('Geheim betroffen', { knoten: 'k-wertquoten-aendern' });
		await erfasseListe(h(), l.id, NAMEN.map((n) => l.p[n].parteiId));
		await stelleAufTraktandum(h(), l.id, l.t);
		await trageBetroffeneEin(h(), l.id, l.t, [l.p.Aebi.parteiId, l.p.Bucher.parteiId]);
		await oeffneAbstimmung(h(), l.id, l.t, { geheim: true, geheimBeschlossen: true });
		await gibStimmenAb(
			h(), l.id,
			NAMEN.map((n) => ({ parteiId: l.p[n].parteiId, wahl: n === 'Bucher' ? ('no' as const) : ('yes' as const) })),
			true, 'Prüflauf: von der Sitzungsleitung erfasst'
		);
		await schliesseAbstimmung(h(), l.id);
		const a = (await holeAuswertung(betreiber, l.id))!.zeilen.find((z) => z.titel === 'Antrag')!.auszaehlung!;
		expect(a.betroffene.form).toBe('nachher');
		expect({ ja: a.betroffene.zugestimmt, andere: a.ohneZustimmung, hinweise: a.hinweise }).toEqual({
			ja: [], andere: [], hinweise: []
		});
	});
});

describe('Vollmachten über den persönlichen Zugang', () => {
	it('ein unbestätigtes Häkchen «Verwaltung» wandert nicht auf andere Vollmachten', async () => {
		const l = await lage('Häkchen', { ueberZugang: true });
		await vollmacht(l, 'Aebi', { dritte: 'Kurt Beispiel' });
		await erklaere(betreiber, l.id, l.p.Bucher.parteiId, { bevollmaechtigtName: 'Kurt Beispiel', istVerwaltung: true });
		await lasseDurchDritteEin(h(), l.id, {
			bevollmaechtigtName: 'Kurt Beispiel', vertritt: [l.p.Christen.id], nachweisVorgelegt: true
		});
		const bestaetigte = (await holeVollmachten(betreiber, l.id)).filter((v) => v.zustand === 'bestaetigt');
		expect(bestaetigte.map((v) => v.istVerwaltung)).toEqual([false, false]);
	});

	it('ohne Freischaltung nimmt der Zugang keine Vollmacht zurück', async () => {
		const l = await lage('Schalter', { eroeffnen: false });
		await vollmacht(l, 'Aebi', 'Bucher');
		await expect(widerrufeEigene(betreiber, l.id, l.p.Aebi.parteiId)).rejects.toMatchObject({ kennung: 'nicht_freigeschaltet' });
		expect(await offene(l, 'Aebi')).toHaveLength(1);
	});

	it('unsichtbare Zeichen im Namen ergeben keine zweite Person', async () => {
		for (const z of ['\u200b', '\u00ad', '\u2060', '\u200d']) {
			expect(vollmachtsschluessel(`Hans${z} Aebi`)).toBe(vollmachtsschluessel('Hans Aebi'));
		}
	});

	it('und sie zählen zur selben Höchstzahl', async () => {
		const l = await lage('Grenze', { grenze: 1 });
		await vollmacht(l, 'Aebi', { dritte: 'Kurt Beispiel' });
		await expect(vollmacht(l, 'Bucher', { dritte: 'Kurt Bei\u200bspiel' })).rejects.toThrow();
	});
});
