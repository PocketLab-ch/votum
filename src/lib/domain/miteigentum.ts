/**
 * Was Votum bei einer Miteigentümergemeinschaft anders sagt als im
 * Stockwerkeigentum, an einer Stelle (Entscheide 0066 und 0067; N6, zweiter
 * Schnitt). Die Feststellung der Beschlussfähigkeit steht in
 * `beschlussfaehigkeit.ts`, die Zählung nach allen in `lesarten.ts`
 * (`zaehltNachMiteigentum`); hier stehen die Sätze und die Listen der Karten,
 * die sie tragen.
 *
 * **Grundlage** ist die Fachprüfung vom 19.11.2026 (`quellen`,
 * `pruefung/berichte/2026-11-19-votum-miteigentum-fragen-fach.md`, Fragen 3, 4
 * und 6, Befunde M1 bis M3) und die Prüfungen zur Feststellung in vier Runden
 * (`…-miteigentum-feststellung-*.md`). Für das gewöhnliche Miteigentum liegt
 * im Bestand kein Kommentar im Volltext vor; die Sätze sagen deshalb, wo etwas
 * nicht geklärt ist, statt eine Lage als gesichert zu behaupten.
 *
 * **Die Rechnung je Karte** (Fachbericht, Tabelle zu Frage 4) bleibt Pendenz
 * (Entscheid 0067). Bis sie gebaut ist, rechnen die
 * Karten der Gruppen C und D wie im Stockwerkeigentum und sagen das.
 */

/**
 * Der Satz zur Zählung der Köpfe an der Karte vor der Abstimmung, wo L13 nach
 * dem Miteigentum wirkt (ersetzt `kopfzaehlweiseKartensatz`; Fachprüfung, M2).
 * Ohne zweites Ergebnis nach den Anwesenden: Diese Zählung stützt sich auf
 * Regeln, die für die Gemeinschaft nicht gelten.
 */
export const MITEIGENTUM_KOEPFE_KARTE =
	'Die Köpfe zählt Votum hier unter allen Miteigentümern, auch den abwesenden: Im Miteigentum verlangt ' +
	'das Gesetz die Zustimmung der Mehrheit aller Miteigentümer. Wer fehlt, ohne eine Vollmacht zu geben, ' +
	// Laienprüfung L-4: auch die Enthaltung.
	'oder sich enthält, wirkt wie ein Nein.';

/** Dieselbe Angabe im Protokoll, je betroffenen Beschluss (ersetzt `kopfzaehlweiseProtokollsatz`). */
export const MITEIGENTUM_KOEPFE_PROTOKOLL =
	'Köpfe gezählt unter allen Miteigentümern, auch den abwesenden, wie es das Gesetz für das Miteigentum ' +
	'verlangt.';

/** Die Zeile im Entscheidungsweg des Siegelpakets (ersetzt `kopfzaehlweiseSiegelzeile`). */
export const MITEIGENTUM_KOEPFE_SIEGEL = 'Zählweise der Köpfe: alle Miteigentümer (Miteigentum, fest)';

/**
 * Die Erklärung zum Wortlaut «aller Miteigentümer» an der Karte (ersetzt
 * `wortlautErklaerung*`; Fachprüfung, M2 und Frage 3, Punkt 2). Die Zählung
 * nach den Anwesenden beruht auf Art. 712m Abs. 2 und 712p (BGE 144 III 510
 * E. 2.2.4, Regeste «bei Stockwerkeigentum»; Rz. 124 ad Art. 712a); im
 * Miteigentum gilt der Wortlaut (Rz. 166b ad Art. 712m). Eine andere Zählweise
 * stützt sich auf die vereinbarte Ordnung (Art. 647 Abs. 1), nicht auf
 * Art. 712m Abs. 2.
 */
