/**
 * Der sichtbare Text von `main`, mit aufgeklappten «Einzelheiten».
 *
 * **Anlass** (Schritt 8, Durchstich vor Ausrollen B, 03.12.2026): Ab der
 * Fassung 2026-12-20 steht ein Teil des Kastens «Reglementsvorbehalt» unter
 * einem zugeklappten `<details class="einzelheiten">` (`Ergebniskarte.svelte`).
 * `innerText` liest Zugeklapptes nicht; drei Drehbücher wurden deshalb rot,
 * obwohl der Satz auf der Seite stand. Alle Drehbücher lesen `main` deshalb
 * über diesen Helfer, und `tests/waechter/drehbuch-haupttext.test.ts` hält das
 * fest.
 *
 * Aufgeklappt werden nur die «Einzelheiten» der Ergebniskarte, nicht jeder
 * Ausklapper: Andere zeigen absichtlich zu, und ein Drehbuch, das ihren Inhalt
 * erwartet, soll sie selbst öffnen. `innerText` bleibt, weil es Abstände
 * zwischen Blöcken setzt; `textContent` klebt Wörter über Elementgrenzen.
 *
 * @param {import('playwright').Page} seite
 * @returns {Promise<string>}
 */
export async function haupttext(seite) {
	await seite
		.locator('main details.einzelheiten:not([open])')
		.evaluateAll((ds) => ds.forEach((d) => (d.open = true)));
	return seite.locator('main').innerText();
}
