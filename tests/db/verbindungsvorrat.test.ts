/**
 * Der Verbindungsvorrat hält gleichzeitigen Aufrufen stand.
 *
 * Jeder Vorgang unten hält eine Transaktion offen, also eine Verbindung aus dem
 * Vorrat der ganzen Anwendung. Holte er darin eine zweite, warteten bei genug
 * gleichzeitigen Aufrufen alle aufeinander, und PostgreSQL sähe es nicht, weil
 * die Hälfte des Kreises im Treiber liegt. Geprüft wird deshalb je Vorgang mit
 * mehr Aufrufen, als der Vorrat Verbindungen hat: Alle kommen zu einem Ende,
 * und danach antwortet eine unbeteiligte Abfrage.
 *
 * Dass keine neue Stelle dazukommt, bewachen `scripts/check-verbindungen.mjs`
 * (über den Quelltext) und `verbindungsnetz.ts` (in jedem Datenbanktest).
 */
import { randomUUID } from 'node:crypto';
import type postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { alsBetreiber, inTransaktion, ohneBindung, sql } from '#lib/server/db.js';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { eroeffneVersammlung, erstelleVersammlung, schliesseVersammlung } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei, nimmVersammlungsfreigabeZurueck } from '#lib/server/freigabe.js';
import { erstelleTraktandum, haltErfordernisAmTraktandumFest } from '#lib/server/traktanden.js';
import { bestaetigeAnwesenheit } from '#lib/server/anwesenheit.js';
import {
	haltBeschlussVonHandFest,
	holeVonHandVorschau,
	oeffneAbstimmung
} from '#lib/server/abstimmung.js';
import { erhebeLage } from '#lib/server/selbstvollmacht.js';
import { holeSiegel, versiegle } from '#lib/server/siegel.js';
import { ZEITGRENZEN } from '#lib/server/migrate.js';
import { FachlicherFehler } from '#lib/domain/fehler.js';
import type { Erfordernis } from '#lib/domain/entscheidbaum.js';
import { halteSperre } from './rennen';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

const VORRAT = sql.options.max;
const AUFRUFE = VORRAT + 2;
/** So lange darf ein Stoss dauern. Gemessen sind es unter 1,5 Sekunden. */
const FRIST_MS = 5_000;

let betreiber: string;
let benutzer: string;
const handelnder = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

const EINFACHES_MEHR: Erfordernis = {
	fassung: '2026-07-30',
	juristischGegengelesen: false,
	astId: 'a-verwaltung',
	knotenId: 'k-verwaltung-gewoehnlich',
	typ: 'einfaches_mehr',
	titel: 'Einfaches Mehr',
	rechtsgrundlage: 'ZGB Art. 712m Abs. 2',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'keine',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenSchwelle: null,
	zustimmungBetroffenerNoetig: false,
	pfad: [],
	quelle: 'hergeleitet'
};

const HAENGT = Symbol('hängt');
function innert<T>(ms: number, lauf: Promise<T>): Promise<T | typeof HAENGT> {
	return Promise.race([lauf, new Promise<typeof HAENGT>((r) => setTimeout(() => r(HAENGT), ms))]);
}

/**
 * Lässt `AUFRUFE` Läufe zugleich los und verlangt, dass alle enden und der
 * Vorrat danach frei ist. Hängt er, werden die Verbindungen getrennt, damit
 * die übrigen Fälle dieser Datei für sich messen.
 */
async function stoss<T>(aufruf: (nummer: number) => Promise<T>): Promise<PromiseSettledResult<T>[]> {
	const alle = Promise.allSettled(Array.from({ length: AUFRUFE }, (_, i) => aufruf(i)));
	const ergebnis = await innert(FRIST_MS, alle);
	const unbeteiligt = await innert(1_000, sql`SELECT 1 AS ja`.execute());
	if (ergebnis === HAENGT || unbeteiligt === HAENGT) {
		await admin`
			SELECT pg_terminate_backend(pid) FROM pg_stat_activity
			 WHERE datname = current_database() AND usename = 'versammlung_app'
		`;
		await innert(3_000, alle);
	}
	expect(ergebnis, `${AUFRUFE} gleichzeitige Aufrufe enden nicht`).not.toBe(HAENGT);
	expect(unbeteiligt, 'eine unbeteiligte Abfrage bekommt keine Verbindung').not.toBe(HAENGT);
	return ergebnis as PromiseSettledResult<T>[];
}

const gelungen = (e: PromiseSettledResult<unknown>[]) => e.filter((l) => l.status === 'fulfilled').length;
/** Die Absagen, jede eine fachliche mit Kennung; eine rohe Ausnahme fällt auf. */
const absagen = (e: PromiseSettledResult<unknown>[]) =>
	e
		.filter((l): l is PromiseRejectedResult => l.status === 'rejected')
		.map((l) => (l.reason instanceof FachlicherFehler ? l.reason.kennung : String(l.reason)));

