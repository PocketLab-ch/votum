/**
 * Die Bestätigung vor Schritten an Konten und vor dem Eintragen eines Saalgeräts
 * (Entscheide 0103 und 0109).
 *
 * Sie gehört zur **Sitzung**, nicht zum Konto: Wer sich am einen Gerät ausweist,
 * bestätigt damit nichts an einem anderen.
 */
import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { istEingerichtet } from './authentik';
import { alsBetreiber, inTransaktion } from './db';
import { schreibeVerlauf } from './audit';
import { merkmalPruefwert, type AngemeldeterBenutzer } from './auth';
import { beginneVersuch, gesperrtInWorten, versuchGelungen } from './anmeldeversuche';
import { EREIGNISARTEN, ereignis } from '#lib/domain/verlauf.js';
import { FachlicherFehler } from '#lib/domain/fehler.js';
import { BESTAETIGUNG_MINUTEN, bestaetigtBis, frischAngemeldet, nichtBestaetigt, type Bestaetigungslage } from '#lib/domain/bestaetigung.js';
import { HOECHSTLAENGE } from '#lib/domain/kennwort.js';
import { zeichenzahl } from '#lib/domain/zeichenzahl.js';

/** Bis wann diese Sitzung bestätigt ist, oder `null`. */
export async function holeBestaetigung(
	benutzer: AngemeldeterBenutzer,
	merkmal: string | undefined
): Promise<Date | null> {
	if (!merkmal) return null;
	const [z] = await alsBetreiber(
		benutzer.operatorId,
		(tx) => tx<{ confirmed_at: Date | null }[]>`
			SELECT confirmed_at FROM user_session
			WHERE token_hash = ${merkmalPruefwert(merkmal)} AND user_id = ${benutzer.id}
			  AND revoked_at IS NULL
		`
	);
	return bestaetigtBis(z?.confirmed_at ?? null, new Date());
}

/** Was die Seite zeigt: ob bestätigt ist und auf welchen Wegen es geht. */
export async function holeBestaetigungslage(
	benutzer: AngemeldeterBenutzer,
	merkmal: string | undefined,
	ausgang: string | null
): Promise<Bestaetigungslage> {
	const bis = await holeBestaetigung(benutzer, merkmal);
	const [konto] = await alsBetreiber(
		benutzer.operatorId,
		(tx) => tx<{ kennwort: boolean; verknuepft: boolean }[]>`
			SELECT password_hash IS NOT NULL AS kennwort, oidc_subject IS NOT NULL AS verknuepft
			FROM app_user WHERE id = ${benutzer.id}
		`
	);
	return {
		bis: bis?.toISOString() ?? null,
		minuten: BESTAETIGUNG_MINUTEN,
		mitKennwort: konto?.kennwort ?? false,
		mitAuthentik: istEingerichtet() && (konto?.verknuepft ?? false),
		ausgang
	};
}

/** Sagt ab, wenn diese Sitzung nicht bestätigt ist. */
export async function verlangeBestaetigung(
	benutzer: AngemeldeterBenutzer,
	merkmal: string | undefined
): Promise<void> {
	if (!(await holeBestaetigung(benutzer, merkmal))) throw nichtBestaetigt();
}

async function vermerke(benutzer: AngemeldeterBenutzer, merkmal: string): Promise<void> {
	await alsBetreiber(benutzer.operatorId, async (tx) => {
		const gesetzt = await tx`
			UPDATE user_session SET confirmed_at = now()
			WHERE token_hash = ${merkmalPruefwert(merkmal)} AND user_id = ${benutzer.id}
			  AND revoked_at IS NULL
		`;
		if (gesetzt.count === 0) {
			throw new FachlicherFehler('abgemeldet', 'Ihre Anmeldung ist inzwischen beendet. Melden Sie sich neu an.', 'bestaetigung');
		}
	});
}

/**
 * Bestätigt mit dem eigenen Kennwort. Zählt wie eine Anmeldung: dieselbe Sperre
 * nach Fehlversuchen, gerechnet für diese Sitzung, und ein Eintrag im Verlauf je
 * falscher Angabe.
 */
