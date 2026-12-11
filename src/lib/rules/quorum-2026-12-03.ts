/**
 * Fassung 2026-12-03: der Kasten «Reglement» an den sechs Karten mit vereinbarter Ordnung (Nr 133), dazu
 * die Vollmacht für einen geänderten Antrag und das Traktandum auf der Website. Auftrag: Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, Block (b1) Nr 133, Stand `1fbde842`.
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-02 abgeleitet. Die Fassungen bis 2026-12-02 bleiben
 * unverändert; die Umstellung des Kastens liest `kastenEinmalAb` in `entscheidbaum.ts`. Kein Mehr, kein
 * Reglementsverhalten, keine Frage und keine Lesart ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Die sechs Rechtssätze** (`k-baulich-notwendig`, `k-baulich-nuetzlich`, `k-bewirtschaftung-erweitert`,
 *    `k-benutzungsweise`, `k-zweckbestimmung`, `k-verwaltung-wichtig`), je als Kern und Rest
 *    (`reglementskern`): Der Kern sagt, was das Reglement hier darf, und die Bedingung, einmal (bisher davor aus
 *    `vereinbartBedingung` und an drei Karten noch einmal im Rechtssatz); der Kasten stellt ihn vor das Tun. Der
 *    Rest trägt Streit, Belege, ob eine mit weniger beschlossene trotzdem gilt, und wie die Einführung angefochten
 *    wird, jetzt auch an der Zweckbestimmung (Laienprüfung A4, R6-L-5, R6-L-7, R3-L-2; Codeprüfung A4, N3;
 *    Laienprüfung NR133-L-1, Fachprüfung NR133-F-1). Ohne «Als Leitung vollziehen Sie …» und an den Karten zu
 *    Art. 647b Abs. 1 ohne «Erreicht er nur das mildere, halten Sie …»: Vollzug und Protokoll sagt der Kasten
 *    selbst, ohne Regel in der Wahl, unter einer Regel im Saal (`reglement.ts`, `saalUndVollzug`).
 *  - Die Gegenstimme zu Rz. 130 ad Art. 712a an allen sechs Karten als Stelle zur nützlichen Massnahme
 *    gekennzeichnet (NR133-F-2, L-7); an den Karten mit qualifiziertem Mehr, wann eine Bestimmung strenger ist
 *    (`ZAHL`, NR133-L-3); an `k-bewirtschaftung-erweitert` auch die Regel für wichtigere Verwaltungshandlungen im
 *    Allgemeinen (NR133-L-4) und was «vollziehen» bei einer Kompetenzerweiterung heisst (R7-L-9, NR133-L-9).
 *  - An `k-benutzungsweise` der Streit um Art. 647b Abs. 1 wie an `k-verwaltung-wichtig` (Pendenz «Aus A4»);
 *    an `k-baulich-notwendig` die Verschärfung nach herrschender Lehre, gegen Handschin/Wyttenbach S. 73
 *    (R2-F-9, NR133-F-3, F-4).
 *  - Am Weg der Einstimmigkeit und am Rat vor der Versammlung: Die Vollmacht deckt ausdrücklich auch einen an
 *    der Versammlung geänderten Antrag (R6-L-13: «auch in geänderter Fassung» liess offen, wessen Fassung).
 *  - Website: der Absatz «Bei ausstehenden Beiträgen» an `k-prozessfuehrung` mit «und nennen Sie darin Klage
 *    und Pfandrecht» wie die Anwendung seit 2026-12-02 (`VOR_K`, Fachprüfung F1-F-2); dort und in der Begründung
 *    der Anwendung je säumigen Eigentümer ein eigenes Traktandum (`MEHRERE_SAEUMIGE`, F1-L-4).
 *
 * Laien- und Fachprüfung je als eigener Agent: `quellen/pruefung/zu-pruefen-2026-11-24-votum-nr133*.md`,
 * Berichte `quellen/pruefung/berichte/2026-11-24-votum-nr133-{laien,fach}*.md`.
 */