interface Haus {
	gemeinschaft: string;
	versammlung: string;
	traktandum: string;
	parteien: string[];
}

/** Zwei Parteien, eine Versammlung im Entwurf mit einem Antrag. */
async function haus(name: string, datum: string): Promise<Haus> {
	const g = await erstelleGemeinschaft(handelnder(), {
		name,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null,
		proxyByAccess: true,
		proxyByAccessSource: 'Art. 26 Reglement'
	});
	const parteien: string[] = [];
	for (const [nummer, quote] of [600, 400].entries()) {
		const e = await erstelleEinheit(handelnder(), {
			stwegId: g.id,
			kind: 'unit',
			label: `Whg ${nummer + 1}`,
			quotas: { stamm: quote },
			countsAsHead: true
		});
		const p = await erstelleEigentuemer(handelnder(), {
			stwegId: g.id,
			kind: 'natural',
			displayName: `Prüfpartei ${nummer === 0 ? 'A' : 'B'}`,
			isCommunity: false,
			representativeName: null
		});
		await ordneEigentumZu(handelnder(), e.id, p.id, '2020-01-01');
		parteien.push(p.id);
	}
	const v = await erstelleVersammlung(handelnder(), versammlungsangaben(g.id, datum));
	const t = await erstelleTraktandum(handelnder(), {
		meetingId: v.id,
		parentId: null,
		titel: 'Ersatz der Gegensprechanlage',
		art: 'abstimmung',
		antragswortlaut: 'Die Gegensprechanlage wird ersetzt.',
		antragstellerart: 'bewirtschaftung',
		betroffeneParteiIds: []
	});
	await haltErfordernisAmTraktandumFest(handelnder(), v.id, t.id, EINFACHES_MEHR);
	return { gemeinschaft: g.id, versammlung: v.id, traktandum: t.id, parteien };
}

function versammlungsangaben(stwegId: string, datum: string) {
	return {
		stwegId,
		datum,
		uhrzeit: '19:00',
		ort: 'Prüfsaal',
		art: 'ausserordentlich' as const,
		anlass: 'Prüflauf',
		stufe: 'erste' as const,
		betriebsart: 'gefuehrt' as const
	};
}

async function laufendesHaus(name: string, datum: string): Promise<Haus> {
	const h = await haus(name, datum);
	await gibVersammlungFrei(handelnder(), h.versammlung);
	await eroeffneVersammlung(handelnder(), h.versammlung);
	for (const p of h.parteien) await bestaetigeAnwesenheit(handelnder(), h.versammlung, p, 'von_hand');
	return h;
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Verbindungsvorrat');
	benutzer = await pruefbenutzer(betreiber, 'vorrat');
});

afterAll(async () => {
	await sql.end({ timeout: 1 });
	await verbindungenSchliessen();
});

