/**
 * Konten und äussere Dienste (31.12.2026).
 *
 * Geprüft wird die Wirkung an den Wegen, die auch die Anwendung geht: Anmelden,
 * Abmelden, Konten führen, Schlüssel und Namen, die nach aussen gehen.
 */
import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('$app/env', () => ({ building: false, browser: false, dev: true, version: 'test' }));

import { anmelden, merkmalPruefwert, SITZUNGS_COOKIE } from '#lib/server/auth.js';
import { aendereEigenesKennwort, aendereRolle, legeKontoAn, setzeAusserDienst, type Konto } from '#lib/server/benutzer.js';
import { bestaetigeMitKennwort } from '#lib/server/bestaetigung.js';
import { einmalcodePruefwert, findeBenutzer } from '#lib/server/authentik.js';
import { aendereKistufe, legeKistufeAn } from '#lib/server/dienste.js';
import { anwendungsstufen } from '#lib/server/ki.js';
import { gehoertBetreiber } from '#lib/server/immotool.js';
import { namenDerGemeinschaft } from '#lib/server/kinamen.js';
import { maskiere } from '#lib/domain/namensschutz.js';
import { GEHEIMNIS_VARIABLE } from '#lib/server/tresor.js';
import { HOECHSTLAENGE } from '#lib/domain/kennwort.js';
import { BEGRUENDUNG_HOECHSTENS } from '#lib/domain/textgrenzen.js';
import { fensterEnde } from '#lib/domain/kontoverknuepfung.js';
import type { Rolle } from '#lib/domain/rollen.js';
import { entferneGemeinschaft, erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { entferneEinheit, erstelleEinheit } from '#lib/server/einheiten.js';
import { erstelleEigentuemer, ordneEigentumZu } from '#lib/server/eigentuemer.js';
import { beendeNutzniessung, erstelleNutzniessung } from '#lib/server/nutzniessung.js';
import { bezeichneVertreter } from '#lib/server/vertretung.js';
import { erfasseVollmacht, holeParteien } from '#lib/server/vollmacht.js';
import { erstelleTraktandum } from '#lib/server/traktanden.js';
import { erstelleVersammlung } from '#lib/server/versammlungen.js';
import { gibVersammlungFrei } from '#lib/server/freigabe.js';
import { erstelleVersammlungstag, nimmInTagAuf } from '#lib/server/versammlungstag.js';
import { holeCodeversuche } from '#lib/server/codeversuche.js';
import { holeAnhangsangaben } from '#lib/server/anhaenge.js';
import { lies, pruefsummeVon } from '#lib/server/dateien.js';
import { actions as abmelden } from '../../src/routes/abmelden/+page.server';
import { GET as mitAuthentik } from '../../src/routes/anmelden/authentik/+server';
import { GET as vonAuthentik } from '../../src/routes/anmelden/authentik/zurueck/+server';
import { actions as konten } from '../../src/routes/betreiber/benutzer/+page.server';
import { actions as uebernahme, load as ladeUebernahme } from '../../src/routes/gemeinschaften/[id=kennung]/uebernahme/+page.server';
import { actions as zAktionen, load as zLoad } from '../../src/routes/z/+page.server';
import { GET as zugangMitAuthentik } from '../../src/routes/z/authentik/+server';
import { GET as zugangVonAuthentik } from '../../src/routes/z/authentik/zurueck/+server';
import { stelleUmgebung } from './env-ersatz';
import { admin, imKontext, pruefbetreiber, verbindungenSchliessen } from './helfer';

const KENNWORT = 'brauner tisch am fenster';

const istVorhanden = (summe: string) => lies(summe).then(() => true, () => false);

let betreiber: string;
let leitung: Konto;
const h = () => ({ operatorId: betreiber, userId: leitung?.id ?? null, label: 'Prüflauf' });

async function konto(username: string, rolle: Rolle = 'chair', operatorId = betreiber): Promise<Konto> {
	return legeKontoAn(
		{ operatorId, userId: null, label: 'Prüflauf' },
		{ username, displayName: `Prüf ${username}`, rolle, kennwort: KENNWORT, wiederholung: KENNWORT }
	);
}

/** Kekse mit den Methoden, die die Routen brauchen. */
function kekse(start: Record<string, string> = {}) {
	const werte = new Map(Object.entries(start));
	return {
		werte,
		get: (n: string) => werte.get(n),
		set: (n: string, w: string) => void werte.set(n, w),
		delete: (n: string) => void werte.delete(n)
	};
}

/** Führt eine Route aus, die mit einer Umleitung endet, und gibt ihr Ziel zurück. */
async function ziel(lauf: () => unknown): Promise<string> {
	try {
		await lauf();
	} catch (e) {
		if (e && typeof e === 'object' && 'location' in e) return String((e as { location: string }).location);
		throw e;
	}
	throw new Error('keine Umleitung');
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Konten und Dienste');
	leitung = await konto('kd-verwaltung', 'admin');
});
afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});
afterAll(verbindungenSchliessen);

