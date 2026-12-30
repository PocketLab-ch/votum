/**
 * Was mit der Freigabe angekündigt ist, bleibt fest.
 *
 * Die Einladung nennt Datum, Traktanden, Wortlaut und Mehr. Ab der Freigabe
 * ändert kein Weg mehr etwas daran, auch nicht der gemeinsame Abend und auch
 * nicht, wenn Bearbeiten und Freigeben zugleich laufen. Was nach der Freigabe
 * dazukommt, steht mit einem Eintrag im Verlauf der Versammlung.
 *
 * Die Rennen sind gesteuert (`rennen.ts`): Eine dritte Verbindung hält eine
 * Zeile, bis nachweislich alle Läufe warten.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import {
	bearbeiteVersammlung,
	eroeffneVersammlung,
	erstelleVersammlung,
	holeVersammlung,
	loescheVersammlung,
	schliesseVersammlung,
	setzeBetriebsart
} from '#lib/server/versammlungen.js';
import { erstelleVersammlungstag, nimmAusTag, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import {
	bearbeiteGeschaeft,
	erstelleGeschaeft,
	holeAnkuendigungslage,
	holeGemeinsameListe,
	loescheGeschaeft,
	setzeBeteiligte,
	setzeErfordernisAmGeschaeft,
	vereinheitlicheListe,
	verschiebeGeschaeft,
	verschiebeInGeschaeft
} from '#lib/server/geschaeft.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { fehlendeMuster, uebernimmMuster } from '#lib/server/vorlagen.js';
import {
	bearbeiteTraktandum,
	erstelleTraktandum,
	holeTraktanden,
	loescheTraktandum,
	setzeNummer,
	verschiebeTraktandum
} from '#lib/server/traktanden.js';
import { leseVerlauf } from '#lib/server/verlaufsabfrage.js';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';
import { halteSperre, warteAufWartende } from './rennen';

let betreiber: string;
let benutzer: string;
const handelnder = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

beforeAll(async () => {
	betreiber = await pruefbetreiber('Angekündigtes');
	benutzer = await pruefbenutzer(betreiber, 'pruefer-angekuendigt');
});

afterAll(verbindungenSchliessen);

/** Eine freigabefähige Versammlung mit zwei Parteien, ohne eigenes Sachtraktandum. */
async function haus(name: string) {
	const g = await erstelleGemeinschaft(handelnder(), {
		name,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null
	});
	for (const [i, quote] of [600, 400].entries()) {
		const e = await erstelleEinheit(handelnder(), {
			stwegId: g.id,
			kind: 'unit',
			label: `Whg ${i + 1}`,
			quotas: { stamm: quote },
			countsAsHead: true
		});
		const p = await erstelleEigentuemer(handelnder(), {
			stwegId: g.id,
			kind: 'natural',
			displayName: `Prüfpartei ${i + 1}`,
			isCommunity: false,
			representativeName: null
		});
		await ordneEigentumZu(handelnder(), e.id, p.id, '2020-01-01');
	}
	const v = await erstelleVersammlung(handelnder(), {
		stwegId: g.id,
		datum: '2026-10-13',
		uhrzeit: '19:00',
		ort: 'Prüfsaal',
		art: 'ordentlich',
		stufe: 'erste',
		betriebsart: 'einfach'
	});
	return { gemeinschaft: g.id, versammlung: v.id };
}

/** Ein Abend mit `anzahl` freigabefähigen Häusern. */
async function abend(name: string, anzahl = 2) {
	const tag = await erstelleVersammlungstag(handelnder(), {
		bezeichnung: `${name}, Abend`,
		datum: '2026-10-13',
		uhrzeit: '19:00',
		ort: 'Prüfsaal',
		art: 'ordentlich',
		anlass: null
	});
	const haeuser: string[] = [];
	for (let i = 0; i < anzahl; i++) {
		const h = await haus(`${name} Haus ${i + 1}`);
		await nimmInTagAuf(handelnder(), tag.id, h.versammlung, i);
		haeuser.push(h.versammlung);
	}
	return { tag: tag.id, haeuser };
}

/** Bringt eine freigegebene Versammlung ohne Paket in den Zustand «versiegelt». */
async function versiegelt(id: string) {
	await admin`UPDATE meeting SET state = 'laufend', opened_at = now() WHERE id = ${id}`;
	await admin`UPDATE meeting SET state = 'geschlossen', closed_at = now() WHERE id = ${id}`;
	await admin`UPDATE meeting SET state = 'versiegelt' WHERE id = ${id}`;
}

