/**
 * Ob eine weitere Datei in das Abschlusspaket der Versammlung passt.
 *
 * **Gefragt wird beim Anhängen, nicht beim Versiegeln.** Dort liesse sich nichts
 * mehr ändern: Unterlagen stehen seit der Freigabe fest, Nachweise lassen sich
 * nicht einzeln entfernen, und die Versammlung bliebe unversiegelt.
 *
 * **Gezählt wird wie gepackt** (`trageZusammen` in `siegel.ts`): jede Unterlage,
 * und ein Blatt, das für mehrere Vollmachten gilt, einmal.
 */
import type postgres from 'postgres';
import { FachlicherFehler } from '#lib/domain/fehler.js';
import type { Id } from '#lib/domain/types.js';
import {
	DATEIEN_ZUSAMMEN_HOECHSTENS,
	DATEIZAHL_HOECHSTENS,
	UNTERLAGEN_HOECHSTENS
} from '#lib/paketgrenze.js';

const inMb = (bytes: number) => Math.round(bytes / 1024 / 1024);

const AUSWEG = {
	unterlage: 'Hängen Sie eine kleinere Datei an, oder entfernen Sie eine andere Unterlage.',
	einlass:
		'Senden Sie ohne Datei oder Foto noch einmal: Liegt Ihnen das Original vor, genügt das. Bewahren Sie es auf.',
	nachreichen:
		'Hat das Original vorgelegen, halten Sie das unter «Vollmachten» mit «Original hat vorgelegen» fest, und bewahren Sie es auf.'
} as const;

/** bindung: meetingId — jede Teilabfrage geht über die Versammlung; geschrieben wird nichts. */
export async function verlangePlatz(
	tx: postgres.TransactionSql,
	meetingId: Id,
	art: keyof typeof AUSWEG,
	datei: { pruefsumme: string; groesse: number }
): Promise<void> {
	// Zwei gleichzeitige Ablagen sähen sonst beide den Platz, den nur eine hat.
	await tx`SELECT pg_advisory_xact_lock(hashtextextended('anhang:' || ${meetingId}::uuid::text, 0))`;
	const [z] = await tx<
		{ unterlagen: string; nachweise: string; anzahl: number; schon_da: boolean }[]
	>`
		WITH u AS (
			SELECT size_bytes FROM attachment
			 WHERE (subject_type = 'meeting' AND subject_id = ${meetingId})
			    OR (subject_type = 'agenda_item'
			        AND subject_id IN (SELECT id FROM agenda_item WHERE meeting_id = ${meetingId}))
		), n AS (
			SELECT checksum, max(size_bytes) AS size_bytes FROM attachment
			 WHERE subject_type = 'proxy'
			   AND subject_id IN (SELECT id FROM proxy WHERE meeting_id = ${meetingId})
			 GROUP BY checksum
		)
		SELECT (SELECT coalesce(sum(size_bytes), 0) FROM u) AS unterlagen,
		       (SELECT coalesce(sum(size_bytes), 0) FROM n) AS nachweise,
		       (SELECT count(*)::int FROM u) + (SELECT count(*)::int FROM n) AS anzahl,
		       EXISTS (SELECT 1 FROM n WHERE checksum = ${datei.pruefsumme}) AS schon_da
	`;
	if (art !== 'unterlage' && z.schon_da) return;

	const voll = (satz: string) =>
		new FachlicherFehler(
			'kein_platz',
			`${satz} ${AUSWEG[art]}`,
			art === 'unterlage' ? 'datei' : 'nachweis'
		);
	if (z.anzahl >= DATEIZAHL_HOECHSTENS) {
		throw voll(
			`An dieser Versammlung hängen schon ${DATEIZAHL_HOECHSTENS} Dateien, mehr fasst ihr Abschlusspaket nicht.`
		);
	}
	if (art === 'unterlage' && Number(z.unterlagen) + datei.groesse > UNTERLAGEN_HOECHSTENS) {
		throw voll(
			`Die Unterlagen einer Versammlung dürfen zusammen höchstens ${inMb(UNTERLAGEN_HOECHSTENS)} MB gross sein.`
		);
	}
	if (Number(z.unterlagen) + Number(z.nachweise) + datei.groesse > DATEIEN_ZUSAMMEN_HOECHSTENS) {
		throw voll(
			`Alle Dateien einer Versammlung dürfen zusammen höchstens ${inMb(DATEIEN_ZUSAMMEN_HOECHSTENS)} MB gross sein.`
		);
	}
}