export async function bestaetigeMitKennwort(
	benutzer: AngemeldeterBenutzer,
	kennwort: string,
	merkmal: string | undefined
): Promise<void> {
	const [konto] = await alsBetreiber(
		benutzer.operatorId,
		(tx) => tx<{ password_hash: string | null }[]>`
			SELECT password_hash FROM app_user WHERE id = ${benutzer.id} AND disabled_at IS NULL
		`
	);
	if (!merkmal || !konto?.password_hash) {
		throw new FachlicherFehler(
			'ohne_kennwort',
			'Für dieses Konto ist kein Kennwort hinterlegt. Bestätigen Sie über die zentrale Anmeldung.',
			'bestaetigung'
		);
	}
	const versuch = await beginneVersuch(benutzer.username, Date.now(), null, merkmalPruefwert(merkmal));
	if (versuch.art === 'gesperrt') {
		throw new FachlicherFehler('gesperrt', gesperrtInWorten(versuch.verbleibendSekunden), 'bestaetigung');
	}
	const stimmt =
		zeichenzahl(kennwort) <= HOECHSTLAENGE &&
		(await argon2.verify(konto.password_hash, kennwort).catch(() => false));
	if (!stimmt) {
		await alsBetreiber(benutzer.operatorId, (tx) =>
			schreibeVerlauf(
				tx,
				{ operatorId: benutzer.operatorId, userId: benutzer.id, label: benutzer.displayName },
				ereignis(EREIGNISARTEN.bestaetigungAbgewiesen, { art: 'app_user', id: benutzer.id }, { konto: benutzer.username })
			)
		);
		throw new FachlicherFehler('kennwort_falsch', 'Das Kennwort stimmt nicht.', 'bestaetigung');
	}
	await inTransaktion((tx) => versuchGelungen(tx, versuch.id));
	await vermerke(benutzer, merkmal);
}

/**
 * Begonnene Bestätigungen über den zentralen Dienst: wann und für welche Sitzung.
 *
 * Im Speicher und nicht im Keks, wie bei der ersten Anmeldung
 * (`erstanmeldung.ts`): Der Beginn entscheidet, ob eine Anmeldung neu ist, und
 * darf nicht aus dem Browser kommen.
 */
const ANLAUF_MS = 10 * 60_000;
const anlaeufe = new Map<string, { begonnen: Date; sitzung: string }>();

/** Merkt sich den Beginn und gibt das Kennzeichen für den Keks zurück. */
export function beginneBestaetigung(merkmal: string): string {
	const jetzt = Date.now();
	for (const [k, a] of anlaeufe) if (jetzt - a.begonnen.getTime() > ANLAUF_MS) anlaeufe.delete(k);
	const kennzeichen = randomBytes(32).toString('base64url');
	anlaeufe.set(kennzeichen, { begonnen: new Date(jetzt), sitzung: merkmalPruefwert(merkmal) });
	return kennzeichen;
}

/** Der Beginn zu einem Kennzeichen; es gilt einmal und nur für seine Sitzung. */
function nimmAnlauf(kennzeichen: string, merkmal: string): Date | null {
	const a = anlaeufe.get(kennzeichen);
	anlaeufe.delete(kennzeichen);
	if (!a || a.sitzung !== merkmalPruefwert(merkmal)) return null;
	return Date.now() - a.begonnen.getTime() > ANLAUF_MS ? null : a.begonnen;
}

/**
 * Bestätigt mit einer neuen Anmeldung beim zentralen Dienst.
 *
 * Es muss die Person sein, mit der dieses Konto verknüpft ist, und sie muss sich
 * für diese Bestätigung angemeldet haben (`frischAngemeldet`).
 */
export async function bestaetigeMitAuthentik(
	benutzer: AngemeldeterBenutzer,
	person: { subject: string; angemeldetUm?: Date | null },
	kennzeichen: string,
	merkmal: string | undefined
): Promise<boolean> {
	if (!merkmal) return false;
	const begonnen = nimmAnlauf(kennzeichen, merkmal);
	if (!begonnen || !frischAngemeldet(person.angemeldetUm ?? null, begonnen, new Date())) return false;
	const [konto] = await alsBetreiber(
		benutzer.operatorId,
		(tx) => tx<{ passt: boolean }[]>`
			SELECT (oidc_subject = ${person.subject}) AS passt
			FROM app_user WHERE id = ${benutzer.id} AND disabled_at IS NULL
		`
	);
	if (!konto?.passt) return false;
	await vermerke(benutzer, merkmal);
	return true;
}