export const MITEIGENTUM_WORTLAUT =
	'Das Gesetz verlangt hier die Zustimmung der Mehrheit aller Miteigentümer, auch der abwesenden, und ' +
	'Votum zählt so. Die Zählung nur der Anwesenden, die im Stockwerkeigentum gilt (BGE 144 III 510), ' +
	'stützt sich auf Regeln, die für Ihre Gemeinschaft nicht gelten. Ob eine Ordnung anders zählt, ist nicht ' +
	'geklärt, wenn sie es nicht ausdrücklich sagt. Sagt sie es ausdrücklich, erfassen Sie das als Regel der ' +
	'Ordnung (ZGB Art. 647 Abs. 1); ob eine Ordnung das für alle diese Geschäfte darf, ist offen. ' +
	// Fachprüfung Runde 1 zum zweiten Schnitt, Z-5 (Laien L-2): ein Gesetzesvorbehalt ist keine Abweichung.
	'Eine Bestimmung wie «Mehr der Stimmenden, soweit das Gesetz nichts anderes vorschreibt» behält das ' +
	// Fachprüfung Runde 2, R2-Z-1: der sichere Weg, nicht eine gesicherte Lage.
	// Schritt 7, S4-2: der Satz hatte 216 Zeichen, deshalb geteilt.
	'Gesetz vor und ist keine ausdrückliche Abweichung. Votum zählt dann nach der Mehrheit aller, das ist der ' +
	'sichere Weg. Sicher ist ein Beschluss, dem mehr als die Hälfte aller ' +
	'Miteigentümer zustimmt.';

/**
 * Der Satz zur Ordnung an der Karte, an Stelle des Reglementsvorbehalts des
 * Stockwerkeigentums (Art. 712g, Begründungsakt; Fachbericht, Frage 2, Punkt 2:
 * Die Ordnung muss vereinbart sein, Rz. 26 ad Art. 712b, Rz. 3 ad Art. 712a).
 * Wie Votum eine erfasste Regel an der einzelnen Karte behandelt, folgt noch
 * der Karte (Pendenz zur Tabelle zu Frage 4); der Satz sagt das.
 */
export const MITEIGENTUM_ORDNUNGSVORBEHALT =
	'Eine Bestimmung Ihrer Ordnung, die hier vom Gesetz abweicht, erfassen Sie unter «Reglement und ' +
	'Quoren» als Regel der Ordnung, mit der Fundstelle. Im Miteigentum gilt eine Ordnung, wenn alle ' +
	// Fachprüfung Runde 1, Z-6: auch die Änderung nach der eigenen Bestimmung der Ordnung.
	'Miteigentümer ihr zugestimmt haben oder wenn sie so geändert wurde, wie sie es selbst vorsieht (ZGB ' +
	'Art. 647 Abs. 1). Wer einen Anteil später erwirbt, ist an sie gebunden (ZGB Art. 649a Abs. 1). Ob eine ' +
	'erfasste Regel hier gilt, prüft Votum vorläufig nach den Schranken des Stockwerkeigentums; ob die für ' +
	'Ihre Gemeinschaft passen, ist nicht geprüft.';

/**
 * Der Satz, wo eine Regel der Ordnung an einem Geschäft der Mehrheit aller
 * anders zählt (Fachprüfung Runde 2, R2-4): an Stelle der Mehrheit aller im
 * Protokoll des Beschlusses. Die Fundstelle nennt die Zeile des Erfordernisses.
 */
export const ORDNUNG_ZAEHLT_ANDERS =
	'Gezählt nach der erfassten Regel der Ordnung. Das Gesetz verlangt bei diesem Geschäft die Mehrheit ' +
	'aller Miteigentümer; ob eine Ordnung das anders regeln darf, ist nicht in jedem Fall geklärt. Sicher ' +
	'ist ein Beschluss, dem mehr als die Hälfte aller Miteigentümer zustimmt.';

/**
 * **Die Anfechtung** (Fachprüfung, M3): Ob es im gewöhnlichen Miteigentum eine
 * Anfechtungsklage gibt, ist umstritten (Rz. 201a ad Art. 712m); Art. 75 gilt
 * dort nicht über Art. 712m Abs. 2. Der Satz nennt deshalb die Monatsfrist als
 * sicheren Weg, nicht als Rechtslage, und den Weg dorthin (Laienprüfung
 * Runde 3, L3-2).
 */
