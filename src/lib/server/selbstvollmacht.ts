/**
 * Vollmacht über den persönlichen Zugang (Welle 2, Zusatzblock).
 *
 * **Der Fall.** Die Einladung trägt einen QR-Code. Wer ihn scannt und
 * feststellt, dass er nicht kommen kann, soll von dort aus jemanden
 * bevollmächtigen können — statt anzurufen, ein Blatt zu unterschreiben und es
 * jemandem in die Hand zu drücken.
 *
 * **Vier Zusagen, die dabei nicht aufgeweicht werden:**
 *
 *   1. **Die Sitzungsleitung bestätigt weiterhin.** Was hier entsteht, ist
 *      «erfasst» und überträgt nichts. Der Zugangscode steht im Klartext auf
 *      der Karte; wer sie weitergibt, gibt auch die Möglichkeit weiter, in
 *      fremdem Namen zu bevollmächtigen.
 *   2. **Der Nachweis heisst, was er ist:** «elektronisch über den persönlichen
 *      Zugang erklärt», nicht «Original vorgelegt».
 *   3. **Je Gemeinschaft freigeschaltet.** Manche Reglemente verlangen
 *      Schriftform. Ob eine Erklärung über den persönlichen Code das erfüllt,
 *      entscheidet keine Software.
 *   4. **Widerrufen ist so einfach wie erteilen** — solange die Versammlung
 *      noch nicht läuft. Danach steht jemand im Saal und hat die Stimme
 *      vielleicht schon ausgeübt; dann gehört der Widerruf vor die
 *      Sitzungsleitung und nicht auf ein Telefon.
 *
 * Die Prüfungen, wer wen überhaupt vertreten darf, stehen **nicht** hier: Sie
 * liegen in `erfasseInTx` und gelten für beide Wege. Zwei Fassungen derselben
 * Regel liefen auseinander.
 */
import postgres from 'postgres';
import { alsBetreiber } from './db';
import { schreibeVerlauf, type Handelnder } from './audit';
import { alsKennung } from './kennungen';
import { FachlicherFehler } from '#lib/domain/gemeinschaft.js';
import { verlangeAenderbar } from '#lib/domain/aenderungsgrenze.js';
import { EREIGNISARTEN, ereignis } from '#lib/domain/verlauf.js';
import {
	WEISUNG_BLEIBT,
	empfehlungInWorten,
	istEmpfehlungswahl,
	type Empfehlungswahl,
	type Weisungsposten
} from '#lib/domain/empfehlung.js';
import { verlangeGrund, type Vollmacht } from '#lib/domain/vollmacht.js';
import {
	erfasseInTx,
	holeParteienIn,
	// Dieselbe Abfrage wie am Eingang: «offen oder wirksam» ist genau das, was
	// eine zweite Vollmacht verhindert und was hier zur Anzeige kommt.
	leseOffeneOderWirksame as leseEigene,
	widerrufeVollmacht,
	type Wahlpartei
} from './vollmacht';
import { rueckkommenOffenIn } from './abstimmung';
import { NUR_DIE_VERTRETENE, leseGeltendeVollmacht, verlangeEigenesGeraet } from './ausuebung';
import { leseTraktanden } from './traktanden';
import type { Id } from '#lib/domain/types.js';

/**
 * Die Zeile der Momentaufnahme zu einer Partei.
 *
 * **Zwei Kennungen, die man nicht verwechseln darf.** Die Zugangssitzung kennt
 * die Partei der Stammdaten (`party_id`); die Vollmacht hängt an der Zeile des
 * eingefrorenen Stimmberechtigtenstands (`snapshot_party.id`), weil sie für
 * genau eine Versammlung gilt. Wer die eine für die andere einsetzt, findet
 * nichts — oder Schlimmeres.
 */
async function momentzeile(
	tx: postgres.TransactionSql,
	meetingId: Id,
	parteiId: Id
): Promise<{ id: string; display_name: string } | null> {
	const [z] = await tx<{ id: string; display_name: string }[]>`
		SELECT id, display_name FROM snapshot_party
		 WHERE meeting_id = ${meetingId} AND party_id = ${parteiId}
	`;
	return z ?? null;
}

