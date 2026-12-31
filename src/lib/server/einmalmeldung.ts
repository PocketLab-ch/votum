/**
 * Eine Meldung, die einen Seitenwechsel überdauert und genau einmal erscheint.
 *
 * Nach dem Löschen gibt es die Seite nicht mehr, auf der geklickt wurde; die Meldung
 * steht dann auf der Liste. Sie reist in einem Keks und nicht in der Adresse: Was in der
 * Adresse steht, kann jede fremde Seite dorthin schreiben, und Votum spräche es als
 * eigene Meldung aus.
 *
 * Der Keks gilt nur für die Zielseite, für eine Minute, und das Lesen löscht ihn.
 */
import type { Cookies } from '@sveltejs/kit';
import { keksSicher } from './keks';

const MELDUNG_COOKIE = 'votum_meldung';
/** Ein Keks fasst rund 4000 Zeichen, gerechnet nach der Umschreibung der Umlaute. */
const HOECHSTENS = 3500;

/** Legt die Meldung für die Seite unter `pfad` ab. */
export function hinterlasseMeldung(cookies: Pick<Cookies, 'set'>, pfad: string, meldung: string): void {
	const zeichen = [...meldung];
	// zeichenzahl-frei: Gemessen wird die Grösse des Kekses, nicht eine Eingabe.
	while (encodeURIComponent(zeichen.join('')).length > HOECHSTENS) zeichen.splice(-20);
	cookies.set(MELDUNG_COOKIE, zeichen.join(''), {
		path: pfad,
		httpOnly: true,
		sameSite: 'lax',
		secure: keksSicher(),
		maxAge: 60
	});
}

/** Nimmt die Meldung für die Seite unter `pfad` heraus; danach ist sie weg. */
export function nimmMeldung(cookies: Pick<Cookies, 'get' | 'delete'>, pfad: string): string | null {
	const meldung = cookies.get(MELDUNG_COOKIE);
	if (!meldung) return null;
	cookies.delete(MELDUNG_COOKIE, { path: pfad, secure: keksSicher() });
	return meldung;
}