export const MITEIGENTUM_ANFECHTUNG =
	'Wie ein Beschluss einer Miteigentümergemeinschaft vor Gericht angefochten wird, ist nicht geklärt. ' +
	'Wer ihn angreifen will, tut das sicherheitshalber innert eines Monats, seit er davon weiss, und lässt ' +
	// Fachprüfung Runde 1, Z-7: der Weg über die Schlichtung, wie im Satz des Stockwerkeigentums.
	'sich beraten. Angefochten wird in der Regel mit einem Schlichtungsgesuch bei der Schlichtungsbehörde ' +
	'am Ort der Sache. Ein Schreiben an die anderen Miteigentümer genügt nicht.';

/**
 * Der Abschnitt «Anfechtung» im Protokoll einer Miteigentümergemeinschaft, an
 * Stelle von `ANFECHTUNG_IM_PROTOKOLL` (Fachprüfung, M3). Der Fristbeginn wie
 * dort, als sicherer Weg.
 */
export const MITEIGENTUM_ANFECHTUNG_IM_PROTOKOLL =
	`${MITEIGENTUM_ANFECHTUNG} Wer anwesend oder vertreten war, rechnet ab der Versammlung. Wer weder da ` +
	'noch vertreten war, erfährt es in der Regel mit diesem Protokoll und rechnet ab dessen Erhalt. Wer ' +
	// Laienprüfung Runde 2, R2-L-2: auf der sicheren Seite.
	'vorher davon erfahren hat, rechnet sicherheitshalber ab dann.';

/**
 * Der Satz hinter der erforderlichen Mehrheit im Protokoll, wo die Herleitung
 * eine Norm nur des Stockwerkeigentums nennt (Art. 712a bis 712t; Fachbericht,
 * Frage 4, Gruppen C und D). Die Rechnung je Karte ist Pendenz (Entscheid 0067).
 */
export const STOCKWERKEIGENTUM_GRUNDLAGE =
	'Diese Bestimmung gilt im Stockwerkeigentum; für die Gemeinschaft ist ihre Ordnung massgebend.';

/**
 * Der letzte Hinweis an einer Karte im Miteigentum, die noch eine Monatsfrist
 * nennt (Fachprüfung Runde 1 zum zweiten Schnitt, Z-3; Fachbericht M3).
 */
export const MITEIGENTUM_FRIST_AN_DER_KARTE =
	'Wo diese Karte eine Frist von einem Monat nennt: Für eine Miteigentümergemeinschaft ist nicht geklärt, ' +
	'wie und bis wann ein Beschluss angefochten wird. Die Monatsfrist ist dort der sichere Weg, keine ' +
	'gesicherte Regel.';

/** Der Satz zur Zählung der Köpfe vor der Abstimmung, an Stelle des Streits des Stockwerkeigentums (Z-2). */
export const MITEIGENTUM_KOEPFE_STREIT =
	'Im Miteigentum zählt das Gesetz die Köpfe aller Miteigentümer, auch der abwesenden, und Votum zählt so.';

/** Dasselbe an einer Ablehnung: Aufgehoben ist sie damit, angenommen der Antrag nicht. */
export const MITEIGENTUM_ANFECHTUNG_ABLEHNUNG =
	// K5 Gruppe 3, Nr 96 (Laienprüfung F4c L7, L-12): bei wem das erneute Vorlegen zu
	// verlangen ist; die Gesetzesartikel zum Miteigentum kennen keine einberufende
	// Stelle, deshalb neutral formuliert (Fachprüfung K5 G3, Runde 1, F-2).
	'Der Antrag kann einer nächsten Versammlung erneut vorgelegt werden. Wer ihn wieder aufnehmen will, ' +
	'wendet sich rechtzeitig an die Person, die die Versammlungen einberuft, damit er auf die Einladung der ' +
	'nächsten kommt. Wie eine Ablehnung einer ' +
	'Miteigentümergemeinschaft vor Gericht angefochten wird, ist nicht geklärt. Wer sie angreifen will, ' +
	// Laienprüfung L-10: Ort und Schreiben wie im Satz zur Annahme.
	'tut das sicherheitshalber innert eines Monats, seit er davon weiss, und lässt sich beraten. ' +
	// Laienprüfung Runde 2, R2-L-4: derselbe Weg wie an der Annahme.
	'Angefochten wird in der Regel mit einem Schlichtungsgesuch bei der Schlichtungsbehörde am Ort der ' +
	'Sache. Ein Schreiben an die anderen Miteigentümer genügt nicht. Angenommen ist der Antrag auch dann nicht.';