/** Wie die handelnde Person im Verlauf heisst, wenn sie selbst erklärt hat. */
export function handelnderName(name: string): string {
	return `${name} (über den persönlichen Zugang)`;
}

export interface Selbstvollmachtslage {
	/** Ob dieser Weg für diese Gemeinschaft überhaupt offensteht. */
	erlaubt: boolean;
	/** Warum nicht, wenn nicht — in einem Satz für den Bildschirm. */
	grund: string | null;
	/** Ob jetzt noch erklärt oder eine Weisung gesetzt werden darf. */
	aenderbar: boolean;
	/** Ob die eigene Vollmacht noch zurückgenommen werden darf. */
	widerrufbar: boolean;
	/** Warum nicht mehr widerrufbar — wenn es so ist. */
	widerrufGrund: string | null;
	/** Die eigene, noch offene oder wirksame Vollmacht: was das Telefon zeigt, ohne Vermerke der Leitung. */
	eigene: Pick<Vollmacht, 'bevollmaechtigtName' | 'zustand'> | null;
	/** Wen man bevollmächtigen kann — ohne sich selbst. */
	waehlbare: Wahlpartei[];
	/** Die Anträge, zu denen sich eine Weisung erteilen lässt. */
	weisungen: Weisungsposten[];
}

const KEIN_ANTRAG =
	'Zu diesem Traktandum lässt sich keine Weisung erteilen: Es steht kein Antrag zur Abstimmung.';

interface Lagezeile {
	state: string;
	proxy_by_access: boolean;
}

export async function erhebeLage(
	operatorId: Id,
	meetingId: Id,
	parteiId: Id,
	/** Der Prüfwert des Geräts (`Sitzungsbefund.geraet`): Das der dritten Person zeigt den Weg nicht. */
	geraet: string | null
): Promise<Selbstvollmachtslage> {
	return alsBetreiber(operatorId, async (tx) => {
		const [z] = await tx<Lagezeile[]>`
			SELECT m.state, g.proxy_by_access
			  FROM meeting m
			  JOIN stweg g ON g.id = m.stweg_id
			 WHERE m.id = ${meetingId}
		`;
		const leer: Selbstvollmachtslage = {
			erlaubt: false,
			grund: null,
			aenderbar: false,
			widerrufbar: false,
			widerrufGrund: null,
			eigene: null,
			waehlbare: [],
			weisungen: []
		};
		if (!z) return { ...leer, grund: 'Diese Versammlung gibt es nicht.' };

		const ich = await momentzeile(tx, meetingId, parteiId);
		if (!ich) return { ...leer, grund: 'Sie sind hier nicht stimmberechtigt.' };

		if (!z.proxy_by_access) {
			return {
				...leer,
				grund:
					'Für diese Gemeinschaft ist die Vollmacht über den persönlichen Zugang nicht ' +
					'freigeschaltet. Melden Sie sich bei der Bewirtschaftung — eine Vollmacht auf Papier ' +
					'geht wie bisher.'
			};
		}

		if ((await leseGeltendeVollmacht(tx, meetingId, ich.id, geraet))?.diesesGeraet) {
			return { ...leer, grund: NUR_DIE_VERTRETENE };
		}

		const eigene = await leseEigene(tx, meetingId, ich.id);

		/*
		 * **Zwei verschiedene Fristen, und der Unterschied hat einen Grund.**
		 *
		 * *Erteilen* geht bis zuletzt: Wer um 19.05 im Stau steht, soll noch
		 * jemanden bevollmächtigen können. Die Sitzungsleitung bestätigt ohnehin,
		 * und wer selbst eintrifft, hebt seine Vollmacht damit auf.
		 *
		 * *Zurücknehmen* endet mit der Eröffnung: Danach steht die bevollmächtigte
		 * Person im Saal und hat die Stimme vielleicht schon ausgeübt. Ein
		 * Widerruf vom Telefon aus zöge eine abgegebene Stimme nachträglich in
		 * Zweifel. Wer es sich anders überlegt, kommt selbst — das beendet die
		 * Vertretung sauber und vor aller Augen.
		 */
		const aenderbar = z.state === 'freigegeben' || z.state === 'laufend';
		const widerrufbar = z.state === 'freigegeben';

		return {
			erlaubt: true,
			grund: aenderbar
				? null
				: 'Für diese Versammlung lässt sich das nicht mehr ändern.',
			aenderbar,
			widerrufbar,
			widerrufGrund: widerrufbar
				? null
				: 'Die Versammlung läuft. Kommen Sie selbst — damit endet die Vertretung — oder wenden Sie sich an die Sitzungsleitung.',
			eigene: eigene && { bevollmaechtigtName: eigene.bevollmaechtigtName, zustand: eigene.zustand },
			waehlbare: aenderbar
				? (await holeParteienIn(tx, meetingId)).filter((p) => p.id !== ich.id)
				: [],
			weisungen: aenderbar || eigene ? await leseWeisungen(tx, meetingId, eigene) : []
		};
	});
}

