/**
 * Fassung 2026-11-28: An den Antworten steht nur, was beim Wählen hilft (Auftrag D,
 * `quorum-antworterlaeuterungen`, Produktentscheid 20.11.2026). Was das Ergebnis erklärt, steht auf der
 * Zielkarte oder bei der Folgefrage, ohne Verlust und ohne Doppel. Keine Antwort-Hilfe über 300 Zeichen.
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-11-27 abgeleitet. Die Fassungen bis 2026-11-27
 * bleiben unverändert. Kein Mehr, keine Lesart, kein Reglementsrecht ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - Zehn Antwort-Hilfen behalten nur ihre Wahlhilfe, eine (`f3-1-hausordnung`) wird ergänzt, höchstens zwei Sätze. Die übrigen Sätze ziehen um
 *    oder entfallen, weil sie am Ziel schon stehen; je Satz belegt im Test dieser Fassung. Länger als
 *    300 Zeichen bleiben nur `f4-1-fonds-anpassbar` und `f3-1-selbst`, reine Wahlhilfen
 *    (Produktentscheid 20.11.2026).
 *  - Frage-Hilfen neu an `f2-1` und ergänzt an `f3-1`, `f2-1-uebertragung-reglement` und
 *    `f4-1-verwendung-beschluss`: Wegweiser zur Rücknahme, der Vorbehalt der Einstimmigkeitsklausel, was
 *    vor «Mehr dazu» stehen muss.
 *  - Die Frage `f2-1-uebertragung` nennt die Geschäfte, die das Gesetz der Versammlung vorbehält
 *    (wortgleich wie die Frage `f2-1-statt`), und einmal, was sich einem Ausschuss nicht übertragen lässt.
 *    Bis hierher stand dieser Satz an drei ihrer Antworten.
 *  - Die Rücknahme einer Übertragung an die Bewirtschaftung (Fassung 2026-11-26, sechs Prüfrunden) ist eine
 *    eigene Antwort an `f3-1` mit einer Folgefrage. Ziele und Fundstellen bleiben die der geprüften Sätze;
 *    aus den Bedingungen werden Antworten.
 *  - Die Hilfe an `f3-1-hausordnung` nennt die Einstimmigkeitsklausel (Pendenz «Hilfe an «Hausordnung»»,
 *    Laien Runde 4, Kaskade K5 Gruppe 3 Nr. 110).
 *  - Neue Hinweise an `k-einsprache`, `k-zustaendigkeit-gewoehnlich`, `k-organ-waehlen` und
 *    `k-baulich-luxurioes`, ein Satz mehr in der Begründung von `k-vorkaufsrecht`, alle aus den
 *    bisherigen Antwort-Hilfen. Neue Hinweise stehen nicht unter `hinweiseUnterRegel` und gelten deshalb
 *    unter jeder Regel unverändert.
 *  - Der Hinweis zur Rücknahme an beiden Wahlkarten zeigt auf die neue Antwort (`RUECKNAHME_IN_VOTUM`,
 *    nur Anwendung).
 *
 * Laien- und Fachprüfung, je als eigener Agent, fünf Runden, die letzten zwei ohne Befund ab mittel; Runde 5
 * prüft den Kasten zur Änderungsschranke und `RUECKNAHME_IN_VOTUM` aus der Codeprüfung (quellen `70fcaff`):
 * `quellen/pruefung/zu-pruefen-2026-11-20-votum-antworterlaeuterungen{,-runde2,…,-runde5}.md`, Berichte
 * `quellen/pruefung/berichte/2026-11-20-votum-antworterlaeuterungen-{laien,fach}{,-runde2,…,-runde5}.md`.
 */
import type { Antwort, Ergebnisknoten, Frage, Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_11_27 } from './quorum-2026-11-27';
import { nachDieserFassung as nachDerVorfassung } from './quorum-2026-11-26';

const VOR = REGELWERK_2026_11_27;

// ── Kennungen ────────────────────────────────────────────────────────────────

export const RUECKNAHME_ANTWORT = 'f3-1-ruecknahme';
export const RUECKNAHME_FRAGE = 'f3-1-ruecknahme-weg';
export const UEBERTRAGUNG_FRAGE = 'f2-1-uebertragung';
export const BESCHLUSS_FRAGE = 'f4-1-verwendung-beschluss';
export const AENDERN_FRAGE = 'f3-1';

// ── Die Antwort-Hilfen ──────────────────────────────────────────────────────

