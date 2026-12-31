/**
 * Anmeldung über Authentik (Story 4.1, FR-26, AD-9).
 *
 * OpenID Connect mit Authorization Code und PKCE, von Hand statt über eine
 * Bibliothek: Der Fluss besteht aus zwei Aufrufen und einer Prüfung, und eine
 * Bibliothek brächte hier mehr Abhängigkeit als Nutzen — bei etwas, das im
 * Versammlungsraum auch ausfallen können muss.
 *
 * **Jeder Aufruf hat ein Zeitlimit** (AD-9). Ohne eines hinge die Anmeldeseite
 * im Saal ohne Netz, bis das Betriebssystem aufgibt, und die Rückfallebene käme
 * zu spät.
 */
import { createHash, randomBytes } from 'node:crypto';
import { AUTHENTIK_CLIENT_ID, AUTHENTIK_CLIENT_SECRET, AUTHENTIK_ISSUER } from '$app/env/private';
import type postgres from 'postgres';
import { alsBetreiber, sql } from './db';
import { erreichbarkeitsfrage, PRUEFUNG_HOECHSTENS_MS } from './erreichbarkeit';
import { sperreKonten } from './kontensperre';
import { liesJson } from './fremdantwort';
import { schreibeVerlauf, type Handelnder } from './audit';
import { EREIGNISARTEN, ereignis } from '#lib/domain/verlauf.js';
import { ERREICHBARKEIT_ZEITLIMIT_MS, type Erreichbarkeit } from '#lib/domain/anmeldewege.js';
import {
	darfErstverknuepfen,
	nachgezogeneAngaben,
	namensschluessel,
	normalisiereEmail
} from '#lib/domain/kontoverknuepfung.js';
import type { Rolle } from '#lib/domain/rollen.js';
import { ohneSchluss } from '#lib/domain/textgrenzen.js';
import { normalisiere } from '#lib/domain/zugang.js';
import type { AngemeldeterBenutzer } from './auth';

/**
 * Kurzlebige Kekse für den einen Anlauf.
 *
 * Sie stehen hier und nicht in der Route: Aus einem `+server.ts` lässt
 * SvelteKit nur die Verben ausführen — jede andere Ausfuhr bricht den Aufruf ab,
 * und zwar erst zur Laufzeit.
 */
export const ZUSTAND_COOKIE = 'versammlung_oidc_zustand';
export const PRUEFER_COOKIE = 'versammlung_oidc_pruefer';
export const ZIEL_COOKIE = 'versammlung_oidc_ziel';
/** Gesetzt, wenn der Anlauf eine Bestätigung ist und keine Anmeldung (`anlaufBestaetigung`). */
export const BESTAETIGUNG_COOKIE = 'versammlung_oidc_bestaetigung';

/**
 * Steht an einem Gerät, an dem sich jemand abgemeldet hat, bis zur nächsten
 * gelungenen Anmeldung über Authentik. So lange verlangt jeder Anlauf dort das
 * Kennwort neu: Die Sitzung bei Authentik läuft weiter, und am Notebook im Saal
 * sitzt vielleicht schon die nächste Person (Entscheid 0105).
 */
export const ABGEMELDET_COOKIE = 'votum_abgemeldet';
/** Dasselbe für den Zugang der Eigentümer; ein Keks gilt nur unter seinem Pfad. */
export const ABGEMELDET_ZUGANG_COOKIE = 'votum_abgemeldet_z';
export const ABGEMELDET_SEKUNDEN = 90 * 24 * 3600;

/** So alt darf eine Anmeldung bei Authentik höchstens sein, wenn eine neue verlangt ist. */
const NEUANMELDUNG_HOECHSTALTER_SEKUNDEN = 30;

/** Pfad, auf den die Anlaufkekse begrenzt sind. */
export const OIDC_KEKSPFAD = '/anmelden';

export interface AuthentikEinstellungen {
	aussteller: string;
	clientId: string;
	clientSecret: string;
}

