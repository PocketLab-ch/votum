/**
 * Anmeldung, Sitzungen und Kennwortprüfung.
 *
 * Bewusst ohne äussere Dienste: Die lokale Anmeldung muss im Versammlungsraum
 * ohne Internet funktionieren (AD-9). Authentik kommt in Epic 4 als zusätzlicher
 * Weg dazu, nie als Voraussetzung.
 */
import type { Cookies } from '@sveltejs/kit';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import argon2 from 'argon2';
import type postgres from 'postgres';
import { inTransaktion, sql } from './db';
import { schreibeVerlauf, type Handelnder } from './audit';
import { EREIGNISARTEN, ereignis } from '#lib/domain/verlauf.js';
import type { Rolle } from '#lib/domain/rollen.js';
import { BENUTZERNAME_HOECHSTENS, HOECHSTLAENGE, UEBERLANGER_BENUTZERNAME } from '#lib/domain/kennwort.js';
import { zeichenzahl } from '#lib/domain/zeichenzahl.js';
import { SITZUNGSDAUER_SEKUNDEN } from '#lib/domain/anmeldeschutz.js';
import { saalabsender } from '#lib/domain/saaldrossel.js';
import { beginneVersuch, versuchGelungen, zaehlname } from './anmeldeversuche';
import { haltCodeversuchFest } from './codeversuche';

export const SITZUNGS_COOKIE = 'versammlung_sitzung';

/**
 * Das Merkmal eines Geräts, an dem sich jemand schon angemeldet hat.
 *
 * Es öffnet nichts. Für dieses Konto nimmt es das Gerät von der Sperre nach
 * Anschluss aus (Entscheid 0092), und die Sperre des Kontos rechnet dort mit den
 * Fehlversuchen von diesem Gerät, dazu mit höherer Schwelle mit denen aller bekannten
 * Geräte (Entscheid 0102).
 * Deshalb überlebt es Abmelden und Kennwortwechsel.
 */
export const GERAETE_COOKIE = 'votum_geraet';

export interface AngemeldeterBenutzer {
	id: string;
	operatorId: string;
	username: string;
	displayName: string;
	role: Rolle;
}

/**
 * Argon2id mit bewusst gesetzten Werten statt der Vorgaben der Bibliothek.
 * 64 MiB und drei Durchgänge sind für eine Anmeldung an einem Notebook
 * vertretbar und machen das Durchprobieren teuer.
 */
const ARGON2_EINSTELLUNGEN = {
	type: argon2.argon2id,
	memoryCost: 65536,
	timeCost: 3,
	parallelism: 1
} as const;

export function kennwortAbleiten(kennwort: string): Promise<string> {
	return argon2.hash(kennwort, ARGON2_EINSTELLUNGEN);
}

/** Sitzungsmerkmal wird nur als Prüfwert gespeichert (NFR-5). */
export function merkmalPruefwert(merkmal: string): string {
	return createHash('sha256').update(merkmal).digest('hex');
}

export type AnmeldeErgebnis =
	| {
			art: 'erfolg';
			benutzer: AngemeldeterBenutzer;
			sitzungsmerkmal: string;
			geraetemerkmal: string;
	  }
	| { art: 'abgelehnt' }
	| { art: 'gesperrt'; verbleibendSekunden: number };

/**
 * Prüft Zugangsdaten und legt bei Erfolg eine Sitzung an.
 *
 * Die Antwort unterscheidet nie zwischen «Benutzer unbekannt» und «Kennwort
 * falsch»: Beides ist `abgelehnt`, sonst liesse sich herausfinden, welche
 * Benutzernamen es gibt. Bei unbekanntem Benutzer wird trotzdem eine Ableitung
 * gerechnet, damit die Antwortzeit nichts verrät.
 */