/** Wahlhilfe der Alltagsverwaltung, an beiden Antworten gleich (bisher fünf Sätze wortgleich). */
const ALLTAG =
	// Laienprüfung L-4: «bleiben bei der Versammlung», wie bis hierher; im Wortlaut der Prüferin, damit es unter 300 bleibt.
	'Gemeint sind Reparaturen mit Kosten, die gemessen am Wert der Liegenschaft eher unbedeutend sind; grössere ' +
	'sind bauliche Massnahmen und bleiben bei der Versammlung. Regelt Ihr Reglement, wer solche Aufträge vergibt, ' +
	'wählen Sie unter «Reglement oder Hausordnung ändern» die gewöhnliche Bestimmung.';

/** Je Antwort die neue Hilfe. Die bisherige steht in der Fassung 2026-11-27. */
export const ANTWORT_HILFEN: Readonly<Record<string, string>> = {
	'f4-1-verwendung':
		'Die nächste Frage führt zu beiden Beschlüssen: über die Arbeit selbst und über die Bezahlung aus dem Fonds.',
	// Laienprüfung L-11: die Antwort, von der sie abhält, beim Namen.
	'f3-1-vorkaufsrecht':
		'Wählen Sie diese Antwort und nicht «Reglement, gewöhnliche Bestimmung», auch wenn das Recht im Reglement steht.',
	'f8-1-einsprache':
		'Nur möglich, wenn das Einspracherecht im Begründungsakt beim Grundbuchamt steht oder alle damaligen ' +
		'Eigentümer es schriftlich vereinbart haben, etwa mit ihrer Unterschrift unter das Reglement; ein mit ' +
		'Mehrheit beschlossenes genügt nicht. Es einführen oder aufheben: «Grundstück und Grundordnung».',
	'f2-1-uebertragung-statt':
		'Vorbereiten und vorschlagen ist noch kein letztes Wort. Was nur Ihr Reglement der Versammlung zuweist, ' +
		'etwa die Vergabe alltäglicher Aufträge über einem Betrag, zählt hier nicht; ändern lässt es sich nur mit ' +
		'einer Änderung des Reglements.',
	'f2-1-uebertragung-gewoehnlich': ALLTAG,
	'f2-1-statt-gewoehnlich': ALLTAG,
	'f2-1-uebertragung-anderes':
		// Laienprüfung L-3, Fachprüfung F-4: der sichere Weg an der Antwort, weil «Ja, im Reglement» die Karte
		// mit dem Absatz zum Hauswart nicht zeigt (Rz. 115 und 72 ad Art. 712m, Rz. 79 ad Art. 712s).
		'Etwa die Versammlung einberufen, die Hausordnung entwerfen, Offerten einholen oder als Baukommission eine ' +
		'beschlossene Sanierung begleiten. Den Hauswart stellt sicher die Versammlung an oder, mit erweiterten ' +
		'Kompetenzen, die Bewirtschaftung; ob ein Ausschuss es darf, ist nicht geklärt.',
	'f2-1-uebertragung-beraten':
		'Ein Beschluss darüber folgt derselben Regel wie die Wahl des Ausschusses; deshalb führt diese Antwort zur ' +
		'Karte für die Wahl.',
	'f1-4-keine-uebernahme':
		'Stehen die Zusagen im Antrag, über den abgestimmt wird, wählen Sie «Nein, und die übrigen übernehmen …». ' +
		'Ist offen, ob die Arbeiten jemanden vorübergehend beeinträchtigen, genügt die Zusage, Ersatz zu leisten, ' +
		'soweit das geschieht.',
	'f3-1-quoren':
		'Wählen Sie diese Antwort, wenn die Bestimmung festlegt, welches Mehr gilt, oder wer über wichtigere ' +
		'Geschäfte entscheidet. Für eine Klausel, die nur sagt, wer alltägliche Aufträge vergibt, wählen Sie die ' +
		'gewöhnliche Bestimmung (ZGB Art. 647a Abs. 2; SVIT-Kommentar Rz. 78 ad Art. 712g).',
	'f3-1-hausordnung':
		'Nur wenn die Regel in einer eigenen Hausordnung steht oder stehen soll. Steht sie im Reglement, wählen ' +
		'Sie «Reglement, gewöhnliche Bestimmung»; verlangt Ihr Reglement für seine eigene Änderung Einstimmigkeit, ' +
		'die Antwort dazu.'
};