describe('mehr gleichzeitige Aufrufe als Verbindungen', () => {
	it('Rücknahme der Freigabe, Versammlung unbekannt', async () => {
		const e = await stoss(() => nimmVersammlungsfreigabeZurueck(handelnder(), randomUUID()));
		expect(absagen(e)).toEqual(Array(AUFRUFE).fill('unbekannt'));
	});

	it('Freigabe derselben Versammlung: eine gelingt, die übrigen hören warum', async () => {
		const h = await haus('Vorrathaus Freigabe', '2027-03-01');
		const e = await stoss(() => gibVersammlungFrei(handelnder(), h.versammlung));
		expect(gelungen(e)).toBe(1);
		expect(new Set(absagen(e))).toEqual(new Set(['zustand_unpassend']));
	});

	it('Selbstvollmacht: die Lage auf dem Telefon, mit Auswahl und Weisungen', async () => {
		const h = await haus('Vorrathaus Telefon', '2027-03-02');
		await gibVersammlungFrei(handelnder(), h.versammlung);
		const e = await stoss(() => erhebeLage(betreiber, h.versammlung, h.parteien[0], null));
		expect(absagen(e)).toEqual([]);
		const lage = (e[0] as PromiseFulfilledResult<Awaited<ReturnType<typeof erhebeLage>>>).value;
		expect(lage.waehlbare.map((p) => p.name)).toEqual(['Prüfpartei B']);
		expect(lage.weisungen.map((w) => w.titel)).toContain('Ersatz der Gegensprechanlage');
	});

	it('Vorschau zum Beschluss von Hand auf der Leitungsseite', async () => {
		const h = await laufendesHaus('Vorrathaus Vorschau', '2027-03-03');
		const e = await stoss(() => holeVonHandVorschau(betreiber, h.versammlung, h.traktandum));
		expect(absagen(e)).toEqual([]);
	});

	it('Abstimmung eröffnen: eine gelingt', async () => {
		const h = await laufendesHaus('Vorrathaus Eröffnen', '2027-03-04');
		const e = await stoss(() => oeffneAbstimmung(handelnder(), h.versammlung, h.traktandum));
		expect(gelungen(e)).toBe(1);
		for (const a of absagen(e)) expect(a).toMatch(/^[a-z_]+$/);
	});

	it('Beschluss von Hand festhalten', async () => {
		const h = await laufendesHaus('Vorrathaus Handbeschluss', '2027-03-05');
		const e = await stoss(() =>
			haltBeschlussVonHandFest(handelnder(), h.versammlung, h.traktandum, {
				ergebnis: 'angenommen',
				zahlen: {
					erfassung: 'summen',
					koepfe: { ja: 2, nein: 0, enthaltung: 0 },
					quoten: { ja: 1000, nein: 0, enthaltung: 0 }
				}
			})
		);
		expect(gelungen(e)).toBeGreaterThan(0);
		for (const a of absagen(e)) expect(a).toMatch(/^[a-z_]+$/);
	});

	it('Versammlungen anlegen, wenn es eine frühere gibt', async () => {
		const h = await haus('Vorrathaus Anlegen', '2027-03-06');
		const e = await stoss((i) =>
			erstelleVersammlung(handelnder(), {
				...versammlungsangaben(h.gemeinschaft, `2027-04-${String(i + 1).padStart(2, '0')}`),
				art: 'ordentlich',
				anlass: undefined
			})
		);
		expect(absagen(e)).toEqual([]);
	});

	it('Versiegeln: eines gelingt, die übrigen hören sofort Bescheid', async () => {
		const h = await laufendesHaus('Vorrathaus Siegel', '2027-03-07');
		await schliesseVersammlung(handelnder(), h.versammlung);
		const e = await stoss(() => versiegle(handelnder(), h.versammlung, '2027-03-07 22:00:00'));
		expect(gelungen(e)).toBe(1);
		// Wer erst nach dem Siegel an die Reihe kommt, hört die gewöhnliche Absage.
		for (const a of absagen(e)) expect(['wird_versiegelt', 'schon_versiegelt']).toContain(a);
	});

	it('Versiegeln, während andere auf dieselbe Versammlung warten', async () => {
		const h = await laufendesHaus('Vorrathaus Warteschlange', '2027-03-08');
		await schliesseVersammlung(handelnder(), h.versammlung);
		// Das Siegel kommt zuerst und hält die Zeile; die übrigen füllen den Vorrat.
		const e = await stoss<unknown>((i) =>
			i === 0
				? versiegle(handelnder(), h.versammlung, '2027-03-08 22:00:00')
				: nimmVersammlungsfreigabeZurueck(handelnder(), h.versammlung)
		);
		expect(e[0].status).toBe('fulfilled');
		expect(new Set(absagen(e))).toEqual(new Set(['zustand_unpassend']));
		expect(await holeSiegel(betreiber, h.versammlung)).not.toBeNull();
	});
});