async function leseWeisungen(
	tx: postgres.TransactionSql,
	meetingId: Id,
	eigene: Vollmacht | null
): Promise<Weisungsposten[]> {
	const traktanden = await leseTraktanden(tx, meetingId);
	const bisher = eigene ? await leseEmpfehlungenInTx(tx, eigene.id) : new Map();
	const inAbstimmung = await traktandumInAbstimmung(tx, meetingId);
	const erledigt = await erledigteTraktanden(tx, meetingId);

	return traktanden
		.filter((t) => t.knoten.art === 'abstimmung' && (t.knoten.antragswortlaut ?? '').trim() !== '')
		.map((t) => ({
			traktandumId: t.knoten.id,
			nummer: t.nummer,
			titel: t.knoten.titel,
			wortlaut: t.knoten.id === inAbstimmung ? '' : (t.knoten.antragswortlaut as string),
			wahl: (bisher.get(t.knoten.id)?.wahl as Empfehlungswahl) ?? null,
			inAbstimmung: t.knoten.id === inAbstimmung,
			erledigt: t.knoten.id !== inAbstimmung && erledigt.has(t.knoten.id)
		}));
}

/**
 * Die Traktanden, über die abgestimmt ist: Ihre Weisung ist der Beleg dafür, womit die
 * bevollmächtigte Person in die Abstimmung ging, und bleibt, wie sie dabei lautete.
 *
 * Frei ist sie, sobald neu abgestimmt wird: nach einer angesetzten Neuabstimmung (der
 * Durchgang ist überholt), nach einem angenommenen Rückkommen und wo der Durchgang
 * konsultativ war oder am Weggang scheiterte. Nach einem Widerspruch gegen die
 * Universalversammlung wird nicht mehr abgestimmt, und sie bleibt; ebenso, wenn nach einem
 * Rückkommen der Beschluss zu einem Folgeantrag an die Stelle trat (Migration 133), bis ein
 * weiteres Rückkommen angenommen ist. Ein Rückkommen auf den Grundantrag macht auch die
 * Folgeanträge frei, über die danach neu abgestimmt werden kann.
 */
async function erledigteTraktanden(tx: postgres.TransactionSql, meetingId: Id): Promise<Set<Id>> {
	// zustand-nur-geschlossen: Zustand des Durchgangs, nicht der Versammlung.
	const zeilen = await tx<{ id: string; rueckkommen_auf: string[] }[]>`
		SELECT t.id,
		       -- Nur wo es ein Rückkommen gibt, wird unten nachgesehen, ob es wartet.
		       ARRAY(SELECT DISTINCT r.reconsiders_item_id FROM agenda_item r
		              WHERE r.meeting_id = ${meetingId}
		                AND (r.reconsiders_item_id = t.id
		                     -- Dieselbe Bedingung wie in rueckkommenZuEroeffnen: Ein eigener Beschluss,
		                     -- der nicht der zur Sache ist, schliesst die neue Abstimmung aus.
		                     OR (t.spontaneous_kind = 'folgeantrag' AND r.reconsiders_item_id = t.parent_id
		                         AND NOT EXISTS (
		                           SELECT 1 FROM voting_round e
		                            WHERE e.agenda_item_id = t.id AND e.superseded_at IS NULL
		                              AND e.id IS DISTINCT FROM massgebender_durchgang(t.parent_id))))
		       ) AS rueckkommen_auf
		  FROM agenda_item t
		 WHERE t.meeting_id = ${meetingId}
		   AND (durch_anderes_traktandum_ersetzt(t.id)
		        OR EXISTS (
		          SELECT 1 FROM voting_round v
		           WHERE v.agenda_item_id = t.id AND v.state = 'geschlossen' AND v.superseded_at IS NULL
		             AND coalesce(v.result_json #>> '{auszaehlung,keinBeschluss,grund}', '')
		                 NOT IN ('weggang', 'konsultativ')))
	`;
	const erledigt = new Set<Id>();
	for (const z of zeilen) {
		let wartet = false;
		for (const ziel of z.rueckkommen_auf) wartet ||= await rueckkommenWartet(tx, meetingId, ziel);
		if (!wartet) erledigt.add(z.id);
	}
	return erledigt;
}

