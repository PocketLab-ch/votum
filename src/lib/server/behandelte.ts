/**
 * Ein eigenes Modul, weil die einzelne Versammlung und der gemeinsame Abend es
 * brauchen und einander sonst im Ring einbänden.
 */
import type postgres from 'postgres';
import type { Id } from '#lib/domain/types.js';

/** Welche Traktanden einer laufenden Versammlung behandelt sind, und welches aufgerufen ist. */
export async function leseBehandelte(
	tx: postgres.TransactionSql,
	meetingId: Id
): Promise<{ behandelt: Set<Id>; aufgerufen: Id | null }> {
	// Auch ein über einen Folgeantrag ersetzter Beschluss (Migration 133).
	const zeilen = await tx<{ agenda_item_id: string }[]>`
		SELECT DISTINCT agenda_item_id FROM voting_round
		 WHERE meeting_id = ${meetingId} AND superseded_at IS NULL
		UNION
		SELECT id FROM agenda_item
		 WHERE meeting_id = ${meetingId} AND durch_anderes_traktandum_ersetzt(id)
	`;
	const [aktuell] = await tx<{ current_agenda_item_id: string | null }[]>`
		SELECT current_agenda_item_id FROM meeting WHERE id = ${meetingId}
	`;
	return {
		behandelt: new Set(zeilen.map((z) => z.agenda_item_id)),
		aufgerufen: aktuell?.current_agenda_item_id ?? null
	};
}