describe('eine Transaktion, deren Verbindung verloren geht, beendet den Prozess nicht', () => {
	type Tx = postgres.TransactionSql;
	const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));
	const trenne = async (tx: Tx) => {
		const [{ pid }] = await tx<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
		return () => admin`SELECT pg_terminate_backend(${pid})`;
	};
	/** Die Verbindung geht, während der Rückruf auf etwas anderes wartet. */
	const untaetig = async (tx: Tx) => {
		await (await trenne(tx))();
		await warte(300);
	};
	/** Die Verbindung geht, während eine Abfrage unterwegs ist. */
	const unterwegs = async (tx: Tx) => {
		const los = await trenne(tx);
		// `execute`, weil eine Abfrage sonst erst läuft, wenn jemand auf sie wartet.
		setTimeout(() => void los().execute(), 100);
		await tx`SELECT pg_sleep(5)`;
	};
	const wege: [string, (arbeit: (tx: Tx) => Promise<unknown>) => Promise<unknown>][] = [
		['alsBetreiber', (arbeit) => alsBetreiber(betreiber, arbeit)],
		['ohneBindung', (arbeit) => ohneBindung(arbeit)],
		['inTransaktion', (arbeit) => inTransaktion(arbeit)],
		['Sicherungspunkt', (arbeit) => alsBetreiber(betreiber, (tx) => tx.savepoint((sp) => arbeit(sp)))]
	];
	const ablaeufe: [string, (tx: Tx) => Promise<unknown>][] = [
		['untätig, dann fertig', untaetig],
		['untätig, dann eine Abfrage', async (tx) => (await untaetig(tx), tx`SELECT 1`)],
		['während einer Abfrage', unterwegs],
		['während einer Abfrage, Fehler gefangen, weitergefragt', async (tx) => (await unterwegs(tx).catch(() => undefined), tx`SELECT 1`)],
		['während einer Abfrage, mit Geschwister', async (tx) => Promise.all([unterwegs(tx), warte(50).then(() => tx`SELECT 1`)])]
	];
	/** Die Verbindung reisst in einem Befehl, den der Treiber selbst schickt. */
	it('Sicherungspunkt: während `rollback to`, Fehler gefangen, weitergefragt', async () => {
		const entwischt: unknown[] = [];
		const merke = (fehler: unknown) => entwischt.push(fehler);
		const andere = process.listeners('uncaughtException');
		process.removeAllListeners('uncaughtException');
		process.on('uncaughtException', merke);
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			const lauf = alsBetreiber(betreiber, async (tx) => {
				const los = await trenne(tx);
				await tx
					.savepoint(async () => {
						// Getrennt, bevor der Treiber `rollback to` schickt, aber ohne
						// einen Umlauf dazwischen: Der Befehl trifft die tote Leitung.
						await los();
						throw new Error('Prüflauf');
					})
					.catch(() => undefined);
				await tx`SELECT 1`;
			});
			await expect(innert(3_000, lauf)).rejects.toThrow();
			await warte(500);
			expect(entwischt).toEqual([]);
		} finally {
			process.off('uncaughtException', merke);
			for (const h of andere) process.on('uncaughtException', h);
			vi.restoreAllMocks();
		}
	});

	const faelle = wege.flatMap(([weg, oeffne]) => ablaeufe.map(([ablauf, arbeit]) => [weg, ablauf, oeffne, arbeit] as const));

	it.each(faelle)('%s: %s', async (_weg, _ablauf, oeffne, arbeit) => {
		// Eine Ausnahme ausserhalb jedes Versprechens beendete den Prozess; hier
		// wird sie gezählt, damit der Fall sie selbst meldet.
		const entwischt: unknown[] = [];
		const merke = (fehler: unknown) => entwischt.push(fehler);
		const andere = process.listeners('uncaughtException');
		process.removeAllListeners('uncaughtException');
		process.on('uncaughtException', merke);
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			await expect(innert(3_000, oeffne(arbeit))).rejects.toThrow();
			await warte(500);
			expect(entwischt).toEqual([]);
			/*
			 * Die Anwendung antwortet weiter. **Höchstens eine** Abfrage darf noch
			 * scheitern: Eine Verbindung, die mitten in einer Abfrage abriss, meldet
			 * nach dem Wiederaufbau ihre alte Fehlermeldung einmal nach (Eigenheit
			 * von postgres.js 3.4.9).
			 */
			const antwort = () => innert(1_000, sql`SELECT 1 AS ja`.execute());
			expect(await antwort().catch(antwort)).toMatchObject([{ ja: 1 }]);
		} finally {
			process.off('uncaughtException', merke);
			for (const h of andere) process.on('uncaughtException', h);
			vi.restoreAllMocks();
		}
	});
});

it('ein roher Datenbankfehler nennt die Stelle seiner Abfrage', async () => {
	async function dieseStelle(tx: postgres.TransactionSql) {
		await tx`SELECT gibt_es_nicht()`;
	}
	const fehler = await alsBetreiber(betreiber, dieseStelle).catch((f: Error) => f);
	expect((fehler as Error).stack).toContain('dieseStelle');
});

describe('Zeitgrenzen der Anwendungsrolle', () => {
	it('gelten für jede Verbindung der Anwendung', async () => {
		const [z] = await sql`
			SELECT current_setting('lock_timeout')::interval = ${ZEITGRENZEN.lock_timeout}::interval AS sperre,
			       current_setting('idle_in_transaction_session_timeout')::interval
			         = ${ZEITGRENZEN.idle_in_transaction_session_timeout}::interval AS untaetig
		`;
		expect(z).toEqual({ sperre: true, untaetig: true });
	});

	it('machen aus zu langem Warten eine Absage mit Satz, und nichts ist geschrieben', async () => {
		const h = await haus('Vorrathaus Grenze', '2027-03-09');
		const sperre = await halteSperre((tx) => tx`SELECT 1 FROM meeting WHERE id = ${h.versammlung} FOR UPDATE`);
		try {
			const lauf = alsBetreiber(betreiber, async (tx) => {
				// Nicht die vollen zehn Sekunden abwarten; der Weg ist derselbe.
				await tx`SELECT set_config('lock_timeout', '100ms', true)`;
				await tx`UPDATE meeting SET location = 'Anderswo' WHERE id = ${h.versammlung}`;
			});
			await expect(lauf).rejects.toMatchObject({ kennung: 'gerade_belegt' });
		} finally {
			await sperre.loesen();
		}
		const [m] = await admin`SELECT location FROM meeting WHERE id = ${h.versammlung}`;
		expect(m.location).toBe('Prüfsaal');
	});
});
