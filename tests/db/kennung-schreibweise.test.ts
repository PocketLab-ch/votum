/**
 * Eine Kennung meint dasselbe, ob sie gross oder klein geschrieben ist.
 *
 * Die Adresse nimmt beide Schreibweisen an, die Datenbank führt sie klein. Der
 * Verlauf trägt den Gegenstand als Text; Schreiben, Lesen und Versiegeln halten
 * sich deshalb an die kleine Schreibweise. Sonst hinge der Umfang des
 * Abschlusspakets daran, wie jemand die Adresse eingibt.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung, schliesseVersammlung } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erstelleTraktandum, holeTraktanden, loescheTraktandum } from '#lib/server/traktanden.js';
import { holePaket, holeSiegel, versiegle } from '#lib/server/siegel.js';
import { holeBereiche, holeVorgaengeFuerProtokoll, leseVerlauf } from '#lib/server/verlaufsabfrage.js';
import { schreibeVerlauf } from '#lib/server/audit.js';
import { alsBetreiber } from '#lib/server/db.js';
import { params } from '../../src/params/index';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';
import { entpacke } from './zip';

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

beforeAll(async () => {
	betreiber = await pruefbetreiber('Schreibweise');
	benutzer = await pruefbenutzer(betreiber, 'schreibweise');
});
afterAll(verbindungenSchliessen);

/** Eine geschlossene Versammlung, aus der vor der Freigabe ein Traktandum entfernt wurde. */
async function geschlossen(name: string) {
	const g = await erstelleGemeinschaft(h(), {
		name, quotaDenominator: 1000, headCountMode: 'per_owner', parkingCountsAsHead: false, parentStwegId: null
	});
	const e = await erstelleEinheit(h(), {
		stwegId: g.id, kind: 'unit', label: 'Whg 1', quotas: { stamm: 1000 }, countsAsHead: true
	});
	const p = await erstelleEigentuemer(h(), {
		stwegId: g.id, kind: 'natural', displayName: 'Prüfpartei 1', isCommunity: false, representativeName: null
	});
	await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id, datum: '2026-10-13', uhrzeit: '19:00', ort: 'Prüfsaal',
		art: 'ordentlich', stufe: 'erste', betriebsart: 'einfach'
	});
	const t = await erstelleTraktandum(h(), {
		meetingId: v.id, titel: 'Wieder entfernt', art: 'kenntnisnahme', antragstellerart: 'bewirtschaftung'
	});
	await loescheTraktandum(h(), v.id, t.id);
	await gibVersammlungFrei(h(), v.id);
	await eroeffneVersammlung(h(), v.id);
	await schliesseVersammlung(h(), v.id);
	return v.id;
}

/** Was SvelteKit aus einem Adressteil als `params.id` übernimmt. */
function uebernommen(wert: string): unknown {
	const befund = params.kennung['~standard'].validate(wert) as { value?: unknown };
	return befund.value;
}

const arten = (zeilen: { art: string }[]) => zeilen.map((z) => z.art).sort();

describe('Die Schreibweise der Kennung', () => {
	it('gibt der Matcher klein weiter', () => {
		const klein = '0198c0de-0000-7000-8000-00000000abcd';
		expect(uebernommen(klein.toUpperCase())).toBe(klein);
		expect(uebernommen('neu')).toBeUndefined();
	});

	it('ändert nichts an Verlauf, Bereichen und Protokollvorgängen', async () => {
		const v = await geschlossen('Schreibweise Lesen');
		const klein = await leseVerlauf(betreiber, { versammlung: v });
		const gross = await leseVerlauf(betreiber, { versammlung: v.toUpperCase() });
		expect(arten(klein.zeilen)).toContain('agenda.item.removed');
		expect(arten(gross.zeilen)).toEqual(arten(klein.zeilen));
		expect((await leseVerlauf(betreiber, { gegenstand: v.toUpperCase() })).gesamt).toBe(
			(await leseVerlauf(betreiber, { gegenstand: v })).gesamt
		);
		expect(await holeBereiche(betreiber, { versammlung: v.toUpperCase() })).toEqual(
			await holeBereiche(betreiber, { versammlung: v })
		);
		expect(await holeVorgaengeFuerProtokoll(betreiber, v.toUpperCase())).toEqual(
			await holeVorgaengeFuerProtokoll(betreiber, v)
		);
	});

	it('schreibt den Gegenstand eines Eintrags klein', async () => {
		const v = await geschlossen('Schreibweise Schreiben');
		const [t] = await holeTraktanden(betreiber, v);
		await alsBetreiber(betreiber, (tx) =>
			schreibeVerlauf(tx, h(), [
				{ art: 'meeting.paused', gegenstandArt: 'meeting', gegenstandId: v.toUpperCase(), angaben: {} },
				{ art: 'agenda.item.updated', gegenstandArt: 'agenda_item', gegenstandId: t.knoten.id.toUpperCase(), angaben: {} }
			])
		);
		const zeilen = await admin<{ subject_id: string }[]>`
			SELECT subject_id FROM audit_entry WHERE operator_id = ${betreiber}
			   AND subject_id IS NOT NULL AND subject_id <> lower(subject_id)
		`;
		expect(zeilen).toHaveLength(0);
		expect(arten((await leseVerlauf(betreiber, { versammlung: v })).zeilen)).toEqual(
			expect.arrayContaining(['meeting.paused', 'agenda.item.updated'])
		);
	});

	it('versiegelt denselben Verlauf und nennt die Kennung klein', async () => {
		const v = await geschlossen('Schreibweise Siegel');
		const vorher = await leseVerlauf(betreiber, { versammlung: v });
		await versiegle(h(), v.toUpperCase(), '2026-10-13 22:00:00');
		const siegel = (await holeSiegel(betreiber, v))!;
		expect(JSON.parse(siegel.manifest).versammlung.kennung).toBe(v);
		const paket = entpacke((await holePaket(betreiber, v))!);
		const verlauf = JSON.parse(new TextDecoder().decode(paket.get('daten/verlauf.json')!)) as { art: string }[];
		expect(arten(verlauf)).toEqual(arten(vorher.zeilen));
	});
});
