/**
 * Fassung 2026-12-02: an `k-prozessfuehrung` in der Anwendung, was der Website-Absatz «Bei ausstehenden
 * Beiträgen» seit der Fassung 2026-12-01 schon sagt (F-1), und die Probe zur eingetragenen Partnerin an
 * jedem Ergebnis, das Votum nennt (Nr 47). Auftrag `.auftraege/2026-11-24-votum-f1-anwendung.md`, Stand
 * `4b7beded`.
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-01 abgeleitet. Die Fassungen bis 2026-12-01
 * bleiben unverändert. Kein Mehr, kein Reglementsrecht, keine Frage, keine Lesart ändert sich; an einer
 * Karte zwei Texte, in der Begründung und in einem Hinweis.
 *
 * **Was sich ändert:**
 *
 *  - In der Begründung (F-1): Hinter «Erneuern Sie deshalb die Ermächtigung …» ein eigener Block mit den
 *    drei Sätzen der Website, in deren Reihenfolge: Antrag auf die definitive Eintragung des Pfandrechts im
 *    selben Beschluss (Rz. 14 ad Art. 712i), der eigene Beschluss trotz allgemeiner Ermächtigung (Runde 4
 *    der Website-FAQ, F4-1), das eigene Traktandum (Rz. 31 und 40 ad Art. 712n). Ein Block hinter den
 *    geprüften Sätzen, nicht in ihnen (Kriterium 5 des Auftrags; Muster Nr 47 in K5 G6). Den Satz zum
 *    Bundesgericht der Website («dabei …») nimmt er nicht mit; die Begründung trägt ihren eigenen
 *    (K5G6-F-5). Das Traktandum nennt Klage und Pfandrecht (Fachprüfung F1-F-2); die Website sagt nur «als
 *    eigenes Traktandum» (Pendenz). «Für die fälligen Beiträge» statt «für diese Beiträge» der Website: Davor steht hier
 *    «für künftige Beiträge», auf das «diese» sonst zeigen könnte.
 *  - Im Hinweis zum Prozess gegen einen Eigentümer (Nr 47, Fachprüfung K5G6-R6-F-1): Hinter der Probe «wie
 *    ein Nein» der Satz, sie an jedem weiteren Ergebnis zu rechnen. Votum nennt an dieser Karte nach der
 *    Auszählung ein zweites Ergebnis, wo L13 wirkt, und unter L11 ein drittes (Bericht zum dritten
 *    Ergebnis, 24.11.2026), dazu der sichere Weg, wo Votum keine Zahlen zeigt (`OHNE_ZAHLEN`, F1-L-1,
 *    F1-F-1, Variante B der Runde 2), und in den Sätzen danach «ein Ergebnis» (F1-R2-F-2). Nur in der Anwendung und im Handbuch (`PARTNER_ANWENDUNG`); die Website rechnet
 *    keine Ergebnisse und behält `PARTNER_SAETZE`.
 *
 * Auf der Website ändert sich nichts: Der Abzug nimmt die Begründung ohne die Sätze nur für die Anwendung
 * (Paar in `scripts/quorumsbaum-export.mjs`, Schlüssel über `nachDieserFassung`), und die drei Sätze stehen
 * dort im Kasten (`VOR_K` der Fassung 2026-12-01).
 *
 * Laien- und Fachprüfung, je als eigener Agent, drei Runden: `quellen/pruefung/zu-pruefen-2026-11-24-votum-f1.md`,
 * `…-runde2.md` und `…-runde3.md` (gebaut ist der Wortlaut der Runde 3), Berichte
 * `quellen/pruefung/berichte/2026-11-24-votum-f1-{laien,fach}{,-runde2,-runde3}.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import {
	REGELWERK_2026_12_01,
	PARTNER_ANWENDUNG as PARTNER_ANWENDUNG_VORHER,
	nachDieserFassung as nachDerVorfassung
} from './quorum-2026-12-01';

const VOR = REGELWERK_2026_12_01;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-02: ${text}`);
}

/** Ersetzt genau einmal, sonst bricht die Fassung ab (Muster `einmal` der Fassung 2026-12-01). */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`«${alt.slice(0, 50)}…» steht in ${wo} ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── F-1: Pfandrecht, eigener Beschluss und Traktandum in der Anwendung ──────

/** Der Schluss der Sätze nur für die Anwendung (`IM_VORAUS_NUR_ANWENDUNG`, Fassung 2026-11-24). */
export const ERNEUERN =
	'Erneuern Sie deshalb die Ermächtigung für den säumigen Eigentümer an jeder ordentlichen Versammlung, ' +
	'solange er nicht zahlt.';

/** Die drei Sätze der Website (`PFANDRECHT`, `TRAKTANDUM` der Fassung 2026-12-01), hier als eigener Block. */
export const PFANDRECHT_ANWENDUNG =
	'Ermächtigen Sie die Bewirtschaftung im selben Beschluss auch, für die fälligen Beiträge die ' +
	'definitive Eintragung des Pfandrechts beim Gericht zu beantragen (Rz. 14 ad Art. 712i).';
export const EIGENER_BESCHLUSS = 'Sicher ist auch dann der eigene Beschluss, wenn schon eine allgemeine Ermächtigung besteht.';
/**
 * Mit «und nennen Sie darin Klage und Pfandrecht» (Fachprüfung Runde 1, F1-F-2): Ob ein Traktandum nur zur
 * Klage den Antrag auf die Eintragung mitdeckt, hängt nach Rz. 40 ad Art. 712n von den Umständen ab. Den Fall
 * einer schon verschickten Einladung decken der Eilweg im Satz danach und der Hinweis zu ausstehenden Beiträgen.
 */
export const TRAKTANDUM_ANWENDUNG =
	'Kündigen Sie den Beschluss als eigenes Traktandum an und nennen Sie darin Klage und Pfandrecht ' +
	'(Rz. 31 und 40 ad Art. 712n).';

/** Der Block hinter `ERNEUERN`, nur in der Anwendung. */
export const F1_ANWENDUNG = `${PFANDRECHT_ANWENDUNG} ${EIGENER_BESCHLUSS} ${TRAKTANDUM_ANWENDUNG}`;

// ── Nr 47: die Probe an jedem Ergebnis ──────────────────────────────────────

/** Der Schluss der Probe zur eingetragenen Partnerin (`PARTNER_PROBE`, Fassung 2026-12-01). */
export const PROBE_SCHLUSS = 'wie ein Nein zählen.';

/** Wortlaut der Fachprüfung K5G6-R6-F-1, auf jedes Ergebnis erweitert (Wahl des Auftraggebers 24.11.2026). */
export const AN_JEDEM_ERGEBNIS = 'Rechnen Sie das auch an jedem weiteren Ergebnis, das Votum nach der Auszählung nennt.';

/**
 * Wo Votum keine Zahlen zeigt, der sichere Weg (Laienprüfung F1-L-1, Fachprüfung F1-F-1, Runde 1; Wahl des
 * Auftraggebers 24.11.2026: der Satz hier, die Zahlen in Votum als eigener Block). Ein weiteres Ergebnis, das
 * gleich ausfällt, nennt Votum «dasselbe Ergebnis» ohne Zahlen, bei geheimer Abstimmung nie mit Zahlen
 * (`domain/auszaehlung.ts`, `zahlenZumErgebnis`). Mehr als die Hälfte aller Köpfe und aller Wertquoten genügt
 * jeder Lesart zum Mehr (L11), zur Zählweise der Köpfe (L13) und zur Wertquote im Ausstand (L1).
 */
// Runde 2 (Fach F1-R2-F-1, F-3, Variante B; Laien F1-R2-L-1): Kopf und Wertquote der Abwesenden und derer im
// Ausstand zählen mit, sonst rechnet die Leitung unter L1 gegen die verkleinerte Bezugsgrösse; eine strengere
// Bestimmung des Reglements gilt auch hier, weil Votum die Ergebnisse nach L1 und B3 unter ihr weiter nennt;
// «diesen Stimmen» wie in den Sätzen danach, damit die Stimmen als Vertreterin dazugehören.
export const OHNE_ZAHLEN =
	'Nennt Votum ein weiteres Ergebnis nur als «dasselbe Ergebnis», zeigt es dazu keine Zahlen. Sicher ist der ' +
	'Beschluss dann, wenn auch mit diesen Stimmen als Nein mehr als die Hälfte aller Eigentümer zustimmt und ' +
	'diese mehr als die Hälfte aller Wertquoten halten. Mitgezählt werden die abwesenden Eigentümer und die im ' +
	'Ausstand, mit Kopf und Wertquote. Verlangt eine hinterlegte Bestimmung Ihres Reglements ein strengeres Mehr, ' +
	'rechnen Sie so mit diesem.';

/** Der Block zu Nr 47 hinter der Probe, nur in der Anwendung und im Handbuch. */
export const NR47_ANWENDUNG = `${AN_JEDEM_ERGEBNIS} ${OHNE_ZAHLEN}`;

/**
 * In den zwei Sätzen danach «ein Ergebnis» statt «das Ergebnis» (Fach F1-R2-F-2, Laien F1-L-2): Sonst
 * prüft die Leitung bei geheimer Abstimmung nur das verkündete und holt keinen Rat, wenn ein weiteres an diesen
 * Stimmen hängt. Nur in der Anwendung und im Handbuch; die Website nennt keine weiteren Ergebnisse.
 */
export const GEHEIM_VORHER = 'ob das Ergebnis an diesen Stimmen hängt.';
export const GEHEIM = 'ob ein Ergebnis an diesen Stimmen hängt.';
export const RAT_VORHER = 'Hängt das Ergebnis an diesen Stimmen, holen Sie Rat ein';
export const RAT = 'Hängt ein Ergebnis an diesen Stimmen, holen Sie Rat ein';

/** Die Sätze der Anwendung und des Handbuchs zur eingetragenen Partnerin, mit `NR47_ANWENDUNG`. */
export const PARTNER_ANWENDUNG = einmal(
	einmal(
		einmal(PARTNER_ANWENDUNG_VORHER, PROBE_SCHLUSS, `${PROBE_SCHLUSS} ${NR47_ANWENDUNG}`, '«PARTNER_ANWENDUNG»'),
		GEHEIM_VORHER,
		GEHEIM,
		'«PARTNER_ANWENDUNG»'
	),
	RAT_VORHER,
	RAT,
	'«PARTNER_ANWENDUNG»'
);

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[ERNEUERN, `${ERNEUERN} ${F1_ANWENDUNG}`, 1],
	[PARTNER_ANWENDUNG_VORHER, PARTNER_ANWENDUNG, 1]
];

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-12-01). */
function ersetzeUeberall<T>(wert: T, alt: string, neu: string, zaehler: { n: number }): T {
	if (typeof wert === 'string') {
		const teile = wert.split(alt);
		zaehler.n += teile.length - 1;
		return teile.join(neu) as T;
	}
	if (Array.isArray(wert)) return wert.map((w) => ersetzeUeberall(w, alt, neu, zaehler)) as T;
	if (wert && typeof wert === 'object') {
		return Object.fromEntries(Object.entries(wert).map(([k, w]) => [k, ersetzeUeberall(w, alt, neu, zaehler)])) as T;
	}
	return wert;
}

let ersetzt: Regelwerk = VOR;
for (const [alt, neu, erwartet] of ERSETZUNGEN) {
	const z = { n: 0 };
	ersetzt = ersetzeUeberall(ersetzt, alt, neu, z);
	if (z.n !== erwartet) fehler(`«${alt.slice(0, 50)}…» steht ${z.n}-mal statt ${erwartet}-mal.`);
}

/**
 * Ein Wortlaut der Fassungen bis 2026-12-01, wie er in dieser Fassung lautet: die Ersetzungen der
 * Vorfassungen und die dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der
 * Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_12_02 = {
	...ersetzt,
	fassung: '2026-12-02',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-02 nennt die Karte zur Prozessführung bei ausstehenden Beiträgen auch den ' +
		'Antrag auf die definitive Eintragung des Pfandrechts (Rz. 14 ad Art. 712i). Der Beschluss gehört als ' +
		'eigenes Traktandum, das Klage und Pfandrecht nennt, in die Einladung (Rz. 31 und 40 ad Art. 712n). Die ' +
		'Probe zur eingetragenen Partnerin gilt an jedem Ergebnis, das Votum nennt.'
} satisfies Regelwerk;