/** Der Anfang der bisherigen Hilfe je Antwort: Wächter, dass die Vorfassung die erwartete Hilfe trägt. */
const HILFE_ANFANG_VORHER: Readonly<Record<string, string>> = {
	'f4-1-verwendung': 'Für die Arbeit selbst gilt das Mehr des Vorhabens',
	'f3-1-vorkaufsrecht': 'Auch wenn es im Reglement steht',
	'f8-1-einsprache': 'Nur möglich, wenn das Einspracherecht im Begründungsakt steht',
	'f2-1-uebertragung-statt': 'Das Gesetz behält der Versammlung vor',
	'f2-1-uebertragung-gewoehnlich': 'Reparaturen mit Kosten, die gemessen am Wert',
	'f2-1-statt-gewoehnlich': 'Reparaturen mit Kosten, die gemessen am Wert',
	'f2-1-uebertragung-anderes': 'Etwa die Versammlung einberufen',
	'f2-1-uebertragung-beraten': 'Beraten, prüfen und berichten nennt das Gesetz',
	'f1-4-keine-uebernahme': 'Ohne diese Zusagen bleibt es bei der Einstimmigkeit',
	'f3-1-quoren': 'Wählen Sie diese Antwort, wenn die Bestimmung festlegt',
	'f3-1-hausordnung': 'Nur wenn die Regel in einer eigenen Hausordnung steht oder stehen soll.'
};

// ── Was an die Fragen zieht ──────────────────────────────────────────────────

/** Die Geschäfte, die das Gesetz der Versammlung vorbehält: die ersten zwei Sätze der Hilfe an `f2-1-statt`. */
export const VORBEHALT =
	'Das Gesetz behält der Versammlung vor, wer die Bewirtschaftung ist und welches Pflichtenheft sie hat und wer ' +
	'im Ausschuss sitzt. Ebenso, ob Budget, Jahresrechnung und Kostenverteilung gelten, ob es einen ' +
	'Erneuerungsfonds gibt und wie viel eingelegt wird, und ob und wogegen das Gebäude versichert wird.';
/** Bisher an drei Antworten derselben Frage; Fundstellen wie an den Karten der Übertragung. */
export const NICHT_UEBERTRAGBAR =
	'Wichtigere Verwaltungshandlungen wie Miet- oder Pachtverträge, bauliche Massnahmen und das Reglement lassen ' +
	'sich einem Ausschuss nicht übertragen. Das gilt auch mit Zustimmung aller (SVIT-Kommentar Rz. 115, 115a und ' +
	'116a ad Art. 712m). Miet- oder Pachtverträge kann die Versammlung der Bewirtschaftung übertragen (Karte ' +
	'«Bewirtschaftung mit erweiterten Kompetenzen») oder selbst abschliessen. Über bauliche Massnahmen und das ' +
	'Reglement beschliesst sie immer selbst.';
const UEBERTRAGUNG_HILFE_VORHER =
	'Im Zweifel wählen Sie die erste Antwort. Die Wahl des Ausschusses oder Delegierten ist ein eigener Beschluss; ' +
	'dafür wählen Sie «Anderes Organ wählen».';
const IM_ZWEIFEL = 'Im Zweifel wählen Sie die erste Antwort.';
const WAHL_EIGENER_BESCHLUSS = UEBERTRAGUNG_HILFE_VORHER.slice(IM_ZWEIFEL.length + 1);
const [NICHT_UEBERTRAGBAR_KERN, NICHT_UEBERTRAGBAR_WEG] = ((i) => [
	NICHT_UEBERTRAGBAR.slice(0, i),
	NICHT_UEBERTRAGBAR.slice(i + 1)
])(NICHT_UEBERTRAGBAR.indexOf(' Miet- oder Pachtverträge kann'));
// Codeprüfung N5: ohne den Anker entstünde still ein doppelter Satz.
if (!NICHT_UEBERTRAGBAR_WEG.startsWith('Miet- oder Pachtverträge kann')) {
	throw new Error('Fassung 2026-11-28: Der Schnitt in NICHT_UEBERTRAGBAR trifft den Anker nicht.');
}
/**
 * Laienprüfung L-2: Was sich nicht übertragen lässt, steht vor «Mehr dazu» (die Anwendung und die Website
 * teilen eine Hilfe über 500 Zeichen am ersten Satz ab 450 Zeichen). Die Wahl des Organs und der Weg über
 * die Bewirtschaftung dürfen dahinter.
 */
export const UEBERTRAGUNG_HILFE = `${IM_ZWEIFEL} ${NICHT_UEBERTRAGBAR_KERN} ${VORBEHALT} ${WAHL_EIGENER_BESCHLUSS} ${NICHT_UEBERTRAGBAR_WEG}`;

const BESCHLUSS_ERSTER_SATZ =
	'Wer eine Arbeit aus dem Fonds bezahlen will, braucht zwei Beschlüsse, jeden mit seinem eigenen Mehr.';
const BESCHLUSS_PRUEFEN = 'Prüfen Sie das Mehr für beide.';
export const BESCHLUSS_ARBEIT =
	'Für die Arbeit selbst gilt das Mehr des Vorhabens: Eine Heizungssanierung wird nicht dadurch einfacher, ' +
	'dass sie aus dem Fonds bezahlt wird.';