export async function anmelden(
	username: string,
	kennwort: string,
	jetzt: number = Date.now(),
	/**
	 * Woher der Versuch kommt — oder `null`, wenn keine verlässliche Adresse
	 * vorliegt. Siehe `herkunft()` in `hooks.server.ts`.
	 */
	herkunft: string | null = null,
	/** Was im Gerätekeks steht, siehe `GERAETE_COOKIE`. */
	geraet: string | null = null
): Promise<AnmeldeErgebnis> {
	// Nur eine Adresse zählt als Herkunft. Die Spalte ist `inet`, und ein Wert aus
	// der Kopfzeile, an den kein Proxy etwas anhängte, scheiterte dort mit 22P02
	// als 500 (Codeprüfung zu B2, 16.10.2026). Ohne Adresse wird nicht nach
	// Herkunft gesperrt, wie unten; die Namenssperre bleibt. Eine IPv6-Adresse
	// mit Zone (`fe80::1%eth0`) nimmt `isIP` an, `inet` nicht.
	if (herkunft && (!isIP(herkunft) || herkunft.includes('%'))) herkunft = null;
	// Über IPv6 hat ein Anschluss ein ganzes Netz und wechselt die Adresse je
	// Versuch; gezählt wird deshalb das /64, wie bei den Saalmeldungen.
	const anschluss = herkunft ? saalabsender(herkunft) : null;

	// Über den Höchstlängen gibt es kein Konto und kein Kennwort
	// (`domain/kennwort.ts`). Der Versuch läuft denselben Weg und kostet dasselbe,
	// abgeleitet wird unten aber ein fester Wert statt der langen Eingabe.
	const nameZuLang = zeichenzahl(username) > BENUTZERNAME_HOECHSTENS;
	const zuLang = nameZuLang || zeichenzahl(kennwort) > HOECHSTLAENGE;
	if (nameZuLang) username = UEBERLANGER_BENUTZERNAME;

	// Über eine eng umrissene Funktion mit SECURITY DEFINER, weil `app_user` dem
	// Zeilenschutz unterliegt und der Betreiber beim Anmelden noch unbekannt ist
	// (Migration 003). Sie liefert höchstens eine Zeile, seit der Name über alle
	// Betreiber eindeutig ist (Migration 155, Befund D4).
	const [zeile] = await sql<
		{
			id: string;
			operator_id: string;
			username: string;
			display_name: string;
			role: Rolle;
			password_hash: string | null;
			disabled_at: Date | null;
		}[]
	>`SELECT * FROM anmeldedaten(${username})`;

	const bekannt = await pruefeGeraet(geraet, username);
	const versuch = await beginneVersuch(
		zeile ? username : zaehlname(username),
		jetzt,
		anschluss,
		bekannt.giltFuerNamen && geraet ? merkmalPruefwert(geraet) : null
	);
	if (versuch.art === 'gesperrt') return versuch;

	const gueltig =
		!zuLang && zeile?.password_hash && !zeile.disabled_at
			? await argon2.verify(zeile.password_hash, kennwort).catch(() => false)
			: await argon2
					// Vergleichsableitung, damit die Antwortzeit bei unbekanntem Benutzer
					// nicht auffällig kürzer ist und jeder Versuch gleich viel kostet.
					.hash(zuLang ? UEBERLANGER_BENUTZERNAME : kennwort, ARGON2_EINSTELLUNGEN)
					.then(() => false)
					.catch(() => false);

	const benutzer: AngemeldeterBenutzer | null = zeile
		? {
				id: zeile.id,
				operatorId: zeile.operator_id,
				username: zeile.username,
				displayName: zeile.display_name,
				role: zeile.role
			}
		: null;
	const sitzung =
		gueltig && benutzer
			? await inTransaktion(async (tx) => {
					const eroeffnet = await eroeffneSitzung(
						tx,
						benutzer,
						'local',
						jetzt,
						geraet,
						bekannt.vorhanden,
						zeile.password_hash
					);
					if (eroeffnet) await versuchGelungen(tx, versuch.id);
					return eroeffnet;
				})
			: null;

	if (!sitzung || !benutzer) {
		if (!zeile) {
			/*
			 * **Ohne Konto keine Zeile im Verlauf, nur ein Zähler je Stunde.** Den
			 * Verlauf kann niemand kürzen, und ins Namensfeld gerät auch einmal ein
			 * Kennwort. Einen Betreiber, der die Zeile lesen dürfte, gibt es nicht.
			 */
			await haltCodeversuchFest('benutzername', false);
			return { art: 'abgelehnt' };
		}
		await inTransaktion(async (tx) => {
			await tx`SELECT set_config('versammlung.operator_id', ${zeile.operator_id}, true)`;
			await schreibeVerlauf(
				tx,
				{ operatorId: zeile.operator_id, userId: null, label: zeile.username },
				ereignis(EREIGNISARTEN.anmeldungFehlgeschlagen, { art: 'app_user', id: zeile.id })
			);
		});
		return { art: 'abgelehnt' };
	}

	return { art: 'erfolg', benutzer, ...sitzung };
}

