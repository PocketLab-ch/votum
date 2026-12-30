/**
 * Die Sperre für Wege, die eine Versammlung und ihre Traktanden schreiben.
 *
 * Ein eigenes Modul, weil Freigabe, Eröffnen und der gemeinsame Abend sie
 * brauchen und einander sonst im Ring einbänden.
 */
import type postgres from 'postgres';
import type { Id } from '#lib/domain/types.js';

/**
 * Sperrt alle Traktanden und danach die Versammlung.
 *
 * **Die Traktanden zuerst**, in einem Befehl nach Kennung wie
 * `schliesseVersammlung`: Wer eines bearbeitet, hält es schon und wartet an der
 * Versammlung, und der gemeinsame Abend sperrt in derselben Folge
 * (`sperreOffeneHaeuser`).
 */
export async function sperreMitTraktanden(tx: postgres.TransactionSql, meetingId: Id): Promise<void> {
	await tx`SELECT 1 FROM agenda_item WHERE meeting_id = ${meetingId} ORDER BY id FOR NO KEY UPDATE`;
	await tx`SELECT id FROM meeting WHERE id = ${meetingId} FOR UPDATE`;
}
