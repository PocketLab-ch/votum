/**
 * Fremde Auszeichnung im Website-Abzug (Härtung aus der Sicherheitsprüfung zu
 * 432d97e3, 01.12.2026). Die Website setzt die Texte per `innerHTML`. Der Export
 * setzt selbst einige Marken (Fettung, Umbruch, Verweis auf eine eigene Seite);
 * jedes andere «<» und jedes «&» käme aus einem Regelwerkstext und würde dort
 * als Auszeichnung gelesen.
 */

/** Die Marken, die der Export setzt: der Verweis nur auf einen eigenen Pfad, höchstens mit Klasse. */
const ERLAUBT = /<\/?strong>|<br>|<a href="\/(?!\/)[a-z0-9/#_-]*"(?: class="[a-z0-9/: -]*")?>|<\/a>/g;

/**
 * @param {unknown} wert Der Abzug oder ein Teil davon.
 * @param {string} [pfad]
 * @returns {string[]} Fundstellen mit Pfad und Ausschnitt.
 */
export function fremdeAuszeichnung(wert, pfad = '') {
	if (typeof wert === 'string') {
		const rest = wert.replace(ERLAUBT, (m) => ' '.repeat(m.length));
		const i = rest.search(/[<&]/);
		return i < 0 ? [] : [`${pfad || '/'}: «${wert.slice(Math.max(0, i - 30), i + 30)}»`];
	}
	if (wert && typeof wert === 'object') {
		return Object.entries(wert).flatMap(([k, v]) => [
			...(/[<&]/.test(k) ? [`${pfad}/${k}: Schlüssel`] : []),
			...fremdeAuszeichnung(v, `${pfad}/${k}`)
		]);
	}
	return [];
}
