/**
 * Lesarten der Gemeinschaft (Entscheid 0018).
 *
 * **Was eine Lesart ist.** Eine Stelle, an der das Gesetz zwei vertretene
 * Auslegungen zulässt und das Ergebnis im Saal davon abhängt. Die Gemeinschaft
 * wählt, nach welcher Votum rechnet; Votum rechnet zusätzlich nach der anderen
 * und nennt das Ergebnis, wenn es abweicht. Nicht dazu gehört, was das
 * Reglement sagt: Das ist eine Tatsache der Gemeinschaft mit Fundstelle und
 * geht einer Lesart vor (Konzept `.auftraege/2026-10-20-votum-lesarten-konzept.md`,
 * Abschnitt 1).
 *
 * **Ein Katalog, ein Wortlaut.** Einstellungsseite, Karte, Leitung und
 * Protokoll lesen die Frage und die Wahlen von hier.
 *
 * **Wo die Wahl wirkt.** Am Erfordernis des Traktandums, beim Herleiten, wie
 * eine hinterlegte Regel (`wendeReglementAn`). So nennt die Einladung dasselbe
 * Mehr, nach dem der Saal rechnet. Die Wahl kommt vor der Freigabe aus der
 * Gemeinschaft, ab der Freigabe aus der Momentaufnahme (Migration 169).
 *
 * **Welcher Knoten welche Lesart trägt, steht im Regelwerk** (`lesart` am
 * Knoten, Daten nach AD-4): Der Knoten rechnet eine Wahl des Katalogs und
 * nennt, was die andere verlangt. Hier steht nur, was über alle Fassungen
 * gleich bleibt.
 *
 * **Welche Wahl ein Knoten rechnet, sagt sein Mehr, nicht die Vorgabe des
 * Katalogs** (Entscheid 0048, Block A; `wahlDesKnotens`). Die Vorgabe gilt für
 * alle Fassungen zugleich, ein Knoten nur für seine. Stellt eine spätere
 * Fassung die Vorgabe um, rechnen die Knoten der früheren weiter, was sie
 * rechneten, und ein Vergleich mit der Vorgabe hätte alte Traktanden in einen
 * Fehler laufen oder still nach der falschen Wahl rechnen lassen. An der
 * Vorgabe bleibt, was Anzeige und Herkunft ist: «(Vorgabe)» an der Wahl, der
 * Satz zur Standardeinstellung, `vorgabe` am Erfordernis und die Wahl neuer
 * Gemeinschaften.
 */
import { MITEIGENTUM_RECHTSGRUNDLAGE } from './miteigentum';
import { istKalendertag } from './datum';
import {
	KLAGE_BESTAETIGT,
	KLAGE_NACH_DER_ANFECHTUNG,
	nachAblaufFuerAlle,
	ENTSCHEID_AN_DIE_BEWIRTSCHAFTUNG,
	RAT_AN_DIE_BEWIRTSCHAFTUNG,
	VERTRAG_MIT_DER_NEUEN,
	WARTEZEIT_KURZ,
	WARTEZEIT_KURZ_WAHL
} from './wartezeit';
import type { Schwelle } from './mehrheit';
import type { Ergebnisknoten, Ergebnistyp, Kopfbasis, Quotenbasis, Regelwerk } from './regelwerk';
import type { Rolle } from './rollen';

/**
 * Die Kennungen der Lesarten. Block 1 baut L4, Block 2 L1, Block 3 L2, Block 5
 * L3, Block 7 L5, F4c L6, L7 und L8, E1 L11, L12, L9 und L10, Entscheid 0048
 * (Block C) L13, Entscheid 0054 L15 und L16, die Bezahlung aus dem
 * Erneuerungsfonds L17 (Produktentscheid 17.11.2026). L14 ist für den Vorschlag H1
 * vorgesehen, noch nicht vergeben (`.auftraege/2026-11-16-votum-h1-lesart-vorschlag.md`).
 */
export type LesartKennung =
	| 'L1'
	| 'L2'
	| 'L3'
	| 'L4'
	| 'L5'
	| 'L6'
	| 'L7'
	| 'L8'
	| 'L9'
	| 'L10'
	| 'L11'
	| 'L12'
	| 'L13'
	| 'L15'
	| 'L16'
	| 'L17';

/** Die Wahl je Lesart, wie sie an `stweg` und `snapshot` steht. */
export interface Lesartenwahl {
	L1: Ausstandswahl;
	L2: 'einfach' | 'qualifiziert';
	L3: Einsprachewahl;
	L4: 'einfach' | 'qualifiziert';
	L5: Neutraktandenwahl;
	L6: Reglementsschrankenwahl;
	L7: Ausstandsbeschlussfaehigkeit;
	L8: Verwaltungsvollmachtwahl;
	L9: 'alle' | 'anwesende';
	L10: Angehoerigenlesart;
	L11: 'qualifiziert' | 'einfach';
	L12: 'alle' | 'anwesende';
	L13: Kopfzaehlweise;
	L15: Stimmfuehrungswahl;
	L16: Vertagungswahl;
	L17: Fondsentnahmewahl;
}

/**
 * Die Lesarten, nach denen ein Mehr hergeleitet wird, mit der Art der
 * Gemeinschaft (Entscheid 0067): Bei Miteigentum zählen Art. 647a Abs. 2 bis
 * 647e Abs. 2 die Köpfe aller Miteigentümer, auch an Art. 647d. Die Art steht
 * nicht in `Lesartenwahl`, weil sie keine Lesart ist und nicht in die
 * Momentaufnahme geht; `holeLesartenIn` liest sie immer dazu.
 *
 * **Optional, und das ist eine Lücke mit Absicht:** Rund 200 Aufrufe in den
 * Tests rechnen mit `LESARTEN_VORGABE`, also Stockwerkeigentum. Wer im Server
 * ein Mehr herleitet, nimmt die Lesarten aus `holeLesartenIn`; eine Stelle, die
 * sie anders zusammensetzt (die Freigabe aus der Momentaufnahme), setzt die Art
 * selbst. Fehlt sie, zählte eine Halle still nach den Anwesenden; dagegen hält
 * `tests/db/miteigentum.test.ts` die Wege Herleitung, Freigabe und Nachziehen.
 */
export interface Lesartenlage extends Lesartenwahl {
	miteigentum?: boolean;
}

/**
 * **Was aus der heutigen Ermächtigung wird, wenn die weitere Versammlung die
 * strengere Mehrheit wieder verfehlt** (K5 G4, Nr 60; Laienprüfung E1 L9 Runde
 * 3, R3-L-2: «Ist die erste dann weg?»). Nach der Fachfrage
 * (`quellen` `pruefung/berichte/2026-11-21-votum-k5-g4-fachfrage-fach.md`,
 * F1-1 und F1-3): Sie bleibt bestehen, auch nach einer Ablehnung; ein Widerruf
 * braucht einen eigenen Beschluss (Folgerung aus Rz. 202a ad Art. 712g). Der
 * Antrag dort ist eine neue Ermächtigung, die auch für sich allein gilt, damit
 * ihr Ergebnis die heutige weder ersetzt noch mit ihr fällt. Nur nach einer
 * Annahme: Vor der Abstimmung gibt es keine heutige Ermächtigung. `mehrheit`
 * nennt die strengere Mehrheit (L9 «die Mehrheit aller», L10 «die Mehrheit
 * auch mit den Angehörigen in der Zahl»).
 */
export function zweiteErmaechtigung(mehrheit: string): string {
	return (
		// Laienprüfung K5 G4, L-1: steht nach den Schritten für heute, deshalb
		// nennt der Satz die weitere Versammlung selbst statt «dort».
		// Fachprüfung K5 G4 Runde 2, F2-1: «für sich allein» zuerst, mit denselben
		// Ermächtigten; Laienprüfung L-1 und L2-1: was in die Einladung gehört,
		// an einer Stelle.
		'An der weiteren Versammlung stellen Sie den Antrag als neue Ermächtigung, die für sich allein gilt ' +
		// Fachprüfung K5 G4 Runde 3, F3-2 (Laienprüfung L3-1): keine Liste, die
		// vollständig wirkt; der Rat zu den Vollmachten steht oben.
		'und die heutige bestätigt, mit denselben Ermächtigten. In die Einladung gehört dazu, dass nur über ' +
		'die neue abgestimmt wird; was oben zu Fernbleiben und Vollmachten steht, gilt auch dort. ' +
		`Verfehlt der Antrag ${mehrheit} wieder, auch wenn er ganz abgelehnt wird, bleibt ` +
		'die heutige Ermächtigung bestehen, mit dem Risiko oben. Aufheben kann sie nur ein Gericht oder ein ' +
		// Fachprüfung K5 G4, F-1 (Laienprüfung L-3): gewartet wird auch auf die
		// Frist der neuen, wie nach jeder Ermächtigung (Fachprüfung F6-4).
		`Beschluss, der sie widerruft. Erreicht er ${mehrheit}, stützt sich die Klage auf die neue ` +
		'Ermächtigung; gewartet wird dann auf deren Frist, nicht mehr auf die der heutigen.'
	);
}

/**
 * Der Rat zum Warten steht nur am Bildschirm der Leitung; die Klagenden lesen
 * das Protokoll (K5 G4, Nr 66; Laienprüfung E1 L10 Runde 3, R3-2). Nach der
 * Fachfrage (F2-1 bis F2-3) gehört er nicht ins Protokoll: Dort fehlte die
 * Einreichung als massgebliche Handlung, und der Beklagte läse einen anderen
 * Fristbeginn als den eigenen. Variante A der Fachfrage, für L9 und L10.
 */
export const RAT_WEITERGEBEN =
	'Geben Sie diesen Rat den Ermächtigten weiter, am besten schriftlich; das Protokoll nennt nur die Frist.';

/**
 * **Die Lesarten im Miteigentum** (Entscheid 0067; Fachprüfung Runde 1 zum
 * zweiten Schnitt, Z-4): L9 und L13 fest auf «alle», die Lesarten am Mehr (L2,
 * L4, L6, L11, L12, L17) fest auf ihrer Vorgabe, dem Wortlaut. Ihre andere Wahl stützt
 * sich auf Normen und Lehre des Stockwerkeigentums (Art. 712m Abs. 2, Rz. 109 ad
 * Art. 712a, Rz. 197 ad Art. 712m); im Miteigentum gibt es dazu kein zweites
 * Ergebnis (`wendeReglementAn`). Eine Stelle für `holeLesartenIn`, die Freigabe
 * und die Seite «Lesarten».
 */
export const LESARTEN_FEST_IM_MITEIGENTUM = ['L2', 'L4', 'L6', 'L9', 'L11', 'L12', 'L13', 'L17'] as const;

export function lesartenImMiteigentum<W extends Lesartenwahl>(w: W): W {
	return {
		...w,
		L2: LESARTEN_VORGABE.L2,
		L4: LESARTEN_VORGABE.L4,
		// L6 (Reglementsschranke nach Art. 712g) wie die übrigen am Knoten (Codeprüfung Lauf 2, H2).
		L6: LESARTEN_VORGABE.L6,
		L9: 'alle',
		L11: LESARTEN_VORGABE.L11,
		L12: LESARTEN_VORGABE.L12,
		L13: 'alle',
		L17: LESARTEN_VORGABE.L17
	};
}

/**
 * Die Wahl zu L1: Bleibt die Wertquote im Ausstand beim Mehr aller Wertquoten
 * im Nenner (Vorgabe), oder fällt sie heraus (Migration 170)?
 */
export type Ausstandswahl = 'bleibt' | 'faellt_heraus';

/**
 * Die Wahl zu L3 (Migration 172): Gilt die Zählung je Einheit auch an der
 * Einsprache, oder hat dort nach Gesetz jeder Eigentümer eine Stimme?
 */
export type Einsprachewahl = 'je_eigentuemer' | 'je_einheit';

/**
 * Die Wahl zu L5 (Migration 174): Braucht ein neues Traktandum an der zweiten
 * Versammlung die Beschlussfähigkeit einer ersten (Vorgabe), oder genügt das
 * Drittel nach Art. 712p Abs. 3 (Entscheid 0012, jetzt die Wahl)?
 */
export type Neutraktandenwahl = 'erste' | 'drittel';

/**
 * Die Wahl zu L6 (Migration 180): Wendet Votum die Klausel des Reglements an,
 * die seine eigene Änderung an die Zustimmung aller bindet (Vorgabe), oder
 * rechnet es nach dem qualifizierten Mehr nach Art. 712g Abs. 3 ZGB?
 */
export type Reglementsschrankenwahl = 'klausel' | 'gesetz';

/**
 * Die Wahl zu L7 (Migration 183): Zählt für die Beschlussfähigkeit weiter mit,
 * wer bei einem Traktandum im Ausstand ist (Vorgabe, wie bisher; Entscheid
 * 0014), oder prüft Votum die Beschlussfähigkeit ohne diese Personen?
 */
export type Ausstandsbeschlussfaehigkeit = 'zaehlt' | 'zaehlt_nicht';

/**
 * Die Wahl zu L8 (Migration 184): Ruhen die Vollmachten der Verwaltung an
 * ihren eigenen Geschäften von selbst (Vorgabe), oder erst, wenn die
 * Sitzungsleitung ihren Ausstand erklärt?
 */
export type Verwaltungsvollmachtwahl = 'ruhen' | 'leitung';

/**
 * Die Wahl zu L10 (Migration 189): Bleiben Angehörige des Beklagten im Ausstand
 * an der Ermächtigung zur Ausschlussklage in der Zahl aller Eigentümer
 * (Vorgabe, Wortlaut von Art. 649b Abs. 2), oder fallen sie heraus
 * (Handschin/Wyttenbach 2011, S. 63)?
 */
export type Angehoerigenlesart = 'bleiben' | 'fallen_heraus';

/**
 * Die Wahl zu L13 (Migration 192, Entscheid 0048, Antworten 4 bis 6): Zählen
 * bei der «Mehrheit aller Miteigentümer» nur die Köpfe der Anwesenden und
 * Vertretenen (Vorgabe, herrschende Lehre) oder die aller Eigentümer (Wortlaut)?
 */
export type Kopfzaehlweise = 'anwesende' | 'alle';

/**
 * Die Wahl zu L15 (Migration 194, Entscheid 0054 Punkte 2 und 6): ob die
 * Stimmführung einer Mitberechtigten für die eigene gemeinsame Partei zur
 * Höchstzahl der Vollmachten zählt. Organ und gesetzliche Vertretung bleiben in
 * beiden Wahlen ausserhalb (`zaehltZurHoechstzahl`).
 */
export type Stimmfuehrungswahl = 'ausserhalb' | 'mitzaehlen';

/**
 * Die Wahl zu L16 (Migration 194, Entscheid 0054 Punkt 3): was das Vertagen
 * einer ersten Versammlung anlegt, die an diesem Abend schon beschlussfähig war
 * und es beim Vertagen nicht mehr ist (`zweiteNachLesart`; Fachprüfung F-1).
 */
export type Vertagungswahl = 'neue_erste' | 'zweite';

/**
 * Die Wahl zu L17 (Migration 196, Fassung 2026-11-20; Produktentscheid
 * 17.11.2026, «Strenger per Default und einstellbar», «Eine: nach
 * SVIT-Kommentar»): ob die Bezahlung einer Arbeit aus dem Erneuerungsfonds nach
 * der strengeren Auffassung (Eigenmann, Piccinin, Bloch) gerechnet wird oder
 * nach dem SVIT-Kommentar (Rz. 138, 139 ad Art. 712l). Sie wählt das Mehr an
 * zwei Karten und, in `wendeReglementAn`, welche Regel der Gemeinschaft dort gilt.
 */
export type Fondsentnahmewahl = 'streng' | 'svit';

export interface Lesartwahlmoeglichkeit {
	wert: string;
	/** Kurz, für Knopf und Verlauf. */
	bezeichnung: string;
	/** Im Satz, kleingeschrieben mit Artikel, etwa «das qualifizierte Mehr». */
	imSatz: string;
	/** Dasselbe im Dativ, etwa «dem qualifizierten Mehr». */
	imSatzDativ: string;
	/** Worauf sich diese Wahl stützt. */
	fundstelle: string;
	/** Was die Wahl im Saal bewirkt, mit Beispiel (Laienprüfung Block 2, H1). */
	wirkung?: string;
	/**
	 * Das Mehr, das diese Wahl verlangt, bei den Lesarten am Knoten (L2, L4, L6,
	 * L9, L11, L12, L17). Daran erkennt `wahlDesKnotens`, welche Wahl ein Knoten
	 * rechnet, und prüft `pruefeLesartenImRegelwerk`, dass `andere` die andere
	 * Wahl rechnet und an der aktuellen Fassung der Knoten die Vorgabe (Pendenz
	 * aus Block 1, Review DeepSeek: eine Fassung mit vertauschter Vorgabe blieb
	 * grün). Je Lesart verlangen die Wahlen deshalb verschiedene Mehr. Am Katalog
	 * und nicht am Knoten, weil L2 und L4 dieselben Wahlen haben, aber
	 * verschiedene Rechtsgrundlagen; die Rechtsgrundlage bleibt am Knoten.
	 */
	mehr?: Wahlmehr;
	/**
	 * Weitere Mehr derselben Wahl an anderen Knoten, wo eine Lesart an Knoten mit
	 * verschiedenem Mehr hängt (L17: Die strengere Auffassung verlangt im Zweck
	 * das qualifizierte Mehr, an der vereinbarten Verwendung die Zustimmung
	 * aller). `wahlDesKnotens` erkennt die Wahl an jedem davon; die Mehr der
	 * Wahlen einer Lesart dürfen sich nicht überschneiden, sonst wirft es.
	 */
	weitereMehr?: Wahlmehr[];
}

/** Was eine Wahl am Knoten rechnet, ohne Rechtsgrundlage und Schwellen. */
export interface Wahlmehr {
	typ: Ergebnistyp;
	kopfbasis: Kopfbasis;
	quotenbasis: Quotenbasis;
}

const EINFACHES_MEHR: Wahlmehr = { typ: 'einfaches_mehr', kopfbasis: 'anwesend_vertreten', quotenbasis: 'keine' };
const QUALIFIZIERTES_MEHR: Wahlmehr = {
	typ: 'qualifiziertes_mehr',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'alle_quoten'
};
const EINSTIMMIGKEIT_ALLER: Wahlmehr = { typ: 'einstimmigkeit', kopfbasis: 'alle_eigentuemer', quotenbasis: 'keine' };
/**
 * Die Einstimmigkeit der Anwesenden und Vertretenen (L12, Migration 187): Wer
 * weder da noch vertreten ist, zählt nicht mit. Das Gesetz kennt sie nicht als
 * eigenes Mehr; sie ist die milde Lesart von Art. 647e Abs. 1.
 */
const EINSTIMMIGKEIT_ANWESENDE: Wahlmehr = {
	typ: 'einstimmigkeit',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'keine'
};
/**
 * Das einfache Mehr aller Eigentümer ausser dem Beklagten (L9, Migration 188):
 * Wer weder da noch vertreten ist, zählt mit und wirkt wie ein Nein. Das Gesetz
 * nennt diese Bezugsgrösse im Wortlaut (ZGB Art. 649b Abs. 2).
 */
const MEHR_ALLE_AUSSER_BETROFFENE: Wahlmehr = {
	typ: 'einfaches_mehr',
	kopfbasis: 'alle_ausser_betroffene',
	quotenbasis: 'keine'
};

export interface Lesart {
	kennung: LesartKennung;
	/** Die Frage in Alltagssprache, wie sie auf der Einstellungsseite steht. */
	frage: string;
	/** Worum es geht, als Nebensatz mit «ob» für das Protokoll: «Ob …, ist umstritten». */
	gegenstand: string;
	/**
	 * Was nach einer Ablehnung zusätzlich gilt, wo das Gesetz einen eigenen Weg
	 * kennt (bei L4 die Bestellungsklage). Steht im Satz an die Leitung.
	 */
	nachAblehnung?: string;
	/**
	 * Was nach einer Annahme zusätzlich zu raten ist, die nach der anderen Lesart
	 * scheiterte (Fachprüfung Block 2, Runde 2, A). Steht im Satz an die Leitung.
	 */
	nachAnnahme?: string;
	/**
	 * Was nach einer Ablehnung statt «an einer nächsten Versammlung wieder
	 * traktandieren» steht, wo das nicht trägt: bei L3 die Frist von 14 Tagen
	 * (Fachprüfung Block 5, F5-2).
	 */
	stattNaechsterVersammlung?: string;
	/**
	 * Der ganze Rat nach einer Ablehnung, statt des allgemeinen Rats zur
	 * Anfechtung (L6, Fach- und Laienprüfung 05.11.2026, F1): Wo der Satz «Das
	 * Gericht hebt sie dann in der Regel nur auf» nicht trägt, weil offen ist,
	 * ob das Urteil die Änderung in Kraft setzt (Rz. 235a ad Art. 712m), stünde
	 * ein Anhang daneben im Widerspruch.
	 */
	ratNachAblehnung?: string;
	/**
	 * Derselbe Rat im Durchgang nach einem Rückkommen auf einen angenommenen
	 * Beschluss (B2b; Fachprüfung B2b-F-5): Dort hebt die Ablehnung den früheren
	 * Beschluss auf, und hebt das Gericht sie auf, gilt er nach dem Wortlaut des
	 * Rückkommens wieder. Die blosse Aufhebung genügt.
	 */
	ratNachAblehnungNachRueckkommen?: string;
	wahlen: Lesartwahlmoeglichkeit[];
	vorgabe: string;
	/** Ein Satz, warum die Vorgabe so gewählt ist. */
	warumVorgabe: string;
	/**
	 * Derselbe Grund, gekürzt (A5, Punkt 1b): wo ein Satz die Vorgabe beim
	 * Namen nennt, hat er keinen Platz für den ganzen Satz, und die Software
	 * ist kein Grund, sie zu nennen. Inhalt wie `warumVorgabe`, nur kürzer.
	 */
	vorgabeGrund: string;
	/**
	 * Wo die Lesart nicht gilt, wo man es erwarten könnte (bei L1 die Köpfe).
	 * Steht auf der Einstellungsseite unter der Begründung.
	 */
	geltung?: string;
	/**
	 * Die mögliche Folge der Wahl, die nicht die Vorgabe ist, wo Entscheid 0044
	 * eine nennt (zweiter Nachtrag, «Bei der milden Wahl»; bei L4 Entscheid
	 * 0048, Block B). Steht auf der Seite «Lesarten» unter dieser Wahl und auf
	 * der Karte vor der Abstimmung, wenn sie eingestellt ist.
	 */
	folgeMilderWahl?: string;
	/**
	 * Der ganze Rat nach einer Annahme, die nach der anderen Lesart scheiterte,
	 * statt des allgemeinen samt `nachAnnahme` (E1, L11; Fachprüfung E1 L11, F-2
	 * und F-7): wo der allgemeine Satz «Folgt das Gericht der anderen Lesart,
	 * hebt es ihn auf» zu fest ist oder ein Rat zum Zeitpunkt fehlt. Bei einer
	 * Lesart mit strenger Vorgabe kommt dieser Fall nur unter der milden Wahl
	 * vor, denn die strenge verlangt in jedem Punkt mehr.
	 */
	ratNachAnnahme?: string;
	/**
	 * Statt `ratNachAnnahme`, wo das dritte Ergebnis das andere Mehr nach der
	 * herrschenden Lehre erreicht (Nr 20, Lage 2; Fachfrage K5 Gruppe 2, F-2):
	 * an L11 ohne den Rat zur weiteren Versammlung für das qualifizierte Mehr.
	 */
	ratNachAnnahmeNachDerLehre?: string;
	/** Nur L13: `nachAnnahme` an der Wahl einer Bewirtschaftung (Nr 20, DE-F-4; K4-F-8). */
	nachAnnahmeBeiDerWahl?: string;
	/**
	 * Ein Satz für das Protokoll am Ausgang, nach einer Annahme, die nach der
	 * anderen Lesart scheiterte (E1, L12; Laienprüfung E1 L12, L-1): Wer
	 * abwesend war, liest nur das Protokoll, und ab ihm läuft seine Frist.
	 */
	protokollNachAnnahme?: string;
	/**
	 * Ein Satz für das Protokoll am Ausgang, nach einer Ablehnung, die nach der
	 * anderen Lesart angenommen wäre (Fachprüfung E1 L10, F-4): Wer nur das
	 * Protokoll liest, hält «wäre angenommen gewesen» sonst für eine Ermächtigung.
	 */
	protokollNachAblehnung?: string;
	/**
	 * Unter welcher Wahl `folgeMilderWahl` auf der Seite «Lesarten» steht, wo es
	 * nicht die Wahl ist, die nicht die Vorgabe ist (L13: Die milde Wahl ist dort
	 * die Vorgabe; Endfassung Block C, Abschnitt 1, «Folge der Vorgabe»). Fehlt
	 * das Feld, steht sie unter jeder Wahl ausser der Vorgabe.
	 */
	folgeUnter?: string;
	/**
	 * Der ganze Rat nach einer Ablehnung, die nach der anderen Wahl angenommen
	 * wäre, nur an den notwendigen baulichen Massnahmen (L13; Endfassung Block C,
	 * Abschnitt 1): Dort steht der Weg ans Gericht nach ZGB Art. 647 Abs. 2
	 * Ziff. 1 offen. Ersetzt den allgemeinen Rat samt `nachAblehnung`.
	 */
	ratNachAblehnungBeiNotwendigenArbeiten?: string;
	/** Der Zusatz zu `protokollNachAblehnung`, nur an den notwendigen baulichen Massnahmen (L13). */
	protokollNachAblehnungBeiNotwendigenArbeiten?: string;
	/**
	 * Der Grund der Verkündung an die Leitung nach einer Ablehnung, die nach der
	 * anderen Wahl angenommen wäre, hinter «Verkündet wird nach der Einstellung
	 * Ihrer Gemeinschaft die Ablehnung:» (`ZAEHLBASIS_VERKUENDET`) und vor dem Rat
	 * (L10; Laienprüfung E1 L10, L-1; Auftrag «Texte nach 0047», Punkt 3b). Wie
	 * bei L9 über 1a.
	 */
	verkuendetNachAblehnung?: string;
}

/**
 * S15, F4a (L5, C1; Endfassung, Laien N6): der Kern zur Wahl «Ein Drittel
 * genügt» (Entscheid 0039; Fachprüfung F3b, H-3). Rz. 33 ad Art. 712p nimmt
 * Nichtigkeit an, wenn die Versammlung willentlich trotz schwerer Verletzung
 * der Beschlussfähigkeit beschliesst («nur 15% der Wertquoten waren
 * vertreten»); Rz. 50: an der zweiten Versammlung zählen die Wertquoten nicht;
 * Handschin/Wyttenbach S. 78: schon die Verletzung einer Anwesenheitsvorschrift
 * des Reglements. Rz. 33a mit BGE 143 III 537 E. 4.2.4 (Fachprüfung Runde 2,
 * F-9): nicht zwingend nichtig. Ob die gewählte Lesart «bewusst» ist, sagt
 * keine Stelle.
 */
export const L5_DRITTEL_KERN =
	'Ob das genügt, ist nicht geklärt. Genügt es nicht, kann ein solcher Beschluss angefochten werden. Er kann ' +
	'sogar nichtig sein, also ungültig auch ohne Anfechtung und auch nach Ablauf der Frist dafür. Wann das so ' +
	'ist, beurteilt die Lehre verschieden. Der SVIT-Kommentar nimmt Nichtigkeit an, wenn eine Versammlung ' +
	'bewusst trotz einer schweren Verletzung der Beschlussfähigkeit beschliesst (Rz. 33 ad Art. 712p). Sein ' +
	'Beispiel: nur 15 % der Wertquoten vertreten. Das ist ein Beispiel, keine Grenze, und an der zweiten ' +
	'Versammlung zählen die Wertquoten nicht mit (Rz. 50). Handschin/Wyttenbach zählen schon die Verletzung ' +
	'einer Anwesenheitsvorschrift des Reglements zu den nichtigen Beschlüssen (S. 78). Ob das für eine ' +
	'Versammlung gilt, die nach der Wahl «Ein Drittel genügt» beschliesst, hat kein Gericht entschieden.';

/** S15, F4a (L5; Endfassung), Ort 2: der Einschub zur Nichtigkeit in `warumVorgabe`. */
export const L5_NICHTIG_UNTER_UMSTAENDEN = 'unter Umständen sogar nichtig sein (Rz. 33 ad Art. 712p)';

/** Die Frage zu L15, auch für den Wächter am Handbuch (Migration 194). */
export const L15_FRAGE =
	'Zählt die Stimme, die eine Mitberechtigte für ihre eigene gemeinsame Einheit führt, zur Höchstzahl der ' +
	'Vollmachten, die Ihr Reglement erlaubt?';

/** Die Frage zu L16 (Migration 194). */
export const L16_FRAGE =
	'Verliert eine erste Versammlung ihre Beschlussfähigkeit, nachdem sie schon beschlussfähig war, und wird ' +
	'vertagt: Ist die nächste Versammlung eine neue erste oder eine zweite?';

/**
 * Der Zusatz in der Einladung zu einer zweiten Versammlung, die nur nach L16
 * eine zweite ist (Migration 194; `beschlussfaehigkeitssatz`).
 */
export const L16_EINLADUNG =
	// Laienprüfung 16.11.2026, L-11: wer gewählt hat, was es heisst, was zu tun ist.
	'Die vertagte Versammlung war schon beschlussfähig und hat die Beschlussfähigkeit danach verloren. Dass ' +
	'trotzdem ein Drittel genügt, beruht auf einer Einstellung, die die Verwaltung für die Gemeinschaft gewählt ' +
	'hat. Gesetz und Gerichte regeln den Fall nicht ausdrücklich. Erreichen die Anwesenden und Vertretenen nicht, ' +
	// Laienprüfung Runde 2, R2-L-5: die Schwelle einer ersten in Worten; Fachprüfung R2-F-3.
	'was eine erste Versammlung braucht, könnte ein Beschluss deshalb angefochten werden. Nach Gesetz braucht eine ' +
	'erste die Hälfte aller Eigentümer, mindestens zwei, mit zusammen der Hälfte der Wertquoten. Kommen Sie ' +
	'selbst oder lassen Sie sich vertreten.';

/**
 * Der Hinweis an die Leitung einer zweiten nur nach L16, vor einer Abstimmung, wenn weniger da
 * sind, als eine erste braucht (Entscheid 0073, K3 Block C, Erhebung N19). Einladung, Protokoll
 * und Siegel sagen es schon; die Leitung sah es im Saal nicht, anders als bei L5 für neue
 * Traktanden.
 */
export const L16_SAAL =
	'Diese Versammlung ist nur nach einer Einstellung Ihrer Gemeinschaft eine zweite (Lesart L16): Die ' +
	'vertagte war schon beschlussfähig. Jetzt sind nicht so viele Eigentümer mit so vielen Wertquoten da oder ' +
	'vertreten, wie eine erste braucht. Sieht ein Gericht diese Versammlung als neue erste an, kann ein ' +
	// Fachprüfung K3C-F-1: der Vorbehalt der Nichtigkeit wie in `L16_FOLGE`; Laien K3C-L-7: der Ausweg.
	'Beschluss angefochten werden. Ob er sogar nichtig sein kann, also ungültig auch ohne Anfechtung, beurteilt ' +
	'die Lehre verschieden (SVIT-Kommentar Rz. 31 bis 33 ad Art. 712p). Kommen noch Eigentümer dazu oder legen ' +
	'Vollmachten vor, bis so viele da sind wie an einer ersten, stellt sich die Frage nicht. Sagen Sie das der ' +
	'Versammlung vor der Abstimmung; das Protokoll hält bei jedem angenommenen Beschluss fest, ob die ' +
	'Beschlussfähigkeit einer ersten erreicht war.';

/** Ob der Hinweis `L16_SAAL` gilt: eine zweite nur nach L16, ohne das Quorum einer ersten. */
export function l16SaalHinweis(v: { stufe: string; stufeNachLesart?: boolean }, ersteErreicht: boolean): string | null {
	return v.stufe === 'zweite' && v.stufeNachLesart === true && !ersteErreicht ? L16_SAAL : null;
}

/** Die Stufe im Kopf des Protokolls einer solchen zweiten (Migration 194). */
export const L16_PROTOKOLLSTUFE =
	// Entscheid 0062 (K5, Gruppe 1): die Feststellung und die offene Frage, nicht wer was eingestellt hat
	// (Fachprüfung Vorfrage K5 G1, Frage 4).
	// Laienprüfung K5 G1, L-2: wovon ein Drittel.
	'Zweite Versammlung nach ZGB 712p Abs. 3. Die vertagte Versammlung war schon beschlussfähig; ob danach ' +
	'trotzdem ein Drittel der Eigentümer genügt, ist nicht geklärt. Bei jedem angenommenen Beschluss steht, ob die ' +
	'Beschlussfähigkeit einer ersten Versammlung erreicht war.';

/** Die Zeile im Nachweis (Siegel) einer solchen zweiten (Migration 194). */
export const L16_SIEGELZEILE = 'Folgeversammlung (Lesart L16): Zweite Versammlung; die vertagte war schon beschlussfähig.';

/**
 * Die mögliche Folge der Wahl «Zweite Versammlung» (Entscheid 0044, zweiter
 * Nachtrag; Entscheid 0054 Punkt 3). Steht auf der Seite «Lesarten» unter der
 * Wahl und im Ausklapper «Vertagen», wenn sie wirkt.
 */
export const L16_FOLGE =
	// Laienprüfung L-7 (ohne «Vorgabe»), L-8 (der Ausweg); Fachprüfung F2 und F-6: Nichtigkeit wie
	// bei L5 eingeordnet, mit Rz. 31 und 33 ad Art. 712p.
	// Fachprüfung Runde 2, R2-F-3 (die Wertquoten gehören zur Hürde) und R2-F-4 (Rz. 32).
	// Schritt 7, S4-2: zwei Sätze mit 204 und 197 Zeichen, deshalb geteilt.
	'Sieht ein Gericht die Folgeversammlung als neue erste an, kann ein Beschluss angefochten werden. Das gilt, ' +
	'wenn für ihn nicht so viele Eigentümer mit so vielen Wertquoten da oder vertreten waren, wie eine erste braucht. Ob er ' +
	'sogar nichtig sein kann, also ungültig auch ohne Anfechtung, beurteilt die Lehre verschieden. Im Zweifel ' +
	'gilt ein solcher Beschluss als anfechtbar (SVIT-Kommentar Rz. 31 bis 33 ad Art. 712p). Erreicht die ' +
	'Folgeversammlung, was eine erste braucht, stellt sich die Frage nicht.';

// ── L17: Bezahlung aus dem Erneuerungsfonds ─────────────────────────────────
// Jeder Satz, der eine Leserin erreicht, als eigene Konstante für die Laien- und
// Fachprüfung (Produktentscheid 17.11.2026; SVIT-Kommentar Rz. 137 bis 139 ad
// Art. 712l, Rz. 27 und 78a ad Art. 712g).

