/**
 * Die Bremse für Saalmeldungen je Absender (V2 des Pentests vor E5;
 * Produktentscheid 01.12.2026: zusätzlich zur Obergrenze je Versammlung eine
 * grosszügige Bremse je Absender).
 *
 * **Warum so hoch.** Im Saal sitzen alle hinter einer Adresse. Eine Meldung
 * schickt nur, wer seine Karte nicht dabeihat, und meist einmal; sechzig in zehn
 * Minuten erreicht ein voller Saal nicht, ein Skript in einer Sekunde. Ohne sie
 * füllt ein einziger Absender die Obergrenze von 500 (Migration 162), und danach
 * kommt niemand mehr durch.
 *
 * Rein gerechnet: Die Zeiten hält die Datenhaltung (`server/saaleinstieg.ts`).
 */
export const SAALMELDUNGEN_JE_ABSENDER = 60;
export const SAALFENSTER_MS = 10 * 60 * 1000;

/** Die Meldungen, die noch zählen: innerhalb des Fensters, die Uhr kann auch zurückspringen. */
export function imSaalfenster(zeiten: readonly number[], jetzt: number): number[] {
	return zeiten.filter((z) => Math.abs(jetzt - z) < SAALFENSTER_MS);
}

/** Ob von diesem Absender noch eine Meldung angenommen wird. */
export function saalmeldungFrei(zeiten: readonly number[], jetzt: number): boolean {
	return imSaalfenster(zeiten, jetzt).length < SAALMELDUNGEN_JE_ABSENDER;
}
