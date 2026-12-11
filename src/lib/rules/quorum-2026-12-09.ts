/**
 * Fassung 2026-12-09: Reste aus (c2) (Block c3b der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`,
 * «Schnitt von (c3b)», Stand `38cd2acb`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-08 abgeleitet. Die Fassungen bis 2026-12-08 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Der Hinweis zur Vollmacht** an `k-prozessfuehrung` (`VOLLMACHT_AN_IHN`, Fassung 2026-11-15): Dass eine Vollmacht
 *    an den Beklagten oder seine Angehörigen nicht zählt, trägt E. 3.9, nicht E. 3.8 allein (Fachfrage C2-F-1-2). Die
 *    Website setzt den Satz im Wert ihrer Umformulierung selbst ein (`scripts/quorumsbaum-export.mjs`); dort steht
 *    deshalb `VOLLMACHT_AN_IHN` dieser Fassung, sonst bliebe sie still bei E. 3.8.
 *  - **Der Vertretene an den sechs Karten mit Frist auf dem Blatt** (Fach C2-R3-F-7): «auf demselben oder einem
 *    gleichlautenden Blatt», wie der Satz zu den übrigen seit 2026-12-07 (`UEBRIGE`). An den Karten ohne Frist bleibt
 *    «demselben Blatt». An denselben Karten, wohin das Blatt ohne Bewirtschaftung geht (`BLATT`, Laien C2-L-14).
 *  - **Mehrere Säumige** an `k-prozessfuehrung` (`MEHRERE_SAEUMIGE`, `MEHRERE_SAEUMIGE_VOTUM`): Die Frage nach einer
 *    Beanstandung bindet nur, wer da ist (Fach C2-R4-F-5; Fachfrage C3B-F-2-1, Rz. 223 ad Art. 712m); der Rat an die
 *    Vollmachtgeberin (Laien C2-L-12; C3B-F-2-2); in Votum zuerst die Frage, dann die Folgeanträge (Laien C2-R4-L-6),
 *    was Votum mit der Vollmacht tut (C2-L-12) und was nach einer Beanstandung mit angelegten Folgeanträgen geschieht
 *    (Laien C2-R5-L-1). Auf der Website im Absatz «Bei ausstehenden Beiträgen» (`VOR_K`).
 *  - Was sonst ab dieser Fassung gilt, ist Code und liest `RESTE_C2_AB` in `domain/entscheidbaum.ts`.
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-26-votum-c3b-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_08, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-08';
import { VOLLMACHT_AN_IHN as VOLLMACHT_AN_IHN_VORHER } from './quorum-2026-11-15';
import {
	BLATT as BLATT_VORHER,
	MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER,
	MEHRERE_SAEUMIGE_VOTUM as MEHRERE_SAEUMIGE_VOTUM_VORHER,
	VOR_K as VOR_K_VORHER
} from './quorum-2026-12-07';

const VOR = REGELWERK_2026_12_08;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-09: ${text}`);
}

/** Der Hinweis zur Vollmacht mit E. 3.8 und 3.9 (Fachfrage C2-F-1-2), in Anwendung und auf der Website. */
export const VOLLMACHT_AN_IHN =
	'Wer ihm oder einem seiner Angehörigen eine Vollmacht gegeben hat, zählt bei dieser Abstimmung wie ein ' +
	'Abwesender (BGE 134 III 481 E. 3.8 und 3.9). Klären Sie das möglichst schon mit der Einladung, damit die Vollmacht ' +
	'einer anderen Person gegeben werden kann.';
if (VOLLMACHT_AN_IHN_VORHER.replace('E. 3.8)', 'E. 3.8 und 3.9)') !== VOLLMACHT_AN_IHN)
	fehler('«VOLLMACHT_AN_IHN» der Fassung 2026-11-15 ist anders gebaut.');

