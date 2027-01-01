/**
 * Der Abend nach der Eröffnung, die Fundstelle vorher und zwei Stimmen zugleich (30.12.2026).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung, stelleAufTraktandum } from '#lib/server/versammlungen.js';
import { erstelleVersammlungstag, nimmAusTag, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import {
	bearbeiteGeschaeft, erstelleGeschaeft, holeGemeinsameListe, loescheGeschaeft, setzeBeteiligte, setzeErfordernisAmGeschaeft,
	verschiebeGeschaeft, verschiebeInGeschaeft, zieheOrdnungNach
} from '#lib/server/geschaeft.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erstelleTraktandum, holeTraktanden, verschiebeTraktandum } from '#lib/server/traktanden.js';
import { bestaetigeAnwesenheit } from '#lib/server/anwesenheit.js';
import { gibStimmenAb, holeEigeneStimmen, oeffneAbstimmung, schliesseAbstimmung } from '#lib/server/abstimmung.js';
import {
	speichereAenderungsschranke, speichereEinberufungsfrist, speichereFondsgrenze, speichereZweitversammlungsfrist
} from '#lib/server/reglement.js';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';
import { halteSperre, warteAufWartende } from './rennen';

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });
beforeAll(async () => {
	betreiber = await pruefbetreiber('Reste Saal');
	benutzer = await pruefbenutzer(betreiber, 'reste-saal');
});
afterAll(verbindungenSchliessen);

async function haus(name: string) {
	const g = await erstelleGemeinschaft(h(), {
		name, quotaDenominator: 1000, headCountMode: 'per_owner', parkingCountsAsHead: false, parentStwegId: null
	});
	const parteien: string[] = [];
	for (const [i, quote] of [600, 400].entries()) {
		const e = await erstelleEinheit(h(), { stwegId: g.id, kind: 'unit', label: `Whg ${i + 1}`, quotas: { stamm: quote }, countsAsHead: true });
		const p = await erstelleEigentuemer(h(), { stwegId: g.id, kind: 'natural', displayName: `Prüfpartei ${i + 1}`, isCommunity: false, representativeName: null });
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id, datum: '2026-10-13', uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich', stufe: 'erste', betriebsart: 'einfach'
	});
	return { gemeinschaft: g.id, versammlung: v.id, parteien };
}
const tagAnlegen = async (name: string) =>
	(await erstelleVersammlungstag(h(), { bezeichnung: name, datum: '2026-10-13', uhrzeit: '19:00', ort: 'Prüfsaal', art: 'ordentlich', anlass: null })).id;

/** Zwei Häuser an einem Abend mit drei gemeinsamen Punkten. */
async function abend(name: string) {
	const tag = await tagAnlegen(name);
	const haeuser = [await haus(`${name} Haus 1`), await haus(`${name} Haus 2`)];
	for (const [i, x] of haeuser.entries()) await nimmInTagAuf(h(), tag, x.versammlung, i);
	const punkte: string[] = [];
	for (const titel of ['Mastleuchten', 'Veloständer', 'Hecke'])
		punkte.push(
			(await erstelleGeschaeft(h(), tag, {
				titel: `Sache ${titel}`, antragswortlaut: `${titel} werden ersetzt.`, art: 'abstimmung',
				erfordernis: 'k-verwaltung-gewoehnlich', meetingIds: haeuser.map((x) => x.versammlung)
			})).id
		);
	return { tag, haeuser, punkte };
}
const zeileIn = async (versammlung: string, geschaeft: string) =>
	(await admin<{ id: string }[]>`SELECT id FROM agenda_item WHERE meeting_id = ${versammlung} AND business_id = ${geschaeft}`)[0].id;
async function versiegelt(id: string) {
	for (const s of ['laufend', 'geschlossen', 'versiegelt'])
		await admin`UPDATE meeting SET state = ${s}, opened_at = coalesce(opened_at, now()),
			closed_at = CASE WHEN ${s} = 'laufend' THEN NULL ELSE coalesce(closed_at, now()) END WHERE id = ${id}`;
}
const folge = async (versammlung: string) =>
	(await holeTraktanden(betreiber, versammlung)).map((t) => t.knoten.titel).filter((t) => t.startsWith('Sache'));