const MASTEN = {
	titel: 'Ersatz der Mastleuchten',
	antragswortlaut: 'Die Mastleuchten werden ersetzt.',
	art: 'abstimmung' as const,
	erfordernis: 'k-verwaltung-gewoehnlich'
};

async function zeileIn(versammlung: string, geschaeft: string) {
	const [z] = await admin<
		{ id: string; title: string; motion_text: string | null; item_kind: string; released_requirement: unknown }[]
	>`
		SELECT id, title, motion_text, item_kind, released_requirement FROM agenda_item
		 WHERE meeting_id = ${versammlung} AND business_id = ${geschaeft}
	`;
	return z;
}

/** Die Einträge, die das Siegelpaket dieser Versammlung mitnähme. */
async function paketverlauf(versammlung: string) {
	return (await leseVerlauf(betreiber, { versammlung })).zeilen;
}

describe('Der gemeinsame Abend nach der Freigabe', () => {
	it('zieht einen neuen Wortlaut nur in Häusern im Entwurf nach', async () => {
		const a = await abend('Wortlaut');
		const g = await erstelleGeschaeft(handelnder(), a.tag, { ...MASTEN, meetingIds: a.haeuser });
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);

		const e = await bearbeiteGeschaeft(handelnder(), a.tag, g.id, {
			titel: MASTEN.titel,
			antragswortlaut: 'Die Mastleuchten werden für höchstens 90 000 Franken ersetzt.',
			art: 'abstimmung'
		});

		expect((await zeileIn(a.haeuser[0], g.id)).motion_text).toBe(MASTEN.antragswortlaut);
		expect((await zeileIn(a.haeuser[1], g.id)).motion_text).toMatch(/90 000/);
		expect(e.angekuendigt).toEqual(['Wortlaut Haus 1']);
		expect(e.mitgezogen).toBe(1);
	});

	it('hält die Änderung am Traktandum jedes mitgezogenen Hauses mit vorher und nachher fest', async () => {
		const a = await abend('Spur');
		const g = await erstelleGeschaeft(handelnder(), a.tag, { ...MASTEN, meetingIds: a.haeuser });
		await bearbeiteGeschaeft(handelnder(), a.tag, g.id, {
			titel: 'Ersatz der Wegleuchten',
			antragswortlaut: MASTEN.antragswortlaut,
			art: 'abstimmung'
		});
		const eintrag = (await paketverlauf(a.haeuser[1])).find((z) => z.art === 'agenda.item.updated');
		expect(eintrag?.angaben).toMatchObject({
			felder: { titel: { vorher: MASTEN.titel, nachher: 'Ersatz der Wegleuchten' } }
		});
	});

	it('macht aus einer Abstimmung eine Kenntnisnahme, auch wenn das Mehr schon gewählt ist', async () => {
		const a = await abend('Kenntnisnahme');
		const g = await erstelleGeschaeft(handelnder(), a.tag, { ...MASTEN, meetingIds: a.haeuser });
		await bearbeiteGeschaeft(handelnder(), a.tag, g.id, {
			titel: MASTEN.titel, antragswortlaut: null, art: 'kenntnisnahme'
		});
		expect(await zeileIn(a.haeuser[0], g.id)).toMatchObject({ item_kind: 'kenntnisnahme', motion_text: null });
	});

	it('sagt ab, wenn alle beteiligten Häuser freigegeben sind', async () => {
		const a = await abend('Alle frei');
		const g = await erstelleGeschaeft(handelnder(), a.tag, { ...MASTEN, meetingIds: a.haeuser });
		for (const h of a.haeuser) await gibVersammlungFrei(handelnder(), h);
		await expect(
			bearbeiteGeschaeft(handelnder(), a.tag, g.id, { titel: 'Anderes', antragswortlaut: 'Anderes.', art: 'abstimmung' })
		).rejects.toMatchObject({ kennung: 'schon_angekuendigt' });
	});

	it('nimmt ein angekündigtes Traktandum nicht von der Liste', async () => {
		const a = await abend('Entfernen');
		const g = await erstelleGeschaeft(handelnder(), a.tag, { ...MASTEN, meetingIds: a.haeuser });
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);

		await expect(loescheGeschaeft(handelnder(), a.tag, g.id)).rejects.toMatchObject({
			kennung: 'schon_angekuendigt'
		});
		await expect(
			setzeBeteiligte(handelnder(), a.tag, g.id, [a.haeuser[1]])
		).rejects.toMatchObject({ kennung: 'schon_angekuendigt' });
		expect((await zeileIn(a.haeuser[0], g.id)).released_requirement).not.toBeNull();
		// Das Haus im Entwurf lässt sich weiter herausnehmen.
		await setzeBeteiligte(handelnder(), a.tag, g.id, [a.haeuser[0]]);
		expect(await zeileIn(a.haeuser[1], g.id)).toBeUndefined();
	});

	it('nimmt ein Traktandum nach der Freigabe auf und hält das im Verlauf der Versammlung fest', async () => {
		const a = await abend('Dazu');
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);
		const g = await erstelleGeschaeft(handelnder(), a.tag, { ...MASTEN, meetingIds: a.haeuser });
		const im = async (h: string) => {
			const { id } = await zeileIn(h, g.id);
			return (await paketverlauf(h)).find(
				(z) => z.art === 'agenda.item.created' && z.gegenstandId === id
			);
		};
		expect((await im(a.haeuser[0]))?.angaben).toMatchObject({ titel: MASTEN.titel, nachFreigabe: true });
		const entwurf = await im(a.haeuser[1]);
		expect(entwurf?.angaben).toMatchObject({ titel: MASTEN.titel });
		expect(entwurf?.angaben).not.toHaveProperty('nachFreigabe');

		// Für die Oberfläche: nur das eingeladene Haus führt es als dazugekommen.
		const frei = (await zeileIn(a.haeuser[0], g.id)).id;
		const lage = await holeAnkuendigungslage(betreiber, a.tag);
		expect([...lage.dazugekommen]).toEqual([frei]);
		expect(lage.angekuendigt.has(frei)).toBe(false);
		expect(lage.angekuendigt.size).toBeGreaterThan(0);
		expect(g.nachFreigabe).toEqual(['Dazu Haus 1']);

		// Angekündigt ist es nicht, also lässt es sich noch ändern und entfernen, mit Eintrag.
		await bearbeiteGeschaeft(handelnder(), a.tag, g.id, {
			titel: 'Ersatz der Wegleuchten', antragswortlaut: MASTEN.antragswortlaut, art: 'abstimmung'
		});
		await loescheGeschaeft(handelnder(), a.tag, g.id);
		const arten = (await paketverlauf(a.haeuser[0]))
			.filter((z) => z.gegenstandId === frei)
			.map((z) => z.art);
		expect(arten).toEqual(expect.arrayContaining(['agenda.item.created', 'agenda.item.updated', 'agenda.item.removed']));
	});

	it('hält auch übernommene Mustertraktanden im Verlauf der Versammlung fest', async () => {
		const a = await abend('Muster');
		const erstes = (await holeGemeinsameListe(betreiber, a.tag))[0];
		await loescheGeschaeft(handelnder(), a.tag, erstes.geschaeftId);
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);
		const { fehlen } = await fehlendeMuster(betreiber, a.tag);
		const e = await uebernimmMuster(handelnder(), a.tag, [fehlen[0].schluessel]);
		expect(e.nachFreigabe).toEqual(['Muster Haus 1']);
		const eintrag = (await paketverlauf(a.haeuser[0])).find(
			(z) => z.art === 'agenda.item.created' && z.angaben.nachFreigabe === true
		);
		expect(eintrag?.angaben).toMatchObject({ titel: fehlen[0].titel });
	});
});