import type { Ergebnisknoten, Regelwerk } from '#lib/domain/regelwerk.js';
import {
	REGELWERK_2026_12_02,
	TRAKTANDUM_ANWENDUNG,
	nachDieserFassung as nachDerVorfassung
} from './quorum-2026-12-02';
import { VOR_K as VOR_K_VORHER, TRAKTANDUM as TRAKTANDUM_WEBSITE_VORHER } from './quorum-2026-12-01';
import { PROZESS_ID } from './quorum-2026-11-26';

const VOR = REGELWERK_2026_12_02;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-03: ${text}`);
}

/** Ersetzt genau einmal, sonst bricht die Fassung ab (Muster `einmal` der Fassung 2026-12-01). */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`«${alt.slice(0, 50)}…» steht in ${wo} ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Die Bausteine der sechs Rechtssätze ─────────────────────────────────────
//
// Je Rechtssatz ein Kern (`reglementskern`): was das Reglement hier darf, und die Bedingung. Der Kasten stellt ihn
// vor das Tun; der Rest mit Streit, Belegen und Anfechtung folgt danach (Laienprüfung NR133-L-1: Wer bei den
// Klammern aufhört, las «Hinterlegen Sie …» nicht mehr). Wer den Rechtssatz anderswo zeigt, zeigt ihn ganz.

/**
 * Die Bedingung, einmal je Kasten. Inhalt wie `vereinbartBedingung` (Fachprüfung Runde 2, 07.10.2026, B1:
 * «aller», nicht nur der Anwesenden, Rz. 197 ad Art. 712m) und wie die Rechtssätze an
 * `k-bewirtschaftung-erweitert` und `k-verwaltung-wichtig` (Rz. 78 und 78a ad Art. 712g: Die Einstimmigkeit
 * nach Art. 712g Abs. 2 gilt auch, wenn der Beschluss das Reglement ändert). «Rechtmässig» statt «gilt»: Ob
 * eine mit weniger beschlossene trotzdem Bestand hat, sagt der Rest. In drei Sätzen, keiner über 180 Zeichen.
 */
export const BEDINGUNG =
	'Rechtmässig ist eine solche Bestimmung nur, wenn alle Eigentümer ihr zugestimmt haben, nicht nur die ' +
	'Anwesenden (ZGB Art. 712g Abs. 2; SVIT-Kommentar Rz. 78 und 78a ad Art. 712g). Oder sie steht im ' +
	'Begründungsakt, der Urkunde, mit der das Stockwerkeigentum errichtet wurde. Eine unklar gefasste gilt ' +
	'nicht (BGE 144 III 510 E. 2.2.4; Rz. 76 ad Art. 712g).';

/**
 * Dieselbe Bedingung an der Zweckbestimmung, nach Art. 648 Abs. 2, mit der Unterschrift aller. Im Wortlaut von
 * Rz. 8a ad Art. 712m («ein Protokoll, welches lediglich durch den Verwalter unterzeichnet ist»), wie
 * `quellen` Frage 62 seit dem 18.10.2026 (Fachprüfung NR133-F-8; vorher «ein Versammlungsprotokoll genügt meist
 * nicht»).
 */
export const BEDINGUNG_ZWECK =
	'Rechtmässig ist eine solche Ordnung nur, wenn alle Eigentümer ihr zugestimmt haben, nicht nur die ' +
	'Anwesenden (ZGB Art. 648 Abs. 2). Oder sie steht im Begründungsakt, der Urkunde, mit der das ' +
	'Stockwerkeigentum errichtet wurde. Die Zustimmung aller braucht hier in der Regel die Unterschrift aller. ' +
	'Ein Protokoll, das nur die Verwaltung unterschreibt, genügt in der Regel nicht (SVIT-Kommentar Rz. 8a ad ' +
	'Art. 712m). Eine unklar gefasste Ordnung gilt nicht (BGE 144 III 510 E. 2.2.4; Rz. 76 ad Art. 712g).';