/**
 * **Frist zur nächsten Versammlung** (Fachprüfung 19.11.2026, MF-7;
 * Fachbericht Frage 6): Das Gesetz kennt im Miteigentum keine zweite
 * Versammlung und keine Frist. Mit erfasster Frist nennt die Anzeige die der
 * Ordnung (`miteigentumFristSatz`).
 */
export const MITEIGENTUM_OHNE_FRIST =
	'Wann eine weitere Versammlung frühestens stattfinden darf, richtet sich nach der Ordnung der ' +
	'Gemeinschaft. Das Gesetz schreibt für das Miteigentum keine Frist vor.';

/**
 * Die Folge einer zu früh angesetzten Versammlung im Miteigentum, an Stelle von
 * `FRISTFOLGE` (Art. 712m Abs. 2 i.V.m. Art. 75 gilt dort nicht; M3).
 */
export const MITEIGENTUM_FRISTFOLGE =
	'Hält eine Versammlung die Frist der Ordnung nicht ein, können ihre Beschlüsse bestritten werden. ' +
	MITEIGENTUM_ANFECHTUNG;

/** Der Fristhinweis, wenn beim Vertagen eine neue erste folgt (Fachprüfung Runde 1, Z-8). */
export const MITEIGENTUM_NEUE_ERSTE_FRIST =
	'Folgt eine neue erste Versammlung, gilt für ihre Einladung die Einberufungsfrist der Ordnung; die ' +
	'Frist zur zweiten Versammlung gilt für sie nicht.';

/** Der Satz mit der Frist der Ordnung (`zweitversammlungsfristTage`), ab dem Tag nach der ersten. */
export function miteigentumFristSatz(fristTage: number, fruehestens: string): string {
	// Wie `pruefeZehntagesfrist`: Die Frist läuft ab dem Tag nach der ersten (Codeprüfung N4).
	return (
		`Nach der Ordnung der Gemeinschaft müssen zwischen der ersten und der zweiten Versammlung ${fristTage} ` +
		`volle Tage liegen. Die zweite darf also frühestens am ${fruehestens} stattfinden. Das Gesetz schreibt ` +
		'für das Miteigentum keine Frist vor.'
	);
}

/** Der Grund der Vertagung, den die Seiten im Stockwerkeigentum anbieten; der Server ersetzt ihn im Miteigentum. */
export const VERTAGUNGSGRUND_GESETZ = 'Nicht beschlussfähig (ZGB Art. 712p Abs. 2).';

/** Der Grund der Vertagung bei Miteigentum, ohne Art. 712p (MF-7); die Fundstelle mit «der Ordnung». */
export function vertagungsgrundMiteigentum(fundstelleDerOrdnung?: string | null): string {
	const f = fundstelleDerOrdnung?.trim();
	return f ? `Nicht beschlussfähig (${f}).` : 'Nicht beschlussfähig.';
}

/** Die Hilfe am Grund der Vertagung im Miteigentum (an Stelle von «eine zweite Versammlung nach Abs. 3»). */
export const VERTAGEN_MITEIGENTUM_HILFE =
	// Fachprüfung Runde 1, Z-8: erst die Rechtslage, dann was Votum tut.
	'Der Grund steht im Protokoll. Das Gesetz kennt im Miteigentum keine zweite Versammlung; ob es eine ' +
	'gibt, sagt die Ordnung. Votum legt eine zweite nur an, wenn für sie eine eigene Regel der Ordnung ' +
	// Laienprüfung Runde 2, R2-L-3: die zweite Bedingung.
	'erfasst ist und die Versammlung heute nie beschlussfähig war. Sonst entsteht eine neue erste ' +
	'Versammlung mit derselben Regel. Hat die Ordnung eine eigene Regel ' +
	// Laienprüfung L-5: wo und bis wann die Regel der zweiten nachzutragen ist.
	'für die zweite, erfassen Sie sie vor dem Vertagen unter «Beschlussfähigkeit».';