/** Ob nach einem angenommenen Rückkommen neu abgestimmt wird; ein unlesbares Ergebnis heisst nein. */
async function rueckkommenWartet(tx: postgres.TransactionSql, meetingId: Id, traktandumId: Id): Promise<boolean> {
	try {
		return await rueckkommenOffenIn(tx, meetingId, traktandumId);
	} catch (fehler) {
		if (fehler instanceof FachlicherFehler && fehler.kennung === 'festschreibung_unlesbar') return false;
		throw fehler;
	}
}

/** Die Traktanden, deren Weisung sich jetzt nicht ändert: in Abstimmung oder erledigt. */
async function festeTraktanden(tx: postgres.TransactionSql, meetingId: Id): Promise<Id[]> {
	const inAbstimmung = await traktandumInAbstimmung(tx, meetingId);
	return [...(await erledigteTraktanden(tx, meetingId)), ...(inAbstimmung ? [inAbstimmung] : [])];
}

/** Die geltenden Weisungen für den Verlauf: welches Traktandum, welche Wahl. */
async function weisungenFuerVerlauf(
	tx: postgres.TransactionSql,
	proxyId: Id
): Promise<{ traktandumKennung: Id; traktandum: string; wahl: string }[]> {
	const zeilen = await tx<{ id: string; title: string; choice: Empfehlungswahl }[]>`
		SELECT a.id, a.title, r.choice
		  FROM proxy_recommendation r JOIN agenda_item a ON a.id = r.agenda_item_id
		 WHERE r.proxy_id = ${proxyId} ORDER BY a.position, a.id
	`;
	return zeilen.map((z) => ({ traktandumKennung: z.id, traktandum: z.title, wahl: empfehlungInWorten(z.choice) }));
}

/**
 * Das Traktandum, über das gerade abgestimmt wird, oder `null`.
 *
 * Diesen Weg nutzt, wer nicht als anwesend gilt. Die offene Frage bekommt das
 * Gerät dann nicht (Entscheid 0101), und eine Weisung dazu ändert sich nicht:
 * Sie bezieht sich auf einen Wortlaut, den die Person gerade nicht sieht.
 */
async function traktandumInAbstimmung(tx: postgres.TransactionSql, meetingId: Id): Promise<Id | null> {
	const [z] = await tx<{ agenda_item_id: string }[]>`
		SELECT agenda_item_id FROM voting_round WHERE meeting_id = ${meetingId} AND state = 'offen'
	`;
	return z?.agenda_item_id ?? null;
}

export interface Empfehlung {
	traktandumId: Id;
	wahl: Empfehlungswahl;
	/** Der Antragswortlaut, wie er beim Erteilen lautete. */
	wortlaut: string;
}

async function leseEmpfehlungenInTx(
	tx: postgres.TransactionSql,
	proxyId: Id
): Promise<Map<string, Empfehlung>> {
	const zeilen = await tx<{ agenda_item_id: string; choice: string; wording: string }[]>`
		SELECT agenda_item_id, choice, wording FROM proxy_recommendation
		 WHERE proxy_id = ${proxyId}
	`;
	return new Map(
		zeilen.map((z) => [
			z.agenda_item_id,
			{ traktandumId: z.agenda_item_id, wahl: z.choice as Empfehlungswahl, wortlaut: z.wording }
		])
	);
}