describe('Umordnen am Abend, wenn ein Haus schon tagt', () => {
	/** Haus 1 läuft, der mittlere Punkt ist aufgerufen. */
	async function laufend(name: string) {
		const a = await abend(name);
		const v = a.haeuser[0].versammlung;
		await gibVersammlungFrei(h(), v);
		await eroeffneVersammlung(h(), v);
		for (const p of a.haeuser[0].parteien) await bestaetigeAnwesenheit(h(), v, p, 'von_hand');
		await stelleAufTraktandum(h(), v, await zeileIn(v, a.punkte[1]));
		return { ...a, v };
	}

	it('schiebt nichts vor das aufgerufene Traktandum und nennt das Haus', async () => {
		const a = await laufend('Vor Aufgerufenes');
		const vorher = await folge(a.v);
		await expect(verschiebeGeschaeft(h(), a.tag, a.punkte[2], a.punkte[1])).rejects.toMatchObject({ kennung: 'hinter_behandeltes' });
		await expect(verschiebeGeschaeft(h(), a.tag, a.punkte[2], a.punkte[1])).rejects.toThrow(/Vor Aufgerufenes Haus 1.*gerade aufgerufen/);
		expect(await folge(a.v)).toEqual(vorher);
		expect(await folge(a.haeuser[1].versammlung)).toEqual(vorher);
	});

	it('lässt Behandeltes stehen, auch wenn es selbst verschoben werden soll', async () => {
		const a = await laufend('Behandelt');
		const t = await zeileIn(a.v, a.punkte[1]);
		await oeffneAbstimmung(h(), a.v, t);
		await schliesseAbstimmung(h(), a.v);
		await stelleAufTraktandum(h(), a.v, await zeileIn(a.v, a.punkte[2]));
		await expect(verschiebeGeschaeft(h(), a.tag, a.punkte[1], null)).rejects.toMatchObject({ kennung: 'schon_behandelt' });
		await expect(verschiebeGeschaeft(h(), a.tag, a.punkte[1], a.punkte[0])).rejects.toMatchObject({ kennung: 'schon_behandelt' });
	});

	it('achtet eine eigene Folge des Hauses: geprüft wird, was die Verschiebung dort ändert', async () => {
		const a = await laufend('Eigene Folge');
		// Haus 1 stellt den aufgerufenen Punkt nach vorn: Veloständer, Mastleuchten, Hecke.
		await stelleAufTraktandum(h(), a.v, null);
		const alle = await holeTraktanden(betreiber, a.v);
		const stelle = alle.filter((t) => !t.knoten.parentId).findIndex((t) => t.knoten.titel === 'Sache Mastleuchten');
		await verschiebeTraktandum(h(), a.v, { id: await zeileIn(a.v, a.punkte[1]), neuerElternteil: null, stelle });
		await stelleAufTraktandum(h(), a.v, await zeileIn(a.v, a.punkte[1]));
		expect(await folge(a.v)).toEqual(['Sache Veloständer', 'Sache Mastleuchten', 'Sache Hecke']);

		// Vor die Mastleuchten geht: Das liegt in Haus 1 hinter dem aufgerufenen Punkt.
		await verschiebeGeschaeft(h(), a.tag, a.punkte[2], a.punkte[0]);
		expect(await folge(a.v)).toEqual(['Sache Veloständer', 'Sache Hecke', 'Sache Mastleuchten']);
		// Unmittelbar vor den aufgerufenen Punkt geht nicht.
		await expect(verschiebeGeschaeft(h(), a.tag, a.punkte[2], a.punkte[1])).rejects.toMatchObject({ kennung: 'hinter_behandeltes' });
	});

	it('zieht der Abend nur nach, bleibt der Anfang bis zum aufgerufenen Punkt stehen', async () => {
		const a = await laufend('Nachziehen');
		await stelleAufTraktandum(h(), a.v, null);
		const oben = (await holeTraktanden(betreiber, a.v)).filter((t) => !t.knoten.parentId);
		const stelle = oben.findIndex((t) => t.knoten.titel === 'Sache Mastleuchten');
		await verschiebeTraktandum(h(), a.v, { id: await zeileIn(a.v, a.punkte[1]), neuerElternteil: null, stelle });
		await stelleAufTraktandum(h(), a.v, await zeileIn(a.v, a.punkte[1]));
		await zieheOrdnungNach(h(), a.tag);
		expect(await folge(a.v)).toEqual(['Sache Veloständer', 'Sache Mastleuchten', 'Sache Hecke']);
	});

	it('ein aufgerufenes Untertraktandum hält auch den Punkt darüber', async () => {
		const a = await abend('Unterpunkt');
		const v = a.haeuser[0].versammlung;
		const unter = await erstelleTraktandum(h(), {
			meetingId: v, titel: 'Farbe der Veloständer', art: 'kenntnisnahme', antragstellerart: 'bewirtschaftung',
			parentId: await zeileIn(v, a.punkte[1])
		});
		await gibVersammlungFrei(h(), v);
		await eroeffneVersammlung(h(), v);
		await stelleAufTraktandum(h(), v, unter.id);
		await expect(verschiebeGeschaeft(h(), a.tag, a.punkte[2], a.punkte[1])).rejects.toMatchObject({ kennung: 'hinter_behandeltes' });
	});

	it('richtet sich nicht nach einem Traktandum, das der Abend nicht führt', async () => {
		const a = await laufend('Loses Traktandum');
		await stelleAufTraktandum(h(), a.v, null);
		// «Veloständer» löst sich in Haus 1 vom Abend, steht in der Mitte und ist aufgerufen.
		const lose = await zeileIn(a.v, a.punkte[1]);
		await admin`UPDATE agenda_item SET business_id = NULL WHERE id = ${lose}`;
		await stelleAufTraktandum(h(), a.v, lose);
		await verschiebeGeschaeft(h(), a.tag, a.punkte[0], null);
		expect(await folge(a.v)).toEqual(['Sache Veloständer', 'Sache Hecke', 'Sache Mastleuchten']);
	});

	it('ordnet um, was noch bevorsteht', async () => {
		const a = await laufend('Bevorstehend');
		const g = await erstelleGeschaeft(h(), a.tag, {
			titel: 'Sache Briefkasten', antragswortlaut: 'Der Briefkasten wird ersetzt.', art: 'abstimmung',
			erfordernis: 'k-verwaltung-gewoehnlich', meetingIds: [a.haeuser[1].versammlung]
		});
		await verschiebeGeschaeft(h(), a.tag, g.id, a.punkte[2]);
		expect((await holeGemeinsameListe(betreiber, a.tag)).map((x) => x.titel).filter((t) => t.startsWith('Sache'))).toEqual([
			'Sache Mastleuchten', 'Sache Veloständer', 'Sache Briefkasten', 'Sache Hecke'
		]);
		await verschiebeGeschaeft(h(), a.tag, a.punkte[0], null);
		expect(await folge(a.v)).toEqual(['Sache Veloständer', 'Sache Hecke', 'Sache Mastleuchten']);
	});
});