/**
 * **Die zweite Versammlung ohne eigene Regel** (Fachprüfung 19.11.2026, MF-2;
 * Runde 2, R2-2): Eine Erleichterung an der zweiten gibt es im Miteigentum nur,
 * wenn die Ordnung sie vorsieht. Ist für die zweite nichts erfasst, gilt die
 * Regel der ersten (`leseAnwesenheitsregeln` in `server/reglement.ts`,
 * Merkmal `vonDerErsten`).
 */
export function zweiteNachRegelDerErsten(fundstelleDerOrdnung: string): string {
	return (
		'Für die zweite Versammlung ist aus der Ordnung keine eigene Regel erfasst. Angewandt wird die ' +
		`Regel der ersten (${fundstelleDerOrdnung}).`
	);
}

/**
 * Die Karten, deren Mehr die «Mehrheit aller» nach Art. 647a Abs. 2 bis 647e
 * Abs. 2 oder Art. 649b Abs. 2 verlangt (Fachbericht, Frage 4, Gruppe A). An
 * ihnen nennt das Protokoll, wenn eine Regel der Ordnung anders zählt
 * (`ORDNUNG_ZAEHLT_ANDERS`).
 */
export const KARTEN_MEHRHEIT_ALLER: readonly string[] = [
	'k-baulich-notwendig',
	'k-baulich-nuetzlich',
	'k-baulich-luxurioes-ausweg',
	'k-verwaltung-wichtig',
	'k-benutzungsweise',
	'k-bewirtschaftung-waehlen-erweitert',
	'k-zustaendigkeit-gewoehnlich',
	'k-erneuerungsfonds-entnahme',
	'k-ausschlussklage'
];

/**
 * **Die Rechtsgrundlage im Miteigentum, wo die Karte eine des Stockwerkeigentums
 * nennt und die Rechnung schon vor dem Abend umgestellt ist** (Fachprüfung Runde 1
 * zum zweiten Schnitt, Z-1; Laienprüfung L-1): Die Wahl einer Verwaltung stützt
 * sich im Stockwerkeigentum auf Art. 712m Abs. 1 Ziff. 2 und Art. 712q ff., die
 * «als lex specialis» vorgehen (Rz. 112 ad Art. 712a), im Miteigentum nicht. Dort
 * braucht sie mindestens die Mehrheit aller nach Art. 647a Abs. 2 (Folgerung, a
 * contrario aus Art. 647b Abs. 1; Fachbericht, Frage 4, Gruppe C). Die übrigen
 * Karten der Gruppe C bleiben Pendenz (Entscheid 0067).
 */
export const MITEIGENTUM_RECHTSGRUNDLAGE: Readonly<Record<string, string>> = {
	'k-bewirtschaftung-waehlen': 'ZGB Art. 647a Abs. 2'
};

/** Der Hinweis an der Wahl einer Verwaltung im Miteigentum (Z-1). */
export const HINWEIS_WAHL_VERWALTUNG =
	'Im Miteigentum braucht die Wahl einer Verwaltung die Zustimmung der Mehrheit aller Miteigentümer, auch ' +
	'der abwesenden (ZGB Art. 647a Abs. 2), und Votum zählt so. Soll die Verwaltung mehr als die gewöhnliche ' +
	'Verwaltung besorgen, braucht es zusätzlich mehr als die Hälfte der Anteile (Art. 647b Abs. 1). Dafür ' +
	// Laienprüfung Runde 2, R2-L-1: die Karte mit ihrem Titel.
	'gilt die Karte «Bewirtschaftung mit erweiterten Kompetenzen».';