export interface NeueSitzung {
	sitzungsmerkmal: string;
	geraetemerkmal: string;
}

/**
 * Legt eine Sitzung für einen bereits festgestellten Benutzer an.
 *
 * Für die Anmeldung über Authentik (Story 4.1): Dort ist die Identität bereits
 * geprüft, es gibt kein Kennwort und keine Sperrstaffelung. Die Sitzung selbst
 * entsteht aber auf demselben Weg — ein zweiter Sitzungsbegriff wäre die Art
 * von Doppelung, bei der eine der beiden irgendwann eine Ablaufprüfung
 * verpasst.
 *
 * `null`, wenn das Konto inzwischen ausser Dienst steht oder die Verknüpfung
 * gelöst ist.
 */
export async function legeSitzungAn(
	benutzer: AngemeldeterBenutzer,
	jetzt: number = Date.now(),
	geraet: string | null = null
): Promise<NeueSitzung | null> {
	const { vorhanden } = await pruefeGeraet(geraet, benutzer.username);
	return inTransaktion((tx) =>
		eroeffneSitzung(tx, benutzer, 'authentik', jetzt, geraet, vorhanden, null)
	);
}

/**
 * Die Sitzung, das Gerät und der Verlauf, in einer Transaktion.
 *
 * **Das Konto wird vorher nochmals gelesen, und zwar gesperrt.** Zwischen dem
 * Prüfen und hier vergeht Zeit. Setzt die Verwaltung in ihr ein neues Kennwort
 * oder löst sie die Verknüpfung, beendet sie alle Sitzungen des Kontos; eine
 * danach angelegte liefe weiter. `FOR SHARE` wartet auf eine solche Änderung,
 * und eine spätere wartet auf diese Sitzung und beendet sie dann.
 */
async function eroeffneSitzung(
	tx: postgres.TransactionSql,
	benutzer: AngemeldeterBenutzer,
	weg: 'local' | 'authentik',
	jetzt: number,
	geraet: string | null,
	geraetVorhanden: boolean,
	/** Die Ableitung, gegen die das Kennwort geprüft wurde; `null` bei Authentik. */
	geprueft: string | null
): Promise<NeueSitzung | null> {
	await tx`SELECT set_config('versammlung.operator_id', ${benutzer.operatorId}, true)`;
	const [konto] = await tx<{ password_hash: string | null; verknuepft: boolean }[]>`
		SELECT password_hash, (oidc_subject IS NOT NULL) AS verknuepft
		FROM app_user WHERE id = ${benutzer.id} AND disabled_at IS NULL
		FOR SHARE
	`;
	if (!konto) return null;
	if (weg === 'local' ? konto.password_hash !== geprueft : !konto.verknuepft) return null;

	const merkmal = randomBytes(32).toString('base64url');
	await tx`
		INSERT INTO user_session (user_id, token_hash, expires_at)
		VALUES (${benutzer.id}, ${merkmalPruefwert(merkmal)},
		        ${new Date(jetzt + SITZUNGSDAUER_SEKUNDEN * 1000)})
	`;

	// Ein vorhandenes Merkmal gilt danach für beide Konten: Am Notebook im Saal
	// melden sich mehrere an. Ein unbekanntes wird nicht übernommen.
	const geraetemerkmal = geraet && geraetVorhanden ? geraet : randomBytes(32).toString('base64url');
	await tx`
		INSERT INTO login_device (token_hash, user_id)
		VALUES (${merkmalPruefwert(geraetemerkmal)}, ${benutzer.id})
		ON CONFLICT (token_hash, user_id) DO UPDATE SET last_used_at = now()
	`;

	await schreibeVerlauf(
		tx,
		{ operatorId: benutzer.operatorId, userId: benutzer.id, label: benutzer.displayName },
		ereignis(
			weg === 'authentik' ? EREIGNISARTEN.anmeldungAuthentik : EREIGNISARTEN.anmeldung,
			{ art: 'app_user', id: benutzer.id },
			{ method: weg }
		)
	);
	return { sitzungsmerkmal: merkmal, geraetemerkmal };
}