/** Die Frage zu L17 auf der Seite «Lesarten». */
export const L17_FRAGE =
	'Mit welchem Mehr wird über die Bezahlung einer Arbeit aus dem Erneuerungsfonds entschieden, wenn Reglement ' +
	'und Errichtungsbeschluss es nicht sagen?';

/** Worum es geht, als Nebensatz mit «ob» für das Protokoll. */
export const L17_GEGENSTAND =
	// Fachprüfung Runde 2, R2-F-1: auch der Streit an der vereinbarten Verwendung.
	'ob die Bezahlung einer Arbeit aus dem Erneuerungsfonds das qualifizierte Mehr braucht oder das einfache Mehr ' +
	'nach Köpfen genügt, und ob eine bei der Schaffung vereinbarte weitere Verwendung die Zustimmung aller braucht';

export const L17_STRENG_BEZEICHNUNG = 'Strengere Auffassung';
export const L17_SVIT_BEZEICHNUNG = 'Nach dem SVIT-Kommentar';

/**
 * Der Rat nach einer Annahme, die nur nach der eingestellten Wahl besteht (Block c3d; Laien C1-L-7, Fachfrage C3D-F-1).
 * Der allgemeine Rat sagte nur «Er gilt ab heute», und die Leitung hätte sofort aus dem Fonds bezahlt. Wie an L1 erst nach
 * den Fristen; die Rechnung bleibt geschuldet, wenn über die Arbeit eigens beschlossen wurde (C3D-F-1-1), fällige
 * Rechnungen fristgerecht (Rz. 39, 48 ad Art. 712s; C3D-F-1-2). Was nach einer Aufhebung mit dem Fonds geschieht, steht
 * nicht im Bestand; getragen ist, dass die Versammlung neu beschliesst (Rz. 235 ad Art. 712m; C3D-F-1-3). Eine
 * Aufhebung wirkt zurück (Rz. 234); ob sie bei einem gemeinsamen Antrag nur die Bezahlung trifft, steht nicht im Bestand.
 */
const L17_NACH_ANNAHME =
	// Runde 1 (Laien C3D-L-3): Rechnung und Vergabe vor der langen Wartezeit, sonst las sie niemand mehr. L-4: wann der
	// Fonds trotzdem zahlt (der Beschluss gilt, Rz. 48 ad Art. 712s), und dass die Rückführung offen ist (F-1-3). L-5,
	// Fach C3D-R1-F-2: Dringliches veranlasst die Bewirtschaftung von sich aus (ZGB Art. 712s Abs. 1). Runde 2 (Fach
	// C3D-R2-F-1): wie der Betrag zurückkommt, legt der neue Beschluss fest (Rz. 235 ad Art. 712m, Rz. 47 f. ad
	// Art. 712s), statt «nicht geklärt»; F-2, Laien R2-L-4: nur die Notmassnahme (Rz. 27a ad Art. 712s); Laien R2-L-1:
	// wer nachfragt, wie an L13 (`ENTSCHEID_AN_DIE_BEWIRTSCHAFTUNG`).
	'Wollen Sie sicher gehen, stellen Sie das Protokoll rasch und nachweisbar allen zu; aus dem Fonds wird dann erst ' +
	'bezahlt, wenn die Fristen abgelaufen sind und nichts gekommen ist. Wurde über die Arbeit eigens beschlossen, schuldet ' +
	'die Gemeinschaft die Rechnung ohnehin; offen ist nur, ob der Fonds sie trägt. Ist eine Rechnung vorher fällig, bezahlt ' +
	'die Bewirtschaftung sie fristgerecht: aus den laufenden Mitteln, wenn Ihr Reglement das zulässt, sonst aus dem Fonds. ' +
	'Das darf sie, denn der Beschluss gilt. Hebt ein Gericht ihn auf, beschliesst die Versammlung neu, woraus bezahlt ' +
	// Runde 3 (Fach C3D-R3-F-2, F-3; Codeprüfung c3d, niedrig 5): nur wenn der Fonds schon bezahlt hat; «davon» bindet
	// das Eilige an den gemeinsamen Antrag; der Übergang zur Wartezeit ohne zweite Zeitangabe.
	'wird. Hat der Fonds schon bezahlt und soll er es nicht tragen, legt sie zugleich fest, wie der Betrag in den Fonds ' +
	'zurückkommt. Standen Arbeit und Bezahlung in einem Antrag, kann die Aufhebung auch die Arbeit treffen; vergeben Sie ' +
	'sie dann erst, wenn die Fristen abgelaufen sind und nichts gekommen ist. Was davon eilt, etwa eine Notabdichtung, ' +
	'weil Wasser ins Gebäude dringt, veranlasst die Bewirtschaftung auch vorher (ZGB Art. 712s Abs. 1). So erfahren Sie, ' +
	`ob nach Ablauf der Fristen etwas gekommen ist: ${WARTEZEIT_KURZ} ` +
	ENTSCHEID_AN_DIE_BEWIRTSCHAFTUNG;

/** Was die strengere Auffassung bewirkt (Vorgabe). */
export const L17_STRENG_WIRKUNG =
	'Die Bezahlung braucht das qualifizierte Mehr. Eine mildere Regel der Gemeinschaft genügt nicht, eine ' +
	'strengere gilt. Auch eine bei der Schaffung des Fonds vereinbarte weitere Verwendung genügt nicht; dafür ' +
	'braucht es die Zustimmung aller.';

/** Was die Wahl nach dem SVIT-Kommentar bewirkt. */
export const L17_SVIT_WIRKUNG =
	'Es genügt das einfache Mehr nach Köpfen; die Wertquoten zählen nicht. Eine mildere oder strengere Regel für ' +
	'genau diesen Fall gilt. Dasselbe Mehr gilt für eine weitere Verwendung, die bei der Schaffung des Fonds ' +
	'ausdrücklich vereinbart wurde (Rz. 138, 139).';

// Fachprüfung Runde 2, R2-F-7: die Begründung bei Eigenmann, das Ergebnis auch bei Piccinin.
export const L17_STRENG_FUNDSTELLE =
	'Eigenmann nach SVIT-Kommentar Rz. 139 ad Art. 712l: eine wichtigere Verwaltungshandlung (ZGB ' +
	'Art. 647b Abs. 1), im Ergebnis ebenso Piccinin. Zur vereinbarten Verwendung Bloch nach Rz. 138. Zur milderen Regel ZGB Art. 712g Abs. 2 ' +
	'mit Rz. 27 und 78a ad Art. 712g';

export const L17_SVIT_FUNDSTELLE = 'Wermelinger, SVIT-Kommentar 2023, Art. 712l Rz. 137 bis 139';

/** Der Grund der Vorgabe, kurz. */
export const L17_VORGABEGRUND =
	// Fachprüfung Runde 2, R2-F-1: An der vereinbarten Verwendung ist das qualifizierte Mehr nicht sicher.
	'Ein Beschluss mit qualifiziertem Mehr besteht im gewöhnlichen Zweck nach beiden Auffassungen. Für eine bei der ' +
	'Schaffung vereinbarte weitere Verwendung besteht nur ein Beschluss, dem alle zugestimmt haben.';

/** Der Grund der Vorgabe, ausführlich. */
export const L17_WARUM_VORGABE =
	'Das Gesetz sagt nicht, mit welchem Mehr über die Bezahlung aus dem Fonds entschieden wird. Eigenmann hält sie ' +
	'für eine wichtigere Verwaltungshandlung und verlangt das qualifizierte Mehr; ebenso Piccinin. Der ' +
	'SVIT-Kommentar lässt im Rahmen des Zwecks das einfache Mehr nach Köpfen genügen (Rz. 139 ad Art. 712l). ' +
	'Bloch hält eine bei der Schaffung vereinbarte weitere Verwendung für unzulässig (nach Rz. 138). Votum ' +
	'rechnet im Zweifel streng, weil ein so gefasster Beschluss nach beiden Auffassungen besteht.';

/** Wo die Einstellung gilt, und was sie an den Regeln der Gemeinschaft bewirkt. */
export const L17_GELTUNG =
	'Die Einstellung gilt für die Bezahlung einer Arbeit aus dem Fonds im gewöhnlichen Zweck und für eine weitere ' +
	'Verwendung, die bei der Schaffung des Fonds vereinbart wurde. Für die Arbeit selbst gilt das Mehr des ' +
	'Vorhabens. Ausserhalb des Zwecks ohne Vereinbarung braucht die Bezahlung nach beiden Auffassungen die ' +
	'Zustimmung aller. Nach der strengeren Auffassung wendet Votum eine Regel Ihres Reglements nur an, wenn sie in ' +
	'keiner Hinsicht milder ist, auch eine für alle wichtigeren Verwaltungshandlungen. Nach dem SVIT-Kommentar ' +
	'wendet es nur eine Regel an, die eigens für diesen Fall hinterlegt ist, milder wie strenger.';

/** Die mögliche Folge der Wahl nach dem SVIT-Kommentar. */
export const L17_FOLGE =
	'Nach der strengeren Auffassung braucht die Bezahlung das qualifizierte Mehr. Ein Beschluss, der nur das ' +
	// Runde 3 (R3-F-4): mit dem Beginn der Frist wie an den übrigen Lesarten.
	'einfache Mehr erreicht, kann dann innert eines Monats angefochten werden, seit man davon weiss. Sicher ist ein Beschluss, der auch ' +
	'das qualifizierte Mehr erreicht. Für eine weitere Verwendung, die bei der Schaffung des Fonds vereinbart ' +
	'wurde, ist nur ein Beschluss sicher, dem alle zugestimmt haben.';

/**
 * Hinter dem sicheren schriftlichen Weg an L2 und L6 (Block c2; Fach K5G5 H-2, Fachfrage C2-F-4-1): Ein Reglement
 * kann den Zirkulationsbeschluss ausschliessen (Rz. 127 ad Art. 712m); dann muss eine Versammlung einberufen werden
 * (Rz. 125), an der alle da oder vertreten sind, wie `REGLEMENT_SCHLIESST_AUS` (Fassung 2026-10-29). Kerntext, kein
 * Regelwerk: gilt für alle Fassungen, ausgewiesene Ausnahme von AD-4, weil «sicher» unter einer solchen Klausel
 * nicht stimmt. `wie` ist das Verb des Satzes davor («wird sie», «gilt sie»).
 */
export const SCHRIFTLICH_AUSGESCHLOSSEN = (wie: string): string =>
	// Block c3b (Laien C2-L-20; Fachfrage C3B-F-5-1): wonach man im Reglement sucht; der Kommentar sagt
	// «Zirkulationsbeschluss», die Gerichte «Zirkularbeschluss».
	'Ihr Reglement kann das ausschliessen, etwa unter «Zirkularbeschluss» oder «Beschlussfassung ohne Versammlung». ' +
	`Tut es das, ${wie} sicher, wenn an einer Versammlung alle da oder vertreten sind und ` +
	'zustimmen (SVIT-Kommentar Rz. 125, 127 ad Art. 712m).';

/**
 * Hinter jedem sicheren Weg, der «mehr als die Hälfte aller Eigentümer» verlangt: an L11 (Block c1; Fachprüfung
 * F1-R3-F-1, Fachfrage C1, Frage 3 und C1-F-3-1): Zählt die Gemeinschaft die Köpfe je Einheit (`kopfgewicht`;
 * Rz. 186 ad Art. 712m, BGE 143 III 537 E. 4.2.3 und 4.2.4), heisst «Eigentümer» hier Einheiten. Seit Block c3c
 * auch an L13, auf der Karte der Leitung und ab 2026-12-13 im Kasten «Reglement» (Fachfrage C1-F-N-1, C3C-F-1-1);
 * im Regelwerk derselbe Wortlaut als `JE_EINHEIT` der Fassung 2026-12-13. Kerntext, kein Regelwerk: gilt für alle
 * Fassungen.
 */
export const L11_JE_EINHEIT =
	// Ab Block c3c (Laien C1-L-9; Fachfrage C3C-F-1-3): wo man die Einstellung sieht, und die Nebenobjekte, die das
	// Reglement oft ausnimmt (ohne den Satz sähe 13 von 20 sicher aus, richtig gezählt 5 von 10).
	'Ist für Ihre Gemeinschaft «Eine Kopfstimme je Einheit» eingestellt (Seite der Gemeinschaft, Kasten «So wird ' +
	'gezählt»), zählen Sie auch hier je Einheit. ' +
	'Einstellplätze und andere Nebenobjekte zählen dabei nur, wenn auch «Nebenobjekte tragen eine eigene Kopfstimme» ' +
	'eingestellt ist.';

/**
 * Derselbe Satz am qualifizierten Mehr ab der Fassung 2026-12-16 (Migration 204; Entscheide 0084 und 0087): Je
 * Einheit zählen die Köpfe dort nur mit dem Häkchen «Gilt auch für das qualifizierte Mehr» (`qualifiziertJeEigentuemer`
 * in `entscheidbaum.ts`; BGE 144 III 510 E. 2.2.4). Im Regelwerk derselbe Wortlaut als `JE_EINHEIT_QUALIFIZIERT` der
 * Fassung 2026-12-16. **Am Rat zu L11 für alle Fassungen:** Er rät zu einer Bestätigung an einer weiteren Versammlung,
 * und deren Traktandum wird unter der jüngsten Fassung hergeleitet. Kerntext, kein Regelwerk.
 */
export const L11_JE_EINHEIT_QUALIFIZIERT =
	// Runde 1 (Fach K6B-F-1, F-2; Laien K6B-L-3, L-4): ohne Häkchen ist offen, nicht ausgeschlossen, dass je Einheit
	// gilt; ganz sicher nur nach beiden Zählungen. Die Nebenobjekte betreffen nur die Zählung je Einheit.
	// Runde 2 (Fach K6B-R2-F-1, F-2; Laien K6B-R2-L-3, L-4): die Bedingung «je Einheit» auch im zweiten Satz, «beide
	// Einstellungen», und der Einstellplatz nur als eigene Einheit (Rz. 181 ad Art. 712m; Art. 712o Abs. 1).
	'Zählt Ihre Gemeinschaft je Einheit und ist dazu «Gilt auch für das qualifizierte Mehr» eingestellt, zählen Sie ' +
	'auch hier je Einheit. Zählt sie je Einheit, fehlt dort aber dieses Häkchen, ist der Beschluss ganz sicher nur, ' +
	'wenn er die Mehrheit je Eigentümer und je Einheit gezählt erreicht. Beide Einstellungen stehen auf der Seite der ' +
	'Gemeinschaft im Kasten «So wird gezählt». Je Einheit zählen Einstellplätze und andere Nebenobjekte nur, wenn ' +
	'auch «Nebenobjekte tragen eine eigene Kopfstimme» eingestellt ist. Je Eigentümer hat auch eine Stimme, wem nur ' +
	'ein Einstellplatz als eigene Einheit gehört.';

/**
 * Wo ein Satz einfaches und qualifiziertes Mehr zugleich meint (die Seite «Lesarten» zu L13, die allgemeine Erklärung
 * des Wortlauts ab der Fassung 2026-12-16 als `JE_EINHEIT_ALLGEMEIN`): `L11_JE_EINHEIT` mit dem Satz zum Häkchen
 * dazwischen (Entscheid 0087). Kerntext, kein Regelwerk.
 */
export const L11_JE_EINHEIT_ALLGEMEIN =
	// Runde 1 (Fach K6B-F-2; Laien K6B-L-3): wie am qualifizierten Mehr, beide Zählungen ohne Häkchen.
	'Ist für Ihre Gemeinschaft «Eine Kopfstimme je Einheit» eingestellt (Seite der Gemeinschaft, Kasten «So wird ' +
	'gezählt»), zählen Sie auch hier je Einheit. ' +
	'Beim qualifizierten Mehr gilt das nur, wenn auch «Gilt auch für das qualifizierte Mehr» eingestellt ist. Zählen ' +
	'Sie je Einheit ohne dieses Häkchen, ist ein solcher Beschluss ganz sicher nur, wenn er die Mehrheit je ' +
	'Eigentümer und je Einheit gezählt erreicht. ' +
	'Je Einheit zählen Einstellplätze und andere Nebenobjekte nur, wenn auch «Nebenobjekte tragen eine eigene ' +
	'Kopfstimme» eingestellt ist.';

/**
 * Der Satz zur Kopfstimme je Einheit an einem sicheren Weg zum Mehr eines Traktandums: am gesetzlichen qualifizierten
 * Mehr ab der Fassung 2026-12-16 `L11_JE_EINHEIT_QUALIFIZIERT`, sonst `L11_JE_EINHEIT`. Die Bedingung rechnet der
 * Aufrufer mit `QUALIFIZIERT_JE_EINHEIT_AB` aus `entscheidbaum.ts` (das hier nicht eingebunden werden kann, es bindet
 * diese Datei ein).
 */
export function jeEinheitAmSicherenWeg(qualifiziertAbDerFassung: boolean): string {
	return qualifiziertAbDerFassung ? L11_JE_EINHEIT_QUALIFIZIERT : L11_JE_EINHEIT;
}

/**
 * Hinter dem sicheren Weg an der Ausschlussklage (L9, L10; Fachfrage C3C-F-1-2): Votum zählt dort je Einheit, wenn
 * die Gemeinschaft so zählt (`zaehlweiseFuer` nimmt nur die Einsprache aus); ob ein Anteilsstimmrecht die
 * Ermächtigung nach Art. 649b Abs. 2 erfasst, sagt der Bestand nicht (Wortlaut «wenn nichts anderes vereinbart ist»;
 * Rz. 206 ad Art. 712a). Kerntext, gilt für alle Fassungen.
 */
export const L9_JE_EINHEIT =
	// Runde 1 (Laien C3C-L-5, Fach C3C-R1-F-2): «beide Zählweisen» heisst in Votum sonst Anwesende oder alle (L13);
	// die gemeinsame Wohnung des Beklagten bleibt nach L10 in der Zahl; die Nebenobjekte wie an L11.
	'Ist für Ihre Gemeinschaft «Eine Kopfstimme je Einheit» eingestellt, ist nicht geklärt, ob das auch für diese ' +
	'Ermächtigung gilt. Ganz sicher ist sie, wenn die Ja-Stimmen zweierlei erreichen. Je Eigentümer gezählt, sind es ' +
	'mehr als die Hälfte aller Eigentümer ausser dem Beklagten. Je Einheit gezählt, sind es mehr als die Hälfte aller Einheiten ' +
	'ausser denen, die ihm allein gehören. Nebenobjekte zählen dabei nur, wenn «Nebenobjekte tragen eine eigene Kopfstimme» eingestellt ist.';

/**
 * Hinter `L9_JE_EINHEIT`, überall, wo es steht (Schritt 7, A-3; Fachfrage S7F-2, Laien S7L-2): Unter einer Regel «Köpfe
 * zählen nicht» zählt Votum an der Ermächtigung nach dem Gesetz. Die Karte rechnet ein Mehr mit Köpfen und ordnet
 * Regeln ein (`einordnen`); eine Regel ohne Köpfe ist dagegen «gemischt» und wird nicht angewandt (`wendeReglementAn`,
 * gemessen in `fassung-2026-12-19.test.ts`). Ob die Regel des Reglements trotzdem gilt, ist offen wie die Kopfstimme je
 * Einheit; der sichere Weg erreicht beides. Kerntext, gilt für alle Fassungen.
 */
export const L9_WERTQUOTEN =
	'Zählt Ihr Reglement das Mehr allein nach Wertquoten, ist ebenso nicht geklärt, ob das für diese Ermächtigung gilt. ' +
	'Votum zählt hier die Köpfe nach dem Gesetz. Ganz sicher ist sie, wenn die Ja-Stimmen zudem die Schwelle Ihres ' +
	'Reglements bei den Wertquoten erreichen. Das rechnen Sie selbst nach; die Wertquoten des Beklagten und der ' +
	'Angehörigen im Ausstand zählen dabei mit, wie ein Nein.';

/**
 * Der Rat an L11 nach einer Annahme mit dem einfachen Mehr, die das
 * qualifizierte verfehlte: Anfang und Schluss, gleich in beiden Fassungen
 * (`ratNachAnnahme`, `ratNachAnnahmeNachDerLehre`; Nr 20). Der Fristsatz ist
 * `ANFECHTUNGSFRIST` aus `auszaehlung.ts`, wörtlich (Test).
 */
const L11_RAT_GILT_KURZ =
	'Er gilt ab heute, bis ein Gericht ihn aufhebt. ' +
	'Wer nicht zugestimmt hat, kann ihn beim Gericht anfechten, innert eines Monats, seit er davon weiss: wer hier oder vertreten ist, ab heute, wer weder da noch vertreten war, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. Art. 75). ';
const L11_RAT_GILT =
	L11_RAT_GILT_KURZ +
	'Folgt das Gericht der anderen Lesart, kann es ihn aufheben, auch rückwirkend für einen Prozess, der schon läuft (SVIT-Kommentar Rz. 234 ad Art. 712m). ';
/**
 * Block c3d (Laien C1-L-11; Fachfrage C3D-F-6-1): Bei laufender Frist für die Klage las die Leitung, sie müsse auf die
 * weitere Versammlung warten. Allgemein «eine Frist», nicht nur die des Gerichts, wie die Karte seit 2026-11-10 («Eilt
 * die Klage, etwa weil eine Frist abläuft»); ohne «auf anwaltlichen Rat» als Bedingung, sonst widerspräche es `EILE`.
 */
const L11_FRIST_LAEUFT =
	'Läuft schon eine Frist für die Klage, etwa eine des Gerichts oder eine Verjährung, handelt die Bewirtschaftung in ' +
	'dieser Frist und wartet nicht auf die weitere Versammlung.' +
	// Block c3h (Fachfrage C3H-F-6-1): Der Satz steht an der Leitung ohne den Absatz der Karte ab 2026-12-15 und gilt für
	// alle Fassungen; ohne Bewirtschaftung hatte er kein Subjekt. Eigener Satz wegen der Satzlänge. Runde 1 (Fach
	// C3H-R1-F-6, Laien C3H-L-12): Vor 2026-12-15 hat der Beschluss niemanden bestimmt, und die Karte dort sagt nichts.
	// Runde 2 (Fach C3H-R2-F-6, Laien R2-L-8): auch die Verjährung (Rz. 105 ad Art. 712a).
	' Gibt es keine Bewirtschaftung, handelt, wer im Beschluss dazu bestimmt ist. ' +
	// Runde 3 (Fach C3H-R3-F-1): L11 gilt für jeden Prozess, die Betreibung nur für Geld (OR Art. 135 Ziff. 2). Runde 4
	// (Fach R4-F-1, Laien R4-L-3): die Bedingung für beide Sätze, mit der Grundlage.
	'Ist niemand bestimmt, handelt im dringenden Fall eine Eigentümerin für die Gemeinschaft (ZGB Art. 647 Abs. 2 ' +
	'Ziff. 2). Läuft eine Frist des Gerichts, beantragt sie vor ihrem Ablauf eine Erstreckung (ZPO Art. 144 Abs. 2). ' +
	'Droht die Verjährung, unterbricht sie diese, bei Geld mit einer Betreibung, sonst mit einem Schlichtungsgesuch (OR ' +
	'Art. 135 Ziff. 2).';
/**
 * Codeprüfung c3e, M1: «danach» las sich als «erst nach der Klage» (Laien C3C-R8-L-1, an der Karte ab 2026-12-14
 * behoben); Kerntext an der Leitung für alle Fassungen, nicht im Protokoll. Runde 5 (Fach C3E-R5-F-1, F-2; Laien
 * R5-L-1): «sicherheitshalber», auch für die Verteidigung, und die Vollmachten, an denen das qualifizierte Mehr scheiterte.
 */
const L11_FRIST_WARTET_NICHT =
	`${L11_FRIST_LAEUFT} Laden Sie sicherheitshalber trotzdem sofort zur weiteren Versammlung ein, nicht erst, wenn die ` +
	'Bewirtschaftung gehandelt hat. Bitten Sie die Abwesenden vorher um eine Vollmacht. ';
/**
 * Runde 1 (Fach C3D-R1-F-1): Nach der Lehre braucht es ohne Anfechtung keine weitere Versammlung, also kein
 * «trotzdem»; die Bestätigung nach einer Anfechtung sagt der Rat schon davor (Codeprüfung c3d, niedrig 4).
 */
const L11_FRIST_WARTET_NICHT_NACH_DER_LEHRE = `${L11_FRIST_LAEUFT} `;
const L11_RAT_KARTE =
	'Wie die Bewirtschaftung jetzt vorgeht und wann eine weitere Versammlung nötig wird, steht in den Hinweisen der Karte «Bewirtschaftung zur Prozessführung ermächtigen».';

/** Der abwägende Rat von L13 nach einer Annahme (Block C; K5 Gruppe 6, Nr 132). */
const L13_NACH_ANNAHME =
	'Die Zählung folgt der herrschenden Lehre; ob Sie mit der Ausführung zuwarten, wägen Sie am Geschäft ' +
	'ab. Wollen Sie sicher gehen, stellen Sie das Protokoll rasch und nachweisbar allen zu, etwa eingeschrieben. ' +
	// Seit b2a die Nachfrage einige Wochen nach der Frist und was gilt, wenn nichts gekommen ist, statt «warten, bis
	// keine Mitteilung eingegangen ist» (Codeprüfung b2a, 1; B2A-R1-L-1, R2-L-2). Block c3d (Laien C1-L-12): in der
	// Sie-Form wie der erste Satz und die Kurzform `WARTEZEIT_KURZ`; mit «er» war offen, wer wartet und fragt.
	'Warten Sie dann, bis die Frist für alle abgelaufen ist. Einige Wochen danach fragen Sie die Bewirtschaftung, nach einem Wechsel auch ' +
	'die bisherige, ob Post der Schlichtungsbehörde oder des Gerichts gekommen ist. ' +
	// Block c3a (Laien B2A-R3-L-2; Fachfrage C3A-F-3-1): der Weg über die Schlichtungsbehörde wie die Kurzform.
	// Runde 1 (C3A-L-4): wo man die Stelle erfährt.
	'Antwortet eine nicht oder nicht sicher, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. ' +
	// Runde 2 (Fach C3A-R2-F-3): nicht die für Miete.
	'Welche Stelle das ist, sagt die Gemeinde; die für Miete ist es nicht. ' +
	// Runde 3 (C3A-R3-L-2): warum Wochen, wie die Kurzform.
	'Ein Gesuch vom letzten Tag der Frist wird oft erst Wochen später zugestellt; rechnen Sie deshalb lieber zu lang ' +
	'als zu kurz. ' +
	'Ist nichts gekommen, wird vollzogen. Ist eine solche ' +
	// K5 Gruppe 6, Nr 132: dieselben zwei Sätze wie in der Kurzform, hier ohne den Rat zur Frist.
	'Mitteilung eingegangen, wird nur vollzogen, was eilt, bis das Verfahren endgültig abgeschlossen ist. ' +
	// Seit c3d in der Sie-Form wie der Rat davor (Laien C1-L-12; vorher dritte Person, Codeprüfung K5 G6, N9). Mit dem Ende, wenn nichts kommt, und dem
	// Sommer wie die Kurzform (b2a, K5G6-L-8, B2A-R1-L-1, L-2, R2-L-1).
	// Block c3a (C3A-F-3-1): bei der zweiten Nachfrage nach der Klagebewilligung das Gericht. Runde 1: die
	// Gerichtsferien mit Dauer wie die Kurzform (C3A-L-10), «sie» bezog sich auf die Schlichtung (C3A-L-13).
	'Scheitert die Schlichtung, kann noch drei Monate lang geklagt werden, über die Gerichtsferien länger: an Ostern ' +
	'und Weihnachten je gut zwei Wochen, im Sommer gut einen Monat. Fragen Sie die Bewirtschaftung einige Wochen nach ' +
	'Ablauf dieser Zeit erneut, ob Post des Gerichts ' +
	// Block c3b2 (Fachfrage C3B2-F-2-1): wer die Gemeinschaft in der Schlichtung vertreten hat, wie die Kurzform.
	// Runde 1 (Laien C3B2-L-11): hinter «Antwortet eine nicht».
	'gekommen ist. Antwortet eine nicht oder nicht sicher, fragen Sie beim Gericht am Ort der Liegenschaft nach. Hat ' +
	'jemand anders die Gemeinschaft in der Schlichtung vertreten, etwa ein Anwalt, fragen Sie auch ihn. Ist ' +
	'nichts gekommen, wird vollzogen. ' +
	// «auch vor Ablauf der Frist», sonst las sich der Satz als Teil des Falls «Gesuch eingegangen» (K5G6-L-10).
	// Block c3b2 (Fach c3a Runde 1; Fachfrage C3B2-F-3-1): mit Umfang und Mass wie `wasEilt`, ohne «genügt in der
	// Regel nicht», weil das Zuwarten hier ein Rat ist; das Mass gilt nur für den, der sicher gehen will.
	'Was eilt, darf auch vor Ablauf der Frist ausgeführt werden, denn der Beschluss gilt, bis ein Gericht ihn ' +
	'aufhebt. Es eilt, wenn durch das Warten ein Schaden droht, etwa weil Wasser ins Gebäude dringt oder eine Frist ' +
	// Block c3b4 (Codeprüfung c3b2, H-b): «den Beschluss», denn hinter dem Mass zeigte «ihn» auf «Schaden».
	'einer Behörde abläuft. Hebt ein Gericht den Beschluss später auf, kann das ' +
	// Block c3a, Runde 2 (C3A-R2-L-11): wer ausführt, liest den Rat sonst nicht; Runde 3 (C3A-R3-L-3): mit dem Entscheid.
	`Kosten oder einen Rückbau nach sich ziehen. ${ENTSCHEID_AN_DIE_BEWIRTSCHAFTUNG}`;

/**
 * Derselbe Rat an der Wahl einer Bewirtschaftung (`k-bewirtschaftung-waehlen*`; Nr 20, Fachprüfung DE-F-4,
 * wie `WARTEZEIT_KURZ_WAHL`): zuerst die bisherige fragen, ist die neue schon im Amt, auch diese (b2a, B2A-F-3-3;
 * Rz. 118 ad Art. 712t: Behörden dürfen der bisherigen auch nach dem Wechsel zustellen). Aus dem Rat gebildet, damit
 * beide gleich bleiben; der Test prüft, dass die Ersetzung greift.
 */
const L13_NACH_ANNAHME_WAHL = L13_NACH_ANNAHME.replace(
	'Einige Wochen danach fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post der ' +
		'Schlichtungsbehörde oder des Gerichts gekommen ist.',
	// Mit dem Grund und dem Weg über die Schlichtungsbehörde wie die Kurzform an der Wahl (Codeprüfung b2a,
	// Durchgang 2, N2; Laienprüfung B2A-R4-L-1).
	'Einige Wochen danach fragen Sie die bisherige Bewirtschaftung, ob Post der Schlichtungsbehörde oder des Gerichts ' +
		'gekommen ist. Ihr wird zugestellt, solange sie im Amt ist, und oft auch danach. Ist die neue schon im Amt, ' +
		'fragen Sie auch diese.'
	// Block c3a, Runde 2 (C3A-R2-L-8): auch bei der zweiten Nachfrage beide.
)
	.replace(
		'Fragen Sie die Bewirtschaftung einige Wochen nach Ablauf dieser Zeit erneut',
		'Fragen Sie die bisherige Bewirtschaftung und, ist die neue im Amt, auch diese einige Wochen nach Ablauf dieser Zeit erneut'
	)
	// Block c3a (Codeprüfung b2a, 2; C3A-F-2-1): der Vertrag mit der neuen, in dritter Person.
	.replace(
	'Hebt ein Gericht den Beschluss später auf, kann das Kosten oder einen Rückbau nach sich ziehen.',
	'Hebt ein Gericht den Beschluss später auf, kann das Kosten oder einen Rückbau nach sich ziehen. ' +
		'Ist die bisherige Bewirtschaftung abberufen oder endet ihr Vertrag vorher, und führt sonst niemand die ' +
		'laufende Verwaltung, eilt der Vertrag mit der neuen. Dabei wird die Zeit eingerechnet, die die neue für die ' +
		'Übernahme braucht, etwa für die Vollmachten bei der Bank. Darin wird vereinbart, dass er endet, wenn ein Gericht ' +
		'die Wahl aufhebt, und dass dann nur die bis dahin geleistete Arbeit bezahlt wird. ' +
		// Block c3b2 (Fachfrage C3B2-F-7-1; Laien C3B2-L-2): wer die Klausel vereinbart, wie `VERTRAG_MIT_DER_NEUEN`
		// (Codeprüfung durch die Fachprüfung Runde 1: ein Wortlaut für dieselbe Sache).
		'Am einfachsten wird die Klausel Teil des Antrags, über den abgestimmt wird; nimmt die neue die Wahl an, gilt ' +
		'sie. Ist das nicht ' +
		// Block c3b4 (Codeprüfung c3b2, H-a): «noch in dieser Versammlung» wie `VERTRAG_MIT_DER_NEUEN` und das Handbuch.
		'geschehen, wird noch in dieser Versammlung bestimmt, wer sie mit der neuen vereinbart. Diese Person braucht dafür ' +
		'eine Vollmacht der Versammlung, wenn das Reglement es nicht regelt.'
);