export function einstellungen(): AuthentikEinstellungen | null {
	const aussteller = ohneSchluss(AUTHENTIK_ISSUER ?? '', /\//);
	const clientId = AUTHENTIK_CLIENT_ID;
	const clientSecret = AUTHENTIK_CLIENT_SECRET;
	if (!aussteller || !clientId || !clientSecret) return null;
	return { aussteller, clientId, clientSecret };
}

export function istEingerichtet(): boolean {
	return einstellungen() !== null;
}

/**
 * Wohin die Anmeldung umleiten darf: nur zum Ursprung des eingerichteten
 * Anbieters.
 *
 * **Warum es das gibt** (Umstieg auf SvelteKit 3, Ausrollen 11.12.2026). Kit 3
 * lehnt `redirect()` auf eine fremde Adresse ab (`redirect_external_not_allowed`),
 * solange der Aufruf sie nicht ausdrücklich erlaubt. Die Anmeldung über
 * Authentik endete auf dem Betrieb deshalb mit 500, und kein Durchstich sah
 * es, weil sie sich lokal anmelden. Erlaubt ist genau der Ursprung aus
 * `AUTHENTIK_ISSUER`; zeigt die Anmeldeadresse aus der Discovery woandershin,
 * scheitert die Umleitung, statt dorthin zu führen.
 */
export function anbieterUrsprung(): string[] {
	const e = einstellungen();
	return e ? [new URL(e.aussteller).origin] : [];
}

/**
 * Prüft, ob Authentik antwortet.
 *
 * Fragt das Konfigurationsdokument ab — es ist der einzige Endpunkt, den es
 * ohne Zugangsdaten gibt, und wenn er antwortet, antwortet der Rest auch. Das
 * Ergebnis wird kurz gemerkt: Die Anmeldeseite wird im Saal von vierzehn
 * Telefonen zugleich geöffnet, und vierzehn Prüfungen mit je zwei Sekunden
 * Zeitlimit wären vierzehnmal dieselbe Auskunft.
 */
const antwortet = erreichbarkeitsfrage(async (aussteller) => {
	const antwort = await fetch(`${aussteller}/.well-known/openid-configuration`, {
		signal: AbortSignal.timeout(PRUEFUNG_HOECHSTENS_MS)
	});
	return antwort.ok;
});

export async function pruefeErreichbarkeit(): Promise<Erreichbarkeit> {
	const e = einstellungen();
	if (!e) return 'nicht_eingerichtet';

	return (await antwortet(e.aussteller)) ? 'erreichbar' : 'nicht_erreichbar';
}

interface Konfiguration {
	authorization_endpoint: string;
	token_endpoint: string;
	userinfo_endpoint: string;
}

async function konfiguration(e: AuthentikEinstellungen): Promise<Konfiguration> {
	const antwort = await fetch(`${e.aussteller}/.well-known/openid-configuration`, {
		signal: AbortSignal.timeout(ERREICHBARKEIT_ZEITLIMIT_MS * 2)
	});
	if (!antwort.ok) throw new Error(`Authentik antwortet mit ${antwort.status}`);
	return liesJson<Konfiguration>(antwort);
}

export interface Anlauf {
	url: string;
	zustand: string;
	pruefer: string;
}

/**
 * Baut den Verweis zur Anmeldung bei Authentik.
 *
 * PKCE auch mit Client-Secret: Der Prüfer bindet die Antwort an genau diesen
 * Anlauf. Ohne ihn liesse sich ein abgefangener Code in einer anderen Sitzung
 * einlösen.
 */
/**
 * Beginnt einen Anmeldeanlauf.
 *
 * **`erneut` erzwingt die Anmeldemaske** (`prompt=login` und `max_age`). Ohne sie nimmt
 * Authentik stillschweigend die Sitzung, die im Browser schon offen ist — das
 * ist der Sinn einer einmaligen Anmeldung und im Regelfall richtig.
 *
 * Im Ausnahmefall ist es eine Sackgasse, und zwar eine, aus der niemand von
 * selbst herausfindet: Wer als Bewirtschaftung angemeldet ist und dann den
 * Eigentümerzugang öffnet, bekommt seine **Bewirtschaftungs-Kennung** zurück.
 * Die steht in keiner Momentaufnahme, also endet der Weg mit «zu Ihrem Konto
 * ist keine offene Versammlung eingetragen» — und ein zweiter Versuch führt
 * wieder dorthin, weil die Sitzung dieselbe bleibt. Gemeldet am 20.08.2026 mit
 * genau dem richtigen Verdacht: «Könnte es daran liegen, dass er den Token von
 * der Authentikanmeldung als Referenz nimmt?»
 */
export async function beginneAnmeldung(
	rueckweg: string,
	u: { erneut?: boolean } = {}
): Promise<Anlauf> {
	const e = einstellungen();
	if (!e) throw new Error('Authentik ist nicht eingerichtet.');

	const k = await konfiguration(e);
	// Die Umleitung erlaubt nur den Ursprung aus `AUTHENTIK_ISSUER`
	// (`anbieterUrsprung`). Zeigt die Discovery woandershin, hier abbrechen:
	// Dann greift der Rückfall der Route (lokale Anmeldung, AD-9) statt 500.
	if (!anbieterUrsprung().includes(new URL(k.authorization_endpoint, e.aussteller).origin)) {
		throw new Error('Die Anmeldeadresse liegt nicht beim eingerichteten Anbieter.');
	}
	const zustand = randomBytes(24).toString('base64url');
	const pruefer = randomBytes(32).toString('base64url');
	const abgeleitet = createHash('sha256').update(pruefer).digest('base64url');

	const p = new URLSearchParams({
		response_type: 'code',
		client_id: e.clientId,
		redirect_uri: rueckweg,
		scope: 'openid profile email',
		state: zustand,
		code_challenge: abgeleitet,
		code_challenge_method: 'S256'
	});

	// `login` und nicht `select_account`: Ersteres verlangen alle Anbieter
	// gleichermassen, Letzteres kennt nicht jeder — und ein Anlauf, der an einem
	// nicht unterstützten Wert scheitert, hilft niemandem weiter.
	if (u.erneut) {
		p.set('prompt', 'login');
		// Das Höchstalter dazu: Authentik beachtet `prompt=login` je Browsersitzung nur,
		// bis sich dort einmal jemand neu angemeldet hat. `max_age` prüft es jedes Mal. Nicht
		// kürzer: Der Rückweg von der Maske braucht selbst einige Sekunden, und eine dann
		// schon wieder zu alte Anmeldung führte im Kreis.
		p.set('max_age', String(NEUANMELDUNG_HOECHSTALTER_SEKUNDEN));
	}

	return { url: `${k.authorization_endpoint}?${p}`, zustand, pruefer };
}

export interface AuthentikPerson {
	subject: string;
	benutzername: string;
	anzeigename: string;
	email: string | null;
	/** Wann sich die Person bei Authentik angemeldet hat; `null`, wenn er es nicht sagt. */
	angemeldetUm?: Date | null;
}

/**
 * Der Zeitpunkt der Anmeldung (`auth_time`) aus dem Ausweis.
 *
 * **Ohne Prüfung der Unterschrift**, und das ist hier zulässig (OpenID Connect
 * Core, 3.1.3.7, Ziffer 6): Der Ausweis kommt nicht über den Browser, sondern in
 * der Antwort auf den eigenen, mit dem Geheimnis des Klienten bezeugten Aufruf.
 */
function anmeldezeit(ausweis: string | undefined): Date | null {
	try {
		const angaben = JSON.parse(Buffer.from(ausweis?.split('.')[1] ?? '', 'base64url').toString('utf8'));
		const t = angaben.auth_time;
		return typeof t === 'number' && Number.isFinite(t) ? new Date(t * 1000) : null;
	} catch {
		return null;
	}
}

/** Tauscht den Code gegen die Angaben zur Person. */
export async function holePerson(
	code: string,
	pruefer: string,
	rueckweg: string
): Promise<AuthentikPerson> {
	const e = einstellungen();
	if (!e) throw new Error('Authentik ist nicht eingerichtet.');

	const k = await konfiguration(e);

	const antwort = await fetch(k.token_endpoint, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			grant_type: 'authorization_code',
			code,
			redirect_uri: rueckweg,
			client_id: e.clientId,
			client_secret: e.clientSecret,
			code_verifier: pruefer
		}),
		signal: AbortSignal.timeout(ERREICHBARKEIT_ZEITLIMIT_MS * 3)
	});
	if (!antwort.ok) {
		throw new Error(`Der Tausch des Codes scheiterte (${antwort.status}).`);
	}
	const marken = await liesJson<{ access_token?: string; id_token?: string }>(antwort);
	if (!marken.access_token) throw new Error('Authentik lieferte keine Zugriffsmarke.');

	const person = await fetch(k.userinfo_endpoint, {
		headers: { authorization: `Bearer ${marken.access_token}` },
		signal: AbortSignal.timeout(ERREICHBARKEIT_ZEITLIMIT_MS * 3)
	});
	if (!person.ok) throw new Error(`Die Angaben zur Person fehlen (${person.status}).`);

	const p = await liesJson<{
		sub?: string;
		preferred_username?: string;
		name?: string;
		email?: string;
	}>(person);
	if (!p.sub) throw new Error('Authentik lieferte keine Kennung der Person.');

	return {
		subject: p.sub,
		benutzername: p.preferred_username ?? p.sub,
		anzeigename: p.name ?? p.preferred_username ?? p.sub,
		email: p.email ?? null,
		angemeldetUm: anmeldezeit(marken.id_token)
	};
}