/** Ob das Gerät dieses Konto kennt, und ob es das Merkmal überhaupt gibt. */
async function pruefeGeraet(
	geraet: string | null,
	username: string
): Promise<{ giltFuerNamen: boolean; vorhanden: boolean }> {
	if (!geraet) return { giltFuerNamen: false, vorhanden: false };
	const [z] = await sql<{ gilt_fuer_namen: boolean; vorhanden: boolean }[]>`
		SELECT * FROM anmeldegeraet(${merkmalPruefwert(geraet)}, ${username})
	`;
	return { giltFuerNamen: z.gilt_fuer_namen, vorhanden: z.vorhanden };
}

/** Löst ein Sitzungsmerkmal auf; gibt null zurück, wenn es fehlt, abgelaufen oder entwertet ist. */
export async function sitzungAufloesen(
	merkmal: string | undefined
): Promise<AngemeldeterBenutzer | null> {
	if (!merkmal) return null;

	// Ebenfalls über eine Funktion mit SECURITY DEFINER: Wer die Sitzung auflösen
	// will, kennt den Betreiber noch nicht (Migration 003).
	const [zeile] = await sql<
		{
			id: string;
			operator_id: string;
			username: string;
			display_name: string;
			role: Rolle;
		}[]
	>`SELECT * FROM sitzung_aufloesen(${merkmalPruefwert(merkmal)})`;

	if (!zeile) return null;

	return {
		id: zeile.id,
		operatorId: zeile.operator_id,
		username: zeile.username,
		displayName: zeile.display_name,
		role: zeile.role
	};
}

/**
 * Was ein Ereignisstrom über die Anmeldung wissen muss (`oeffneStrom`): Endet
 * sie, weil sich jemand abmeldet oder das Konto ausser Dienst geht, endet auch
 * die offene Verbindung.
 */
export function anmeldungAmStrom(
	cookies: Pick<Cookies, 'get'>,
	benutzer: AngemeldeterBenutzer
): { inhaber: string; hoechstens: number; gilt: () => Promise<boolean> } {
	const merkmal = cookies.get(SITZUNGS_COOKIE);
	return {
		inhaber: `anmeldung:${merkmalPruefwert(merkmal ?? '')}`,
		// Mehr als am Telefon: Am gemeinsamen Abend stehen Leitung, Anwesenheit und
		// Leinwand mehrerer Häuser als Reiter nebeneinander. Reichte die Zahl dafür
		// nicht, verdrängten sich die Reiter alle paar Sekunden reihum.
		hoechstens: 30,
		gilt: async () => {
			const jetzt = await sitzungAufloesen(merkmal);
			return jetzt?.id === benutzer.id && jetzt.operatorId === benutzer.operatorId;
		}
	};
}

/**
 * Entwertet eine Sitzung serverseitig.
 *
 * Das Cookie zu löschen genügt nicht: Wer es vorher kopiert hat, käme sonst
 * weiterhin hinein.
 */
export async function abmelden(
	merkmal: string | undefined,
	benutzer: AngemeldeterBenutzer | null
): Promise<void> {
	if (!merkmal) return;

	await inTransaktion(async (tx) => {
		if (benutzer) {
			await tx`SELECT set_config('versammlung.operator_id', ${benutzer.operatorId}, true)`;
		}
		await tx`
			UPDATE user_session SET revoked_at = now()
			WHERE token_hash = ${merkmalPruefwert(merkmal)} AND revoked_at IS NULL
		`;
		if (benutzer) {
			const handelnder: Handelnder = {
				operatorId: benutzer.operatorId,
				userId: benutzer.id,
				label: benutzer.displayName
			};
			await schreibeVerlauf(
				tx,
				handelnder,
				ereignis(EREIGNISARTEN.abmeldung, { art: 'app_user', id: benutzer.id })
			);
		}
	});
}

/** Vergleicht zwei Zeichenketten in gleichbleibender Zeit. */
export function sicherGleich(a: string, b: string): boolean {
	const pufferA = Buffer.from(a);
	const pufferB = Buffer.from(b);
	if (pufferA.length !== pufferB.length) return false;
	return timingSafeEqual(pufferA, pufferB);
}
