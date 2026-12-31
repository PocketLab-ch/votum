/**
 * Wie oft jemand eine Angabe am eigenen Gerät ändern kann: Stimme und Zustimmung
 * als Betroffene je Durchgang, Vollmacht je Versammlung, Weisungen je Vollmacht.
 *
 * Produktentscheid 30.12.2026: zwanzigmal. Gezählt wird, was wirklich
 * gespeichert wurde; wer dasselbe nochmals absendet, ändert nichts und zählt
 * nicht. Jede Änderung bleibt als eigene Zeile stehen (AD-5), deshalb braucht es
 * eine Zahl.
 *
 * **Nur für das eigene Gerät.** Die Sitzungsleitung erfasst Stimme und
 * Zustimmung weiter, die Bewirtschaftung Vollmachten. Eine Weisung kann nur
 * geben, wer die Vollmacht erteilt; dort ist der Ausweg eine neue Vollmacht. Die
 * Absage nennt ihn je Fall.
 */
import { FachlicherFehler } from './fehler';

export const AENDERUNGEN_HOECHSTENS = 20;

/** `gespeichert` zählt die erste Angabe mit; sie ist noch keine Änderung. */
export function verlangeAenderbar(gespeichert: number, was: string, ausweg: string): void {
	if (gespeichert <= AENDERUNGEN_HOECHSTENS) return;
	throw new FachlicherFehler(
		'zu_oft_geaendert',
		`Sie haben ${was} schon ${AENDERUNGEN_HOECHSTENS}-mal geändert. Es gilt die letzte Angabe. ${ausweg}`,
		'zustand'
	);
}
