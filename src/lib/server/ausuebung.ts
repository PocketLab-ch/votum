/**
 * Wer am eigenen Gerät für eine Partei handeln darf: eine Regel für die Stimme
 * (`gibStimmenAb`), den Veto-Entscheid (`erfasseVeto`) und die Anzeige
 * (`holeAusuebbare`). Produktentscheid 29.12.2026 (`docs/entscheide/0089-vollmacht-und-eigenes-geraet.md`).
 *
 * Solange eine bestätigte Vollmacht gilt, übt allein die bevollmächtigte Person
 * aus. Die vertretene Partei stimmt daneben nicht am eigenen Gerät.
 *
 * **Die Ausnahme ist das Gerät einer dritten Person.** Sie hat keinen eigenen
 * Zugang und meldet sich mit einem Ausgabecode der vertretenen Partei an. Ihr
 * Gerät ist daran zu erkennen, dass es über einen Ausgabecode kam, und zwar
 * erst nach dem Bestätigen: Ein früherer Code ging an die Partei selbst.
 *
 * **Massgebend ist die Vollmacht, nicht der Weg der Anwesenheit.** Der Weg
 * sagt, wie jemand hereinkam; wer stimmen darf, sagt die geltende Vollmacht.
 */
import type postgres from 'postgres';
import { FachlicherFehler } from '#lib/domain/fehler.js';
import type { Id } from '#lib/domain/types.js';

type Tx = postgres.TransactionSql;

/**
 * Weist ab, was nur die Partei selbst tut: Vollmacht und Weisungen erteilt, wer
 * vertreten wird, nicht wer vertritt (Entscheid 0098).
 *
 * bindung: snapshotPartyId — `leseGeltendeVollmacht` liest `proxy` mit `WHERE
 *   x.meeting_id = ${meetingId} AND x.represented_id = ${snapshotPartyId}`.
 */
export async function verlangeEigenesGeraet(
	tx: Tx,
	meetingId: Id,
	snapshotPartyId: Id,
	geraet: string | null
): Promise<void> {
	if ((await leseGeltendeVollmacht(tx, meetingId, snapshotPartyId, geraet))?.diesesGeraet) {
		throw new FachlicherFehler('geraet_der_vertretung', NUR_DIE_VERTRETENE, 'zustand');
	}
}

export const NUR_DIE_VERTRETENE =
	'Vollmacht und Weisungen gibt nur, wer vertreten wird. Auf diesem Gerät stimmen Sie mit der ' +
	'Vollmacht ab.';

export interface GeltendeVollmacht {
	bevollmaechtigtId: Id | null;
	bevollmaechtigtName: string;
	/** Ob dieses Gerät das der bevollmächtigten dritten Person ist. */
	diesesGeraet: boolean;
}

/**
 * Die bestätigte Vollmacht einer Partei, oder `null`.
 *
 * `geraet` ist der Prüfwert des Sitzungsmerkmals (`Sitzungsbefund.geraet`).
 *
 * bindung: snapshotPartyId — Die äussere Abfrage auf `proxy` endet mit `WHERE
 *   x.meeting_id = ${meetingId} AND x.represented_id = ${snapshotPartyId}`; die
 *   Regel liest nur bis zur Unterabfrage davor.
 */
export async function leseGeltendeVollmacht(
	tx: Tx,
	meetingId: Id,
	snapshotPartyId: Id,
	geraet: string | null
): Promise<GeltendeVollmacht | null> {
	const [z] = await tx<{ holder_id: string | null; name: string | null; dieses_geraet: boolean }[]>`
		SELECT x.holder_id, coalesce(h.display_name, x.holder_name) AS name,
		       x.holder_id IS NULL AND EXISTS (
		         SELECT 1 FROM access_session s
		           JOIN meeting_access a ON a.id = s.meeting_access_id
		          WHERE a.meeting_id = ${meetingId}
		            AND a.snapshot_party_id = x.represented_id
		            AND s.token_hash = ${geraet}
		            AND s.origin = 'ausgabe'
		            AND s.revoked_at IS NULL
		            AND s.created_at >= x.confirmed_at
		       ) AS dieses_geraet
		  FROM proxy x
		  LEFT JOIN snapshot_party h ON h.id = x.holder_id
		 WHERE x.meeting_id = ${meetingId} AND x.represented_id = ${snapshotPartyId}
		   AND x.state = 'bestaetigt'
	`;
	return z
		? { bevollmaechtigtId: z.holder_id, bevollmaechtigtName: z.name ?? '', diesesGeraet: z.dieses_geraet }
		: null;
}

