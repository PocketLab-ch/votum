/**
 * Wohin die Anmeldung zurückführt, wenn die Sitzung beim Absenden abgelaufen war.
 *
 * Ein Knopf, der eine Datei holt (Abschlusspaket, Stimmnachweis), zeigt auf eine Adresse
 * ohne Seite. Führte die Anmeldung dorthin zurück, stünde da «GET method not allowed».
 */
import { describe, expect, it } from 'vitest';
import { rueckkehrziel } from '#lib/server/rueckkehrziel.js';

const PAKET = 'https://votum.example/versammlungen/a/abschlusspaket.zip';
const frage = (method: string, referer?: string) =>
	rueckkehrziel(new Request(PAKET, { method, headers: referer ? { referer } : {} }), new URL(PAKET));

describe('rueckkehrziel', () => {
	it.each([
		['ein Aufruf führt an seine Adresse zurück', 'GET', 'https://votum.example/versammlungen/a/siegel', '/versammlungen/a/abschlusspaket.zip'],
		['ein Absenden auf die Seite mit dem Knopf', 'POST', 'https://votum.example/versammlungen/a/siegel?x=1', '/versammlungen/a/siegel'],
		['eine fremde Seite zählt nicht', 'POST', 'https://fremd.example/versammlungen/a/siegel', '/versammlungen/a/abschlusspaket.zip'],
		['Unlesbares zählt nicht', 'POST', 'kein Verweis', '/versammlungen/a/abschlusspaket.zip'],
		['ohne Angabe bleibt die Adresse', 'POST', undefined, '/versammlungen/a/abschlusspaket.zip']
	])('%s', (_was, method, referer, erwartet) => {
		expect(frage(method, referer)).toBe(erwartet);
	});
});