export const LESARTEN: readonly Lesart[] = [
	{
		/*
		 * **L1 rechnet an der Zählung, nicht am Mehr** (Migration 170): Kein Knoten
		 * trägt sie; sie betrifft jedes Erfordernis mit dem Mehr aller Wertquoten,
		 * sobald jemand im Ausstand ist (`zaehleAus`). Die strenge Seite ist eine
		 * Grundregel samt unserer Folgerung, keine Stelle zum Ausstand (Fachprüfung
		 * Ä-27, 18.10.2026; Konzept Lesarten, Abschnitt 2).
		 */
		kennung: 'L1',
		// Laien- und Fachprüfung Block 2, 21.10.2026: Wirkung je Wahl (Laien H1),
		// «folgert Votum» und «nicht ausdrücklich» (Fach 2, Laien N1), Begründung
		// ohne «wer greift an» und mit dem Preis (Fach 3, Laien M1, M2), Geltung
		// mit dem Normalfall (Fach 5, Laien N2). Die vertretene Partei gehört nicht
		// dazu (Fach 1, Entscheid 0020).
		frage:
			'Zählt die Wertquote einer Partei im Ausstand weiter mit, wenn das Mehr an allen ' +
			'Wertquoten gemessen wird?',
		gegenstand:
			'ob die Wertquote einer Partei im Ausstand beim Mehr aller Wertquoten mitzählt',
		wahlen: [
			{
				wert: 'bleibt',
				bezeichnung: 'Wertquote zählt mit',
				imSatz: 'die Rechnung mit der Wertquote im Ausstand',
				imSatzDativ: 'der Rechnung mit der Wertquote im Ausstand',
				wirkung:
					'Die Wertquote im Ausstand bleibt in der Zahl aller Wertquoten und wirkt wie ein Nein. ' +
					'Bei vier Parteien zu 250, eine davon im Ausstand, sind 501 von 1000 nötig.',
				fundstelle:
					'Grundregel: Das Mehr nach Wertquoten misst am ganzen Stockwerkeigentum (SVIT-Kommentar ' +
					'Rz. 191 ad Art. 712m). Zum Ausstand sagt die Stelle nichts; dass sie auch dann gilt, ' +
					'folgert Votum.'
			},
			{
				wert: 'faellt_heraus',
				bezeichnung: 'Wertquote fällt heraus',
				imSatz: 'die Rechnung ohne die Wertquote im Ausstand',
				imSatzDativ: 'der Rechnung ohne die Wertquote im Ausstand',
				wirkung:
					'Die Zahl aller Wertquoten wird um sie kleiner, und die nötige Zahl sinkt: im selben ' +
					'Beispiel 376 von 750.',
				fundstelle:
					'Das Stimmrecht dessen, der im Ausstand ist, ruht und wird nicht in die Berechnung des ' +
					// S. 63 am PDF (Fachprüfung L7, F-1, 06.11.2026); siehe L1_STELLE_ZUM_AUSSTAND.
					'Quorums einbezogen (Handschin/Wyttenbach 2011, S. 63, mit Wermelinger, Zürcher ' +
					'Kommentar, Art. 712m N 154). Ob damit der Nenner aller Wertquoten sinkt, sagt die ' +
					'Stelle nicht ausdrücklich.'
			}
		],
		vorgabe: 'bleibt',
		// A5, Punkt 1b: gekürzter Grund aus `warumVorgabe`.
		vorgabeGrund: 'Im Zweifel wird streng gerechnet, weil sich eine falsche Ablehnung leichter korrigieren lässt als eine falsche Annahme.',
		warumVorgabe:
			'Votum rechnet im Zweifel streng: Ein angenommener Beschluss ist angreifbar und, schon ' +
			// Laienprüfung Runde 2, N1: warum das ein Argument ist.
			// Fachprüfung Runde 3, Befund 3: der richtige Grund.
			'ausgeführt, schwer rückgängig zu machen. Eine falsche Ablehnung richtet weniger an: Es wird ' +
			'nichts ausgeführt, und der Antrag kann neu gestellt werden. Der Preis: Die Wertquote im Ausstand wirkt wie ein Nein, und ein Antrag kann ' +
			'scheitern, der nach der anderen Lesart angenommen wäre. Erreicht ein Antrag das Mehr auch ' +
			'mit der Wertquote im Ausstand in der Rechnung, ist er nach beiden Lesarten angenommen.',
		// E1, Block D (W14): Die Zahl der Angehörigen im Ausstand ist seit
		// Migration 189 eine eigene Frage (L10) und nicht mehr festgelegt.
		geltung:
			'Die Einstellung gilt nur für das Mehr aller Wertquoten. Bei den Köpfen zählt Votum, wer im ' +
			'Ausstand ist, nicht mit, auch bei der Einstimmigkeit. ' +
			// Endfassung Block C, Abschnitt 7: die Ausnahme unter L13 «Alle Eigentümer» (Antwort 9).
			'Bei der «Mehrheit aller Miteigentümer» gilt das nicht, wenn Votum die Köpfe dort an allen ' +
			'Eigentümern zählt (Frage zur Zählweise der Köpfe auf dieser Seite): Dann bleibt, wer im Ausstand ' +
			'ist, in der Zahl aller Eigentümer und wirkt wie ein Nein. ' +
			'Anders auch bei der Ermächtigung zur Ausschlussklage: Ob Angehörige des Beklagten im Ausstand ' +
			'dort in der Zahl bleiben, stellt eine eigene Frage auf dieser Seite ein, solange Votum dort keine Bestimmung Ihres Reglements anwendet. Wer nur über eine ' +
			'Person im Ausstand vertreten ist, zählt nach beiden Wahlen wie ein Abwesender.',
		// Fachprüfung Block 2, Befund 6: Der Ausstand bleibt meist bestehen.
		// Der Hinweis auf eine Umstellung der Lesart (Laienprüfung Runde 2, N2) ist
		// wieder gestrichen: Nach einer Ablehnung gelesen, war er ein Rat, die
		// Rechnung statt der Zustimmung zu ändern (Fachprüfung Runde 3, Befund 2).
		nachAblehnung:
			'Steht derselbe Ausstand wieder an, reicht es nach dieser Rechnung nur, wenn mehr Wertquoten ' +
			'zustimmen.',
		// Fristbeginn für Abwesende erst mit dem Protokoll, Anfechtung schon mit dem
		// Schlichtungsgesuch (Rz. 230 ad Art. 712m; Fachprüfung Runde 2, A).
		nachAnnahme:
			// Laienprüfung Runde 3, N1: von wem und bei wem. Seit Block c3a mit der Kurzform (Codeprüfung b2a,
			// Durchgang 2): die bisherige nach einem Wechsel, der Weg über die Schlichtungsbehörde und das Ende.
			'Wer sicher gehen will, stellt das Protokoll rasch und nachweisbar allen zu und führt den Beschluss ' +
			// Runde 2 (C3A-R2-L-11): wer ausführt, liest den Rat sonst nicht. Runde 4 (C3A-R4-L-2): «nicht, bevor»,
			// denn der Ablauf der Frist ist nicht schon der Tag des Ausführens.
			`nicht aus, bevor die Fristen abgelaufen sind. ${WARTEZEIT_KURZ} ${RAT_AN_DIE_BEWIRTSCHAFTUNG}`
	},
	{
		/*
		 * **L2 rechnet am Mehr wie L4** (Migration 171, Fassung 2026-10-26): Der
		 * Knoten `k-zustaendigkeit-gewoehnlich` trägt sie. Keine der beiden Wahlen
		 * ist der Wortlaut «Mehrheit aller Miteigentümer» (Konzept Lesarten,
		 * Abschnitt 2; Entscheid 0018, F6); die Zählung an allen Eigentümern
		 * vertreten Simonius/Sutter und Michaud (genannt in BGE 144 III 510
		 * E. 2.2.4), nicht der SVIT-Kommentar (Rz. 166b ad Art. 712m); die
		 * Zählweise wählt ab Block C eine eigene Lesart (Entscheid 0048).
		 */
		kennung: 'L2',
		frage:
			'Welches Mehr braucht ein Beschluss, der die Zuständigkeit für gewöhnliche ' +
			'Verwaltungshandlungen anders regelt, ohne das Reglement zu ändern?',
		gegenstand:
			'ob ein Beschluss, der die Zuständigkeit für gewöhnliche Verwaltungshandlungen anders regelt, ' +
			'das qualifizierte Mehr braucht',
		wahlen: [
			{
				wert: 'einfach',
				bezeichnung: 'Einfaches Mehr',
				mehr: EINFACHES_MEHR,
				imSatz: 'das einfache Mehr',
				imSatzDativ: 'dem einfachen Mehr',
				// Laienprüfung Block 3, M1: was die Wahl bewirkt, vor den Fundstellen.
				// Endfassung Block C, Abschnitt 7: wie die Köpfe zählen, stellt L13 ein.
				wirkung:
					'Gezählt werden nur die Köpfe, so wie es die Frage zur Zählweise der Köpfe auf dieser Seite ' +
					'einstellt (Vorgabe: Anwesende und Vertretene); die Wertquoten zählen nicht. ' +
					'Wer viele Wertquoten hat, hat eine Stimme wie jede andere Partei.',
				// Fachprüfung Block 3, Befund 1: Handschin/Wyttenbach nennen Art. 647a Abs. 2 ausdrücklich.
				fundstelle:
					'SVIT-Kommentar Rz. 34 ad Art. 712g; Rz. 166 und 166b ad Art. 712m; Handschin/Wyttenbach ' +
					'2011, S. 68'
			},
			{
				wert: 'qualifiziert',
				bezeichnung: 'Qualifiziertes Mehr',
				mehr: QUALIFIZIERTES_MEHR,
				imSatz: 'das qualifizierte Mehr',
				imSatzDativ: 'dem qualifizierten Mehr',
				wirkung:
					'Zusätzlich braucht es mehr als die Hälfte aller Wertquoten. Auch die Wertquoten der ' +
					'Abwesenden zählen dabei mit und wirken wie ein Nein.',
				// Die Köpfe unter den Anwesenden und Vertretenen, wie bei L4 (Fachprüfung
				// Block 1, 20.10.2026, Befund 2).
				// Endfassung Block C, Abschnitt 7: BGE 144 III 510 entscheidet nur zu Art. 647d.
				fundstelle:
					'SVIT-Kommentar Rz. 109 ad Art. 712a: qualifiziertes Mehr nach Köpfen und Wertquoten; wie die ' +
					'Köpfe zählen, stellt die Frage zur Zählweise der Köpfe ein'
			}
		],
		vorgabe: 'einfach',
		// A5, Punkt 1b: gekürzter Grund aus `warumVorgabe`; Fachprüfung A5: mit der
		// Gegenstelle Rz. 109 ad Art. 712a (Rz. 166 ad Art. 712m; Rz. 34 ad Art. 712g).
		vorgabeGrund: 'Der SVIT-Kommentar führt diesen Beschluss überwiegend beim einfachen Mehr auf; an einer Stelle verlangt er das qualifizierte.',
		// Fachprüfung Block 3, Befunde 1 und 3: Rz. 109 nennt ausdrücklich den
		// Beschluss der Versammlung; dass sie vor allem das Reglement meine, ist
		// unsere Auslegung und gehört nicht dem Kommentar in den Mund. Für die
		// Vorgabe tragen die Belege: Rz. 166 führt den Beschluss beim einfachen
		// Mehr, Rz. 168 nicht beim qualifizierten.
		warumVorgabe:
			'Der Wortlaut von Art. 647a Abs. 2 ZGB verlangt die Mehrheit aller Miteigentümer. Diese Zählung ' +
			'wendet der SVIT-Kommentar beim Stockwerkeigentum nicht an (Rz. 166b ad Art. 712m). Er führt den ' +
			'Beschluss bei denen mit einfachem Mehr auf, nicht bei denen mit qualifiziertem (Rz. 166 und 168 ' +
			'ad Art. 712m; ebenso Rz. 34 ad Art. 712g, Handschin/Wyttenbach, S. 68, und in einer allgemeinen ' +
			'Aufzählung das Bundesgericht, BGE 131 III 459 E. 5.2). An einer anderen Stelle verlangt er für denselben Beschluss das qualifizierte Mehr nach ' +
			// Endfassung Block C, Abschnitt 7: «beiden Wahlen zum Mehr» und die Zählweise der Köpfe.
			'Köpfen und Wertquoten (Rz. 109 ad Art. 712a). Ein Beschluss, der das qualifizierte Mehr ' +
			'erreicht, besteht nach beiden Wahlen zum Mehr. Ob Votum die Köpfe dabei an allen Eigentümern ' +
			'zählt, stellt die Frage zur Zählweise der Köpfe auf dieser Seite ein.',
		// Kein `nachAblehnung` wie bei L4 (Codeprüfung Block 3, N3): Dort nennt es
		// die Bestellungsklage nach Art. 712q, einen eigenen Weg des Gesetzes. Für
		// L2 gibt es keinen; es gilt der allgemeine Rat, neu zu traktandieren.
		// K5 G5, Nr 139: L2 hatte auch keinen eigenen Rat nach einer Annahme, die
		// nach der anderen Lesart scheiterte; bei L4 fehlt er bewusst (Kommentar an
		// `nachAnnahme` in `auszaehlung.ts`). Wie an L6 (Rz. 230 f., 207 und 234 ad
		// Art. 712m), mit der Wartezeit (Laienprüfung K5 G5, L-1) und «Regelung»
		// statt «Änderung», weil L2 eine Zuständigkeit regelt (Codeprüfung, am Rand).
		nachAnnahme:
			'Stellen Sie das Protokoll den Abwesenden rasch und nachweisbar zu und wenden Sie die neue ' +
			'Regelung erst an, wenn die Fristen abgelaufen sind (SVIT-Kommentar Rz. 230 f. ad Art. 712m). ' +
			`${WARTEZEIT_KURZ} Wird die Regelung aufgehoben, fällt sie rückwirkend weg (Rz. 234 ad ` +
			'Art. 712m); ohne Anfechtung bleibt sie in der Regel bestehen (Rz. 207 ad Art. 712m). Sicher ' +
			'wird sie, wenn alle Eigentümer denselben Antrag schriftlich annehmen (ZGB Art. 66 Abs. 2 ' +
			// Block c2 (Fach K5G5 H-2; Fachfrage C2-F-4-1): Ein Reglement kann den schriftlichen Beschluss
			// ausschliessen (Rz. 127 ad Art. 712m); dann bleibt die Versammlung mit allen (Rz. 125). Kerntext.
			`i.V.m. Art. 712m Abs. 2). ${SCHRIFTLICH_AUSGESCHLOSSEN('wird sie')}`,
		// Laienprüfung Block 3, M2, M3 und N4; Fachprüfung, Befund 5: ein Beispiel,
		// Beschluss statt Reglement, und welches Mehr im Reglement gilt. Runde 2:
		// was das Beispiel bei einer Bewirtschaftung ändert (Rz. 200 ad Art. 712m),
		// der Vorbehalt der dringlichen Massnahmen (Art. 647 Abs. 2 Ziff. 2; Fach 2,
		// Laien L3-5) und dass der Beschluss spätere Eigentümer bindet (L3-1).
		// Runde 3: nicht «auch dann nicht mehr, wenn sie untätig bleibt»; das trägt
		// kein Volltext, Rz. 110 ad Art. 712a geht in die Gegenrichtung. Was bleibt,
		// ist der Anspruch nach Art. 647 Abs. 2 Ziff. 1 (Rz. 101 ad Art. 712a), und
		// die dringliche Massnahme ist der Bewirtschaftung nachgeordnet (Rz. 99;
		// Fachprüfung Runde 3, Befunde 1 und 2; Laien N3-1).
		geltung:
			'Ein Beispiel: Kleinere Reparaturen an gemeinschaftlichen Teilen gibt künftig nur noch die ' +
			'Bewirtschaftung in Auftrag, nicht mehr jeder Eigentümer selbst. Bleibt sie bei einer notwendigen ' +
			// Runde 4: erst die Versammlung, dann das Gericht (Rz. 103 ad Art. 712a).
			'Reparatur untätig, kann jeder Eigentümer verlangen, dass diese ausgeführt wird, zuerst über die ' +
			'Versammlung und nötigenfalls beim Gericht (ZGB Art. 647 Abs. 2 Ziff. 1). Dringliche Massnahmen, etwa bei einem Wasserschaden, darf ' +
			'weiterhin jeder selbst treffen, wenn die Bewirtschaftung nicht rechtzeitig eingreift (ZGB Art. 647 ' +
			'Abs. 2 Ziff. 2). Die Einstellung gilt für einen solchen Beschluss der Versammlung; er bindet auch ' +
			'spätere Eigentümer (ZGB Art. 649a Abs. 1). Soll die Regel stattdessen ins Reglement, ist das eine ' +
			'Änderung des Reglements; dafür gilt das qualifizierte Mehr nach Köpfen und Wertquoten (ZGB ' +
			// Codeprüfung Block 3, am Rand: Jede Regel der Geschäftsart verdrängt die
			// Lesart (`wendeReglementAn`), auch eine allgemeine zur gewöhnlichen Verwaltung.
			'Art. 712g Abs. 3), unabhängig von dieser Einstellung. Sagt Ihr Reglement, welches Mehr für ' +
			'Beschlüsse über die gewöhnliche Verwaltung gilt, geht es der Lesart vor.'
	},
	{
		/*
		 * **L3 rechnet an der Zählung, nicht am Mehr** (Migration 172, Fassung
		 * 2026-10-28): Der Knoten `k-einsprache` behält Kennung und Mehr; gezählt
		 * wird in einer Gemeinschaft je Einheit nach der Wahl, und das Ergebnis
		 * nach der anderen Zählweise steht daneben. Die Vorgabe ist die
		 * gesetzliche Zählung, eine Stimme je Eigentümer (Rz. 181 ad Art. 712m);
		 * die Stelle zur Einsprache verbietet, das Mehr zu erleichtern (Rz. 186 ad
		 * Art. 712c), und die Zählung je Einheit kann es erleichtern.
		 */
		kennung: 'L3',
		// Laien- und Fachprüfung Block 5, Runde 1 (21.10.2026): «je Einheit» als
		// Folgerung (Fach F5-1), Fundstellen der Vorgabe ergänzt (F5-9), Begründung
		// in Alltagssprache (Laien L5-10), Geltung mit offener Frage und Zeitpunkt
		// der Wahl (L5-8, L5-11), nach der Ablehnung ohne «nächste Versammlung» und
		// ohne «ergibt dasselbe» (F5-2, L5-7), nach der Annahme der Zeitpunkt statt
		// «zusammen mit dem wichtigen Grund» (L5-1, F5-3, L5-6).
		frage:
			'Hat bei der Einsprache gegen Verkauf, Vermietung, Nutzniessung oder Wohnrecht jeder ' +
			'Eigentümer eine Stimme, oder jede Einheit, wie sonst in Ihrer Gemeinschaft?',
		gegenstand:
			'ob bei der Einsprache jeder Eigentümer eine Stimme hat oder die Zählung je Einheit aus ' +
			'dem Reglement gilt',
		wahlen: [
			{
				wert: 'je_eigentuemer',
				bezeichnung: 'Eine Stimme je Eigentümer',
				imSatz: 'die Zählung je Eigentümer',
				imSatzDativ: 'der Zählung je Eigentümer',
				wirkung:
					'Wer mehrere Einheiten hat, hat bei der Einsprache eine Stimme wie alle anderen. ' +
					'Stimmen zwei Eigentümer mit je einer Wohnung dafür und einer mit drei Wohnungen dagegen, ' +
					'ist die Einsprache beschlossen: 2 zu 1.',
				fundstelle:
					'Nach Gesetz hat jeder Eigentümer eine Stimme, gleich wie viele Einheiten er hat ' +
					'(SVIT-Kommentar Rz. 181 ad Art. 712m). Das Mehr für die Einsprache lässt sich nur ' +
					'verschärfen, nicht erleichtern (Rz. 186 ad Art. 712c; Rz. 176 ad Art. 712m; Rz. 83 ad ' +
					'Art. 712g).'
			},
			{
				wert: 'je_einheit',
				bezeichnung: 'Eine Stimme je Einheit',
				imSatz: 'die Zählung je Einheit',
				imSatzDativ: 'der Zählung je Einheit',
				wirkung:
					'Die Zählweise Ihres Reglements gilt auch hier. Im selben Beispiel ist die Einsprache ' +
					'abgelehnt: 2 zu 3.',
				fundstelle:
					'Für die Berechnung des Mehrs verweist der Kommentar zur Einsprache auf die allgemeinen ' +
					'Regeln (SVIT-Kommentar Rz. 185 ad Art. 712c). Dort ist die Zählung je Einheit zulässig ' +
					'(Rz. 186 ad Art. 712m). Dass sie auch für die Einsprache gilt, sagt keine der Stellen; ' +
					'das folgert Votum.'
			}
		],
		vorgabe: 'je_eigentuemer',
		// A5, Punkt 1b: gekürzter Grund aus `warumVorgabe`.
		vorgabeGrund: 'So kommt die Einsprache nicht leichter zustande als nach Gesetz.',
		warumVorgabe:
			'Für die Einsprache gilt eine eigene Regel, und sie geht den allgemeinen vor: Das Mehr darf ' +
			'hier nicht leichter zu erreichen sein als nach Gesetz. Das Gesetz gibt jedem Eigentümer eine ' +
			'Stimme, und die Zählung je Einheit kann das Mehr leichter machen. Deshalb ist die Vorgabe ' +
			// Laienprüfung Runde 2, R2-6: worauf sich «strenger» bezieht.
			'das Gesetz. Die Zählung je Eigentümer ist dabei nicht in jedem Fall die strengere: Je nach ' +
			'Abstimmung macht sie die Einsprache leichter oder schwerer als die Zählung je Einheit. Weil ' +
			'nach der Abstimmung keine Zeit bleibt, etwas zu wiederholen, ' +
			// Entscheid des Auftraggebers 21.10.2026 (Codeprüfung Block 5, H1): nach dem
			// Schliessen, vor der mündlichen Bekanntgabe; einen Zwischenstand zeigt Votum nie.
			// K5 G5, Nr 146: «bekanntgeben», weil «verkünden» in Votum die Marke beim
			// Schliessen meint (`result_published_at`).
			'zeigt Votum beide Ergebnisse gleich nach dem Schliessen der Abstimmung, bevor Sie das ' +
			'Ergebnis im Saal bekanntgeben.',
		geltung:
			'Die Einstellung wirkt nur bei der Einsprache und nur, wenn Ihre Gemeinschaft nach dem ' +
			'Reglement je Einheit zählt. Zählt sie je Eigentümer, ergeben beide Wahlen dasselbe. Wer ' +
			'verkauft, vermietet oder belastet, stimmt nach beiden Wahlen nicht mit. Geklärt ist die ' +
			'Frage nicht: Geben die beiden Zählungen ein anderes Ergebnis, kann der Beschluss nach jeder ' +
			// Fachprüfung Runde 2, R2-4: das ungleiche Risiko.
			'Wahl angegriffen werden. Die Folgen sind ungleich: Hält ein Gericht eine beschlossene ' +
			'Einsprache für falsch gezählt, hebt es sie auf. Hält es eine Ablehnung für falsch gezählt, ' +
			'hebt es nur die Ablehnung auf; eine Einsprache entsteht dadurch nicht, und die 14 Tage für ' +
			// Laienprüfung Runde 3, R3-1: der Unterschied ausgeschrieben, und dass die
			// Wahl nicht nach dem gewünschten Ergebnis fällt.
			'die Zustellung sind dann vorbei. Wählen Sie vor der Einladung, unabhängig davon, wie eine ' +
			'bestimmte Abstimmung ausgehen soll; Votum hält die Wahl mit der Einladung für diese ' +
			'Versammlung fest.',
		stattNaechsterVersammlung:
			// Fachprüfung Runde 2, R2-2: Startpunkt der Frist, «in aller Regel».
			'Eine neue Abstimmung an einer nächsten Versammlung käme bei der Einsprache in aller Regel zu ' +
			'spät: Beschluss und Zustellung müssen innert 14 Tagen seit der ersten Mitteilung des Vertrags liegen, ' +
			'und ein Urteil über die Ablehnung käme erst danach.',
		// Entscheid 0030, Fachprüfung A5: Keine Stelle im Bestand trägt eine zweite
		// Abstimmung (`quellen` Frage 59), Rz. 190 ad Art. 712c die Frist.
		// K5 G5, Nr 135 (Pendenz A5, 0030): wenn niemand erreichbar ist. Ob
		// nochmals abgestimmt werden darf, bleibt offen; der Satz sagt nur, dass
		// es nur heute geht, solange die Versammlung tagt, und was danach bleibt:
		// eine weitere Versammlung innert der Frist, in aller Regel nur mit allen
		// (Rz. 191 ad Art. 712c), als Universalversammlung ohne Widerspruch
		// (Rz. 28 ad Art. 712n). Fachprüfung K5 G5, F-1 und R2-F-1; Laienprüfung,
		// L-2: der erste Entwurf («am nächsten Tag klären») verschob eine Frage,
		// die am nächsten Tag keine mehr ist. Ob eine weitere Versammlung nach der
		// Ablehnung noch einsprechen kann, sagt der Bestand nicht (Frage 59), daher
		// «ob eine Einsprache dann noch möglich ist». «Meist», weil Rz. 191 die
		// Universalversammlung nur «ansonsten» verlangt und Mooser es anders sieht
		// (Fach R3-F-1).
		nachAblehnung:
			'Ob diese Versammlung auf die Ablehnung zurückkommen und über die Einsprache nochmals ' +
			'abstimmen darf, ist nicht geklärt: Weder das Gesetz noch der SVIT-Kommentar sagen es. Die ' +
			'Frist wird dadurch nicht länger. Klären Sie das sofort mit einer Anwältin oder einem Anwalt ' +
			'für Stockwerkeigentum. Ist am Abend niemand erreichbar: Ob diese Versammlung nochmals ' +
			'abstimmt, lässt sich nur heute entscheiden, solange sie tagt. Danach ginge eine Einsprache ' +
			'in aller Regel nur noch an einer weiteren Versammlung innert der 14 Tage. Meist müssten an ihr ' +
			'alle Eigentümer teilnehmen, und keiner dürfte der kurzfristigen Einladung widersprechen ' +
			'(SVIT-Kommentar Rz. 191 ad Art. 712c; Rz. 28 ad Art. 712n). Wird heute nochmals abgestimmt, ' +
			'gehören beide Abstimmungen ins Protokoll, und der neue Beschluss kann vor Gericht angegriffen ' +
			'werden. Sonst halten Sie im Protokoll fest, wann die 14 Tage ablaufen, und klären Sie am ' +
			'nächsten Tag mit einer Fachperson, ob eine Einsprache dann noch möglich ist.',
		nachAnnahme:
			// Fach- und Laienprüfung Runde 2, R2-3: ab der ersten Mitteilung, wie die Karte.
			'Warten Sie mit der Einsprache nicht, bis die Anfechtungsfrist abläuft: Sie muss innert ' +
			'14 Tagen seit der ersten Mitteilung des Vertrags beim Eigentümer sein, der verkauft, ' +
			'vermietet oder belastet, auch wenn die Mitteilung nur an die Verwaltung ging oder von der ' +
			'Gegenpartei kam. Bestimmen Sie jetzt, wer sie überbringt.'
	},
	{
		/*
		 * **L4 wählt das Mehr der Wahl einer Bewirtschaftung, die schon
		 * erweiterte Kompetenzen hat** (Migration 169, Fassung 2026-10-24): Der
		 * Knoten `k-bewirtschaftung-waehlen-erweitert` trägt sie. **Die Vorgabe
		 * ist seit der Fassung 2026-11-13 das qualifizierte Mehr nach dem Gesetz**
		 * (Entscheid 0048, Punkt 1, «Vorgabe nach Gesetz»; Migration 191), bis
		 * dahin war es das einfache nach dem SVIT-Kommentar (Entscheid 0018,
		 * insoweit abgelöst). Gebaut wie L11: die Vorgabe zuerst, das einfache
		 * Mehr als andere Wahl mit `folgeMilderWahl`. Die Knoten der Fassungen
		 * 2026-10-24 bis 2026-11-11 rechnen weiter das einfache Mehr; welche Wahl
		 * ein Knoten rechnet, sagt sein Mehr (`wahlDesKnotens`, Entscheid 0048,
		 * Block A). Auftrag Block B
		 * (`.auftraege/2026-11-13-votum-b-l4-nach-gesetz.md`); die Wortlaute in
		 * der Endfassung nach drei Runden Laien- und Fachprüfung.
		 */
		kennung: 'L4',
		frage:
			'Welches Mehr braucht die Wahl einer Bewirtschaftung, die schon Kompetenzen über die ' +
			'gewöhnliche Verwaltung hinaus hat?',
		gegenstand: 'ob die Wahl einer Bewirtschaftung mit erweiterten Kompetenzen das qualifizierte Mehr braucht',
		wahlen: [
			{
				wert: 'qualifiziert',
				bezeichnung: 'Qualifiziertes Mehr',
				mehr: QUALIFIZIERTES_MEHR,
				imSatz: 'das qualifizierte Mehr',
				imSatzDativ: 'dem qualifizierten Mehr',
				wirkung:
					// Endfassung Block C, Abschnitt 7: wie die Köpfe zählen, stellt L13 ein.
					'Mehr als die Hälfte der Eigentümer stimmt zu, gezählt, wie es die Frage zur Zählweise der ' +
					'Köpfe einstellt (Vorgabe: Anwesende und Vertretene), und sie halten zusammen mehr als die ' +
					'Hälfte aller Wertquoten. Die Wertquoten der Abwesenden wirken dabei ' +
					'wie ein Nein. Wird das nicht erreicht, weist Votum die Wahl als abgelehnt aus.',
				// Die Köpfe auch hier unter den Anwesenden und Vertretenen, nicht
				// «aller Miteigentümer» nach dem Wortlaut (Fachprüfung 20.10.2026, Befund 2).
				// BGE 144 III 510 E. 2.2.4 entscheidet das nur zu Art. 647d (Entscheid 0048,
				// Anlass); die Zählung an Art. 647b wählt ab Block C eine eigene Lesart.
				fundstelle: 'Art. 647b Abs. 1 ZGB; wie die Köpfe zählen, stellt die Frage zur Zählweise der Köpfe ein'
			},
			{
				wert: 'einfach',
				bezeichnung: 'Einfaches Mehr',
				mehr: EINFACHES_MEHR,
				imSatz: 'das einfache Mehr',
				imSatzDativ: 'dem einfachen Mehr',
				wirkung:
					'Es genügt, dass mehr als die Hälfte der anwesenden und vertretenen Eigentümer zustimmt. ' +
					'Die Wertquoten zählen nicht.',
				fundstelle: 'SVIT-Kommentar Rz. 46 ad Art. 712q; Rz. 112 ad Art. 712a'
			}
		],
		vorgabe: 'qualifiziert',
		/*
		 * Wortlaute nach der Endfassung der Prüfvorlage (`quellen`
		 * `pruefung/zu-pruefen-2026-11-13-votum-regel43-block-b-endfassung.md`,
		 * Stelle 1; was dort nicht steht, aus den Fassungen 3 und 2), je Feld an
		 * einer Stelle.
		 */
		// A5, Punkt 1b: gekürzter Grund aus `warumVorgabe`.
		vorgabeGrund:
			'Nach dem Wortlaut von Art. 647b Abs. 1 ZGB braucht die Wahl einer Verwaltung mit mehr als ' +
			'gewöhnlichen Befugnissen das qualifizierte Mehr. Der SVIT-Kommentar und ein Teil der Lehre ' +
			'lassen das einfache genügen, weil im Stockwerkeigentum die Regeln zur Verwaltung vorgingen. ' +
			'Ein Entscheid des Bundesgerichts zu dieser Frage ist uns nicht bekannt.',
		// Entscheid 0048, Anlass: Rz. 46 ad Art. 712q stützt das einfache Mehr auf
		// PKG 1991 und Lehre und nennt die Frage selbst umstritten; Rz. 46a sagt
		// «nicht ausdrücklich im Gesetz geregelt».
		warumVorgabe:
			'Art. 647b Abs. 1 ZGB nennt die Bestellung eines Verwalters, dessen Zuständigkeit nicht auf ' +
			'gewöhnliche Verwaltungshandlungen beschränkt ist, ausdrücklich bei den Geschäften mit ' +
			'qualifiziertem Mehr. Der SVIT-Kommentar lässt für die Wahl das einfache Mehr genügen, auch ' +
			'wenn das Reglement die Befugnisse erweitert hat: Im Stockwerkeigentum gingen die Regeln zur ' +
			'Verwaltung vor (Art. 712q ff.; Rz. 112 ad Art. 712a). Er verweist für das einfache Mehr auf ' +
			'ein kantonales Urteil und mehrere Lehrmeinungen und nennt die Frage bei erweiterten ' +
			'Befugnissen selbst umstritten (Rz. 46 ad Art. 712q). Für die Verwalterwahl im Allgemeinen ' +
			'nennt auch das Bundesgericht das einfache Mehr (BGer 5A_48/2022 E. 6.1.2.1); zu erweiterten ' +
			'Befugnissen äussert es sich dort nicht, und ein anderer Entscheid dazu ist uns nicht ' +
			'bekannt. Votum verlangt deshalb nach dem Wortlaut von Art. 647b Abs. 1 das qualifizierte ' +
			'Mehr. Eine Wahl, die es erreicht, erfüllt das Mehr nach beiden Wahlen dieser Einstellung. ' +
			'Verlangt Ihr Reglement mehr, gilt das Reglement.',
		// Neu mit der Vorgabe nach Gesetz, wie bei L9 (Endfassung, Stelle 1).
		geltung:
			'Die Einstellung gilt für die Wahl einer Verwaltung, die nach Reglement oder ' +
			'Verwaltungsvertrag mehr als die gewöhnliche Verwaltung besorgen darf, etwa gemeinschaftliche ' +
			'Teile selbständig vermieten; den Abschluss von Miet- und Pachtverträgen nennt Art. 647b Abs. ' +
			'1 ZGB selbst. Hat die Verwaltung nur die Aufgaben, die das Gesetz jeder Verwaltung gibt ' +
			'(namentlich ZGB Art. 712s und 712t), bleibt es nach dem SVIT-Kommentar beim einfachen Mehr ' +
			'(Rz. 44 ad Art. 712m). Steht in Ihrem Reglement eine Bestimmung zu diesem Mehr und haben Sie ' +
			'sie in Votum eingetragen, rechnet Votum nach ihr.',
		// Neu mit der Vorgabe nach Gesetz (Entscheid 0048, Block B): Unter der Wahl
		// «einfach» steht vor der Abstimmung, dass eine Wahl mit nur dem einfachen
		// Mehr anfechtbar ist, und der Rat zum Vertrag, wie im Hinweis der Karte.
		folgeMilderWahl:
			'Hier gehen der Wortlaut von Art. 647b Abs. 1 ZGB und der SVIT-Kommentar auseinander. Wer das ' +
			'einfache Mehr wählt, folgt dem Kommentar. Wer nicht zugestimmt hat, kann eine Wahl mit nur ' +
			'einfachem Mehr anfechten: beim Gericht, in der Regel zuerst mit einem Gesuch an die ' +
			'Schlichtungsbehörde. Die Frist beträgt einen Monat, für Anwesende und Vertretene ab der ' +
			'Versammlung, für Abwesende in der Regel ab Erhalt des Protokolls. Stellen Sie das Protokoll ' +
			'deshalb rasch und nachweisbar allen zu. Den Verwaltungsvertrag unterzeichnet die ' +
			// Kürzung K5 Gruppe 2 (A7d): derselbe Satz wie im Hinweis der Karte ab der Fassung 2026-11-29.
			// Block c3a, Runde 4 (C3A-R4-L-1): die Nachfrage liegt zwischen Fristablauf und Unterschrift; derselbe Satz
			// ab der Fassung 2026-12-08 auf der Karte (`VERTRAG_UNTERZEICHNEN` dort).
			'Gemeinschaft, wo es nicht eilt, erst, wenn die Frist für alle abgelaufen ist und die Nachfrage unten nichts ' +
			'ergeben hat. Die Frist endet ' +
			// Mit der Wartezeit wie unter `REST_EINFACH` der Fassung 2026-11-17 (K4, T2).
			// Block c3a (Codeprüfung b2a, 2; C3A-F-2-1): der Vertrag mit der neuen, vor der Kurzform (Laien C3A-L-1),
			// diese deshalb mit «nach Ablauf der Frist für alle» (Runde 2, C3A-R2-L-1).
			`frühestens einen Monat, nachdem auch die Abwesenden das Protokoll erhalten haben. ${VERTRAG_MIT_DER_NEUEN} ` +
			nachAblaufFuerAlle(WARTEZEIT_KURZ_WAHL, 'der Frist'),
		// Rz. 235a ad Art. 712m, Rz. 46a, 78 und 85 ad Art. 712q (Fachprüfung, Befund 9).
		// Runde 2: ohne vorherige Anfechtung, mit der empfohlenen Monatsfrist
		// (Rz. 67, 69, 72 ad Art. 712q).
		// Runde 3: «danach … mehr», weil die Klage bei laufendem Mandat
		// ausgeschlossen ist (Rz. 69 f. ad Art. 712q); die Frist ist offen (Rz. 67).
		nachAblehnung:
			'Hat die Gemeinschaft danach keine Bewirtschaftung mehr, kann jeder Eigentümer ohne ' +
			'vorherige Anfechtung das Gericht um die Ernennung ersuchen (ZGB Art. 712q Abs. 1). Eine Frist ' +
			'dafür ist nicht geklärt; der Kommentar rät, sich möglichst an einen Monat seit der ' +
			'Versammlung zu halten. An die vorgeschlagene Bewirtschaftung ist das Gericht nicht gebunden. ' +
			'Läuft das bisherige Mandat noch, setzen Sie die Wahl für eine Versammlung vor seinem Ende ' +
			'neu auf die Traktandenliste.'
	},
	{
		/*
		 * **L5 sperrt, statt anders zu rechnen** (Migration 174, Block 7): Kein
		 * Knoten trägt sie und kein Mehr ändert sich. Nach der Vorgabe öffnet
		 * eine Abstimmung über ein neues Traktandum an der zweiten Versammlung
		 * nur mit der Beschlussfähigkeit einer ersten
		 * (`stelleBeschlussfaehigkeitFestFuer`, `server/abstimmung.ts`). Beide
		 * Seiten sind Folgerungen; keine Stelle spricht vom Quorum für neue
		 * Traktanden (Konzept Lesarten, Abschnitt 2; Entscheide 0012, 0018 F4).
		 */
		kennung: 'L5',
		frage:
			// K5 Gruppe 3, Nr 115 (Codeprüfung F4c Block 3, M1; Laienprüfung L-5):
			// «nicht zur Abstimmung angekündigt», weil auch, was nur zur Kenntnisnahme
			// angekündigt war, darunterfällt; «nicht auf der Liste» grenzte zu eng ab,
			// und «nicht zur Abstimmung stand» liess sich nach einer nie
			// beschlussfähigen ersten als «wurde nicht abgestimmt» lesen.
			'Darf eine zweite Versammlung über ein Geschäft entscheiden, das an der ersten nicht zur ' +
			'Abstimmung angekündigt war, wenn nur ein Drittel der Eigentümer da oder vertreten ist?',
		gegenstand:
			'ob an einer zweiten Versammlung für ein Geschäft, das an der ersten nicht zur Abstimmung ' +
			'angekündigt war, ein Drittel der Eigentümer genügt',
		wahlen: [
			{
				wert: 'erste',
				bezeichnung: 'Nur wie an einer ersten Versammlung',
				imSatz: 'die Beschlussfähigkeit einer ersten Versammlung',
				imSatzDativ: 'der Beschlussfähigkeit einer ersten Versammlung',
				// Laienprüfung Block 7, L7-2 und L7-9; Fachprüfung F7-7: was «unverbindlich»
				// heisst, und dass ein dringendes Geschäft nicht ein Jahr warten muss.
				wirkung:
					'Über ein neues Geschäft wird nur verbindlich abgestimmt, wenn so viele anwesend oder ' +
					'vertreten sind, wie eine erste Versammlung braucht: nach Gesetz die Hälfte der ' +
					'Eigentümer, mindestens zwei, mit der Hälfte der Wertquoten. Sonst kommt das Geschäft ' +
					'auf die Liste einer späteren Versammlung; ist es dringend, kann die Verwaltung dafür ' +
					// Runde 3, F7-14 und L7-16: nur die Abwehr eines Schadens.
					// Runde 5, F7-15: ohne «nur», mit den unmittelbaren Folgen.
					'eigens eine einberufen. Ohne Beschluss darf sie tun, was sofort nötig ist, um einen ' +
					'Schaden abzuwehren oder seine unmittelbaren Folgen zu beheben, etwa bei einem ' +
					'Wasserleitungsbruch das Wasser abstellen, das Leck flicken und den Keller trocknen ' +
					// Runde 6, L7-23: das Gegenbeispiel wie in der Leitung.
					'lassen (ZGB Art. 712s Abs. 1); die eigentliche Massnahme, etwa den Ersatz der Leitung, ' +
					'beschliesst die Versammlung. ' +
					// Laienprüfung L7-24: nicht am gemeinsamen Abend (`oeffneAmAbend`).
					'Die Versammlung kann vorher unverbindlich ihre Meinung ' +
					'abgeben, ausser am gemeinsamen Abend mehrerer Gemeinschaften; das ist kein Beschluss.',
				// Fachprüfung F7-2: Rz. 2 trägt die zwei Stufen, Rz. 3 nur den Begriff.
				// BGer 5A_865/2011 E. 5.2 trägt die strenge Seite nicht (F7-1).
				fundstelle:
					'Die erleichterte Beschlussfähigkeit gilt für die zweite Versammlung, die einberufen ' +
					'wird, weil die erste nicht beschlussfähig war (ZGB Art. 712p Abs. 2 und 3; ' +
					'SVIT-Kommentar Rz. 2 ad Art. 712p). «Erste» Versammlung ist die, für die eine erste ' +
					'Einberufung erfolgt ist (Rz. 3). Dass die Erleichterung für ein neues Geschäft nicht ' +
					'gilt, sagt keine Stelle; das folgert Votum.'
			},
			{
				wert: 'drittel',
				bezeichnung: 'Ein Drittel genügt',
				imSatz: 'das Drittel der zweiten Versammlung',
				imSatzDativ: 'dem Drittel der zweiten Versammlung',
				// S15, F4a (L5, C1), Ort 1: der Kern nach Entscheid 0039.
				wirkung:
					'Über ein neues Geschäft wird abgestimmt wie über die übrigen: Es genügt ein Drittel ' +
					`der Eigentümer, mindestens zwei. ${L5_DRITTEL_KERN} Votum weist vor der Abstimmung darauf hin.`,
				fundstelle:
					'Der Kommentar lässt neue Traktanden an der zweiten Versammlung zu, wenn sie korrekt ' +
					'mitgeteilt werden, ohne ein anderes Quorum zu nennen (SVIT-Kommentar Rz. 49 ad ' +
					'Art. 712p). Dass dann das Drittel genügt, sagt er nicht; das folgert Votum.'
			}
		],
		vorgabe: 'erste',
		// A5, Punkt 1b: gekürzter Grund aus `warumVorgabe`.
		vorgabeGrund: 'Ein Beschluss mit der tieferen Beschlussfähigkeit der zweiten Versammlung ist angreifbar und oft schon ausgeführt.',
		warumVorgabe:
			'Keine Stelle sagt, welches Quorum für ein neues Geschäft an der zweiten Versammlung gilt. ' +
			'Die Folgen sind ungleich: Ein gesperrtes Geschäft kommt auf die Liste einer späteren ' +
			'Versammlung. Ein ' +
			// S15, F4a (L5), Ort 2: unter Umständen nichtig (Rz. 33 ad Art. 712p).
			`Beschluss mit nur einem Drittel kann angefochten werden, ${L5_NICHTIG_UNTER_UMSTAENDEN}, und ist ` +
			'oft schon ausgeführt, wenn ein Gericht ihn aufhebt. Deshalb ist die strengere Wahl die Vorgabe.',
		geltung:
			'Die Einstellung wirkt nur an einer zweiten Versammlung und nur bei Geschäften, die an der ' +
			// K5 Gruppe 3, Nr 115: auch, was nur zur Kenntnisnahme auf der Liste stand
			// (Codeprüfung F4c Block 3, M1); die Fachprüfung bestätigt Art. 67 Abs. 3
			// über Art. 712m Abs. 2 (nicht zur Beschlussfassung angekündigt).
			'ersten nicht zur Abstimmung angekündigt waren: Sie fehlten dort auf der Liste oder standen ' +
			'nur zur Kenntnisnahme darauf. Für die übrigen gilt dort die Beschlussfähigkeit der ' +
			// L7 (Migration 183): Ob die Personen im Ausstand mitzählen, sagt jetzt die eigene Einstellung.
			'zweiten Versammlung, nach Gesetz ein Drittel. Ob mitzählt, wer im Ausstand ist, regelt die ' +
			'Einstellung zum Ausstand und zur Beschlussfähigkeit. Die Einladung zur zweiten Versammlung ' +
			'nennt die betroffenen Geschäfte mit einer Fussnote.'
	},
	{
		/*
		 * **L6 wählt zwischen Klausel und Gesetz** (Migration 180, Fassung
		 * 2026-11-05): Der Knoten `k-reglement-eigene-schranke` trägt sie. Die
		 * Vorgabe wendet die Klausel an; eine Änderung, der alle Eigentümer
		 * zustimmen, besteht nach beiden Wahlen (Einteilung F3b, D1; Entscheid
		 * 0018). Wortlaute nach Fach- und Laienprüfung 05.11.2026. Der letzte
		 * Satz der `geltung` nach Entscheid 0042: L6 wirkt nicht an einer
		 * hinterlegten Regel zu `k-reglement-normal`.
		 */
		kennung: 'L6',
		frage:
			'Verlangt Ihr Reglement für seine eigene Änderung die Zustimmung aller: Gilt diese Klausel, ' +
			'oder genügt das qualifizierte Mehr nach dem Gesetz?',
		gegenstand: 'ob eine Klausel gilt, nach der das Reglement nur mit der Zustimmung aller geändert werden kann',
		wahlen: [
			{
				wert: 'klausel',
				bezeichnung: 'Klausel anwenden',
				mehr: EINSTIMMIGKEIT_ALLER,
				imSatz: 'die Zustimmung aller nach Ihrem Reglement',
				imSatzDativ: 'der Zustimmung aller nach Ihrem Reglement',
				wirkung:
					'Die Änderung ist nur angenommen, wenn alle Eigentümer zustimmen, auch die abwesenden. ' +
					'Wer weder da noch vertreten ist, zählt wie ein Nein. ' +
					// K5 Gruppe 3, Nr 103 (Laienprüfung F4c L6, Befund 6; Laien L-4, Fach
					// F-3): der Rat vor der Versammlung, mit der einen Vollmacht, die Antrag
					// und Blatt deckt.
					'Ist absehbar, dass jemand fehlt, bitten Sie ihn vor der Versammlung um eine schriftliche ' +
					// Nr 133 (R6-L-13): «auch in geänderter Fassung» liess offen, wessen Fassung gemeint ist.
					'Vollmacht. Am sichersten nennt sie diesen Antrag, auch wenn er an der Versammlung geändert ' +
					'wird, und das Unterschreiben des Blatts. Oder bereiten Sie mit allen das Blatt für den schriftlichen ' +
					// Block c3b (Fachfrage C2-F-4-2, C3B-F-5): der Vorbehalt des Reglements, Kerntext wie L2.
					'Beschluss vor, wenn Ihr Reglement das nicht ausschliesst (ZGB Art. 66 Abs. 2 i.V.m. Art. 712m Abs. 2; ' +
					'Rz. 127 ad Art. 712m).',
				fundstelle:
					'Reglement der Gemeinschaft; eine Erschwerung lassen mehrere Autoren zu, aufgezählt in ' +
					'BGer 5C.50/2004 E. 4.2, ebenso Steinauer (zitiert im SVIT-Kommentar Rz. 125 ad Art. 712g)'
			},
			{
				wert: 'gesetz',
				bezeichnung: 'Nach dem Gesetz',
				mehr: QUALIFIZIERTES_MEHR,
				imSatz: 'das qualifizierte Mehr nach dem Gesetz',
				imSatzDativ: 'dem qualifizierten Mehr nach dem Gesetz',
				wirkung:
					'Die Änderung ist angenommen, wenn mehr als die Hälfte der anwesenden und vertretenen ' +
					'Eigentümer zustimmt und diese zusammen mehr als die Hälfte aller Wertquoten halten. Die ' +
					'Klausel im Reglement wendet Votum dann nicht an.',
				fundstelle:
					'ZGB Art. 712g Abs. 3; SVIT-Kommentar Rz. 40, 40a, 125 und 145 ad Art. 712g (Erschwerung ' +
					'unzulässig); Köpfe gezählt unter den Anwesenden und Vertretenen (BGE 144 III 510 E. 2.2.4; ' +
					'Rz. 190 f. ad Art. 712m)'
			}
		],
		vorgabe: 'klausel',
		vorgabeGrund:
			'Ob die Klausel gilt, hat das Bundesgericht offengelassen; eine Änderung, der alle Eigentümer zustimmen, ' +
			'besteht nach beiden Lesarten.',
		warumVorgabe:
			// K5 Gruppe 3, Nr 105, 106, 109 (Laienprüfung F4c L6, Befunde 10 und 11,
			// Runde 3 Befund 4; Fachprüfung K5 G3, Runde 1 und 2): der Grund der Vorgabe
			// zuerst, «Nebenpunkte» ersetzt, der Satz zur eigenen Zustimmung präzisiert.
			'Ob die Klausel gilt, hat das Bundesgericht offengelassen. Eine Änderung, der alle Eigentümer ' +
			'zustimmen, auch die abwesenden, besteht nach beiden Lesarten; darum ist die strengere Wahl die ' +
			'Vorgabe. Der SVIT-Kommentar hält eine solche Klausel für unzulässig; es genüge das ' +
			'qualifizierte Mehr nach Art. 712g Abs. 3 ZGB (Rz. 40 und 125 ad Art. 712g). Andere Autoren ' +
			'lassen eine Erschwerung zu. Das Bundesgericht hat die Lehre so zusammengefasst: Eine strengere ' +
			'Hürde sei grundsätzlich zulässig, Einstimmigkeit auch für unbedeutende Änderungen nicht ' +
			'(BGer 5C.50/2004 E. 4.2). Offenlassen konnte es die Frage, weil der Kläger das Reglement selbst ' +
			'erlassen hatte und sich deshalb nicht auf die Gesetzwidrigkeit der Klausel berufen konnte. ' +
			// Fachprüfung K5 G3, F-4: «eingeführt» trifft den Einzelnen nicht, er stimmt zu.
			'Wer das Reglement mit dieser Klausel selbst erlassen hat oder ihrer späteren Einführung ' +
			'zugestimmt hat, muss damit rechnen, dass ihm das entgegengehalten wird.',
		// Ersetzt den allgemeinen Rat (F1): Frist einmal, mit Startpunkt.
		// K5 Gruppe 3, Nr 107 und 108: der Weg über die Schlichtung (Laienprüfung
		// F4c L6, Runde 2 Befund 6; Hauswortlaut nach Fachprüfung K5 G3, Runde 1) und
		// die Warnung aus BGer 5C.50/2004 E. 4.2 (Textrunde, Vorschlag a; die Klammer
		// trägt nur der vom Bundesgericht entschiedene Fall, Fachprüfung K5 G3, F3-1).
		ratNachAblehnung:
			'Wer nicht Nein gestimmt hat und die Klausel für ungültig hält, kann die Ablehnung beim Gericht ' +
			'anfechten, innert eines Monats, seit er davon weiss: wer hier oder vertreten ist, ab heute, wer ' +
			'weder da noch vertreten war, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. ' +
			'Art. 75). Angefochten wird in der Regel mit einem Schlichtungsgesuch bei der Schlichtungsbehörde ' +
			'am Ort der Liegenschaft. Wer das Reglement mit der Klausel selbst erlassen hat, muss damit ' +
			'rechnen, dass ihm das entgegengehalten wird (BGer 5C.50/2004 E. 4.2); wer ihrer späteren ' +
			'Einführung zugestimmt hat, ebenso. Ob das Gericht dann nur die Ablehnung aufhebt oder die ' +
			'Änderung in Kraft setzt, ist nicht ' +
			'sicher; dass sie gelten soll, muss die Klage ausdrücklich verlangen (SVIT-Kommentar Rz. 234 und ' +
			'235a ad Art. 712m). Hebt das Gericht nur auf, kann die Gemeinschaft neu beschliessen und ist dabei ' +
			'an das Urteil gebunden (Rz. 235 ad Art. 712m). Hält es die Klausel für ungültig, genügt für diesen ' +
			'Antrag dann das qualifizierte Mehr. Dafür stellt die Verwaltung die Lesart vor der Freigabe der ' +
			'Versammlung auf «Nach dem Gesetz». Das wirkt für jede Änderung unter der Klausel; gebunden ist die ' +
			'Gemeinschaft durch das Urteil nur für denselben Gegenstand (BGer 5A_521/2016 E. 3.3.4). ' +
			'Ohne Gericht gilt die Änderung sicher, ' +
			'wenn alle Eigentümer denselben Antrag schriftlich annehmen (ZGB Art. 66 Abs. 2 i.V.m. Art. 712m Abs. 2). ' +
			SCHRIFTLICH_AUSGESCHLOSSEN('gilt sie'),
		ratNachAblehnungNachRueckkommen:
			// K5 Gruppe 3, Nr 107 und 108: dieselben zwei Sätze wie im Rat nach einer
			// Ablehnung (Schlichtung und Warnung).
			'Wer nicht Nein gestimmt hat und die Klausel für ungültig hält, kann die Ablehnung beim Gericht ' +
			'anfechten, innert eines Monats, seit er davon weiss: wer hier oder vertreten ist, ab heute, wer ' +
			'weder da noch vertreten war, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. ' +
			'Art. 75). Angefochten wird in der Regel mit einem Schlichtungsgesuch bei der Schlichtungsbehörde ' +
			'am Ort der Liegenschaft. Wer das Reglement mit der Klausel selbst erlassen hat, muss damit ' +
			'rechnen, dass ihm das entgegengehalten wird (BGer 5C.50/2004 E. 4.2); wer ihrer späteren ' +
			'Einführung zugestimmt hat, ebenso. Hebt das Gericht die Ablehnung auf, gilt nach dem Wortlaut des ' +
			'Rückkommens wieder der ' +
			'frühere Beschluss, rückwirkend (SVIT-Kommentar Rz. 234 ad Art. 712m). Hält es die Klausel für ' +
			'ungültig, genügt für spätere Änderungen unter der Klausel dann das qualifizierte Mehr. Dafür stellt die Verwaltung die ' +
			'Lesart vor der Freigabe der Versammlung auf «Nach dem Gesetz». Das wirkt für jede Änderung unter ' +
			'der Klausel; gebunden ist die Gemeinschaft durch das Urteil nur für denselben Gegenstand (BGer ' +
			'5A_521/2016 E. 3.3.4). Ohne Gericht gilt die Änderung sicher, wenn alle Eigentümer denselben ' +
			`Antrag schriftlich annehmen (ZGB Art. 66 Abs. 2 i.V.m. Art. 712m Abs. 2). ${SCHRIFTLICH_AUSGESCHLOSSEN('gilt sie')}`,
		nachAnnahme:
			// Dass das Gericht sie aufheben kann, sagt der allgemeine Rat davor schon. Die Wartezeit
			// direkt hinter den Fristen, damit «danach» an ihnen hängt (K4, T2).
			'Stellen Sie das Protokoll den Abwesenden rasch und nachweisbar zu und setzen Sie die Änderung erst um, wenn die ' +
			`Fristen abgelaufen sind (SVIT-Kommentar Rz. 230 f. ad Art. 712m). ${WARTEZEIT_KURZ} Wird die Änderung ` +
			// Wie am milder gewählten Mehr (Laienprüfung K4, K4-L-7): ohne Anfechtung bleibt sie.
			'aufgehoben, fällt sie rückwirkend weg (Rz. 234 ad Art. 712m); ohne Anfechtung bleibt sie in der Regel ' +
			'bestehen (Rz. 207 ad Art. 712m). Sicher wird sie, wenn alle ' +
			'Eigentümer denselben Antrag schriftlich annehmen (ZGB Art. 66 Abs. 2 i.V.m. Art. 712m Abs. 2). ' +
			SCHRIFTLICH_AUSGESCHLOSSEN('wird sie'),
		geltung:
			'Die Einstellung wirkt nur bei einer Reglementsänderung, für die Ihr Reglement selbst die ' +
			'Zustimmung aller verlangt (Karte «Reglement verlangt für seine Änderung selbst Einstimmigkeit»). ' +
			'Verlangt schon das Gesetz für die Änderung die Zustimmung aller, etwa bei Quoren für Verwaltung ' +
			'und bauliche Massnahmen oder bei einem Vorkaufs- oder Einspracherecht, gilt das unabhängig von ' +
			'dieser Einstellung; wählen Sie dann im Entscheidbaum die Antwort zu dieser Bestimmung. Bei der ' +
			'Zuteilung ausschliesslicher Nutzungsrechte verlangt das Gesetz zusätzlich die Zustimmung der ' +
			'direkt Betroffenen. Unter «Nach dem Gesetz» wählen Sie dann die Antwort zu den Nutzungsrechten, ' +
			'unter «Klausel anwenden» die Antwort zur Klausel; ihre Zustimmung aller schliesst die Betroffenen ' +
			'ein (ZGB Art. 712g Abs. 2 und 4; SVIT-Kommentar Rz. 40b und 146 ad Art. 712g). Steht auf der ' +
			'Reglementsseite für «Reglement ändern, gewöhnliche Bestimmung» eine Regel, die in jeder Hinsicht ' +
			'strenger ist als das Gesetz, rechnet Votum dort unabhängig von dieser Einstellung nach ihr und vermerkt, dass das umstritten ist. ' +
			'Verlangt diese Regel die Zustimmung aller, greift die Einstellung nur, wenn Sie im Entscheidbaum ' +
			'die Antwort zur Klausel wählen.'
	},
	{
		/*
		 * **L7 rechnet an der Beschlussfähigkeit, nicht am Mehr** (Migration
		 * 183, Einteilung F3b, B2): Kein Knoten trägt sie; sie wirkt bei jedem
		 * Traktandum, an dem jemand im Ausstand ist. Nach der Vorgabe zählen
		 * die Personen im Ausstand weiter als anwesend, und Votum sagt der
		 * Leitung, wenn der Beschluss an ihnen hängt. Unter «Zählt nicht mit»
		 * sperrt Votum das verbindliche Eröffnen je Traktandum
		 * (`verlangeBeschlussfaehigkeitFuer`, `server/abstimmung.ts`;
		 * Produktentscheid 06.11.2026).
		 */
		kennung: 'L7',
		frage: 'Zählt für die Beschlussfähigkeit mit, wer bei einem Traktandum im Ausstand ist?',
		gegenstand: 'ob für die Beschlussfähigkeit mitzählt, wer bei einem Traktandum im Ausstand ist',
		wahlen: [
			{
				wert: 'zaehlt',
				bezeichnung: 'Zählt mit',
				imSatz: 'die Beschlussfähigkeit mit den Personen im Ausstand',
				imSatzDativ: 'der Beschlussfähigkeit mit den Personen im Ausstand',
				wirkung:
					'Wer bei einem Traktandum im Ausstand ist oder nur über einen Vertreter im Ausstand vertreten ' +
					'ist, zählt für die Beschlussfähigkeit weiter als anwesend. Hängt sie an diesen Personen, sagt ' +
					'Votum es der Leitung vor der Abstimmung.',
				fundstelle:
					'SVIT-Kommentar Rz. 17 ad Art. 712p, mit Meier-Hayoz/Rey, Weber und Friedrich: Ein ' +
					'Interessenkonflikt beeinflusst die Beschlussfähigkeit nicht. Für die Partei, deren Vertreter ' +
					'im Ausstand ist, folgert Votum dasselbe.'
			},
			{
				wert: 'zaehlt_nicht',
				bezeichnung: 'Zählt nicht mit',
				imSatz: 'die Beschlussfähigkeit ohne die Personen im Ausstand',
				imSatzDativ: 'der Beschlussfähigkeit ohne die Personen im Ausstand',
				wirkung:
					// Fachprüfung L7, F-3, und Laienprüfung L-2 (06.11.2026): Wer nur über
					// eine Person im Ausstand vertreten ist, fällt mit heraus; bei einer
					// Verwaltung mit vielen Vollmachten ist das die eigentliche Wirkung.
					'Votum prüft vor jeder Abstimmung, ob die Versammlung auch ohne die Personen im Ausstand ' +
					'beschlussfähig ist, und ohne die Eigentümer, die nur über eine Person im Ausstand vertreten ' +
					'sind. Fehlt die Beschlussfähigkeit, wird über dieses Traktandum nicht verbindlich ' +
					'abgestimmt; die übrigen Traktanden gehen weiter.',
				fundstelle:
					'Handschin/Wyttenbach 2011, S. 63, gestützt auf Wermelinger, Zürcher Kommentar, Art. 712m N 154 ' +
					'(2010). Für die Partei, deren Vertreter im Ausstand ist, folgert Votum dasselbe.'
			}
		],
		vorgabe: 'zaehlt',
		vorgabeGrund: 'So sagt es der SVIT-Kommentar mit der dort genannten Lehre.',
		warumVorgabe:
			'Der SVIT-Kommentar sagt, ein Interessenkonflikt ändere an der Beschlussfähigkeit nichts (Rz. 17 ad ' +
			'Art. 712p), mit drei weiteren Autoren. Handschin/Wyttenbach zählen die Person im Ausstand nicht mit; ' +
			'sie stützen sich auf eine ältere Ausgabe desselben Autors. Sicher ist ein Beschluss, wenn die ' +
			'Versammlung auch ohne die Personen im Ausstand beschlussfähig ist.',
		geltung:
			'Die Einstellung wirkt an ersten und zweiten Versammlungen, bei jedem Traktandum mit jemandem im ' +
			'Ausstand. Am Mehr ändert sie nichts: Wer im Ausstand ist, stimmt in keinem Fall mit.'
	},
	{
		/*
		 * **L8 ruht Vollmachten statt ein Mehr zu ändern** (Migration 184,
		 * Einteilung F3b, B4): Kein Knoten trägt sie; sie wirkt an
		 * Traktanden, die als Geschäft der Verwaltung gekennzeichnet sind,
		 * und nur für Vollmachten, bei denen vermerkt ist, dass die Verwaltung
		 * sie hält (Produktentscheid 06.11.2026: zwei Häkchen). Unter der
		 * Vorgabe gilt die Verwaltung bei diesen Traktanden als im Ausstand,
		 * ohne dass jemand ihn erklärt (`leseAusstandskennungen`,
		 * `server/abstimmung.ts`); unter «Die Sitzungsleitung entscheidet»
		 * ruhen die Vollmachten nur nach einem erklärten Ausstand wie bisher.
		 */
		kennung: 'L8',
		frage:
			'Ruhen die Vollmachten der Verwaltung, wenn über ihre Entschädigung, einen Vertrag mit ihr oder ' +
			'ihre Entlastung abgestimmt wird?',
		gegenstand:
			'ob die Vollmachten der Verwaltung ruhen, wenn über ihre Entschädigung, einen Vertrag mit ihr oder ' +
			'ihre Entlastung abgestimmt wird',
		wahlen: [
			{
				wert: 'ruhen',
				bezeichnung: 'Vollmachten ruhen',
				imSatz: 'das Ruhen der Vollmachten der Verwaltung',
				imSatzDativ: 'dem Ruhen der Vollmachten der Verwaltung',
				wirkung:
					'An einem Traktandum, das als Entschädigung, Vertrag oder Entlastung der Verwaltung ' +
					'gekennzeichnet ist, zählt Votum die Stimmen nicht, die die Verwaltung mit Vollmachten abgibt. ' +
					'Die Vertretenen stimmen dort nur, wenn sie selbst kommen oder eine Person bevollmächtigt haben, ' +
					'die nicht für die Verwaltung arbeitet. Bei Wahl und Wiederwahl ruhen die Vollmachten nicht.',
				fundstelle:
					'Wer selbst nicht stimmen darf, stimmt auch als Vertreter nicht (BGE 134 III 481 E. 3.6 und ' +
					'3.8); für eine Verwaltung, die nicht Eigentümerin ist, sinngemäss. Bei der Entlastung schliesst ' +
					'das Bundesgericht im Aktienrecht alle anwesenden Organe aus, auch als Vertreter mit Weisung ' +
					'(Art. 695 Abs. 1 OR; BGE 128 III 142 E. 3b). Für die Entlastung im Stockwerkeigentum übernimmt ' +
					'der SVIT-Kommentar die Grundsätze des Aktienrechts (Rz. 145 ad Art. 712q).'
			},
			{
				wert: 'leitung',
				bezeichnung: 'Die Sitzungsleitung entscheidet',
				imSatz: 'den Entscheid der Sitzungsleitung über den Ausstand',
				imSatzDativ: 'dem Entscheid der Sitzungsleitung über den Ausstand',
				wirkung:
					'Votum lässt die Vollmachten der Verwaltung nur ruhen, wenn die Sitzungsleitung bei diesem ' +
					'Traktandum ihren Ausstand erklärt. Sonst zählen die Stimmen, die die Verwaltung mit ' +
					'Vollmachten abgibt. Leitet die Verwaltung die Versammlung, entscheidet sie so über ihre eigenen ' +
					'Vollmachten. Den Vorsitz für dieses Traktandum übernimmt dann besser eine Eigentümerin oder ein ' +
					'Eigentümer.',
				fundstelle:
					'Ob die Vollmachten einer Verwaltung ohne Eigentum ruhen, sagt für das Stockwerkeigentum keine ' +
					'Stelle ausdrücklich. BGE 134 III 481 E. 3.8 schliesst eine Verwalterin ohne Eigentum aus, weil ' +
					'ihr Vollmachtgeber selbst ausgeschlossen war. Für die Entlastung schliesst das Bundesgericht im ' +
					'Aktienrecht alle anwesenden Organe aus, auch als Vertreter (BGE 128 III 142 E. 3b).'
			}
		],
		vorgabe: 'ruhen',
		vorgabeGrund: 'Sonst stimmt die Verwaltung mit fremden Stimmen über ihr eigenes Geschäft ab.',
		warumVorgabe:
			'Wer bei einem Geschäft nicht selbst stimmen darf, darf es nach dem Bundesgericht auch nicht als ' +
			'Vertreter (BGE 134 III 481 E. 3.8). Für eine Verwaltung, die nicht Eigentümerin ist, sagt das keine ' +
			'Stelle ausdrücklich; Votum überträgt es auf ihre Entschädigung, Verträge mit ihr und ihre ' +
			'Entlastung. Auch Stimmen, die zu Unrecht nicht zählen, machen einen Beschluss anfechtbar ' +
			'(BGer 5A_972/2020 E. 7.2.4). Wer an der Versammlung ist, muss das vor der Abstimmung beanstanden, ' +
			'sonst kann er das Recht zur Anfechtung verlieren (E. 7.2.3.2). Deshalb sagt Votum, ob die andere ' +
			'Wahl am Ergebnis etwas ändern könnte.',
		geltung:
			'Die Einstellung wirkt nur an Traktanden, die als Entschädigung, Vertrag oder Entlastung der ' +
			'Verwaltung gekennzeichnet sind, und nur für Vollmachten, bei denen vermerkt ist, dass die Verwaltung ' +
			'sie hält. Bei Wahl und Wiederwahl ruhen die Vollmachten nicht (BGE 134 III 481 E. 3.5 und 3.8). Bei ' +
			'der Abberufung ist es nicht geklärt; dort ruhen sie nur, wenn die Sitzungsleitung den Ausstand der ' +
			'Verwaltung erklärt. Einen Rechtsstreit mit der Verwaltung erfasst die Einstellung nicht; dort ' +
			'erklärt die Sitzungsleitung den Ausstand ebenfalls selbst.',
		/*
		 * Der Rat im zweiten Ergebnis (Produktentscheide 06.11.2026): Wer die
		 * Zählung nicht schon vor der Abstimmung beanstandet hat, kann das
		 * Recht zur Anfechtung verlieren. Beide Richtungen derselbe Satz, weil
		 * er an der Rüge hängt, nicht am Ausgang; wie bei L4 an der Lesart und
		 * nicht an der Wahl, denn wirken tut er nur, wenn L8 das zweite
		 * Ergebnis liefert.
		 */
		nachAblehnung:
			'Wer an der Versammlung war, muss die Zählung dafür in der Regel schon vor der Abstimmung ' +
			'beanstandet haben (BGer 5A_709/2010 E. 4).',
		nachAnnahme:
			'Wer an der Versammlung war, muss die Zählung dafür in der Regel schon vor der Abstimmung ' +
			'beanstandet haben (BGer 5A_709/2010 E. 4).'
	},
	{
		/*
		 * **L9 wählt die Zählbasis der Ermächtigung zur Ausschlussklage**
		 * (Migration 188, Fassung 2026-11-10): Der Knoten `k-ausschlussklage`
		 * trägt sie. Die Vorgabe ist das Mehr aller Eigentümer ohne den
		 * Beklagten; eine so erteilte Ermächtigung besteht nach beiden
		 * Lesarten (Entscheid 0044, zweiter Nachtrag, R1 (a)). Wortlaute nach
		 * dem Auftrag E1, Block C.
		 */
		kennung: 'L9',
		frage:
			'An welcher Zahl wird die Mehrheit für die Ermächtigung zur Ausschlussklage gemessen: an allen Eigentümern ohne den Beklagten oder an den Anwesenden und Vertretenen ohne ihn?',
		gegenstand:
			'ob die Ermächtigung zur Ausschlussklage die Mehrheit aller Eigentümer ohne den Beklagten braucht oder die Mehrheit der Anwesenden und Vertretenen genügt',
		wahlen: [
			{
				wert: 'alle',
				bezeichnung: 'Alle Eigentümer ohne den Beklagten',
				mehr: MEHR_ALLE_AUSSER_BETROFFENE,
				imSatz: 'die Mehrheit aller Eigentümer ohne den Beklagten',
				imSatzDativ: 'der Mehrheit aller Eigentümer ohne den Beklagten',
				wirkung:
					// Laienprüfung E1 L9, L-5: der Weg, damit die Vorgabe erreichbar wirkt.
					'Die Mehrheit wird an allen Eigentümern ausser dem Beklagten gemessen, auch an den abwesenden. Wer weder da noch vertreten ist, wirkt wie ein Nein. Bei zehn Eigentümern, einer davon beklagt, sind fünf Ja nötig, gleich wie viele erschienen sind. ' +
					// Laien- und Fachprüfung E1 L9 Runde 2 (R2-L-4, R2-F-2): an wen die Vollmacht geht.
					// Runde 3 (R3-F-4, R3-L-3): neutral an alle, damit die Bewirtschaftung nicht für den Ausschluss wirbt.
					'Sagen Sie deshalb mit der Einladung allen, dass Fernbleiben hier wie ein Nein wirkt und wer ' +
					'nicht kommen kann, eine Vollmacht geben kann. Eine Vollmacht an den Beklagten oder an ' +
					'Angehörige im Ausstand wirkt wie ein Nein.',
				fundstelle:
					'Wortlaut von ZGB Art. 649b Abs. 2; so Strittmatter, nach SVIT-Kommentar Rz. 214 ad Art. 712a'
			},
			{
				wert: 'anwesende',
				bezeichnung: 'Anwesende und Vertretene ohne den Beklagten',
				mehr: EINFACHES_MEHR,
				imSatz: 'die Mehrheit der Anwesenden und Vertretenen ohne den Beklagten',
				imSatzDativ: 'der Mehrheit der Anwesenden und Vertretenen ohne den Beklagten',
				wirkung:
					'Die Mehrheit wird nur an den Eigentümern gemessen, die da oder vertreten sind, ohne den Beklagten. Sind von neun übrigen Eigentümern sechs da oder vertreten, genügen vier Ja.',
				fundstelle:
					'SVIT-Kommentar Rz. 214 ad Art. 712a, mit Kohler; Rz. 166b ad Art. 712m; zum gleich lautenden Art. 647d BGE 144 III 510 E. 2.2.4'
			}
		],
		vorgabe: 'alle',
		vorgabeGrund:
			'Der Wortlaut des Gesetzes nennt alle Eigentümer ohne den Beklagten, und eine so erteilte Ermächtigung besteht nach beiden Lesarten.',
		warumVorgabe:
			'Art. 649b Abs. 2 ZGB verlangt den Mehrheitsbeschluss aller Miteigentümer mit Ausnahme des Beklagten. Der SVIT-Kommentar lässt die Mehrheit der Anwesenden und Vertretenen genügen (Rz. 214 ad Art. 712a), wie das Bundesgericht beim gleich lautenden Art. 647d (BGE 144 III 510 E. 2.2.4); für die Ausschlussklage hat es das nicht entschieden. Ohne Ermächtigung scheitert die Klage in der Sache (BGer 5A_735/2019 E. 3.3.1); ob das Gericht dabei auch die Zahl nachprüft, ist offen. Votum rechnet deshalb nach dem Wortlaut: Eine Ermächtigung mit der Mehrheit aller ohne den Beklagten besteht nach beiden Lesarten.',
		geltung:
			'Die Einstellung gilt für die Ermächtigung zur Ausschlussklage (ZGB Art. 649b). Der Beklagte stimmt nach beiden Wahlen nicht mit. Unter «Anwesende und Vertretene» zählt auch nicht mit, wer im Ausstand ist, etwa Angehörige des Beklagten. Ist eine Bestimmung Ihres Reglements zu diesem Mehr hinterlegt, rechnet Votum nach ihr; was dann gilt, sagt die Karte.',
		folgeMilderWahl:
			// Fachprüfung E1 L9, F-1: E. 3.3.1 sagt nur «materiell-rechtliche
			// Voraussetzung»; der Grundsatz (Rz. 207 ad Art. 712m, Rz. 219a ad
			// Art. 712a) gehört dazu, das Risiko als offene Frage, nicht als Folgerung.
			'Die Ermächtigung ist eine Voraussetzung der Klage (BGer 5A_735/2019 E. 3.3.1). ' +
			'Wird eine Ermächtigung mit der Mehrheit der Anwesenden nicht innert der Frist angefochten, gilt sie in der Regel (SVIT-Kommentar Rz. 207 ad Art. 712m, Rz. 219a ad Art. 712a). ' +
			'Ob das Gericht im Ausschlussprozess trotzdem prüft, ob die Mehrheit aller erreicht war, hat kein Gericht entschieden. Die Klage kann deshalb auch scheitern, wenn niemand angefochten hat. ' +
			// Block c3c (Codeprüfung c3c, M1): wie an `ZAEHLBASIS_WEG`.
			`Den Streit um die Zahl vermeidet nur eine Ermächtigung mit der Mehrheit aller Eigentümer ohne den Beklagten. ${L9_JE_EINHEIT} ${L9_WERTQUOTEN}`
	},
	{
		/*
		 * **L10 wählt die Zahl der Angehörigen im Ausstand an der Ermächtigung
		 * zur Ausschlussklage** (Migration 189, Fassung 2026-11-10): Kein Knoten
		 * trägt sie; sie wirkt an `k-ausschlussklage`, wo die Mehrheit an allen
		 * Eigentümern ohne den Beklagten gemessen wird (`ausstandBleibtInDerZahl`
		 * in `entscheidbaum.ts`). Die Vorgabe lässt die Angehörigen in der Zahl;
		 * eine so erteilte Ermächtigung besteht nach beiden Lesarten (Entscheid
		 * 0044, zweiter Nachtrag, R1 (b)). Wortlaute nach dem Auftrag E1, Block D.
		 */
		kennung: 'L10',
		frage:
			// Fachprüfung E1 L10, F-2: nur Angehörige mit eigener Wohnung (Entscheid 0044, R1 b).
			'Bleiben Angehörige des Beklagten mit eigener Wohnung, die im Ausstand sind, in der Zahl, an der die Mehrheit für die Ermächtigung zur Ausschlussklage gemessen wird?',
		gegenstand:
			'ob Angehörige des Beklagten mit eigener Wohnung im Ausstand in der Zahl aller Eigentümer bleiben, an der die Ermächtigung zur Ausschlussklage gemessen wird',
		wahlen: [
			{
				wert: 'bleiben',
				bezeichnung: 'Bleiben in der Zahl',
				imSatz: 'die Rechnung mit den Angehörigen in der Zahl',
				imSatzDativ: 'der Rechnung mit den Angehörigen in der Zahl',
				wirkung:
					'Die Angehörigen stimmen nicht mit, zählen aber in der Zahl aller Eigentümer und wirken wie ein Nein. ' +
					'Bei elf Eigentümern, einem Beklagten und seiner Ehefrau mit eigener Wohnung sind sechs Ja von zehn nötig.',
				fundstelle:
					'Wortlaut von ZGB Art. 649b Abs. 2, der nur den Beklagten ausnimmt; zum Ausstand ZGB Art. 68 ' +
					'sinngemäss (BGer 5A_198/2014 E. 5.4; BGE 134 III 481 E. 3.8)'
			},
			{
				wert: 'fallen_heraus',
				bezeichnung: 'Fallen aus der Zahl',
				imSatz: 'die Rechnung ohne die Angehörigen',
				imSatzDativ: 'der Rechnung ohne die Angehörigen',
				wirkung:
					'Die Angehörigen stimmen nicht mit und zählen auch in der Zahl aller Eigentümer nicht. ' +
					'Im selben Beispiel sind fünf Ja von neun nötig.',
				fundstelle:
					'Handschin/Wyttenbach 2011, S. 63: Das ruhende Stimmrecht wird nicht in die Berechnung des ' +
					'Quorums einbezogen'
			}
		],
		vorgabe: 'bleiben',
		vorgabeGrund:
			'Der Wortlaut des Gesetzes nimmt nur den Beklagten aus, und eine so erteilte Ermächtigung besteht nach beiden Lesarten.',
		warumVorgabe:
			'Art. 649b Abs. 2 ZGB nimmt aus der Zahl aller Eigentümer nur den Beklagten aus. Dass seine Angehörigen ' +
			// Fachprüfung E1 L10, F-5: der Vorbehalt der Karte und S. 64 als Lehre zum
			// Ehegatten; Runde 2, R2-F-1: entschieden ist es für den Beklagten selbst.
			'nicht mitstimmen, folgt aus Art. 68 ZGB, den das Bundesgericht an der Ermächtigung zur Ausschlussklage ' +
			'sinngemäss auf den Beklagten selbst anwendet (BGer 5A_198/2014 E. 5.3.4 und 5.4); für seine ' +
			'Angehörigen entschieden hat es das nicht. Ob sie dann auch aus ' +
			'der Zahl fallen, sagt dafür keine Stelle. Handschin/Wyttenbach nehmen das ruhende Stimmrecht allgemein ' +
			'aus der Berechnung (S. 63; zum Rechtsstreit gegen den Ehegatten S. 64). Votum ' +
			'rechnet im Zweifel streng: Eine Ermächtigung mit den Angehörigen in der Zahl besteht nach beiden Lesarten.',
		geltung:
			// Fachprüfung E1 L10, F-1 und F-2; Laienprüfung L-7; Runde 2, R2-F-2 und R2-F-4.
			'Die Einstellung gilt nur für die Ermächtigung zur Ausschlussklage, wenn die Mehrheit an allen ' +
			'Eigentümern ohne den Beklagten gemessen wird. Wendet Votum dort eine Bestimmung Ihres Reglements an, ' +
			'wirkt die Einstellung nicht; misst die Bestimmung an allen Eigentümern, bleiben die Angehörigen in der ' +
			'Zahl. Wann Votum sie anwendet, sagt die Karte. Unter «Anwesende und Vertretene» zählt, wer im Ausstand ' +
			'ist, ohnehin nicht mit. Das Ergebnis an allen Eigentümern, das Votum dort zusätzlich nennt, rechnet die ' +
			'Angehörigen in jedem Fall mit. Gemeint sind ' +
			'Angehörige mit eigener Wohnung. Eine Wohnung, die dem Beklagten mit anderen gehört, etwa ihm und seiner ' +
			// Entscheid 0047, 1 (Fachprüfung E1 L10, F-2; Auftrag «Texte nach 0047», Punkt 4): Die gemeinsame
			// Wohnung bleibt nach beiden Wahlen in der Zahl; ein erklärender Satz, kein Umbau.
			'Ehefrau, stimmt in jeder Lesart nicht. Richtet sich der Antrag nur gegen ihn, bleibt sie nach beiden ' +
			'Wahlen in der Zahl und wirkt wie ein Nein, denn Art. 649b Abs. 2 nimmt nur den Beklagten aus. Das gilt ' +
			'auch unter «Fallen aus der Zahl». Ob deren Grund (wer nicht stimmen darf, zählt nicht mit) auch eine ' +
			'solche Wohnung erfasst, ist offen; Votum hält sich hier an den Wortlaut des Gesetzes und rechnet ' +
			'strenger. Wie sie in der Zahl steht, wenn sich der Antrag gegen alle ihre ' +
			'Eigentümer richtet, sagt der Hinweis auf der Karte. Den Ausstand der ' +
			'Angehörigen erklärt die Sitzungsleitung; Votum kennt die Verwandtschaft nicht.',
		folgeMilderWahl:
			'Die Ermächtigung ist eine Voraussetzung der Klage (BGer 5A_735/2019 E. 3.3.1). Wird eine Ermächtigung, ' +
			'die die Mehrheit nur ohne die Angehörigen erreicht, nicht innert der Frist angefochten, gilt sie in der ' +
			'Regel (SVIT-Kommentar Rz. 207 ad Art. 712m, Rz. 219a ad Art. 712a). Ob das Gericht im Ausschlussprozess ' +
			'trotzdem nachprüft, ob die Mehrheit mit ihnen in der Zahl erreicht war, hat kein Gericht entschieden. ' +
			'Die Klage kann deshalb auch scheitern, wenn niemand angefochten hat. Den Streit um die Zahl vermeidet ' +
			// Block c3c (Codeprüfung c3c, M2): wie unter L9.
			`nur eine Ermächtigung, die die Mehrheit auch mit den Angehörigen in der Zahl erreicht. ${L9_JE_EINHEIT} ${L9_WERTQUOTEN}`,
		// W9 nach den Prüfrunden 2 und 3 zu L9: der Grundsatz vor der offenen Frage,
		// der sichere Weg auch für den Eilfall und mit Bedingung, Vollmachten neutral
		// an alle, «frühestens» statt «am sichersten», mit der Frist auch des
		// Beklagten. Muster: ZAEHLBASIS_OFFEN, ZAEHLBASIS_WEG, ZAEHLBASIS_FRUEHESTENS.
		ratNachAnnahme:
			'Er gilt ab heute, bis ein Gericht ihn aufhebt. Wer nicht zugestimmt hat, kann ihn beim Gericht ' +
			'anfechten, innert eines Monats, seit er davon weiss: wer hier oder vertreten ist, ab heute, wer weder ' +
			'da noch vertreten war, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. Art. 75). ' +
			'Wird er nicht rechtzeitig angefochten, gilt er in der Regel. Ob das Gericht im Ausschlussprozess ' +
			'trotzdem nachprüft, ob die Mehrheit mit den Angehörigen in der Zahl erreicht war, hat kein Gericht ' +
			'entschieden. Die Klage kann deshalb auch scheitern, wenn niemand angefochten hat. Den Streit um die ' +
			'Zahl vermeidet nur eine Ermächtigung, die die Mehrheit auch mit ihnen in der Zahl erreicht. Fehlt sie, ' +
			'holen Sie sie bald an einer weiteren Versammlung, auch einer ausserordentlichen. Sagen Sie mit der ' +
			'Einladung allen, dass Fernbleiben wie ein Nein wirkt und wer nicht kommen kann, eine Vollmacht geben ' +
			// Laienprüfung E1 L10, L-2 und L-3: die Zustellung als erster Schritt, die
			// Frist auch der Angehörigen im Ausstand, die zur Abstimmung hinausgehen.
			// Block c3c (Codeprüfung c3c, M2): der Satz zur Kopfstimme je Einheit hinter dem Rat zur weiteren Versammlung.
			`kann. Eine Vollmacht an den Beklagten oder an Angehörige im Ausstand wirkt dabei wie ein Nein. ${L9_JE_EINHEIT} ${L9_WERTQUOTEN} Das ` +
			'Protokoll nennt beide Ergebnisse und die offene Frage, damit die Klagenden das Risiko kennen; stellen ' +
			// Laienprüfung Runde 2, R-1 und R-2: eindeutiger Bezug, der spätere Beginn
			// als Vorsicht (Fachprüfung Runde 2 zu F4: Art. 75, Rz. 230 und 230a).
			'Sie es rasch und nachweisbar allen zu, auch dem Beklagten. Wer trotzdem mit der heutigen Ermächtigung ' +
			'klagt, wartet, bis die Frist für alle abgelaufen ist; vorsichtshalber rechnet er sie für Abwesende, den ' +
			'Beklagten und Angehörige im Ausstand ab Zustellung des Protokolls. Holt jemand ein Einschreiben nicht ' +
			// Fachprüfung E1 L10 Runde 3, R3-F-2: die Zustellfiktion als Vorsicht.
			'ab, rechnet er vorsichtshalber ab dem siebten Tag nach dem Zustellversuch; ob das für diese Frist gilt, ' +
			// Block c3a (C3A-F-4-2): nicht «frühestens», mit der bisherigen und dem Fall einer Anfechtung.
			'hat kein Gericht entschieden. Geklagt wird einige Wochen ' +
			`nach Ablauf der Frist. ${KLAGE_BESTAETIGT} ${KLAGE_NACH_DER_ANFECHTUNG} ` +
			// K5 G4, Nr 66 (Laienprüfung E1 L10 R3-2; Fachfrage, Variante A) und Nr 60,
			// was aus der heutigen wird (Fachfrage F1-1, F1-3), nach den Schritten
			// für heute (Laienprüfung K5 G4, L-1).
			`${RAT_WEITERGEBEN} ` +
			zweiteErmaechtigung('die Mehrheit auch mit den Angehörigen in der Zahl'),
		stattNaechsterVersammlung:
			// Fachprüfung E1 L10, F-3: Vollmachten neutral an alle, wie bei L9 (R3-F-4).
			'Sicherer ist, den Antrag an einer weiteren Versammlung erneut zu stellen, auch einer ' +
			'ausserordentlichen; nötig ist dann mehr als die Hälfte aller Eigentümer ausser dem Beklagten. ' +
			// Block c3c (Fachfrage C3C-F-1-2).
			`${L9_JE_EINHEIT} ${L9_WERTQUOTEN} Sagen ` +
			'Sie mit der Einladung allen, dass Fernbleiben wie ein Nein wirkt und wer nicht kommen kann, eine ' +
			'Vollmacht geben kann. Die Angehörigen im Ausstand zählen dabei wie ein Nein, ebenso eine Vollmacht an ' +
			'sie oder an den Beklagten.',
		protokollNachAblehnung:
			'Verkündet ist die Ablehnung; ermächtigt ist damit niemand, und auch eine Anfechtung der Ablehnung ' +
			'allein ermächtigt nicht zur Klage.',
		verkuendetNachAblehnung:
			'Eine Ermächtigung, die die Mehrheit nur ohne die Angehörigen erreicht, kann angefochten werden, und ' +
			'wird sie aufgehoben, scheitert die Ausschlussklage.',
		// Laienprüfung E1 L10, L-1 und L-4: wie nach einer Ablehnung zuerst, was verkündet ist und gilt
		// (Auftrag «Texte nach 0047», Punkt 3b).
		protokollNachAnnahme:
			'Verkündet ist die Ermächtigung; sie gilt, bis ein Gericht sie aufhebt. Wer nicht zugestimmt hat, kann ' +
			'sie beim Gericht anfechten, ' +
			'innert eines Monats, seit er davon weiss; wer anwesend oder vertreten war, ab der Versammlung, wer ' +
			'weder da noch vertreten war, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. ' +
			'Art. 75). Wird sie nicht rechtzeitig angefochten, gilt sie in der Regel. Ob das Gericht im ' +
			'Ausschlussprozess trotzdem nachprüft, ob die Mehrheit mit den Angehörigen in der Zahl erreicht war, ' +
			'hat kein Gericht entschieden. Die Klage kann deshalb auch scheitern, wenn niemand angefochten hat.'
	},
	{
		/*
		 * **L11 wählt das Mehr der Ermächtigung zur Prozessführung**
		 * (Migration 186, Fassung 2026-11-10): Der Knoten
		 * `k-prozessfuehrung` trägt sie. Die Vorgabe ist das qualifizierte
		 * Mehr; eine Ermächtigung, die es erreicht, besteht nach beiden
		 * Lesarten (Entscheid 0044, zweiter Nachtrag, R1 (d)). Wortlaute nach
		 * dem Auftrag E1, Block A.
		 */
		kennung: 'L11',
		frage:
			'Welches Mehr braucht der Beschluss, der die Bewirtschaftung ermächtigt, für die Gemeinschaft einen Prozess zu führen?',
		gegenstand:
			'ob die Ermächtigung der Bewirtschaftung zur Prozessführung das qualifizierte Mehr braucht',
		wahlen: [
			{
				wert: 'qualifiziert',
				bezeichnung: 'Qualifiziertes Mehr',
				mehr: QUALIFIZIERTES_MEHR,
				imSatz: 'das qualifizierte Mehr',
				imSatzDativ: 'dem qualifizierten Mehr',
				// Endfassung Block C, Abschnitt 7: wie die Köpfe zählen, stellt L13 ein.
				wirkung:
					'Es braucht die Mehrheit nach Köpfen, gezählt, wie es die Frage zur Zählweise der Köpfe einstellt (Vorgabe: Anwesende und Vertretene), und dazu mehr als die Hälfte aller Wertquoten. Auch die Wertquoten der Abwesenden zählen dabei mit und wirken wie ein Nein.',
				fundstelle:
					'SVIT-Kommentar Rz. 74 und 89a ad Art. 712t und Rz. 113 ad Art. 712a: in der Regel eine wichtigere Verwaltungshandlung (ZGB Art. 647b Abs. 1)'
			},
			{
				wert: 'einfach',
				bezeichnung: 'Einfaches Mehr',
				mehr: EINFACHES_MEHR,
				imSatz: 'das einfache Mehr',
				imSatzDativ: 'dem einfachen Mehr',
				wirkung:
					'Gezählt werden nur die Köpfe der Anwesenden und Vertretenen; die Wertquoten zählen nicht.',
				fundstelle:
					// Fachprüfung E1 L11, F-6: Dass die drei das einfache Mehr genügen
					// lassen, sagt BGer 5A_198/2014 E. 6.1.2; SVIT Rz. 74 sagt nur «a.M.».
					'Meier-Hayoz/Rey, Rz. 44 ad Art. 712t, Friedrich, Reglement, § 44 Rz. 9, und Vouilloz, S. 86, nach BGer 5A_198/2014 E. 6.1.2 (dort die Frage offengelassen) und SVIT-Kommentar Rz. 74 ad Art. 712t'
			}
		],
		vorgabe: 'qualifiziert',
		vorgabeGrund:
			// R5-F-3 (Endfassung Block C, Abschnitt 7): «beiden Wahlen zum Mehr» statt «beiden Lesarten».
			'Der SVIT-Kommentar verlangt für diese Ermächtigung in der Regel das qualifizierte Mehr, und eine so erteilte Ermächtigung besteht nach beiden Wahlen zum Mehr, einfach oder qualifiziert.',
		warumVorgabe:
			'Der SVIT-Kommentar sieht in der Ermächtigung zur Prozessführung in der Regel eine wichtigere Verwaltungshandlung, wegen der Bedeutung und der Folgen eines Prozesses (Rz. 74 und 89a ad Art. 712t). Andere Autoren lassen das einfache Mehr genügen; das Bundesgericht hat die Frage offengelassen (BGer 5A_198/2014 E. 6.1.2). Votum rechnet im Zweifel streng. Eine Ermächtigung, die das qualifizierte Mehr erreicht, besteht nach beiden Wahlen zum Mehr.',
		// Fachprüfung E1 L11, F-5 (Rechtsmittel, Prozess der Gegenseite, Beleg der
		// Betreibung) und F-4 (Form nach Art. 712g Abs. 2; Votum prüft sie nicht,
		// wie an der Ausschlussklage).
		geltung:
			'Die Einstellung gilt für die Ermächtigung der Bewirtschaftung, für die Gemeinschaft einen Prozess zu führen, etwa ein Schlichtungsgesuch oder eine Klage einzureichen oder sich gegen eine Klage zu verteidigen. ' +
			'Für Betreibung und Rechtsöffnung braucht sie keine Ermächtigung (ZGB Art. 712s Abs. 2 mit Rz. 40a; Rz. 67 f. ad Art. 712t), für ein Rechtsmittel dagegen in der Regel schon (Rz. 82 ad Art. 712t). ' +
			// Fachprüfung Runde 2, R2-F-5: Die Beschwerdefrist ist kurz (ZPO Art. 321 Abs. 2).
			'Reicht die Zeit für eine Versammlung nicht, darf sie das Rechtsmittel ergreifen und die Ermächtigung nachholen, solange die Versammlung es nicht abgelehnt hat (ZGB Art. 712t Abs. 2). ' +
			'Nicht für die Ausschlussklage: Dort klagen Eigentümerinnen und Eigentümer selbst. ' +
			'Ist eine Bestimmung Ihres Reglements zu diesem Mehr hinterlegt, rechnet Votum nach ihr und nicht nach der Lesart. ' +
			// Fachprüfung Runde 2, R2-F-2: Wer das qualifizierte Mehr verlangt, braucht keine
			// Einstimmigkeit (Art. 647a Abs. 2; Rz. 34 und 78 ad Art. 712g); eine unangefochtene
			// Senkung gilt in der Regel; seit «Texte nach 0047», Punkt 10, nicht geklärt, wie
			// `reglement.ts` zu den Enthaltungen (`KLAUSEL_MIT_WENIGER_STIMMEN_OFFEN`). Laienprüfung
			// Runde 2, R2-L-6: was der Begründungsakt ist.
			'Verlangt sie das qualifizierte Mehr, gilt sie nach beiden Lesarten. ' +
			'Senkt sie es, ist sie nach der Vorgabe nur rechtmässig, wenn alle Eigentümer ihr zugestimmt haben oder sie im Begründungsakt steht (ZGB Art. 712g Abs. 2; SVIT-Kommentar Rz. 78 und 78a ad Art. 712g). ' +
			'Der Begründungsakt ist die Urkunde, mit der das Stockwerkeigentum errichtet wurde. ' +
			'Ob die Bestimmung trotzdem gilt, wenn sie mit weniger Stimmen eingeführt und nicht innert Frist angefochten wurde, ist nicht geklärt. Dafür spricht BGE 143 III 537 E. 4.2.4 (dort zum Wechsel von Köpfen zu Anteilen).',
		// Fachprüfung E1 L11, F-1: Der Beschluss ist nur anfechtbar und gilt bis
		// zur Aufhebung, auch gegenüber Dritten (Rz. 206, 207 und 234 ad
		// Art. 712m); nicht entschieden ist nur der Prozess gegen Dritte selbst.
		folgeMilderWahl:
			'Eine Gegenpartei ausserhalb der Gemeinschaft, etwa ein Handwerker, kann diesen Beschluss nicht anfechten. ' +
			// Runde 3: Die Monatsfrist gilt für die Anfechtung, die Aufhebung kann Monate
			// später kommen (R3-F-1; Rz. 230 und 234 ad Art. 712m); was offen ist, beim
			// Namen (R2-L-1, R3-L-2; Rz. 207 und 226 ad Art. 712m sprechen dagegen).
			'Er gilt, bis ein Gericht ihn aufhebt. ' +
			// Laienprüfung Block C, Nachtrag, N-L-12: «es» stand weit vom Gericht.
			'Das kann das Gericht nur, wenn ein Eigentümer innert der Anfechtungsfrist anficht, dann aber auch Monate später, während der Prozess schon läuft. ' +
			'Ob die Gegenpartei im Prozess einwenden kann, die Bewirtschaftung sei mit dem einfachen Mehr nicht genügend ermächtigt, hat das Bundesgericht nicht entschieden. ' +
			// Fachprüfung Block C, Nachtrag, N-F-3: Das qualifizierte Mehr stützt sich auf
			// Art. 647b Abs. 1; im Streit um die Zählweise der Köpfe sichert es nicht.
			'Im Streit um das Mehr sicher ist eine Ermächtigung mit dem qualifizierten Mehr. Stimmt dabei mehr als die Hälfte aller Eigentümer zu, kommt es auch auf den Streit um die Zählweise der Köpfe nicht an. ' +
			// Block c1 (Fachprüfung F1-R3-F-1; Fachfrage C1, Frage 3): Rz. 186 ad Art. 712m, BGE 143 III 537 E. 4.2.3.
			// Block B K6 (Entscheid 0087): am qualifizierten Mehr mit dem Häkchen, für alle Fassungen wie der Rat.
			L11_JE_EINHEIT_QUALIFIZIERT,
		// Fachprüfung E1 L11, F-2 und F-7; Runde 3, F5, und Laienprüfung Runde 3, F5:
		// Im Saal nur, was die Leitung jetzt braucht, in der Reihenfolge des Gesetzes
		// (gilt, ist anfechtbar, fällt rückwirkend; Rz. 207, 230 und 234 ad
		// Art. 712m). Was die Bewirtschaftung danach tut, steht im Hinweis der Karte
		// (`NACH_EINFACHEM_MEHR` in der Fassung 2026-11-10). Allgemein «Prozess»: Die
		// Lesart gilt auch für die Verteidigung (Codeprüfung, Durchgang 2, M2). Der
		// Fristsatz ist `ANFECHTUNGSFRIST` aus `auszaehlung.ts`, wörtlich (Test).
		ratNachAnnahme:
			L11_RAT_GILT +
			// Runde 4, F6 (beide Prüfungen): kein «bis dahin», die weitere Versammlung
			// braucht es nicht in jedem Fall.
			// Fachprüfung Block C, Nachtrag, N-F-3; ohne «erst» (Laienprüfung Nachtrag Runde 2, N2-L-10).
			// Laienprüfung Nachtrag Runde 3, N3-L-04, Punkt 1: in zwei Sätzen.
			'Sicher ist die Ermächtigung im Streit um das Mehr, wenn eine weitere Versammlung sie mit dem qualifizierten Mehr bestätigt. ' +
			'Stimmt dort mehr als die Hälfte aller Eigentümer zu, kommt es auch auf die Zählweise der Köpfe nicht an. ' +
			// Block B K6 (Entscheid 0087): Die Bestätigung ist ein qualifiziertes Mehr unter der jüngsten Fassung.
			`${L11_JE_EINHEIT_QUALIFIZIERT} ` +
			L11_FRIST_WARTET_NICHT +
			L11_RAT_KARTE,
		// Nr 20, Lage 2 (Fachfrage K5 Gruppe 2, F-2): Das qualifizierte Mehr ist nach der Lehre erreicht;
		// eine weitere Versammlung schützt nur noch gegen die Zählung unter allen Eigentümern.
		// Runde 1: bedingt wie der Kartenhinweis `NACH_EINFACHEM_MEHR` («Geht eine Anfechtung ein, holt sie das
		// qualifizierte Mehr …»), mit den Wertquoten (DE-F-2, DE-L-1); die Rückwirkung ohne «der anderen Lesart»,
		// das hinter dem Satz zur Lehre wie ein Widerspruch las (DE-L-2; Rz. 234 ad Art. 712m).
		ratNachAnnahmeNachDerLehre:
			L11_RAT_GILT_KURZ +
			'Hebt ein Gericht ihn auf, wirkt das zurück, auch für einen Prozess, der schon läuft (SVIT-Kommentar Rz. 234 ad Art. 712m). ' +
			'Solange niemand anficht, braucht es für das qualifizierte Mehr nach der herrschenden Lehre keine weitere Versammlung. ' +
			// Fachprüfung Runde 3, DE-F-R3-1: Die Bestätigung braucht mehr als die Hälfte aller Eigentümer, die hier fehlte.
			'Geht eine Anfechtung ein, lassen Sie die Ermächtigung an einer weiteren Versammlung bestätigen, und bitten Sie die Abwesenden vorher um eine Vollmacht. ' +
			'Stimmen dort mehr als die Hälfte aller Eigentümer zu und halten sie mehr als die Hälfte aller Wertquoten, besteht sie auch, wenn das Gericht alle Eigentümer zählt. ' +
			// Block c1, Fachfrage C1-F-3-1: dieselbe Lücke ein drittes Mal. Block B K6: wie oben.
			`${L11_JE_EINHEIT_QUALIFIZIERT} ` +
			L11_FRIST_WARTET_NICHT_NACH_DER_LEHRE +
			L11_RAT_KARTE,
		// Fachprüfung Runde 3, F4 (unsere Auslegung, keine Stelle entscheidet den Fall):
		// Art. 712t Abs. 2 hilft, wenn die Versammlung nicht rechtzeitig entscheiden
		// kann, nicht nach ihrem Nein; die Nachholung bräuchte dasselbe Mehr (Rz. 77
		// bis 79 und 107 ad Art. 712t; ZPO Art. 132 Abs. 1). Laienprüfung L-4, L-5 und
		// R2-L-5: eigens einberufen und Vollmachten.
		stattNaechsterVersammlung:
			'Sie können ihn an einer weiteren Versammlung wieder traktandieren. ' +
			'Bitten Sie die Abwesenden dann um eine Vollmacht, denn ihre Wertquoten zählen wie ein Nein. ' +
			// Runde 4, R4-L-6: einfacher gebaut, und der Schritt im Eilfall.
			'Nach dieser Ablehnung darf die Bewirtschaftung in der Regel auch im Eilfall nicht ohne Ermächtigung klagen, um sie später einzuholen. ' +
			'Dafür bräuchte es dasselbe qualifizierte Mehr, das eben verfehlt wurde (ZGB Art. 712t Abs. 2; Rz. 77 bis 79 ad Art. 712t). ' +
			// Runde 5, R5-F-1 und R5-F-2: Einberufen ist Sache der Bewirtschaftung
			// (Art. 712n Abs. 1), die Frist des Reglements gilt auch im Eilfall
			// (Rz. 25 bis 29 und 68 ad Art. 712n), und reicht sie nicht, bleiben die
			// zwei Wege mit allen (Rz. 28 ad Art. 712n).
			'Eilt es, beruft die Bewirtschaftung deshalb sofort eine ausserordentliche Versammlung ein, mit der Einberufungsfrist Ihres Reglements. ' +
			// Kürzung K5 Gruppe 2 (B2).
			'Kommt auch diese Versammlung zu spät, bleibt in der Regel nur ein Weg mit allen Eigentümern. Alle stimmen schriftlich zu, wenn Ihr Reglement das nicht ausschliesst, oder alle nehmen an einer Versammlung teil (ZGB Art. 66 Abs. 2; Rz. 28 ad Art. 712n; Rz. 127 ad Art. 712m).'
	},
	{
		/*
		 * **L12 wählt die Zählung der Einstimmigkeit bei der luxuriösen
		 * baulichen Massnahme** (Migration 187, Fassung 2026-11-10): Der Knoten
		 * `k-baulich-luxurioes` trägt sie. Die Vorgabe ist die Zustimmung aller
		 * eingetragenen Eigentümer; ein so gefasster Beschluss besteht nach
		 * beiden Lesarten (Entscheid 0044, zweiter Nachtrag, R5 (a)). Wortlaute
		 * nach dem Auftrag E1, Block B.
		 */
		kennung: 'L12',
		frage:
			'Wessen Zustimmung braucht eine luxuriöse bauliche Massnahme: die aller eingetragenen Eigentümer oder die aller Anwesenden und Vertretenen?',
		gegenstand:
			'ob eine luxuriöse bauliche Massnahme die Zustimmung aller eingetragenen Eigentümer braucht oder die aller Anwesenden und Vertretenen genügt',
		wahlen: [
			{
				wert: 'alle',
				bezeichnung: 'Alle eingetragenen Eigentümer',
				mehr: EINSTIMMIGKEIT_ALLER,
				imSatz: 'die Zustimmung aller eingetragenen Eigentümer',
				imSatzDativ: 'der Zustimmung aller eingetragenen Eigentümer',
				wirkung:
					// Laienprüfung E1 L12, L-7: der Weg, damit die Vorgabe nicht unerreichbar wirkt.
					'Jeder im Grundbuch eingetragene Eigentümer muss zustimmen, selbst oder über seine Vertretung. Wer weder da noch vertreten ist, wirkt wie ein Nein. ' +
					// Block c3b (Fachfrage C2-F-4-2, C3B-F-5): der Vorbehalt des Reglements, Kerntext wie L2.
					'Holen Sie deshalb vor der Versammlung Vollmachten ein, oder fassen Sie den Beschluss schriftlich mit allen, ' +
					'wenn Ihr Reglement das nicht ausschliesst (ZGB Art. 66 Abs. 2; Rz. 127 ad Art. 712m).',
				fundstelle:
					'Herrschende Lehre nach SVIT-Kommentar Rz. 197 ad Art. 712m (Rey/Maetzke, Perruchoud, Romang, Michaud, anscheinend Friedrich)'
			},
			{
				wert: 'anwesende',
				bezeichnung: 'Alle Anwesenden und Vertretenen',
				mehr: EINSTIMMIGKEIT_ANWESENDE,
				imSatz: 'die Zustimmung aller Anwesenden und Vertretenen',
				imSatzDativ: 'der Zustimmung aller Anwesenden und Vertretenen',
				wirkung:
					'Es genügt, dass alle zustimmen, die da oder vertreten sind. Wer weder da noch vertreten ist, zählt nicht mit. Eine Enthaltung im Saal verhindert den Beschluss weiterhin.',
				fundstelle: 'SVIT-Kommentar Rz. 197 ad Art. 712m, mit Jürg Schmid und wohl Aebi-Müller; anders Manz'
			}
		],
		vorgabe: 'alle',
		vorgabeGrund:
			'Die herrschende Lehre verlangt die Zustimmung aller eingetragenen Eigentümer, und ein so gefasster Beschluss besteht nach beiden Lesarten.',
		warumVorgabe:
			'Die herrschende Lehre verlangt für die luxuriöse Massnahme die Zustimmung aller im Grundbuch eingetragenen Eigentümer; der SVIT-Kommentar lässt die Zustimmung aller Anwesenden und Vertretenen genügen (Rz. 197 ad Art. 712m). Votum rechnet im Zweifel streng, weil ein Beschluss nach der milderen Lesart anfechtbar ist, wenn die strengere gilt, und bei einem schweren Eingriff vielleicht sogar nichtig. Ein Beschluss, dem alle eingetragenen Eigentümer zustimmen, besteht nach beiden Lesarten.',
		geltung:
			'Die Einstellung gilt für die luxuriöse bauliche Massnahme, der alle zustimmen müssen (ZGB Art. 647e Abs. 1). Nicht für den Ausweg mit Kostenübernahme durch die übrigen nach Abs. 2: Er hat eine eigene Karte und braucht das qualifizierte Mehr.',
		folgeMilderWahl:
			// Fachprüfung E1 L12, F-1: 5A_499/2010 betraf eine Zweckänderung, keine
			// luxuriöse Massnahme; anfechtbar nach Rz. 206 und 209 ad Art. 712m (Schluss
			// vom qualifizierten Mehr). Laienprüfung L-4: der Schritt vor der Abstimmung.
			'Nach der herrschenden Lehre braucht es die Zustimmung aller eingetragenen Eigentümer. ' +
			'Fehlt sie, ist der Beschluss in der Regel anfechtbar, so wie einer, der nur mit dem qualifizierten Mehr gefasst wurde (SVIT-Kommentar Rz. 206 und 209 ad Art. 712m). ' +
			'Ob er bei einem schweren Eingriff, etwa in die Nutzung der Wohnung eines Abwesenden, sogar nichtig sein kann, also auch ohne Anfechtung ungültig, ist nicht geklärt. ' +
			'Das Bundesgericht hat es für eine Zweckänderung erwogen, die nur die Anwesenden beschlossen hatten, und offengelassen (BGer 5A_499/2010 E. 8.3 und 8.6). ' +
			'Sicher ist der Beschluss mit der Zustimmung aller eingetragenen Eigentümer; legen Sie dafür das Blatt mit dem Wortlaut schon vor der Abstimmung bereit (Weg zur Zustimmung aller auf der Karte).',
		ratNachAnnahme:
			// Fachprüfung E1 L12, F-4 und F2: kurz im Saal, wie bei L11; den Fristsatz
			// für die Anwesenden lässt er weg, sie haben alle zugestimmt (Rz. 223 ad
			// Art. 712m). Das Vorgehen danach steht im Hinweis `NACH_ANWESENDEN`.
			'Er gilt ab heute, bis ein Gericht ihn aufhebt. ' +
			'Wer weder da noch vertreten war, kann ihn beim Gericht anfechten, innert eines Monats, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. Art. 75; SVIT-Kommentar Rz. 223 und 230 ad Art. 712m). ' +
			'Folgt das Gericht der herrschenden Lehre, hebt es ihn auf. ' +
			'Ob er bei einem schweren Eingriff sogar nichtig ist, also ohne Anfechtung ungültig, ist nicht geklärt (zu einer Zweckänderung offengelassen in BGer 5A_499/2010 E. 8.6). ' +
			// Block c2 (Fach K5G5 H-2; Fachfrage C2-F-4-1): der Vorbehalt des Reglements, sonst der Weg der Karte.
			'Sicher ist er, wenn alle eingetragenen Eigentümer denselben Antrag schriftlich annehmen (ZGB Art. 66 Abs. 2 i.V.m. Art. 712m Abs. 2), sofern Ihr Reglement das nicht ausschliesst (Rz. 127 ad Art. 712m). ' +
			'Lassen Sie das Blatt mit dem Wortlaut dann gleich hier unterschreiben; sonst gilt der Weg zur Zustimmung aller auf der Karte. ' +
			// Laienprüfung Runde 2, R2-L-1: die Bremse auch im Saal; Fachprüfung Runde 3,
			// R3-F-1: mit allen Unterschriften ohne Wartezeit (Rz. 128 ad Art. 712m).
			// Schritt 7, B (S4-1, S6-1): die Wochen nach der Frist. In einem Satz 274 Zeichen (`check:texte`, Schranke
			// 180), deshalb in drei geteilt. Kerntext, gilt für alle Fassungen.
			'Vergeben Sie Aufträge erst, wenn alle eingetragenen Eigentümer unterschrieben haben. Sonst erst, wenn die ' +
			'Frist abgelaufen ist und einige Wochen danach keine Post der Schlichtungsbehörde gekommen ist. Was dabei ' +
			'gilt, steht in den Hinweisen der Karte «Luxuriöse bauliche Massnahme».',
		// Fachprüfung E1 L12, F-5: Fehlt nur die Zustimmung Abwesender, ist der
		// schriftliche Beschluss der schnelle Weg. Steht nur im Rat nach einer
		// Ablehnung, die «anwesende» angenommen hätte.
		nachAblehnung:
			'Fehlt nur die Zustimmung von Abwesenden, ist der schnellste Weg ein schriftlicher Beschluss über denselben Antrag, den alle unterschreiben, die Anwesenden am besten gleich hier (ZGB Art. 66 Abs. 2 i.V.m. Art. 712m Abs. 2; Weg zur Zustimmung aller auf der Karte).',
		// Laienprüfung E1 L12, L-1 (hoch): Wer abwesend war, liest nur das Protokoll,
		// und ab ihm läuft seine Frist; Muster: der Protokollsatz zu 1a unter einer
		// Regel der Anwesenden (A5, Punkt 14).
		protokollNachAnnahme:
			// Runde 2, R2-L-2 und R2-L-4: was nach der Frist gilt, und wo angefochten wird.
			// Runde 3, R3-L-2: Das Gesuch an die Schlichtungsbehörde wahrt die Frist
			// (ZPO Art. 62 Abs. 1; BGE 140 III 561 E. 2.2.2.4; Fachprüfung Runde 3).
			'Wer weder da noch vertreten war, kann den Beschluss beim Gericht anfechten, innert eines Monats, in der Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. Art. 75). ' +
			'Dafür genügt es, innert dieser Frist ein Gesuch an die Schlichtungsbehörde zu stellen (ZPO Art. 62 Abs. 1). ' +
			'Danach ist das in der Regel nicht mehr möglich.'
	},
	{
		/*
		 * **L13 wählt, wie die Köpfe bei der «Mehrheit aller Miteigentümer»
		 * zählen** (Migration 192, Fassung 2026-11-14; Entscheid 0048, Antworten 4
		 * bis 6, 9 und 10). Kein Knoten trägt sie; sie wirkt am gerechneten
		 * Erfordernis, wo die Rechtsgrundlage mit ZGB Art. 647a Abs. 2, 647b
		 * Abs. 1, 647c oder 647e Abs. 2 beginnt (`kopfzaehlweiseWirkt`). Nicht an
		 * Art. 647d: Dort hat das Bundesgericht die Zählung unter den Anwesenden
		 * bestätigt (BGE 144 III 510 E. 2.2.4). Nicht unter einer Regel des
		 * Reglements, auch nicht, wo Votum die Enthaltungsklausel anwendet
		 * (Antwort 10). Unter «Alle Eigentümer» bleibt, wer im Ausstand ist, in
		 * der Zahl und wirkt wie ein Nein (Antwort 9). Wortlaute nach der
		 * Endfassung (`quellen`, `pruefung/zu-pruefen-2026-11-13-votum-regel43-
		 * block-c-endfassung.md`, Abschnitt 1) nach fünf Runden Laien- und
		 * Fachprüfung.
		 */
		kennung: 'L13',
		frage:
			'Zählen bei Beschlüssen, für die das Gesetz die «Mehrheit aller Miteigentümer» verlangt, nur die ' +
			'Köpfe der Anwesenden und Vertretenen oder die aller Eigentümer?',
		gegenstand:
			'ob bei der «Mehrheit aller Miteigentümer» nur die Köpfe der Anwesenden und Vertretenen zählen oder die ' +
			'aller Eigentümer',
		wahlen: [
			{
				wert: 'anwesende',
				bezeichnung: 'Anwesende und Vertretene',
				imSatz: 'die Zählung unter den Anwesenden und Vertretenen',
				imSatzDativ: 'der Zählung unter den Anwesenden und Vertretenen',
				wirkung:
					'Gezählt werden die Köpfe der Eigentümer, die an der Versammlung anwesend oder vertreten sind. Wer ' +
					'fehlt und keine Vollmacht gegeben hat, zählt nicht mit. Bei 20 Eigentümern, von denen 12 da oder ' +
					'vertreten sind, genügen bei den Köpfen 7 Ja.',
				fundstelle:
					'Herrschende Lehre: Für die Versammlung gilt das Vereinsrecht, und es geht dem Wortlaut vor (ZGB ' +
					'Art. 712m Abs. 2 i.V.m. Art. 67 Abs. 2; SVIT-Kommentar Rz. 124 ad Art. 712a, Rz. 166b, 181 und 190 f. ' +
					'ad Art. 712m; Handschin/Wyttenbach 2011, S. 67 bis 70). Für nützliche bauliche Massnahmen bestätigt ' +
					// Auftrag «Texte nach 0047», Punkt 12b: die zweite Gegenmeinung aus demselben Urteil.
					'vom Bundesgericht (BGE 144 III 510 E. 2.2.4). Ch. Müller und K. Müller zählen nur die Abstimmenden ' +
					'(genannt im selben Urteil); das Bundesgericht ist ihnen nicht gefolgt.'
			},
			{
				wert: 'alle',
				bezeichnung: 'Alle Eigentümer',
				imSatz: 'die Zählung unter allen Eigentümern',
				imSatzDativ: 'der Zählung unter allen Eigentümern',
				wirkung:
					'Gezählt werden die Köpfe aller Eigentümer, auch der abwesenden. Wer fehlt und keine Vollmacht ' +
					'gegeben hat, wirkt wie ein Nein, ebenso wer im Ausstand ist. Im selben Beispiel braucht es bei den ' +
					'Köpfen 11 Ja. Das ist strenger als die herrschende Lehre: Ein Antrag, dem nur die Mehrheit der ' +
					'Anwesenden und Vertretenen zustimmt, gilt dann als abgelehnt, und auch diese Ablehnung kann ' +
					'angefochten werden. Kann höchstens die Hälfte der Eigentümer mitstimmen, weil die übrigen fehlen ' +
					'oder im Ausstand sind, kann die Versammlung solche Beschlüsse nicht fassen, auch nicht an einer ' +
					'zweiten Versammlung. Fehlen zu viele, helfen nur Vollmachten. Bei zwei Eigentümern kommt ein ' +
					'solcher Beschluss unter dieser Zählweise nie zustande, wenn einer im Ausstand ist; unter «Anwesende ' +
					'und Vertretene» entscheidet bei den Köpfen dann der andere. Wer nur sicher gehen will, muss nicht ' +
					'auf «Alle Eigentümer» umstellen: Es genügt, dass mehr als die Hälfte aller Eigentümer zustimmt; ' +
					// Block c3c (Fachfrage C1-F-N-1, C3C-F-1-1): wie am sicheren Weg an L11; Block B K6 (Entscheid 0087)
					// mit dem Satz zum qualifizierten Mehr, denn L13 wirkt an einfachem und qualifiziertem Mehr.
					`dann besteht der Beschluss nach beiden Zählweisen. ${L11_JE_EINHEIT_ALLGEMEIN}`,
				fundstelle:
					'Wortlaut von ZGB Art. 647a Abs. 2, 647b Abs. 1, 647c und 647e Abs. 2. Bei nützlichen baulichen ' +
					'Massnahmen zählten so Simonius/Sutter und Michaud (genannt in BGE 144 III 510 E. 2.2.4); das ' +
					'Bundesgericht ist ihnen dort nicht gefolgt.'
			}
		],
		vorgabe: 'anwesende',
		vorgabeGrund: 'So zählt die herrschende Lehre, die Auffassung der meisten Fachleute.',
		warumVorgabe:
			'Das Gesetz sagt bei diesen Beschlüssen «Mehrheit aller Miteigentümer». Die herrschende Lehre, die ' +
			'Auffassung der meisten Fachleute, zählt im Stockwerkeigentum trotzdem nur die Anwesenden und ' +
			'Vertretenen. Denn für die Versammlung gilt das Vereinsrecht, und danach entscheidet die Mehrheit der ' +
			'Anwesenden (ZGB Art. 712m Abs. 2 i.V.m. Art. 67 Abs. 2; SVIT-Kommentar Rz. 124 ad Art. 712a, Rz. 166b und ' +
			'190 f. ad Art. 712m; Handschin/Wyttenbach, S. 67 bis 70). Das Bundesgericht hat das für nützliche ' +
			'bauliche Massnahmen bestätigt (BGE 144 III 510 E. 2.2.4). Sein Grund: Ist eine Versammlung nicht ' +
			'beschlussfähig, wird eine zweite einberufen, und an ihr genügt ein Drittel der Eigentümer. Müsste die ' +
			'Mehrheit aller zustimmen, könnte eine solche Versammlung oft weder nützliche noch notwendige Arbeiten ' +
			'beschliessen. Über die übrigen Beschlüsse hat das Bundesgericht nicht entschieden. Einzelne Autoren ' +
			// Auftrag «Texte nach 0047», Punkt 12a: beide Gegenmeinungen aus BGE 144 III 510 E. 2.2.4.
			'zählen alle Eigentümer, andere nur die Eigentümer, die abstimmen; beide Ansichten nennt BGE 144 III 510 ' +
			// Runde 2 (F-5): die Enthaltung mit Rz. 181 belegt, nicht mit dem Urteil; Runde 3 (R2-L-6): Bezug.
			'E. 2.2.4, dort zu den nützlichen baulichen Massnahmen. Wer nur die Abstimmenden zählt, lässt ' +
			'Enthaltungen weg (SVIT-Kommentar Rz. 181 ad Art. 712m). Ein Beschluss, dem mehr als die Hälfte aller Eigentümer zustimmt, besteht nach beiden ' +
			// Block c3c (Fachfrage C1-F-N-1, C3C-F-1-1); Block B K6 wie oben.
			`Zählweisen. ${L11_JE_EINHEIT_ALLGEMEIN}`,
		// Die Liste der Endfassung mit Zeilenumbrüchen; die Seite «Lesarten» setzt
		// sie als Zeilen (`Lesartenwahl.svelte`, `white-space: pre-line`).
		geltung:
			'Die Einstellung gilt für Beschlüsse, bei denen das Gesetz «Mehrheit aller Miteigentümer» sagt:\n' +
			'- wer gewöhnliche Verwaltungsarbeiten in Auftrag geben darf, wenn die Versammlung das anders regelt ' +
			'(ZGB Art. 647a Abs. 2),\n' +
			'- wichtigere Verwaltungshandlungen (Art. 647b Abs. 1),\n' +
			'- notwendige bauliche Massnahmen (Art. 647c),\n' +
			'- luxuriöse Massnahmen gegen den Willen Einzelner (Art. 647e Abs. 2).\n' +
			'Sie gilt nicht:\n' +
			'- bei nützlichen baulichen Massnahmen (Art. 647d): Dort zählt Votum immer die Anwesenden und ' +
			'Vertretenen, weil das Bundesgericht diese Zählung bestätigt hat,\n' +
			'- bei der Ermächtigung zur Ausschlussklage: dafür gibt es eine eigene Frage auf dieser Seite,\n' +
			'- wenn Votum eine Bestimmung Ihres Reglements anwendet. Dazu gehört die Bestimmung, nach der ' +
			'Enthaltungen beim einfachen Mehr nicht mitzählen (Angaben der Gemeinschaft); sie betrifft hier die ' +
			'notwendigen baulichen Massnahmen und die Zuständigkeit für gewöhnliche Verwaltungsarbeiten.\n' +
			'Wertquoten (die Anteile am Grundstück) zählen, wo das Gesetz sie verlangt, immer über alle Wertquoten. ' +
			'Wer im Ausstand ist, stimmt nicht mit. Im Ausstand ist, wer mitentscheiden würde über ein Geschäft oder ' +
			'einen Streit zwischen ihm und der Gemeinschaft. Unter «Alle Eigentümer» zählt er trotzdem in der ' +
			'Gesamtzahl und wirkt wie ein Nein, weil der Wortlaut niemanden ausnimmt; geklärt ist das nicht. Unter ' +
			// Auftrag «Texte nach 0047», Punkt 12e: was Votum rechnet, nicht als gesicherte Rechtslage.
			'«Anwesende und Vertretene» zählt er nicht mit. Votum zählt Enthaltungen in beiden Fällen mit, wie die ' +
			'herrschende Lehre; sie wirken wie ein Nein. Ausgenommen ist, wo Votum die Bestimmung Ihres Reglements ' +
			'anwendet, nach der sie beim einfachen Mehr nicht mitzählen.',
		// Die milde Wahl ist hier die Vorgabe: Die Folge steht auf der Seite
		// «Lesarten» unter «Anwesende und Vertretene», nicht auf der Karte; dort
		// trägt es «Wortlaut und Rechtsprechung» (Endfassung, Abschnitt 1).
		folgeMilderWahl:
			'Ein Beschluss, den nur die Mehrheit der Anwesenden und Vertretenen trägt, gilt, bis ein Gericht ihn ' +
			'aufhebt. Wer nicht zugestimmt hat, kann ihn beim Gericht anfechten, innert eines Monats, seit er davon ' +
			'weiss, und sich auf den Wortlaut berufen. Bei nützlichen baulichen Massnahmen hat das Bundesgericht die ' +
			'Zählung unter den Anwesenden bestätigt; über die übrigen Beschlüsse hat es nicht entschieden. Wer ' +
			'sicher gehen will, holt vor der Versammlung Vollmachten ein, damit mehr als die Hälfte aller ' +
			'Eigentümer zustimmen kann.',
		folgeUnter: 'anwesende',
		nachAnnahme: L13_NACH_ANNAHME,
		// Nr 20, Fachprüfung DE-F-4 (K4-F-8): an der Wahl einer Bewirtschaftung, wer die Mitteilung erhält.
		nachAnnahmeBeiDerWahl: L13_NACH_ANNAHME_WAHL,
		nachAblehnung:
			'Für die nächste Versammlung: Holen Sie vorher Vollmachten ein. Bei der Zählweise «Alle Eigentümer» ' +
			'wirkt jeder, der fehlt und niemanden bevollmächtigt, wie ein Nein.',
		ratNachAblehnungBeiNotwendigenArbeiten:
			'Am einfachsten traktandieren Sie den Antrag an der nächsten Versammlung wieder und holen vorher ' +
			'Vollmachten ein. Daneben steht der Weg ans Gericht offen: Bei notwendigen Arbeiten kann jeder ' +
			'Eigentümer verlangen, dass das Gericht sie anordnet; das Urteil ersetzt dann den Beschluss (ZGB ' +
			'Art. 647 Abs. 2 Ziff. 1; SVIT-Kommentar Rz. 235a ad Art. 712m, Rz. 103 ad Art. 712a). Wer nicht Nein ' +
			'gestimmt hat, kann zudem die Ablehnung anfechten, innert eines Monats, seit er davon weiss: wer hier ' +
			'oder vertreten ist, ab heute, wer weder da noch vertreten war, in der Regel ab Erhalt des Protokolls ' +
			'(ZGB Art. 712m Abs. 2 i.V.m. Art. 75). Die Anfechtung allein hebt die Ablehnung in der Regel nur auf. ' +
			'Nur was sofort nötig ist, um Schaden abzuwenden, etwa bei einem Wasserschaden, darf jeder auf Kosten ' +
			'aller selbst veranlassen, wenn die Bewirtschaftung nicht rechtzeitig eingreift (ZGB Art. 647 Abs. 2 ' +
			'Ziff. 2); für alles Weitere braucht es den Beschluss oder das Gericht. ' +
			// Block c3b3 (Laien C2-R3-L-7; Fachfrage C3B3-F-6-1): was festzuhalten ist, und an wen die Rechnung geht.
			// Codeprüfung c3b3, N2: «Wer das tut» zeigte auf den Gang ans Gericht davor.
			// Block c3b4 (Laien C3B3-L-11; Fachfrage C3B4-F-7-1): auch erreicht, aber sie handelt nicht rechtzeitig.
			'Wer selbst handelt, hält fest, wann und wie er die Bewirtschaftung zu erreichen versucht hat und was sie ' +
			'geantwortet hat. Er hält auch fest, was er veranlasst hat und warum es nicht ' +
			// Runde 2 (Fach C3B3-R2-F-6): ohne Bewirtschaftung an alle Eigentümer (Rz. 104 ad Art. 712a).
			// Runde 3 (Laien C3B3-R3-L-5): «ohne Bewirtschaftung» las sich als «nicht erreicht»; eigener Satz.
			// Codeprüfung c3b3, Durchgang 2: «Davon» direkt hinter dem Festhalten.
			'warten konnte, etwa mit Fotos, und gibt ihr danach die Rechnung. Davon hängt ab, ob die Gemeinschaft die ' +
			'Kosten trägt (SVIT-Kommentar Rz. 99, 104 ad Art. 712a). Hat die Gemeinschaft keine Bewirtschaftung, geht ' +
			'die Rechnung an alle Eigentümer. ' +
			// Runde 1 (Fach C3B3-R1-F-4), Runde 2 (Fach R2-F-4, Laien R2-L-4): nur der eigene Teil, nicht gemeinsame Leitungen.
			// Runde 3 (Fach C3B3-R3-F-2): Abdichtung und Terrasse sind gemeinschaftlich, auch bei alleiniger Nutzung.
			'Liegt die Ursache im Sonderrecht einer Wohnung, trägt die Kosten in der Regel deren Eigentümer (Rz. 100 ad ' +
			'Art. 712a). Gemeinsame Leitungen, die Abdichtung und die Terrasse sind gemeinschaftlich, auch wenn nur eine ' +
			'Wohnung sie nutzt (Rz. 159, 178 ad Art. 712b).',
		protokollNachAnnahme:
			'Der Beschluss gilt, bis ein Gericht ihn aufhebt. Das Bundesgericht hat für diese Art von Beschluss ' +
			'nicht entschieden, ob alle Eigentümer zählen. Wer nicht zugestimmt hat, kann den Beschluss beim ' +
			'Gericht anfechten, in der Regel zuerst mit einem Gesuch an die Schlichtungsbehörde, innert eines ' +
			'Monats, seit er davon weiss; wer weder da noch vertreten war, in der Regel ab Erhalt des Protokolls ' +
			'(ZGB Art. 712m Abs. 2 i.V.m. Art. 75).',
		protokollNachAblehnung:
			'Die Ablehnung gilt, bis die Versammlung neu beschliesst oder ein Gericht sie aufhebt. Wer nicht Nein ' +
			'gestimmt hat, kann sie beim Gericht anfechten, in der Regel zuerst mit einem Gesuch an die ' +
			'Schlichtungsbehörde, innert eines Monats, seit er davon weiss; wer weder da noch vertreten war, in der ' +
			'Regel ab Erhalt des Protokolls (ZGB Art. 712m Abs. 2 i.V.m. Art. 75). Hebt das Gericht die Ablehnung ' +
			'auf, ist der Antrag damit nicht angenommen. Er kann an einer späteren Versammlung neu traktandiert ' +
			'werden, auch ohne Anfechtung.',
		protokollNachAblehnungBeiNotwendigenArbeiten:
			'Bei notwendigen Arbeiten kann zudem jeder Eigentümer beim Gericht verlangen, dass sie angeordnet ' +
			'werden (ZGB Art. 647 Abs. 2 Ziff. 1).'
	},
	{
		/*
		 * **L15 zählt an der Höchstzahl, nicht am Mehr** (Migration 194; Entscheid
		 * 0054, Punkte 2 und 6). Kein Knoten trägt sie. Sie wirkt in
		 * `zaehltZurHoechstzahl` (Warnung) und in `verlangeVollmachtsgrenze`
		 * (Sperre am Einlass, `server/vollmacht.ts`), und nur an der Stimmführung
		 * mit dem Grund `mitberechtigt`. Die Vorgabe ist die fachgeprüfte
		 * Folgerung aus Frage 77 (Rz. 24 und 31 ad Art. 712m); streng ist hier
		 * nicht sicherer, deshalb nennt die Seite die Folge der anderen Wahl.
		 */
		kennung: 'L15',
		frage: L15_FRAGE,
		gegenstand:
			'ob die Stimme, die eine Mitberechtigte, etwa eine Miterbin, für ihre eigene gemeinsame Einheit führt, ' +
			'zur Höchstzahl der Vollmachten zählt',
		wahlen: [
			{
				wert: 'ausserhalb',
				bezeichnung: 'Zählt nicht mit',
				imSatz: 'die Höchstzahl ohne die Stimmführung für die eigene gemeinsame Einheit',
				imSatzDativ: 'der Höchstzahl ohne die Stimmführung für die eigene gemeinsame Einheit',
				wirkung:
					// Laienprüfung L-1: nur wem die Wohnung mitgehört.
					'Wer als Mitberechtigte die Stimme der eigenen gemeinsamen Einheit führt, etwa als Miterbin oder ' +
					'als Ehepartner, dem die Wohnung mitgehört, braucht dafür keinen Platz in der Höchstzahl. Beispiel: Erlaubt das Reglement drei ' +
					'Vollmachten, vertritt eine Eigentümerin neben ihrer eigenen Wohnung die Wohnung, die ihr mit ' +
					'ihrem Bruder gehört, und dazu drei Nachbarn.',
				// Fachprüfung F-5: die vermutete Vollmacht genannt, die Stütze Rz. 5 ad Art. 712o zitiert.
				fundstelle:
					'Ist eine Mitberechtigte allein da, führt sie die eine Stimme der Einheit auch ohne ausdrückliche ' +
					'Vollmacht; der Kommentar spricht von einer vermuteten Vollmacht (ZGB Art. 712o Abs. 1; ' +
					'SVIT-Kommentar Rz. 19 und 24 ad Art. 712o). Sie ist selbst Eigentümerin (Rz. 5 ad Art. 712o). Ein ' +
					'Reglement darf die Zahl der Vertretungsmandate beschränken (Rz. 31 ad Art. 712m). Dass diese ' +
					'Stimmführung kein solches Mandat ist, sagt keine Stelle; das folgert Votum.'
			},
			{
				wert: 'mitzaehlen',
				bezeichnung: 'Zählt mit',
				imSatz: 'die Höchstzahl mit der Stimmführung für die eigene gemeinsame Einheit',
				imSatzDativ: 'der Höchstzahl mit der Stimmführung für die eigene gemeinsame Einheit',
				wirkung:
					'Die Stimmführung für die eigene gemeinsame Einheit belegt einen Platz in der Höchstzahl, wie eine ' +
					'gewöhnliche Vollmacht. Im selben Beispiel vertritt die Eigentümerin dann nur noch zwei Nachbarn. ' +
					'Ist die Zahl erreicht, nimmt Votum keine weitere Vollmacht an und nennt den Grund.',
				// Laienprüfung L-2 (wann wählen), Fachprüfung F-5 (was für diese Wahl spricht).
				fundstelle:
					'Diese Wahl passt, wenn Ihr Reglement die Stimmführung von Mitberechtigten ausdrücklich zur ' +
					'Höchstzahl zählt; sagt es nichts dazu, bleiben Sie bei der Vorgabe. Für sie spricht, dass das ' +
					'Gesetz die Stimme durch einen «Vertreter» abgeben lässt (ZGB Art. 712o Abs. 1). Ob ein Reglement ' +
					'die Stimmführung einbeziehen darf, sagt keine Stelle; Rz. 31 ad Art. 712m spricht nur von ' +
					'Vertretungsmandaten.'
			}
		],
		vorgabe: 'ausserhalb',
		vorgabeGrund: 'Die Mitberechtigte ist selbst Eigentümerin der Einheit, deren Stimme sie führt.',
		warumVorgabe:
			'Keine Stelle sagt, ob die Höchstzahl diese Stimmführung erfasst. Beide Fehler machen einen Beschluss ' +
			'angreifbar: Zählt Votum zu wenig, gilt eine Vollmacht zu viel. Zählt es zu viel, weist es eine gültige ' +
			'Stimme ab. Mitzählen ist hier deshalb nicht die sicherere Wahl. Vorgabe ist die Folgerung, dass die ' +
			'Mitberechtigte selbst Eigentümerin der Einheit ist, deren Stimme sie führt.',
		geltung:
			'Die Einstellung betrifft nur die Stimme für eine gemeinsame Einheit, an der die Person selbst ' +
			'beteiligt ist. Wer für eine juristische Person als ihr Organ handelt oder von Gesetzes wegen vertritt, ' +
			'etwa als Beiständin, zählt in beiden Wahlen nicht zur Höchstzahl. Unter «Zählt mit» bleibt die erste ' +
			// Fachprüfung F1 und F-4: die Regel mit ihrem Grund, und wo sie nicht reicht.
			'Stimme einer Person frei: Kommt eine Mitberechtigte ohne eigene Einheit nur für die gemeinsame ' +
			'Einheit, zählt diese nicht, nur ihre Vollmachten für andere. Zählt Ihr Reglement jede Stimmführung ' +
			'für eine gemeinsame Einheit als Vollmacht, auch in diesem Fall, prüfen Sie die Zahl am Einlass ' +
			// Laienprüfung Runde 2, R2-L-8: was bei voller Zahl zu tun ist.
			'selbst; ist sie voll, lassen Sie die weiteren Einheiten von einer anderen Person vertreten. Ohne ' +
			'Höchstzahl im Reglement wirkt die Einstellung nicht.',
		folgeMilderWahl:
			'Darf das Reglement die Stimmführung nicht einbeziehen, weist Votum eine Vollmacht ab, die gültig ' +
			'wäre. Auch dieser Fehler macht einen Beschluss angreifbar, wie umgekehrt eine Vollmacht zu viel.'
	},
	{
		/*
		 * **L16 wählt die Stufe der Folgeversammlung, nicht ein Mehr** (Migration
		 * 194; Entscheid 0054, Punkt 3). Kein Knoten trägt sie. Sie wirkt nur in
		 * `folgestufeNachVertagung`, wenn die vertagte erste an diesem Abend schon
		 * beschlussfähig war und es beim Vertagen nicht mehr ist
		 * (`zweiteNachLesart`, Fachprüfung F-1). War sie es nie und ist sie es
		 * auch beim Vertagen nicht, folgt in beiden Wahlen eine zweite; ist sie es
		 * beim Vertagen, eine neue erste (`warBeschlussfaehigBeimVertagen`,
		 * Entscheid 0072). Die
		 * zweite nach dieser Wahl trägt `tierByReading` (Migration 194), und
		 * Einladung, Protokoll und Nachweis sagen es.
		 */
		kennung: 'L16',
		frage: L16_FRAGE,
		gegenstand:
			// Laienprüfung L-13: kürzer; Fachprüfung F-1: nur nach verlorener Beschlussfähigkeit.
			'ob die nächste Versammlung als zweite gilt, wenn die vertagte schon beschlussfähig war und es beim ' +
			'Vertagen nicht mehr ist',
		wahlen: [
			{
				wert: 'neue_erste',
				bezeichnung: 'Neue erste Versammlung',
				imSatz: 'die neue erste Versammlung',
				imSatzDativ: 'der neuen ersten Versammlung',
				wirkung:
					'Votum legt beim Vertagen eine neue erste Versammlung an. Dort gilt die Beschlussfähigkeit einer ' +
					'ersten: nach Gesetz die Hälfte aller Eigentümer, mindestens zwei, mit zusammen der Hälfte der ' +
					'Wertquoten. Wird auch sie nicht beschlussfähig, folgt ihr eine zweite. Was beschlossen ist, bleibt ' +
					'gültig.',
				fundstelle:
					'Eine zweite Versammlung folgt auf eine erste, die nicht durchgeführt werden konnte (SVIT-Kommentar ' +
					'Rz. 20 und 34 ad Art. 712p). Den Fall einer Versammlung, die schon beschlussfähig war, regelt keine ' +
					'Stelle ausdrücklich.'
			},
			{
				wert: 'zweite',
				bezeichnung: 'Zweite Versammlung',
				imSatz: 'die zweite Versammlung nach Art. 712p Abs. 3',
				imSatzDativ: 'der zweiten Versammlung nach Art. 712p Abs. 3',
				wirkung:
					'Hat die Versammlung ihre Beschlussfähigkeit verloren und wird vertagt, legt Votum eine zweite ' +
					'Versammlung an (ZGB Art. 712p Abs. 3). Dort genügt nach ' +
					'Gesetz ein Drittel aller Eigentümer, mindestens zwei, für die Geschäfte aus der Einladung zur ' +
					'vertagten Versammlung. Der Termin liegt frühestens am elften Tag nach ihr. Was beschlossen ist, ' +
					'bleibt gültig.',
				fundstelle:
					'Handschin/Wyttenbach (S. 65) und das Bundesgericht zum Zweck von Abs. 3 (BGer 5A_865/2011 E. 5.1) ' +
					'lassen sich so lesen, dass auch dann eine zweite folgt, wenn die Beschlussfähigkeit im Lauf des ' +
					'Abends wegfällt. Ausdrücklich entschieden hat das kein Gericht.'
			}
		],
		vorgabe: 'neue_erste',
		// Laienprüfung L-10: mit seiner Bedingung.
		vorgabeGrund: 'Nach dem Vertagen einer schon beschlussfähigen Versammlung ist ein Beschluss mit nur einem Drittel angreifbar.',
		warumVorgabe:
			// Fachprüfung F-8.
			'Keine Stelle regelt den Fall ausdrücklich, und die Stellen, die es gibt, lassen beide Lesarten zu. Die Folgen sind ' +
			'ungleich: Unter der neuen ersten braucht es am neuen Termin mehr Anwesende, und kommen nicht genug, ' +
			'folgt eine zweite. Ein Beschluss mit nur einem Drittel kann dagegen angefochten werden und ist oft ' +
			'schon ausgeführt, wenn ein Gericht ihn aufhebt. Deshalb ist die strengere Wahl die Vorgabe.',
		geltung:
			'Die Einstellung wirkt nur, wenn eine erste Versammlung vertagt wird, die an diesem Abend schon ' +
			'beschlussfähig war (festgehalten oder verbindlich abgestimmt) und es beim Vertagen nicht mehr ist. ' +
			// Fachprüfung F-1: Abs. 2 verlangt eine ungenügende Beteiligung.
			'Ist sie beim Vertagen noch beschlussfähig, etwa weil die Zeit nicht reicht, folgt in beiden Wahlen ' +
			'eine neue erste: Eine zweite setzt nach Gesetz eine ungenügende Beteiligung voraus (ZGB Art. 712p ' +
			// Fachprüfung Runde 2, R2-F-1 und R2-F-6: woraus Votum beides liest.
			// Fachprüfung Runde 3, R3-F-1: was ohne Feststellung geschieht, und bis wann sie geht.
			'Abs. 2). Ob sie beschlussfähig war, liest Votum aus der Feststellung und den verbindlichen ' +
			// Entscheid 0072: ohne Beleg entscheidet die Anwesenheit beim Vertagen.
			// Laienprüfung K3C-L-1, L-2: der Bezug und warum festhalten.
			'Abstimmungen, ob sie es noch ist, aus der Anwesenheit. Fehlen Feststellung und verbindliche Abstimmung, ' +
			'entscheidet die Anwesenheit beim Vertagen: Sind genug da, folgt eine neue erste, sonst eine zweite. War ' +
			'die Versammlung nur zwischendurch beschlussfähig, merkt Votum das ohne Feststellung nicht und legt eine ' +
			'zweite an, wo nach der Vorgabe eine neue erste folgen müsste. Halten Sie die Beschlussfähigkeit deshalb ' +
			'fest, sobald sie erreicht ist, und tragen Sie vor dem Vertagen aus, wer gegangen ist. Massgebend ist die Wahl, die bei der Freigabe der ' +
			'vertagten Versammlung galt.',
		folgeMilderWahl: L16_FOLGE
	},
	{
		/*
		 * **L17 wählt das Mehr der Bezahlung aus dem Erneuerungsfonds** (Migration
		 * 196, Fassung 2026-11-20; Produktentscheid 17.11.2026). Zwei Knoten tragen
		 * sie, mit verschiedenem Mehr nach der Vorgabe: im gewöhnlichen Zweck das
		 * qualifizierte, an der bei der Schaffung vereinbarten Verwendung die
		 * Zustimmung aller (deshalb `weitereMehr`). Nach dem SVIT-Kommentar an
		 * beiden das einfache Mehr nach Köpfen. Die Wahl steuert ausserdem, welche
		 * Regel der Gemeinschaft dort gilt (`wendeReglementAn`).
		 */
		kennung: 'L17',
		frage: L17_FRAGE,
		gegenstand: L17_GEGENSTAND,
		wahlen: [
			{
				wert: 'streng',
				bezeichnung: L17_STRENG_BEZEICHNUNG,
				mehr: QUALIFIZIERTES_MEHR,
				weitereMehr: [EINSTIMMIGKEIT_ALLER],
				imSatz: 'die strengere Auffassung',
				imSatzDativ: 'der strengeren Auffassung',
				wirkung: L17_STRENG_WIRKUNG,
				fundstelle: L17_STRENG_FUNDSTELLE
			},
			{
				wert: 'svit',
				bezeichnung: L17_SVIT_BEZEICHNUNG,
				mehr: EINFACHES_MEHR,
				imSatz: 'die Auffassung des SVIT-Kommentars',
				imSatzDativ: 'der Auffassung des SVIT-Kommentars',
				wirkung: L17_SVIT_WIRKUNG,
				fundstelle: L17_SVIT_FUNDSTELLE
			}
		],
		vorgabe: 'streng',
		vorgabeGrund: L17_VORGABEGRUND,
		warumVorgabe: L17_WARUM_VORGABE,
		geltung: L17_GELTUNG,
		folgeMilderWahl: L17_FOLGE,
		nachAnnahme: L17_NACH_ANNAHME
	}
];