/**
 * An den Karten mit qualifiziertem Mehr: wann eine Bestimmung strenger ist (Laienprüfung NR133-L-3). Der erste
 * Satz stand bisher nur an `k-bewirtschaftung-erweitert`; «zwei Drittel der Anwesenden» las die Laienprüfung an
 * `k-verwaltung-wichtig` als strenger und hinterlegte sie als «sicherer». Der zweite wie das Handbuch,
 * «Wenn im Saal eine strengere Bestimmung eingewendet wird» («sie verlangt nirgends weniger als das Gesetz»).
 */
export const ZAHL =
	'Auch eine höhere Zahl kann weniger verlangen als das Gesetz: «Zwei Drittel der Anwesenden» zählt nur Köpfe; ' +
	'das Gesetz verlangt dazu mehr als die Hälfte aller Wertquoten. Strenger als das Gesetz ist eine Bestimmung ' +
	// Runde 2 (NR133-R2-F-4, R2-L-2): Eine gemischte fiel weder unter «strenger» noch unter «milder».
	'nur, wenn sie in keiner Hinsicht weniger verlangt; eine, die in einer Hinsicht weniger verlangt, behandeln ' +
	'Sie wie eine mildere.';

/**
 * Ob eine mit weniger beschlossene trotzdem gilt, an allen sechs Karten mit der Gegenstimme (Fachprüfung
 * NR133-F-2: Der Rz.-130-Satz war an vier Karten die einzige Gegenstimme, Entscheid vom 07.10.2026, beide Seiten
 * zu zeigen), jetzt als Stelle zur nützlichen Massnahme gekennzeichnet und mit «derselbe Kommentar … in diesem
 * Fall» (Laienprüfung NR133-L-7: «dann» ohne Bezug, ein Kommentar für und gegen). Wortlaut der Fassung
 * 2026-10-16 (`TROTZDEM`), geteilt.
 */
export const TROTZDEM =
	'Ob eine mit weniger beschlossene Bestimmung nach Ablauf der Anfechtungsfrist trotzdem gilt, ist nicht ' +
	'geklärt. Dafür sprechen BGE 143 III 537 E. 4.2.4 (dort zur Berechnungsweise) und SVIT-Kommentar Rz. 206 f. ' +
	'ad Art. 712m. Dagegen wendet derselbe Kommentar bei einer nützlichen baulichen Massnahme in diesem Fall das ' +
	'Gesetz an (Rz. 130 ad Art. 712a).';

/**
 * Der Satz der Vorfassung mit Rz. 130, wie er an vier Karten stand; nur Anker gegen die Vorfassung, nicht
 * Oberflächentext dieser Fassung, deshalb aus Teilen (`check:texte` misst sonst den alten Satz mit).
 */
export const TROTZDEM_VORHER = [
	'Ob eine mit weniger beschlossene Bestimmung nach Ablauf der Anfechtungsfrist trotzdem gilt, ist nicht ',
	'geklärt: Dafür sprechen BGE 143 III 537 E. 4.2.4 (dort zur Berechnungsweise) und SVIT-Kommentar Rz. 206 f. ',
	'ad Art. 712m; bei der nützlichen Massnahme wendet der Kommentar dann das Gesetz an (Rz. 130 ad Art. 712a).'
].join('');

/**
 * Wie die Einführung angefochten wird (`ANFECHTUNG_EINFUEHRUNG` der Fassung 2026-10-30, geprüft in A4), ohne
 * die zwei Sätze zum Vollzug, die der Kasten selbst sagt (`VOLLZUG_VORHER`), mit «eine solche Bestimmung» statt
 * «sie» (nach dem Satz zur Erleichterung zeigte «sie» sonst dorthin) und der Fristbeginn als eigener Satz.
 */
export const ANFECHTUNG_EINFUEHRUNG =
	'Die Frist, den Beschluss anzufechten, mit dem eine solche Bestimmung eingeführt wurde, beträgt einen Monat ' +
	'seit Kenntnis. Für Abwesende ohne Vertretung läuft sie in der Regel ab Erhalt des Protokolls (Rz. 230 ad ' +
	'Art. 712m). Haben Sie bei der Einführung nicht zugestimmt, können Sie diesen Beschluss innert dieser ' +
	'Monatsfrist anfechten; ist sie abgelaufen, ist das in der Regel nicht mehr möglich. Angefochten wird beim ' +
	'Gericht, in der Regel zuerst mit einem Gesuch an die Schlichtungsbehörde. Ein Schreiben an die Verwaltung ' +
	'genügt nicht.';

