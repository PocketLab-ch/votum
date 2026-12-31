/**
 * Was Anmeldung und Konten gleichzeitig und unter Last zusagen.
 *
 * Die Grenzen je Aufruf prüft `benutzer.test.ts`. Hier geht es um das, was erst
 * zwischen zwei Aufrufen entsteht: viele Versuche zugleich, ein Kennwort, das
 * während einer laufenden Anmeldung wechselt, und wer den Verlauf der Konten liest.
 */
import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { anmelden, legeSitzungAn } from '#lib/server/auth.js';
import {
	aendereEigenesKennwort,
	legeKontoAn,
	loeseVerknuepfung,
	setzeAngaben,
	setzeAusserDienst,
	setzeKennwort,
	type Konto
} from '#lib/server/benutzer.js';
import { HOECHSTLAENGE } from '#lib/domain/kennwort.js';
import { FEHLVERSUCHE_BIS_SPERRE, NAMEN_BIS_HERKUNFTSSPERRE } from '#lib/domain/anmeldeschutz.js';
import type { Rolle } from '#lib/domain/rollen.js';
import { load as ladeVerlauf } from '../../src/routes/verlauf/+page.server';
import { admin, pruefbetreiber, verbindungenSchliessen } from './helfer';

const ALT = 'brauner tisch am fenster';
const NEU = 'gelbes regal an der wand';
const VON_DER_VERWALTUNG = 'ganz neues langes kennwort';

const echtVergleichen = argon2.verify;

let betreiber: string;
let leitung: Konto;

function handelnder(userId: string | null = null) {
	return { operatorId: betreiber, userId, label: 'Prüflauf' };
}

async function konto(username: string, rolle: Rolle = 'chair', email?: string) {
	return legeKontoAn(handelnder(), {
		username,
		displayName: `Prüf ${username}`,
		email,
		rolle,
		kennwort: ALT,
		wiederholung: ALT
	});
}

function alsBenutzer(k: Konto) {
	return {
		id: k.id,
		operatorId: betreiber,
		username: k.username,
		displayName: k.displayName,
		role: k.role
	};
}

async function offeneSitzungen(kontoId: string): Promise<number> {
	const [z] = await admin<{ n: number }[]>`
		SELECT count(*)::int AS n FROM user_session WHERE user_id = ${kontoId} AND revoked_at IS NULL
	`;
	return z.n;
}

/** Lässt `tun` laufen, nachdem das Kennwort verglichen ist und bevor es weitergeht. */
function nachDemVergleich(tun: () => Promise<unknown>) {
	vi.spyOn(argon2, 'verify').mockImplementationOnce(async (ableitung, kennwort) => {
		const ergebnis = await echtVergleichen(ableitung, kennwort);
		await tun();
		return ergebnis;
	});
}

beforeAll(async () => {
	betreiber = await pruefbetreiber('Anmeldung und Konten');
	leitung = await konto('verwaltung-ak', 'admin');
});

afterEach(() => {
	vi.restoreAllMocks();
});

afterAll(verbindungenSchliessen);

describe('Die Anmeldesperre bei gleichzeitigen Versuchen', () => {
	it('lässt von fünfzig gleichzeitigen Versuchen nur so viele prüfen, wie die Sperre zulässt', async () => {
		await konto('gleichzeitig');
		const gezaehlt = vi.spyOn(argon2, 'verify');
		const ergebnisse = await Promise.all(
			Array.from({ length: 50 }, (_, i) => anmelden('gleichzeitig', `falscher versuch ${i}`))
		);
		expect(gezaehlt.mock.calls.length).toBeLessThanOrEqual(FEHLVERSUCHE_BIS_SPERRE);
		expect(ergebnisse.filter((e) => e.art === 'gesperrt').length).toBeGreaterThanOrEqual(
			50 - FEHLVERSUCHE_BIS_SPERRE
		);
	});

	it('zählt eine gelungene Anmeldung nicht als Fehlversuch', async () => {
		await konto('gelungen');
		for (let i = 0; i < FEHLVERSUCHE_BIS_SPERRE + 2; i++) {
			expect((await anmelden('gelungen', ALT)).art).toBe('erfolg');
		}
	});
});