/**
 * Ein Wort ins Serverprotokoll, wenn eine Anmeldung keinen Benutzer findet.
 *
 * **Warum es das braucht.** Nach aussen sieht jeder Fehlschlag gleich aus, und
 * das ist Absicht: Wer eine fremde Adresse probiert, soll nicht erfahren, ob es
 * das Konto gibt und ob sein Fenster offensteht. Damit weiss aber auch die
 * Bewirtschaftung nicht, warum ihr neuer Mitarbeiter nicht hereinkommt, und
 * genau diese Lage hat am 20.08.2026 beim Eigentümerzugang einen halben Tag
 * gekostet.
 *
 * **Was hier NICHT hineingeht:** die Adresse, die Kennung, der Code. Nur der
 * Name des Zweigs.
 */
function halt(zweig: string): void {
	console.warn(`[anmelden/authentik] kein Benutzer: ${zweig}`);
}

/**
 * Hält einen abgewiesenen Erstverknüpfungsversuch am betroffenen Konto fest.
 *
 * Mit dem Eintrag steht in der Verlaufsansicht des Kontos, dass sich jemand
 * unter dieser Adresse anzumelden versucht hat, und wann. Die Verwaltung soll
 * vergebliche Versuche sehen.
 *
 * **Die Kennung des Anfragenden steht bewusst NICHT dabei.** Sie sagt der
 * Bewirtschaftung nichts, was sie handhaben könnte, und sie wäre eine Angabe
 * über einen Menschen, der mit diesem Konto womöglich nichts zu tun hat.
 *
 * **Und es darf die Anmeldung nicht mitreissen**, wie schon bei
 * `vermerkeRueckfall` (27.08.2026).
 */