export const BESCHLUSS_EINLADUNG = 'Kündigen Sie beide in der Einladung an.';

/**
 * Vor der Waschküche an `f3-1`: der Weg zur Rücknahme (Fachprüfung F-2, Laienprüfung L-5; sonst zieht «wer über
 * wichtigere Geschäfte entscheidet» an `f3-1-quoren` sie zur Zustimmung aller) und der Vorbehalt der
 * Einstimmigkeitsklausel für jede Hilfe dieser Frage (Fachprüfung F-1, Weg A; in der Fassung 2026-11-26 als Satz 6
 * der Hilfe zu `f3-1-quoren`, Runde 5, F5-1).
 */
export const AENDERN_RUECKNAHME =
	'Wollen Sie eine Übertragung an die Bewirtschaftung zurücknehmen, die im Reglement steht, wählen Sie die ' +
	'Antwort dazu, auch wenn sie wichtigere Geschäfte betrifft.';
export const AENDERN_KLAUSEL =
	// Runde 2: die Antwort beim Namen (Fach Hinweis 1); nur wo eine Hilfe zur gewöhnlichen Bestimmung rät, nicht wo
	// sie von ihr abhält wie am Vorkaufsrecht (Laien L2-4).
	'Verlangt Ihr Reglement für seine eigene Änderung Einstimmigkeit, wählen Sie «Das Reglement verlangt für seine ' +
	'eigene Änderung Einstimmigkeit», nicht die gewöhnliche Bestimmung. Das gilt auch, wo eine Hilfe hier sagt, Sie ' +
	'sollen die gewöhnliche Bestimmung wählen.';
/** Laienprüfung L-5: unter «Bewirtschaftung und Organe» fehlte der Weg zur Rücknahme. */
export const ORGANE_FRAGE = 'f2-1';
export const ORGANE_RUECKNAHME =
	'Sollen Kompetenzen der Bewirtschaftung, die im Reglement stehen, wieder wegfallen, wählen Sie unter «Reglement ' +
	'oder Hausordnung ändern» die Antwort zur Rücknahme. ' +
	// Runde 2, Laien L2-3: wer nur beschlossen hat, kommt nicht an die Antwort zur Rücknahme.
	'Steht die Übertragung weder im Reglement noch im Begründungsakt, genügt für ihre Rücknahme das einfache Mehr ' +
	'(SVIT-Kommentar Rz. 70 ad Art. 712s, Rz. 91 ad Art. 712g).';

/** Wegweiser aus dem falschen Ast, bisher am Schluss der Hilfe zu `f3-1-quoren`. */
/**
 * Runde 2, Laien L2-6: «Ja» führt unmittelbar zur gewöhnlichen Bestimmung, an `f3-1` vorbei. Runde 3, Fach F3-1
 * und Laien L3-2: ein einziger Satz, an das Ja gebunden, damit «nicht Ja» vor «Mehr dazu» nicht als Nein gelesen
 * wird; Nein führte zum einfachen Mehr, obwohl der Antrag den Text des Reglements ändert.
 */
export const REGLEMENT_FRAGE = 'f2-1-uebertragung-reglement';
export const REGLEMENT_KLAUSEL =
	'Gehört sie ins Reglement und verlangt es für seine Änderung Einstimmigkeit, wählen Sie statt Ja die ' +
	'Antwort «Das Reglement verlangt …» unter «Reglement oder Hausordnung ändern».';

export const AENDERN_WEGWEISER =
	'Soll die Bewirtschaftung mehr Kompetenzen erhalten, gilt die Karte «Bewirtschaftung mit erweiterten ' +
	'Kompetenzen». Für die blosse Zuständigkeit zu gewöhnlichen Verwaltungshandlungen ohne Reglementsänderung ' +
	'kennt das Gesetz einen eigenen, einfacheren Weg: Sie finden ihn unter «Sonderfälle».';

// ── Die Rücknahme als Folgefrage ─────────────────────────────────────────────

export const RUECKNAHME_ANTWORT_TEXT = 'Eine Übertragung an die Bewirtschaftung zurücknehmen, die im Reglement steht';

