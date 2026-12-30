/**
 * Wer sich über Authentik für eine Eigentümerzeile anmelden darf.
 *
 * `party.authentik_subject` nennt einen Menschen, die Zeile daneben auch. Die
 * Kennung kommt aus der Übernahme, die Zeile lässt sich danach ändern. Wer
 * eine Zeile so ändert, dass jemand anderes dahintersteht, ruft deshalb
 * `entferneKennung` in derselben Transaktion.
 *
 * **Auch an der gemeinschaftlichen Zeile.** Ist die geänderte Zeile dort
 * mitberechtigt, kann die Kennung der Hülle die der bisherigen Person sein; wem
 * sie gehört, steht nirgends.
 *
 * **Im Zweifel fällt sie weg**, auch bei einem berichtigten Tippfehler: Die
 * Anwendung kann beides nicht unterscheiden. Wer sie verliert, kommt mit der
 * Zugangskarte herein, und die nächste Übernahme setzt sie wieder. Eine
 * freigegebene Versammlung behält ihren festgehaltenen Stand.
 */
import type postgres from 'postgres';
import { schreibeVerlauf, type Handelnder } from './audit';
import { EREIGNISARTEN, ereignis } from '#lib/domain/verlauf.js';
import type { Id } from '#lib/domain/types.js';

export type Entfernungsgrund = 'name' | 'person' | 'vertretung' | 'mitberechtigung' | 'uebernahme';

export async function entferneKennung(
	tx: postgres.TransactionSql,
	handelnder: Handelnder & { operatorId: string },
	parteiId: Id,
	grund: Entfernungsgrund
): Promise<void> {
	await entferneEigeneKennung(tx, handelnder, parteiId, grund);
	await entferneKennungDerHuellen(tx, handelnder, [parteiId]);
}

/** Nur an dieser Zeile. Für die Übernahme, die ihre Hüllen am Schluss gesammelt behandelt. */
export async function entferneEigeneKennung(
	tx: postgres.TransactionSql,
	handelnder: Handelnder & { operatorId: string },
	parteiId: Id,
	grund: Entfernungsgrund
): Promise<void> {
	const [zeile] = await tx<{ display_name: string }[]>`
		UPDATE party SET authentik_subject = NULL
		WHERE id = ${parteiId} AND authentik_subject IS NOT NULL
		RETURNING display_name
	`;
	if (!zeile) return;
	await schreibeVerlauf(
		tx,
		handelnder,
		ereignis(
			EREIGNISARTEN.parteiAnmeldungEntfernt,
			{ art: 'party', id: parteiId },
			{ eigentuemer: zeile.display_name, grund }
		)
	);
}

/** An den gemeinschaftlichen Zeilen, an denen eine der genannten mitberechtigt ist. */
export async function entferneKennungDerHuellen(
	tx: postgres.TransactionSql,
	handelnder: Handelnder & { operatorId: string },
	mitglieder: readonly Id[],
	/** Hüllen, deren Kennung die Quelle selbst gerade nennt; dort gilt die Quelle. */
	ausser: readonly Id[] = []
): Promise<void> {
	if (mitglieder.length === 0) return;
	// Eine Stufe genügt: Eine Hülle ist nie selbst Mitglied (Migration 094).
	// Geordnet, damit zwei gleichzeitige Änderungen in derselben Folge sperren.
	const huellen = await tx<{ id: string }[]>`
		SELECT DISTINCT huelle_party_id AS id FROM party_member
		WHERE mitglied_party_id = ANY(${[...mitglieder]}::uuid[])
		  AND huelle_party_id <> ALL(${[...ausser]}::uuid[])
		ORDER BY 1
	`;
	for (const huelle of huellen) {
		await entferneEigeneKennung(tx, handelnder, huelle.id, 'mitberechtigung');
	}
}