/** Die zwei Sätze zum Vollzug am Ende der Vorfassung; der zweite lebt unter der Regel weiter (`EINFUEHRUNG_NOCH_ANFECHTBAR`). */
export const VOLLZUG_VORHER =
	'Als Leitung vollziehen Sie einen Beschluss, der auf der Bestimmung beruht, wo es nicht eilt, erst nach ' +
	'Ablauf seiner eigenen Anfechtungsfrist. Ist die Einführung noch anfechtbar, warten Sie auch deren Frist ab.';

/**
 * Der Streit um Art. 647b Abs. 1 mit Belegen, im Rest (wie an `k-verwaltung-wichtig` seit der Fassung
 * 2026-10-30); dass er besteht, sagt der Kern. Der erste Satz geteilt (über 180 Zeichen).
 */
export const STREIT_647B =
	'Erschwerung und Erleichterung hält der SVIT-Kommentar für zulässig (Rz. 35 ad Art. 712g, mit Meier-Hayoz ' +
	'und Zgraggen). Ebenso ZK-Wermelinger N 38 (nach Handschin/Wyttenbach Fn. 153); Handschin/Wyttenbach ' +
	'verneinen beides (S. 73). Erreicht ein Beschluss nur das mildere Mehr einer solchen Bestimmung, gilt er nach dem ' +
	'Kommentar; erreicht er auch das Mehr des Gesetzes, kommt es auf diesen Streit nicht an.';

/** Die Sätze der Vorfassung an den Karten zu Art. 647b Abs. 1; den Vollzug sagt der Kasten, den Protokollsatz auch (NR133-F-5). */
export const MILDERES_VORHER =
	'Erreicht er nur das mildere, halten Sie das im Protokoll fest und vollziehen Sie ihn, wo es nicht eilt, ' +
	'erst nach Ablauf der Anfechtungsfrist.';

// ── Die sechs Rechtssätze ───────────────────────────────────────────────────

export const NOTWENDIG_ID = 'k-baulich-notwendig';
export const NUETZLICH_ID = 'k-baulich-nuetzlich';
export const ERWEITERT_ID = 'k-bewirtschaftung-erweitert';
export const BENUTZUNG_ID = 'k-benutzungsweise';
export const ZWECK_ID = 'k-zweckbestimmung';
export const VERWALTUNG_ID = 'k-verwaltung-wichtig';

/**
 * Notwendige Massnahme. Die Verschärfung nach herrschender Lehre: Rz. 36 ad Art. 712g nennt dafür
 * Meier-Hayoz/Rey, Weber, Ch. Müller und Friedrich (Fachprüfung NR133-F-3: nicht als Einzelmeinung des
 * Kommentars); dagegen Handschin/Wyttenbach S. 73 (R2-F-9; NR133-F-4: S. 73, nicht 72 f.). Was aus dem Streit
 * folgt, sagt der letzte Satz des Absatzes (Laienprüfung NR133-L-6).
 */
// Runde 2 (NR133-R2-F-1): «nach herrschender Lehre» nur für «nicht bis zur Einstimmigkeit» (Rz. 125 ad Art. 712a);
// die Verschärfung tragen der Kommentar und weitere Autoren (Rz. 36 ad Art. 712g), der Streit steht im Kern.
export const KERN_NOTWENDIG =
	'Ihr Reglement darf das Mehr hier nach dem SVIT-Kommentar und weiteren Autoren verschärfen, nach herrschender ' +
	'Lehre aber nicht bis zur Einstimmigkeit. Handschin/Wyttenbach halten jede Verschärfung für unzulässig. Ob es ' +
	`das Mehr erleichtern darf, ist umstritten. ${BEDINGUNG}`;
