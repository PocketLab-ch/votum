/** Das Ende einer Nutzniessung vor oder an ihrem Beginn (S4-4): eine Absage in Worten statt der Schranke der Datenbank. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { beendeNutzniessung, erstelleNutzniessung } from '#lib/server/nutzniessung.js';
import { imKontext, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;
let einheit: string;

const handelnder = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

beforeAll(async () => {
	betreiber = await pruefbetreiber('Nutzniessung Ende');
	benutzer = await pruefbenutzer(betreiber, 'nutzniessungsende');
	const g = await erstelleGemeinschaft(handelnder(), {
		name: 'Nutzniessung Ende',
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null
	});
	const e = await erstelleEinheit(handelnder(), {
		stwegId: g.id,
		kind: 'unit',
		label: 'Whg 1',
		quotas: { stamm: 1000 },
		countsAsHead: true
	});
	const p = await erstelleEigentuemer(handelnder(), {
		stwegId: g.id,
		kind: 'natural',
		displayName: 'Erfundene Eigentümerin',
		isCommunity: false,
		representativeName: null
	});
	await ordneEigentumZu(handelnder(), e.id, p.id, '2020-01-01');
	einheit = e.id;
});

afterAll(verbindungenSchliessen);

async function stand(id: string): Promise<{ ende: string | null; beendet: number }> {
	const [z] = await imKontext(betreiber, (tx) => tx<{ ende: string | null }[]>`
		SELECT valid_to::text AS ende FROM usufruct WHERE id = ${id}
	`);
	const [v] = await imKontext(betreiber, (tx) => tx<{ n: number }[]>`
		SELECT count(*)::int AS n FROM audit_entry WHERE subject_id = ${einheit} AND event_type = 'usufruct.ended'
	`);
	return { ende: z.ende, beendet: v.n };
}

describe('beendeNutzniessung', () => {
	it.each(['2020-12-31', '2021-01-01'])('weist das Ende am %s mit einem Satz ab und schreibt nichts', async (per) => {
		const [{ id }] = await anlegen();
		const vorher = await stand(id);
		const absage = beendeNutzniessung(handelnder(), id, per);
		await expect(absage).rejects.toMatchObject({ kennung: 'ende_vor_beginn', feld: 'per' });
		await expect(absage).rejects.toThrow('Das Ende muss nach dem Beginn liegen. Diese Nutzniessung besteht seit dem 1. Januar 2021.');
		expect(await stand(id)).toEqual(vorher);
		await beendeNutzniessung(handelnder(), id, null);
	});

	it('nimmt den Tag nach dem Beginn an', async () => {
		const [{ id }] = await anlegen();
		expect((await beendeNutzniessung(handelnder(), id, '2021-01-02')).getilgt).toBe(false);
		expect((await stand(id)).ende).toBe('2021-01-02');
	});
});

async function anlegen(): Promise<{ id: string }[]> {
	await erstelleNutzniessung(handelnder(), {
		unitId: einheit,
		holderName: 'Erfundene Nutzniesserin',
		validFrom: '2021-01-01',
		hasAgreement: false,
		contractOnFile: true
	});
	return imKontext(betreiber, (tx) => tx<{ id: string }[]>`
		SELECT id::text AS id FROM usufruct WHERE unit_id = ${einheit} AND valid_to IS NULL
	`);
}