/**
 * Der Hinweis an der Bewirtschaftung mit erweiterten Kompetenzen (R2-L-1): Sie
 * rechnet schon nach Art. 647b Abs. 1 unter allen; nur die Verankerung im
 * Reglement nach Art. 712g Abs. 3 gilt im Miteigentum nicht (Fachbericht,
 * Frage 4, Gruppe C: eine Änderung der Ordnung nach Art. 647 Abs. 1).
 */
export const HINWEIS_VERWALTUNG_ERWEITERT =
	'Im Miteigentum braucht das die Zustimmung der Mehrheit aller Miteigentümer, die zusammen mehr als die ' +
	'Hälfte der Anteile haben (ZGB Art. 647b Abs. 1), und Votum zählt so. Soll die Erweiterung in der Ordnung ' +
	'stehen, ist das eine Änderung der Ordnung (Art. 647 Abs. 1), nicht eine nach Art. 712g Abs. 3. ' +
	// Fachprüfung Runde 3, R3-Z-3: welches Mehr dafür gilt.
	'Dafür gilt, was die Ordnung für ihre Änderung vorsieht; sagt sie nichts, braucht es die Zustimmung aller.';

/**
 * Die Karten, die ihr Mehr auf eine Norm nur des Stockwerkeigentums stützen,
 * mit einer eigenen Norm im Miteigentum (Fachbericht, Frage 4, Gruppe C). Die
 * Rechnung je Karte ist Pendenz (Entscheid 0067).
 */
export const KARTEN_NUR_STOCKWERKEIGENTUM: readonly string[] = [
	'k-bewirtschaftung-abberufen',
	'k-reglement-normal',
	'k-reglement-quoren',
	'k-reglement-beschlussfaehigkeit',
	'k-nutzungsrecht-zuteilung',
	'k-vorkaufsrecht',
	'k-aufhebung',
	'k-prozessfuehrung',
	'k-zirkularbeschluss'
];

/** Die Karten zum Erneuerungsfonds (Gruppe D): Wie ein Fonds im Miteigentum steht, ist nicht geklärt. */
export const KARTEN_FONDS: readonly string[] = [
	'k-erneuerungsfonds-errichten',
	'k-erneuerungsfonds',
	'k-erneuerungsfonds-ueber-reglement',
	'k-erneuerungsfonds-grenze-in-der-regel',
	'k-erneuerungsfonds-entnahme',
	'k-erneuerungsfonds-entnahme-vereinbart',
	'k-erneuerungsfonds-entnahme-ausserhalb'
];

/** Die Karten, deren Geschäft es im Miteigentum nicht gibt (Gruppe E), mit dem Grund. */
export const KARTEN_OHNE_MITEIGENTUM: Readonly<Record<string, string>> = {
	'k-sonderrecht-abgrenzen':
		'Ein Sonderrecht nach ZGB Art. 712b gibt es im Miteigentum nicht. Ausschliessliche Nutzungsrechte ' +
		// Laienprüfung L-6: die Karte für das eigene Geschäft.
		'regelt die Ordnung; für ihre Zuteilung gilt die Karte «Zuteilung ausschliesslicher Nutzungsrechte ändern».',
	'k-wertquoten-aendern':
		'Wertquoten gibt es nur im Stockwerkeigentum. Ihre Gemeinschaft hat Miteigentumsanteile; wie diese ' +
		'geändert werden, bildet Votum nicht ab.',
	'k-einsprache':
		'Ein Einspracherecht nach ZGB Art. 712c gibt es im Miteigentum nicht. Für den Verkauf eines Anteils ' +
		'gilt das gesetzliche Vorkaufsrecht der übrigen Miteigentümer (ZGB Art. 682), soweit es nicht ' +
		'aufgehoben ist.'
};