export const REST_NOTWENDIG =
	'Den Anspruch jedes Eigentümers auf das Gericht und auf dringliche Massnahmen lässt jede Bestimmung unberührt ' +
	'(Art. 647 Abs. 2; Rz. 36 ad Art. 712g, Rz. 125 ad Art. 712a). Die Verschärfung lassen der ' +
	'SVIT-Kommentar und die dort genannten Autoren zu (Rz. 36 ad Art. 712g). Handschin/Wyttenbach lehnen sie ab, ' +
	'weil sie die Handlungsfähigkeit der Gemeinschaft beeinträchtige (S. 73). Darauf kommt es an, ' +
	'wenn ein Antrag das Gesetz erreicht, aber an einer strengeren Bestimmung scheitert. Die Erleichterung hält ' +
	'der SVIT-Kommentar für zulässig, solange nicht eine kleine Minderheit genügt (dieselben Stellen). ' +
	`${TROTZDEM} Bei einer Erleichterung ist die Geltung noch unsicherer, weil schon ihre Zulässigkeit umstritten ` +
	`ist. ${ANFECHTUNG_EINFUEHRUNG}`;

export const KERN_NUETZLICH =
	'Ihr Reglement darf das qualifizierte Mehr hier verschärfen, nach dem Kommentar aber nicht bis zur ' +
	'Einstimmigkeit. Nach dem ' +
	`SVIT-Kommentar darf es auch bis zum einfachen Mehr erleichtern; das ist umstritten. ${ZAHL} ${BEDINGUNG}`;
export const REST_NUETZLICH =
	'Einstimmigkeit darf es nach dem Kommentar nicht verlangen (Rz. 37 ad Art. 712g, Rz. 130 ad Art. 712a; anders ' +
	'LGVE 2011 I Nr. 10). Trotz jeder Bestimmung braucht es die Zustimmung dessen, dem der Gebrauch erheblich und ' +
	'dauernd erschwert wird. Ebenso gilt der Schutz vor unzumutbaren Kosten (Art. 647d Abs. 2 und 3; Rz. 53 ad ' +
	'Art. 712g). ' +
	`${TROTZDEM} ${ANFECHTUNG_EINFUEHRUNG}`;

/**
 * Erweiterte Kompetenzen. Die Regel für Organe und Wahlen im Kern (R3-L-2), und eine allgemeine Regel für
 * wichtigere Verwaltungshandlungen ebenso (Laienprüfung NR133-L-4; Rz. 76 ad Art. 712g, Rz. 194 ad Art. 712m:
 * eine Abweichung muss klar formuliert sein; die Anwendung wendet ohnehin nur eine fallgenau hinterlegte an,
 * `regelNurFallgenau`). Was «vollziehen» hier heisst und wer es der Bewirtschaftung sagt, am Ende (R7-L-9,
 * NR133-L-9).
 */
export const KERN_ERWEITERT =
	'Ihr Reglement kann für erweiterte Kompetenzen der Bewirtschaftung ein anderes Mehr vorsehen; ob sich dieses ' +
	'Mehr überhaupt ändern lässt, ist umstritten. Eine Regel für die Organe oder für Wahlen sagt, wie gewählt ' +
	'wird, nicht, welche Befugnisse ein Organ erhält; sie gilt hier im Zweifel nicht. Auch eine Regel für ' +
	'wichtigere Verwaltungshandlungen im Allgemeinen gilt hier nur, wenn sie klar auch diese Erweiterung meint. ' +
	`Hinterlegen Sie eine solche Regel nur dann für genau diesen Fall. ${ZAHL} ${BEDINGUNG}`;
export const VOLLZUG_ERWEITERT =
	'Einen Beschluss über erweiterte Kompetenzen vollziehen heisst: Die Bewirtschaftung nimmt sie wahr. Wo ' +
	// Runde 2 (NR133-R2-F-5): kein festes Datum mit dem Protokoll, die Frist der Abwesenden beginnt erst mit dem
	// Erhalt, und danach kann Post kommen.
	// «Votum» statt «dieser Kasten» (Codeprüfung Nr 133, N2): In der Lage der Regel für die ganze Geschäftsart rät der
	// Kasten selbst nicht zu warten.
	'Votum rät, mit dem Vollzug zu warten, nimmt sie sie bis dahin nicht wahr. Sagen Sie ihr, dass sie ' +
	'erst auf Ihre Bestätigung hin beginnt, und bestätigen Sie, wenn die Wartezeit vorbei ist.';