describe('Die Sperre nach Anschluss', () => {
	async function erfundeneNamen(adresse: (i: number) => string) {
		for (let i = 0; i < NAMEN_BIS_HERKUNFTSSPERRE; i++) {
			await anmelden(`erfunden-${randomBytes(4).toString('hex')}`, 'egal', Date.now(), adresse(i));
		}
	}

	it('zählt ein IPv6-Netz als einen Anschluss', async () => {
		await erfundeneNamen((i) => `2001:db8:1:1::${i + 1}`);
		expect((await anmelden('noch-einer', 'egal', Date.now(), '2001:db8:1:1:ffff::9')).art).toBe('gesperrt');
		expect((await anmelden('noch-einer', 'egal', Date.now(), '2001:db8:1:2::9')).art).toBe('abgelehnt');
	});

	it('hält ein Gerät nicht auf, an dem sich dieses Konto schon angemeldet hat', async () => {
		await konto('im-saal');
		await konto('auch-im-saal');
		const daheim = await anmelden('im-saal', ALT, Date.now(), '198.51.100.7');
		if (daheim.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');

		await erfundeneNamen(() => '203.0.113.5');
		const im = (name: string, geraet: string | null) =>
			anmelden(name, ALT, Date.now(), '203.0.113.5', geraet);

		expect((await im('im-saal', null)).art).toBe('gesperrt');
		expect((await im('im-saal', randomBytes(32).toString('base64url'))).art).toBe('gesperrt');
		// Das Merkmal gilt für das Konto, nicht für jeden Namen an diesem Gerät.
		expect((await im('auch-im-saal', daheim.geraetemerkmal)).art).toBe('gesperrt');
		expect((await im('im-saal', daheim.geraetemerkmal)).art).toBe('erfolg');
	});

	it('nimmt ein bekanntes Gerät nicht von der Sperre des Kontos aus', async () => {
		await konto('bekannt-gesperrt');
		const erste = await anmelden('bekannt-gesperrt', ALT);
		if (erste.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		for (let i = 0; i < FEHLVERSUCHE_BIS_SPERRE; i++) {
			await anmelden('bekannt-gesperrt', 'falsch', Date.now(), null, erste.geraetemerkmal);
		}
		expect((await anmelden('bekannt-gesperrt', ALT, Date.now(), null, erste.geraetemerkmal)).art).toBe(
			'gesperrt'
		);
	});

	it('führt mehrere Konten am selben Gerät', async () => {
		await konto('geraet-a');
		await konto('geraet-b');
		const a = await anmelden('geraet-a', ALT);
		if (a.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		const b = await anmelden('geraet-b', ALT, Date.now(), null, a.geraetemerkmal);
		if (b.art !== 'erfolg') throw new Error('Anmeldung fehlgeschlagen');
		expect(b.geraetemerkmal).toBe(a.geraetemerkmal);

		await erfundeneNamen(() => '203.0.113.6');
		for (const name of ['geraet-a', 'geraet-b']) {
			expect((await anmelden(name, ALT, Date.now(), '203.0.113.6', a.geraetemerkmal)).art).toBe('erfolg');
		}
	});
});

describe('Ein Kennwort, das während einer Anmeldung wechselt', () => {
	it('lässt die Anmeldung mit dem alten Kennwort nicht mehr zustande kommen', async () => {
		const k = await konto('wechsel-anmeldung');
		nachDemVergleich(() =>
			setzeKennwort(handelnder(leitung.id), k.id, VON_DER_VERWALTUNG, VON_DER_VERWALTUNG)
		);
		expect((await anmelden('wechsel-anmeldung', ALT)).art).toBe('abgelehnt');
		expect(await offeneSitzungen(k.id)).toBe(0);
		expect((await anmelden('wechsel-anmeldung', VON_DER_VERWALTUNG)).art).toBe('erfolg');
	});

	it('überschreibt beim eigenen Wechsel kein inzwischen gesetztes Kennwort', async () => {
		const k = await konto('wechsel-eigenes');
		nachDemVergleich(() =>
			setzeKennwort(handelnder(leitung.id), k.id, VON_DER_VERWALTUNG, VON_DER_VERWALTUNG)
		);
		await expect(aendereEigenesKennwort(alsBenutzer(k), ALT, NEU, NEU, null)).rejects.toThrow(
			/inzwischen/
		);
		expect((await anmelden('wechsel-eigenes', NEU)).art).toBe('abgelehnt');
		expect((await anmelden('wechsel-eigenes', VON_DER_VERWALTUNG)).art).toBe('erfolg');
	});

	it('legt über Authentik keine Sitzung mehr an, wenn die Verknüpfung inzwischen gelöst ist', async () => {
		const k = await konto('wechsel-verknuepfung');
		await admin`UPDATE app_user SET oidc_subject = 'kennung-wechsel' WHERE id = ${k.id}`;
		await loeseVerknuepfung(handelnder(leitung.id), k.id);
		expect(await legeSitzungAn(alsBenutzer(k))).toBeNull();
		expect(await offeneSitzungen(k.id)).toBe(0);
	});
});

describe('Das bisherige Kennwort auf «Mein Konto»', () => {
	it('sperrt nach fünf falschen Angaben, ohne weiter zu prüfen, und hält sie fest', async () => {
		const k = await konto('eigenes-raten');
		for (let i = 0; i < FEHLVERSUCHE_BIS_SPERRE; i++) {
			await expect(
				aendereEigenesKennwort(alsBenutzer(k), `geraten ${i}`, NEU, NEU, null)
			).rejects.toThrow(/stimmt nicht/);
		}
		const gezaehlt = vi.spyOn(argon2, 'verify');
		await expect(aendereEigenesKennwort(alsBenutzer(k), ALT, NEU, NEU, null)).rejects.toThrow(
			/Zu viele Fehlversuche/
		);
		expect(gezaehlt).not.toHaveBeenCalled();

		const [{ n }] = await admin<{ n: number }[]>`
			SELECT count(*)::int AS n FROM audit_entry
			WHERE subject_id = ${k.id} AND event_type = 'user.password.change.rejected'
		`;
		expect(n).toBe(FEHLVERSUCHE_BIS_SPERRE);
	});

	it('leitet eine überlange Angabe nicht ab', async () => {
		const k = await konto('eigenes-ueberlang');
		const gezaehlt = vi.spyOn(argon2, 'verify');
		await expect(
			aendereEigenesKennwort(alsBenutzer(k), 'k'.repeat(HOECHSTLAENGE + 1), NEU, NEU, null)
		).rejects.toThrow(/stimmt nicht/);
		expect(gezaehlt).not.toHaveBeenCalled();
	});

	it('zählt einen gelungenen Wechsel nicht als Fehlversuch', async () => {
		const k = await konto('eigenes-gelungen');
		let [vorher, nachher] = [ALT, NEU];
		for (let i = 0; i < FEHLVERSUCHE_BIS_SPERRE + 1; i++) {
			await aendereEigenesKennwort(alsBenutzer(k), vorher, nachher, nachher, null);
			[vorher, nachher] = [nachher, vorher];
		}
		expect((await anmelden('eigenes-gelungen', vorher)).art).toBe('erfolg');
	});

	it('setzt das eigene Kennwort nicht über die Kontenliste', async () => {
		const k = await konto('eigenes-liste', 'admin');
		// Auch nicht in einer Schreibweise, die nur PostgreSQL als dieselbe Kennung liest.
		for (const kennung of [k.id, k.id.toUpperCase(), `{${k.id}}`, k.id.replaceAll('-', '')]) {
			await expect(setzeKennwort(handelnder(k.id), kennung, NEU, NEU)).rejects.toThrow(/Mein Konto/);
			await expect(setzeAusserDienst(handelnder(k.id), kennung, true)).rejects.toThrow(/eigenes Konto/);
		}
		expect((await anmelden('eigenes-liste', ALT)).art).toBe('erfolg');
	});
});

describe('Zwei Verwaltungen, die einander ändern', () => {
	it('halten sich nicht gegenseitig auf', async () => {
		const [a, b] = [await konto('einander-a', 'admin'), await konto('einander-b', 'admin')];
		for (let i = 0; i < 15; i++) {
			await Promise.all([
				setzeAngaben(handelnder(a.id), b.id, `Beispiel B${i}`, '', true),
				setzeAngaben(handelnder(b.id), a.id, `Beispiel A${i}`, '', true)
			]);
		}
	});
});

describe('Der Verlauf nach Rolle', () => {
	async function verlauf(k: Konto, suchteil = '') {
		// @ts-expect-error Die Seite liest aus dem Ereignis nur Benutzer und Adresse.
		const daten = await ladeVerlauf({
			locals: { benutzer: alsBenutzer(k), herkunft: null },
			url: new URL(`http://prueflauf.example/verlauf${suchteil}`)
		});
		return daten as { zeilen: { art: string }[]; bereiche: { bereich: string }[] };
	}

	it('zeigt der Sitzungsleitung keine Konto- und Dienstereignisse, der Verwaltung alle', async () => {
		const sitzungsleitung = await konto('verlauf-leitung');
		const neu = await konto('verlauf-neu', 'admin', 'verlauf.e2e@example.ch');
		await admin`
			INSERT INTO audit_entry (operator_id, actor_label, event_type, subject_type, subject_id, detail)
			SELECT ${betreiber}, 'Prüflauf', art, 'operator', ${betreiber}, '{}'::jsonb
			FROM unnest(ARRAY['ai.stage.created', 'tsa.configured', 'operator.retention.changed',
			                  'ai.decision.recorded', 'stweg.created']) AS art
		`;

		for (const suchteil of ['', '?bereich=user', '?art=user.link.opened', `?gegenstand=${neu.id}`,
			'?suche=verlauf.e2e']) {
			const daten = await verlauf(sitzungsleitung, suchteil);
			for (const z of daten.zeilen) expect(z.art).not.toMatch(/^(user|tsa|operator|ai\.stage)\./);
			expect(JSON.stringify(daten)).not.toContain('verlauf.e2e@');
			expect(daten.bereiche.map((b) => b.bereich)).not.toContain('user');
		}
		// Was zur Versammlung gehört, bleibt lesbar.
		const arten = (await verlauf(sitzungsleitung)).zeilen.map((z) => z.art);
		expect(arten).toContain('ai.decision.recorded');
		expect(arten).toContain('stweg.created');

		const alle = await verlauf(leitung, `?gegenstand=${neu.id}`);
		expect(alle.zeilen.map((z) => z.art)).toContain('user.link.opened');
	});
});