/**
 * Die Wahl zu L17, nach der ein Erfordernis rechnet, oder `undefined`, wo es L17
 * nicht trägt. Gelesen an `gemeinschaftslesart`, nachdem `wendeLesartAn` die
 * Wahl der Gemeinschaft angewandt hat: An der Kennung, nicht an den Kennungen
 * der Karten, weil der Kern die Fassungsdaten nicht einbinden kann.
 */
export function fondsentnahmewahl(e: {
	gemeinschaftslesart?: { kennung: string; wahl: string } | null;
}): Fondsentnahmewahl | undefined {
	const l = e.gemeinschaftslesart;
	if (l?.kennung !== 'L17') return undefined;
	return l.wahl === 'svit' || l.wahl === 'streng' ? l.wahl : undefined;
}

/** Die Vorgaben, wie sie gelten, solange niemand umstellt. */
export const LESARTEN_VORGABE: Lesartenwahl = {
	L1: 'bleibt',
	L2: 'einfach',
	L3: 'je_eigentuemer',
	L4: 'qualifiziert',
	L5: 'erste',
	L6: 'klausel',
	L7: 'zaehlt',
	L8: 'ruhen',
	L9: 'alle',
	L10: 'bleiben',
	L11: 'qualifiziert',
	L12: 'alle',
	L13: 'anwesende',
	L15: 'ausserhalb',
	L16: 'neue_erste',
	L17: 'streng'
};

