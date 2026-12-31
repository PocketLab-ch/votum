/**
 * Die Antwort eines fremden Dienstes, höchstens bis zu einer Grösse.
 *
 * Zeitstempeldienst, Sprachmodell, immotool und Authentik antworten mit
 * wenigen Kilobyte. Gelesen wird Stück für Stück, und gezählt wird, was nach
 * dem Entpacken ankommt: Eine Angabe in den Kopfzeilen sagt nur, was der Dienst
 * behauptet. Ein Prozess bedient alle Versammlungen; eine übergrosse Antwort
 * endet deshalb mit einer Absage dieses einen Abrufs.
 */
const MB = 1024 * 1024;

/** Genügt für alles, was kein Bestand ist. */
export const ANTWORT_HOECHSTENS = MB;

export class AntwortZuGross extends Error {
	constructor(hoechstens: number) {
		super(`Die Antwort ist grösser als ${Math.floor(hoechstens / MB)} MB und wird nicht gelesen.`);
		this.name = 'AntwortZuGross';
	}
}

export async function liesAntwort(
	antwort: Response,
	hoechstens = ANTWORT_HOECHSTENS
): Promise<Uint8Array> {
	if (!antwort.body) return new Uint8Array();
	const leser = antwort.body.getReader();
	const stuecke: Uint8Array[] = [];
	let groesse = 0;
	for (;;) {
		const { done, value } = await leser.read();
		if (done) break;
		groesse += value.byteLength;
		if (groesse > hoechstens) {
			// Schliesst die Verbindung; was noch unterwegs ist, wird nicht angenommen.
			await leser.cancel().catch(() => {});
			throw new AntwortZuGross(hoechstens);
		}
		stuecke.push(value);
	}
	return new Uint8Array(Buffer.concat(stuecke, groesse));
}

export async function liesJson<T>(antwort: Response, hoechstens = ANTWORT_HOECHSTENS): Promise<T> {
	return JSON.parse(new TextDecoder().decode(await liesAntwort(antwort, hoechstens))) as T;
}
