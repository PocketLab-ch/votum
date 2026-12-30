/**
 * JSON aus fremder Hand, so weit gezähmt, dass es sich weiterreichen lässt (rein).
 *
 * Das Inhaltsverzeichnis eines mitgebrachten Pakets geht als Ganzes an die Seite
 * und beim Einspielen in die Datenbank. Beide setzen gewöhnliche Werte voraus:
 * keine Felder, die Eigenschaften jedes Objekts überdecken (`toString`,
 * `__proto__`), keine Verschachtelung ohne Ende, kein Nullzeichen und kein halbes
 * Bildzeichen im Text. Was
 * davon abweicht, fällt weg; ein echtes Inhaltsverzeichnis enthält nichts davon
 * und bleibt, wie es ist.
 */
const HOECHSTE_TIEFE = 10;

/** Was PostgreSQL in `jsonb` nicht annimmt, fällt weg oder wird zum Ersatzzeichen. */
const alsText = (t: string) => t.replaceAll('\u0000', '').toWellFormed();

export function gezaehmt(wert: unknown, tiefe = 0): unknown {
	if (typeof wert === 'string') return alsText(wert);
	if (typeof wert !== 'object' || wert === null) return wert;
	if (tiefe >= HOECHSTE_TIEFE) return null;
	if (Array.isArray(wert)) return wert.map((w) => gezaehmt(w, tiefe + 1));
	return Object.fromEntries(
		Object.entries(wert)
			// Zuerst säubern, dann prüfen: Ein Nullzeichen im Namen verdeckte sonst, wie er danach heisst.
			.map(([feld, w]) => [alsText(feld), w] as const)
			.filter(([feld]) => !(feld in Object.prototype))
			.map(([feld, w]) => [feld, gezaehmt(w, tiefe + 1)])
	);
}