describe('Versiegelte Versammlungen am Abend', () => {
	it('lassen sich nicht lösen, mit einem Satz', async () => {
		const a = await abend('Lösen versiegelt');
		const v = a.haeuser[0].versammlung;
		await gibVersammlungFrei(h(), v);
		await versiegelt(v);
		await expect(nimmAusTag(h(), v)).rejects.toMatchObject({ name: 'FachlicherFehler', kennung: 'versiegelt' });
		const [m] = await admin`SELECT meeting_day_id FROM meeting WHERE id = ${v}`;
		expect(m.meeting_day_id).toBe(a.tag);
	});

	it('halten nach einem Umzug den alten Abend nicht auf', async () => {
		const a = await abend('Umzug alt');
		const v = a.haeuser[0].versammlung;
		await gibVersammlungFrei(h(), v);
		await versiegelt(v);
		await nimmInTagAuf(h(), await tagAnlegen('Umzug neu'), v, 1, true);

		const e = await bearbeiteGeschaeft(h(), a.tag, a.punkte[0], {
			titel: 'Sache Wegleuchten', antragswortlaut: 'Die Wegleuchten werden ersetzt.', art: 'abstimmung'
		});
		expect(e.mitgezogen).toBe(1);
		await setzeBeteiligte(h(), a.tag, a.punkte[1], [a.haeuser[1].versammlung]);
		await setzeErfordernisAmGeschaeft(h(), a.tag, a.punkte[0], 'k-verwaltung-gewoehnlich');
		await verschiebeInGeschaeft(h(), a.tag, a.punkte[0], await zeileIn(a.haeuser[1].versammlung, a.punkte[0]), null);
		// Von der Liste nehmen geht nicht: Das versiegelte Traktandum verweist darauf.
		await expect(loescheGeschaeft(h(), a.tag, a.punkte[0])).rejects.toMatchObject({ name: 'FachlicherFehler', kennung: 'umgezogen' });
		await expect(loescheGeschaeft(h(), a.tag, a.punkte[0])).rejects.toThrow(/Umzug alt Haus 1/);
	});
});

