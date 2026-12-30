/**
 * Übergeordnete Gemeinschaft und Einstellungen: was die Datenbank hält und was
 * der Verlauf nennt.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bearbeiteGemeinschaft, erstelleGemeinschaft, holeGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung, schliesseVersammlung } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { leseVerlauf } from '#lib/server/verlaufsabfrage.js';
import type { GemeinschaftEingabe } from '#lib/domain/gemeinschaft.js';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';
import { halteSperre, warteAufWartende } from './rennen';

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

beforeAll(async () => {
	betreiber = await pruefbetreiber('Einstellungen');
	benutzer = await pruefbenutzer(betreiber, 'einstellungen');
});
afterAll(verbindungenSchliessen);

const angaben = (name: string, mehr: Partial<GemeinschaftEingabe> = {}): GemeinschaftEingabe => ({
	name, quotaDenominator: 1000, headCountMode: 'per_owner', parkingCountsAsHead: false, parentStwegId: null, ...mehr
});

describe('Zwei gleichzeitige Unterstellungen', () => {
	it('ergeben keinen Ring', async () => {
		const a = await erstelleGemeinschaft(h(), angaben('Anlage A'));
		const b = await erstelleGemeinschaft(h(), angaben('Anlage B'));
		// Beide Läufe halten vor dem Verlaufseintrag an: Die Zeilen sind dann geschrieben.
		const halt = await halteSperre((tx) => tx`SELECT 1 FROM app_user WHERE id = ${benutzer} FOR UPDATE`);
		const laeufe = [
			bearbeiteGemeinschaft(h(), a.id, angaben('Anlage A', { parentStwegId: b.id })),
			bearbeiteGemeinschaft(h(), b.id, angaben('Anlage B', { parentStwegId: a.id }))
		];
		await warteAufWartende(2);
		await halt.loesen();
		const e = await Promise.allSettled(laeufe);
		expect(e.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
		const eltern = [await holeGemeinschaft(betreiber, a.id), await holeGemeinschaft(betreiber, b.id)];
		expect(eltern.filter((x) => x!.parentStwegId !== null)).toHaveLength(1);
		const abgesagt = e.find((x) => x.status === 'rejected') as PromiseRejectedResult;
		expect(abgesagt.reason).toMatchObject({ name: expect.stringMatching(/^(FachlicherFehler|SchrankenFehler)$/) });
	});
});

describe('Eine geänderte Einstellung', () => {
	const VOLLMACHT: Partial<GemeinschaftEingabe> = {
		proxyLimit: 3, proxyLimitRuleSource: 'Art. 20 Reglement',
		proxyByAccess: true, proxyByAccessSource: 'Art. 26 Reglement'
	};

	async function versammlung(stwegId: string, datum: string) {
		const v = await erstelleVersammlung(h(), {
			stwegId, datum, uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich', stufe: 'erste', betriebsart: 'einfach'
		});
		return v.id;
	}

	it('steht mit vorher und nachher im Verlauf der Gemeinschaft', async () => {
		const g = await erstelleGemeinschaft(h(), angaben('Einstellung Spur'));
		await bearbeiteGemeinschaft(h(), g.id, angaben('Einstellung Spur', {
			...VOLLMACHT, tieBreak: 'vorsitz', tieBreakRuleSource: 'Art. 7 Reglement'
		}));
		const { zeilen } = await leseVerlauf(betreiber, { gegenstand: g.id, art: 'stweg.updated' });
		expect(zeilen).toHaveLength(1);
		expect(zeilen[0].angaben).toMatchObject({
			felder: {
				tieBreak: { vorher: 'keiner', nachher: 'vorsitz' },
				proxyLimit: { vorher: null, nachher: 3 },
				proxyByAccess: { vorher: false, nachher: true }
			}
		});
	});

	it('nennt nach der Freigabe auch die Versammlung, für die sie gilt', async () => {
		const g = await erstelleGemeinschaft(h(), angaben('Einstellung Paket'));
		const e = await erstelleEinheit(h(), {
			stwegId: g.id, kind: 'unit', label: 'Whg 1', quotas: { stamm: 1000 }, countsAsHead: true
		});
		const p = await erstelleEigentuemer(h(), {
			stwegId: g.id, kind: 'natural', displayName: 'Prüfpartei 1', isCommunity: false, representativeName: null
		});
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
		const zu = await versammlung(g.id, '2026-10-01');
		await gibVersammlungFrei(h(), zu);
		await eroeffneVersammlung(h(), zu);
		await schliesseVersammlung(h(), zu);
		const frei = await versammlung(g.id, '2026-10-13');
		await gibVersammlungFrei(h(), frei);
		const entwurf = await versammlung(g.id, '2026-11-13');

		await bearbeiteGemeinschaft(h(), g.id, angaben('Einstellung Paket', VOLLMACHT));

		const im = async (v: string) =>
			(await leseVerlauf(betreiber, { versammlung: v })).zeilen.filter((z) => z.art === 'meeting.proxy.settings.changed');
		expect((await im(frei)).map((z) => z.angaben)).toEqual([
			expect.objectContaining({
				felder: expect.objectContaining({
					proxyLimit: { vorher: null, nachher: 3 },
					proxyByAccess: { vorher: false, nachher: true }
				})
			})
		]);
		expect(await im(entwurf)).toHaveLength(0);
		expect(await im(zu)).toHaveLength(0);

		// Eine Änderung ohne Bezug zu den Vollmachten steht nur an der Gemeinschaft.
		await bearbeiteGemeinschaft(h(), g.id, angaben('Einstellung Paket neu', VOLLMACHT));
		expect(await im(frei)).toHaveLength(1);
	});

	it('unverändert gespeichert ergibt keinen Eintrag', async () => {
		const g = await erstelleGemeinschaft(h(), angaben('Einstellung gleich', { aiEnabled: true, aiDisabledFunctions: [] }));
		await bearbeiteGemeinschaft(h(), g.id, angaben('Einstellung gleich', {
			aiEnabled: true, strasse: '', plz: '', ort: '', proxyLimitRuleSource: '', tieBreakRuleSource: ''
		}));
		const [{ n }] = await admin<{ n: number }[]>`
			SELECT count(*)::int AS n FROM audit_entry WHERE subject_id = ${g.id} AND event_type = 'stweg.updated'
		`;
		expect(n).toBe(0);
	});
});
