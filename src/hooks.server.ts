import type { Handle } from '@sveltejs/kit/hooks';
import { VERSAMMLUNG_ADRESSKOPFZEILE } from '$app/env/private';
import { SITZUNGS_COOKIE, sitzungAufloesen } from '#lib/server/auth.js';
import { VERWALTUNG_VORBEHALTEN, darfStammdatenAendern, verlangtVerwaltung } from '#lib/domain/rollen.js';
import { istOffenerPfad } from '#lib/domain/oeffentlich.js';
import { adresseAusKopfzeile } from '#lib/domain/anmeldeschutz.js';
import { EINGABE_MIT_NUL, enthaeltNul } from '#lib/domain/steuerzeichen.js';
import { absageantwort, anmeldeantwort, antwortform } from '#lib/server/absageantwort.js';
import { sperreNulImRumpf } from '#lib/server/nulsperre.js';
import { rueckkehrziel } from '#lib/server/rueckkehrziel.js';
import {
	mitBegrenztemRumpf,
	OFFENER_RUMPF_HOECHSTENS,
	RUMPF_ZU_GROSS,
	ueberDerRumpfgrenze
} from '#lib/server/rumpfgrenze.js';
import { beschriftet } from '#lib/server/sicherheitskopfzeilen.js';
import { warneBeimStart } from '#lib/server/startwarnung.js';
import { starteZeitgeber } from '#lib/server/zeitgeber.js';

/*
 * **Der einzige Vorgang ohne Anfrage** (01.09.2026). `hooks.server.ts` wird beim
 * Hochfahren des Dienstes einmal ausgewertet — das ist die Stelle, an der ein
 * Zeitgeber anfängt. Was er tut und warum er kein Aufräumjob ist, steht in
 * `#lib/server/zeitgeber.js`.
 */
starteZeitgeber();
warneBeimStart();

/**
 * Ein Wächter je Anfrage statt verteilter Prüfungen in Komponenten.
 *
 * Geschützt ist alles ausser den ausdrücklich offenen Pfaden. Das ist die
 * sichere Richtung: Wer eine neue Seite anlegt und nichts weiter tut, hat sie
 * geschützt und nicht versehentlich offen.
 */
/**
 * `/z` ist der Zugang des Eigentümers und muss offen sein: Wer seine Karte
 * scannt, ist nicht angemeldet und soll es auch nicht werden müssen. Der Schutz
 * liegt dort nicht am Wächter, sondern am Code selbst — 97 Bit Zufall, nur als
 * Prüfwert gespeichert, mit dem Schliessen der Versammlung wertlos. Die Seite
 * zeigt die eigenen Angaben, wo die Versammlung steht und was sie verkündet hat;
 * die offene Frage erst, wenn die Sitzungsleitung bestätigt hat (Entscheid 0101).
 *
 * `/e` ist der Einstieg über den QR-Code auf der Leinwand. Er ist für alle
 * derselbe und deshalb kein Zugangsmerkmal: Er führt zu einem Formular, nicht in
 * die Versammlung, und erzeugt nie eine Stimmberechtigung ohne ausdrückliche
 * Freigabe.
 */
// `/p` ist die Präsentationssicht: Sie läuft auf dem Beamer-Gerät, das sich
// nicht anmeldet. Ihr Zugang hängt am versammlungsgebundenen Anzeigecode.
//
// **Die Liste steht in der Domäne** (`domain/oeffentlich.ts`), weil auch das
// Gerüst sie braucht: Was ohne Anmeldung erreichbar ist, trägt keinen Knopf
// zur Sitzungsleitung. Zwei getrennte Listen liefen auseinander.