export const FRAGE_RUECKNAHME: Frage = {
	id: RUECKNAHME_FRAGE,
	text: 'Was nehmen Sie zurück?',
	hilfe:
		// Laienprüfung L-1: was zum Begründungsakt zählt, vor der Wahl und wörtlich wie im Hinweis zur Rücknahme an
		// `k-bewirtschaftung-waehlen`; Fachprüfung F-3: die unklare Herkunft, mit «lässt sich nicht klären».
		'Begründungsakt heisst die Urkunde, mit der das Stockwerkeigentum errichtet wurde. Zu ihm gehört auch ein ' +
		'Reglement, das bei der Begründung als sein Bestandteil erlassen wurde, wenn die Übertragung schon damals ' +
		'darin stand. Hat eine spätere Revision sie unverändert übernommen, gilt das weiter. ' +
		// Runde 2, Fach F2-2: nur bei einer anderen Übertragung; die Herkunft der Vergabeklausel ist gleichgültig.
		'Lässt sich bei einer anderen Übertragung nicht klären, wie sie ins Reglement kam, wählen Sie die letzte ' +
		'Antwort. ' +
		// Runde 2, Fach F2-1 und Laien L2-1: nur für die ersten drei Antworten, bei der letzten bleibt es (Rz. 78a ad
		// Art. 712g); Laien L-6: die Antwort beim Namen, an der Frage davor.
		'Passt eine der ersten drei Antworten und verlangt Ihr Reglement für seine eigene Änderung Einstimmigkeit, ' +
		'wählen Sie an der Frage davor «Das Reglement verlangt …». ' +
		// Laien L-8; Runde 2, Fach F2-3: nur eine Übertragung aus dem Begründungsakt; kam auch der Rest später mit
		// Mehrheit ins Reglement, gilt die zweite Antwort und es braucht keine zwei Traktanden. Runde 3, Fach Hinweis 2:
		// auch eine Übertragung, die mit der Zustimmung aller kam.
		'Nehmen Sie eine Übertragung ganz zurück, die aus dem Begründungsakt stammt oder mit der Zustimmung aller kam ' +
		'und später mit Mehrheit erweitert wurde, legen Sie zwei Traktanden an. Eines gilt der Erweiterung, mit der dritten Antwort, eines dem Rest, mit der ' +
		'letzten. So gilt die Rücknahme der Erweiterung auch, wenn der Rest die Zustimmung aller nicht erreicht.',
	antworten: [
		{
			id: 'f3-1-ruecknahme-auftraege',
			text: 'Eine Klausel, die nur sagt, wer alltägliche Aufträge vergibt',
			ziel: 'k-reglement-normal',
			hilfe:
				'Auch wenn sie schon im Begründungsakt stand oder später erweitert wurde (ZGB Art. 647a Abs. 2, 712g Abs. 3).'
		},
		{
			id: 'f3-1-ruecknahme-mehrheit',
			// Laienprüfung L-1: nach einer Totalrevision passte «später ins Reglement kam» auch auf die Gründung.
			text: 'Eine andere Übertragung, die erst eine spätere Änderung mit Mehrheit neu ins Reglement brachte',
			ziel: 'k-reglement-normal',
			// Runde 2, Laien L2-5; Runde 3, Fach F3-2 und Laien L3-1: womit sich die Herkunft klären lässt, an der Antwort,
			// bei der sie entscheidet. Die Fassung von der Begründung zeigt nur, ob die Übertragung damals darin stand.
			hilfe:
				'Die Rücknahme braucht das Mehr der gewöhnlichen Bestimmung (SVIT-Kommentar Rz. 70 ad Art. 712s); wie die ' +
				'spätere Änderung beschlossen wurde, zeigt ihr Protokoll. Ob die Übertragung schon bei der Begründung im ' +
				'Reglement stand, zeigt dessen Fassung von damals, etwa beim Grundbuchamt.'
		},
		{
			id: 'f3-1-ruecknahme-erweiterung',
			text: 'Nur eine spätere, mit Mehrheit beschlossene Erweiterung einer anderen Übertragung',
			ziel: 'k-reglement-normal'
		},
		{
			id: 'f3-1-ruecknahme-begruendung',
			text: 'Eine andere Übertragung, die schon im Begründungsakt stand oder mit der Zustimmung aller ins Reglement kam',
			ziel: 'k-reglement-quoren',
			// Fachprüfung F-3: auch bei unklarer Herkunft; was zum Begründungsakt zählt, sagt jetzt die Frage.
			hilfe:
				'Hier ist die Bestimmung über Zuständigkeit oder Quoren der sichere Weg, auch wenn sich nicht klären ' +
				'lässt, wie die Übertragung ins Reglement kam. ' +
				// Runde 2, Laien L2-2: der Satz zu den zwei Traktanden steht an der Frage hinter «Mehr dazu».
				// Runde 3, Laien L3-3: der Teil steht hinter «Mehr dazu».
				'Wurde sie später mit Mehrheit erweitert, sagt die Hilfe der Frage unter «Mehr dazu», wie Sie sie ganz zurücknehmen.'
		}
	]
};