/** Der Hinweis an den Karten der Gruppe C. */
export const HINWEIS_NUR_STOCKWERKEIGENTUM =
	'Diese Karte stützt sich auf eine Regel des Stockwerkeigentums, die für Ihre Miteigentümergemeinschaft ' +
	'nicht gilt. Massgebend sind Ihre Ordnung und die Regeln des Miteigentums (ZGB Art. 646 bis 651). ' +
	'Votum rechnet hier vorläufig wie im Stockwerkeigentum; das kann für Ihre Gemeinschaft zu streng oder ' +
	'zu mild sein. Prüfen Sie das Mehr an Ihrer Ordnung und lassen Sie sich im Zweifel beraten. ' +
	// Laienprüfung L-6 und R3-L-2: der sichere Weg; Fachprüfung Runde 2, R2-Z-3: nicht anstelle einer Form.
	'Ein Beschluss, dem alle Miteigentümer zustimmen, ist beim Mehr auf der sicheren Seite. Verlangt das ' +
	'Geschäft zusätzlich eine besondere Form, etwa eine öffentliche Beurkundung beim Notar, ersetzt er sie nicht.';

/** Der Hinweis an den Karten zum Fonds (Gruppe D; Fachbericht Q4). */
export const HINWEIS_FONDS =
	// Laienprüfung L-8: der Fonds des Stockwerkeigentums, nicht jeder Fonds.
	'Den Erneuerungsfonds des Stockwerkeigentums (ZGB Art. 712l) gibt es im Miteigentum nicht. Wie ein Fonds Ihrer ' +
	'Gemeinschaft rechtlich steht und welches Mehr ihn errichtet oder verwendet, ist nicht geklärt. Votum ' +
	'rechnet hier vorläufig wie im Stockwerkeigentum; massgebend ist Ihre Ordnung. Lassen Sie sich im ' +
	'Zweifel beraten.';

/** Der Hinweis an den Karten der Gruppe E: der Grund, dann was zu tun ist. */
export function hinweisOhneMiteigentum(grund: string): string {
	return `${grund} Diese Karte passt deshalb nicht für Ihre Gemeinschaft; massgebend ist Ihre Ordnung.`;
}

/** Der Hinweis an einer Karte bei Miteigentum, oder `null`, wo keiner gilt. */
export function miteigentumshinweis(knotenId: string): string | null {
	if (MITEIGENTUM_RECHTSGRUNDLAGE[knotenId]) return HINWEIS_WAHL_VERWALTUNG;
	if (knotenId === 'k-bewirtschaftung-erweitert') return HINWEIS_VERWALTUNG_ERWEITERT;
	if (KARTEN_NUR_STOCKWERKEIGENTUM.includes(knotenId)) return HINWEIS_NUR_STOCKWERKEIGENTUM;
	if (KARTEN_FONDS.includes(knotenId)) return HINWEIS_FONDS;
	const grund = KARTEN_OHNE_MITEIGENTUM[knotenId];
	return grund ? hinweisOhneMiteigentum(grund) : null;
}

/**
 * Die Absage, wenn bei Miteigentum jemand L9 oder L13 auf die Anwesenden
 * stellen will (Entscheid 0067). Auch der Satz unter beiden Fragen auf der
 * Seite «Lesarten».
 */
export const MITEIGENTUM_ZAEHLT_FEST =
	'Ihre Gemeinschaft ist als Miteigentum erfasst. Dort verlangt das Gesetz die Zustimmung der Mehrheit ' +
	'aller Miteigentümer, auch der abwesenden. Votum zählt deshalb fest nach allen, und die Lesarten zum Mehr ' +
	'stehen auf dem Wortlaut des Gesetzes. Zählt Ihre Ordnung ausdrücklich nur die Anwesenden, erfassen Sie ' +
	'das unter «Reglement und Quoren» als Regel der Ordnung, mit der Fundstelle. ' +
	// Fachprüfung Runde 1 zum zweiten Schnitt, Z-5 (Laien L-2): ein Gesetzesvorbehalt ist keine Abweichung.
	'Eine Bestimmung wie «Mehr der Stimmenden, soweit das Gesetz nichts anderes vorschreibt» behält das ' +
	// Fachprüfung Runde 2, R2-Z-1: der sichere Weg, nicht eine gesicherte Lage.
	// Schritt 7, S4-2: der Satz hatte 216 Zeichen, deshalb geteilt.
	'Gesetz vor und ist keine ausdrückliche Abweichung. Votum zählt dann nach der Mehrheit aller, das ist der ' +
	'sichere Weg.';