/**
 * Der Vertretene an den Karten mit Frist auf dem Blatt (Fach C2-R3-F-7). Der Anker reicht in den Satz danach, den nur
 * diese sechs Karten tragen; der Satz zum Vertretenen allein steht an fünfzehn Karten, mit dem Blatt im Saal auch am
 * Sonderinhalt, der keine Frist nennt.
 */
const IM_SAAL_VON_ALLEN =
	'Stimmen an der Versammlung alle zu, lassen Sie das Blatt noch im Saal von allen unterschreiben; ein Protokoll nur';
export const VERTRETENER_VORHER = `sonst unterschreibt der Vertretene danach selbst auf demselben Blatt. ${IM_SAAL_VON_ALLEN}`;
export const VERTRETENER =
	`sonst unterschreibt der Vertretene danach selbst auf demselben oder einem gleichlautenden Blatt. ${IM_SAAL_VON_ALLEN}`;

/** Wohin das Blatt ohne Bewirtschaftung geht (Laien C2-L-14), an den sechs Karten mit Frist auf dem Blatt. */
export const BLATT =
	'Bereiten Sie den Antrag im Wortlaut auf einem Blatt zum Unterschreiben vor. Schreiben Sie darauf eine Frist, bis ' +
	'zu der jedes Blatt unterschrieben eingegangen sein muss, bei der Bewirtschaftung oder, ohne sie, bei der Person, ' +
	'die auf dem Blatt steht. Für die Frist zählt das Original oder eine qualifiziert signierte Datei, nicht ein Scan.';

/**
 * Der Schluss des Wegs an denselben Karten (Laien C3B-L-10): warum dort kein Vorbehalt des Reglements steht. Die
 * Zustimmung aller ist eine Vereinbarung (Rz. 8a ad Art. 712m); ob ein Ausschluss schriftlicher Beschlüsse sie hindert,
 * steht nicht im Bestand, gefolgert ist nein (Fachfrage C3B-F-3, Runde 1).
 */
export const ALS_VEREINBARUNG_VORHER = 'Als Vereinbarung aller geht das auch ausserhalb einer Versammlung (Rz. 8a ad Art. 712m).';
export const ALS_VEREINBARUNG =
	`${ALS_VEREINBARUNG_VORHER} Schliesst Ihr Reglement schriftliche Beschlüsse aus, hindert das diese Vereinbarung wohl ` +
	// Runde 2 (Fach C3B-R2-F-6, Laien C3B-R2-L-5): der sichere Weg dafür, wie im Abschnitt zur Zweckbestimmung; Runde 3
	// (Fach C3B-R3-F-1, Laien C3B-R3-L-1): mit der Vollmacht, die das Unterschreiben nennt.
	'nicht; geklärt ist es nicht. Sicher ist dann, dass an einer Versammlung alle dasselbe Blatt unterschreiben, selbst ' +
	'oder durch einen Vertreter mit einer Vollmacht, die das Unterschreiben dieses Antrags nennt.';

// ── Mehrere säumige Eigentümer ──────────────────────────────────────────────

/** Die Stelle in `MEHRERE_SAEUMIGE` der Fassung 2026-12-07, hinter der die neuen Sätze stehen. */
const BEANSTANDET = 'fragen Sie vor der Abstimmung, ob jemand die Ankündigung beanstandet (Rz. 40, 40a ad Art. 712n). ';
const VOLLMACHT_SAEUMIGE = 'zählt dafür wie ein Abwesender (BGE 134 III 481 E. 3.9). ';
const UEBER_IHN = 'Über die Klage gegen ihn stimmen er';

/**
 * Anwendung und Website. Wortlaut der Fachfrage C3B-F-2: Die Frage bindet nur, wer selbst da ist; wer fehlt, auch wer
 * nur vertreten ist, kann den Mangel geltend machen (Rz. 223 ad Art. 712m, nicht Rz. 40a). Den Rat, neu anzukündigen,
 * nur für den fehlenden Säumigen: auf jeden Fehlenden ausgedehnt wäre er zu streng (C3B-F-2-1). Die Vollmacht an eine
 * andere Person, «die darüber mitstimmen darf», weil sonst Ehegatte und Verwandte offen blieben (C3B-F-2-2).
 */