/** Die Empfehlungen einer Vollmacht — für das Telefon der bevollmächtigten Person. */
export async function holeEmpfehlungen(
	operatorId: Id,
	proxyId: Id
): Promise<Empfehlung[]> {
	return alsBetreiber(operatorId, (tx) => holeEmpfehlungenIn(tx, proxyId));
}

/** Wie `holeEmpfehlungen`, in einer schon offenen Transaktion. */
export async function holeEmpfehlungenIn(
	tx: postgres.TransactionSql,
	proxyId: Id
): Promise<Empfehlung[]> {
	return [...(await leseEmpfehlungenInTx(tx, proxyId)).values()];
}

/**
 * Erklärt die Vollmacht und schreibt die Weisungen dazu — in **einem** Vorgang.
 *
 * Getrennt hiesse, dass eine Vollmacht ohne die Weisungen dastehen könnte, die
 * ihr Sinn geben: Wer sie erteilt, weil er zu drei Anträgen etwas zu sagen hat,
 * hätte am Ende die Vertretung und nicht die Weisung.
 */
export async function erklaere(
	operatorId: Id,
	meetingId: Id,
	parteiId: Id,
	eingabe: {
		bevollmaechtigtId?: Id | null;
		bevollmaechtigtName?: string | null;
		bemerkung?: string | null;
		istVerwaltung?: boolean;
		weisungen?: { traktandumId: Id; wahl: string }[];
	},
	/** Der Prüfwert des Geräts, siehe `verlangeEigenesGeraet`. */
	geraet: string | null
): Promise<Vollmacht> {
	return alsBetreiber(operatorId, async (tx) => {
		await verlangeFreigeschaltet(tx, meetingId);
		await verlangeOffeneVersammlung(tx, meetingId);
		const ich = await verlangeMomentzeile(tx, meetingId, parteiId);
		await verlangeEigenesGeraet(tx, meetingId, ich.id, geraet);

		// **Kein Benutzerkonto.** Hier handelt ein Eigentümer, kein Konto der
		// Bewirtschaftung. `actor_user_id` bleibt leer, der Name kommt aus der
		// Momentaufnahme und nicht vom Aufrufer — sonst stünde im Verlauf, was das
		// Telefon behauptet hat.
		const handelnder: Handelnder & { operatorId: string } = {
			operatorId,
			userId: null,
			label: handelnderName(ich.display_name)
		};
		await reiheZugangEin(tx, ich.id);
		const [{ erteilt }] = await tx<{ erteilt: number }[]>`
			SELECT count(*)::int AS erteilt FROM proxy
			 WHERE represented_id = ${ich.id} AND declared_via = 'zugang'
		`;
		verlangeAenderbar(
			erteilt,
			'Ihre Vollmacht',
			'Möchten Sie etwas anderes, wenden Sie sich an die Bewirtschaftung.'
		);

		/*
		 * **Kein Vertretungsgrund auf diesem Weg** (Ä-28, 24.09.2026). Hier
		 * **erteilt** eine Eigentümerin eine Vollmacht. Wer von Gesetzes wegen
		 * vertritt, bekommt sie gerade nicht erteilt: Ein Organvertreter handelt
		 * für die juristische Person, ein Beistand kraft Amtes. Die Auswahl hier
		 * anzubieten hiesse, jemanden erklären zu lassen, er werde gesetzlich
		 * vertreten — und das wäre eine Angabe über sich selbst, die niemand
		 * prüft. Solche Vertretungen erfasst die Sitzungsleitung am Einlass.
		 *
		 * **Hergeleitet wird trotzdem** (Produktentscheid 03.11.2026): Erteilt
		 * eine gemeinschaftliche Zeile die Vollmacht einer ihrer eingetragenen
		 * Mitberechtigten, setzt `erfasseInTx` selbst `mitberechtigt`. Das ist
		 * keine Angabe über sich selbst, sondern steht im Register.
		 */
		const v = await erfasseInTx(tx, handelnder, meetingId, {
			vertreteneId: ich.id,
			bevollmaechtigtId: eingabe.bevollmaechtigtId,
			bevollmaechtigtName: eingabe.bevollmaechtigtName,
			bemerkung: eingabe.bemerkung,
			herkunft: 'zugang',
			istVerwaltung: eingabe.istVerwaltung
		});

		const gesetzt = await schreibeEmpfehlungen(
			tx,
			operatorId,
			meetingId,
			v.id,
			jeTraktandum(eingabe.weisungen ?? []),
			await festeTraktanden(tx, meetingId)
		);
		if (gesetzt > 0) {
			const weisungen = await weisungenFuerVerlauf(tx, v.id);
			await schreibeVerlauf(tx, handelnder, [
				ereignis(EREIGNISARTEN.weisungenErteilt, { art: 'proxy', id: v.id }, {
					anzahl: weisungen.length,
					vertretene: v.vertreteneName,
					vertreter: v.bevollmaechtigtName,
					weisungen
				})
			]);
		}
		return v;
	});
}