async function vermerkeAbweisung(
	operatorId: string,
	kontoId: string,
	username: string,
	grund: string
): Promise<void> {
	try {
		await alsBetreiber(operatorId, async (tx) => {
			await schreibeVerlauf(
				tx,
				{ operatorId, userId: null, label: 'Anmeldung über Authentik' },
				ereignis(
					EREIGNISARTEN.kontoVerknuepfungAbgewiesen,
					{ art: 'app_user', id: kontoId },
					{ konto: username, grund }
				)
			);
		});
	} catch (fehler) {
		console.error(
			'Abweisung nicht vermerkt:',
			fehler instanceof Error ? fehler.message : 'unbekannter Fehler'
		);
	}
}

/**
 * Ob schon ein anderes Konto dieses Betreibers so heisst.
 *
 * Der Name steht in Protokoll, Verlauf und Siegel für die Person, die gehandelt
 * hat. Von aussen kommt deshalb keiner, den ein anderes Konto trägt; dann bleibt
 * der bisherige. Heissen zwei Personen wirklich gleich, trägt es die Verwaltung
 * in der Kontenliste ein. Verglichen wird ohne Rücksicht auf Gross und Klein,
 * Leerzeichen und unsichtbare Zeichen.
 */
async function nameVergeben(
	tx: postgres.TransactionSql,
	operatorId: string,
	kontoId: string,
	name: string
): Promise<boolean> {
	const andere = await tx<{ display_name: string }[]>`
		SELECT display_name FROM app_user WHERE operator_id = ${operatorId} AND id <> ${kontoId}
	`;
	const gesucht = namensschluessel(name);
	return andere.some((k) => namensschluessel(k.display_name) === gesucht);
}

/**
 * Zieht Name und Adresse aus Authentik nach.
 *
 * **Authentik führt die Angaben zur Person** (ADR-0004). Wer dort heiratet und
 * den Namen ändern lässt, soll nicht in jedem künftigen Protokolleintrag weiter
 * unter dem alten stehen. Bereits geschriebene Einträge bleiben davon unberührt:
 * `audit_entry.actor_label` und `minutes.created_by_label` halten den Namen als
 * Text fest, wie er zur Zeit der Handlung galt.
 *
 * **Und es darf die Anmeldung nicht mitreissen.** Derselbe Fehler wie bei
 * `vermerkeRueckfall` (27.08.2026): Was hier fliegt, würde aus einer gelungenen
 * Anmeldung eine HTTP 500 machen. Der wahrscheinlichste Grund ist nicht einmal
 * exotisch — trägt eine zweite Person dieselbe Adresse, hält der eindeutige
 * Index dagegen. Dann bleibt die alte Angabe stehen, und das ist allemal besser
 * als eine Anmeldung, die im Saal nicht gelingt.
 */