export const MEHRERE_SAEUMIGE = ((alt: string): string => {
	if (alt.split(BEANSTANDET).length !== 2 || alt.split(VOLLMACHT_SAEUMIGE).length !== 2 || alt.split(UEBER_IHN).length !== 2)
		fehler('«MEHRERE_SAEUMIGE» der Fassung 2026-12-07 ist anders gebaut.');
	return alt
		.replace(
			BEANSTANDET,
			// Runde 1 (Laien C3B-L-1): wie und bis wann der Fehlende den Mangel geltend macht, und statt «reicht die Zeit»
			// die Eile.
			`${BEANSTANDET}Das bindet nur, wer selbst da ist. Wer fehlt, kann den Beschluss deswegen trotzdem anfechten ` +
				'(Rz. 223 ad Art. 712m), ohne Vertretung in der Regel innert eines Monats ab Erhalt des Protokolls. ' +
				// Runde 2 (Fach C3B-R2-F-2, Laien C3B-R2-L-1): auch der nur vertretene Säumige, nach dem sicheren Weg;
				// (C3B-R2-F-1): fehlen nur andere, genügt das gemeinsame Traktandum in der Regel.
				'Ist ein Säumiger, den das Traktandum nicht nennt, nicht selbst da, auch wenn er vertreten ist, kündigen ' +
				'Sie die Klage gegen ihn besser einzeln neu an, wenn es nicht eilt. Fehlen nur andere, genügt das ' +
				'gemeinsame Traktandum in der Regel; sie haben selten einen Grund, die Klage anzufechten. '
		)
		// Runde 1 (Laien C3B-L-2): «gegen ihn» hatte hinter den neuen Sätzen keinen Bezug mehr.
		.replace(UEBER_IHN, 'Über die Klage gegen einen Säumigen stimmen er')
		.replace(
			VOLLMACHT_SAEUMIGE,
			`${VOLLMACHT_SAEUMIGE}Wer das vermeiden will, gibt die Vollmacht für diese Abstimmung einer anderen Person, ` +
				'die darüber mitstimmen darf. '
		);
})(MEHRERE_SAEUMIGE_VORHER);

/**
 * Nur in der Anwendung. Zuerst die Frage, dann die Folgeanträge (Laien C2-R4-L-6): Wer sie umgekehrt legte, zog nach
 * einer Beanstandung drei Anträge zurück. Was Votum mit der Vollmacht tut (Laien C2-L-12): Eine Vollmacht an eine
 * Person im Ausstand ruht bei diesem Traktandum und gilt bei den übrigen (`ruhendeVertretungenBei` in
 * `domain/auszaehlung.ts`). Nach einer Beanstandung der Rückzug auch der angelegten Folgeanträge, mit dem Grund der neuen
 * Ankündigung (Laien C2-R5-L-1): «über jede Klage einzeln abgestimmt» stimmte dann nicht.
 */