/**
 * Die Wahl zu L1 an einem Erfordernis. Fehlt sie, stammt das Erfordernis von
 * vor Migration 170; gezählt wird dann nach der Vorgabe, wie diese Traktanden
 * immer gezählt haben. Gesetzt wird sie an jedem Traktandum mit Erfordernis,
 * auch am Grenzfall; ob sie wirkt, entscheidet die Zählung.
 */
export function ausstandswahlVon(e: { ausstandslesart?: Ausstandswahl | null }): Ausstandswahl {
	return e.ausstandslesart ?? LESARTEN_VORGABE.L1;
}

/**
 * Die Fundstelle der milden Seite von L1, an einer Stelle für alle Sätze.
 * **S. 63, nicht 62** (Fachprüfung L7, F-1, 06.11.2026; am PDF nachgemessen):
 * Die Seitenzahlen stehen am Fuss der Seite. Die «62» vor dem Satz mit Fn. 103
 * in der Textfassung ist die Fusszahl der vorigen Seite; die Seite mit dem
 * Satz trägt unten die 63 (PDF-Seite 19). F3b G-1 hatte sie als Seitenkopf
 * gelesen, und die Zahl kippte zweimal.
 */
export const L1_STELLE_ZUM_AUSSTAND =
	'Handschin/Wyttenbach, S. 63, mit Wermelinger, Zürcher Kommentar, Art. 712m N 154';