/** Je Traktandum eine Weisung, die letzte gilt; die Kennung in der Schreibweise der Datenbank. */
function jeTraktandum(eingereicht: { traktandumId: Id; wahl: string }[]): { traktandumId: Id; wahl: string }[] {
	const je = new Map<Id, string>();
	for (const w of eingereicht) {
		const id = alsKennung(w.traktandumId);
		if (!id) throw new FachlicherFehler('kein_antrag', KEIN_ANTRAG, 'weisungen');
		je.set(id, w.wahl);
	}
	return [...je].map(([traktandumId, wahl]) => ({ traktandumId, wahl }));
}

/** Die Weisungen einer bestehenden eigenen Vollmacht ändern. */
export async function setzeWeisungen(
	operatorId: Id,
	meetingId: Id,
	parteiId: Id,
	/** `wahl` ist `WEISUNG_BLEIBT`, wo das Formular keine Auswahl zeigte. */
	eingereicht: { traktandumId: Id; wahl: string }[],
	/** Der Prüfwert des Geräts, siehe `verlangeEigenesGeraet`. */
	geraet: string | null
): Promise<number> {
	const letzte = jeTraktandum(eingereicht);
	return alsBetreiber(operatorId, async (tx) => {
		await verlangeFreigeschaltet(tx, meetingId);
		await verlangeOffeneVersammlung(tx, meetingId);
		const ich = await verlangeMomentzeile(tx, meetingId, parteiId);
		await verlangeEigenesGeraet(tx, meetingId, ich.id, geraet);
		const handelnder: Handelnder & { operatorId: string } = {
			operatorId,
			userId: null,
			label: handelnderName(ich.display_name)
		};
		await reiheZugangEin(tx, ich.id);
		const eigene = await leseEigene(tx, meetingId, ich.id);
		if (!eigene) {
			throw new FachlicherFehler(
				'keine_vollmacht',
				'Sie haben für diese Versammlung keine Vollmacht erteilt.',
				'zustand'
			);
		}
		const fest = [
			...letzte.filter((w) => w.wahl === WEISUNG_BLEIBT).map((w) => w.traktandumId),
			...(await festeTraktanden(tx, meetingId))
		];
		const weisungen = letzte.filter((w) => !fest.includes(w.traktandumId));
		if (await sindDieseWeisungen(tx, eigene.id, weisungen, fest)) return weisungen.length;
		const [{ bisher }] = await tx<{ bisher: number }[]>`
			SELECT count(*)::int AS bisher FROM audit_entry
			 WHERE subject_type = 'proxy' AND event_type = ${EREIGNISARTEN.weisungenErteilt}
			   AND subject_id = ${eigene.id}
		`;
		verlangeAenderbar(
			bisher,
			'die Weisungen zu dieser Vollmacht',
			'Vor der Versammlung können Sie die Vollmacht zurücknehmen und mit neuen Weisungen erteilen; ' +
				'während der Versammlung kommen Sie selbst und stimmen selbst ab.'
		);
		const gesetzt = await schreibeEmpfehlungen(tx, operatorId, meetingId, eigene.id, weisungen, fest);
		const geltende = await weisungenFuerVerlauf(tx, eigene.id);
		await schreibeVerlauf(tx, handelnder, [
			ereignis(EREIGNISARTEN.weisungenErteilt, { art: 'proxy', id: eigene.id }, {
				anzahl: geltende.length,
				vertretene: eigene.vertreteneName,
				vertreter: eigene.bevollmaechtigtName,
				weisungen: geltende
			})
		]);
		return gesetzt;
	});
}