/**
 * Hilfe der neuen Antwort an `f3-1` (Laienprüfung L-7): wer die Übertragung nur beschlossen hat, gehört nicht
 * hierher. Wortlaut und Fundstellen wie im Hinweis zur Rücknahme an `k-bewirtschaftung-waehlen`.
 */
export const RUECKNAHME_ANTWORT_HILFE =
	'Steht die Übertragung weder im Reglement noch im Begründungsakt, genügt für ihre Rücknahme das einfache Mehr ' +
	'(SVIT-Kommentar Rz. 70 ad Art. 712s, Rz. 91 ad Art. 712g).';

// ── Was an die Karten zieht ──────────────────────────────────────────────────

export const VORKAUF_BEGRUENDUNG_ZUSATZ =
	'Ändern und Aufheben verlangen deshalb die Zustimmung aller, auch wenn das Recht im Reglement steht; das Mehr ' +
	'der Reglementsänderung genügt nicht.';
/** An `k-einsprache` nach dem Hinweis zum wichtigen Grund; bisher Sätze 3 bis 6 der Antwort-Hilfe. */
export const EINSPRACHE_WIRKUNG =
	'Gegen Käufer, Mieter oder Berechtigte wirkt das Einspracherecht nur, wenn es im Grundbuch vorgemerkt ist ' +
	'(Grundbuchauszug). Sonst bleibt der Vertrag gültig; erheben Sie die Einsprache trotzdem fristgerecht. Hält ' +
	'sich der Eigentümer nicht daran, bleibt Schadenersatz. Bei Miete, Nutzniessung oder Wohnrecht bleibt unter ' +
	// Fachprüfung Hinweis 5: Rz. 180 sagt nichts zur Wirkung gegen Dritte.
	'strengen Voraussetzungen auch das Ausschlussverfahren (Rz. 181 f. und 195 ad Art. 712c).';
const EINSPRACHE_GRUND_ANFANG = 'Die Einsprache wirkt nur bei einem wichtigen Grund';
/** Fachprüfung Hinweis 4: nach dem Wortlaut des Gesetzes, nicht «Dringliches» allgemein. */
export const ZUSTAENDIGKEIT_DRINGLICH =
	'Dringliche Massnahmen zur Abwehr oder Beseitigung von Schädigungen trifft die Bewirtschaftung nach Gesetz ' +
	'selbst (ZGB Art. 712s Abs. 1).';
export const ORGAN_AUFGABEN =
	'Beraten, prüfen und berichten nennt das Gesetz für den Ausschuss (ZGB Art. 712m Abs. 1 Ziff. 3). Die Aufsicht ' +
	'kann die Versammlung ihm ebenfalls übertragen (SVIT-Kommentar Rz. 59 ad Art. 712m).';
/**
 * Bedingt, weil auch «Ja, oder es ist unklar» hierher führt, wo der Ausweg nicht offensteht. Mit der Folge für
 * die Wahl (Fachprüfung F-5, Laienprüfung L-10): sonst rechnete die Karte weiter Einstimmigkeit.
 */
export const LUXURIOES_ZUSAGEN =
	'Fehlt nur die Zusage der Kostenübernahme oder des Ersatzes, können Sie sie in den Antrag aufnehmen, auch die ' +
	'Übernahme der laufenden Kosten. Wählen Sie dann an der Frage nach der dauernden Beeinträchtigung «Nein, und ' +
	'die übrigen übernehmen …».';

// ── Der Hinweis zur Rücknahme an den Wahlkarten (Codeprüfung M2) ─────────────

/**
 * Die Sätze zu Votum im Hinweis zur Rücknahme an beiden Wahlkarten (Fassung 2026-11-26, `IN_VOTUM` und
 * `ZWEI_TRAKTANDEN`) nannten die Antworten «Reglement, gewöhnliche Bestimmung» und die zu Zuständigkeit oder
 * Quoren. Ab hier führt dieselbe Unterscheidung die Folgefrage der Antwort zur Rücknahme; der Hinweis zeigt
 * dorthin, statt einen zweiten Weg zu beschreiben (Laienprüfung Runde 1, L-12). Die Ziele bleiben dieselben.
 * Nur in der Anwendung: Die Website trägt den Hinweis ohne die Sätze zu Votum (`WIDERRUF_WEBSITE`).
 */