/**
 * Der Satz zu L1, wo ein Ausstand den Nenner aller Wertquoten berührt: im Saal
 * ohne Fundstellen, in der Auszählmappe und im Stimmnachweis mit ihnen; das
 * Protokoll nimmt `ausstandslesartProtokollsatz` (Entscheid 0062). Er nennt
 * die Lesart dieser Versammlung; die strenge Seite als Grundregel samt
 * Folgerung, die milde mit ihrer Fundstelle (Konzept, Kriterium 7).
 *
 * **Woher die Einordnung stammt** (früher bei `AUSSTAND_UNGEKLAERT`): Die
 * Fachprüfung zu Ä-27 (`quellen` `pruefung/berichte/2026-10-18-votum-ausstand-
 * basis-ae27.md`) zeigte am Volltext, dass Rz. 191 ad Art. 712m nur die
 * Grundregel nennt und nichts zum Ausstand; beide Werke führen beide Regeln,
 * ungeklärt ist ihr Zusammenspiel, kein Streit zweier Autoren. Anwaltsfrage
 * Nr. 2 ist offen.
 */
export function ausstandslesartSatz(wahl: Ausstandswahl, mitFundstellen: boolean): string {
	const frage = 'Ob die Wertquote einer Partei im Ausstand bei «allen Wertquoten» mitzählt, ist nicht geklärt.';
	// A5, Punkt 1b: der Grund statt der Software (Rz. 191 ad Art. 712m). Laienprüfung
	// A5, H1: nicht «abweichend von der Vorgabe», das klingt nach Regelverstoss.
	const grund = lesartVon('L1')?.vorgabeGrund ?? '';
	const nach =
		wahl === 'bleibt'
			? ` Gerechnet wird nach der Lesart «Wertquote zählt mit». Das ist die Standardeinstellung: ${grund}`
			: ` Gerechnet wird nach der Lesart «Wertquote fällt heraus», die für Ihre Gemeinschaft eingestellt ist. Die Standardeinstellung wäre die andere: ${grund}`;
	if (!mitFundstellen) return frage + nach;
	// Fachprüfung Block 2, Befund 2: nicht «die einzige» Stelle (schon in Ä-27
	// gestrichen), und sie sagt nicht ausdrücklich, dass der Nenner sinkt.
	// Laienprüfung N1: wer folgert, was «ruhend» heisst.
	return (
		frage +
		nach +
		(wahl === 'bleibt'
			? ' Diese Lesart stützt sich auf die Grundregel, nach der das Mehr nach Wertquoten am ganzen ' +
				'Stockwerkeigentum misst (Wermelinger, SVIT-Kommentar, Rz. 191 ad Art. 712m). Dass sie auch beim ' +
				'Ausstand gilt, sagt die Stelle nicht; es ist eine Folgerung. Beiläufig und für einen angenommenen Fall in dieselbe Richtung: BGer 5A_721/2021 E. 3.3. Eine Literaturstelle zum Ausstand ' +
				'nimmt das Stimmrecht dessen, der im Ausstand ist, aus der Berechnung des Mehrs ' +
				`(${L1_STELLE_ZUM_AUSSTAND}).`
			: ' Diese Lesart stützt sich auf eine Literaturstelle zum Ausstand, die das Stimmrecht dessen, der im ' +
				`Ausstand ist, aus der Berechnung des Mehrs nimmt (${L1_STELLE_ZUM_AUSSTAND}). Ob damit der ` +
				'Nenner aller Wertquoten sinkt, sagt sie nicht ausdrücklich. Nach der Grundregel misst das ' +
				'Mehr nach Wertquoten am ganzen Stockwerkeigentum (Wermelinger, SVIT-Kommentar, Rz. 191 ad ' +
				'Art. 712m).')
	);
}