async function zieheAngabenNach(
	operatorId: string,
	benutzerId: string,
	person: AuthentikPerson,
	bisher: { displayName: string; email: string | null }
): Promise<{ displayName: string; email: string | null }> {
	const soll = nachgezogeneAngaben(
		{ anzeigename: person.anzeigename, email: person.email },
		bisher
	);
	if (soll.displayName === bisher.displayName && soll.email === bisher.email) return bisher;

	try {
		// **Unter dem gewöhnlichen Zeilenschutz**, nicht über eine Funktion mit
		// erhöhten Rechten: Der Betreiber ist an dieser Stelle bekannt, also gibt
		// es keinen Grund, die Regel zu umgehen.
		return await alsBetreiber(operatorId, async (tx) => {
			await sperreKonten(tx, operatorId);
			if (
				soll.displayName !== bisher.displayName &&
				(await nameVergeben(tx, operatorId, benutzerId, soll.displayName))
			) {
				// Kein Eintrag im Verlauf: Es geschah nichts, und er stünde nach jeder
				// Anmeldung wieder da.
				console.warn('[anmelden/authentik] Name nicht übernommen: ein anderes Konto trägt ihn');
				soll.displayName = bisher.displayName;
			}
			if (soll.displayName === bisher.displayName && soll.email === bisher.email) return bisher;
			await tx`
				UPDATE app_user
				SET display_name = ${soll.displayName}, email = ${soll.email}
				WHERE id = ${benutzerId}
			`;
			// **Auch dieser Schreibweg kommt in den Verlauf.** Er war zuerst der
			// einzige ohne Eintrag (Code-Review 15.09.2026) — und ausgerechnet der,
			// den kein Mensch auslöst. Eine Adresse, die sich von aussen ändert,
			// ohne dass es irgendwo steht, ist genau die Spur, die später fehlt.
			await schreibeVerlauf(
				tx,
				{ operatorId, userId: benutzerId, label: soll.displayName },
				ereignis(
					EREIGNISARTEN.kontoAngabenGeaendert,
					{ art: 'app_user', id: benutzerId },
					{
						weg: 'aus_authentik',
						name_vorher: bisher.displayName,
						name_nachher: soll.displayName,
						adresse_gewechselt: bisher.email !== soll.email
					}
				)
			);
			return soll;
		});
	} catch (fehler) {
		/*
		 * **Und die gemeldeten Angaben sind dann die alten** (Code-Review
		 * 15.09.2026). Die erste Fassung gab den neuen Namen auch nach einem
		 * Fehlschlag zurück: Die Sitzung trug ihn, die Datenbank den alten, und
		 * die Verlaufseinträge dieser Anmeldung standen unter einem Namen, den
		 * das Konto nie hatte.
		 */
		/*
		 * **Nur die Meldung, nicht das Fehlerobjekt** (Sicherheitsprüfung
		 * 15.09.2026). Der wahrscheinlichste Grund ist eine Verletzung von
		 * `app_user_email_eindeutig`, und das Objekt von postgres.js trägt dann
		 * in `detail` die Adresse im Klartext — während `halt()` zwei Funktionen
		 * weiter oben Adressen bewusst aus dem Protokoll hält.
		 */
		console.error(
			'Angaben aus Authentik nicht nachgezogen:',
			fehler instanceof Error ? fehler.message : 'unbekannter Fehler'
		);
		return bisher;
	}
}

/** Der Einmalcode wird nur als Prüfwert gespeichert (NFR-5), ohne Rücksicht auf Trennstriche. */
export function einmalcodePruefwert(code: string): string {
	return createHash('sha256').update(normalisiere(code)).digest('hex');
}

/**
 * Findet den lokalen Benutzer zu einer Authentik-Person.
 *
 * **Es wird kein Konto angelegt.** Wer sich bei Authentik anmelden kann, ist
 * damit noch nicht berechtigt, eine Versammlung zu führen — die Berechtigung
 * vergibt die Bewirtschaftung, indem sie ein Konto anlegt. Ein automatisch
 * angelegtes Konto machte jeden im Verzeichnis zum Sitzungsleiter.
 *
 * **Zwei Wege, und nur der erste ist dauerhaft.** Gefunden wird über die
 * Kennung (`sub`), weil sie sich nicht ändert. Beim ersten Mal steht sie
 * naturgemäss noch nirgends; dann zählt die E-Mail-Adresse, aber nur solange
 * die Verwaltung dafür ein Fenster geöffnet hat, und nur mit dem Einmalcode,
 * den sie der Person dazu gegeben hat (Entscheid 0091). Die Begründung dieser
 * Schranke steht in `domain/kontoverknuepfung.ts`.
 *
 * **Der Benutzername trägt hier nichts mehr** (Vorgabe des Auftraggebers, 15.09.2026). Er
 * verlangte, dass beide Seiten denselben Namen führen, und genau daran ist es
 * in der Praxis gescheitert.
 */
