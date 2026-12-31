/**
 * Wie gross eine Anfrage an eine Seite ohne Anmeldung sein darf.
 *
 * **Warum eine zweite Grenze neben `BODY_SIZE_LIMIT`.** Die 102M in
 * `compose.prod.yml` gelten für den ganzen Dienst, gebraucht werden sie nur von
 * den Hochladewegen, und die verlangen alle eine Anmeldung. Die offenen Seiten
 * nehmen Namen, Codes und kurze Texte entgegen. Die Grenze steht in der
 * Anwendung und nicht nur im Proxy davor, weil das Notebook im
 * Versammlungsraum keinen hat (AD-9, AD-18).
 *
 * **Warum 64 KB.** Das längste Formular ohne Anmeldung ist die Vollmacht mit
 * Weisungen je Traktandum auf `/z`; auch mit vielen Traktanden bleibt es bei
 * wenigen Kilobyte.
 *
 * **Für wen sie gilt, entscheidet der Hook** mit `istOffenerPfad`, derselben
 * Liste, die den Zugang öffnet: Wer eine Seite öffnet, hat sie begrenzt.
 * `tests/waechter/rumpfgrenze.test.ts` hält das fest.
 */
export const OFFENER_RUMPF_HOECHSTENS = 64 * 1024;

/**
 * Mit Anmeldung, ausser an den Seiten, die ein ganzes Abschlusspaket annehmen:
 * fünf Nachweise zu 10 MB (`nachweisgrenze.ts`) und das Formular darum herum.
 */
export const RUMPF_HOECHSTENS = 52 * 1024 * 1024;
const PAKETROUTEN = new Set(['/pruefen', '/gemeinschaften/[id=kennung]/einspielen']);

/**
 * Ob eine angemeldete Anfrage mehr mitbringt, als ihre Seite braucht.
 *
 * Nach der angekündigten Grösse; ein Browser nennt sie bei jedem Formular. Ein
 * Rumpf ohne Angabe wird abgewiesen, denn gelesen würde er bis `BODY_SIZE_LIMIT`.
 * Die Route und nicht der Pfad: Sie lässt sich nicht kodieren.
 */
export function ueberDerRumpfgrenze(anfrage: Request, route: string | null | undefined): boolean {
	if (!anfrage.body || PAKETROUTEN.has(route ?? '')) return false;
	const angabe = anfrage.headers.get('content-length');
	return angabe === null || Number(angabe) > RUMPF_HOECHSTENS;
}

export const RUMPF_ZU_GROSS = 'Die Eingabe ist zu gross. Bitte kürzen Sie sie und senden Sie sie noch einmal.';

/**
 * Liest den Rumpf bis zur Grenze und gibt die Anfrage mit dem gelesenen Rumpf
 * zurück; `null`, wenn er grösser ist.
 *
 * Eine angekündigte Grösse über der Grenze genügt für die Absage, ohne ein Byte
 * zu lesen. Ohne Angabe (`transfer-encoding: chunked`) zählt, was ankommt.
 *
 * **Der Leser wird freigegeben, nicht abgebrochen:** `cancel()` schlösse die
 * Verbindung, und die Absage käme nicht an. Den Rest verwirft SvelteKit nach
 * der Antwort, ohne ihn zu behalten (`drain_request` in
 * `@sveltejs/kit/node`).
 */
export async function mitBegrenztemRumpf(anfrage: Request, hoechstens: number): Promise<Request | null> {
	if (!anfrage.body) return anfrage;
	if (Number(anfrage.headers.get('content-length')) > hoechstens) return null;

	const leser = anfrage.body.getReader();
	// Ein Puffer in fester Grösse statt einer Liste der Stücke: Wie klein sie
	// ankommen, bestimmt der Absender, und jedes trüge seinen eigenen Aufwand.
	const puffer = new Uint8Array(hoechstens);
	let groesse = 0;
	try {
		for (;;) {
			const { done, value } = await leser.read();
			if (done) break;
			if (groesse + value.byteLength > hoechstens) return null;
			puffer.set(value, groesse);
			groesse += value.byteLength;
		}
	} finally {
		leser.releaseLock();
	}
	return new Request(anfrage, { body: puffer.slice(0, groesse) });
}