/** Zwei Anfragen derselben Person nacheinander, damit die Zahl der Änderungen stimmt. */
async function reiheZugangEin(tx: postgres.TransactionSql, momentzeileId: Id): Promise<void> {
	await tx`SELECT pg_advisory_xact_lock(hashtextextended('zugang:' || ${momentzeileId}::uuid::text, 0))`;
}

/**
 * Ob genau diese Weisungen schon gelten, zum heutigen Wortlaut der Anträge. Hat
 * sich ein Antrag geändert, ist dieselbe Wahl eine neue Weisung.
 */
async function sindDieseWeisungen(
	tx: postgres.TransactionSql,
	proxyId: Id,
	weisungen: { traktandumId: Id; wahl: string }[],
	fest: Id[]
): Promise<boolean> {
	const gesetzt = await tx<{ agenda_item_id: string; choice: string; gilt: boolean }[]>`
		SELECT r.agenda_item_id, r.choice, r.wording = a.motion_text AS gilt
		  FROM proxy_recommendation r JOIN agenda_item a ON a.id = r.agenda_item_id
		 WHERE r.proxy_id = ${proxyId} AND r.agenda_item_id <> ALL(${fest}::uuid[])
	`;
	if (gesetzt.length !== weisungen.length) return false;
	const wahlen = new Map(gesetzt.filter((g) => g.gilt).map((g) => [g.agenda_item_id, g.choice]));
	return weisungen.every((w) => wahlen.get(w.traktandumId) === w.wahl);
}

/**
 * Schreibt die Weisungen neu.
 *
 * **Erst löschen, dann setzen.** Eine Weisung, die beim Ändern nicht mehr
 * mitkommt, wurde zurückgenommen — sie stehen zu lassen hiesse, dass ein
 * Häkchen sich nicht mehr entfernen liesse. Der Wortlaut wird dabei jedes Mal
 * frisch abgeschrieben: Er ist der Bezugspunkt, an dem später hängt, ob die
 * Weisung noch gilt.
 */
async function schreibeEmpfehlungen(
	tx: postgres.TransactionSql,
	operatorId: Id,
	meetingId: Id,
	proxyId: Id,
	weisungen: { traktandumId: Id; wahl: string }[],
	/** Diese bleiben, wie sie sind. */
	fest: Id[]
): Promise<number> {
	await tx`
		DELETE FROM proxy_recommendation WHERE proxy_id = ${proxyId} AND agenda_item_id <> ALL(${fest}::uuid[])
	`;

	let gesetzt = 0;
	for (const w of weisungen) {
		if (!istEmpfehlungswahl(w.wahl) || fest.includes(w.traktandumId)) continue;

		// Der Wortlaut kommt aus der Datenbank, nicht aus dem Formular: Sonst
		// bestimmte der Absender selbst, worauf sich seine Weisung angeblich bezog.
		const [t] = await tx<{ motion_text: string | null; item_kind: string }[]>`
			SELECT motion_text, item_kind FROM agenda_item
			 WHERE id = ${w.traktandumId} AND meeting_id = ${meetingId}
		`;
		if (!t || t.item_kind !== 'abstimmung' || !t.motion_text?.trim()) {
			throw new FachlicherFehler(
				'kein_antrag',
				KEIN_ANTRAG,
				'weisungen'
			);
		}

		await tx`
			INSERT INTO proxy_recommendation (operator_id, proxy_id, agenda_item_id, choice, wording)
			VALUES (${operatorId}, ${proxyId}, ${w.traktandumId}, ${w.wahl}, ${t.motion_text})
		`;
		gesetzt++;
	}
	return gesetzt;
}