export const MEHRERE_SAEUMIGE_VOTUM =
	// Runde 1 (Fach C3B-R1-F-1): die Frage nur, wenn das Traktandum die Säumigen nicht nennt, wie oben und im Handbuch.
	'In Votum gilt der Ausstand je Traktandum. Nennt das Traktandum die Säumigen oder ihre Einheiten nicht, fragen Sie ' +
	// Runde 2 (Laien C3B-R2-L-3): die Folgeanträge auch, wenn das Traktandum die Säumigen nennt.
	'deshalb zuerst nach einer Beanstandung. Nennt es sie oder beanstandet es niemand, legen Sie vor der ersten ' +
	// Runde 3 (Fach C3B-R3-F-2): nicht für die Klage, die neu angekündigt wird.
	// Codeprüfung c3b, M2: Das Mehr wählt man beim Aufnehmen, den Ausstand am aufgerufenen Folgeantrag.
	'Abstimmung je Klage, über die Sie heute abstimmen, einen Folgeantrag an, auch für die erste. Das geht mit «Eine ' +
	// Durchgang 2: dort ist «nicht angekündigt» voreingestellt (`TraktandumAufnehmen.svelte`).
	'weitere Sache aufnehmen», als «Ein Folgeantrag zu einem angekündigten Antrag»; dort wählen Sie auch das Mehr. Den Ausstand setzen Sie, wenn der Folgeantrag aufgerufen ' +
	'ist, unter «Jetzt möglich». Eine Vollmacht an eine Person im Ausstand lässt Votum ' +
	'bei diesem Folgeantrag ruhen und zählt den Vertretenen dort wie einen Abwesenden; bei den übrigen gilt sie. ' +
	'Stimmen Sie nur über die Folgeanträge ab, nicht über den angekündigten Antrag. Ist einer davon angenommen, ziehen ' +
	'Sie den angekündigten nicht zurück; das Protokoll nennt ihn dann gegenstandslos. Ist keiner angenommen, ziehen Sie ' +
	// Codeprüfung c3b, M1: auch wenn eine Klage neu angekündigt wird (der fehlende Säumige), wie bis 2026-12-08.
	'ihn zurück, mit dem Grund, dass über jede Klage einzeln abgestimmt wurde oder sie neu angekündigt wird. Beanstandet ' +
	// Codeprüfung c3b, H1: zuerst die Folgeanträge, sonst sperrt der Rückzug (`hindernisFuerRueckzug`).
	'es jemand, ziehen Sie zuerst schon angelegte Folgeanträge zurück und dann den angekündigten Antrag, mit dem Grund, ' +
	'dass die Klagen einzeln neu angekündigt werden.';

const ABSATZ = 'Bei ausstehenden Beiträgen';
const PROZESS_ID = 'k-prozessfuehrung';

/** Der Absatz der Website mit den mehreren Säumigen dieser Fassung; sonst wie in der Fassung 2026-12-07. */
export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) => {
		if (a.vorspann !== ABSATZ) return a;
		const teile = a.text.split(MEHRERE_SAEUMIGE_VORHER);
		if (teile.length !== 2) fehler(`Der Absatz «${ABSATZ}» nennt die mehreren Säumigen ${teile.length - 1}-mal.`);
		return { ...a, text: teile.join(MEHRERE_SAEUMIGE) };
	})
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt die mehreren Säumigen nicht.');

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[VOLLMACHT_AN_IHN_VORHER, VOLLMACHT_AN_IHN, 1],
	[VERTRETENER_VORHER, VERTRETENER, 6],
	[BLATT_VORHER, BLATT, 6],
	[ALS_VEREINBARUNG_VORHER, ALS_VEREINBARUNG, 6],
	[MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, 1],
	[MEHRERE_SAEUMIGE_VOTUM_VORHER, MEHRERE_SAEUMIGE_VOTUM, 1]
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
 * Ein Wortlaut der Fassungen bis 2026-12-08, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

export const REGELWERK_2026_12_09 = {
	...ersetzt,
	fassung: '2026-12-09',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-09 belegt der Hinweis zur Vollmacht an einen Beklagten beide Erwägungen des ' +
		'Bundesgerichts; an den Karten mit Frist auf dem Blatt unterschreibt ein Vertretener auch ein gleichlautendes, und ' +
		'das Blatt geht ohne Bewirtschaftung an die Person, die darauf steht. Bei mehreren Säumigen bindet die Frage nach ' +
		'einer Beanstandung nur die Anwesenden, und in Votum kommt sie vor den Folgeanträgen.'
} satisfies Regelwerk;