/**
 * Die Herkunft einer Anfrage — oder `null`, wenn ihr nicht zu trauen ist.
 *
 * **Der Punkt, an dem eine Herkunftssperre steht und fällt.** Steht die
 * Anwendung hinter einem Reverse Proxy, ist die Adresse der Verbindung die des
 * Proxys; eine Sperre darauf träfe alle Nutzer zugleich. Nimmt man stattdessen
 * `x-forwarded-for` ungeprüft, ist die Sperre wertlos — die Zeile darf jeder
 * selbst setzen, und ein Angreifer wechselt seine Adresse mit jedem Versuch.
 *
 * Deshalb wird die Zeile **nur** ausgewertet, wenn der Betrieb sie ausdrücklich
 * benennt (`VERSAMMLUNG_ADRESSKOPFZEILE`, im Regelfall `x-forwarded-for`). Ohne
 * Angabe gilt die Adresse der Verbindung, richtig für den Direktbetrieb im
 * Saal. Ist die Anwendung hinter einem Proxy und die Zeile **nicht** gesetzt,
 * ist das die Adresse des Proxys, und die Sperre zählt alle Aufrufer als einen.
 * Hinter einem Proxy gehört die Zeile deshalb gesetzt.
 */
function herkunft(event: Parameters<Handle>[0]['event']): string | null {
	const kopfzeile = VERSAMMLUNG_ADRESSKOPFZEILE?.trim();
	if (kopfzeile) {
		// Vorne steht, was der Aufrufer selbst mitschickte; zählen darf nur, was
		// der Proxy hinten angehängt hat (A4, siehe `adresseAusKopfzeile`).
		// Ob es überhaupt eine Adresse ist, prüft `anmelden()`.
		return adresseAusKopfzeile(event.request.headers.get(kopfzeile));
	}
	try {
		const adresse = event.getClientAddress();
		return adresse || null;
	} catch {
		// Manche Umgebungen kennen keine Adresse. Dann gibt es keine.
		return null;
	}
}

// Der Fehlerhaken samt Begründung: `src/lib/server/fehlerhaken.ts`.
export { handleError } from '#lib/server/fehlerhaken.js';