export const REST_ERWEITERT =
	'Dass eine Regel für Organe, Wahlen oder wichtigere Verwaltungshandlungen klar gefasst sein muss, steht in ' +
	'Rz. 76 ad Art. 712g und Rz. 194 ad Art. 712m (BGer 5A_865/2011 E. 3.2). ' +
	`${STREIT_647B} ${TROTZDEM} ${ANFECHTUNG_EINFUEHRUNG} ${VOLLZUG_ERWEITERT}`;

export const KERN_BENUTZUNG =
	'Ihr Reglement darf das Mehr für die Änderung der Benutzungsweise nach dem SVIT-Kommentar erschweren oder ' +
	'erleichtern, solange es nicht missbräuchlich ist (Rz. 35 ad Art. 712g). Ob sich dieses Mehr überhaupt ändern ' +
	'lässt, ist aber umstritten. ' +
	`${ZAHL} ${BEDINGUNG}`;
export const REST_BENUTZUNG =
	'Eine generelle Einstimmigkeit hält der Kommentar in der Regel für missbräuchlich (Rz. 196 ad Art. 712m). Eine erhebliche Einschränkung des Sonderrechts braucht weiter die Zustimmung aller ' +
	'oder des Betroffenen (Rz. 79 ad Art. 712a; BGer 5A_352/2012 E. 4.3.2 f.). Für eine Änderung der ' +
	`Zweckbestimmung gilt diese Bestimmung nicht. ${STREIT_647B} ${TROTZDEM} ${ANFECHTUNG_EINFUEHRUNG}`;

/** Zweckbestimmung, mit der Anfechtung der Einführung wie an den anderen Karten (Fachprüfung NR133-F-1, Laien L-8). */
export const KERN_ZWECK =
	'Ihr Reglement darf für die Änderung der Zweckbestimmung ein anderes Mehr vorsehen (SVIT-Kommentar Rz. 40b ad ' +
	`Art. 712g). ${BEDINGUNG_ZWECK}`;
export const REST_ZWECK =
	'Wie weit es erleichtern darf, sagt das Gesetz nicht (Rz. 150f ad Art. 712a). Eine erhebliche Einschränkung des Sonderrechts braucht weiter die Zustimmung der Betroffenen. ' +
	`${TROTZDEM} ${ANFECHTUNG_EINFUEHRUNG}`;

export const KERN_VERWALTUNG =
	'Ihr Reglement darf das Mehr für wichtigere Verwaltungshandlungen nach dem SVIT-Kommentar erschweren oder ' +
	'erleichtern. Missbräuchlich darf die Bestimmung nicht sein (Rz. 35 ad Art. 712g, Rz. 111 ad Art. 712a). Ob sich dieses ' +
	'Mehr überhaupt ändern lässt, ist aber umstritten. ' +
	`${ZAHL} ${BEDINGUNG}`;
export const REST_VERWALTUNG =
	'Eine generelle Einstimmigkeit hält der Kommentar in der Regel für missbräuchlich (Rz. 196 ad Art. 712m). Für notwendige bauliche Massnahmen gilt nicht diese Karte, ' +
	`sondern ihre eigene (Art. 647b Abs. 2, Art. 647c). ${STREIT_647B} ${TROTZDEM} ${ANFECHTUNG_EINFUEHRUNG}`;