describe('Mehr und Reihenfolge nach der Freigabe', () => {
	it('stehen im Verlauf der Versammlung, auch wenn der Abend sie ändert', async () => {
		const a = await abend('Mehr und Folge');
		const g = await erstelleGeschaeft(handelnder(), a.tag, { ...MASTEN, meetingIds: a.haeuser });
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);
		const vorher = (await paketverlauf(a.haeuser[0])).filter((z) => z.art === 'requirement.set').length;
		await setzeErfordernisAmGeschaeft(handelnder(), a.tag, g.id, 'k-baulich-nuetzlich');
		const liste = await holeGemeinsameListe(betreiber, a.tag);
		await verschiebeGeschaeft(handelnder(), a.tag, liste.at(-1)!.geschaeftId, liste[0].geschaeftId);

		const nachher = await paketverlauf(a.haeuser[0]);
		const mehr = nachher.filter((z) => z.art === 'requirement.set');
		expect(mehr.length).toBe(vorher + 1);
		expect(mehr[0].angaben).toMatchObject({ traktandum: MASTEN.titel, knoten: 'k-baulich-nuetzlich' });
		expect(nachher.filter((z) => z.art === 'agenda.tree.reordered')).toHaveLength(1);
		// Im Entwurf ist die Folge noch nicht angekündigt.
		expect((await paketverlauf(a.haeuser[1])).filter((z) => z.art === 'agenda.tree.reordered')).toHaveLength(0);
	});
});