export const RUECKNAHME_IN_VOTUM_VORHER =
	'Eine eigene Karte für die Rücknahme hat Votum nicht. Kam die Übertragung erst später mit einem ' +
	'Mehrheitsbeschluss ins Reglement, wählen Sie unter «Was soll geändert werden?» die Antwort «Reglement, ' +
	'gewöhnliche Bestimmung». Dasselbe gilt, wenn Sie nur eine spätere Erweiterung zurücknehmen. Verlangt Ihr ' +
	'Reglement für seine eigene Änderung Einstimmigkeit, wählen Sie in beiden Fällen die Antwort dazu; dann wirkt ' +
	'L6. Steht die Übertragung schon im Begründungsakt oder kam sie mit der Zustimmung aller ins Reglement, ist die ' +
	'Antwort zur Bestimmung über Zuständigkeit oder Quoren der sichere Weg. Nehmen Sie eine so erweiterte ' +
	'Übertragung ganz zurück, legen Sie dafür zwei Traktanden an, für die Erweiterung und für den Rest, je mit ' +
	'seiner Antwort.';
export const RUECKNAHME_IN_VOTUM =
	'Eine eigene Karte für die Rücknahme hat Votum nicht. Wählen Sie unter «Was soll geändert werden?» die Antwort ' +
	// Runde 5, Fach Hinweis 1: bei einer Einstimmigkeitsklausel führt die Folgefrage zurück, nicht zu einer Karte.
	'«Eine Übertragung an die Bewirtschaftung zurücknehmen …». Ihre Folgefrage führt je nach Herkunft der ' +
	'Übertragung zur passenden Antwort, sagt, wann Ihre Einstimmigkeitsklausel greift, und wann es zwei Traktanden ' +
	'braucht.';

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht (sechsmal wie in 2026-11-26). */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[RUECKNAHME_IN_VOTUM_VORHER, RUECKNAHME_IN_VOTUM, 6]
];

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-11-26). */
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
	if (z.n !== erwartet) throw new Error(`Fassung 2026-11-28: «${alt.slice(0, 50)}…» steht ${z.n}-mal statt ${erwartet}-mal.`);
}
const ERSETZT = ersetzt as typeof VOR;