/** Kern und Rest je Karte; der Rechtssatz ist beides, mit einem Leerzeichen dazwischen. */
export const KERNE: Readonly<Record<string, readonly [string, string]>> = {
	[NOTWENDIG_ID]: [KERN_NOTWENDIG, REST_NOTWENDIG],
	[NUETZLICH_ID]: [KERN_NUETZLICH, REST_NUETZLICH],
	[ERWEITERT_ID]: [KERN_ERWEITERT, REST_ERWEITERT],
	[BENUTZUNG_ID]: [KERN_BENUTZUNG, REST_BENUTZUNG],
	[ZWECK_ID]: [KERN_ZWECK, REST_ZWECK],
	[VERWALTUNG_ID]: [KERN_VERWALTUNG, REST_VERWALTUNG]
};

/** Die neuen Rechtssätze, je Karte. */
export const RECHTSSAETZE: Readonly<Record<string, string>> = Object.fromEntries(
	Object.entries(KERNE).map(([id, [kern, rest]]) => [id, `${kern} ${rest}`])
);

/**
 * Was jeder alte Rechtssatz enthalten muss, damit die Fassung ihn ersetzt: An einer geänderten Vorfassung
 * bricht sie ab, statt einen ungeprüften Satz zu überschreiben.
 */
const ANKER_VORHER: Readonly<Record<string, readonly string[]>> = {
	[NOTWENDIG_ID]: [TROTZDEM_VORHER, VOLLZUG_VORHER, 'Ihr Reglement darf das Mehr verschärfen, nach herrschender Lehre'],
	[NUETZLICH_ID]: [TROTZDEM_VORHER, VOLLZUG_VORHER, 'Ihr Reglement darf das qualifizierte Mehr verschärfen'],
	[ERWEITERT_ID]: [VOLLZUG_VORHER, MILDERES_VORHER, 'für ihre Einführung gilt die Bedingung oben.'],
	[BENUTZUNG_ID]: [TROTZDEM_VORHER, VOLLZUG_VORHER, 'Ihr Reglement darf das Mehr für die Änderung der Benutzungsweise'],
	[ZWECK_ID]: [
		'Eine solche Vereinbarung braucht in der Regel die Unterschrift aller',
		'Ob eine mit weniger beschlossene Ordnung nach Ablauf der Anfechtungsfrist gilt, ist nicht geklärt.'
	],
	[VERWALTUNG_ID]: [TROTZDEM_VORHER, VOLLZUG_VORHER, MILDERES_VORHER, 'Eine abweichende Bestimmung gilt nur, wenn alle']
};

// ── Die Vollmacht für einen geänderten Antrag (R6-L-13) ─────────────────────

export const VOLLMACHT_WEG_VORHER =
	'Vollmacht, die das Unterschreiben dieses Antrags nennt, auch in geänderter Fassung (OR Art. 33 Abs. 2)';
export const VOLLMACHT_WEG =
	'Vollmacht, die das Unterschreiben dieses Antrags nennt, auch wenn er an der Versammlung geändert wird ' +
	'(OR Art. 33 Abs. 2)';
export const VOLLMACHT_RAT_VORHER = 'Am sichersten nennt sie diesen Antrag, auch in geänderter Fassung, und das Unterschreiben des Blatts';
export const VOLLMACHT_RAT =
	'Am sichersten nennt sie diesen Antrag, auch wenn er an der Versammlung geändert wird, und das Unterschreiben ' +
	'des Blatts';

// ── Mehrere säumige Eigentümer (Laienprüfung F1-L-4, Fachprüfung NR133 Runde 1) ─

/**
 * Je säumigen Eigentümer ein eigenes Traktandum: Der Ausstand nach Art. 68 ZGB gilt je Beschluss, der säumige A
 * stimmt über die Klage gegen B mit; zwei Traktanden verlangt das Gesetz nicht, in Votum ist es der sichere Weg,
 * weil der Ausstand dort «für dieses Traktandum» gilt (Antwort der Fachprüfung zu F1-L-4, in den Quellen nicht
 * geklärt). In der Anwendung hinter dem Traktandum der Begründung, auf der Website im Absatz «Bei ausstehenden
 * Beiträgen».
 */
