/**
 * Obergrenzen am Eingang: Dateien, Texte, Verlauf und fremde Antworten.
 *
 * Gemeinsam ist allen: Die Absage kommt dort, wo jemand etwas eingibt, und nie
 * erst beim Versiegeln. Eine geschlossene Versammlung muss sich immer
 * versiegeln lassen.
 */
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import {
	eroeffneVersammlung,
	erstelleVersammlung,
	schliesseVersammlung,
	stelleAufTraktandum
} from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erstelleTraktandum, haltErfordernisAmTraktandumFest } from '#lib/server/traktanden.js';
import { bearbeiteGeschaeft, erstelleGeschaeft } from '#lib/server/geschaeft.js';
import { erstelleVersammlungstag, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import { gibStimmenAb, oeffneAbstimmung } from '#lib/server/abstimmung.js';
import { trageBetroffeneEin } from '#lib/server/betroffene.js';
import { erklaereAusstand } from '#lib/server/ausstand.js';
import { erfasseVeto } from '#lib/server/veto.js';
import {
	bestaetigeAnwesenheit,
	erfasseVerlassenDerVersammlung,
	lasseEinMitVertretungen
} from '#lib/server/anwesenheit.js';
import { haengeAn } from '#lib/server/anhaenge.js';
import { erfasseVollmacht, haengeNachweisAn, holeParteien } from '#lib/server/vollmacht.js';
import { erklaere, setzeWeisungen, widerrufeEigene } from '#lib/server/selbstvollmacht.js';
import { halteWeisungFest } from '#lib/server/weisung.js';
import { erzeugeProtokollentwurf, speichereProtokoll } from '#lib/server/protokoll.js';
import { speichereTraktandenordnung } from '#lib/server/traktandenordnung.js';
import { erzeugeVorbereitungspaket } from '#lib/server/vorbereitungspaket.js';
import { erzeugeGeraeteschluessel } from '#lib/server/saalgeraet.js';
import { holePaket, versiegle } from '#lib/server/siegel.js';
import { pruefePaket } from '#lib/server/paketpruefung.js';
import { probeDienst } from '#lib/server/zeitstempel.js';
import { pruefeStufenanruf } from '#lib/server/ki.js';
import { holeLiegenschaften } from '#lib/server/immotool.js';
import { beginneAnmeldung, holePerson } from '#lib/server/authentik.js';
import { actions as uebernahme } from '../../src/routes/gemeinschaften/[id=kennung]/uebernahme/+page.server';
import { actions as einheitenseite } from '../../src/routes/gemeinschaften/[id=kennung]/einheiten/+page.server';
import { mitgliederAusFormular } from '#lib/server/mitgliedsgemeinschaften.js';
import { waehleErfordernis } from '#lib/domain/entscheidbaum.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import { stelleUmgebung } from './env-ersatz';
import { entpacke } from './zip';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

const MB = 1024 * 1024;
const NAMEN = ['Aebi', 'Bucher', 'Christen', 'Duss'] as const;
type Name = (typeof NAMEN)[number];

let betreiber: string;
let benutzer: string;
const h = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

function mehr(knoten: string) {
	const e = waehleErfordernis(holeRegelwerk(), knoten).ergebnis;
	if (!e) throw new Error(`Knoten ${knoten} ohne Erfordernis`);
	return e;
}

async function lage(
	name: string,
	o: { bis?: 'entwurf' | 'freigegeben' | 'laufend'; knoten?: string; anzahl?: number } = {}
) {
	const g = await erstelleGemeinschaft(h(), {
		name,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null,
		proxyByAccess: true,
		proxyByAccessSource: 'Art. 26 Reglement'
	} as never);
	const einheiten: string[] = [];
	for (const [i, wer] of NAMEN.entries()) {
		const e = await erstelleEinheit(h(), {
			stwegId: g.id, kind: 'unit', label: `Whg ${i + 1}`, quotas: { stamm: 250 }, countsAsHead: true
		});
		const p = await erstelleEigentuemer(h(), {
			stwegId: g.id, kind: 'natural', displayName: wer, isCommunity: false, representativeName: null
		});
		await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
		einheiten.push(e.id);
	}
	const v = await erstelleVersammlung(h(), {
		stwegId: g.id, datum: '2027-03-01', uhrzeit: '19:00', ort: 'Prüfsaal',
		art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
	});
	const t = await erstelleTraktandum(h(), {
		meetingId: v.id, titel: 'Antrag', art: 'abstimmung',
		antragswortlaut: 'Der Antrag wird angenommen.', antragstellerart: 'bewirtschaftung'
	});
	await haltErfordernisAmTraktandumFest(h(), v.id, t.id, mehr(o.knoten ?? 'k-verwaltung-gewoehnlich'));
	const p = {} as Record<Name, { id: string; parteiId: string }>;
	if (o.bis !== 'entwurf') {
		await gibVersammlungFrei(h(), v.id);
		for (const m of await holeParteien(betreiber, v.id)) p[m.name as Name] = m;
	}
	if (o.bis === 'laufend') await eroeffneVersammlung(h(), v.id);
	return { stweg: g.id, id: v.id, t: t.id, p, einheiten };
}

const pdf = (kennzeichen: string) =>
	new File([`%PDF-1.4\n% ${kennzeichen}\n%%EOF\n`], `${kennzeichen}.pdf`, { type: 'application/pdf' });

/** Eine schon angehängte Datei dieser Grösse, ohne sie wirklich zu schreiben. */
async function belege(l: { stweg: string }, art: string, gegenstand: string, groesse: number, pruefsumme?: string) {
	const summe = pruefsumme ?? (randomUUID() + randomUUID()).replaceAll('-', '');
	await admin`
		INSERT INTO attachment (operator_id, stweg_id, subject_type, subject_id,
		                        checksum, original_name, content_type, size_bytes, uploaded_by)
		VALUES (${betreiber}, ${l.stweg}, ${art}, ${gegenstand}, ${summe}, 'beleg.pdf',
		        'application/pdf', ${groesse}, ${benutzer})
	`;
}

const zaehle = async (gegenstand: string, art?: string) => {
	const [z] = await admin<{ n: number }[]>`
		SELECT count(*)::int AS n FROM audit_entry
		 WHERE subject_id = ${gegenstand} AND (${art ?? null}::text IS NULL OR event_type = ${art ?? null})
	`;
	return z.n;
};

beforeAll(async () => {
	betreiber = await pruefbetreiber('Obergrenzen');
	benutzer = await pruefbenutzer(betreiber, 'grenzleitung');
});
afterAll(verbindungenSchliessen);

describe('Die Dateien einer Versammlung zusammen', () => {
	it('Unterlagen bis 75 MB, die Absage nennt den Ausweg', async () => {
		const l = await lage('Unterlagen', { bis: 'entwurf' });
		await belege(l, 'agenda_item', l.t, 40 * MB);
		await belege(l, 'meeting', l.id, 35 * MB - 10);
		await expect(haengeAn(h(), l.id, 'meeting', l.id, pdf('zuviel'))).rejects.toThrow(
			/75 MB.*kleinere Datei/s
		);
	});

	it('Unterlagen und Nachweise zusammen bis 90 MB; am Einlass bleibt das vorgelegte Original', async () => {
		const l = await lage('Nachweise', { bis: 'laufend' });
		await belege(l, 'meeting', l.id, 75 * MB);
		const v = await erfasseVollmacht(h(), l.id, { vertreteneId: l.p.Aebi.id, bevollmaechtigtId: l.p.Bucher.id });
		await haengeNachweisAn(h(), l.id, v.id, pdf('passt'));
		await belege(l, 'proxy', v.id, 15 * MB - 30);
		await expect(haengeNachweisAn(h(), l.id, v.id, pdf('nachweis-zu-viel'))).rejects.toThrow(
			/90 MB.*«Original hat vorgelegen»/s
		);
		await expect(
			lasseEinMitVertretungen(h(), l.id, l.p.Christen.parteiId, {
				vertritt: [l.p.Duss.id], nachweisVorgelegt: false, dateien: [pdf('einlass-zu-viel')]
			} as never)
		).rejects.toThrow(/90 MB.*ohne Datei/s);
		await lasseEinMitVertretungen(h(), l.id, l.p.Christen.parteiId, {
			vertritt: [l.p.Duss.id], nachweisVorgelegt: true
		} as never);
	});

	it('dieselbe Datei zählt einmal', async () => {
		const l = await lage('Einmal gezählt', { bis: 'laufend' });
		const summe = 'a'.repeat(64);
		const v = await erfasseVollmacht(h(), l.id, { vertreteneId: l.p.Aebi.id, bevollmaechtigtId: l.p.Bucher.id });
		for (let i = 0; i < 12; i++) await belege(l, 'proxy', v.id, 9 * MB, summe);
		await haengeNachweisAn(h(), l.id, v.id, pdf('noch-platz'));
		// Dieselbe Datei nochmals an dieselbe Vollmacht: nichts Neues, kein Eintrag.
		const vorher = await zaehle(v.id);
		await haengeNachweisAn(h(), l.id, v.id, pdf('noch-platz'));
		expect(await zaehle(v.id)).toBe(vorher);
	});

	it('zählt auch die Anzahl, damit das Paket lesbar bleibt', async () => {
		const l = await lage('Anzahl', { bis: 'entwurf' });
		await admin`
			INSERT INTO attachment (operator_id, stweg_id, subject_type, subject_id,
			                        checksum, original_name, content_type, size_bytes, uploaded_by)
			SELECT ${betreiber}, ${l.stweg}, 'meeting', ${l.id}, encode(sha256(('n' || i)::bytea), 'hex'),
			       'klein.pdf', 'application/pdf', 10, ${benutzer} FROM generate_series(1, 500) i
		`;
		await expect(haengeAn(h(), l.id, 'meeting', l.id, pdf('eine-mehr'))).rejects.toThrow(/500 Dateien/);
	});

	it('die Abgabe an das Notebook rechnet vor dem Lesen, samt den Verträgen der Gemeinschaft', async () => {
		const l = await lage('Abgabe');
		const [n] = await admin<{ id: string }[]>`
			INSERT INTO usufruct (id, unit_id, stweg_id, operator_id, holder_name, valid_from, has_agreement)
			VALUES (uuidv7(), ${l.einheiten[0]}, ${l.stweg}, ${betreiber}, 'Nutzende Person', '2020-01-01', false)
			RETURNING id
		`;
		for (let i = 0; i < 20; i++) await belege(l, 'usufruct', n.id, 10 * MB);
		await expect(
			erzeugeVorbereitungspaket(betreiber, l.id, {
				abgabeId: randomUUID(), herkunft: null, jetzt: '2027-02-01 10:00:00',
				geraetSchluessel: erzeugeGeraeteschluessel().encPublic
			})
		).rejects.toThrow(/zu gross/);
	});

	it('ein Blatt für mehrere Vollmachten liegt einmal im Paket und nennt alle', async () => {
		const l = await lage('Ein Blatt', { bis: 'laufend' });
		await lasseEinMitVertretungen(h(), l.id, l.p.Aebi.parteiId, {
			vertritt: [l.p.Bucher.id, l.p.Christen.id], nachweisVorgelegt: false, dateien: [pdf('sammelvollmacht')]
		} as never);
		await schliesseVersammlung(h(), l.id);
		await versiegle(h(), l.id, '2027-03-01 21:00:00');
		const paket = (await holePaket(betreiber, l.id)) as Uint8Array;
		const dateien = entpacke(paket);
		const manifest = JSON.parse(Buffer.from(dateien.get('manifest.json')!).toString()) as {
			eintraege: { pfad: string; beschreibung: string }[];
		};
		const blaetter = manifest.eintraege.filter((e) => e.pfad.startsWith('vollmachten/'));
		expect(blaetter).toHaveLength(1);
		expect(blaetter[0].beschreibung).toMatch(/Bucher/);
		expect(blaetter[0].beschreibung).toMatch(/Christen/);
		expect((await pruefePaket(betreiber, paket, null, null)).satz).toMatch(/^Das Siegel hält/);
	});
});

describe('Freie Texte haben eine Höchstlänge', () => {
	const antrag = (l: { id: string }, felder: Record<string, string>) =>
		erstelleTraktandum(h(), {
			meetingId: l.id, titel: 'Langer Antrag', art: 'abstimmung',
			antragswortlaut: 'Kurz.', antragstellerart: 'bewirtschaftung', ...felder
		} as never);

	it('Wortlaut 5000, Inhalt 20 000 und Kurzfassung 600 Zeichen', async () => {
		const l = await lage('Texte', { bis: 'entwurf' });
		await antrag(l, { antragswortlaut: '😀'.repeat(5000), inhalt: 'i'.repeat(20_000), kurzfassung: 'k'.repeat(600) });
		await expect(antrag(l, { antragswortlaut: 'w'.repeat(5001) })).rejects.toThrow(/5000 Zeichen/);
		await expect(antrag(l, { inhalt: 'i'.repeat(20_001) })).rejects.toThrow(/20.000 Zeichen/);
		await expect(antrag(l, { kurzfassung: 'k'.repeat(601) })).rejects.toThrow(/600 Zeichen/);
	});

	it('gilt auch für das Geschäft des gemeinsamen Abends', async () => {
		const l = await lage('Abend', { bis: 'entwurf' });
		const tag = await erstelleVersammlungstag(h(), {
			bezeichnung: 'Abend', datum: '2027-03-01', uhrzeit: '19:00', ort: 'Prüfsaal',
			art: 'ordentlich', betriebsart: 'gefuehrt'
		});
		await nimmInTagAuf(h(), tag.id, l.id, 0);
		const geschaeft = (f: object) =>
			erstelleGeschaeft(h(), tag.id, {
				titel: 'Gemeinsam', antragswortlaut: 'Kurz.', art: 'abstimmung', meetingIds: [l.id], ...f
			});
		await expect(geschaeft({ antragswortlaut: 'w'.repeat(5001) })).rejects.toThrow(/5000 Zeichen/);
		const g = await geschaeft({});
		await expect(
			bearbeiteGeschaeft(h(), tag.id, g.id, {
				titel: 'Gemeinsam', antragswortlaut: 'w'.repeat(5001), art: 'abstimmung'
			})
		).rejects.toThrow(/5000 Zeichen/);
		await expect(geschaeft({ titel: 't'.repeat(301) })).rejects.toThrow(/300 Zeichen/);
		await expect(geschaeft({ inhalt: 'i'.repeat(20_001) })).rejects.toThrow(/20.000 Zeichen/);
	});

	it('Protokoll 500 000 Zeichen', async () => {
		const l = await lage('Protokoll', { bis: 'laufend' });
		await schliesseVersammlung(h(), l.id);
		await erzeugeProtokollentwurf(h(), l.id, '2027-03-02T08:00:00.000Z');
		await expect(speichereProtokoll(h(), l.id, 'p'.repeat(500_001))).rejects.toThrow(/500.000 Zeichen/);
		await speichereProtokoll(h(), l.id, 'p'.repeat(500_000));
	});

	it('Bemerkung zur Weisung 500 Zeichen, bei jeder Herkunft', async () => {
		const l = await lage('Weisung');
		for (const [haltung, herkunft] of [['ja', 'erklaerung'], ['frei', 'frei']] as const) {
			await expect(
				halteWeisungFest(h(), l.id, {
					traktandumId: l.t, parteiId: l.p.Aebi.parteiId, haltung, herkunft, bemerkung: 'b'.repeat(501)
				})
			).rejects.toThrow(/500 Zeichen/);
		}
	});

	it('steht auch in der Datenbank', async () => {
		const l = await lage('Tabelle', { bis: 'entwurf' });
		const zuLang = (spalte: string, laenge: number) =>
			admin`UPDATE agenda_item SET ${admin(spalte)} = repeat('x', ${laenge}) WHERE id = ${l.t}`;
		await expect(zuLang('motion_text', 5001)).rejects.toThrow(/check constraint/);
		await expect(zuLang('body', 20_001)).rejects.toThrow(/check constraint/);
		await expect(zuLang('summary', 601)).rejects.toThrow(/check constraint/);
		const schranken = await admin<{ name: string; zahl: number }[]>`
			SELECT conname AS name, substring(pg_get_constraintdef(oid) FROM '<= ([0-9]+)')::int AS zahl
			  FROM pg_constraint
			 WHERE conrelid IN ('business'::regclass, 'instruction'::regclass, 'minutes'::regclass, 'minutes_version'::regclass)
			   AND contype = 'c' AND conname LIKE '%hoechstens'
		`;
		expect(Object.fromEntries(schranken.map((s) => [s.name, s.zahl]))).toEqual({
			business_inhalt_hoechstens: 20_000,
			business_wortlaut_hoechstens: 5000,
			instruction_bemerkung_hoechstens: 500,
			minutes_text_hoechstens: 2_000_000,
			minutes_version_bemerkung_hoechstens: 500,
			minutes_version_text_hoechstens: 2_000_000
		});
	});
});

describe('Unverändert wird nichts geschrieben, geändert höchstens zwanzigmal', () => {
	const WAHL = ['ja', 'nein'] as const;

	it('Weisungen über den persönlichen Zugang', async () => {
		const l = await lage('Weisungen');
		const v = await erklaere(betreiber, l.id, l.p.Aebi.parteiId, { bevollmaechtigtId: l.p.Bucher.id }, null);
		const weise = (wahl: string) =>
			setzeWeisungen(betreiber, l.id, l.p.Aebi.parteiId, [{ traktandumId: l.t, wahl }], null);
		await setzeWeisungen(betreiber, l.id, l.p.Aebi.parteiId, [], null);
		expect(await zaehle(v.id, 'proxy.instructions.set')).toBe(0);
		await weise('ja');
		const nach = await zaehle(v.id);
		await weise('ja');
		expect(await zaehle(v.id)).toBe(nach);
		// Doppelt genannt zählt einmal, die letzte gilt.
		const doppelt = [{ traktandumId: l.t, wahl: 'nein' }, { traktandumId: l.t, wahl: 'ja' }];
		expect(await setzeWeisungen(betreiber, l.id, l.p.Aebi.parteiId, doppelt, null)).toBe(1);
		expect(await zaehle(v.id)).toBe(nach);
		for (let i = 1; i <= 20; i++) await weise(WAHL[i % 2]);
		await expect(weise('nein')).rejects.toThrow(/zurücknehmen und mit neuen Weisungen/);
		// Unverändert geht weiter durch, und der genannte Weg auch.
		await weise('ja');
		await widerrufeEigene(betreiber, l.id, l.p.Aebi.parteiId, null);
		await erklaere(betreiber, l.id, l.p.Aebi.parteiId, {
			bevollmaechtigtId: l.p.Bucher.id, weisungen: [{ traktandumId: l.t, wahl: 'nein' }]
		}, null);
		await weise('ja');
	});

	it('Vollmacht erteilen und zurücknehmen im Wechsel', async () => {
		const l = await lage('Hin und Her');
		const erteile = () => erklaere(betreiber, l.id, l.p.Aebi.parteiId, { bevollmaechtigtId: l.p.Bucher.id }, null);
		let gelungen = 0;
		await expect(
			(async () => {
				for (let i = 0; i < 30; i++) {
					await erteile();
					gelungen++;
					await widerrufeEigene(betreiber, l.id, l.p.Aebi.parteiId, null);
				}
			})()
		).rejects.toThrow(/Bewirtschaftung/);
		expect(gelungen).toBe(21);
		// Die Bewirtschaftung kann weiter.
		await erfasseVollmacht(h(), l.id, { vertreteneId: l.p.Aebi.id, bevollmaechtigtId: l.p.Bucher.id });
	}, 60_000);

	it('Stimmen am eigenen Gerät; die Sitzungsleitung kann weiter erfassen', async () => {
		const l = await lage('Stimmen', { bis: 'laufend' });
		for (const n of NAMEN) await bestaetigeAnwesenheit(h(), l.id, l.p[n].parteiId, 'von_hand');
		await stelleAufTraktandum(h(), l.id, l.t);
		const runde = (await oeffneAbstimmung(h(), l.id, l.t)).id;
		const stimme = (wahl: 'yes' | 'no', leitung = false) =>
			gibStimmenAb(h(), l.id, [{ parteiId: l.p.Aebi.parteiId, wahl }], leitung, leitung ? 'Mündlich erklärt' : null);
		const zeilen = async () =>
			(await admin<{ n: number }[]>`SELECT count(*)::int AS n FROM vote WHERE round_id = ${runde}`)[0].n;
		await stimme('yes');
		await stimme('yes');
		expect(await zeilen()).toBe(1);
		// Von der Leitung erfasst, danach selbst bestätigt: Das ist eine neue Angabe.
		await stimme('yes', true);
		await stimme('yes');
		expect(await zeilen()).toBe(3);
		for (let i = 0; i < 19; i++) await stimme(i % 2 ? 'yes' : 'no');
		await expect(stimme('yes')).rejects.toThrow(/Sitzungsleitung/);
		await stimme('no');
		await stimme('yes', true);
		expect(await zeilen()).toBe(23);
	}, 60_000);

	it('dieselbe Wahl nach Weggang und Rückkehr ist eine neue Stimme', async () => {
		const l = await lage('Rückkehr', { bis: 'laufend' });
		for (const n of NAMEN) await bestaetigeAnwesenheit(h(), l.id, l.p[n].parteiId, 'von_hand');
		await stelleAufTraktandum(h(), l.id, l.t);
		const runde = (await oeffneAbstimmung(h(), l.id, l.t)).id;
		const ja = () =>
			gibStimmenAb(h(), l.id, [{ parteiId: l.p.Aebi.parteiId, wahl: 'yes' }], true, 'Mündlich erklärt');
		const zeilen = async () =>
			(await admin<{ n: number }[]>`SELECT count(*)::int AS n FROM vote WHERE round_id = ${runde}`)[0].n;
		await ja();
		await ja();
		expect(await zeilen()).toBe(1);
		await erfasseVerlassenDerVersammlung(h(), l.id, l.p.Aebi.parteiId);
		await bestaetigeAnwesenheit(h(), l.id, l.p.Aebi.parteiId, 'von_hand');
		await ja();
		expect(await zeilen()).toBe(2);
	});

	it('was die Vertretung geändert hat, zählt der vertretenen Partei nicht', async () => {
		const l = await lage('Vertretung zählt eigens', { bis: 'laufend' });
		await lasseEinMitVertretungen(h(), l.id, l.p.Bucher.parteiId, {
			vertritt: [l.p.Aebi.id], nachweisVorgelegt: true
		} as never);
		await bestaetigeAnwesenheit(h(), l.id, l.p.Christen.parteiId, 'von_hand');
		await stelleAufTraktandum(h(), l.id, l.t);
		await oeffneAbstimmung(h(), l.id, l.t);
		const stimme = (wahl: 'yes' | 'no', ausgeuebtVon: string | null) =>
			gibStimmenAb(h(), l.id, [{ parteiId: l.p.Aebi.parteiId, wahl, ausgeuebtVon }], false);
		for (let i = 0; i < 21; i++) await stimme(i % 2 ? 'yes' : 'no', l.p.Bucher.id);
		await expect(stimme('yes', l.p.Bucher.id)).rejects.toThrow(/Sitzungsleitung/);
		await bestaetigeAnwesenheit(h(), l.id, l.p.Aebi.parteiId, 'von_hand');
		expect((await stimme('no', null)).zeilen).toBe(1);
	}, 60_000);

	it('Zustimmung der Betroffenen', async () => {
		const l = await lage('Betroffene', { bis: 'laufend', knoten: 'k-nutzungsrecht-zuteilung' });
		for (const n of NAMEN) await bestaetigeAnwesenheit(h(), l.id, l.p[n].parteiId, 'von_hand');
		await stelleAufTraktandum(h(), l.id, l.t);
		await trageBetroffeneEin(h(), l.id, l.t, [l.p.Duss.parteiId]);
		await erklaereAusstand(h(), l.id, l.t, l.p.Duss.parteiId, 'Wird entschädigt.');
		const runde = (await oeffneAbstimmung(h(), l.id, l.t)).id;
		const veto = (entscheid: 'ja' | 'nein', weg: 'telefon' | 'leitung' = 'telefon') =>
			erfasseVeto(h(), l.id, l.t, l.p.Duss.parteiId, { entscheid, weg, erfasstDurch: 'Duss' });
		const zeilen = async () =>
			(await admin<{ n: number }[]>`SELECT count(*)::int AS n FROM veto WHERE round_id = ${runde}`)[0].n;
		await veto('ja');
		await veto('ja');
		expect(await zeilen()).toBe(1);
		for (let i = 1; i <= 20; i++) await veto(WAHL[i % 2]);
		await expect(veto('nein')).rejects.toThrow(/Sitzungsleitung/);
		await veto('nein', 'leitung');
		expect(await zeilen()).toBe(22);
	}, 60_000);
});

describe('Der Verlauf', () => {
	it('lässt sich auch mit mehr als 10 000 Einträgen versiegeln', async () => {
		const l = await lage('Langer Verlauf', { bis: 'laufend' });
		await admin`
			INSERT INTO audit_entry (operator_id, actor_label, event_type, subject_type, subject_id, detail)
			SELECT ${betreiber}, 'Prüflauf', 'meeting.updated', 'meeting', ${l.id}, '{}'::jsonb
			  FROM generate_series(1, 10100)
		`;
		await schliesseVersammlung(h(), l.id);
		const beginn = Date.now();
		await versiegle(h(), l.id, '2027-03-01 21:00:00');
		console.log(`Siegel mit 10 100 Einträgen: ${Date.now() - beginn} ms`);
		const dateien = entpacke((await holePaket(betreiber, l.id)) as Uint8Array);
		const verlauf = JSON.parse(Buffer.from(dateien.get('daten/verlauf.json')!).toString()) as unknown[];
		expect(verlauf.length).toBeGreaterThan(10_100);
		const paket = (await holePaket(betreiber, l.id)) as Uint8Array;
		console.log(`Paket mit ${verlauf.length} Einträgen: ${(paket.length / MB).toFixed(1)} MB`);
		expect((await pruefePaket(betreiber, paket, null, null)).satz).toMatch(/^Das Siegel hält/);
	}, 120_000);
});

describe('Antworten fremder Dienste', () => {
	let server: Server;
	let url: string;
	let gesendet = 0;

	beforeAll(async () => {
		// Gültiges JSON mit 40 MB Füllung: ohne Grenze wird es ganz gelesen.
		server = createServer((anfrage, antwort) => {
			anfrage.resume();
			antwort.writeHead(200, { 'content-type': 'application/json' });
			antwort.write('{"x":"');
			const stueck = Buffer.alloc(MB, 'x');
			gesendet = 0;
			const weiter = () => {
				while (gesendet < 40 && !antwort.destroyed) {
					gesendet++;
					if (!antwort.write(stueck)) return void antwort.once('drain', weiter);
				}
				if (!antwort.destroyed) antwort.end('"}');
			};
			weiter();
		});
		await new Promise<void>((auf) => server.listen(0, '127.0.0.1', auf));
		url = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
	});
	afterAll(() => {
		stelleUmgebung({
			VERSAMMLUNG_IMMOTOOL_URL: undefined, VERSAMMLUNG_IMMOTOOL_TOKEN: undefined,
			AUTHENTIK_ISSUER: undefined, AUTHENTIK_CLIENT_ID: undefined, AUTHENTIK_CLIENT_SECRET: undefined
		});
		server.closeAllConnections();
		server.close();
	});

	const ZU_GROSS = /grösser als \d+ MB/;

	it('Zeitstempel', async () => {
		const e = await probeDienst({ url, name: 'Probe', fingerabdruecke: [] } as never, 'a'.repeat(64));
		expect(e.zustand).toBe('gescheitert');
		expect(e.bemerkung).toMatch(ZU_GROSS);
		expect(gesendet).toBeLessThan(20);
	});

	it('Sprachmodell', async () => {
		const e = await pruefeStufenanruf({ name: 'Probe', url, modell: 'm', schluessel: null, geduldMs: 10_000 } as never);
		expect(e.ok).toBe(false);
		expect(e.bemerkung).toMatch(ZU_GROSS);
	});

	it('immotool', async () => {
		stelleUmgebung({ VERSAMMLUNG_IMMOTOOL_URL: url, VERSAMMLUNG_IMMOTOOL_TOKEN: 'probe' });
		await expect(holeLiegenschaften()).rejects.toThrow(ZU_GROSS);
	});

	it('Authentik', async () => {
		stelleUmgebung({ AUTHENTIK_ISSUER: url, AUTHENTIK_CLIENT_ID: 'probe', AUTHENTIK_CLIENT_SECRET: 'probe' });
		await expect(beginneAnmeldung('http://127.0.0.1/zurueck')).rejects.toThrow(ZU_GROSS);
	});

	it.each(['token', 'person'])('Authentik, wenn erst der Schritt «%s» zu viel schickt', async (gross) => {
		const haus = createServer((anfrage, antwort) => {
			anfrage.resume();
			const pfad = anfrage.url!.slice(1);
			const basis = `http://127.0.0.1:${(haus.address() as { port: number }).port}`;
			antwort.writeHead(200, { 'content-type': 'application/json' });
			antwort.end(
				JSON.stringify({
					...(pfad === gross ? { fuellung: 'x'.repeat(3 * MB) } : {}),
					token_endpoint: `${basis}/token`, userinfo_endpoint: `${basis}/person`,
					access_token: 'probe', sub: 'probe'
				})
			);
		});
		await new Promise<void>((auf) => haus.listen(0, '127.0.0.1', auf));
		stelleUmgebung({
			AUTHENTIK_ISSUER: `http://127.0.0.1:${(haus.address() as { port: number }).port}`,
			AUTHENTIK_CLIENT_ID: 'probe', AUTHENTIK_CLIENT_SECRET: 'probe'
		});
		await expect(holePerson('code', 'pruefer', 'http://127.0.0.1/zurueck')).rejects.toThrow(ZU_GROSS);
		haus.close();
	});
});

describe('Listen und Tabellen der Verwaltung', () => {
	it('eine Traktandenordnung nennt nicht mehr Einträge, als es Vorlagen gibt', async () => {
		const l = await lage('Ordnung', { bis: 'entwurf' });
		await expect(
			speichereTraktandenordnung(h(), l.stweg, Array.from({ length: 20_000 }, (_, i) => `v${i}`))
		).rejects.toThrow(/mehr Einträge/);
	});

	it('Mitglieder und Einheiten zählen je Absenden einmal, und nur bis zu einer Zahl', async () => {
		const mitglieder = (anzahl: number) => {
			const f = new FormData();
			for (let i = 0; i < anzahl; i++) f.append('mitglied', 'dieselbe');
			return mitgliederAusFormular(f);
		};
		expect(mitglieder(3)).toHaveLength(1);
		expect(() => mitglieder(501)).toThrow(/Höchstens 500/);

		const l = await lage('Einheiten', { bis: 'entwurf' });
		const speichere = async (anzahl: number) => {
			const f = new FormData();
			for (let i = 0; i < anzahl; i++) f.append('einheitId', l.einheiten[0]);
			f.set(`kind.${l.einheiten[0]}`, 'unit');
			f.set(`label.${l.einheiten[0]}`, 'Whg 1');
			f.set(`q.${l.einheiten[0]}.stamm`, '250');
			f.set(`kopf.${l.einheiten[0]}`, 'on');
			return (await einheitenseite.speichern({
				params: { id: l.stweg },
				locals: { benutzer: { id: benutzer, operatorId: betreiber, displayName: 'Prüflauf' } },
				request: new Request('http://pruefung/', { method: 'POST', body: f })
			} as never)) as { gespeichert?: number; status?: number };
		};
		expect((await speichere(3)).gespeichert).toBe(1);
		expect((await speichere(5001)).status).toBe(400);
	});

	it('eine Übernahme mit zu vielen Spalten oder Dateien endet mit einer Absage', async () => {
		const l = await lage('Übernahme', { bis: 'entwurf' });
		const sende = async (inhalte: string[]) => {
			const daten = new FormData();
			for (const i of inhalte) daten.append('inhalt', i);
			daten.set('stichtag', '2027-01-01');
			return (await uebernahme.uebernehmen({
				params: { id: l.stweg },
				locals: { benutzer: { id: benutzer, operatorId: betreiber, displayName: 'Prüflauf' } },
				request: new Request('http://pruefung/', { method: 'POST', body: daten })
			} as never)) as { status?: number; data?: { fehler?: { nachricht: string } } };
		};
		const spalten = Array.from({ length: 600 }, (_, i) => `quota_${i}`);
		const alsJson = JSON.stringify({ s: spalten, t: ';', z: [[2, 'a']] });
		for (const inhalt of [alsJson, `${spalten.join(';')}\na`]) {
			const a = await sende([inhalt]);
			expect(a.status).toBe(400);
			expect(a.data?.fehler?.nachricht).toMatch(/Spalten/);
		}
		const viele = await sende(Array(5).fill('tenant_key;name\na;b'));
		expect(viele.data?.fehler?.nachricht).toMatch(/Höchstens 4 Dateien/);
	});

});