describe('Die Fundstelle vorher steht im Verlauf', () => {
	const art = ['Art. 1 Reglement', 'Art. 2 Reglement'];
	const wege: [string, (stweg: string, f: string, i: number) => Promise<unknown>][] = [
		['Einberufungsfrist', (s, f, i) => speichereEinberufungsfrist(h(), s, 14 + i, f)],
		['Frist der zweiten Versammlung', (s, f, i) => speichereZweitversammlungsfrist(h(), s, 14 + i, f)],
		['Änderungsschranke', (s, f) => speichereAenderungsschranke(h(), s, true, f)],
		['Fondsgrenze', (s, f, i) => speichereFondsgrenze(h(), s, 'mindest', `Höchstens ${i + 1} Prozent`, f)]
	];
	it.each(wege)('%s', async (_name, speichere) => {
		const { gemeinschaft } = await haus('Fundstelle');
		await speichere(gemeinschaft, art[0], 0);
		await speichere(gemeinschaft, art[1], 1);
		const [z] = await admin<{ data: Record<string, unknown> }[]>`
			SELECT to_jsonb(a) AS data FROM audit_entry a WHERE subject_id = ${gemeinschaft} ORDER BY occurred_at DESC, id DESC LIMIT 1`;
		expect(z.data).toMatchObject({ detail: { fundstelleVorher: 'Art. 1 Reglement', fundstelle: 'Art. 2 Reglement' } });
	});
});

describe('Zwei Erfassungen derselben Stimme zugleich', () => {
	it('es gilt die zuletzt gespeicherte', async () => {
		const x = await haus('Zugleich');
		const { haltErfordernisAmTraktandumFest } = await import('#lib/server/traktanden.js');
		const { waehleErfordernis } = await import('#lib/domain/entscheidbaum.js');
		const { holeRegelwerk } = await import('#lib/rules/index.js');
		const t = await erstelleTraktandum(h(), { meetingId: x.versammlung, titel: 'Hecke', art: 'abstimmung', antragswortlaut: 'Die Hecke wird geschnitten.', antragstellerart: 'bewirtschaftung' });
		await haltErfordernisAmTraktandumFest(h(), x.versammlung, t.id, waehleErfordernis(holeRegelwerk(), 'k-verwaltung-gewoehnlich').ergebnis!);
		await gibVersammlungFrei(h(), x.versammlung);
		await eroeffneVersammlung(h(), x.versammlung);
		for (const p of x.parteien) await bestaetigeAnwesenheit(h(), x.versammlung, p, 'von_hand');
		await stelleAufTraktandum(h(), x.versammlung, t.id);
		const d = await oeffneAbstimmung(h(), x.versammlung, t.id);
		const stimme = (wahl: 'yes' | 'no') =>
			gibStimmenAb(h(), x.versammlung, [{ parteiId: x.parteien[0], wahl }], true, 'Prüflauf: im Saal erfasst');

		/*
		 * Der erste Lauf beginnt früher und wartet an der Sperre der Partei; der
		 * zweite wird ihm vorgezogen, indem er seine Stimme in derselben Transaktion
		 * speichert, die die Sperre hält, mit einem späteren Beginn.
		 */
		const [partei] = await admin<{ id: string }[]>`SELECT id FROM snapshot_party WHERE meeting_id = ${x.versammlung} AND party_id = ${x.parteien[0]}`;
		const [einheit] = await admin<{ id: string }[]>`SELECT id FROM snapshot_unit WHERE snapshot_party_id = ${partei.id}`;
		const halt = await halteSperre((tx) => tx`SELECT pg_advisory_xact_lock(hashtextextended(${`stimme:${d.id}:${x.parteien[0]}`}, 0))`);
		const spaeterGespeichert = stimme('no');
		await warteAufWartende(1);
		await admin`INSERT INTO vote (operator_id, round_id, snapshot_party_id, snapshot_unit_id, choice, recorded_by_chair, recorded_by, chair_reason)
			VALUES (${betreiber}, ${d.id}, ${partei.id}, ${einheit.id}, 'yes', true, ${benutzer}, 'Prüflauf: am zweiten Gerät erfasst')`;
		await halt.loesen();
		await spaeterGespeichert;

		expect(Object.values((await holeEigeneStimmen(betreiber, d.id, x.parteien[0])).bisher)).toEqual(['no']);
	});
});