export async function findeBenutzer(
	person: AuthentikPerson,
	/** Der Einmalcode; `null` beim Rückweg von Authentik, wo ihn noch niemand kennt. */
	einmalcode: string | null
): Promise<AngemeldeterBenutzer | null> {
	/*
	 * **Über Funktionen mit erhöhten Rechten, nicht über die Tabelle**
	 * (Migration 111, Befund vom 15.09.2026). `app_user` steht unter
	 * `FORCE ROW LEVEL SECURITY` nach Betreiber — und beim Anmelden ist der
	 * Betreiber noch unbekannt, er steht ja erst in der gesuchten Zeile. Die
	 * frühere Fassung las die Tabelle unmittelbar: Sie lief fehlerfrei und fand
	 * nie etwas, was von aussen wie «dieses Konto gibt es nicht» aussah.
	 * Dieselbe Falle und derselbe Ausweg wie bei der lokalen Anmeldung
	 * (Migration 003).
	 */
	const [ueberKennung] = await sql<
		{
			id: string;
			operator_id: string;
			username: string;
			display_name: string;
			role: Rolle;
			email: string | null;
			disabled_at: Date | null;
		}[]
	>`SELECT * FROM authentik_konto_zu_kennung(${person.subject})`;
	if (ueberKennung) {
		/*
		 * **Gefunden ist gefunden, auch ausser Dienst** (Code-Review 15.09.2026).
		 * Die erste Fassung filterte den Dienststand schon in der Suche weg. Dann
		 * fiel die Anmeldung auf den Adressweg zurück und hängte dieselbe Kennung
		 * an ein zweites Konto — was der über alle Betreiber eindeutige Index
		 * `app_user_oidc_subject_idx` mit einer Schlüsselverletzung beantwortete.
		 * Beim Benutzer kam «Authentik ist nicht erreichbar» an.
		 */
		if (ueberKennung.disabled_at) {
			halt('Konto ausser Dienst');
			return null;
		}
		const gilt = await zieheAngabenNach(ueberKennung.operator_id, ueberKennung.id, person, {
			displayName: ueberKennung.display_name,
			email: ueberKennung.email
		});
		return {
			id: ueberKennung.id,
			operatorId: ueberKennung.operator_id,
			username: ueberKennung.username,
			// **Was wirklich in der Datenbank steht**, nicht was Authentik geliefert
			// hat: Sonst trügen die Verlaufseinträge dieser Anmeldung einen Namen,
			// den das Konto nie bekommen hat.
			displayName: gilt.displayName,
			role: ueberKennung.role
		};
	}

	if (!person.email) {
		halt('Authentik lieferte keine Adresse');
		return null;
	}
	const adresse = normalisiereEmail(person.email);

	const kandidaten = await sql<
		{
			id: string;
			operator_id: string;
			username: string;
			display_name: string;
			role: Rolle;
			email: string | null;
			disabled_at: Date | null;
			oidc_link_until: Date | null;
			kennung_anderswo: boolean;
		}[]
	>`SELECT * FROM authentik_konto_zu_adresse(${adresse}, ${person.subject})`;
	if (kandidaten.length === 0) {
		halt('kein Konto zu dieser Adresse');
		return null;
	}
	/*
	 * **Mehr als eines heisst: keines** (Code-Review 15.09.2026). Die Adresse ist
	 * nur je Betreiber eindeutig, diese Suche läuft ohne Betreiber. Wer hier
	 * wählte, entschiede über die Reihenfolge in der Tabelle, in welchen Mandanten
	 * ein Mensch gerät — und seine Kennung bliebe danach dort. Dieselbe Antwort
	 * wie beim Eigentümerzugang: fragen lassen, nicht raten (Migration 068).
	 */
	if (kandidaten.length > 1) {
		halt('mehrdeutig');
		return null;
	}
	const kandidat = kandidaten[0];

	/*
	 * **Eine gelöste Kennung kehrt nur zu ihrem eigenen Konto zurück**
	 * (Sicherheitsprüfung 16.09.2026).
	 *
	 * Solange eine Kennung gesetzt ist, trägt sie ihren Besitzer zwingend ins
	 * eigene Konto — der Zweig darüber greift, und dieser hier wird nie erreicht.
	 * Das war eine Schranke, die niemandem als solche bewusst war, bis das Lösen
	 * sie zu einem Knopf machte: Wer sich selbst entkoppelt, könnte sich danach an
	 * das nächstbeste Konto mit offenem Fenster binden, indem er in Authentik
	 * dessen Adresse einträgt.
	 *
	 * Deshalb zählt hier die Geschichte der Kennung. Zurück zum eigenen Konto ist
	 * erlaubt und der gewollte Fall: Wer versehentlich gelöst hat, kommt wieder
	 * herein, sobald die Verwaltung das Fenster öffnet.
	 */
	if (kandidat.kennung_anderswo) {
		halt('Kennung gehörte zuletzt einem anderen Konto');
		await vermerkeAbweisung(
			kandidat.operator_id,
			kandidat.id,
			kandidat.username,
			'kennung_anderswo'
		);
		return null;
	}

	const ausgang = darfErstverknuepfen(
		{
			hatKennung: false,
			email: kandidat.email,
			offenBis: kandidat.oidc_link_until,
			ausserDienst: kandidat.disabled_at !== null
		},
		new Date()
	);
	if (!ausgang.erlaubt) {
		halt(ausgang.hindernis);
		await vermerkeAbweisung(
			kandidat.operator_id,
			kandidat.id,
			kandidat.username,
			ausgang.hindernis
		);
		return null;
	}

	// Kein Vermerk: Ohne Code fragt die Anmeldung erst danach.
	if (einmalcode === null) {
		halt('Einmalcode steht noch aus');
		return null;
	}

	/*
	 * **Die Schranke steht im UPDATE, nicht in der Prüfung darüber.**
	 *
	 * Die reine Funktion entscheidet und benennt den Grund; sie ist aber eine
	 * Aussage über einen Stand, den zwischen Lesen und Schreiben jemand ändern
	 * kann — ein zweiter Anlauf derselben Person, ein Ausserdienststellen im
	 * selben Moment. Träfe das UPDATE die Zeile ohne Bedingung, entschiede das
	 * Rennen. Deshalb steht jede Bedingung hier noch einmal, und ob sie gegriffen
	 * hat, wird gemessen statt angenommen.
	 */
	const verknuepft = await alsBetreiber(kandidat.operator_id, async (tx) => {
		/*
		 * **Derselbe Namenswächter wie auf dem Kennungsweg** (Sicherheitsprüfung
		 * 15.09.2026). Hier stand `person.anzeigename` zuerst roh — und umging
		 * damit genau die Regel, die `nachgezogeneAngaben` eine Funktion weiter
		 * oben durchsetzt. Ein Authentik-Konto ohne Namen hätte den von der
		 * Verwaltung erfassten geleert, und im Verlauf stünde eine Handlung ohne
		 * Person.
		 */
		const angaben = nachgezogeneAngaben(
			{ anzeigename: person.anzeigename, email: person.email },
			{ displayName: kandidat.display_name, email: kandidat.email }
		);
		await sperreKonten(tx, kandidat.operator_id);
		if (
			angaben.displayName !== kandidat.display_name &&
			(await nameVergeben(tx, kandidat.operator_id, kandidat.id, angaben.displayName))
		) {
			angaben.displayName = kandidat.display_name;
		}
		const pruefwert = einmalcodePruefwert(einmalcode);
		const [stand] = await tx<{ passt: boolean }[]>`
			SELECT (oidc_link_code_hash IS NOT DISTINCT FROM ${pruefwert}) AS passt
			FROM app_user WHERE id = ${kandidat.id}
			FOR NO KEY UPDATE
		`;
		if (!stand?.passt) return { art: 'code_falsch' as const };

		const geschrieben = await tx<{ display_name: string }[]>`
			UPDATE app_user
			SET oidc_subject = ${person.subject},
			    oidc_link_until = NULL,
			    oidc_link_code_hash = NULL,
			    display_name = ${angaben.displayName}
			WHERE id = ${kandidat.id}
			  AND oidc_subject IS NULL
			  AND disabled_at IS NULL
			  AND oidc_link_until IS NOT NULL
			  AND oidc_link_until > now()
			  AND oidc_link_code_hash = ${pruefwert}
			  -- **Auch die Adresse, über die gefunden wurde** (Sicherheitsprüfung
			  -- 15.09.2026). Sie fehlte, obwohl der Kommentar oben «jede Bedingung»
			  -- versprach — und sie ist die einzige, die die Identität trägt.
			  -- Korrigiert die Verwaltung in diesem Moment einen Tippfehler in der
			  -- Adresse, träfe ein gleichzeitiger Anlauf mit der alten Adresse die
			  -- Zeile trotzdem, und die Korrektur hätte nichts verhindert.
			  AND lower(email) = ${adresse}
			RETURNING display_name
		`;
		if (geschrieben.length === 0) return { art: 'wettlauf' as const };

		// **Eine stille Erstverknüpfung wäre die eine, die man später sucht.**
		// Sie ist der Moment, in dem ein Konto von aussen erreichbar wird; steht
		// er nicht im Verlauf, lässt sich hinterher nicht sagen, wann und durch
		// wen. In derselben Transaktion, damit es beides gibt oder keines.
		await schreibeVerlauf(
			tx,
			{ operatorId: kandidat.operator_id, userId: kandidat.id, label: angaben.displayName },
			ereignis(
				EREIGNISARTEN.kontoVerknuepft,
				{ art: 'app_user', id: kandidat.id },
				{ konto: kandidat.username, weg: 'erstverknuepfung_code' }
			)
		);
		return { art: 'verknuepft' as const, displayName: geschrieben[0].display_name };
	});

	if (verknuepft.art !== 'verknuepft') {
		halt(
			verknuepft.art === 'wettlauf'
				? 'Fenster zwischen Prüfung und Schreiben geschlossen'
				: 'Einmalcode stimmt nicht'
		);
		await vermerkeAbweisung(kandidat.operator_id, kandidat.id, kandidat.username, verknuepft.art);
		return null;
	}

	return {
		id: kandidat.id,
		operatorId: kandidat.operator_id,
		username: kandidat.username,
		displayName: verknuepft.displayName,
		role: kandidat.role
	};
}