describe('Die Reihenfolge einer geschlossenen Versammlung', () => {
	async function stellen(versammlung: string) {
		const z = await admin<{ id: string }[]>`
			SELECT id FROM agenda_item WHERE meeting_id = ${versammlung} AND parent_id IS NULL ORDER BY position
		`;
		return z.map((x) => x.id);
	}

	it('bleibt, wenn der Abend umordnet', async () => {
		const a = await abend('Umordnen');
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);
		await eroeffneVersammlung(handelnder(), a.haeuser[0]);
		await schliesseVersammlung(handelnder(), a.haeuser[0]);
		const vorher = await stellen(a.haeuser[0]);
		const offenVorher = await stellen(a.haeuser[1]);

		const liste = await holeGemeinsameListe(betreiber, a.tag);
		await verschiebeGeschaeft(handelnder(), a.tag, liste.at(-1)!.geschaeftId, liste[0].geschaeftId);

		expect(await stellen(a.haeuser[0])).toEqual(vorher);
		expect(await stellen(a.haeuser[1])).not.toEqual(offenVorher);
	});

	it('lässt sich an einem Abend mit versiegeltem Haus in den übrigen Häusern weiter ändern', async () => {
		const a = await abend('Versiegelt');
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);
		// Ein loses Traktandum im versiegelten und eines im offenen Haus.
		for (const h of a.haeuser) {
			await admin`UPDATE agenda_item SET business_id = NULL WHERE meeting_id = ${h} AND position = 2`;
		}
		await versiegelt(a.haeuser[0]);
		const vorher = await stellen(a.haeuser[0]);

		expect(await vereinheitlicheListe(handelnder(), a.tag)).toBe(1);
		const liste = await holeGemeinsameListe(betreiber, a.tag);
		await verschiebeGeschaeft(handelnder(), a.tag, liste.at(-1)!.geschaeftId, liste[0].geschaeftId);
		expect(await stellen(a.haeuser[0])).toEqual(vorher);
	});
});