/**
 * Ein Wortlaut der Fassungen bis 2026-11-27, wie er in dieser Fassung lautet: die Ersetzungen der
 * Vorfassungen und die dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Wächter gegen die Vorfassung ─────────────────────────────────────────────

function fehler(text: string): never {
	throw new Error(`Fassung 2026-11-28: ${text}`);
}

const vorFrage = (id: string): Frage =>
	VOR.fragen.find((f) => f.id === id) ?? fehler(`Die Frage «${id}» fehlt in der Vorfassung.`);
const vorKnoten = (id: string): Ergebnisknoten =>
	VOR.knoten.find((k) => k.id === id) ?? fehler(`Der Knoten «${id}» fehlt in der Vorfassung.`);

for (const [id, anfang] of Object.entries(HILFE_ANFANG_VORHER)) {
	const a = VOR.fragen.flatMap((f) => f.antworten).filter((x) => x.id === id);
	if (a.length !== 1 || !a[0].hilfe?.startsWith(anfang)) fehler(`Die Hilfe zu «${id}» lautet nicht mehr wie erwartet.`);
}
if (Object.keys(HILFE_ANFANG_VORHER).sort().join() !== Object.keys(ANTWORT_HILFEN).sort().join()) {
	fehler('Wächter und neue Hilfen nennen nicht dieselben Antworten.');
}
if (vorFrage(UEBERTRAGUNG_FRAGE).hilfe !== UEBERTRAGUNG_HILFE_VORHER) fehler('Die Hilfe zu «f2-1-uebertragung» lautet nicht mehr wie erwartet.');
if (!vorFrage('f2-1-statt').hilfe?.startsWith(VORBEHALT)) fehler('Die Hilfe zu «f2-1-statt» beginnt nicht mehr mit dem Vorbehalt.');
const beschlussVorher = vorFrage(BESCHLUSS_FRAGE).hilfe ?? '';
if (!beschlussVorher.startsWith(`${BESCHLUSS_ERSTER_SATZ} ${BESCHLUSS_PRUEFEN} `)) {
	fehler('Die Hilfe zu «f4-1-verwendung-beschluss» lautet nicht mehr wie erwartet.');
}
if (!vorFrage(AENDERN_FRAGE).hilfe) fehler('Die Frage «f3-1» trägt keine Hilfe.');
if (vorFrage(ORGANE_FRAGE).hilfe) fehler('Die Frage «f2-1» trägt schon eine Hilfe.');
if (!vorFrage(REGLEMENT_FRAGE).hilfe?.endsWith('Im Zweifel wählen Sie Ja.')) fehler('Die Hilfe zu «f2-1-uebertragung-reglement» endet nicht mehr wie erwartet.');
if (VOR.fragen.some((f) => f.id === RUECKNAHME_FRAGE || f.antworten.some((a) => a.id.startsWith(RUECKNAHME_ANTWORT)))) {
	fehler('Die Kennungen der Rücknahme sind schon vergeben.');
}
for (const ziel of FRAGE_RUECKNAHME.antworten.map((a) => a.ziel)) vorKnoten(ziel);
if (!vorFrage(AENDERN_FRAGE).antworten.some((a) => a.id === 'f3-1-quoren')) fehler('An «f3-1» fehlt «f3-1-quoren».');
if ((vorKnoten('k-einsprache').hinweise ?? []).filter((h) => h.startsWith(EINSPRACHE_GRUND_ANFANG)).length !== 1) {
	fehler('An «k-einsprache» steht der Hinweis zum wichtigen Grund nicht genau einmal.');
}
if (!vorKnoten('k-baulich-luxurioes').hinweise?.length) fehler('«k-baulich-luxurioes» trägt keine Hinweise.');

// ── Umbau ────────────────────────────────────────────────────────────────────

function mitHilfe(a: Antwort): Antwort {
	return a.id in ANTWORT_HILFEN ? { ...a, hilfe: ANTWORT_HILFEN[a.id] } : a;
}

function umgebaut(f: Frage): Frage {
	const antworten = f.antworten.map(mitHilfe);
	if (f.id === UEBERTRAGUNG_FRAGE) return { ...f, hilfe: UEBERTRAGUNG_HILFE, antworten };
	if (f.id === BESCHLUSS_FRAGE) {
		const rest = beschlussVorher.slice(`${BESCHLUSS_ERSTER_SATZ} ${BESCHLUSS_PRUEFEN} `.length);
		return {
			...f,
			hilfe: `${BESCHLUSS_ERSTER_SATZ} ${BESCHLUSS_ARBEIT} ${BESCHLUSS_PRUEFEN} ${BESCHLUSS_EINLADUNG} ${rest}`,
			antworten
		};
	}
	if (f.id === ORGANE_FRAGE) return { ...f, hilfe: ORGANE_RUECKNAHME, antworten };
	if (f.id === REGLEMENT_FRAGE) return { ...f, hilfe: `${f.hilfe} ${REGLEMENT_KLAUSEL}`, antworten };
	if (f.id === AENDERN_FRAGE) {
		const i = antworten.findIndex((a) => a.id === 'f3-1-quoren');
		const neu: Antwort = {
			id: RUECKNAHME_ANTWORT,
			text: RUECKNAHME_ANTWORT_TEXT,
			ziel: RUECKNAHME_FRAGE,
			hilfe: RUECKNAHME_ANTWORT_HILFE
		};
		return {
			...f,
			// Was die Wahl kippen kann, vor «Mehr dazu»; die Wegweiser aus dem falschen Ast dahinter.
			hilfe: `${AENDERN_RUECKNAHME} ${AENDERN_KLAUSEL} ${f.hilfe} ${AENDERN_WEGWEISER}`,
			antworten: [...antworten.slice(0, i + 1), neu, ...antworten.slice(i + 1)]
		};
	}
	return { ...f, antworten };
}

function umgebauterKnoten(k: Ergebnisknoten): Ergebnisknoten {
	const h = k.hinweise ?? [];
	switch (k.id) {
		case 'k-vorkaufsrecht':
			return { ...k, begruendung: `${k.begruendung} ${VORKAUF_BEGRUENDUNG_ZUSATZ}` };
		case 'k-einsprache': {
			const i = h.findIndex((x) => x.startsWith(EINSPRACHE_GRUND_ANFANG));
			return { ...k, hinweise: [...h.slice(0, i + 1), EINSPRACHE_WIRKUNG, ...h.slice(i + 1)] };
		}
		case 'k-zustaendigkeit-gewoehnlich':
			return { ...k, hinweise: [ZUSTAENDIGKEIT_DRINGLICH, ...h] };
		case 'k-organ-waehlen':
			return { ...k, hinweise: [ORGAN_AUFGABEN, ...h] };
		case 'k-baulich-luxurioes':
			return { ...k, hinweise: [h[0], LUXURIOES_ZUSAGEN, ...h.slice(1)] };
		default:
			return k;
	}
}

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_11_28 = {
	...ERSETZT,
	fassung: '2026-11-28',
	fragen: [
		...ERSETZT.fragen.flatMap((f) => (f.id === AENDERN_FRAGE ? [umgebaut(f), FRAGE_RUECKNAHME] : [umgebaut(f)]))
	],
	knoten: ERSETZT.knoten.map(umgebauterKnoten),

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-11-28 tragen die Antworten nur noch, was beim Wählen hilft; was das Ergebnis erklärt, ' +
		'steht an der Karte oder an der Folgefrage. Die Rücknahme einer Übertragung an die Bewirtschaftung ist eine ' +
		'eigene Antwort mit einer Folgefrage.'
} satisfies Regelwerk;