/**
 * Die Protokollfassung des Satzes zu L1 (Entscheid 0062, K5 Gruppe 1): wie
 * gerechnet wurde, die offene Frage und die Fundstellen, ohne «Lesart» und
 * «Standardeinstellung». Die Fachprüfung zur Vorfrage (Frage 4) hält das für
 * genug; das «Warum» braucht das Protokoll nicht. Saal, Wand, Auswertung,
 * Auszählmappe und Stimmnachweis behalten `ausstandslesartSatz`.
 */
export function ausstandslesartProtokollsatz(wahl: Ausstandswahl): string {
	const frage = 'Ob die Wertquote einer Partei im Ausstand bei «allen Wertquoten» mitzählt, ist nicht geklärt.';
	return wahl === 'bleibt'
		? `${frage} Gerechnet wurde mit ihr. Diese Rechnung stützt sich auf die Grundregel, nach der das Mehr ` +
				'nach Wertquoten am ganzen Stockwerkeigentum misst (Wermelinger, SVIT-Kommentar, Rz. 191 ad ' +
				'Art. 712m). Dass sie auch beim Ausstand gilt, sagt die Stelle nicht; es ist eine Folgerung. Beiläufig ' +
				'und für einen angenommenen Fall in dieselbe Richtung: BGer 5A_721/2021 E. 3.3. Eine Literaturstelle ' +
				'zum Ausstand nimmt das Stimmrecht dessen, der im Ausstand ist, aus der Berechnung des Mehrs ' +
				`(${L1_STELLE_ZUM_AUSSTAND}).`
		: `${frage} Gerechnet wurde ohne sie. Diese Rechnung stützt sich auf eine Literaturstelle zum Ausstand, ` +
				'die das Stimmrecht dessen, der im Ausstand ist, aus der Berechnung des Mehrs nimmt ' +
				`(${L1_STELLE_ZUM_AUSSTAND}). Ob damit der Nenner aller Wertquoten sinkt, sagt sie nicht ` +
				'ausdrücklich. Nach der Grundregel misst das Mehr nach Wertquoten am ganzen Stockwerkeigentum ' +
				'(Wermelinger, SVIT-Kommentar, Rz. 191 ad Art. 712m).';
}

/**
 * Der Satz zu L1 auf der Karte vor der Abstimmung (Konzept, Kriterium 4; Review
 * DeepSeek zu Block 2, Befund 6). **K5 G5, Nr 139:** Die Karte zeigt ihn nur,
 * wenn jemand bei diesem Traktandum im Ausstand steht (`mitAusstand` im
 * Aufrufer); bis dahin stand er immer da, weil sich die Leitung nach einer
 * Ausstandserklärung nicht mehr darauf einstellen kann (A5-Bericht). Die
 * Wirkung je Wahl ohne Zahlenbeispiel; das Beispiel steht auf der Seite
 * «Lesarten».
 */
export function ausstandslesartKartensatz(wahl: Ausstandswahl): string {
	const andere: Ausstandswahl = wahl === 'bleibt' ? 'faellt_heraus' : 'bleibt';
	const name = (w: Ausstandswahl) => wahlInWorten('L1', w).replace(/ \(Vorgabe\)$/, '');
	const wirkung = (w: Ausstandswahl) =>
		w === 'bleibt'
			? 'die Wertquote im Ausstand bleibt in der Zahl aller Wertquoten und wirkt wie ein Nein'
			: 'die Zahl aller Wertquoten wird um die Wertquote im Ausstand kleiner, und die nötige Zahl sinkt';
	// A5, Punkt 1b: der Grund der Vorgabe statt der Software. Ohne Schlusspunkt,
	// weil der Satz hinter der Klammer weitergeht.
	const grund = (lesartVon('L1')?.vorgabeGrund ?? '').replace(/\.$/, '');
	return (
		`Steht jemand im Ausstand, rechnet dieses Traktandum nach der Lesart «${name(wahl)}»` +
		`${wahl === 'bleibt' ? ` (Standardeinstellung: ${grund})` : `, die für Ihre Gemeinschaft eingestellt ist (die Standardeinstellung wäre die andere: ${grund})`}: ` +
		`${wirkung(wahl)}. Nach der anderen Lesart («${name(andere)}») ` +
		// Laienprüfung Runde 5, N1: die Wirkung der anderen, nicht nur ihr Name.
		`${andere === 'bleibt' ? 'bliebe die Wertquote im Ausstand in der Zahl und wirkte wie ein Nein' : 'würde die Zahl aller Wertquoten um sie kleiner, und die nötige Zahl sänke'}. ` +
		'Nach der Auszählung nennt Votum dann auch das Ergebnis nach der anderen Lesart.'
	);
}

/**
 * Der Satz zur Wertquote im Ausstand, wo L1 nicht wirkt: an der
 * Ausschlussklage, wenn eine hinterlegte Regel dort Wertquoten verlangt. Die
 * Quote bleibt dann im Nenner, wie Beklagter und Angehörige in der Zahl
 * bleiben (1e; Produktentscheid 21.10.2026).
 */
export function ausstandFestSatz(): string {
	return (
		'Ob die Wertquote einer Partei im Ausstand bei «allen Wertquoten» mitzählt, ist nicht geklärt. ' +
		'Bei der Ermächtigung zur Ausschlussklage rechnet Votum unabhängig von der Lesart der ' +
		'Gemeinschaft mit ihr.'
	);
}

/** Dasselbe im Protokoll, ohne «Votum» und «Lesart» (Entscheid 0062, K5 Gruppe 1). */
export function ausstandFestProtokollsatz(): string {
	return (
		'Ob die Wertquote einer Partei im Ausstand bei «allen Wertquoten» mitzählt, ist nicht geklärt. ' +
		'Bei der Ermächtigung zur Ausschlussklage wurde mit ihr gerechnet.'
	);
}

/**
 * Die Wahl zu L3 an einem Erfordernis. Fehlt sie, stammt das Erfordernis von
 * vor Migration 172 und damit aus einer Fassung, an der L3 nicht wirkt; die
 * Vorgabe ist dann nur der Ersatzwert. Gesetzt wird sie an jedem Traktandum mit Erfordernis,
 * auch ausserhalb der Einsprache; ob sie wirkt, entscheidet die Zählung
 * (`zaehlweiseFuer` in `entscheidbaum.ts`).
 */
export function einsprachelesartVon(e: { einspracheLesart?: Einsprachewahl | null }): Einsprachewahl {
	return e.einspracheLesart ?? LESARTEN_VORGABE.L3;
}

/**
 * Die Wahl zu L10 an einem Erfordernis. Fehlt sie, stammt das Erfordernis von
 * vor Migration 189 und damit aus einer Fassung, an der L10 nicht wirkt; die
 * Vorgabe ist dann nur der Ersatzwert. Gesetzt wird sie an jedem Traktandum mit
 * Erfordernis, auch ausserhalb der Ausschlussklage; ob sie wirkt, entscheidet
 * die Zählung (`angehoerigenlesartWirkt` in `entscheidbaum.ts`).
 */
export function angehoerigenlesartVon(e: {
	angehoerigenlesart?: Angehoerigenlesart | null;
}): Angehoerigenlesart {
	return e.angehoerigenlesart ?? LESARTEN_VORGABE.L10;
}

/**
 * Die erste Fassung, in der die Gemeinschaft die Zählweise der Köpfe einstellt
 * (L13, Migration 192; Entscheid 0048, Antworten 4 bis 6).
 *
 * **Warum erst hier und nicht rückwirkend**, wie bei `ANGEHOERIGENLESART_AB`:
 * Ältere Traktanden rechnen nach ihrer Fassung (AD-4), die Köpfe unter den
 * Anwesenden und Vertretenen. Eine Wahl, die es damals nicht gab, darf daran
 * nichts ändern; freigegebene Traktanden rechnen nach ihrer Momentaufnahme.
 */
export const KOPFZAEHLWEISE_AB = '2026-11-14';

/**
 * Die Rechtsgrundlagen, an denen L13 wirkt (Entscheid 0048, Antwort 5, «Alle
 * ohne Bundesgerichtsentscheid»): der Wortlaut «Mehrheit aller Miteigentümer»
 * ohne Entscheid des Bundesgerichts zur Zählweise. **Nicht Art. 647d Abs. 1**:
 * Dort hat das Bundesgericht die Zählung unter den Anwesenden bestätigt (BGE
 * 144 III 510 E. 2.2.4). Art. 647 Abs. 1bis, den die Antwort nennt, gilt im
 * Stockwerkeigentum nicht und trägt keinen Knoten (Entscheid 0048, Anlass).
 * Verglichen wird der Anfang der Rechtsgrundlage, wie bei `wortlautArtikel`.
 */
export const KOPFZAEHLWEISE_ARTIKEL: readonly string[] = [
	'ZGB Art. 647a Abs. 2',
	'ZGB Art. 647b Abs. 1',
	'ZGB Art. 647c',
	'ZGB Art. 647e Abs. 2'
];

/**
 * **Bei Miteigentum auch Art. 647d Abs. 1** (Entscheid 0067; Fachprüfung
 * 19.11.2026, M1 und Frage 3): BGE 144 III 510 betrifft nach seiner Regeste das
 * Stockwerkeigentum und stützt die Zählung nach den Anwesenden auf Art. 712m
 * Abs. 2 und 712p, die im gewöhnlichen Miteigentum nicht gelten. Dort gilt der
 * Wortlaut «aller», an allen fünf Stellen.
 */
export const KOPFZAEHLWEISE_ARTIKEL_MITEIGENTUM: readonly string[] = [
	...KOPFZAEHLWEISE_ARTIKEL,
	'ZGB Art. 647d Abs. 1'
];

/** Die notwendigen baulichen Massnahmen: Dort tragen Rat und Protokoll zu L13 den Weg ans Gericht. */
export const NOTWENDIGE_ARBEITEN_ARTIKEL = 'ZGB Art. 647c';

/** Was L13 an einem Erfordernis liest. */
export interface Zaehlweisemerkmale {
	fassung?: string;
	typ: Ergebnistyp;
	rechtsgrundlage: string;
	kopfbasis: Kopfbasis;
	quelle?: string;
	enthaltungZaehltMit?: boolean;
	kopfzaehlweise?: Kopfzaehlweise;
	/**
	 * Für eine Miteigentümergemeinschaft hergeleitet (Entscheid 0067, Migration
	 * 201, `requirement_co_ownership`): Dann zählt L13 fest nach allen, auch an
	 * Art. 647d Abs. 1, und die Sätze des Stockwerkeigentums entfallen.
	 */
	miteigentum?: boolean;
}

/**
 * Ob L13 dieses Erfordernis betrifft: ab der Fassung 2026-11-14, an einem Mehr,
 * nach dem abgestimmt wird, ohne Regel des Reglements, mit einer Rechtsgrundlage
 * aus `KOPFZAEHLWEISE_ARTIKEL`. **Am gerechneten Erfordernis, nicht am
 * Knoten**: Nach der anderen Wahl von L2, L4 oder L11 kann die Rechtsgrundlage
 * eine andere sein (L4 «einfach» nach Art. 712m, L11 «einfach» nach
 * Art. 647a Abs. 1); dort wirkt L13 nicht.
 *
 * Ob sie auch wirkt, sagt `kopfzaehlweiseWirkt`: nicht, wo Votum die
 * Enthaltungsklausel des Reglements anwendet.
 */
export function kopfzaehlweiseBetrifft(e: Zaehlweisemerkmale): boolean {
	return (
		e.fassung !== undefined &&
		istKalendertag(e.fassung) &&
		e.fassung >= KOPFZAEHLWEISE_AB &&
		e.typ !== 'grenzfall' &&
		e.typ !== 'keine_abstimmung' &&
		e.typ !== 'reglementsmehr' &&
		e.quelle !== 'reglement' &&
		(e.kopfbasis === 'anwesend_vertreten' || e.kopfbasis === 'alle_eigentuemer') &&
		(e.miteigentum ? KOPFZAEHLWEISE_ARTIKEL_MITEIGENTUM : KOPFZAEHLWEISE_ARTIKEL).some((a) =>
			e.rechtsgrundlage.startsWith(a)
		)
	);
}

/**
 * Ob L13 an diesem Erfordernis nach der Regel des Miteigentums wirkt: fest
 * unter allen Miteigentümern, ohne Wahl und ohne zweites Ergebnis nach den
 * Anwesenden (Entscheid 0067). Die Sätze dazu ersetzen die des
 * Stockwerkeigentums (Fachprüfung, M2).
 */
export function zaehltNachMiteigentum(e: Zaehlweisemerkmale): boolean {
	return !!e.miteigentum && kopfzaehlweiseWirkt(e);
}

/**
 * Ob L13 an diesem Erfordernis wirkt. **Nicht, wo Votum die Enthaltungsklausel
 * anwendet** (Entscheid 0048, Antwort 10, «Reglement geht vor»): Die Klausel
 * greift nur beim einfachen Mehr der Anwesenden (`mitEinstellung` in
 * `reglement.ts`); dort zählen die Anwesenden und Vertretenen ohne die
 * Enthaltungen, gleich was die Gemeinschaft zur Zählweise eingestellt hat.
 * Die Klausel wird vor L13 angewandt, und die Texte sagen dieselbe Reihenfolge.
 */
export function kopfzaehlweiseWirkt(e: Zaehlweisemerkmale): boolean {
	return kopfzaehlweiseBetrifft(e) && e.enthaltungZaehltMit !== false;
}

/** Wo L13 das Erfordernis betrifft, die Enthaltungsklausel sie aber verdrängt (Antwort 10). */
export function kopfzaehlweiseVerdraengt(e: Zaehlweisemerkmale): boolean {
	return kopfzaehlweiseBetrifft(e) && e.enthaltungZaehltMit === false;
}

/**
 * Welche Wahl zu L13 ein Erfordernis rechnet, an dem sie wirkt: Das sagt sein
 * Mehr, wie bei den Lesarten am Knoten (`wahlDesKnotens`, Entscheid 0048,
 * Block A), nicht die gespeicherte Wahl. Weichen beide ab, sagt die Freigabe ab
 * (`zaehlweiseVeraltet`).
 */
export function kopfzaehlweiseDesMehrs(e: Pick<Zaehlweisemerkmale, 'kopfbasis'>): Kopfzaehlweise {
	return e.kopfbasis === 'alle_eigentuemer' ? 'alle' : 'anwesende';
}

/** Die andere Wahl zu L13. */
export function andereKopfzaehlweise(w: Kopfzaehlweise): Kopfzaehlweise {
	return w === 'alle' ? 'anwesende' : 'alle';
}

/**
 * Bildet das Erfordernis nach der Wahl zu L13 (Bauart A der Landkarte): Wo L13
 * wirkt, setzt die Wahl die Kopfbasis, und `requirement_head_base` speichert
 * sie; die Zählung bleibt, wie sie ist. Die Wahl steht daneben am Erfordernis,
 * als Nachweis und für die Sätze, wo die Enthaltungsklausel sie verdrängt.
 * Ohne Wirkung bleibt das Erfordernis, wie es ist.
 */
export function mitKopfzaehlweise<E extends Zaehlweisemerkmale>(e: E, wahl: Kopfzaehlweise | undefined): E {
	// Bei Miteigentum fest «alle» (Entscheid 0067; Migration 201 hält es an `stweg`).
	const w = e.miteigentum ? 'alle' : (wahl ?? LESARTEN_VORGABE.L13);
	/*
	 * **Die Wahl steht ab der Fassung an jedem Erfordernis mit Mehr**, auch wo
	 * L13 das gerechnete Mehr nicht betrifft (Codeprüfung Block C, M2;
	 * Fachprüfung Nachtrag, N-F-1): Unter L4 oder L11 «einfach» stützt sich das
	 * gerechnete Mehr auf Art. 712m bzw. Art. 647a Abs. 1, das andere aber auf
	 * Art. 647b Abs. 1. Ohne die Wahl am Erfordernis zählte das zweite Ergebnis
	 * nach «qualifiziert» unter «Alle Eigentümer» still die Anwesenden.
	 */
	if (!kopfzaehlweiseBetrifft(e)) return mitMehrAbDerFassung(e) ? { ...e, kopfzaehlweise: w } : e;
	if (!kopfzaehlweiseWirkt(e)) return { ...e, kopfzaehlweise: w };
	return { ...e, kopfzaehlweise: w, kopfbasis: w === 'alle' ? 'alle_eigentuemer' : 'anwesend_vertreten' };
}

/** Ein gespeichertes Erfordernis, soweit L13 es liest, aus den Spalten von `agenda_item`. */
export interface GespeicherteZaehlweise {
	fassung: string | null;
	typ: string | null;
	rechtsgrundlage: string | null;
	kopfbasis: string | null;
	quelle: string | null;
	enthaltungZaehltMit: boolean | null;
	/** `requirement_co_ownership` (Migration 201); `null` heisst Stockwerkeigentum. */
	miteigentum?: boolean | null;
	/**
	 * Das andere Mehr der gespeicherten Lesart am Mehr (L2, L4, L11), aus
	 * `requirement_reading->'andere'`. Fehlt es, hat das Traktandum keine.
	 */
	andere?: { typ: string | null; rechtsgrundlage: string | null; kopfbasis: string | null } | null;
}

/**
 * Ob ein gespeichertes Traktandum nach einer anderen Zählweise der Köpfe
 * rechnet, als die Gemeinschaft eingestellt hat (Akzeptanzkriterium 4), wie
 * `angehoerigeNachzuziehen` zu L10. Die Freigabe sagt danach ab
 * (`veralteteLesartenIn`); der Kasten «Erfordernisse nachziehen» vergleicht das
 * neu hergeleitete Mehr und nimmt dieselbe Bedingung zusätzlich in seinen
 * Vergleich (`veralteteErfordernisseIn`), damit er jedes Traktandum zeigt, zu
 * dem die Freigabe absagt. Welche Wahl das Traktandum rechnet, sagt sein Mehr
 * (`kopfzaehlweiseDesMehrs`).
 *
 * **Auch ein Traktandum einer früheren Fassung**, wenn die Gemeinschaft «Alle
 * Eigentümer» eingestellt hat und L13 an ihm wirkte, wäre es nach der Fassung
 * 2026-11-14 hergeleitet (Codeprüfung Block C, N1; Entscheid der Sitzung wie
 * L10): Es rechnet nach seiner Fassung unter den Anwesenden, die
 * Momentaufnahme fröre aber «Alle Eigentümer» ein. Nachgezogen trägt es die
 * aktuelle Fassung und ist nicht mehr veraltet. **Dort zählt auch das andere
 * Mehr** (Codeprüfung Block C, Lauf 2, N-B): Unter L4 oder L11 «einfach» wirkt
 * L13 am gerechneten Mehr nicht, am qualifizierten nach Art. 647b Abs. 1 schon;
 * das zweite Ergebnis zählte sonst die Anwesenden, wo die Momentaufnahme «alle»
 * nennt.
 */
export function zaehlweiseVeraltet(
	z: GespeicherteZaehlweise,
	gemeinschaft: Kopfzaehlweise | undefined,
	/**
	 * Die Art der Gemeinschaft heute (Migration 201). **Weicht sie vom Merkmal am
	 * Traktandum ab, ist es veraltet**, wo L13 nach einer der beiden Arten wirken
	 * kann: Ein Mehr, das vor dem Wechsel zum Miteigentum hergeleitet wurde,
	 * zählt an Art. 647d noch die Anwesenden, und seine Sätze sprächen vom
	 * Stockwerkeigentum. Ohne Angabe wird nicht verglichen.
	 */
	miteigentum?: boolean
): boolean {
	const m = zaehlweisemerkmaleAus(z);
	if (gemeinschaft === undefined || m === null || m.fassung === undefined || !istKalendertag(m.fassung)) return false;
	/*
	 * **Jedes Traktandum mit Erfordernis, nicht nur die der Mehrheit aller**
	 * (Codeprüfung zum zweiten Schnitt, Lauf 2, H1 und N4): Mit der Art wechseln
	 * auch die Rechtsgrundlage der Wahl einer Verwaltung (`MITEIGENTUM_RECHTSGRUNDLAGE`)
	 * und die Lesarten am Mehr; am gespeicherten Mehr ist das nicht zu sehen.
	 */
	// Nicht am Grenzfall: Er ist vor der Freigabe nur ein Hinweis, und der Kasten zieht ihn nicht nach (Lauf 3, M5).
	if (miteigentum !== undefined && miteigentum !== !!z.miteigentum && m.typ !== 'grenzfall') return true;
	if (m.fassung < KOPFZAEHLWEISE_AB) {
		if (gemeinschaft !== 'alle') return false;
		// Die Enthaltungsklausel wirkt nur am einfachen Mehr der Anwesenden; das andere
		// Mehr erbt sie nicht (Codeprüfung Block C, Lauf 3, N3-1).
		const andere = z.andere ? zaehlweisemerkmaleAus({ ...z, ...z.andere, enthaltungZaehltMit: null }) : null;
		return [m, andere].some((x) => x !== null && kopfzaehlweiseWirkt({ ...x, fassung: KOPFZAEHLWEISE_AB }));
	}
	return kopfzaehlweiseWirkt(m) && kopfzaehlweiseDesMehrs(m) !== gemeinschaft;
}

/** Die Merkmale aus den Spalten, oder `null`, wo eines fehlt. */
export function zaehlweisemerkmaleAus(z: GespeicherteZaehlweise): Zaehlweisemerkmale | null {
	if (!z.fassung || !z.typ || z.rechtsgrundlage === null || !z.kopfbasis) return null;
	return {
		fassung: z.fassung,
		// Die Zeichenketten aus der Datenbank; eine fremde trifft keine Bedingung.
		typ: z.typ as Ergebnistyp,
		rechtsgrundlage: z.rechtsgrundlage,
		kopfbasis: z.kopfbasis as Kopfbasis,
		quelle: z.quelle ?? undefined,
		enthaltungZaehltMit: z.enthaltungZaehltMit ?? undefined,
		...(z.miteigentum ? { miteigentum: true } : {})
	};
}

/** Ab der Fassung von L13 und mit einem Mehr, nach dem abgestimmt wird. */
function mitMehrAbDerFassung(e: Zaehlweisemerkmale): boolean {
	return (
		e.fassung !== undefined &&
		istKalendertag(e.fassung) &&
		e.fassung >= KOPFZAEHLWEISE_AB &&
		e.typ !== 'grenzfall' &&
		e.typ !== 'keine_abstimmung'
	);
}

/** Ob, wer im Ausstand ist, nach L13 in der Zahl aller Eigentümer bleibt (Antwort 9). */
export function ausstandBleibtNachZaehlweise(e: Zaehlweisemerkmale): boolean {
	return kopfzaehlweiseWirkt(e) && kopfzaehlweiseDesMehrs(e) === 'alle';
}

/**
 * Der Kartensatz zu L3 auf der Karte vor der Abstimmung (Entwurf Block 5,
 * «Kartensatz L3»; Konzept, Kriterium 4). Er ersetzt ab der Fassung 2026-10-28
 * den bisherigen Hinweis `zaehlweiseBeiEinsprache`, in einer Gemeinschaft je
 * Einheit. Die beiden Wahlen unterscheiden sich nach dem Mechanismus der
 * übrigen Lesarten; die Texte sind vor der Laien- und Fachprüfung und werden
 * danach nur in Claude Code geändert.
 */
export function einsprachelesartKartensatz(wahl: Einsprachewahl): string {
	// Wie die übrigen Kartensätze (`ausstandslesartKartensatz`): die
	// Standardeinstellung mit ihrem Grund. Ein Datum der Wahl
	// kennt diese reine Funktion nicht; es steht auf der Seite «Lesarten».
	// Laienprüfung Runde 2, R2-10: bei der Abweichung, dass die Frage offen ist.
	// A5, Punkt 1b: der Grund der Vorgabe statt der Software. Ohne Schlusspunkt,
	// weil der Satz hinter der Klammer weitergeht.
	const grund = (lesartVon('L3')?.vorgabeGrund ?? '').replace(/\.$/, '');
	const vorher =
		wahl === 'je_eigentuemer'
			? ` (Standardeinstellung: ${grund})`
			: ` (die Standardeinstellung wäre die andere: ${grund}); ob eine Zählung je Einheit bei der Einsprache gilt, ist nicht geklärt`;
	if (wahl === 'je_eigentuemer') {
		return (
			'Bei der Einsprache hat nach der Einstellung Ihrer Gemeinschaft jeder Eigentümer eine ' +
			`Stimme, auch wer mehrere Einheiten hat${vorher}. Nach der anderen Zählweise hätte jede ` +
			'Einheit eine Stimme, wie sonst in Ihrer Gemeinschaft. Votum zählt beides und zeigt Ihnen ' +
			'beide Ergebnisse nach dem Schliessen, bevor Sie das Ergebnis im Saal bekanntgeben. ' +
			HANDZEICHEN_SATZ
		);
	}
	return (
		'Bei der Einsprache hat nach der Einstellung Ihrer Gemeinschaft jede Einheit eine Stimme, ' +
		`wie sonst in Ihrer Gemeinschaft${vorher}. Nach Gesetz hätte jeder Eigentümer eine Stimme, ` +
		'auch wer mehrere Einheiten hat. Votum zählt beides und zeigt Ihnen beide Ergebnisse nach ' +
		'dem Schliessen, bevor Sie das Ergebnis im Saal bekanntgeben. ' +
		HANDZEICHEN_SATZ
	);
}

