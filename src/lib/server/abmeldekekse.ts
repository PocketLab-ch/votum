/**
 * Merkt sich am Gerät, dass sich hier jemand abgemeldet hat (Entscheid 0105).
 *
 * Beide Zugänge bekommen es, egal an welchem sich jemand abmeldet: Wer die
 * Bewirtschaftung ist, kann zugleich eine Stimme haben, und am Notebook im Saal
 * sitzt danach vielleicht schon die nächste Person.
 */
import type { Cookies } from '@sveltejs/kit';
import {
	ABGEMELDET_COOKIE,
	ABGEMELDET_SEKUNDEN,
	ABGEMELDET_ZUGANG_COOKIE,
	OIDC_KEKSPFAD
} from './authentik';
import { keksSicher } from './keks';

export function merkeAbmeldung(cookies: Pick<Cookies, 'set'>): void {
	const jetzt = String(Date.now());
	cookies.set(ABGEMELDET_COOKIE, jetzt, {
		path: OIDC_KEKSPFAD,
		httpOnly: true,
		sameSite: 'lax',
		secure: keksSicher(),
		maxAge: ABGEMELDET_SEKUNDEN
	});
	cookies.set(ABGEMELDET_ZUGANG_COOKIE, jetzt, {
		path: '/z',
		httpOnly: true,
		sameSite: 'lax',
		secure: keksSicher(),
		maxAge: ABGEMELDET_SEKUNDEN
	});
}