/**
 * Hält fest, dass die lokale Anmeldung als Rückfallebene benutzt wurde (AD-9).
 *
 * **`alsBetreiber` und nicht `sql.begin`** (27.08.2026). `audit_entry` steht
 * unter Zeilenschutz: Die Regel verlangt, dass `operator_id` der Einstellung
 * `versammlung.operator_id` entspricht. Wer nur `sql.begin` nimmt, setzt sie
 * nicht, und die Zeile wird abgewiesen.
 *
 * **Was das kostete.** Der Vermerk ist der letzte Schritt einer erfolgreichen
 * lokalen Anmeldung. Schlägt er fehl, schlägt die ganze Anmeldung mit HTTP 500
 * fehl — und zwar genau dann, wenn Authentik als nicht erreichbar gilt. Das ist
 * der Fall, für den AD-9 die lokale Anmeldung überhaupt vorsieht: Der Notweg
 * riss auf, sobald man ihn brauchte. Aufgefallen ist es am 27.08.2026, als der
 * Entwicklungsserver unter Last stand und die Erreichbarkeitsprüfung in ihr
 * Zeitlimit lief.
 */
export async function vermerkeRueckfall(handelnder: Handelnder): Promise<void> {
	if (!handelnder.operatorId) {
		// Heute unerreichbar: `app_user.operator_id` ist NOT NULL. Steht es doch
		// einmal an, ist das eine Auffälligkeit und keine Nebensache — der
		// Vermerk soll nicht lautlos wegfallen.
		console.error('Rückfall-Vermerk ohne Betreiber verworfen:', handelnder.label);
		return;
	}
	/*
	 * **Und er darf die Anmeldung nicht mitreissen.**
	 *
	 * Der Aufrufer wartet auf diese Zusage, nachdem er die Sitzung schon gesetzt
	 * hat (`anmelden/+page.server.ts`). Was hier fliegt, wird zu HTTP 500 auf
	 * einer bereits gelungenen Anmeldung. Das ist derselbe Fehler wie der oben
	 * behobene, nur eine Ursache weiter: nicht mehr der Zeilenschutz, sondern
	 * ein Zeitlimit oder ein erschöpfter Verbindungsvorrat — und beides ist unter
	 * Last zu erwarten, also genau dann, wenn dieser Weg gebraucht wird.
	 *
	 * **Der Abwägung wegen ausgeschrieben:** Ein verlorener Vermerk ist ein
	 * Schaden, AD-9 verlangt ihn. Eine Anmeldung, die im Saal nicht gelingt, ist
	 * der grössere. Deshalb laut ins Protokoll und weiter, statt still zu
	 * scheitern oder die Anmeldung zu verhindern.
	 */
	try {
		await alsBetreiber(handelnder.operatorId, async (tx) => {
			await schreibeVerlauf(
				tx,
				handelnder,
				ereignis(
					EREIGNISARTEN.anmeldungRueckfall,
					{ art: 'app_user', id: handelnder.userId ?? undefined },
					{
						grund: 'Die zentrale Anmeldung war nicht erreichbar.'
					}
				)
			);
		});
	} catch (fehler) {
		console.error('Rückfall-Vermerk nicht geschrieben:', fehler);
	}
}
