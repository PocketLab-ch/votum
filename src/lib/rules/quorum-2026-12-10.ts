/**
 * Fassung 2026-12-10: Reste aus (c3a) (Block c3b2 der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`,
 * «Schnitt von (c3b2)», Stand `73309e38`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-09 abgeleitet. Die Fassungen bis 2026-12-09 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Drei Karten mit der älteren Form der Wartezeit vor der Abstimmung** (Codeprüfung c3a, 6): Nach der Auszählung
 *    sagt der Kern seit c3a, wen man fragt und was nach einer Anfechtung gilt; die Karten sagten noch «keine Vorladung»
 *    oder «keine Vorladung und keine Klage». An der Ausschlussklage (`KLAUSEL_UNTER_REGEL`, Fassung 2026-10-08) die
 *    Bestätigung auch der bisherigen, der Weg über die Schlichtungsbehörde und das Warten nach einer Anfechtung; der
 *    Satz zur Vorladung neu belegt (Fachfrage C3B2-F-1-1: Rz. 227 sagt nur, wer beklagt ist). An der Prozessführung
 *    (`NACH_EINFACHEM_MEHR`, 2026-11-10) «am sichersten erst», weil das Gericht eine Frist zum Nachholen gibt (ZPO
 *    Art. 132 Abs. 1; Rz. 79 ad Art. 712t). An der luxuriösen Massnahme (`NACH_ANWESENDEN`, 2026-11-10) bleibt
 *    «frühestens», denn sicher machen dort nur alle Unterschriften (Rz. 214 ad Art. 712m; Fachfrage C3B2-F-1-2).
 *  - **Die Kurzform der Wartezeit** an den zwei Karten, die sie tragen (`WARTEN_DANACH`, `WARTEN_DANACH_WAHL`), und
 *    **der Vertrag mit der neuen** an der Wahl (`VERTRAG`): wie der Kern seit dieser Fassung, also mit der Vertretung
 *    der Gemeinschaft in der Schlichtung bei der zweiten Nachfrage (C3A-F-N-2; Fachfrage C3B2-F-2-1) und der Klausel im
 *    Wahlbeschluss (C3A-R2-F-4; C3B2-F-7-1).
 *  - **Mehrere Säumige** an `k-prozessfuehrung` (`MEHRERE_SAEUMIGE`, Anwendung und Website): ob die Bewirtschaftung
 *    schon im Monat klagt, in dem noch angefochten werden kann (Laien C3B-R2-L-2; Fachfrage C3B2-F-6-1).
 *  - **Die Wartezeit der Website** (`WARTEZEIT_K` auch im Regelwerk an `k-reglement-quoren`; nur für die Website
 *    `WARTEZEIT_KK`, `NACH_K`): die eigene Wartezeit mit der
 *    Schlichtungsbehörde, «die für Miete ist es nicht», dem Gericht und der Vertretung bei der zweiten Nachfrage, an der
 *    Wahl die Klausel im Vertrag (Pendenz «Website ohne den Vertrag mit der neuen»; Fachfragen C3B2-F-9).
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-26-votum-c3b2-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b2-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import {
	REGELWERK_2026_12_09,
	MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER,
	VOR_K as VOR_K_VORHER,
	nachDieserFassung as nachDerVorfassung
} from './quorum-2026-12-09';
import {
	VERTRAG as VERTRAG_VORHER,
	WARTEN_DANACH as WARTEN_DANACH_VORHER,
	WARTEN_DANACH_WAHL as WARTEN_DANACH_WAHL_VORHER
} from './quorum-2026-12-08';
import { WARTEZEIT_K as WARTEZEIT_K_VORHER, WARTEZEIT_KK as WARTEZEIT_KK_VORHER } from './quorum-2026-12-05';
import { NACH_K as NACH_K_VORHER } from './quorum-2026-12-04';
import { NACH_ANWESENDEN, NACH_EINFACHEM_MEHR } from './quorum-2026-11-10';
import { KLAUSEL_UNTER_REGEL } from './quorum-2026-10-08';

const VOR = REGELWERK_2026_12_09;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-10: ${text}`);
}

/** Ersetzt `alt` genau einmal in `text`, sonst bricht das Laden ab. */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`${wo}: «${alt.slice(0, 50)}…» steht ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Die drei Karten mit der älteren Form ─────────────────────────────────────

/**
 * Der Satz der Vorfassung aus seiner Quelle, nicht abgeschrieben: So misst `check:texte` nur die neuen Sätze, und eine
 * abweichende Quelle bricht das Laden ab.
 */
function ausschnitt(text: string, anfang: string, ende: string, wo: string): string {
	const i = text.indexOf(anfang);
	const j = text.indexOf(ende, i);
	if (i === -1 || j === -1 || text.indexOf(anfang, i + 1) !== -1) fehler(`${wo}: der Satz der Vorfassung ist anders gebaut.`);
	return text.slice(i, j + ende.length);
}

/** `k-ausschlussklage`, Kasten unter einer Regel: der Satz zum Zeitpunkt der Klage. */
export const AUSSCHLUSS_KLAGE_VORHER = ausschnitt(
	KLAUSEL_UNTER_REGEL,
	'Die ermächtigten Eigentümer reichen',
	'(BGE 140 III 561 E. 2.2.2.4; Art. 712m Rz. 227).',
	'«KLAUSEL_UNTER_REGEL»'
);
export const AUSSCHLUSS_KLAGE =
	// Beim Bau (check:texte): wie `KLAGE_BESTAETIGT` in zwei Sätzen, der erste wäre sonst 258 Zeichen lang.
	'Die ermächtigten Eigentümer reichen Schlichtungsgesuch und Klage am sichersten erst einige Wochen nach Ablauf der ' +
	'Frist ein. Zuvor lassen sie sich von der Bewirtschaftung, nach einem Wechsel auch von der bisherigen, bestätigen, ' +
	'dass keine Anfechtung dieses Beschlusses eingegangen ist. Eine Anfechtung ist schon mit dem Schlichtungsgesuch am letzten Tag ' +
	'rechtzeitig, und die Vorladung kommt erst danach (ZPO Art. 62 Abs. 1, 202 Abs. 3; BGE 140 III 561 E. 2.2.2.4). ' +
	'Antwortet eine nicht oder nicht sicher, hilft eine Nachfrage bei der Schlichtungsbehörde am Ort der Liegenschaft. ' +
	'Welche Stelle das ist, sagt die Gemeinde; die für Miete ist es nicht. Ist eine Anfechtung eingegangen, warten sie ' +
	'besser, bis sie endgültig erledigt ist und die Ermächtigung bestehen bleibt.';

/** `k-prozessfuehrung`, Hinweis nach einer Annahme mit dem einfachen Mehr (zweimal: Hinweis und unter einer Regel). */
export const EINFACHES_MEHR_KLAGE_VORHER = ausschnitt(
	NACH_EINFACHEM_MEHR,
	'Die Klage reicht sie erst ein',
	'(Rz. 230 und 231 ad Art. 712m).',
	'«NACH_EINFACHEM_MEHR»'
);
export const EINFACHES_MEHR_KLAGE =
	'Die Klage reicht sie am sichersten erst ein, wenn die Anfechtungsfristen abgelaufen sind und einige Wochen danach ' +
	'keine Anfechtung eingegangen ist (Rz. 230 und 231 ad Art. 712m). Dafür prüft sie, ob Post der Schlichtungsbehörde ' +
	'oder des Gerichts gekommen ist, nach einem Wechsel auch bei der bisherigen. Ist sie nicht sicher, fragt sie bei ' +
	'der Schlichtungsbehörde am Ort der Liegenschaft nach.';

/** `k-baulich-luxurioes`, Hinweis nach einer Annahme nur mit den Anwesenden. */
export const ANWESENDE_AUFTRAEGE_VORHER = ausschnitt(
	NACH_ANWESENDEN,
	'Vergeben Sie Aufträge deshalb',
	'sobald alle unterschrieben haben.',
	'«NACH_ANWESENDEN»'
);
export const ANWESENDE_AUFTRAEGE =
	'Vergeben Sie Aufträge deshalb frühestens, wenn die Frist abgelaufen ist und einige Wochen danach keine Post der ' +
	// Runde 1 (Laien C3B2-L-12): auch wenn eine nicht antwortet.
	'Schlichtungsbehörde oder des Gerichts eingegangen ist. Fragen Sie dafür die Bewirtschaftung, nach einem Wechsel ' +
	'auch die bisherige, und antwortet eine nicht oder nicht sicher, die Schlichtungsbehörde am Ort der Liegenschaft. ' +
	'Ganz sicher, und ' +
	'ohne Wartezeit, ist es erst, wenn alle unterschrieben haben.';

// ── Mehrere säumige Eigentümer ──────────────────────────────────────────────

/** Die Stelle in `MEHRERE_SAEUMIGE` der Fassung 2026-12-09, hinter der der neue Satz steht. */
const SELTEN = 'sie haben selten einen Grund, die Klage anzufechten. ';

/**
 * Anwendung und Website. Wortlaut der Fachfrage C3B2-F-6-1: kein Warten auf die Frist, wenn das gemeinsame Traktandum
 * genügt, denn eine aufgehobene Ermächtigung lässt sich nachholen (ZPO Art. 132 Abs. 1; Rz. 79 ad Art. 712t); nur die
 * neu angekündigte Klage wartet auf ihre Versammlung.
 */
export const MEHRERE_SAEUMIGE = einmal(
	// Runde 2 (Laien C3B2-R2-L-2): «es» stand mit den neuen Sätzen weit von der Frage weg; Runde 3 (C3B2-R3-L-1, im
	// Wortlaut übernommen): welche Klagen, wie der Rückzug des ganzen Antrags in Votum (`MEHRERE_SAEUMIGE_VOTUM`).
	einmal(
		MEHRERE_SAEUMIGE_VORHER,
		'Beanstandet es jemand, stimmen Sie über diese Klagen nicht ab',
		'Bei einer Beanstandung stimmen Sie über keine Klage dieses Traktandums ab',
		'«MEHRERE_SAEUMIGE», Beanstandung'
	),
	SELTEN,
	// Runde 1: nur der Mangel der Ankündigung (Fach C3B2-R1-F-2; die Karte rät auf der Website sonst, bei nur der
	// Mehrheit der Anwesenden die Frist abzuwarten); die Nachfrist setzt das Gericht der Klage (C3B2-R1-F-3) an einer
	// weiteren Versammlung (Laien C3B2-L-6); welche Versammlung gemeint ist (Laien C3B2-L-3).
	`${SELTEN}Was die Ankündigung angeht, darf die Bewirtschaftung dann schon in der Anfechtungsfrist klagen. Wird ` +
		// Runde 2 (Fach C3B2-R2-F-1, Wortlaut der Fachprüfung): die Nachfrist kann kürzer sein als die Einberufungsfrist.
		'die Ermächtigung aufgehoben, setzt das Gericht, bei dem die Klage läuft, in der Regel eine Frist. In ihr holen ' +
		'Sie die Ermächtigung an einer weiteren Versammlung nach; laden Sie sofort ein. Reicht die Frist dafür nicht, ' +
		'verlangt die Bewirtschaftung vor ihrem Ablauf beim Gericht eine Erstreckung (ZPO Art. 132 Abs. 1, 144 Abs. 2; ' +
		'Rz. 79 ad Art. 712t). Über eine Klage, die Sie neu ' +
		'ankündigen, stimmen Sie heute nicht ab. Die Bewirtschaftung reicht sie, wenn es nicht eilt, erst nach der ' +
		'Versammlung ein, an der darüber abgestimmt wird. ',
	'«MEHRERE_SAEUMIGE»'
);

const ABSATZ = 'Bei ausstehenden Beiträgen';
const PROZESS_ID = 'k-prozessfuehrung';

/** Der Absatz der Website mit den mehreren Säumigen dieser Fassung; sonst wie in der Fassung 2026-12-09. */
export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) =>
		a.vorspann === ABSATZ ? { ...a, text: einmal(a.text, MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, `«${ABSATZ}»`) } : a
	)
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt die mehreren Säumigen nicht.');

// ── Kurzform und Vertrag wie der Kern ───────────────────────────────────────

/**
 * Abschriften im Kern: `WARTEZEIT_KURZ`, `WARTEZEIT_KURZ_WAHL`, `VERTRAG_MIT_DER_NEUEN`. Als Wortlaut, nicht als Verweis,
 * damit eine spätere Änderung des Kerns diese Fassung nicht still mitändert; `tests/waechter/wartezeit-nach-frist.test.ts`
 * hält beide zeichengleich.
 */
export const WARTEN_DANACH =
	'Warten Sie danach noch einige Wochen. Fragen Sie dann die Bewirtschaftung, nach einem Wechsel auch die ' +
	'bisherige, ob Post der Schlichtungsbehörde oder des Gerichts gekommen ist. Antwortet eine nicht oder nicht ' +
	'sicher, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt ' +
	'Ihnen die Gemeinde; die für Miete ist es nicht. Wer am letzten Tag der Frist ein Gesuch einreicht, hat die ' +
	'Frist gewahrt; zugestellt wird es erst später, und das kann einige Wochen dauern. Rechnen Sie lieber zu lang ' +
	'als zu kurz. Ist nichts gekommen, vollziehen Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie ' +
	'nur, was eilt, bis das Verfahren endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei ' +
	'Monate lang geklagt werden, über die Gerichtsferien länger: an Ostern und Weihnachten je gut zwei Wochen, im ' +
	'Sommer gut einen Monat. Einige Wochen nach Ablauf dieser Zeit fragen Sie die Bewirtschaftung erneut, ob Post ' +
	'des Gerichts gekommen ist. Antwortet eine nicht oder nicht sicher, fragen Sie beim Gericht am Ort der ' +
	'Liegenschaft nach. Hat jemand anders die Gemeinschaft in der Schlichtung vertreten, etwa ein Anwalt, fragen ' +
	'Sie auch ihn. Ist nichts gekommen, vollziehen Sie.';

export const WARTEN_DANACH_WAHL =
	'Warten Sie danach noch einige Wochen. Fragen Sie dann die bisherige Bewirtschaftung, ob Post der ' +
	'Schlichtungsbehörde oder des Gerichts gekommen ist. Zugestellt wird ihr, solange sie im Amt ist, und oft ' +
	'auch danach; ist die neue schon im Amt, fragen Sie auch diese. Antwortet eine nicht oder nicht sicher, ' +
	'fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die ' +
	'Gemeinde; die für Miete ist es nicht. Wer am letzten Tag der Frist ein Gesuch einreicht, hat die Frist ' +
	'gewahrt; zugestellt wird es erst später, und das kann einige Wochen dauern. Rechnen Sie lieber zu lang als ' +
	'zu kurz. Ist nichts gekommen, vollziehen Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, ' +
	'was eilt, bis das Verfahren endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate ' +
	'lang geklagt werden, über die Gerichtsferien länger: an Ostern und Weihnachten je gut zwei Wochen, im Sommer ' +
	'gut einen Monat. Einige Wochen nach Ablauf dieser Zeit fragen Sie die bisherige Bewirtschaftung erneut, ist ' +
	'die neue im Amt, auch diese, ob Post des Gerichts gekommen ist. Antwortet eine nicht oder nicht sicher, ' +
	'fragen Sie beim Gericht am Ort der Liegenschaft nach. Hat jemand anders die Gemeinschaft in der Schlichtung ' +
	'vertreten, etwa ein Anwalt, fragen Sie auch ihn. Ist nichts gekommen, vollziehen Sie.';

export const VERTRAG =
	'Ist die bisherige Bewirtschaftung abberufen oder endet ihr Vertrag vorher, und führt sonst niemand die ' +
	'laufende Verwaltung, eilt der Vertrag mit der neuen. Rechnen Sie dabei die Zeit ein, die die neue für die ' +
	'Übernahme braucht, etwa für die Vollmachten bei der Bank. Vereinbaren Sie darin, dass er endet, wenn ein ' +
	'Gericht die Wahl aufhebt, und dass dann nur die bis dahin geleistete Arbeit bezahlt wird. Am einfachsten ' +
	'wird die Klausel Teil des Antrags, über den abgestimmt wird; nimmt die neue die Wahl an, gilt sie. Ist das ' +
	'nicht geschehen, bestimmen Sie noch in dieser Versammlung, wer sie mit der neuen vereinbart. Diese Person ' +
	'braucht dafür eine Vollmacht der Versammlung, wenn das Reglement es nicht regelt.';
for (const [alt, neu, name] of [
	[WARTEN_DANACH_VORHER, WARTEN_DANACH, 'WARTEN_DANACH'],
	[WARTEN_DANACH_WAHL_VORHER, WARTEN_DANACH_WAHL, 'WARTEN_DANACH_WAHL'],
	[VERTRAG_VORHER, VERTRAG, 'VERTRAG']
] as const) {
	if (!neu.startsWith(alt.slice(0, 40)) || neu === alt) fehler(`«${name}» ist nicht aus der Fassung 2026-12-08 fortgeschrieben.`);
}

// ── Die Wartezeit der Website (K auch an `k-reglement-quoren` im Regelwerk) ──

/**
 * Die eigene lange Form der Website (Fassung 2026-12-05), mit den Wegen und der Vertretung wie die Anwendung. Als
 * Wortlaut, weil Runde 1 sie umstellt: nach beiden Nachfragen «Ist nichts gekommen, führen Sie aus» (Laien C3B2-L-1),
 * die Dauer der drei Monate vor der Nachfrage beim Gericht (C3B2-L-8), bei der zweiten Nachfrage auch der Fall ohne
 * Bewirtschaftung (Fachfrage C3B2-F-9-1). Der Test `tests/domain/fassung-2026-12-10.test.ts` hält fest, dass jeder
 * Satz der Fassung 2026-12-05 bleibt, ausser dem einen, den Runde 1 ersetzt.
 */
export const WARTEZEIT_K =
	'Warten Sie nach Ablauf der Frist noch einige Wochen. Ein Schlichtungsgesuch vom letzten Tag der Frist ist ' +
	'rechtzeitig (ZPO Art. 62 Abs. 1, 143 Abs. 1). Die Gemeinschaft erhält es aber erst mit der Vorladung, meist über ' +
	'die Bewirtschaftung (ZPO Art. 202 Abs. 3; ZGB Art. 712t Abs. 3). Fragen Sie die Bewirtschaftung vor der Umsetzung, ' +
	'nach einem Wechsel auch die bisherige, ob Post der Schlichtungsbehörde gekommen ist. Antwortet eine nicht oder ' +
	'nicht sicher, oder hat die Gemeinschaft keine Bewirtschaftung, fragen Sie bei der Schlichtungsbehörde am Ort der ' +
	'Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde; die für Miete ist es nicht. Ist nichts ' +
	'gekommen, führen Sie aus. Ist ein Gesuch eingegangen, führen Sie nur aus, was eilt, bis das Verfahren endgültig ' +
	'und ohne Aufhebung des Beschlusses abgeschlossen ist. Scheitert die Schlichtung, erhält, wer das Gesuch gestellt ' +
	'hat, eine Klagebewilligung und kann damit noch drei Monate lang klagen (ZPO Art. 209 Abs. 3). Die drei Monate ' +
	'dauern oft länger. Die Frist steht vom 15. Juli bis 15. August, eine Woche vor bis eine Woche nach Ostern und vom ' +
	'18. Dezember bis 2. Januar still (ZPO Art. 145 Abs. 1). Zudem stellt das Gericht die Klage oft erst zu, nachdem ' +
	'die klagende Person den Kostenvorschuss bezahlt hat (ZPO Art. 98 Abs. 1, 101). Warten Sie diese Zeit und danach ' +
	'noch einige Wochen ab und fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post vom ' +
	'Gericht gekommen ist. Antwortet eine nicht oder nicht sicher, oder hat die Gemeinschaft keine Bewirtschaftung, ' +
	'fragen Sie beim Gericht am Ort der Liegenschaft nach. Hat jemand anders die Gemeinschaft in der Schlichtung ' +
	'vertreten, etwa ein Anwalt, fragen Sie auch ihn. Ist nichts gekommen, führen Sie aus.';

/** Die kurze Form an jeder weiteren Stelle einer Karte; Runde 1 (Laien C3B2-L-9): die Stellen ausgeschrieben. */
export const WARTEZEIT_KK =
	// Runde 2 (Laien C3B2-R2-L-3): ohne die Stelle der zweiten Nachfrage, die keinen Zeitpunkt nannte, dafür der Schluss
	// wie in K.
	`${WARTEZEIT_KK_VORHER} Antwortet eine nicht oder nicht sicher, fragen Sie bei der Schlichtungsbehörde am Ort der ` +
	'Liegenschaft nach. Ist nichts gekommen, führen Sie aus. Ist ein Gesuch eingegangen, führen Sie nur aus, was eilt, ' +
	// Runde 3 (Fach C3B2-R3-F-1, Laien C3B2-R3-L-4; Wortlaut der Fachprüfung übernommen): die Klagebewilligung.
	'bis das Verfahren endgültig abgeschlossen ist; nach einer Klagebewilligung gehen Sie vor wie oben.';

const WAHL_ID = 'k-bewirtschaftung-waehlen-erweitert';

/**
 * Der Absatz «Ist der Wechsel dringlich» der Website an der Wahl. Wortlaut der Fachfrage C3B2-F-9-2: Rz. 125 ad
 * Art. 712q liquidiert nach OR Art. 320 Abs. 3 oder 419 ff., nicht «nach Vertragsrecht»; die Klausel schliesst die
 * Entschädigung aus, die sonst dazukommen kann (Rz. 94 ad Art. 712q; Rz. 10 ad Art. 712r).
 */
export const ABGELTUNG_VORHER =
	'Wird die Wahl später aufgehoben, werden ihre Leistungen bis dahin nach Vertragsrecht abgegolten (SVIT-Kommentar ' +
	'Rz. 125 ad Art. 712q).';
export const ABGELTUNG =
	// Runde 1 (Fach C3B2-R1-F-4: Rz. 94 und Rz. 10 ad Art. 712r betreffen die Abberufung; Laien C3B2-L-10: «endet»
	// doppelt, der Grund ging unter, wie die Klausel in den Beschluss kommt).
	'Wird die Wahl später aufgehoben, endet auch der Vertrag. Ihre Leistungen bis dahin werden abgegolten, und es kann ' +
	'eine Entschädigung dazukommen (SVIT-Kommentar Rz. 125 ad Art. 712q; für die Abberufung Rz. 94). Um diese ' +
	// Runde 2 (Fach C3B2-R2-F-3: auch die Beschränkung der Kompetenzen, Rz. 70 ad Art. 712s; Laien C3B2-R2-L-1).
	'auszuschliessen, vereinbaren Sie mit ihr, dass dann nur die bis dahin geleistete Arbeit bezahlt wird. Am ' +
	// Runde 3 (Laien C3B2-R3-L-3, übernommen): «beide Abreden» statt «beides».
	'einfachsten werden beide Abreden Teil des Antrags, über den abgestimmt wird. Soll sie jemand danach vereinbaren, ' +
	'braucht er eine Vollmacht der Versammlung oder eine Regel im Reglement.';
const wahlNachK = NACH_K_VORHER[WAHL_ID] ?? fehler(`«${WAHL_ID}» fehlt in NACH_K.`);
export const NACH_K: typeof NACH_K_VORHER = {
	...NACH_K_VORHER,
	[WAHL_ID]: { ...wahlNachK, text: einmal(wahlNachK.text, ABGELTUNG_VORHER, ABGELTUNG, '«NACH_K»') }
};

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[AUSSCHLUSS_KLAGE_VORHER, AUSSCHLUSS_KLAGE, 1],
	[EINFACHES_MEHR_KLAGE_VORHER, EINFACHES_MEHR_KLAGE, 2],
	[ANWESENDE_AUFTRAEGE_VORHER, ANWESENDE_AUFTRAEGE, 1],
	[WARTEN_DANACH_VORHER, WARTEN_DANACH, 1],
	[WARTEN_DANACH_WAHL_VORHER, WARTEN_DANACH_WAHL, 1],
	[VERTRAG_VORHER, VERTRAG, 1],
	[MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, 1],
	// Codeprüfung c3b2, H1: K steht auch im Regelwerk, im Hinweis von `k-reglement-quoren` (`QUOREN_FRIST`, Fassung
	// 2026-11-21), wie die Fassung 2026-12-05 es nachgezogen hat; ohne diese Zeile blieb dort die alte Form.
	[WARTEZEIT_K_VORHER, WARTEZEIT_K, 1]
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
 * Ein Wortlaut der Fassungen bis 2026-12-09, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

export const REGELWERK_2026_12_10 = {
	...ersetzt,
	fassung: '2026-12-10',

	freigabevermerk:
		VOR.freigabevermerk +
		// Codeprüfung c3b2, H-c: «wen Sie fragen, ob …» statt «nach einer Anfechtung», wie im Code «auch ihn».
		' In der Fassung 2026-12-10 sagen die Ausschlussklage, die Prozessführung nach einem einfachen Mehr und die ' +
		'luxuriöse Massnahme schon vor der Abstimmung, wen Sie fragen, ob eine Anfechtung eingegangen ist. Bei der ' +
		'zweiten Nachfrage fragen Sie auch die Person, die die Gemeinschaft in der Schlichtung vertreten hat. An der ' +
		'Wahl steht der Rat, die Klausel zum Teil des Antrags zu machen, und bei mehreren Säumigen, wann die ' +
		'Bewirtschaftung klagen darf.'
} satisfies Regelwerk;
