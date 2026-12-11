import { randomUUID } from 'node:crypto';
import type { HandleServerError } from '@sveltejs/kit/hooks';

/**
 * Jeder unerwartete Serverfehler hinterlässt genau eine Zeile, und zwar ohne
 * Geheimnis darin.
 *
 * **Der Anlass** (09.09.2026). Ein Durchstich blieb auf der nackten
 * Ausweichseite stehen. Die Ursache liess sich nur deshalb klären, weil das
 * Drehbuch nebenbei die Browserkonsole mitschrieb: Es war gar kein
 * Serverfehler, sondern ein Netzunterbruch beim Nachladen des Layouts
 * (`net::ERR_NETWORK_CHANGED`).
 *
 * **Was hier zuerst stand, war falsch** (aus dem Code-Review, berichtigt am
 * selben Tag): «Im Serverprotokoll stand dazu nichts.» Kit 2 hatte sehr wohl
 * einen eingebauten `handleError`, der `[status] METHODE pathname` plus Stapel
 * ausgab (`runtime/server/utils.js`, `format_server_error`). Im Vorfall stand
 * nichts da, weil es keinen Serverfehler gab — das ist die richtige Auskunft
 * und nicht das Fehlen eines Hakens.
 *
 * **Der eigentliche Grund ist ein Leck, kein Komfort.** Der eingebaute Logger
 * von Kit 2 schrieb `event.url.pathname`. Ein unerwarteter Wurf in `/z/[code]` oder
 * `/p/[code]` schrieb damit den Zugangscode eines Eigentümers oder den
 * Anzeigecode der Leinwand ins Containerprotokoll. `event.route.id` ist das
 * Muster (`/z/[code]`) und trägt nie einen Wert — dieselbe Überlegung wie bei
 * `referrer-policy: same-origin` in `src/lib/server/sicherheitskopfzeilen.ts`.
 *
 * **Seit SvelteKit 3** schreibt der eingebaute Haken (`default_handle_error`
 * in `runtime/server/errors.js`) nur noch den Stapel unerwarteter Fehler und
 * keinen Pfad. Das Leck dort gibt es nicht mehr; der eigene Haken bleibt für
 * die Kennung, die Seite und Protokoll verbindet, und für die Kurzzeilen der
 * Absagen, die der eingebaute gar nicht schreibt.
 *
 * **Zwei Belege, die hier zuerst standen, tragen nicht** (aus dem Review der
 * berichtigten Fassung). Beim 404 war es NICHT dasselbe: `/z/[code]` matcht
 * jede Eingabe und endet immer in einer Umleitung, dort entsteht gar kein 404;
 * und `/b/[marke]` erzeugt seinen 404 über `error(404, …)`, also einen
 * `HttpError`, den auch der eingebaute Logger nie zu sehen bekam.
 *
 * **Die Kennung verbindet Seite und Protokoll.** Sie steht in der Meldung im
 * Browser und in der Zeile im Protokoll. Wer eine weisse Seite meldet, kann acht
 * Zeichen vorlesen; ohne sie ist «bei mir kam ein Fehler» nicht auffindbar.
 *
 * **Was hier ankommt, hat SvelteKit 3 geändert.** Bis Kit 2 kehrte ein
 * `HttpError` aus `error(...)` zurück, bevor dieser Haken lief. Seit Kit 3
 * kommt er an, als `kind: 'app'` (`runtime/server/errors.js`,
 * `handle_error_and_jsonify`), und `status` und `message` stehen nicht mehr
 * neben `error`, sondern je nach Art in `error` selbst. Im Bau sind die
 * alten Felder `undefined`, nur der Entwicklungsserver füllt sie noch nach.
 * Die alte Fassung hätte deshalb im Betrieb jede Meldung durch `undefined`
 * ersetzt und keinen 500 mehr erkannt, ohne dass ein Test rot wurde
 * (gemessen 11.12.2026). Fehler aus `error(...)` bleiben wie bisher ohne
 * Zeile und unverändert: Sie sind Absagen, die die Anwendung selbst
 * ausspricht. Die beiden Wächter unten werfen ohnehin nicht, sie antworten.
 *
 * Eine Zeile bekommen `SvelteKitError` (`kind: 'framework'`), abgewiesene
 * Eingaben (`kind: 'validation'`) und echte Ausnahmen (`kind: 'unknown'`),
 * also etwa 405 ohne Formularaktion, 415 mit falscher Inhaltsart, 413 bei zu
 * grossem Anhang. Ohne sie hinterliesse ausgerechnet ein abgewiesener Upload
 * weder auf der Seite noch im Protokoll eine Spur.
 */
export const handleError: HandleServerError = (eingang) => {
	// Fehler aus `error(...)`: die Antwort der Anwendung, nicht anfassen.
	if (eingang.kind === 'app') return;

	const { event } = eingang;
	const status = eingang.kind === 'unknown' ? 500 : eingang.error.status;
	const wann = new Date().toISOString();
	const wo = event.route.id ?? '(ohne Route)';

	/*
	 * **Stumm bleibt nur der 404 OHNE Route**, und das ist keine Bequemlichkeit:
	 * Wenn gar keine Route passte, wäre der Pfad das Einzige, was die Zeile
	 * brauchbar machen würde, und genau der darf hier nicht hin. Eine Zeile «404
	 * (ohne Route)» je Scanner-Anfrage ist Rauschen ohne Auskunft.
	 *
	 * **Hier stand zuerst `status === 404`, und das war zu grob** (aus dem
	 * Review der berichtigten Fassung, danach am laufenden Dev nachgemessen).
	 * Es gibt 404 MIT Route: `call_action` wirft «No action with name … found»
	 * als `SvelteKitError`, wenn ein POST auf `?/<aktion>` einen Namen nennt,
	 * den es nicht mehr gibt — ein umbenanntes Formular, ein alter offener
	 * Reiter. Genau dort ist die Zeile wertvoll und leckfrei, denn sie trägt
	 * Route und Methode und keinen Pfad. Gemessen: Ein POST auf
	 * `/anmelden?/gibtesnicht` hinterliess mit der groben Fassung nichts.
	 */
	if (status === 404 && event.route.id === null) return;

	if (status !== 500) {
		// Kurzzeile ohne Stapel: Diese Fälle sind Absagen an eine Anfrage und
		// keine Störung im Haus. Sichtbar müssen sie trotzdem sein. Ohne
		// Rückgabe übernimmt SvelteKit Status und Meldung der Absage.
		console.error(`[${status}] ${wann} ${event.request.method} ${wo}`);
		return;
	}

	const kennung = randomUUID().slice(0, 8);
	console.error(`[500 ${kennung}] ${wann} ${event.request.method} ${wo}`);
	// Der Stapel und nicht nur die Meldung: Ohne ihn steht da, DASS etwas
	// scheiterte, und nicht, wo. Er trägt kein Geheimnis: postgres.js hängt
	// Abfrage und Werte als nicht aufzählbare Felder an, nicht an `stack`.
	// Seit Kit 3 kommt ein `SvelteKitError` nur noch als `{ status, message }`
	// an, ohne Stapel; dann steht seine Meldung da.
	const ursache = eingang.kind === 'unknown' ? eingang.error : eingang.error.message;
	console.error(ursache instanceof Error ? (ursache.stack ?? ursache.message) : String(ursache));

	// Nach aussen nur die Kennung. Was schiefging, steht im Protokoll und nicht
	// auf einer Seite, die im Saal an der Wand hängen kann.
	return { status: 500, message: `Unerwarteter Fehler (${kennung})` };
};