/**
 * Die Texte der Handzählung an der Einsprache (Entwurf Block 5, «Handzählung an
 * der Einsprache»), nur wo L3 gilt. Vor der Laien- und Fachprüfung; geändert
 * werden sie danach nur in Claude Code. Die Zählhilfe mit den Namen baut der
 * Aufrufer aus `einspracheZaehlhilfe` (sie braucht die Momentaufnahme).
 */
// Laienprüfung Block 5, L5-13: dass bei Handzeichen zweimal gezählt wird,
// schon auf der Karte, nicht erst beim Zählen.
const HANDZEICHEN_SATZ =
	'Stimmen Sie mit Handzeichen ab, zählen Sie dieselben Hände zweimal, je Eigentümer und je Einheit. ' +
	// Laienprüfung Runde 2, R2-2: was die Leitung danach verkündet.
	'Verkünden Sie das Ergebnis nach Ihrer Einstellung und nennen Sie das andere dazu; beide stehen im ' +
	'Protokoll.';

export function einspracheHandzaehlungTexte(wahl: Einsprachewahl): {
	ueberschrift: string;
	erklaerung: string;
	feldEigentuemer: string;
	feldEinheit: string;
	zusatz: string;
	/** Die Absage, wenn die zweite Zählung fehlt, obwohl sie Pflicht ist. */
	absage: string;
} {
	const eingestellt = wahl === 'je_eigentuemer' ? 'jeder Eigentümer' : 'jede Einheit';
	const andere = wahl === 'je_eigentuemer' ? 'je Einheit' : 'je Eigentümer';
	// Laien- und Fachprüfung Block 5: nicht «jede Hand eine Stimme», denn
	// Vollmachten und gemeinsames Eigentum zählen anders (Fach F5-4, Rz. 181 ad
	// Art. 712m; Laien L5-2); einmal abstimmen, zweimal zählen (L5-3); was eine
	// Stimme je Einheit ist (L5-5).
	return {
		ueberschrift: 'Bei der Einsprache zweimal zählen',
		erklaerung:
			'Ihre Gemeinschaft zählt je Einheit. Bei der Einsprache hat nach Ihrer Einstellung ' +
			`${eingestellt} eine Stimme. Votum zeigt nach dem Schliessen auch das Ergebnis nach der ` +
			'anderen Zählweise. Lassen Sie deshalb nur einmal abstimmen und zählen ' +
			// Fachprüfung Runde 2, R2-1 (Vollmachten des Betroffenen, Rz. 185 ad
			// Art. 712c); Laien R2-4 mit Rz. 28 ad Art. 712o (uneinig).
			// K5 G5, Nr 137: Der Betroffene stimmt nicht mit (Art. 712c Abs. 2 «die
			// übrigen», Rz. 185 ad Art. 712c) und übt auch keine Vollmachten aus
			// (BGE 134 III 481 E. 3.8; `quellen` Frage 82, Entscheid 0038); wer ihn
			// vertritt, zählt für ihn nicht (Rz. 26 ad Art. 712m; Fachprüfung K5 G5,
			// F-3). Als Handlung der Leitung, vor der Abstimmung (Laienprüfung, L-9).
			// An alle, weil er fehlen und vertreten sein kann (Fach R2-F-2, Laien R2-L-3).
			'Sie dieselben Hände zweimal, für jede Zählung eine Zahl. Wer verkauft, vermietet oder ' +
			'belastet, stimmt nicht mit. Sagen Sie das vor der Abstimmung allen: Er hebt die Hand nicht, ' +
			'auch nicht für die, die ihm eine Vollmacht gegeben haben, und niemand hebt sie für ihn, auch ' +
			'wer seine Vollmacht hat. Wer sonst eine Vollmacht hat, zählt in beiden Zählungen auch für die ' +
			'Vertretenen. ' +
			// Laienprüfung Runde 3, R3-3: was «wie eine Enthaltung» im Saal heisst.
			'Sind sich gemeinsame Eigentümer einer Einheit nicht einig, zählt ihre Stimme wie eine ' +
			'Enthaltung und wirkt damit wie ein Nein; bitten Sie sie, sich vorher zu einigen. ' +
			// A5, Punkt 9 (Entscheid 0029): Eine Partei hat eine Hand, nicht eine je Person.
			'Mehrere Personen derselben Partei, etwa ein Ehepaar mit einer Wohnung, zählen zusammen einmal.',
		feldEigentuemer:
			'Je Eigentümer: jeder Eigentümer eine Stimme, Eigentümer einer gemeinsamen Einheit zusammen eine',
		feldEinheit:
			'Je Einheit: jede Einheit mit Stimme nach dem Reglement eine Stimme, Einstellplätze oft keine',
		zusatz: 'gilt nach Ihrer Einstellung',
		absage:
			`Tragen Sie auch die Zählung ${andere} ein. Anwesend sind Eigentümer, die je Einheit ` +
			'nicht genau eine Stimme haben; die beiden Zählungen können deshalb auseinandergehen.'
	};
}

/** Der Vorsatz der Absage, vor der Liste der Namen (`einspracheZaehlhilfe`). */
export const EINSPRACHE_ZAEHLHILFE_VORSATZ =
	// Laienprüfung Block 5, L5-4: mit der Zahl, und ohne «mehr oder weniger als
	// eine Stimme je Einheit», das wörtlich jeder Partei zutrifft.
	'Bei der Zählung je Einheit zählen diese Anwesenden nicht einfach einmal: ';

/** Der Vorsatz je Zählung, vor der Liste der Hände (A5, Punkt 9; `einspracheHaende`). */
export function einspracheHaendeVorsatz(zaehlung: Einsprachewahl): string {
	return zaehlung === 'je_einheit'
		? EINSPRACHE_ZAEHLHILFE_VORSATZ
		: 'Bei der Zählung je Eigentümer zählen diese Anwesenden nicht einfach einmal: ';
}

/** Wer die Lesarten umstellen darf (Migration 169, `stweg.reading_changer`). */
export type Lesartenrecht = 'verwaltung' | 'verwaltung_und_leitung';

export const LESARTENRECHT_VORGABE: Lesartenrecht = 'verwaltung';

export const LESARTENRECHT_IN_WORTEN: Readonly<Record<Lesartenrecht, string>> = {
	verwaltung: 'Nur die Verwaltung',
	verwaltung_und_leitung: 'Verwaltung und Sitzungsleitung'
};

export function lesartVon(kennung: string): Lesart | undefined {
	return LESARTEN.find((l) => l.kennung === kennung);
}

/** Die Wahl in Worten, «(Vorgabe)» angehängt, wo sie es ist. */
export function wahlInWorten(kennung: string, wert: string): string {
	const lesart = lesartVon(kennung);
	const wahl = lesart?.wahlen.find((w) => w.wert === wert);
	if (!lesart || !wahl) return wert;
	return wert === lesart.vorgabe ? `${wahl.bezeichnung} (Vorgabe)` : wahl.bezeichnung;
}

/**
 * Darf diese Rolle die Lesarten umstellen?
 *
 * Die Verwaltung immer; die Sitzungsleitung nur, wenn die Gemeinschaft es
 * erlaubt. **Nur die Lesarten:** Wer umstellen darf und die
 * Universalversammlung ändert allein die Verwaltung, über die
 * Reglementsseite und den Pfadwächter (`rollen.ts`).
 */
export function darfLesartenUmstellen(rolle: Rolle | null | undefined, recht: Lesartenrecht): boolean {
	if (rolle === 'admin') return true;
	return rolle === 'chair' && recht === 'verwaltung_und_leitung';
}

/**
 * Prüft eine Eingabe gegen den Katalog. Was fehlt, bleibt `undefined` und
 * damit, wie es war; ein unbekannter Wert wirft.
 */
export function pruefeLesartenwahl(eingabe: Record<string, unknown>): Partial<Lesartenwahl> {
	const aus: Partial<Lesartenwahl> = {};
	for (const lesart of LESARTEN) {
		const wert = eingabe[lesart.kennung];
		if (wert === undefined || wert === null || wert === '') continue;
		if (typeof wert !== 'string' || !lesart.wahlen.some((w) => w.wert === wert)) {
			throw new Error(`Unbekannte Wahl «${String(wert)}» für die Lesart ${lesart.kennung}.`);
		}
		(aus as Record<string, string>)[lesart.kennung] = wert;
	}
	return aus;
}

export function pruefeLesartenrecht(wert: unknown): Lesartenrecht {
	if (wert === 'verwaltung' || wert === 'verwaltung_und_leitung') return wert;
	throw new Error(`Unbekannte Angabe «${String(wert)}» dazu, wer die Lesarten umstellt.`);
}

// ── Am Erfordernis ─────────────────────────────────────────────────────────

/** Was eine Wahl an der Rechnung bestimmt. */
export interface Lesartmehr {
	wahl: string;
	typ: Ergebnistyp;
	rechtsgrundlage: string;
	kopfbasis: Kopfbasis;
	quotenbasis: Quotenbasis;
	kopfSchwelle: Schwelle | null;
	quotenSchwelle: Schwelle | null;
	/**
	 * Wie die Enthaltungen in diesem Mehr zählen, wenn es eigens gebildet wurde
	 * (`mitEinstellung` in `reglement.ts`): `null` heisst «zählen mit». Fehlt
	 * das Feld, ist es nie eigens gebildet worden, und das zweite Ergebnis
	 * übernimmt die Angabe des Erfordernisses.
	 */
	enthaltungZaehltMit?: boolean | null;
}

/**
 * Die Lesart, nach der ein Erfordernis gebildet ist, als Teil des Nachweises
 * (AD-4): Kennung, die angewandte Wahl, ob sie die Vorgabe ist, und was die
 * andere verlangt. Mit `andere` lässt sich das zweite Ergebnis ohne Regelwerk
 * nachrechnen.
 */
export interface AngewandteLesart {
	kennung: LesartKennung;
	wahl: string;
	vorgabe: boolean;
	andere: Lesartmehr;
}

/** Die Felder eines Erfordernisses, die eine Lesart liest und setzt. */
export interface ErfordernisMitLesart {
	typ: Ergebnistyp;
	rechtsgrundlage: string;
	kopfbasis: Kopfbasis;
	quotenbasis: Quotenbasis;
	kopfSchwelle: Schwelle | null;
	quotenSchwelle: Schwelle | null;
	quelle: string;
	enthaltungZaehltMit?: boolean;
	gemeinschaftslesart?: AngewandteLesart;
	/** Die Fassung, für L13 (`kopfzaehlweiseBetrifft`). */
	fassung?: string;
	/** Die Wahl zu L13 (Migration 192), wo L13 das Erfordernis betrifft. */
	kopfzaehlweise?: Kopfzaehlweise;
}

/**
 * Der Knoten so, wie er nach der eingestellten Lesart rechnet, für die
 * Ergebniskarte der Herleitung (Review DeepSeek, B1). Ohne Lesart oder nach
 * der Wahl, die der Knoten rechnet (`wahlDesKnotens`), der Knoten selbst; ob
 * diese Wahl die Vorgabe ist, spielt keine Rolle (Entscheid 0048, Block A).
 * Sonst tauschen Mehr, Bezugsgrössen und Rechtsgrundlage, wie `wendeLesartAn`
 * es am Erfordernis tut, und eine unbekannte Wahl wirft wie dort. Die
 * knoteneigene Formel fällt weg, weil sie das Mehr des Knotens beschreibt;
 * trägt die andere Wahl eine eigene
 * (`andere.formel`, E1 L12), steht diese. Den Hinweis zum Wortlaut bestimmt die neue
 * Rechtsgrundlage (Codeprüfung, Befund 1: `pruefeRegelwerk` verlangt ihn für
 * Art. 647b). Der getauschte Baum muss `pruefeRegelwerk` bestehen (Test).
 */
export function knotenNachLesart(rw: Regelwerk, k: Ergebnisknoten, wahlen: Lesartenlage): Ergebnisknoten {
	if (wahlen.miteigentum) {
		/*
		 * Im Miteigentum ohne Lesart am Mehr (Z-4), mit der Rechtsgrundlage des
		 * Miteigentums, wo sie schon umgestellt ist (Z-1), und nach allen (0067).
		 */
		const { lesart: _lesart, ...ohne } = k;
		void _lesart;
		const grundlage = MITEIGENTUM_RECHTSGRUNDLAGE[k.id];
		return knotenNachZaehlweise(
			rw,
			{ ...ohne, ...(grundlage ? { rechtsgrundlage: grundlage, wortlautAbweichung: true } : {}), miteigentum: true },
			'alle'
		);
	}
	return knotenNachZaehlweise(rw, knotenNachMehrlesart(rw, k, wahlen), wahlen.L13);
}

/**
 * Der Knoten nach der Wahl zu L13, für die Ergebniskarte (Block C): Wo L13 nach
 * `kopfzaehlweiseBetrifft` wirken kann und die Gemeinschaft «Alle Eigentümer»
 * eingestellt hat, zählt der Knoten die Köpfe aller Eigentümer. Bezugsgrösse,
 * Zahlenbeispiel und Hinweis zum Wortlaut (Fassung 4c, `ergebniskarte`) folgen
 * der Kopfbasis; die Formel des Typs nennt die Anwesenden und weicht der
 * Formel der Fassung für alle Eigentümer (`formelAlleEigentuemer`), wie
 * `pruefeRegelwerk` es an jedem Knoten mit anderer Kopfbasis verlangt.
 *
 * **Ohne die Enthaltungsklausel**: Die kennt der Knoten nicht. Wendet Votum sie
 * an, ruft die Seite diese Funktion mit «Anwesende und Vertretene» auf
 * (`zaehlweiseFuerKarte` in `reglement.ts`); die Karte sagt dann die Sätze aus
 * Abschnitt 6 der Endfassung.
 */
export function knotenNachZaehlweise(
	rw: Regelwerk,
	k: Ergebnisknoten,
	wahl: Kopfzaehlweise | undefined
): Ergebnisknoten {
	// Bei Miteigentum fest «alle», auch an Art. 647d (Entscheid 0067).
	if (wahl !== 'alle' && !k.miteigentum) return k;
	if (!kopfzaehlweiseBetrifft({ ...k, fassung: rw.fassung, quelle: undefined })) return k;
	if (k.kopfbasis !== 'anwesend_vertreten') return k;
	const formel = rw.formelAlleEigentuemer?.[k.typ];
	if (!formel) throw new Error(`Fassung ${rw.fassung}: Für «${k.typ}» fehlt die Formel unter allen Eigentümern.`);
	return { ...k, kopfbasis: 'alle_eigentuemer', formel };
}

function knotenNachMehrlesart(rw: Regelwerk, k: Ergebnisknoten, wahlen: Lesartenwahl): Ergebnisknoten {
	const l = k.lesart;
	if (!l) return k;
	const gewaehlt = wahlen[l.kennung];
	if (gewaehlt === wahlDesKnotens(k)) return k;
	if (gewaehlt !== l.andere.wahl) {
		throw new Error(`Lesart ${l.kennung}: Die Wahl «${gewaehlt}» kennt der Knoten «${k.id}» nicht.`);
	}
	const { formel: _formel, wortlautAbweichung: _wortlaut, ...ohne } = k;
	void _formel;
	void _wortlaut;
	const wortlaut = rw.wortlautArtikel.some((a) => l.andere.rechtsgrundlage.startsWith(a));
	return {
		...ohne,
		typ: l.andere.typ,
		rechtsgrundlage: l.andere.rechtsgrundlage,
		kopfbasis: l.andere.kopfbasis,
		quotenbasis: l.andere.quotenbasis,
		/*
		 * Der Rang sagt, was das gerechnete Erfordernis trägt (Lesart L6,
		 * Fassung 2026-11-05): Wählt die Gemeinschaft an einer Reglementskarte
		 * das Gesetz, trägt es das Gesetz. `pruefeRegelwerk` hält Rang und
		 * Rechtsgrundlage auch im getauschten Baum gleich.
		 */
		...(k.rang === 'reglement' && !l.andere.rechtsgrundlage.startsWith('Reglement') ? { rang: 'gesetz' as const } : {}),
		// Der eigene Weg der anderen Wahl, wo sie einen trägt (L6, R2-G-3).
		...(l.andere.einstimmigkeitsweg
			? {
					einstimmigkeitsweg: l.andere.einstimmigkeitsweg,
					// Der Weg des Knotens bleibt daneben, für eine Regel der Zustimmung aller (N1).
					einstimmigkeitswegDesKnotens: k.einstimmigkeitsweg ?? null
				}
			: {}),
		// Die eigene Formel der anderen Wahl, wo die des Typs ihr widerspräche (E1, L12).
		...(l.andere.formel ? { formel: l.andere.formel } : {}),
		// Hinweise, die nach der anderen Wahl anders lauten (E1, L9; Fachprüfung F-3).
		// Die Schlüssel unter `hinweiseUnterRegel` ziehen mit, sonst zeigten sie auf
		// Hinweise, die der getauschte Knoten nicht trägt (`pruefeRegelwerk`).
		...(l.andere.hinweisErsatz
			? {
					hinweise: (k.hinweise ?? []).map(
						(h) => l.andere.hinweisErsatz!.find((x) => x.alt === h)?.neu ?? h
					),
					...(k.hinweiseUnterRegel
						? {
								hinweiseUnterRegel: k.hinweiseUnterRegel.map((u) => {
									const neu = l.andere.hinweisErsatz!.find((x) => x.alt === u.hinweis)?.neu;
									return neu ? { ...u, hinweis: neu } : u;
								})
							}
						: {})
				}
			: {}),
		...(wortlaut ? { wortlautAbweichung: true } : {})
	};
}

/**
 * Die Wahl des Katalogs, deren Mehr dieses Mehr ist (verglichen werden Typ und
 * die beiden Bezugsgrössen, wie in `pruefeLesartenImRegelwerk`), oder
 * `undefined`, wenn keine oder mehr als eine passt.
 */
export function wahlNachMehr(kennung: string, mehr: Wahlmehr): string | undefined {
	const passend = (lesartVon(kennung)?.wahlen ?? []).filter((w) => mehrDerWahl(w).some((m) => gleichesMehr(mehr, m)));
	return passend.length === 1 ? passend[0].wert : undefined;
}

/** Jedes Mehr, das eine Wahl an einem Knoten verlangen kann (`mehr` und `weitereMehr`, L17). */
function mehrDerWahl(w: Lesartwahlmoeglichkeit): Wahlmehr[] {
	return w.mehr ? [w.mehr, ...(w.weitereMehr ?? [])] : [];
}

/**
 * Welche Wahl rechnet dieser Knoten? Die Wahl des Katalogs, deren Mehr dem
 * Mehr des Knotens gleicht (Entscheid 0048, Block A).
 *
 * **Am Knoten, nicht an der Vorgabe des Katalogs.** Bis Block A verglich
 * `knotenNachLesart` die Wahl der Gemeinschaft mit der Vorgabe. Das trug nur,
 * solange jeder Knoten jeder Fassung die Vorgabe rechnet. Stellt eine Fassung
 * die Vorgabe um (bei L4 auf «qualifiziert»), rechnet der Knoten einer
 * früheren Fassung weiter das einfache Mehr, und `andere` heisst dort
 * «qualifiziert»: Die Wahl «einfach» liefe in den Fehler «kennt der Knoten
 * nicht», die Wahl «qualifiziert» gälte als Vorgabe, und der Knoten rechnete
 * still einfach.
 *
 * **Wirft, statt zu raten**, wenn keine oder mehr als eine Wahl passt: Ein
 * Knoten, dessen Mehr der Katalog keiner Wahl zuschreibt, ist ein Fehler der
 * Fassung, und `pruefeLesartenImRegelwerk` meldet ihn an jeder Fassung.
 */
export function wahlDesKnotens(k: Ergebnisknoten): string {
	const l = k.lesart;
	if (!l) throw new Error(`Der Knoten «${k.id}» trägt keine Lesart.`);
	const wahl = wahlNachMehr(l.kennung, k);
	if (wahl === undefined) {
		throw new Error(
			`Lesart ${l.kennung}: Der Knoten «${k.id}» rechnet nicht genau eine Wahl des Katalogs.`
		);
	}
	return wahl;
}

/** Das gespeicherte Mehr eines Traktandums, wie es aus der Datenbank kommt. */
export interface GespeichertesMehr {
	/** `requirement_type` */
	typ: string | null;
	/** `requirement_head_base` */
	kopfbasis: string | null;
	/** `requirement_quota_base` */
	quotenbasis: string | null;
}

/**
 * Welche Wahl rechnet ein Traktandum, das keine Wahl gespeichert hat? Gefragt
 * von der Freigabe und vom Kasten «Erfordernisse nachziehen»
 * (`server/freigabe.ts`, `server/reglement.ts`), die beide dieselbe Antwort
 * geben müssen, sonst nennte die Absage der Freigabe einen Weg, den es nicht
 * gibt.
 *
 * Ein solches Traktandum stammt aus einer Fassung, deren Knoten die Lesart
 * noch nicht trug (L2 hängt an einem Knoten, den es vorher gab). Es rechnet,
 * was der Knoten **seiner** Fassung rechnet (`knotenDerFassung` in `rules/`);
 * gibt es ihn nicht, was das gespeicherte Mehr sagt. Nicht die Vorgabe des
 * Katalogs: Die gilt für die aktuelle Fassung und kann wechseln (Entscheid
 * 0048, Block A). Der Knoten vor dem gespeicherten Mehr, weil das
 * gespeicherte Mehr eines Traktandums unter einer früheren Regel des
 * Reglements sonst womöglich zufällig einer Wahl gliche. An sechs frühen
 * Fassungen rechnet der Knoten ohne Lesart die andere Wahl als die Vorgabe
 * (`k-zustaendigkeit-gewoehnlich` 2026-08-16, 09-21, 09-22;
 * `k-prozessfuehrung` 2026-07-30, 08-05, 08-15); dort antwortet die Funktion
 * anders als der Code bis Block A, der solche Traktanden fälschlich als
 * Vorgabe nahm (Test `lesart-am-knoten`; auf Dev und Prod am 13.11.2026 kein
 * solches Traktandum).
 *
 * `undefined`, wenn sich keine Wahl bestimmen lässt. Beide Aufrufer behandeln
 * das wie eine andere Wahl als die der Gemeinschaft: Das Traktandum erscheint
 * im Kasten, und die Freigabe sagt ab, bis es nachgezogen ist.
 */
export function wahlOhneGespeicherte(
	kennung: string,
	knotenDerFassung: Ergebnisknoten | undefined,
	gespeichert: GespeichertesMehr
): string | undefined {
	if (knotenDerFassung) return wahlNachMehr(kennung, knotenDerFassung);
	if (!gespeichert.typ || !gespeichert.kopfbasis || !gespeichert.quotenbasis) return undefined;
	// Die Zeichenketten aus der Datenbank; eine fremde trifft keine Wahl.
	return wahlNachMehr(kennung, gespeichert as Wahlmehr);
}

/**
 * Die Lesart eines Knotens, wie sie beim Herleiten ans Erfordernis geht: nach
 * der Wahl, die der Knoten rechnet (`wahlDesKnotens`), mit der anderen Wahl
 * daneben. Die Schwellen der anderen kommen aus der Typdefinition derselben
 * Fassung. `vorgabe` sagt, ob diese Wahl die Vorgabe des Katalogs ist; das
 * ist Herkunft für Karte und Protokoll, nicht Rechnung.
 */
export function lesartAusKnoten(rw: Regelwerk, k: Ergebnisknoten): AngewandteLesart | undefined {
	const l = k.lesart;
	if (!l) return undefined;
	const lesart = lesartVon(l.kennung);
	if (!lesart) throw new Error(`Der Knoten nennt die unbekannte Lesart «${l.kennung}».`);
	const def = rw.ergebnistypen.find((t) => t.typ === l.andere.typ);
	if (!def) throw new Error(`Lesart ${l.kennung}: Typ «${l.andere.typ}» fehlt in der Fassung.`);
	const wahl = wahlDesKnotens(k);
	return {
		kennung: lesart.kennung,
		wahl,
		vorgabe: wahl === lesart.vorgabe,
		andere: {
			wahl: l.andere.wahl,
			typ: l.andere.typ,
			rechtsgrundlage: l.andere.rechtsgrundlage,
			kopfbasis: l.andere.kopfbasis,
			quotenbasis: l.andere.quotenbasis,
			kopfSchwelle: def.schwellen.kopf,
			quotenSchwelle: def.schwellen.quoten
		}
	};
}

function mehrVon(e: ErfordernisMitLesart, wahl: string): Lesartmehr {
	return {
		wahl,
		typ: e.typ,
		rechtsgrundlage: e.rechtsgrundlage,
		kopfbasis: e.kopfbasis,
		quotenbasis: e.quotenbasis,
		kopfSchwelle: e.kopfSchwelle,
		quotenSchwelle: e.quotenSchwelle
	};
}

/**
 * Bildet das Erfordernis nach der Wahl der Gemeinschaft.
 *
 * Trägt das Erfordernis keine Lesart, bleibt es, wie es ist. Steht die Wahl
 * auf der anderen Seite, tauschen Erfordernis und `andere` die Rolle; so steht
 * im Nachweis immer, was gerechnet wurde und was die andere Lesart verlangt
 * hätte.
 *
 * **Nur am hergeleiteten oder am Knoten gewählten Erfordernis.** Ersetzt eine
 * Regel des Reglements das Mehr (`quelle === 'reglement'`), fällt die Lesart
 * weg: Das Reglement ist eine Tatsache der Gemeinschaft und geht vor
 * (Konzept, Abschnitt 1). Dafür sorgt `wendeReglementAn`.
 */
export function wendeLesartAn<E extends ErfordernisMitLesart>(e: E, wahlen: Lesartenwahl): E {
	const l = e.gemeinschaftslesart;
	if (!l) return e;
	const gewaehlt = wahlen[l.kennung];
	if (gewaehlt === l.wahl) return e;
	if (gewaehlt !== l.andere.wahl) {
		throw new Error(`Lesart ${l.kennung}: Die Wahl «${gewaehlt}» kennt dieses Erfordernis nicht.`);
	}
	const vorgabe = lesartVon(l.kennung)?.vorgabe;
	// Wurde das andere Mehr schon eigens gebildet, tauschen auch die Enthaltungen.
	const enthaltung =
		l.andere.enthaltungZaehltMit === undefined
			? {}
			: { enthaltungZaehltMit: l.andere.enthaltungZaehltMit ?? undefined };
	const getauscht: E = {
		...e,
		...enthaltung,
		typ: l.andere.typ,
		rechtsgrundlage: l.andere.rechtsgrundlage,
		kopfbasis: l.andere.kopfbasis,
		quotenbasis: l.andere.quotenbasis,
		kopfSchwelle: l.andere.kopfSchwelle,
		quotenSchwelle: l.andere.quotenSchwelle,
		gemeinschaftslesart: {
			kennung: l.kennung,
			wahl: gewaehlt,
			vorgabe: gewaehlt === vorgabe,
			andere: {
				...mehrVon(e, l.wahl),
				...(l.andere.enthaltungZaehltMit === undefined
					? {}
					: { enthaltungZaehltMit: e.enthaltungZaehltMit ?? null })
			}
		}
	};
	/*
	 * **L13 bleibt, wo sie schon angewandt ist** (Block C): Die andere Wahl setzt
	 * die Kopfbasis aus `l.andere`, und die Zählweise der Köpfe fiele still weg.
	 * Beim Herleiten kommt L13 erst nach dieser Funktion (`wendeReglementAn`);
	 * hier nur, wo das Erfordernis sie schon trägt.
	 */
	return e.kopfzaehlweise ? mitKopfzaehlweise(getauscht, gerechneteKopfzaehlweise(e)) : getauscht;
}

/**
 * Die Wahl zu L13, die ein Erfordernis weitergibt: wo L13 wirkt, die seines
 * Mehrs; sonst die eingestellte (etwa unter der Enthaltungsklausel, wo das
 * andere Mehr nach L2 sie wieder trägt).
 */
function gerechneteKopfzaehlweise(e: ErfordernisMitLesart): Kopfzaehlweise | undefined {
	return kopfzaehlweiseWirkt(e) ? kopfzaehlweiseDesMehrs(e) : e.kopfzaehlweise;
}

/**
 * Das Erfordernis nach der anderen Lesart, für das zweite Ergebnis, oder
 * `null` ohne Lesart. Alles ausser dem Mehr bleibt. **Die Enthaltungen nur,
 * wenn das andere Mehr nicht eigens gebildet wurde:** Die Einstellung der
 * Gemeinschaft wirkt allein beim einfachen Mehr der Anwesenden und wird für
 * das andere Mehr in `mitEinstellung` eigens angewandt.
 */
export function erfordernisNachAndererLesart<E extends ErfordernisMitLesart>(e: E): E | null {
	const l = e.gemeinschaftslesart;
	if (!l) return null;
	const enthaltung =
		l.andere.enthaltungZaehltMit === undefined
			? { enthaltungZaehltMit: e.enthaltungZaehltMit }
			: { enthaltungZaehltMit: l.andere.enthaltungZaehltMit ?? undefined };
	const anderes: E = {
		...e,
		...enthaltung,
		typ: l.andere.typ,
		rechtsgrundlage: l.andere.rechtsgrundlage,
		kopfbasis: l.andere.kopfbasis,
		quotenbasis: l.andere.quotenbasis,
		kopfSchwelle: l.andere.kopfSchwelle,
		quotenSchwelle: l.andere.quotenSchwelle,
		gemeinschaftslesart: undefined
	};
	/*
	 * **Das zweite Ergebnis nach L2, L4 oder L11 behält die Zählweise der Köpfe**
	 * (Block C, Akzeptanzkriterium 3; Landkarte, «heikelste Stelle»): `l.andere`
	 * nennt die Kopfbasis des Knotens, die der Anwesenden. Ohne diese Zeile
	 * rechnete das zweite Ergebnis unter «Alle Eigentümer» still unter den
	 * Anwesenden. L13 wirkt am anderen Mehr nur, wo seine Rechtsgrundlage sie
	 * trägt und die Enthaltungsklausel es nicht verdrängt.
	 */
	return e.kopfzaehlweise ? mitKopfzaehlweise(anderes, gerechneteKopfzaehlweise(e)) : anderes;
}

/**
 * Prüft die Lesarten eines Regelwerks gegen den Katalog: bekannte Kennung, der
 * Knoten rechnet genau eine Wahl des Katalogs (`wahlDesKnotens`), die andere
 * Wahl ist eine andere als diese und steht im Katalog, `andere` rechnet das
 * Mehr, das der Katalog ihr zuschreibt, und jedes `alt` eines `hinweisErsatz`
 * steht genau einmal unter den Hinweisen. Gerufen aus den Proben der
 * Fassungen; `pruefeRegelwerk` kann den Katalog nicht einbinden, ohne einen
 * Ring zu schliessen.
 *
 * **Die Vorgabe nur an der aktuellen Fassung** (Entscheid 0048, Block A). Dass
 * der Knoten die Vorgabe rechnet und `andere` nicht die Vorgabe ist, hält die
 * Pendenz aus Block 1 fest (Review DeepSeek: eine Fassung mit vertauschter
 * Vorgabe blieb grün). An einer früheren Fassung gilt das nicht mehr, sobald
 * eine spätere die Vorgabe umstellt: Ihre Knoten rechnen dann richtig die
 * frühere Vorgabe. Deshalb nennt der Aufrufer die aktuelle Fassung
 * (`AKTUELLE_FASSUNG`); der Kern kann `rules/` nicht einbinden.
 */
export function pruefeLesartenImRegelwerk(rw: Regelwerk, aktuelleFassung: string): string[] {
	const befunde: string[] = [];
	const aktuell = rw.fassung === aktuelleFassung;
	for (const k of rw.knoten) {
		if (!k.lesart) continue;
		const lesart = lesartVon(k.lesart.kennung);
		if (!lesart) {
			befunde.push(`${k.id}: unbekannte Lesart «${k.lesart.kennung}»`);
			continue;
		}
		if (aktuell && k.lesart.andere.wahl === lesart.vorgabe) {
			befunde.push(`${k.id}: Die andere Wahl ist die Vorgabe; der Knoten muss nach der Vorgabe rechnen.`);
		}
		if (!lesart.wahlen.some((w) => w.wert === k.lesart!.andere.wahl)) {
			befunde.push(`${k.id}: Die Wahl «${k.lesart.andere.wahl}» steht nicht im Katalog.`);
		}
		/*
		 * Ein Ersatz, dessen `alt` nicht unter den Hinweisen steht, tauscht
		 * `knotenNachLesart` still nicht; der Hinweis des Knotens stünde dann
		 * unter der anderen Wahl (Featureprüfung E1, B7).
		 */
		for (const e of k.lesart.andere.hinweisErsatz ?? []) {
			const anzahl = (k.hinweise ?? []).filter((h) => h === e.alt).length;
			if (anzahl !== 1) {
				befunde.push(
					`${k.id}: Ein Ersatzhinweis steht ${anzahl}-mal statt genau einmal unter den Hinweisen: «${e.alt.slice(0, 60)}…»`
				);
			}
		}
		if (!rw.ergebnistypen.some((t) => t.typ === k.lesart!.andere.typ)) {
			befunde.push(`${k.id}: Typ «${k.lesart.andere.typ}» fehlt in der Fassung.`);
		}
		// Je Wahl jedes Mehr, das sie an einem Knoten verlangen kann (L17: `weitereMehr`).
		const vorgabeWahl = lesart.wahlen.find((w) => w.wert === lesart.vorgabe);
		const andereWahl = lesart.wahlen.find((w) => w.wert === k.lesart!.andere.wahl);
		const vorgabe = vorgabeWahl ? mehrDerWahl(vorgabeWahl) : [];
		const andere = andereWahl ? mehrDerWahl(andereWahl) : [];
		if (vorgabe.length === 0 || andere.length === 0) {
			befunde.push(`${k.id}: Der Katalog nennt zu ${lesart.kennung} kein Mehr je Wahl.`);
			continue;
		}
		const gerechnet = wahlNachMehr(lesart.kennung, k);
		if (gerechnet === undefined) {
			befunde.push(`${k.id}: Der Knoten rechnet keine Wahl des Katalogs zu ${lesart.kennung}.`);
		} else if (gerechnet === k.lesart.andere.wahl) {
			befunde.push(`${k.id}: «andere» nennt die Wahl «${gerechnet}», die der Knoten selbst rechnet.`);
		}
		if (aktuell && !vorgabe.some((m) => gleichesMehr(k, m))) {
			befunde.push(`${k.id}: Der Knoten rechnet nicht die Vorgabe «${lesart.vorgabe}».`);
		}
		if (!andere.some((m) => gleichesMehr(k.lesart!.andere, m))) {
			befunde.push(`${k.id}: «andere» rechnet nicht die Wahl «${k.lesart.andere.wahl}».`);
		}
	}
	return befunde;
}

function gleichesMehr(a: Wahlmehr, b: Wahlmehr): boolean {
	return a.typ === b.typ && a.kopfbasis === b.kopfbasis && a.quotenbasis === b.quotenbasis;
}