describe('Bearbeiten und Freigeben zugleich', () => {
	/** Startet die Freigabe an einer gehaltenen Zeile, danach den zweiten Lauf, und löst dann. */
	async function rennen(versammlung: string, zweiter: () => Promise<unknown>) {
		const halt = await halteSperre((tx) => tx`SELECT 1 FROM meeting WHERE id = ${versammlung} FOR UPDATE`);
		let fertig = 0;
		const frei = gibVersammlungFrei(handelnder(), versammlung).finally(() => fertig++);
		await warteAufWartende(1);
		const schreiben = zweiter().finally(() => fertig++);
		await warteAufWartende(2, () => fertig > 0);
		await halt.loesen();
		const [f, s] = await Promise.allSettled([frei, schreiben]);
		return { frei: f, schreiben: s };
	}

	it('lässt Datum und Stufe einer freigegebenen Versammlung stehen', async () => {
		const h = await haus('Rennen Datum');
		const alt = (await holeVersammlung(betreiber, h.versammlung))!;
		const e = await rennen(h.versammlung, () =>
			bearbeiteVersammlung(handelnder(), h.versammlung, { ...alt, datum: '2026-11-30' } as never)
		);
		expect((await holeVersammlung(betreiber, h.versammlung))!.stufe).toBe(alt.stufe);
		expect(e.frei.status).toBe('fulfilled');
		expect(e.schreiben).toMatchObject({ status: 'rejected', reason: { kennung: 'zustand_unpassend' } });
		expect((await holeVersammlung(betreiber, h.versammlung))!.datum).toBe('2026-10-13');
	});

	it('gibt mit dem neuen Datum frei, wenn das Bearbeiten zuerst da war', async () => {
		const h = await haus('Rennen Datum umgekehrt');
		const alt = (await holeVersammlung(betreiber, h.versammlung))!;
		const halt = await halteSperre((tx) => tx`SELECT 1 FROM meeting WHERE id = ${h.versammlung} FOR UPDATE`);
		const schreiben = bearbeiteVersammlung(handelnder(), h.versammlung, { ...alt, datum: '2026-11-30' } as never);
		await warteAufWartende(1);
		const frei = gibVersammlungFrei(handelnder(), h.versammlung);
		await warteAufWartende(2);
		await halt.loesen();
		await Promise.all([schreiben, frei]);
		const [m] = await admin<{ gleich: boolean; state: string }[]>`
			SELECT s.as_of_date = m.meeting_date AS gleich, m.state FROM meeting m JOIN snapshot s ON s.meeting_id = m.id
			 WHERE m.id = ${h.versammlung} AND m.meeting_date = '2026-11-30'
		`;
		expect(m).toMatchObject({ gleich: true, state: 'freigegeben' });
	});

	it('löscht eine Versammlung nicht, die dazwischen freigegeben wurde', async () => {
		const h = await haus('Rennen Löschen');
		const e = await rennen(h.versammlung, () => loescheVersammlung(handelnder(), h.versammlung, true));
		expect(e.frei.status).toBe('fulfilled');
		expect(e.schreiben).toMatchObject({ status: 'rejected', reason: { kennung: 'loeschen_gesperrt' } });
		expect((await holeVersammlung(betreiber, h.versammlung))!.zustand).toBe('freigegeben');
	});

	it('lässt Traktanden einer freigegebenen Versammlung stehen: Anlegen, Bearbeiten, Löschen, Nummer', async () => {
		const wege: [string, (v: string, t: string) => Promise<unknown>][] = [
			['Anlegen', (v) => erstelleTraktandum(handelnder(), sache(v, 'Nachgeschobenes'))],
			['Bearbeiten', (v, t) => bearbeiteTraktandum(handelnder(), v, t, sache(v, 'Umgeschriebenes'))],
			['Löschen', (v, t) => loescheTraktandum(handelnder(), v, t)],
			['Nummer', (v, t) => setzeNummer(handelnder(), v, t, '99')]
		];
		for (const [name, weg] of wege) {
			const h = await haus(`Rennen ${name}`);
			const t = await erstelleTraktandum(handelnder(), sache(h.versammlung, 'Angekündigtes'));
			const stand = async () =>
				(await holeTraktanden(betreiber, h.versammlung)).map((x) => `${x.nummer} ${x.knoten.titel}`);
			const vorher = await stand();
			const e = await rennen(h.versammlung, () => weg(h.versammlung, t.id));
			expect(e.frei.status, name).toBe('fulfilled');
			expect(e.schreiben, name).toMatchObject({ status: 'rejected' });
			expect(await stand(), name).toEqual(vorher);
		}
	});

	it('verklemmt sich nicht, wenn das Bearbeiten sein Traktandum schon hält', async () => {
		const h = await haus('Rennen Folge');
		const t = await erstelleTraktandum(handelnder(), sache(h.versammlung, 'Angekündigtes'));
		// Das Bearbeiten hält sein Traktandum und wartet am zweiten; die Freigabe kommt dazu.
		const halt = await halteSperre((tx) => tx`SELECT 1 FROM agenda_item WHERE id = ${t.id} FOR UPDATE`);
		const laeufe = [
			bearbeiteTraktandum(handelnder(), h.versammlung, t.id, sache(h.versammlung, 'Umgeschriebenes')),
			gibVersammlungFrei(handelnder(), h.versammlung)
		];
		await warteAufWartende(2);
		await halt.loesen();
		const e = await Promise.allSettled(laeufe);
		expect(e[1].status).toBe('fulfilled');
		for (const x of e) if (x.status === 'rejected') expect(x.reason).toMatchObject({ kennung: 'zustand_unpassend' });
	});

	it('wechselt die Betriebsart nicht mehr, wenn dazwischen eröffnet wurde', async () => {
		const h = await haus('Rennen Betriebsart');
		await gibVersammlungFrei(handelnder(), h.versammlung);
		const halt = await halteSperre((tx) => tx`SELECT 1 FROM meeting WHERE id = ${h.versammlung} FOR UPDATE`);
		const auf = eroeffneVersammlung(handelnder(), h.versammlung);
		await warteAufWartende(1);
		const wechsel = setzeBetriebsart(handelnder(), h.versammlung, 'gefuehrt', 'Prüflauf');
		await warteAufWartende(2);
		await halt.loesen();
		const [a, w] = await Promise.allSettled([auf, wechsel]);
		expect(a.status).toBe('fulfilled');
		expect(w.status).toBe('rejected');
		expect((await holeVersammlung(betreiber, h.versammlung))!.betriebsart).toBe('einfach');
	});
});