export const MEHRERE_SAEUMIGE =
	'Zahlen mehrere Eigentümer nicht, kündigen Sie am sichersten für jeden ein eigenes Traktandum an, das ihn oder ' +
	// Runde 2 (NR133-R2-F-2): Art. 68 schliesst auch beim Rechtsstreit des Ehegatten und der Verwandten in gerader
	// Linie aus.
	'seine Einheit nennt. Über die Klage gegen sich stimmt er nicht mit. Über die gegen einen anderen stimmt er ' +
	'mit, ausser gegen seinen Ehegatten oder einen Verwandten in gerader Linie (ZGB Art. 68 und 712m Abs. 2).';

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[VOLLMACHT_WEG_VORHER, VOLLMACHT_WEG, 17],
	[VOLLMACHT_RAT_VORHER, VOLLMACHT_RAT, 1],
	[TRAKTANDUM_ANWENDUNG, `${TRAKTANDUM_ANWENDUNG} ${MEHRERE_SAEUMIGE}`, 1]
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

function mitNeuemRechtssatz(k: Ergebnisknoten): Ergebnisknoten {
	const neu = RECHTSSAETZE[k.id];
	if (!neu) return k;
	if (k.reglementsverhalten !== 'vereinbart') fehler(`«${k.id}» trägt nicht mehr «vereinbart».`);
	const alt = k.reglementsrecht ?? fehler(`«${k.id}» hat in der Vorfassung keinen Rechtssatz.`);
	for (const anker of ANKER_VORHER[k.id] ?? []) {
		if (!alt.includes(anker)) fehler(`Der Rechtssatz von «${k.id}» enthält «${anker.slice(0, 50)}…» nicht mehr.`);
	}
	return { ...k, reglementsrecht: neu, reglementskern: KERNE[k.id][0] };
}

const knoten = ersetzt.knoten.map(mitNeuemRechtssatz);
for (const id of Object.keys(RECHTSSAETZE)) {
	if (!knoten.some((k) => k.id === id)) fehler(`«${id}» fehlt in der Vorfassung.`);
}
// Keine siebte Karte mit vereinbarter Ordnung, die die Umstellung des Kastens ohne neuen Rechtssatz träfe.
for (const k of knoten) {
	if (k.reglementsverhalten === 'vereinbart' && !RECHTSSAETZE[k.id]) {
		fehler(`«${k.id}» trägt «vereinbart», hat aber keinen Rechtssatz dieser Fassung.`);
	}
}

/**
 * Ein Wortlaut der Fassungen bis 2026-12-02, wie er in dieser Fassung lautet. Für den Website-Abzug, dessen
 * Schlüssel den Wortlaut der Anwendung tragen. Die Rechtssätze laufen nicht hierüber: Die Website trägt eigene
 * Kurztexte (`REGLEMENT_WEBSITE`).
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Website: das Traktandum bei ausstehenden Beiträgen (F1-F-2) ─────────────

/** Der Website-Absatz «Bei ausstehenden Beiträgen» mit dem Traktandum, das Klage und Pfandrecht nennt, je säumigen Eigentümer. */
export const TRAKTANDUM_WEBSITE = TRAKTANDUM_WEBSITE_VORHER.replace(
	'Kündigen Sie den Beschluss als eigenes Traktandum an (Rz. 31 und 40 ad Art. 712n).',
	`${TRAKTANDUM_ANWENDUNG} ${MEHRERE_SAEUMIGE}`
);
if (TRAKTANDUM_WEBSITE === TRAKTANDUM_WEBSITE_VORHER) fehler('Das Traktandum der Website ist nicht ersetzt.');

export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) =>
		a.text.includes(TRAKTANDUM_WEBSITE_VORHER)
			? { ...a, text: einmal(a.text, TRAKTANDUM_WEBSITE_VORHER, TRAKTANDUM_WEBSITE, '«VOR_K»') }
			: a
	)
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt das Traktandum nicht.');

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_12_03 = {
	...ersetzt,
	knoten,
	fassung: '2026-12-03',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-03 nennt der Kasten «Reglement» an den Karten mit vereinbarter Ordnung die ' +
		'Bedingung nur noch einmal, im Rechtssatz, und erst danach, was Sie tun.'
} satisfies Regelwerk;
