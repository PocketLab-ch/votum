/**
 * **Saalmeldungen sind je Versammlung gedeckelt** (D10, Migration 162).
 *
 * `saaleinstieg_melden` schrieb bis zum 15.10.2026 je Aufruf eine Zeile, von
 * einem offenen Pfad aus und ohne Obergrenze. Der Deckel steht bei 500; die
 * Begründung des Werts steht in der Migration.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { holeOderErzeugeSaalmerkmal, meldeUeberSaal } from '#lib/server/saaleinstieg.js';
import { actions } from '../../src/routes/e/[merkmal]/+page.server';
import { imKontext, ohneKontext, pruefbetreiber, verbindungenSchliessen } from './helfer';

const DECKEL = 500;

let betreiber: string;

function handelnder() {
	return { operatorId: betreiber, userId: null, label: 'Prüflauf' };
}

async function laufendeVersammlung(name: string, datum: string) {
	const g = await erstelleGemeinschaft(handelnder(), {
		name: `${name} ${Date.now()}`,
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
	const v = await erstelleVersammlung(handelnder(), {
		stwegId: g.id,
		datum,
		uhrzeit: '19:00',
		ort: 'Saal',
		art: 'ordentlich',
		stufe: 'erste',
		betriebsart: 'gefuehrt'
	});
	await gibVersammlungFrei(handelnder(), v.id);
	await eroeffneVersammlung(handelnder(), v.id);
	const merkmal = await holeOderErzeugeSaalmerkmal(betreiber, v.id);
	return { versammlung: v.id, merkmal };
}

async function zeilen(versammlung: string): Promise<number> {
	const [{ n }] = await imKontext(betreiber, (tx) => tx<{ n: number }[]>`
		SELECT count(*)::int AS n FROM room_entry_request WHERE meeting_id = ${versammlung}
	`);
	return n;
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Saaldeckel');
});

afterAll(verbindungenSchliessen);

describe('saaleinstieg_melden: Deckel je Versammlung', () => {
	it('nimmt bis zum Deckel an und weist danach mit eigenem Satz ab', async () => {
		const { versammlung, merkmal } = await laufendeVersammlung('Saaldeckel 1', '2027-05-01');

		// Bis eine unter den Deckel, in einer Anweisung über die Funktion selbst,
		// wie ein Fremder an der Anwendung vorbei.
		await ohneKontext((tx) => tx`
			SELECT saaleinstieg_melden(${merkmal}, 'Flut ' || g, NULL)
			  FROM generate_series(1, ${DECKEL - 1}) AS g
		`);
		expect(await zeilen(versammlung)).toBe(DECKEL - 1);

		// Die letzte, die noch Platz hat, geht über den gewöhnlichen Weg durch.
		expect((await meldeUeberSaal(merkmal, 'Letzte Person')).gemeldet).toBe(true);
		expect(await zeilen(versammlung)).toBe(DECKEL);

		await expect(meldeUeberSaal(merkmal, 'Eine zu viel')).rejects.toMatchObject({
			kennung: 'saal_voll'
		});
		expect(await zeilen(versammlung)).toBe(DECKEL);
		// Die Absage am Deckel gibt den Platz der Bremse zurück: auch beim 61. Mal der Satz zum Deckel.
		for (let i = 0; i < 61; i += 1) {
			await expect(meldeUeberSaal(merkmal, 'Eine zu viel', undefined, '192.0.2.9', 1_000_000)).rejects.toMatchObject({ kennung: 'saal_voll' });
		}
	});

	it('zählt je Versammlung: eine andere nimmt weiter an', async () => {
		const { versammlung, merkmal } = await laufendeVersammlung('Saaldeckel 2', '2027-05-02');
		expect((await meldeUeberSaal(merkmal, 'Erste Person')).gemeldet).toBe(true);
		expect(await zeilen(versammlung)).toBe(1);
	});

	it('weist eine zu lange Bemerkung ab, in der Anwendung wie an ihr vorbei', async () => {
		const { versammlung, merkmal } = await laufendeVersammlung('Saaldeckel 3', '2027-05-03');
		const lang = 'x'.repeat(201);

		await expect(meldeUeberSaal(merkmal, 'Person', lang)).rejects.toMatchObject({
			kennung: 'bemerkung_zu_lang'
		});
		await expect(
			ohneKontext((tx) => tx`SELECT saaleinstieg_melden(${merkmal}, 'Person', ${lang})`)
		).rejects.toMatchObject({ code: '23514' });
		await expect(
			ohneKontext((tx) => tx`SELECT saaleinstieg_melden(${merkmal}, ${lang}, NULL)`)
		).rejects.toMatchObject({ code: '23514' });
		expect(await zeilen(versammlung)).toBe(0);

		// 200 Zeichen gehen durch, gezählt wie `zeichenzahl()`.
		expect((await meldeUeberSaal(merkmal, 'Person', '😀'.repeat(200))).gemeldet).toBe(true);
	});
});

/** V2 (Produktentscheid 01.12.2026): die Bremse je Absender, neben dem Deckel. */
describe('meldeUeberSaal: Bremse je Absender', () => {
	it('nimmt sechzig an, verweist danach an den Eingang und lässt andere Absender frei', async () => {
		const { versammlung, merkmal } = await laufendeVersammlung('Saalbremse 1', '2027-05-04');
		const jetzt = Date.now();
		for (let i = 0; i < 60; i += 1) {
			expect((await meldeUeberSaal(merkmal, `Person ${i}`, undefined, '192.0.2.1', jetzt)).gemeldet).toBe(true);
		}
		const zuViel = meldeUeberSaal(merkmal, 'Person 61', undefined, '192.0.2.1', jetzt);
		await expect(zuViel).rejects.toMatchObject({ kennung: 'saal_gebremst' });
		await expect(zuViel).rejects.toThrow('Bitte melden Sie sich am Eingang');
		expect(await zeilen(versammlung)).toBe(60);

		expect((await meldeUeberSaal(merkmal, 'Andere', undefined, '192.0.2.2', jetzt)).gemeldet).toBe(true);
		// Ohne Adresse bremst nur der Deckel: niemand wird ausgesperrt.
		for (let i = 0; i < 61; i += 1) {
			expect((await meldeUeberSaal(merkmal, `Ohne Adresse ${i}`, undefined, null, jetzt)).gemeldet).toBe(true);
		}
		// Je Versammlung: Derselbe Absender ist an einer anderen frei.
		const andere = await laufendeVersammlung('Saalbremse 1b', '2027-05-08');
		expect((await meldeUeberSaal(andere.merkmal, 'Andere Versammlung', undefined, '192.0.2.1', jetzt)).gemeldet).toBe(true);
		expect((await meldeUeberSaal(merkmal, 'Später', undefined, '192.0.2.1', jetzt + 600_000)).gemeldet).toBe(true);
	});

	it('hält auch bei hundert gleichzeitigen Anfragen', async () => {
		const { versammlung, merkmal } = await laufendeVersammlung('Saalbremse 2', '2027-05-05');
		const jetzt = Date.now();
		const laeufe = await Promise.allSettled(
			Array.from({ length: 100 }, (_, i) => meldeUeberSaal(merkmal, `Person ${i}`, undefined, '192.0.2.3', jetzt))
		);
		expect(laeufe.filter((l) => l.status === 'fulfilled')).toHaveLength(60);
		expect(await zeilen(versammlung)).toBe(60);
	});

	it('zählt nur, was geschrieben wurde: ein erfundenes Merkmal und eine Absage verbrauchen nichts', async () => {
		const { merkmal } = await laufendeVersammlung('Saalbremse 3', '2027-05-06');
		const jetzt = Date.now();
		for (let i = 0; i < 70; i += 1) {
			expect((await meldeUeberSaal('gibt-es-nicht', `Person ${i}`, undefined, '192.0.2.4', jetzt)).gemeldet).toBe(false);
			await expect(meldeUeberSaal(merkmal, 'x', undefined, '192.0.2.4', jetzt)).rejects.toMatchObject({ kennung: 'name_zu_kurz' });
		}
		expect((await meldeUeberSaal(merkmal, 'Person', undefined, '192.0.2.4', jetzt)).gemeldet).toBe(true);
	});

	it('gilt über die Route, mit der Adresse aus der Anfrage', async () => {
		const { versammlung, merkmal } = await laufendeVersammlung('Saalbremse 4', '2027-05-07');
		const schicke = (herkunft: string | null) => {
			const daten = new FormData();
			daten.set('name', 'Erfundene Person');
			return actions.default({
				request: new Request('http://probe.invalid/e', { method: 'POST', body: daten }),
				params: { merkmal },
				locals: { herkunft }
			} as never);
		};
		for (let i = 0; i < 60; i += 1) expect(await schicke('192.0.2.5')).toEqual({ gemeldet: true });
		expect(await schicke('192.0.2.5')).toMatchObject({
			status: 400,
			data: { fehler: { nachricht: expect.stringContaining('Bitte melden Sie sich am Eingang') } }
		});
		expect(await schicke('192.0.2.6')).toEqual({ gemeldet: true });
		expect(await zeilen(versammlung)).toBe(61);
	});
});