/**
 * Nimmt die eigene Vollmacht zurück.
 *
 * Ohne Begründungspflicht für die erklärende Person: Wer selbst bevollmächtigt
 * hat, muss nicht darlegen, warum er es sich anders überlegt. Im Verlauf steht
 * trotzdem ein Grund — der Weg, auf dem es geschah.
 *
 * Nur, wo die Gemeinschaft den Weg freigeschaltet hat, wie das Erteilen: Sonst
 * bietet ihn die Seite nicht an, und der Widerruf geht über die Bewirtschaftung.
 */
export async function widerrufeEigene(
	operatorId: Id,
	meetingId: Id,
	parteiId: Id,
	/** Der Prüfwert des Geräts, siehe `verlangeEigenesGeraet`. */
	geraet: string | null
): Promise<void> {
	const { eigene, name } = await alsBetreiber(operatorId, async (tx) => {
		await verlangeFreigeschaltet(tx, meetingId);
		await verlangeVorDerSitzung(tx, meetingId);
		const ich = await verlangeMomentzeile(tx, meetingId, parteiId);
		await verlangeEigenesGeraet(tx, meetingId, ich.id, geraet);
		return { eigene: await leseEigene(tx, meetingId, ich.id), name: ich.display_name };
	});
	if (!eigene) {
		throw new FachlicherFehler(
			'keine_vollmacht',
			'Sie haben für diese Versammlung keine Vollmacht erteilt.',
			'zustand'
		);
	}

	await widerrufeVollmacht(
		{ operatorId, userId: null, label: handelnderName(name) },
		meetingId,
		eigene.id,
		verlangeGrund('Von der vertretenen Person über den persönlichen Zugang zurückgenommen')
	);
}

async function verlangeMomentzeile(
	tx: postgres.TransactionSql,
	meetingId: Id,
	parteiId: Id
): Promise<{ id: string; display_name: string }> {
	const z = await momentzeile(tx, meetingId, parteiId);
	if (!z) {
		throw new FachlicherFehler(
			'nicht_stimmberechtigt',
			'Sie sind an dieser Versammlung nicht stimmberechtigt.',
			'zustand'
		);
	}
	return z;
}

async function verlangeFreigeschaltet(
	tx: postgres.TransactionSql,
	meetingId: Id
): Promise<void> {
	const [z] = await tx<{ proxy_by_access: boolean }[]>`
		SELECT g.proxy_by_access FROM meeting m
		  JOIN stweg g ON g.id = m.stweg_id
		 WHERE m.id = ${meetingId}
	`;
	if (!z?.proxy_by_access) {
		throw new FachlicherFehler(
			'nicht_freigeschaltet',
			'Für diese Gemeinschaft ist die Vollmacht über den persönlichen Zugang nicht freigeschaltet.',
			'zustand'
		);
	}
}

/** Erklären und Weisen geht, solange die Versammlung nicht vorbei ist. */
async function verlangeOffeneVersammlung(
	tx: postgres.TransactionSql,
	meetingId: Id
): Promise<void> {
	const [z] = await tx<{ state: string }[]>`SELECT state FROM meeting WHERE id = ${meetingId}`;
	if (z?.state !== 'freigegeben' && z?.state !== 'laufend') {
		throw new FachlicherFehler(
			'nicht_mehr_aenderbar',
			'Für diese Versammlung lässt sich das nicht mehr ändern.',
			'zustand'
		);
	}
}

/**
 * Zurücknehmen endet mit der Eröffnung.
 *
 * Danach hat die bevollmächtigte Person die Stimme vielleicht schon ausgeübt.
 * Wer es sich anders überlegt, kommt selbst: Das beendet die Vertretung und ist
 * für alle sichtbar.
 */
async function verlangeVorDerSitzung(
	tx: postgres.TransactionSql,
	meetingId: Id
): Promise<void> {
	const [z] = await tx<{ state: string }[]>`SELECT state FROM meeting WHERE id = ${meetingId}`;
	if (z?.state !== 'freigegeben') {
		throw new FachlicherFehler(
			'nicht_mehr_widerrufbar',
			z?.state === 'laufend'
				? 'Die Versammlung läuft. Kommen Sie selbst — damit endet die Vertretung — oder wenden Sie sich an die Sitzungsleitung.'
				: 'Für diese Versammlung lässt sich das nicht mehr ändern.',
			'zustand'
		);
	}
}
