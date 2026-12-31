/**
 * Wohin es nach der Anmeldung zurückgeht, wenn die Sitzung abgelaufen war.
 *
 * Bei einem Aufruf an dieselbe Adresse. Bei einem Absenden an die Seite, von der es kam:
 * Ein Knopf, der eine Datei holt (`abschlusspaket.zip`, `stimmnachweis/[datei]`), zeigt auf
 * eine Adresse ohne Seite, und die Anmeldung führt immer mit einem GET zurück. Dort stünde
 * «GET method not allowed». Abgeschickt wird nichts nachträglich; der Knopf steht wieder da.
 *
 * `Referer` schickt der Browser an Votum selbst (`referrer-policy: same-origin`). Fehlt er
 * oder nennt er eine andere Seite, bleibt es bei der Adresse. Nur der Pfad zählt.
 */
export function rueckkehrziel(anfrage: Request, adresse: URL): string {
	const woher = anfrage.headers.get('referer');
	if (anfrage.method !== 'POST' || !woher || !URL.canParse(woher)) return adresse.pathname;
	const seite = new URL(woher);
	return seite.origin === adresse.origin ? seite.pathname : adresse.pathname;
}
