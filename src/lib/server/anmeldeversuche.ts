/**
 * Die Sperre gegen das Durchprobieren von Kennwörtern, gegen den Bestand geprüft.
 *
 * **Der Versuch wird eingetragen, bevor das Kennwort geprüft wird**, damit auch
 * gleichzeitige Versuche zählen. Gezählt und eingetragen wird unter einer Sperre
 * je Name und je Anschluss; stimmt das Kennwort, hebt `versuchGelungen` den
 * Eintrag mit einer zweiten Zeile auf (`resolves_id`). Geändert wird keine: Die
 * Anwendung darf hier nur anfügen (Migration 055).
 *
 * Zwei Aufrufer: die Anmeldung und der Kennwortwechsel auf «Mein Konto». Beide
 * prüfen dasselbe Kennwort und teilen sich deshalb die Zählung des Kontos.
 */
import type postgres from 'postgres';
import { inTransaktion } from './db';
import { pruefeHerkunftssperre, pruefeSperre } from '#lib/domain/anmeldeschutz.js';

export type Versuch =
	| { art: 'frei'; id: string }
	| { art: 'gesperrt'; verbleibendSekunden: number };

export async function beginneVersuch(
	username: string,
	jetzt: number,
	/** Der Anschluss, `null` ohne verlässliche Adresse; dann zählt nur der Name. */
	anschluss: string | null,
	/** An diesem Gerät hat sich dieses Konto schon angemeldet (Entscheid 0092). */
	geraetBekannt: boolean
): Promise<Versuch> {
	return inTransaktion(async (tx): Promise<Versuch> => {
		// Immer zuerst der Name, dann der Anschluss, je mit eigener Klasse: So
		// können zwei Anmeldungen einander nicht gegenseitig aufhalten.
		await tx`SELECT pg_advisory_xact_lock(hashtext('anmeldung.name'), hashtext(${username}))`;

		// Gezählt wird nach Namen, ohne Betreiber. Das trägt, weil ein Name genau
		// einem Konto gehört (Migration 155).
		const versuche = await tx<{ attempted_at: Date }[]>`
			SELECT attempted_at
			FROM login_attempt v
			WHERE username = ${username} AND succeeded = false
			  AND NOT EXISTS (SELECT 1 FROM login_attempt g WHERE g.resolves_id = v.id)
			  AND attempted_at > now() - interval '1 hour'
			ORDER BY attempted_at DESC
			LIMIT 50
		`;
		const sperre = pruefeSperre(
			versuche.map((v) => ({ zeitpunkt: v.attempted_at.getTime() })),
			jetzt
		);
		if (sperre.gesperrt) {
			return { art: 'gesperrt', verbleibendSekunden: sperre.verbleibendSekunden! };
		}

		/*
		 * **Die zweite Zählung: viele Namen vom selben Anschluss.**
		 *
		 * Die Sperre oben bremst, wer ein Konto durchprobiert. Wer viele Namen je
		 * einmal versucht, läuft an ihr vorbei — jeder Name hat seinen eigenen
		 * Zähler. Gezählt werden hier deshalb **verschiedene Namen**, nicht
		 * Versuche: Im Saal sitzen Leitung, Beamergerät und Notebook hinter einer
		 * Adresse, und drei Vertipper dürfen die Versammlung nicht anhalten.
		 *
		 * Ein bekanntes Gerät hält sie nicht auf. Sein Versuch zählt trotzdem mit.
		 */
		if (anschluss) {
			await tx`SELECT pg_advisory_xact_lock(hashtext('anmeldung.anschluss'), hashtext(${anschluss}))`;
			if (!geraetBekannt) {
				const vonDort = await tx<{ attempted_at: Date; username: string }[]>`
					SELECT attempted_at, username
					FROM login_attempt v
					WHERE client_ip = ${anschluss} AND succeeded = false
					  AND NOT EXISTS (SELECT 1 FROM login_attempt g WHERE g.resolves_id = v.id)
					  AND attempted_at > now() - interval '1 hour'
					ORDER BY attempted_at DESC
					LIMIT 200
				`;
				const herkunftssperre = pruefeHerkunftssperre(
					vonDort.map((v) => ({ zeitpunkt: v.attempted_at.getTime(), username: v.username })),
					jetzt
				);
				if (herkunftssperre.gesperrt) {
					return { art: 'gesperrt', verbleibendSekunden: herkunftssperre.verbleibendSekunden! };
				}
			}
		}

		// `clock_timestamp()`: Der Beginn der Transaktion liegt vor dem Warten auf
		// die Sperre, und die Wartezeit rechnet ab dem letzten Versuch.
		const [{ id }] = await tx<{ id: string }[]>`
			INSERT INTO login_attempt (username, succeeded, client_ip, attempted_at)
			VALUES (${username}, false, ${anschluss}, clock_timestamp())
			RETURNING id
		`;
		return { art: 'frei', id };
	});
}

/** Das Kennwort stimmte: Der vorweg eingetragene Versuch zählt nicht mehr. */
export async function versuchGelungen(tx: postgres.TransactionSql, id: string): Promise<void> {
	await tx`
		INSERT INTO login_attempt (username, succeeded, client_ip, resolves_id)
		SELECT username, true, client_ip, id FROM login_attempt WHERE id = ${id}
	`;
}

/** Die Absage in Worten, für Anmeldung und «Mein Konto» dieselbe. */
export function gesperrtInWorten(verbleibendSekunden: number): string {
	const minuten = Math.ceil(verbleibendSekunden / 60);
	return `Zu viele Fehlversuche. Bitte in ${minuten} Minute${minuten === 1 ? '' : 'n'} erneut versuchen.`;
}