export const handle: Handle = async ({ event, resolve }) => {
	// Ein NUL-Zeichen sagt am Eingang ab, vor jeder Abfrage
	// (`domain/steuerzeichen.ts`): in Suchteil und Pfad gleich hier, im Rumpf
	// beim Lesen. Die Pfadwerte, weil SvelteKit sie dekodiert und etwa
	// `/anhang/[pruefsumme]` sie ungeprüft abfragt (Codeprüfung, 27.10.2026).
	if (enthaeltNul([...event.url.searchParams]) || enthaeltNul(Object.values(event.params))) {
		// Eine Datenanfrage (`__data.json`, etwa die Suche auf `/verlauf`) liest
		// ihre Meldung nur als JSON-Zeichenkette; aus HTML machte der Client
		// «Error: 400» ohne Satz (`load_data` in `@sveltejs/kit`).
		const antwort = event.isDataRequest
			? new Response(JSON.stringify(EINGABE_MIT_NUL), {
					status: 400,
					headers: { 'content-type': 'application/json' }
				})
			: absageantwort(EINGABE_MIT_NUL, antwortform(event.request.headers), 400);
		return beschriftet(antwort, event.url);
	}

	const pfad = event.url.pathname;
	const istOffen = istOffenerPfad(pfad);

	// Ohne Anmeldung nur ein kleiner Rumpf (`server/rumpfgrenze.ts`), vor
	// Sitzung und Datenbank. Pfad **und** Route, aus demselben Grund wie bei
	// der Rollenprüfung unten: Ein kodierter Pfad erreicht dieselbe Route.
	if (istOffen || istOffenerPfad(event.route?.id ?? '')) {
		const begrenzt = await mitBegrenztemRumpf(event.request, OFFENER_RUMPF_HOECHSTENS);
		if (!begrenzt) {
			return beschriftet(
				absageantwort(RUMPF_ZU_GROSS, antwortform(event.request.headers), 413),
				event.url
			);
		}
		// `request` ist nur im Typ schreibgeschützt; die Aktionen lesen es von hier.
		Object.defineProperty(event, 'request', { value: begrenzt });
	}
	sperreNulImRumpf(event.request);

	const merkmal = event.cookies.get(SITZUNGS_COOKIE);
	event.locals.benutzer = await sitzungAufloesen(merkmal);
	// Für die Herkunftssperre der Anmeldung. Steht hier und nicht in der Route,
	// weil die Bewertung «vertrauenswürdig oder nicht» eine Betriebsfrage ist.
	event.locals.herkunft = herkunft(event);

	/*
	 * **Der Wächter wirft nicht, er antwortet** (Abnahme 08.08.2026).
	 *
	 * Vorher standen hier `redirect()` und `error()`. Beide werfen, und SvelteKit
	 * baut die Antwort daraus **oberhalb** aller Haken zusammen — die Kopfzeilen
	 * unten sahen sie deshalb nie. Ausgerechnet die Absage war eine vollständige
	 * HTML-Seite ohne `frame-ancestors`, also genau die Gattung, die die Regel
	 * schützen soll. Wer selbst antwortet, kann selbst beschriften.
	 */
	if (!istOffen && !event.locals.benutzer) {
		// Ziel merken, damit die Anmeldung dorthin zurückführt.
		const zurueck = rueckkehrziel(event.request, event.url);
		const ziel = zurueck === '/' ? '' : `?weiter=${encodeURIComponent(zurueck)}`;
		return beschriftet(
			anmeldeantwort(`/anmelden${ziel}`, antwortform(event.request.headers)),
			event.url
		);
	}

	if (!istOffen && ueberDerRumpfgrenze(event.request, event.route?.id)) {
		return beschriftet(
			absageantwort(RUMPF_ZU_GROSS, antwortform(event.request.headers), 413),
			event.url
		);
	}

	/*
	 * Zweiter Wächter: angemeldet heisst nicht befugt. Die Rollen standen bis
	 * zum 04.08.2026 unbenutzt in der Datenbank — wer ein Konto hatte, konnte
	 * Wertquoten ändern. Siehe `#lib/domain/rollen.js`.
	 *
	 * **Geprüft werden die aufgelöste Route UND der rohe Pfad** (Sicherheits-
	 * durchgang 15.09.2026, am laufenden Stand nachgemessen).
	 *
	 * Bis dahin stand hier allein `event.url.pathname` — der **rohe** Pfad. Die
	 * Route löst SvelteKit aber über den **dekodierten** auf
	 * (`decode_pathname` in `runtime/server/respond.js`), und die beiden sahen
	 * verschiedene Dinge. Gemessen mit einem Konto der Rolle `chair`:
	 *
	 * | Pfad | vorher |
	 * |---|---|
	 * | `POST /gemeinschaften` | 403, gesperrt |
	 * | `POST /%67emeinschaften` | **Aktion lief** |
	 *
	 * `%67` ist ein `g`. Ein einziges kodiertes Zeichen hob die ganze
	 * Rollentrennung auf — für jeden Schreibweg unter `/gemeinschaften`,
	 * `/betreiber` und `/personen`. Die Mandantengrenze war nie betroffen, die
	 * hängt am Zeilenschutz der Datenbank und nicht am Pfad.
	 *
	 * **Warum beide und nicht nur `route.id`.** Die Route ist der richtige
	 * Anker, weil sie normalisiert ist und sich nicht kodieren lässt. Aber sie
	 * ist `null`, wo keine Route greift, und eine Prüfung, die dann nichts mehr
	 * findet, wäre in der falschen Richtung nachgiebig. Zwei Anker, und **einer**
	 * genügt zum Sperren: Das ist die Richtung, in der ein Irrtum nichts öffnet.
	 */
	const wege = [event.route?.id, pfad].filter((w): w is string => Boolean(w));
	if (
		event.locals.benutzer &&
		wege.some((w) => verlangtVerwaltung(w, event.request.method)) &&
		!darfStammdatenAendern(event.locals.benutzer.role)
	) {
		return beschriftet(
			absageantwort(VERWALTUNG_VORBEHALTEN, antwortform(event.request.headers)),
			event.url
		);
	}

	return beschriftet(await resolve(event), event.url);
};