function sache(meetingId: string, titel: string) {
	return {
		meetingId,
		titel,
		art: 'abstimmung' as const,
		antragswortlaut: `${titel} wird beschlossen.`,
		antragstellerart: 'bewirtschaftung' as const
	};
}

describe('Zwei Verschiebungen zugleich', () => {
	it('ergeben auch dann keinen Ring, wenn die erste schon geschrieben und noch nicht festgeschrieben ist', async () => {
		const h = await haus('Ring spät');
		const a = await erstelleTraktandum(handelnder(), sache(h.versammlung, 'Punkt A'));
		const b = await erstelleTraktandum(handelnder(), sache(h.versammlung, 'Punkt B'));
		const vorher = (await holeTraktanden(betreiber, h.versammlung)).length;
		// Der Verlaufseintrag am Schluss wartet an der Zeile der handelnden Person.
		const halt = await halteSperre((tx) => tx`SELECT 1 FROM app_user WHERE id = ${benutzer} FOR UPDATE`);
		const erste = verschiebeTraktandum(handelnder(), h.versammlung, { id: a.id, neuerElternteil: b.id, stelle: 0 });
		await warteAufWartende(1);
		const zweite = verschiebeTraktandum(handelnder(), h.versammlung, { id: b.id, neuerElternteil: a.id, stelle: 0 });
		await warteAufWartende(2);
		await halt.loesen();
		const [e, z] = await Promise.allSettled([erste, zweite]);
		expect(e.status).toBe('fulfilled');
		expect(z).toMatchObject({ status: 'rejected', reason: { name: 'FachlicherFehler' } });
		expect((await holeTraktanden(betreiber, h.versammlung)).length).toBe(vorher);
	});

	it('ergeben keinen Ring: kein Traktandum verschwindet aus der Liste', async () => {
		const h = await haus('Ring');
		const a = await erstelleTraktandum(handelnder(), sache(h.versammlung, 'Punkt A'));
		const b = await erstelleTraktandum(handelnder(), sache(h.versammlung, 'Punkt B'));
		const vorher = (await holeTraktanden(betreiber, h.versammlung)).length;

		const halt = await halteSperre((tx) => tx`
			SELECT 1 FROM agenda_item WHERE meeting_id = ${h.versammlung} ORDER BY id FOR UPDATE`);
		const laeufe = [
			verschiebeTraktandum(handelnder(), h.versammlung, { id: a.id, neuerElternteil: b.id, stelle: 0 }),
			verschiebeTraktandum(handelnder(), h.versammlung, { id: b.id, neuerElternteil: a.id, stelle: 0 })
		];
		await warteAufWartende(2);
		await halt.loesen();
		const e = await Promise.allSettled(laeufe);

		expect((await holeTraktanden(betreiber, h.versammlung)).length).toBe(vorher);
		expect(e.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
		const [abgesagt] = e.filter((x) => x.status === 'rejected');
		expect(abgesagt.reason).toMatchObject({ name: 'FachlicherFehler' });
	});
});

describe('Der Abend neben anderen Wegen an derselben Versammlung', () => {
	/**
	 * Die Liste wird umgeordnet und hält schon die ersten Traktanden, wenn der andere
	 * Weg dazukommt; angehalten am letzten Traktandum des Hauses. Beide müssen durchkommen.
	 */
	async function beide(versammlung: string, tag: string, daneben: () => Promise<unknown>) {
		const halt = await halteSperre((tx) => tx`
			SELECT 1 FROM agenda_item WHERE id = (
				SELECT id FROM agenda_item WHERE meeting_id = ${versammlung} ORDER BY id DESC LIMIT 1) FOR UPDATE`);
		const erster = umordnen(tag);
		await warteAufWartende(1);
		const zweiter = daneben();
		await warteAufWartende(2);
		await halt.loesen();
		const e = await Promise.allSettled([erster, zweiter]);
		expect(e.map((x) => (x.status === 'rejected' ? String(x.reason) : 'gut'))).toEqual(['gut', 'gut']);
	}
	const umordnen = async (tag: string) => {
		const l = await holeGemeinsameListe(betreiber, tag);
		return verschiebeGeschaeft(handelnder(), tag, l.at(-1)!.geschaeftId, l[0].geschaeftId);
	};

	it('löst eine Versammlung, während die Liste umgeordnet wird', async () => {
		const a = await abend('Lösen daneben');
		await beide(a.haeuser[0], a.tag, () => nimmAusTag(handelnder(), a.haeuser[0]));
	});

	it('eröffnet, während die Liste umgeordnet wird, auch nach einem gemilderten Mehr', async () => {
		const a = await abend('Eröffnen daneben');
		await erstelleGeschaeft(handelnder(), a.tag, { ...MASTEN, meetingIds: a.haeuser });
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);
		await admin`
			UPDATE agenda_item SET released_requirement_before = released_requirement, released_requirement_relaxed_at = now()
			 WHERE meeting_id = ${a.haeuser[0]} AND released_requirement IS NOT NULL
		`;
		await beide(a.haeuser[0], a.tag, () => eroeffneVersammlung(handelnder(), a.haeuser[0]));
	});

	it('ordnet die Ziffern eines Punkts um, während die Liste umgeordnet wird', async () => {
		const a = await abend('Ziffern daneben');
		const g = (await holeGemeinsameListe(betreiber, a.tag))[0];
		await beide(a.haeuser[0], a.tag, () =>
			verschiebeInGeschaeft(handelnder(), a.tag, g.geschaeftId, g.haeuser[1].traktandumId, g.haeuser[0].traktandumId)
		);
	});

	it('lässt die Ziffern stehen, sobald eine beteiligte Versammlung geschlossen ist', async () => {
		const a = await abend('Ziffern fest');
		await gibVersammlungFrei(handelnder(), a.haeuser[0]);
		await eroeffneVersammlung(handelnder(), a.haeuser[0]);
		await schliesseVersammlung(handelnder(), a.haeuser[0]);
		const g = (await holeGemeinsameListe(betreiber, a.tag))[0];
		await expect(
			verschiebeInGeschaeft(handelnder(), a.tag, g.geschaeftId, g.haeuser[1].traktandumId, g.haeuser[0].traktandumId)
		).rejects.toMatchObject({ kennung: 'schon_geschlossen' });
	});

	it('schreibt nach einem Umzug an einen anderen Abend nicht mehr in das umgezogene Haus', async () => {
		const alt = await abend('Umzug alt');
		const neu = await abend('Umzug neu', 1);
		const g = await erstelleGeschaeft(handelnder(), alt.tag, { ...MASTEN, meetingIds: alt.haeuser });
		await nimmInTagAuf(handelnder(), neu.tag, alt.haeuser[0], 1, true);
		await bearbeiteGeschaeft(handelnder(), alt.tag, g.id, {
			titel: 'Ersatz der Wegleuchten', antragswortlaut: MASTEN.antragswortlaut, art: 'abstimmung'
		});
		const titel = (await holeTraktanden(betreiber, alt.haeuser[0])).map((t) => t.knoten.titel);
		expect(titel).toContain(MASTEN.titel);
		expect(titel).not.toContain('Ersatz der Wegleuchten');
	});

	it('hängt auch eine versiegelte Versammlung noch an einen anderen Abend', async () => {
		const alt = await abend('Umzug versiegelt');
		const neu = await abend('Umzug versiegelt neu', 1);
		await gibVersammlungFrei(handelnder(), alt.haeuser[0]);
		await versiegelt(alt.haeuser[0]);
		await nimmInTagAuf(handelnder(), neu.tag, alt.haeuser[0], 1, true);
		const [m] = await admin`SELECT meeting_day_id FROM meeting WHERE id = ${alt.haeuser[0]}`;
		expect(m.meeting_day_id).toBe(neu.tag);
	});
});