/** Der Satz für eine Partei, für die jemand anders stimmt. */
export function vertretenInWorten(bevollmaechtigt: string): string {
	return (
		`Für Sie stimmt ${bevollmaechtigt} mit Ihrer Vollmacht. Solange sie gilt, stimmen Sie ` +
		'nicht zusätzlich an diesem Gerät. Wollen Sie selbst stimmen, kommen Sie in den Saal und ' +
		'melden Sie sich bei der Sitzungsleitung. Widerrufen können Sie die Vollmacht dort ' +
		'jederzeit; sind Sie dann nicht im Saal, stimmt niemand für Sie.'
	);
}

/**
 * Verlangt, dass am eigenen Gerät für diese Partei gehandelt werden darf.
 *
 * Zurück kommt der Name der dritten Person, wenn dieses Gerät ihres ist, sonst
 * `null`; er gehört an die Stimme und den Entscheid (Migration 215).
 *
 * `ausgeuebtVonId` ist die Zeile der bevollmächtigten Partei, `null`, wenn die
 * Partei für sich selbst handelt. `istAnwesend` fragt nach einer Zeile der
 * Momentaufnahme, damit jeder Aufrufer seinen schon gelesenen Stand benutzt.
 */
export async function verlangeAusuebung(
	tx: Tx,
	meetingId: Id,
	angaben: {
		parteiId: Id;
		ausgeuebtVonId: Id | null;
		geraet: string | null;
		istAnwesend: (snapshotPartyId: Id) => boolean | Promise<boolean>;
	}
): Promise<string | null> {
	const { parteiId, geraet } = angaben;
	const ausuebend = angaben.ausgeuebtVonId ?? parteiId;
	const vollmacht = await leseGeltendeVollmacht(tx, meetingId, parteiId, geraet);
	/*
	 * Das Gerät kann zwischen dem Auflösen seiner Sitzung und dieser Transaktion
	 * abgemeldet worden sein, etwa weil die Vollmacht eben endete. Nach der
	 * Vollmacht gelesen: Wer sie beendet sieht, sieht auch das abgemeldete Gerät,
	 * denn beides wird zusammen festgeschrieben.
	 */
	if (geraet) {
		const [offen] = await tx<{ id: string }[]>`
			SELECT id FROM access_session WHERE token_hash = ${geraet} AND revoked_at IS NULL
		`;
		if (!offen) {
			throw new FachlicherFehler(
				'abgemeldet',
				'Dieses Gerät ist inzwischen abgemeldet. Wenden Sie sich an die Sitzungsleitung.',
				'partei'
			);
		}
	}

	if (ausuebend === parteiId) {
		if (vollmacht && !vollmacht.diesesGeraet) {
			throw new FachlicherFehler(
				'vertreten',
				vertretenInWorten(vollmacht.bevollmaechtigtName),
				'partei'
			);
		}
		return vollmacht?.bevollmaechtigtName ?? null;
	}

	// Wer sich selbst vertreten lässt, übt auch für niemanden sonst aus.
	if (
		vollmacht?.bevollmaechtigtId !== ausuebend ||
		(await leseGeltendeVollmacht(tx, meetingId, ausuebend, null))
	) {
		throw new FachlicherFehler(
			'keine_vollmacht',
			'Für diese Partei liegt keine bestätigte Vollmacht auf die ausübende Person vor.',
			'ausgeuebtVon'
		);
	}
	// Beide: Die vertretene Partei gilt als anwesend, solange die bevollmächtigte
	// Person da ist und sie mitgebracht hat.
	if (!(await angaben.istAnwesend(parteiId))) {
		throw new FachlicherFehler(
			'nicht_anwesend',
			'Die vertretene Partei ist nicht als anwesend erfasst. Wenden Sie sich an die ' +
				'Sitzungsleitung.',
			'partei'
		);
	}
	if (!(await angaben.istAnwesend(ausuebend))) {
		throw new FachlicherFehler(
			'nicht_anwesend',
			'Sie sind nicht als anwesend erfasst. Wenden Sie sich an die Sitzungsleitung.',
			'partei'
		);
	}
	return null;
}
