/**
 * Die Kekse einer gelungenen Anmeldung, auf jedem Weg gleich.
 *
 * Eine eigene Datei, weil `auth.ts` auch dort läuft, wo es kein `$app/env` gibt.
 */
import type { Cookies } from '@sveltejs/kit';
import { GERAETE_COOKIE, SITZUNGS_COOKIE, type NeueSitzung } from './auth';
import { keksSicher } from './keks';
import { SITZUNGSDAUER_SEKUNDEN } from '#lib/domain/anmeldeschutz.js';

/** So lange gilt ein bekanntes Gerät ohne neue Anmeldung; dieselbe Frist steht in Migration 207. */
const GERAET_SEKUNDEN = 180 * 24 * 3600;

export function setzeAnmeldekekse(cookies: Pick<Cookies, 'set'>, sitzung: NeueSitzung): void {
	cookies.set(SITZUNGS_COOKIE, sitzung.sitzungsmerkmal, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		// Im lokalen Betrieb ohne Zertifikat wäre secure hinderlich; dort läuft
		// die Verbindung über das eigene WLAN mit eigenem Zertifikat.
		secure: keksSicher(),
		maxAge: SITZUNGSDAUER_SEKUNDEN
	});
	cookies.set(GERAETE_COOKIE, sitzung.geraetemerkmal, {
		// Nur dorthin mitgeschickt, wo er gelesen wird.
		path: '/anmelden',
		httpOnly: true,
		sameSite: 'lax',
		secure: keksSicher(),
		maxAge: GERAET_SEKUNDEN
	});
}