describe('Fehlversuche von einem anderen Gerät', () => {
	/** Ein Fehlversuch alle `abstand` Sekunden über die letzte Stunde, der jüngste vor einer Sekunde. */
	async function fremdeVersuche(username: string, abstand: number) {
		for (let vor = 1; vor < 3600; vor += abstand) {
			await admin`
				INSERT INTO login_attempt (username, succeeded, attempted_at)
				VALUES (${username}, false, now() - make_interval(secs => ${vor}))
			`;
		}
	}

	it.each([120, 20])('lassen das bekannte hinein, das unbekannte bleibt gesperrt (alle %i Sekunden)', async (abstand) => {
		const name = `kd-bekannt-${abstand}`;
		await konto(name);
		const erste = await anmelden(name, KENNWORT);
		if (erste.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		// Auch auf dem Weg der Anwendung trägt ein Versuch von einem fremden Gerät keines.
		await anmelden(name, 'falsch', Date.now(), null, randomBytes(32).toString('base64url'));
		const [{ n }] = await admin<{ n: number }[]>`
			SELECT count(*)::int AS n FROM login_attempt WHERE username = ${name} AND device_hash IS NOT NULL
		`;
		expect(n).toBe(0);
		await fremdeVersuche(name, abstand);

		expect((await anmelden(name, KENNWORT)).art).toBe('gesperrt');
		expect((await anmelden(name, KENNWORT, Date.now(), null, erste.geraetemerkmal)).art).toBe('erfolg');
	});

	it('sperrt ein bekanntes Gerät nach seinen eigenen Fehlversuchen', async () => {
		await konto('kd-selbst');
		const erste = await anmelden('kd-selbst', KENNWORT);
		if (erste.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		const dort = (kennwort: string) => anmelden('kd-selbst', kennwort, Date.now(), null, erste.geraetemerkmal);
		for (let i = 0; i < 5; i++) expect((await dort(`falsch ${i}`)).art).toBe('abgelehnt');
		expect((await dort(KENNWORT)).art).toBe('gesperrt');
	});

	it('zählt über alle bekannten Geräte zusammen ab fünfzehn', async () => {
		await konto('kd-viele-geraete');
		const geraete: string[] = [];
		for (let i = 0; i < 5; i++) {
			const a = await anmelden('kd-viele-geraete', KENNWORT);
			if (a.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
			geraete.push(a.geraetemerkmal);
		}
		const an = (kennwort: string, g: string) => anmelden('kd-viele-geraete', kennwort, Date.now(), null, g);
		for (let i = 0; i < 15; i++) expect((await an(`falsch ${i}`, geraete[i % 4])).art).toBe('abgelehnt');
		expect((await an(KENNWORT, geraete[4])).art).toBe('gesperrt');
	});

	it('halten weder «Mein Konto» noch die Bestätigung auf, die eigenen schon', async () => {
		const k = await konto('kd-sitzung', 'admin');
		const a = await anmelden('kd-sitzung', KENNWORT);
		if (a.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		await fremdeVersuche('kd-sitzung', 120);
		await bestaetigeMitKennwort(a.benutzer, KENNWORT, a.sitzungsmerkmal);
		const neues = 'gelbes regal an der wand';
		await aendereEigenesKennwort(a.benutzer, KENNWORT, neues, neues, merkmalPruefwert(a.sitzungsmerkmal));

		for (let i = 0; i < 5; i++) {
			await expect(bestaetigeMitKennwort(a.benutzer, `falsch ${i}`, a.sitzungsmerkmal)).rejects.toThrow('stimmt nicht');
		}
		await expect(bestaetigeMitKennwort(a.benutzer, neues, a.sitzungsmerkmal)).rejects.toThrow('Zu viele Fehlversuche');
		const [z] = await admin<{ n: number }[]>`
			SELECT count(*)::int AS n FROM audit_entry
			WHERE subject_id = ${k.id} AND event_type = 'user.confirmation.rejected'
		`;
		expect(z.n).toBe(5);
	});
});

describe('Ein Fehlversuch mit unbekanntem Namen', () => {
	const eintraege = async (name: string) => {
		const [z] = await admin<{ verlauf: number; versuche: number }[]>`
			SELECT (SELECT count(*)::int FROM audit_entry WHERE actor_label = ${name}) AS verlauf,
			       (SELECT count(*)::int FROM login_attempt WHERE username = ${name}) AS versuche
		`;
		return z;
	};

	it('hinterlässt die Eingabe nirgends, zählt aber', async () => {
		const name = `eingabe im namensfeld ${randomBytes(4).toString('hex')}`;
		const gezaehlt = async () => {
			const [z] = await admin<{ n: string | null }[]>`
				SELECT sum(count) AS n FROM code_attempt WHERE kind = 'benutzername'
			`;
			return Number(z.n ?? 0);
		};
		const vorher = await gezaehlt();
		expect((await anmelden(name, 'egal')).art).toBe('abgelehnt');
		expect(await eintraege(name)).toEqual({ verlauf: 0, versuche: 0 });
		expect(await gezaehlt()).toBe(vorher + 1);
		expect((await holeCodeversuche()).unbekannteNamen).toBeGreaterThan(0);
	});

	it('sperrt nach gleich vielen Versuchen wie ein bekannter Name', async () => {
		await konto('kd-gibt-es');
		const reihe = async (name: string) => {
			const arten: string[] = [];
			for (let i = 0; i < 7; i++) arten.push((await anmelden(name, `falsch ${i}`)).art);
			return arten;
		};
		expect(await reihe('kd-gibt-es-nicht')).toEqual(await reihe('kd-gibt-es'));
		// Am bestehenden Konto steht jeder geprüfte Versuch im Verlauf.
		const [z] = await admin<{ n: number }[]>`
			SELECT count(*)::int AS n FROM audit_entry
			WHERE actor_label = 'kd-gibt-es' AND event_type = 'user.login.failed' AND operator_id = ${betreiber}
		`;
		expect(z.n).toBe(5);
	});

	it('rechnet auch bei überlangem Kennwort eine Ableitung', async () => {
		const gerechnet = vi.spyOn(argon2, 'hash');
		await anmelden(`kd-lang-${randomBytes(3).toString('hex')}`, 'x'.repeat(HOECHSTLAENGE + 1));
		expect(gerechnet).toHaveBeenCalledTimes(1);
	});
});

describe('Das letzte Verwaltungskonto', () => {
	it.each([
		['Rolle', (o: string, a: Konto) => aendereRolle({ operatorId: o, userId: null, label: 'P' }, a.id, 'chair')],
		['Dienst', (o: string, a: Konto) => setzeAusserDienst({ operatorId: o, userId: null, label: 'P' }, a.id, true)]
	])('bleibt bei zwei gleichzeitigen Änderungen (%s)', async (art, aendere) => {
		for (let runde = 0; runde < 8; runde++) {
			const o = await pruefbetreiber(`Letzte Verwaltung ${art} ${runde}`);
			const a = await konto(`kd-lv-${art.toLowerCase()}-a${runde}`, 'admin', o);
			const b = await konto(`kd-lv-${art.toLowerCase()}-b${runde}`, 'admin', o);
			await Promise.allSettled([aendere(o, a), aendere(o, b)]);
			const [z] = await admin<{ n: number }[]>`
				SELECT count(*)::int AS n FROM app_user
				WHERE operator_id = ${o} AND role = 'admin' AND disabled_at IS NULL
			`;
			expect(z.n).toBe(1);
		}
	});
});

describe('Der Name aus Authentik', () => {
	const CODE = 'ABCD-EFGH-JKMN';
	async function verknuepft(username: string, name: string, sub: string | null, email: string) {
		const [z] = await admin<{ id: string }[]>`
			INSERT INTO app_user (operator_id, username, display_name, password_hash, role, email, oidc_subject,
			                      oidc_link_until, oidc_link_code_hash)
			VALUES (${betreiber}, ${username}, ${name}, 'x', 'chair', ${email}, ${sub},
			        ${sub ? null : fensterEnde(new Date())}, ${sub ? null : einmalcodePruefwert(CODE)})
			RETURNING id
		`;
		return z.id;
	}
	const person = (sub: string, name: string, email: string) => ({ subject: sub, benutzername: sub, anzeigename: name, email });
	const nameVon = async (id: string) =>
		(await admin<{ display_name: string }[]>`SELECT display_name FROM app_user WHERE id = ${id}`)[0].display_name;

	it('wird nachgezogen, aber nicht auf den Namen eines anderen Kontos', async () => {
		await verknuepft('kd-n1', 'Berta Beispielsberg', 'kd-sub-1', 'kd-n1@example.ch');
		const id = await verknuepft('kd-n2', 'Carl Probe', 'kd-sub-2', 'kd-n2@example.ch');

		const fremd = await findeBenutzer(person('kd-sub-2', ' berta  BEISPIELSBERG', 'kd-n2@example.ch'), null);
		expect(fremd?.displayName).toBe('Carl Probe');
		expect(await nameVon(id)).toBe('Carl Probe');

		const eigen = await findeBenutzer(person('kd-sub-2', 'Carl Probe-Neu', 'kd-n2@example.ch'), null);
		expect(eigen?.displayName).toBe('Carl Probe-Neu');
	});

	it('gilt ebenso bei der ersten Anmeldung', async () => {
		await verknuepft('kd-n3', 'Dora Testhausen', 'kd-sub-3', 'kd-n3@example.ch');
		const id = await verknuepft('kd-n4', 'Emil Muster', null, 'kd-n4@example.ch');
		const gefunden = await findeBenutzer(person('kd-sub-4', 'Dora Testhausen', 'kd-n4@example.ch'), CODE);
		expect(gefunden?.id).toBe(id);
		expect(await nameVon(id)).toBe('Emil Muster');
	});
});

describe('Der Schlüssel einer KI-Stufe', () => {
	it('geht nur an die Adresse, für die er eingetragen wurde', async () => {
		process.env[GEHEIMNIS_VARIABLE] = 'a1'.repeat(32);
		const stufe = {
			name: 'Prüfmodell', url: 'https://ki.example/v1/chat/completions', modell: 'm',
			geduldMs: 5000, schluessel: 'sk-erfunden-1234567890'
		};
		await legeKistufeAn(h(), stufe);
		const [vorher] = await anwendungsstufen(betreiber);
		const aendern = (felder: Partial<typeof stufe>) =>
			aendereKistufe(h(), vorher.id!, { ...stufe, schluessel: '', ...felder });

		await expect(aendern({ url: 'https://woanders.example/v1/chat/completions' })).rejects.toMatchObject({ feld: 'schluessel' });
		await expect(aendern({ url: 'https://ki.example:8443/v1/chat/completions' })).rejects.toMatchObject({ feld: 'schluessel' });
		await expect(aendern({ url: 'http://ki.example/v1/chat/completions' })).rejects.toMatchObject({ feld: 'schluessel' });
		expect((await anwendungsstufen(betreiber))[0]).toMatchObject({ url: stufe.url, schluessel: stufe.schluessel });

		// Derselbe Anbieter mit anderem Pfad behält ihn, ein neuer Schlüssel erlaubt den Wechsel.
		await aendern({ url: 'https://ki.example/v2/chat/completions' });
		await aendern({ url: 'https://woanders.example/v1/chat/completions', schluessel: 'sk-neu-0987654321' });
		expect((await anwendungsstufen(betreiber))[0].schluessel).toBe('sk-neu-0987654321');
	});
});

async function gemeinschaft(name: string, parentStwegId: string | null = null) {
	const g = await erstelleGemeinschaft(h(), {
		name, quotaDenominator: 1000, headCountMode: 'per_owner', parkingCountsAsHead: false, parentStwegId
	});
	const e = await erstelleEinheit(h(), {
		stwegId: g.id, kind: 'unit', label: 'Whg 1', quotas: { stamm: 1000 }, countsAsHead: true
	});
	const p = await erstelleEigentuemer(h(), {
		stwegId: g.id, kind: 'natural', displayName: 'Friedolin Erfunden', isCommunity: false, representativeName: null
	});
	await ordneEigentumZu(h(), e.id, p.id, '2020-01-01');
	return { g, e, p };
}

describe('Die Namensliste für die KI', () => {
	it('kennt Bevollmächtigte, bezeichnete Vertretungen, Antragsteller und Leitung', async () => {
		const { g, p } = await gemeinschaft('Namensliste breit');
		await bezeichneVertreter(h(), { parteiId: p.id, personName: 'Gundula Vertretmann', ab: '2020-01-01' });
		const v = await erstelleVersammlung(h(), {
			stwegId: g.id, datum: '2028-03-20', uhrzeit: '19:00', ort: 'Saal',
			art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
		});
		const t = await erstelleTraktandum(h(), {
			meetingId: v.id, titel: 'Fassade', art: 'kenntnisnahme', antragstellerart: 'bewirtschaftung'
		});
		await admin`UPDATE agenda_item SET proposer_name = 'Hildegund Antragsberg' WHERE id = ${t.id}`;
		await admin`UPDATE meeting SET chair_label = 'Isidor Leitgeb', minutes_keeper_label = 'Jolanda Schreibtal' WHERE id = ${v.id}`;
		await gibVersammlungFrei(h(), v.id);
		const [vertreten] = await holeParteien(betreiber, v.id);
		await erfasseVollmacht(h(), v.id, { vertreteneId: vertreten.id, bevollmaechtigtName: 'Kunibert Vollmachter' });

		const s = await namenDerGemeinschaft(betreiber, g.id);
		const satz = 'Vertretmann, Antragsberg, Leitgeb, Schreibtal und Vollmachter sprachen.';
		expect(maskiere(s, satz).text).not.toMatch(/Vertretmann|Antragsberg|Leitgeb|Schreibtal|Vollmachter/);
	});

	it('kennt Vorsitz und Protokollführung des gemeinsamen Abends', async () => {
		const { g } = await gemeinschaft('Namensliste Abend');
		const v = await erstelleVersammlung(h(), {
			stwegId: g.id, datum: '2028-04-20', uhrzeit: '19:00', ort: 'Saal', art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
		});
		const tag = await erstelleVersammlungstag(h(), { bezeichnung: 'Abend Namen', datum: '2028-04-20', uhrzeit: '19:00', ort: 'Saal', art: 'ordentlich' });
		await nimmInTagAuf(h(), tag.id, v.id, 1);
		await admin`UPDATE meeting_day SET chair_label = 'Ottokar Abendleitner', minutes_keeper_label = 'Philomena Abendschrift' WHERE id = ${tag.id}`;
		const s = await namenDerGemeinschaft(betreiber, g.id);
		expect(maskiere(s, 'Abendleitner und Abendschrift').text).not.toMatch(/Abend/);
	});

	it('kennt auch Mutter und Schwestern', async () => {
		const mutter = await gemeinschaft('Siedlung Beispiel');
		const a = await gemeinschaft('Haus A', mutter.g.id);
		const b = await gemeinschaft('Haus B', mutter.g.id);
		for (const [stwegId, displayName] of [[mutter.g.id, 'Lambert Oberhaus'], [b.g.id, 'Mechthild Nebenhaus']]) {
			await erstelleEigentuemer(h(), { stwegId, kind: 'natural', displayName, isCommunity: false, representativeName: null });
		}
		const s = await namenDerGemeinschaft(betreiber, a.g.id);
		expect(maskiere(s, 'Oberhaus und Nebenhaus fragen nach.').text).not.toMatch(/Oberhaus|Nebenhaus/);
		// «Friedolin Erfunden» hat in allen drei Häusern Eigentum und bleibt eine Person.
		expect(maskiere(s, 'Friedolin Erfunden, Herr Erfunden').text).toMatch(/^(\[Person \d+\]), \1$/);
	});
});

describe('Vor Schritten, die Zugang geben', () => {
	/** Eine Verwaltung mit offener Sitzung und die Kontenaktionen an ihr. */
	async function verwaltung(name: string) {
		const k = await konto(name, 'admin');
		const a = await anmelden(name, KENNWORT);
		if (a.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		const cookies = kekse({ [SITZUNGS_COOKIE]: a.sitzungsmerkmal });
		const locals = { benutzer: a.benutzer };
		const tun = async (aktion: string, felder: Record<string, string>) => {
			const request = new Request('http://votum.example/', { method: 'POST', body: new URLSearchParams(felder) });
			const aus = (await (konten as Record<string, (e: never) => unknown>)[aktion]({ request, cookies, locals } as never)) as {
				hinweis?: string; data?: { fehler: { nachricht: string } };
			};
			return aus.data?.fehler.nachricht ?? aus.hinweis ?? '';
		};
		return { k, cookies, locals, tun, merkmal: a.sitzungsmerkmal };
	}
	const neu = (username: string) => ({
		username, displayName: `Neu ${username}`, email: '', rolle: 'admin', kennwort: KENNWORT, wiederholung: KENNWORT
	});

	it('verlangt jede solche Aktion die Bestätigung, und nur sie', async () => {
		const v = await verwaltung('kd-best-1');
		const anderes = await konto('kd-best-ziel');
		const id = anderes.id;
		const gesperrt: [string, Record<string, string>][] = [
			['anlegen', neu('kd-best-neu')],
			['kennwort', { konto: id, kennwort: 'ein ganz anderer satz', wiederholung: 'ein ganz anderer satz' }],
			['rolle', { konto: id, rolle: 'admin' }],
			['angaben', { konto: id, displayName: anderes.displayName, email: 'kd-best@example.ch' }],
			['verknuepfung', { konto: id, offen: 'ja' }],
			['dienst', { konto: id, ausserDienst: 'nein' }]
		];
		for (const [aktion, felder] of gesperrt) expect(await v.tun(aktion, felder), aktion).toMatch(/Bestätigen Sie zuerst/);

		// Name allein, Schliessen und Ausserdienststellen gehen ohne.
		expect(await v.tun('angaben', { konto: id, displayName: 'Prüf umbenannt', email: '' })).toMatch(/gespeichert/);
		expect(await v.tun('verknuepfung', { konto: id, offen: 'nein' })).toMatch(/geschlossen/);
		expect(await v.tun('dienst', { konto: id, ausserDienst: 'ja' })).toMatch(/ausser Dienst/);

		expect(await v.tun('ausweisen', { eigenes: 'falsch' })).toMatch(/stimmt nicht/);
		expect(await v.tun('anlegen', neu('kd-best-neu'))).toMatch(/Bestätigen Sie zuerst/);
		expect(await v.tun('ausweisen', { eigenes: KENNWORT })).toMatch(/Bestätigt/);
		expect(await v.tun('dienst', { konto: id, ausserDienst: 'nein' })).toMatch(/wieder in Dienst/);
		expect(await v.tun('anlegen', neu('kd-best-neu'))).toMatch(/angelegt/);

		// Nach 15 Minuten von vorn, auch wenn dazwischen gearbeitet wurde.
		await admin`UPDATE user_session SET confirmed_at = now() - interval '15 minutes' WHERE token_hash = ${merkmalPruefwert(v.merkmal)}`;
		expect(await v.tun('rolle', { konto: id, rolle: 'admin' })).toMatch(/Bestätigen Sie zuerst/);
	});

	it('gilt die Bestätigung nur für die Sitzung, in der sie geschah', async () => {
		const v = await verwaltung('kd-best-2');
		await v.tun('ausweisen', { eigenes: KENNWORT });
		const zweite = await anmelden('kd-best-2', KENNWORT);
		if (zweite.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		v.cookies.set(SITZUNGS_COOKIE, zweite.sitzungsmerkmal);
		expect(await v.tun('anlegen', neu('kd-best-zweite'))).toMatch(/Bestätigen Sie zuerst/);
	});

	describe('über Authentik', () => {
		const SUB = 'kd-sub-bestaetigen';
		async function anlauf(name: string, sub: string, person: { sub: string; vorSekunden: number | null }, weiter = '') {
			stelleUmgebung({
				AUTHENTIK_ISSUER: 'https://id.example/application/o/votum',
				AUTHENTIK_CLIENT_ID: 'votum',
				AUTHENTIK_CLIENT_SECRET: 'erfunden'
			});
			const v = await verwaltung(name);
			await admin`UPDATE app_user SET password_hash = NULL, oidc_subject = ${sub} WHERE id = ${v.k.id}`;
			const teil = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
			vi.stubGlobal('fetch', async (adresse: string) => {
				if (adresse.endsWith('/token')) {
					const zeit = person.vorSekunden === null ? {} : { auth_time: Math.floor(Date.now() / 1000) - person.vorSekunden };
					return Response.json({ access_token: 'erfunden', id_token: `${teil({})}.${teil({ sub: person.sub, ...zeit })}.x` });
				}
				if (adresse.endsWith('/userinfo')) return Response.json({ sub: person.sub, name: 'Prüf Person', email: 'x.e2e@example.ch' });
				return Response.json({
					authorization_endpoint: 'https://id.example/authorize',
					token_endpoint: 'https://id.example/token',
					userinfo_endpoint: 'https://id.example/userinfo'
				});
			});
			const hin = new URL(await ziel(() => mitAuthentik({ ...v, url: new URL(`http://votum.example/anmelden/authentik?bestaetigen${weiter}`) } as never)));
			expect(hin.searchParams.get('prompt')).toBe('login');
			expect(hin.searchParams.get('max_age')).toBe('30');
			const zurueck = await ziel(() =>
				vonAuthentik({ ...v, url: new URL(`http://votum.example/anmelden/authentik/zurueck?code=c&state=${hin.searchParams.get('state')}`) } as never)
			);
			return { zurueck, dann: await v.tun('anlegen', neu(`${name}-neu`)), sitzung: v.cookies.get(SITZUNGS_COOKIE) === v.merkmal };
		}
		afterEach(() =>
			stelleUmgebung({ AUTHENTIK_ISSUER: undefined, AUTHENTIK_CLIENT_ID: undefined, AUTHENTIK_CLIENT_SECRET: undefined })
		);

		it('gilt mit einer Anmeldung von eben', async () => {
			const a = await anlauf('kd-best-a1', `${SUB}-1`, { sub: `${SUB}-1`, vorSekunden: 0 });
			expect(a.zurueck).toContain('gelungen');
			expect(a.dann).toMatch(/angelegt/);
			expect(a.sitzung).toBe(true);
		});

		it.each([
			['/betreiber/saalgeraete', '/betreiber/saalgeraete?bestaetigung=gelungen'],
			['/personen', '/betreiber/benutzer?bestaetigung=gelungen'],
			['https://fremd.example/', '/betreiber/benutzer?bestaetigung=gelungen']
		])('führt nur auf eine Seite zurück, auf der bestätigt wird (%s)', async (weiter, erwartet) => {
			await admin`UPDATE app_user SET oidc_subject = NULL WHERE oidc_subject = ${`${SUB}-3`}`;
			const name = `kd-best-${randomBytes(3).toString('hex')}`;
			const a = await anlauf(name, `${SUB}-3`, { sub: `${SUB}-3`, vorSekunden: 0 }, `&weiter=${encodeURIComponent(weiter)}`);
			expect(a.zurueck).toBe(erwartet);
		});

		it.each([
			['einer älteren Anmeldung', { sub: `${SUB}-2`, vorSekunden: 600 }],
			['einer Anmeldung ohne Zeitangabe', { sub: `${SUB}-2`, vorSekunden: null }],
			['einer anderen Person', { sub: 'jemand-anderes', vorSekunden: 0 }]
		])('gilt nicht mit %s', async (_, person) => {
			await admin`UPDATE app_user SET oidc_subject = NULL WHERE oidc_subject = ${`${SUB}-2`}`;
			const a = await anlauf(`kd-best-${randomBytes(3).toString('hex')}`, `${SUB}-2`, person);
			expect(a.zurueck).toContain('gescheitert');
			expect(a.dann).toMatch(/Bestätigen Sie zuerst/);
		});
	});
});

describe('Nach dem Abmelden', () => {
	it('verlangt die Anmeldung über Authentik wieder das Kennwort', async () => {
		stelleUmgebung({
			AUTHENTIK_ISSUER: 'https://id.example/application/o/votum',
			AUTHENTIK_CLIENT_ID: 'votum',
			AUTHENTIK_CLIENT_SECRET: 'erfunden'
		});
		vi.stubGlobal('fetch', async () =>
			Response.json({
				authorization_endpoint: 'https://id.example/authorize',
				token_endpoint: 'https://id.example/token',
				userinfo_endpoint: 'https://id.example/userinfo'
			})
		);
		try {
			const cookies = kekse();
			const hin = () => ziel(() => mitAuthentik({ cookies, url: new URL('http://votum.example/anmelden/authentik') } as never));
			for (const p of ['prompt', 'max_age']) expect(new URL(await hin()).searchParams.get(p)).toBeNull();
			await ziel(() => abmelden.default({ cookies, locals: { benutzer: null } } as never));
			expect(new URL(await hin()).searchParams.get('prompt')).toBe('login');
			expect(new URL(await hin()).searchParams.get('max_age')).toBe('30');
			// Bis zur gelungenen Anmeldung bleibt es dabei, auch nach einem abgebrochenen Anlauf.
			expect(new URL(await hin()).searchParams.get('prompt')).toBe('login');
		} finally {
			stelleUmgebung({ AUTHENTIK_ISSUER: undefined, AUTHENTIK_CLIENT_ID: undefined, AUTHENTIK_CLIENT_SECRET: undefined });
		}
	});
});

describe('Der Rückweg von Authentik nach dem Abmelden', () => {
	it('gilt auch, wenn sich jemand am Zugang der Eigentümer abmeldet', async () => {
		const cookies = kekse();
		expect(await ziel(() => zAktionen.abmelden({ cookies } as never))).toBe('/z');
		for (const k of ['votum_abgemeldet', 'votum_abgemeldet_z']) expect(Number(cookies.get(k))).toBeGreaterThan(0);
	});

	it.each<[string, number | null, string]>([
		['lässt eine ältere Anmeldung nicht gelten', 600, '/anmelden?fehler=nicht_neu'],
		['nimmt eine neue an', 0, '/tage'],
		['nimmt eine ohne Zeitangabe an', null, '/tage']
	])('%s', async (_, vorSekunden, ort) => {
		stelleUmgebung({ AUTHENTIK_ISSUER: 'https://id.example/application/o/votum', AUTHENTIK_CLIENT_ID: 'votum', AUTHENTIK_CLIENT_SECRET: 'erfunden' });
		const sub = `kd-rueckweg-${randomBytes(4).toString('hex')}`;
		const k = await konto(sub);
		await admin`UPDATE app_user SET oidc_subject = ${sub} WHERE id = ${k.id}`;
		const teil = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
		vi.stubGlobal('fetch', async (adresse: string) => {
			if (adresse.endsWith('/token')) {
				const zeit = vorSekunden === null ? {} : { auth_time: Math.floor(Date.now() / 1000) - vorSekunden };
				return Response.json({ access_token: 'erfunden', id_token: `${teil({})}.${teil(zeit)}.x` });
			}
			if (adresse.endsWith('/userinfo')) return Response.json({ sub, name: k.displayName });
			return Response.json({
				authorization_endpoint: 'https://id.example/authorize', token_endpoint: 'https://id.example/token', userinfo_endpoint: 'https://id.example/userinfo'
			});
		});
		try {
			const cookies = kekse();
			await ziel(() => abmelden.default({ cookies, locals: { benutzer: null } } as never));
			const hin = new URL(await ziel(() => mitAuthentik({ cookies, locals: { benutzer: null }, url: new URL('http://votum.example/anmelden/authentik?weiter=/tage') } as never)));
			const zurueck = await ziel(() =>
				vonAuthentik({ cookies, locals: { benutzer: null }, url: new URL(`http://votum.example/anmelden/authentik/zurueck?code=c&state=${hin.searchParams.get('state')}`) } as never)
			);
			expect(zurueck).toBe(ort);
			expect(cookies.get(SITZUNGS_COOKIE) !== undefined).toBe(ort === '/tage');
			expect(cookies.get('votum_abgemeldet') === undefined).toBe(ort === '/tage');

			// Der Zugang der Eigentümer hält es gleich. Diese Kennung hat keinen; so weit kommt aber nur eine neue Anmeldung.
			const dorthin = new URL(await ziel(() => zugangMitAuthentik({ cookies, url: new URL('http://votum.example/z/authentik') } as never)));
			expect(dorthin.searchParams.get('prompt')).toBe('login');
			expect(dorthin.searchParams.get('max_age')).toBe('30');
			const stand = await ziel(() =>
				zugangVonAuthentik({
					cookies, request: new Request('http://votum.example/'),
					url: new URL(`http://votum.example/z/authentik/zurueck?code=c&state=${dorthin.searchParams.get('state')}`)
				} as never)
			);
			expect(stand).toBe(ort === '/tage' ? '/z?stand=kein_zugang' : '/z?stand=nicht_neu');
		} finally {
			stelleUmgebung({ AUTHENTIK_ISSUER: undefined, AUTHENTIK_CLIENT_ID: undefined, AUTHENTIK_CLIENT_SECRET: undefined });
		}
	});
});

describe('Der Zugang der Eigentümer nennt den Grund', () => {
	it.each(['unbekannt', 'abgelaufen'])('bei %s auch ohne Anmeldung', async (stand) => {
		const daten = (await zLoad({ cookies: kekse(), url: new URL(`http://votum.example/z?stand=${stand}`) } as never)) as { grund?: string };
		expect(daten.grund).toMatch(/Code/);
	});
});

describe('Die Übernahme aus immotool', () => {
	it('gehört ohne Nennung dem einzigen Betreiber', async () => {
		// Gerechnet in einer Transaktion, die nichts hinterlässt: Der Prüflauf führt viele.
		const antwort = await admin
			.begin(async (tx) => {
				const einzig = async () => (await tx<{ einzig: boolean }[]>`SELECT ist_einziger_betreiber(${betreiber}) AS einzig`)[0].einzig;
				await tx`SET LOCAL session_replication_role = replica`;
				const vorher = await einzig();
				await tx`DELETE FROM operator WHERE id <> ${betreiber}`;
				throw Object.assign(new Error('zurück'), { werte: [vorher, await einzig()] });
			})
			.catch((e: { werte?: boolean[] }) => e.werte);
		expect(antwort).toEqual([false, true]);
	});

	it('zeigt die Liegenschaften nur der Verwaltung', async () => {
		stelleUmgebung({ VERSAMMLUNG_IMMOTOOL_URL: 'https://immotool.example', VERSAMMLUNG_IMMOTOOL_TOKEN: 'erfunden' });
		vi.stubGlobal('fetch', async () =>
			Response.json({ liegenschaften: [{ id: '1', short_code: 'X', name: 'Beispielhof', mandant: 'M', einheiten: 3 }] })
		);
		try {
			const { g } = await gemeinschaft('Übernahme Rolle');
			// Im Prüflauf gibt es viele Betreiber: Ohne Nennung bekommt sie keiner.
			expect(await gehoertBetreiber(betreiber)).toBe(false);
			stelleUmgebung({ VERSAMMLUNG_IMMOTOOL_BETREIBER: betreiber });
			expect(await gehoertBetreiber(betreiber)).toBe(true);
			expect(await gehoertBetreiber(await pruefbetreiber('Übernahme fremd'))).toBe(false);
			const seite = async (role: Rolle) =>
				JSON.stringify(
					await ladeUebernahme({ params: { id: g.id }, locals: { benutzer: { id: leitung.id, operatorId: betreiber, role } } } as never)
				);
			expect(await seite('admin')).toContain('Beispielhof');
			expect(await seite('chair')).not.toContain('Beispielhof');

			// Auch die Aktion fragt, wem die Anbindung gehört.
			stelleUmgebung({ VERSAMMLUNG_IMMOTOOL_BETREIBER: undefined });
			const absage = (await uebernahme.ausImmotool({
				params: { id: g.id },
				locals: { benutzer: { id: leitung.id, operatorId: betreiber, role: 'admin' } },
				request: new Request('http://votum.example/', { method: 'POST', body: new URLSearchParams({ liegenschaft: '1' }) })
			} as never)) as { status: number; data: { fehler: { nachricht: string } } };
			expect(absage.data.fehler.nachricht).toContain('nicht eingerichtet');
		} finally {
			stelleUmgebung({ VERSAMMLUNG_IMMOTOOL_URL: undefined, VERSAMMLUNG_IMMOTOOL_TOKEN: undefined, VERSAMMLUNG_IMMOTOOL_BETREIBER: undefined });
		}
	});
});

describe('Ein Name auf einer Zeile', () => {
	it('gilt auch für bezeichnete Vertretungen und Antragsteller', async () => {
		const { g, p } = await gemeinschaft('Einzeilig');
		await expect(bezeichneVertreter(h(), { parteiId: p.id, personName: 'Rita\nErfunden', ab: '2020-01-01' })).rejects.toMatchObject({ feld: 'personName' });
		const v = await erstelleVersammlung(h(), {
			stwegId: g.id, datum: '2028-05-20', uhrzeit: '19:00', ort: 'Saal', art: 'ordentlich', stufe: 'erste', betriebsart: 'gefuehrt'
		});
		await expect(
			erstelleTraktandum(h(), { meetingId: v.id, titel: 'Fassade', art: 'kenntnisnahme', antragstellerart: 'bewirtschaftung', antragstellerName: 'Rita\u202eErfunden' })
		).rejects.toMatchObject({ feld: 'antragstellerName' });
	});
});

describe('Die Schranken der Datenbank', () => {
	it('kennt dieselbe Höchstlänge und dieselben Zeichen wie die Anwendung', async () => {
		const [z] = await admin<{ n: number }[]>`
			SELECT count(*)::int AS n FROM pg_constraint
			WHERE conname IN ('voting_round_ueberholt_hoechstens', 'voting_round_stichentscheid_hoechstens', 'vote_begruendung_hoechstens')
			  AND pg_get_constraintdef(oid) LIKE ${`%<= ${BEGRUENDUNG_HOECHSTENS}%`}
		`;
		expect(z.n).toBe(3);
		for (const [tabelle, spalte] of [['proxy', 'proxy_name_leserichtung'], ['room_entry_request', 'saalmeldung_name_leserichtung']]) {
			const [c] = await admin<{ def: string }[]>`
				SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint
				WHERE conname = ${spalte} AND conrelid = ${tabelle}::regclass
			`;
			for (const zeichen of ['\u202a', '\u202e', '\u2066', '\u2069']) expect(c.def).toContain(zeichen);
		}
	});
});

describe('Ein getilgter Nutzniessungsvertrag', () => {
	async function mitVertrag(name: string, inhalt: string) {
		const { g, e } = await gemeinschaft(name);
		const datei = new File([inhalt], 'vertrag.pdf', { type: 'application/pdf' });
		await erstelleNutzniessung(h(), { unitId: e.id, holderName: 'Notburga Nutz', validFrom: '2021-01-01', hasAgreement: false }, datei);
		const [n] = await imKontext(betreiber, (tx) => tx<{ id: string }[]>`SELECT id FROM usufruct WHERE unit_id = ${e.id}`);
		const summe = pruefsummeVon(new Uint8Array(await datei.arrayBuffer()));
		expect(await istVorhanden(summe)).toBe(true);
		return { g, e, id: n.id, summe };
	}
	const weg = async (summe: string) => {
		expect(await holeAnhangsangaben(betreiber, summe)).toBeNull();
		expect(await istVorhanden(summe)).toBe(false);
	};

	it('ist weder abrufbar noch abgelegt', async () => {
		const n = await mitVertrag('Vertrag tilgen', '%PDF-1.4 eins');
		await beendeNutzniessung(h(), n.id, null);
		await weg(n.summe);
	});

	it('bleibt, solange ihn ein anderer Eintrag braucht', async () => {
		const eins = await mitVertrag('Vertrag geteilt 1', '%PDF-1.4 geteilt');
		const zwei = await mitVertrag('Vertrag geteilt 2', '%PDF-1.4 geteilt');
		await beendeNutzniessung(h(), eins.id, null);
		expect(await istVorhanden(eins.summe)).toBe(true);
		expect(await holeAnhangsangaben(betreiber, zwei.summe)).not.toBeNull();
	});

	it('geht mit der Einheit', async () => {
		const n = await mitVertrag('Vertrag Einheit', '%PDF-1.4 zwei');
		const frage = await entferneEinheit(h(), { stwegId: n.g.id, einheitId: n.e.id, bestaetigt: false });
		expect(frage.rueckfrage?.nutzniessungen).toBe(1);
		expect(await istVorhanden(n.summe)).toBe(true);
		await entferneEinheit(h(), { stwegId: n.g.id, einheitId: n.e.id, bestaetigt: true });
		await weg(n.summe);
	});

	it('geht mit der Gemeinschaft', async () => {
		const { e, g, summe } = await mitVertrag('Vertrag Gemeinschaft', '%PDF-1.4 drei');
		await admin`DELETE FROM unit_ownership WHERE unit_id = ${e.id}`;
		await entferneGemeinschaft(h(), g.id);
		await weg(summe);
	});
});
