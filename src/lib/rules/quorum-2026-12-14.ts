/**
 * Fassung 2026-12-14: Prozessführung (Block c3e der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`,
 * «Schnitt von (c3e)», Stand `dae51454`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-13 abgeleitet. Die Fassungen bis 2026-12-13 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich; alles
 * steht an `k-prozessfuehrung`.
 *
 * **Was sich ändert:**
 *
 *  - **Das Blatt statt der weiteren Versammlung** (`MEHRERE_SAEUMIGE`, Anwendung und Website): die Folge der Frist auf
 *    dem Blatt, gemessen an allen, die mitstimmen dürfen, nicht an jedem Blatt (Codeprüfung c3c, N2; Fachfrage
 *    C3E-F-1-1); die Einladungsfrist des Reglements, eine eigene für ausserordentliche Versammlungen nur, wenn es sie
 *    nennt (C3E-F-3-1); die Posttage (C3C-R6-F-2); im dringenden Fall holt die angesetzte Versammlung die Ermächtigung
 *    nach (C3C-R5-F-1, C3E-F-4-1); was mit dem Blatt geschieht, wenn die Versammlung vor seinem Ende entscheidet
 *    (Laien C3C-R6-L-3; C3E-F-2-1, F-2-3); die Vollmacht in der Einladung neutral (C3C-R7-L-1, C3E-F-2-2); die Anhörung im
 *    Massstab für «dringend» (Laien C3C-R2-L-3).
 *  - **Die Bestätigung bei laufender Frist des Gerichts** (`MEHRERE_SAEUMIGE_VOTUM`, nur Anwendung): ans Ende des
 *    Absatzes (Laien C3C-R8-L-2), gleich statt «danach», wer die Frist erfährt, die Folge nach ZPO Art. 132 Abs. 1 und
 *    263, das andere Ergebnis im Protokoll (Laien C3C-R8-L-1, L-3; C3E-F-5-1 bis F-5-4).
 *  - **Wer die Anwältin beauftragt und bezahlt** (`RAT_BEI`; Laien C3C-L-10; C3E-F-7).
 *  - **«Erstreckung» statt «Verlängerung»** für dieselbe Sache nach ZPO Art. 144 Abs. 2 (`VERLAENGERN`; Codeprüfung
 *    c3c, H5; C3E-F-6).
 *  - **Die Vollmacht an die Partnerin nur, wenn das Reglement die Vertretung durch sie zulässt** (`PARTNER_VOLLMACHT`;
 *    Fach C3C-R2-F-4; C3E-F-8); auf der Website der Rat «in jeder Einladung mit einem solchen Prozess», auch zur Abwehr
 *    seiner Anfechtungsklage (Laien C3C-R8-L-4; C3E-F-9).
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-27-votum-c3e-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-27-votum-c3e-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import {
	REGELWERK_2026_12_13,
	MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER,
	MEHRERE_SAEUMIGE_VOTUM as MEHRERE_SAEUMIGE_VOTUM_VORHER,
	RAT_BEI as RAT_BEI_VORHER,
	VERLAENGERN as VERLAENGERN_VORHER,
	PARTNER_VOLLMACHT as PARTNER_VOLLMACHT_VORHER,
	PARTNER_RAT_WEBSITE as PARTNER_RAT_WEBSITE_VORHER,
	PARTNER_WEBSITE as PARTNER_WEBSITE_VORHER,
	VOLLMACHT_AN_IHN as VOLLMACHT_AN_IHN_VORHER,
	VOLLMACHT_AN_IHN_WEBSITE as VOLLMACHT_AN_IHN_WEBSITE_VORHER,
	VOR_K as VOR_K_VORHER,
	nachDieserFassung as nachDerVorfassung
} from './quorum-2026-12-13';

const VOR = REGELWERK_2026_12_13;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-14: ${text}`);
}

/** Ersetzt `alt` genau einmal in `text`, sonst bricht das Laden ab. */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`${wo}: «${alt.slice(0, 50)}…» steht ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Das Blatt statt der weiteren Versammlung ────────────────────────────────

const FRIST_VORHER =
	'aber nicht vor Ablauf der Einladungsfrist Ihres Reglements, ab Erhalt gerechnet. Nennt es keine, lassen Sie in ' +
	'der Regel mindestens zehn Tage (Rz. 26, 27 ad Art. 712n).';
/**
 * Fach C3C-R4-F-2; Fachfrage C3E-F-3-1 (mittel): Die eigene Frist für ausserordentliche Versammlungen ist eine
 * Möglichkeit des Reglements, keine Regel (Rz. 29 ad Art. 712n); nennt es nur eine, gilt sie auch hier (Rz. 68: drei
 * Tage zu wenig machen anfechtbar).
 */
const FRIST =
	'aber nicht vor Ablauf der Einladungsfrist Ihres Reglements, ab Erhalt gerechnet. Nennt es für ausserordentliche ' +
	'Versammlungen eine eigene, gilt diese; nennt es gar keine, lassen Sie in der Regel mindestens zehn Tage ' +
	// Fach C3C-R6-F-2; C3E-F-3-2: eingehalten ist die Frist nur, wenn alle die Einladung in ihr erhalten haben (Rz. 30,
	// 42 ad Art. 712n); belegen muss es, wer einlädt (Folgerung aus Rz. 42a). Runde 1 (Laien C3E-R1-L-3): wie man es
	// belegt, für jede Versammlung, nicht nur am ersten Tag; das Einschreiben als Praxis der Verwaltung (C3E-F-3-2).
	'(Rz. 26, 27, 29 ad Art. 712n). Rechnen Sie die Frist vom spätesten Erhalt an, mit einigen Tagen für die Post, und ' +
	'so, dass Sie den Erhalt belegen können (Rz. 30, 42, 42a ad Art. 712n). Das gelingt etwa mit einem Versand, dessen ' +
	'Zustellung in den Briefkasten erfasst wird; ein Einschreiben holt, wer nicht zu Hause ist, oft erst Tage später ab. ' +
	// Runde 2 (Fach C3E-R2-F-1): das Reglement kann die Form zwingend bestimmen (Rz. 23, 24 ad Art. 712n); die Abholfrist
	// nach Rz. 41 ad Art. 712c (ZPO Art. 138 Abs. 3 Bst. a).
	'Schreibt Ihr Reglement für die Einladung eine Form vor, etwa das Einschreiben, halten Sie sie ein (Rz. 23, 24 ad ' +
	// Runde 3 (Fach C3E-R3-F-1): an die Versandart gebunden, nicht an das Reglement; Laien C3E-R3-L-3: der zweite
	// Versand belegt, verkürzt aber nicht (sichere Seite, Rz. 30 ad Art. 712n mit Rz. 41 ad Art. 712c).
	// Runde 4 (Fach C3E-R4-F-1): als Rat, nicht als Rechtslage (ohne Vorschrift liefe die Frist ab dem ersten Erhalt).
	'Art. 712n). Rechnen Sie bei einem Einschreiben für die Abholung sieben Tage dazu. Schicken Sie die Einladung dann ' +
	'zusätzlich so, dass die Zustellung erfasst wird; das belegt den Erhalt, die sieben Tage rechnen Sie trotzdem dazu.';

const DRINGEND_VORHER =
	'auch vor dem Ende des Blatts. Kommt auch das zu spät und unterschreiben nicht alle, ist der Fall dringend ' +
	'(Rz. 78 ad Art. 712t); was dann gilt, steht weiter unten. Unterschreiben alle, die mitstimmen dürfen, sagen Sie ' +
	'sie wieder ab. Schreiben Sie in die Einladung, dass eine Unterschrift auf dem Blatt an der Versammlung nicht als ' +
	'Stimme zählt. Wer zustimmt und nicht kommen kann, gibt für die Versammlung eine Vollmacht. ';
const DRINGEND =
	// Runde 2 (Fach C3E-R2-F-3): derselbe Massstab wie die Klausel auf dem Blatt.
	'auch vor dem Ende des Blatts. Kommt auch das zu spät und das Blatt nicht vollständig zurück, ist der Fall dringend ' +
	// Fach C3C-R5-F-1; C3E-F-4-1: kein «klagt» als Regel (Rz. 77: nicht auf die Kulanz des Gerichts spekulieren); der
	// Rat zum Traktandum nur, wenn die Versammlung schon beim Einladen zu spät für die Klage liegt (Laien C3E-R1-L-9).
	'(Rz. 78 ad Art. 712t). Klagt die Bewirtschaftung dann vorher, holt die angesetzte Versammlung die Ermächtigung ' +
	// Runde 2 (Laien zu C3E-R1-L-9): «sie» war unklar.
	'nach (Rz. 77, 79 ad Art. 712t). Steht schon beim Einladen fest, dass die Versammlung nach Ablauf der Frist für die Klage ' +
	'liegt, nennen Sie im Traktandum auch die Genehmigung einer dann schon eingereichten Klage. Was ' +
	// Runde 1 (Fach C3E-R1-F-1): es zählt der Eingang, nicht die Unterschrift (Rz. 128 ad Art. 712m).
	'sonst gilt, steht weiter unten. Kommen die Blätter aller, die mitstimmen dürfen, rechtzeitig unterschrieben ' +
	// Laien C3C-R6-L-3; Fach C3C-R6 (zwei Beschlussformen, Rz. 124, 125, 128 ad Art. 712m); C3E-F-2-1: ein vollständiges
	// Blatt hängt an keiner Zählung; Runde 1 (Laien C3E-R1-L-5, Fach R1-F-4): ohne Bedingung, die nur Votum prüfen kann.
	'zurück, sagen Sie die Versammlung wieder ab. Liegt sie vor dem Ende des Blatts, entscheidet sie, und das Blatt ' +
	'bleibt offen. Nimmt sie an, teilen Sie das allen mit. Kommt das Blatt bis zu seiner Frist doch vollständig zurück, ' +
	'gilt es zusätzlich und hängt an keiner Zählung. Ist die Annahme knapp oder umstritten, bitten Sie die Fehlenden ' +
	// C3E-F-2-3: nach einem Nein der Mischfall (Hauslinie Frage 38), mit der Grenze; Runde 1 (Laien C3E-R1-L-4).
	'deshalb, noch zu unterschreiben. Lehnt die Versammlung ab, gilt das Blatt nur, wenn bis zu seiner Frist doch die ' +
	'Blätter aller, die mitstimmen dürfen, unterschrieben zurückkommen. Hat jemand unterschrieben und an der Versammlung dagegen gestimmt, holen Sie ' +
	// Laien C3C-R7-L-1; C3E-F-2-2: neutral, die Einladung geht auch an den Säumigen (BGer 5A_198/2014 E. 5.3.4).
	'Rat ein, bevor sich die Bewirtschaftung auf das Blatt stützt. Schreiben Sie in die Einladung, dass eine ' +
	'Unterschrift auf dem Blatt an der Versammlung nicht als Stimme zählt und dass sich vertreten lassen kann, wer ' +
	'nicht kommen kann. Wem man die Vollmacht dafür nicht gibt, steht weiter unten. ';

const BLATT_FOLGE_STELLE = 'am besten für diesen Antrag (Rz. 22 ad Art. 712o). ';
/**
 * Codeprüfung c3c, N2; Fachfrage C3E-F-1-1 (mittel): Die Folge gehört auf das Blatt (Rz. 128 ad Art. 712m; C3B3-F-1-1),
 * aber nicht «jedes Blatt»: Der Säumige und seine Angehörigen bekommen eines und unterschreiben nicht (Rz. 125 ad
 * Art. 712m, Rz. 74 ad Art. 712t). Scheitert es, entscheidet die angesetzte Versammlung (Rz. 125); ein neues Blatt wie
 * an den sechs Karten braucht es deshalb nicht.
 */
const BLATT_FOLGE =
	// Runde 1 (Fach C3E-R1-F-1, mittel): der Eingang zählt, und wo, wie an den sechs Karten (`BLATT`, Fassung 2026-12-09).
	// Runde 2 (Laien C3E-R2-L-1, mittel): «ohne sie» und «die Person auf dem Blatt» (der Säumige?) waren unklar.
	'Schreiben Sie auf das Blatt, bis wann es unterschrieben eingegangen sein muss und wo: bei der Bewirtschaftung oder, ' +
	// Runde 3 (Fach C3E-R3-F-2): die Person ist zugleich der Beleg des Eingangs (Rz. 128 ad Art. 712m).
	// Runde 4 (Laien C3E-R4-L-1): der Vermerk gilt für jede Stelle, auch die Bewirtschaftung.
	'gibt es keine, bei einer Person, die Sie auf dem Blatt nennen. Das ist nicht der Säumige und keiner seiner ' +
	'Angehörigen. Wer die Blätter entgegennimmt, hält auf jedem den Tag des Eingangs fest. Ist bis dahin nicht von allen, die über diese Klage mitstimmen dürfen, ' +
	'ein unterschriebenes Blatt eingegangen, ist die Ermächtigung auf diesem Weg nicht erteilt. Auch das gehört auf das ' +
	// Runde 1 (Laien C3E-R1-L-6): die Frist des Blatts, nicht die des Gerichts; Fach R1-F-3: «nicht verlängern» ist
	// Folgerung (C3B3-F-1-2), die Klammer trägt nur die Versammlung.
	'Blatt (Rz. 128 ad Art. 712m). Die Frist des Blatts lässt sich nicht verlängern. Kommt es nicht ' +
	'vollständig zurück, entscheidet die Versammlung (Rz. 125 ad Art. 712m). ';

const NICHT_DRINGEND_VORHER = 'oder ein Blatt aller, die mitstimmen dürfen, noch rechtzeitig käme (Rz. 78 ad Art. 712t).';
/** Laien C3C-R2-L-3; C3E-F-4 (2): eingeholt werden kann das Blatt nur mit der Anhörung zuerst (Rz. 78 misst daran). */
const NICHT_DRINGEND = `${NICHT_DRINGEND_VORHER} Beim Blatt zählt dazu die Zeit für die Anhörung des Säumigen davor.`;

/** Runde 1 (Laien C3E-R1-L-11): die erste «Erstreckung» der Karte steht hier, nicht im Hinweis; dort erklärt. */
const ERSTRECKUNG_ERSTE = [
	'144 Abs. 2; Rz. 79 ad Art. 712t). ',
	'144 Abs. 2; Rz. 79 ad Art. 712t). Erstrecken heisst, das Gericht verlängert die Frist. '
] as const;

const KOSTEN_VORHER =
	'Kommt die Ermächtigung nicht innert der Frist, die es dafür setzt, können die Kosten an der Bewirtschaftung hängen ' +
	'bleiben (Rz. 79 ad Art. 712t).';
/** Codeprüfung c3e, N4: dieselbe Folge wie bei der Bestätigung und im Hinweis zum einfachen Mehr (ZPO Art. 132 Abs. 1). */
const KOSTEN =
	'Kommt die Ermächtigung nicht innert der Frist, die es dafür setzt, gilt die Klage als nicht eingereicht (ZPO ' +
	'Art. 132 Abs. 1). Die Kosten können dann an der Bewirtschaftung hängen bleiben (Rz. 79 ad Art. 712t). Die Frist ' +
	// Runde 5 (Laien C3E-R5-L-2): wie bei der Bestätigung (C3E-F-5-4).
	'erfährt die Bewirtschaftung; bitten Sie sie, Ihnen die Frist sofort zu sagen.';

export const MEHRERE_SAEUMIGE = einmal(
	einmal(
	einmal(
		einmal(
			einmal(
				einmal(
					einmal(MEHRERE_SAEUMIGE_VORHER, ERSTRECKUNG_ERSTE[0], ERSTRECKUNG_ERSTE[1], '«MEHRERE_SAEUMIGE», Erstreckung'),
					// Hinter den neuen Sätzen zum Erhalt zeigte «sie» nicht mehr auf die Versammlung.
					' Wäre sie so zu spät für die Klage,',
					' Wäre die Versammlung so zu spät für die Klage,',
					'«MEHRERE_SAEUMIGE», Bezug'
				),
				FRIST_VORHER,
				FRIST,
				'«MEHRERE_SAEUMIGE», Einladungsfrist'
			),
			DRINGEND_VORHER,
			DRINGEND,
			'«MEHRERE_SAEUMIGE», dringender Fall'
		),
		BLATT_FOLGE_STELLE,
		BLATT_FOLGE_STELLE + BLATT_FOLGE,
		'«MEHRERE_SAEUMIGE», Folge auf dem Blatt'
	),
	NICHT_DRINGEND_VORHER,
	NICHT_DRINGEND,
	'«MEHRERE_SAEUMIGE», nicht dringend'
	),
	KOSTEN_VORHER,
	KOSTEN,
	'«MEHRERE_SAEUMIGE», Kosten'
);

// ── Die Bestätigung, nur in der Anwendung ───────────────────────────────────

const BESTAETIGUNG_VORHER =
	'oder mit einem Blatt aller, die mitstimmen dürfen. Für das Blatt gilt, was oben dazu steht, mit der Anhörung ' +
	'zuerst. Läuft schon die Frist, die das Gericht bei der vorläufigen Eintragung des Pfandrechts für die Klage ' +
	'gesetzt hat, und fehlt die Bestätigung noch, klagt die Bewirtschaftung. Sie reicht die Klage einige Tage vor ' +
	'Ablauf der Frist ein, gestützt auf den verkündeten Beschluss und am besten auf anwaltlichen Rat (Rz. 76 ad ' +
	'Art. 712t). Die Bestätigung holen Sie danach trotzdem ein. Kommt sie nicht innert der Frist, die das Gericht dafür ' +
	'setzt, können die Kosten an der Bewirtschaftung hängen bleiben (Rz. 79 ad Art. 712t). Lehnt eine weitere ' +
	'Versammlung die Bestätigung ab, entscheidet die Bewirtschaftung nur auf Rat, ob sie klagt oder die Klage ' +
	'weiterführt. ';
/**
 * Runde 1 (Laien C3E-R1-L-1, mittel): der Verweis nennt auch die Ausnahme, sonst wartet die Bewirtschaftung.
 * Codeprüfung c3e, M2: nicht «am Ende dieses Absatzes», dahinter folgen in der Begründung noch die Sätze zum
 * dringenden Fall, die für eine Frist des Gerichts die Erstreckung nennen.
 */
const BESTAETIGUNG_VERWEIS =
	'oder mit einem Blatt aller, die mitstimmen dürfen. Wie, und was gilt, wenn schon eine Frist des Gerichts läuft, ' +
	'steht weiter unten, hinter den Schritten im Saal. ';
/** Laien C3C-R8-L-2: Die Sätze standen vor den Schritten im Saal, die man dahinter überlas; jetzt dahinter. */
const BESTAETIGUNG =
	'Zur Bestätigung, wenn die Annahme an der Zählweise hängt: Für das Blatt gilt, was oben dazu steht, mit der ' +
	// C3E-F-2-1: ein Blatt, das schon läuft, ist der schnellere Weg.
	'Anhörung zuerst. Läuft es schon, genügt es, wenn es vollständig zurückkommt. Läuft schon die Frist, die das ' +
	'Gericht bei der vorläufigen Eintragung des Pfandrechts für die Klage gesetzt hat, und fehlt die Bestätigung noch, ' +
	'klagt die Bewirtschaftung trotzdem. Sie reicht die Klage einige Tage vor Ablauf der Frist ein, gestützt auf den ' +
	// Laien C3C-R8-L-3; C3E-F-5-2: Die Klage trägt (Rz. 76, 207 ad Art. 712m), ob die Ermächtigung gilt, ist offen
	// (BGE 134 III 481 E. 3.9 gegen Rz. 209 ad Art. 712m; Hauslinie Frage 83).
	'verkündeten Beschluss und am besten auf anwaltlichen Rat (Rz. 76 ad Art. 712t). Das gilt auch, wenn das Protokoll ' +
	'das andere Ergebnis nennt. Ob das Gericht die Ermächtigung dann gelten lässt, ist nicht geklärt; leiten Sie die Bestätigung ' +
	// Laien C3C-R8-L-1: «danach» las sich als «erst nach der Klage»; C3E-F-5-4: zugestellt wird an die Vertretung (ZPO
	// Art. 136, 137), die Weitergabe ist Rat.
	// Runde 1 (Laien C3E-R1-L-7): «gleich» geht in einer engen Frist nicht, gemeint ist anstossen.
	'deshalb sofort ein, nicht erst nach der Klage. Setzt das Gericht dafür eine Frist, erfährt sie die ' +
	'Bewirtschaftung; bitten Sie sie, Ihnen die Frist sofort zu sagen. Kommt die Bestätigung nicht innert dieser Frist, ' +
	// C3E-F-5-3: ZPO Art. 132 Abs. 1, mit Art. 263 (Folgerung); C3E-F-5-1: der Satz zur abgelehnten Bestätigung bleibt.
	'gilt die Klage als nicht eingereicht (ZPO Art. 132 Abs. 1). Dann fällt auch die vorläufige Eintragung dahin, und ' +
	'die Kosten können an der Bewirtschaftung hängen bleiben (Rz. 79 ad Art. 712t). Lehnt eine weitere Versammlung die ' +
	'Bestätigung ab, entscheidet die Bewirtschaftung nur auf Rat, ob sie klagt oder die Klage weiterführt.';

const SCHLUSS_VOTUM = 'dass die Klagen einzeln neu angekündigt werden.';
export const MEHRERE_SAEUMIGE_VOTUM = einmal(
	einmal(MEHRERE_SAEUMIGE_VOTUM_VORHER, BESTAETIGUNG_VORHER, BESTAETIGUNG_VERWEIS, '«MEHRERE_SAEUMIGE_VOTUM», Bestätigung'),
	SCHLUSS_VOTUM,
	`${SCHLUSS_VOTUM} ${BESTAETIGUNG}`,
	'«MEHRERE_SAEUMIGE_VOTUM», Schluss'
);
if (!MEHRERE_SAEUMIGE_VOTUM.endsWith(BESTAETIGUNG)) fehler('«MEHRERE_SAEUMIGE_VOTUM» endet nicht mit der Bestätigung.');

// ── Rat, Erstreckung, Partnerin ─────────────────────────────────────────────

/**
 * Laien C3C-L-10; Fachfrage C3E-F-7: Den Rat gibt die Bewirtschaftung in Auftrag (Art. 712s Abs. 1; Rz. 27 ad
 * Art. 712t, «finanzielle Zuständigkeit»); Kosten der Verwaltung (Art. 712h Abs. 2 Ziff. 2; Rz. 13 ad Art. 712h, F-7-1).
 * Ohne Bewirtschaftung braucht ein Eigentümer eine Grundlage (Rz. 23, 26 ad Art. 712t).
 */
export const RAT_BEI =
	// Runde 1 (Laien C3E-R1-L-8): «Ausgabenbefugnis» erklärt; Fach R1, Stelle 3: «zum Prozess», auch zur Abwehr.
	// Runde 2 (Fach C3E-R2-F-2): die Grenze kann auch aus Reglement oder Beschluss kommen (Rz. 40 ad Art. 712s).
	`${RAT_BEI_VORHER} Den Auftrag gibt am besten die Bewirtschaftung, im Rahmen dessen, was sie ohne Beschluss ausgeben ` +
	'darf; das steht meist in ihrem Vertrag. Die Kosten trägt die Gemeinschaft als Kosten der Verwaltung (ZGB Art. 712h Abs. 2 ' +
	'Ziff. 2). Gibt es keine Bewirtschaftung, gibt ihn, wer zum Prozess ermächtigt ist; sonst klären Sie vor der ' +
	'Versammlung, wer ihn geben darf.';

/**
 * Codeprüfung c3c, H5; Fachfrage C3E-F-6: das Wort des Gesetzes (ZPO Art. 144 Abs. 2), an der ersten Stelle erklärt.
 * Als Teilsätze, weil die Website den Satz mit «an den Stimmen der Partnerin» trägt (`PARTNER_WEBSITE`).
 */
const ERSTRECKUNG_TEILE: readonly (readonly [string, string])[] = [
	['eine Verlängerung der Frist beantragt, bis', 'eine Erstreckung der Frist beantragt, also eine Verlängerung, bis'],
	['Ob das Gericht die Frist verlängert, entscheidet es.', 'Ob das Gericht die Frist erstreckt, entscheidet es (ZPO Art. 144 Abs. 2).']
];
/** Fach C3C-R2-F-4; Fachfrage C3E-F-8: Art. 68 ist das eine, ob sie vertreten darf, sagt das Reglement (Rz. 28 bis 31 ad Art. 712m). */
const VOLLMACHT_TEIL = [
	'lassen Sie sie damit stimmen, auch wenn sie selbst nicht Eigentümerin ist, und rechnen Sie die Proben wie oben.',
	// Runde 1 (Fach C3E-R1-F-2, Laien C3E-R1-L-2): frei, solange das Reglement sie nicht einschränkt (Rz. 26, 28).
	'lassen Sie sie damit stimmen, auch wenn sie selbst nicht Eigentümerin ist, sofern Ihr Reglement die Vertretung ' +
		'durch sie nicht ausschliesst. Rechnen Sie dann die Proben wie oben.'
] as const;
const TEILE = [...ERSTRECKUNG_TEILE, VOLLMACHT_TEIL];

export const VERLAENGERN = ERSTRECKUNG_TEILE.reduce((t, [alt, neu]) => einmal(t, alt, neu, '«VERLAENGERN»'), VERLAENGERN_VORHER);
export const PARTNER_VOLLMACHT = einmal(PARTNER_VOLLMACHT_VORHER, VOLLMACHT_TEIL[0], VOLLMACHT_TEIL[1], '«PARTNER_VOLLMACHT»');

/**
 * Codeprüfung c3e, N3: Der Rat zur Partnerin gilt seit dieser Fassung für jeden solchen Prozess (Fachfrage C3E-F-9,
 * ZGB Art. 68 «Rechtsstreit»); derselbe Grund trägt den Rat für Ehegatten und Verwandte.
 */
const TRAKTANDUM_TEIL = [
	'in der Einladung beim Traktandum zur Klage,',
	'in der Einladung beim Traktandum zu einem solchen Prozess,'
] as const;
export const VOLLMACHT_AN_IHN = einmal(VOLLMACHT_AN_IHN_VORHER, TRAKTANDUM_TEIL[0], TRAKTANDUM_TEIL[1], '«VOLLMACHT_AN_IHN»');
export const VOLLMACHT_AN_IHN_WEBSITE = einmal(
	VOLLMACHT_AN_IHN_WEBSITE_VORHER,
	TRAKTANDUM_TEIL[0],
	TRAKTANDUM_TEIL[1],
	'«VOLLMACHT_AN_IHN_WEBSITE»'
);

// ── Das Regelwerk ───────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, 1],
	[MEHRERE_SAEUMIGE_VOTUM_VORHER, MEHRERE_SAEUMIGE_VOTUM, 1],
	[RAT_BEI_VORHER, RAT_BEI, 1],
	[VERLAENGERN_VORHER, VERLAENGERN, 1],
	[PARTNER_VOLLMACHT_VORHER, PARTNER_VOLLMACHT, 1],
	[VOLLMACHT_AN_IHN_VORHER, VOLLMACHT_AN_IHN, 1]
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
 * Ein Wortlaut der Fassungen bis 2026-12-13, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Website ─────────────────────────────────────────────────────────────────

/** Laien C3C-R8-L-4; Fachfrage C3E-F-9: auch zur Abwehr seiner Anfechtungsklage (ZGB Art. 68 «Rechtsstreit»). */
export const PARTNER_RAT_WEBSITE = einmal(
	PARTNER_RAT_WEBSITE_VORHER,
	'in jeder Einladung mit einer solchen Klage,',
	'in jeder Einladung mit einem solchen Prozess,',
	'«PARTNER_RAT_WEBSITE»'
);

/** Die Sätze zur eingetragenen Partnerin auf der Website: wie in der Fassung 2026-12-13, mit Rat, Erstreckung und Vollmacht dieser Fassung. */
export const PARTNER_WEBSITE = (() => {
	let t = einmal(PARTNER_WEBSITE_VORHER, PARTNER_RAT_WEBSITE_VORHER, PARTNER_RAT_WEBSITE, '«PARTNER_WEBSITE», Rat');
	t = einmal(t, RAT_BEI_VORHER, RAT_BEI, '«PARTNER_WEBSITE», Rat bei');
	for (const [alt, neu] of TEILE) t = einmal(t, alt, neu, `«PARTNER_WEBSITE», «${alt.slice(0, 30)}»`);
	return t;
})();

const ABSATZ = 'Bei ausstehenden Beiträgen';
const PROZESS_ID = 'k-prozessfuehrung';

/** Der Absatz der Website mit den mehreren Säumigen dieser Fassung; sonst wie in der Fassung 2026-12-13. */
export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) =>
		a.vorspann === ABSATZ ? { ...a, text: einmal(a.text, MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, `«${ABSATZ}»`) } : a
	)
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt die mehreren Säumigen nicht.');

export const REGELWERK_2026_12_14 = {
	...ersetzt,
	fassung: '2026-12-14',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-14 sagt das Blatt an der Prozessführung, wann die Ermächtigung auf diesem Weg nicht ' +
		'erteilt ist, und was gilt, wenn die Versammlung vor seinem Ende entscheidet; die Einladungsfrist ist die des ' +
		'Reglements, im dringenden Fall holt die angesetzte Versammlung die Ermächtigung nach. Die Bestätigung bei ' +
		'laufender Frist des Gerichts nennt die Folge nach ZPO Art. 132, der Rat, wer die Anwältin beauftragt, und die ' +
		'Frist heisst überall Erstreckung. Die eingetragene Partnerin stimmt mit einer Vollmacht, sofern das Reglement die ' +
		'Vertretung durch sie nicht ausschliesst; der Rat zur Vollmacht gilt für jedes Traktandum zu einem solchen Prozess.'
} satisfies Regelwerk;
