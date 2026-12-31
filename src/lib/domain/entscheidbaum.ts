/**
 * Herleitung des Mehrheitserfordernisses (Story 2.2, FR-19, AD-1, AD-4).
 *
 * Der Baum wird **gelaufen**, nicht gespeichert: Aus dem Ast und der Folge der
 * gegebenen Antworten ergibt sich jederzeit derselbe Stand. Das hält die Sache
 * ohne Sitzungszustand aus, macht den Rücksprung zu einer Frage zu einer blossen
 * Kürzung der Antwortliste — und erlaubt es, den beschrittenen Pfad an einem
 * Traktandum zu speichern und Jahre später gegen dieselbe Fassung nachzugehen.
 *
 * Keine Rechtsregel steht hier im Code (AD-4). Diese Datei kennt die Gestalt des
 * Regelwerks, nicht seinen Inhalt.
 */
import { pruefeGrund } from './textgrenzen';
import { istKalendertag } from './datum';
import { FachlicherFehler } from './gemeinschaft';
import { ALLE, EINFACHE_MEHRHEIT, mehrheitsschwelle, nurNachWertquoten, quotenschwelle, type Schwelle } from './mehrheit';
import type { HeadCountMode } from './types';
import { EREIGNISARTEN, ereignis, uebergang, type Uebergang } from './verlauf';
import {
	knotenVon,
	frageVon,
	regelNurFallgenau,
	type Geschaeftsart,
	typdefinition,
	bezugsgroessenHinweis,
	bezugsgroessensatz,
	quotenwirkungssatz,
	stimmwirkungsteile,
	strenge,
	UMSTRITTEN_SATZ,
	type Ast,
	type Betroffenenzustimmung,
	type Ergebnisknoten,
	type Ergebnistyp,
	type Frage,
	type HinweisUnterRegel,
	type Kopfbasis,
	type Quotenbasis,
	type Regelwerk,
	type Reglementsverhalten
} from './regelwerk';
import { zeichenzahl } from './zeichenzahl';
import { teileHilfe, type GeteilteHilfe } from './hilfetext';
import {
	MITEIGENTUM_FRIST_AN_DER_KARTE,
	MITEIGENTUM_ORDNUNGSVORBEHALT,
	MITEIGENTUM_WORTLAUT,
	miteigentumshinweis
} from './miteigentum';
import {
	L11_JE_EINHEIT,
	L11_JE_EINHEIT_QUALIFIZIERT,
	angehoerigenlesartVon,
	einsprachelesartKartensatz,
	einsprachelesartVon,
	lesartAusKnoten,
	ausstandBleibtNachZaehlweise,
	type Angehoerigenlesart,
	type AngewandteLesart,
	type Ausstandswahl,
	type Einsprachewahl,
	type Kopfzaehlweise,
	type Lesartmehr
} from './lesarten';

/** Ein beantworteter Schritt. Trägt die Texte mit, damit der Pfad auch nach einer Fassungsablösung lesbar bleibt. */
export interface Schritt {
	frageId: string;
	frageText: string;
	antwortId: string;
	antwortText: string;
}

/**
 * Eine Frage, wie sie auf den Bildschirm geht: ohne Auszeichnung und mit der
 * Hilfe in Anfang und Rest geteilt (`teileHilfe`, 26.09.2026). Geteilt wird
 * der Quelltext, erst danach fällt die Auszeichnung weg; so trennt Votum an
 * derselben Stelle wie der Export für die Website (Codeprüfung 26.09.2026:
 * Wer den Anzeigetext teilte, verschob die Schwellen um die entfernten
 * Zeichen und verlor den Schutz vor einer Naht in einer Hervorhebung).
 */
export type AnzeigeFrage = Frage & { hilfeTeile: GeteilteHilfe | null };

export type Stand =
	| { art: 'frage'; frage: AnzeigeFrage }
	| { art: 'ergebnis'; knoten: Ergebnisknoten };

/**
 * Entfernt die Fett-Auszeichnung aus einem Text, bevor er angezeigt wird.
 *
 * **Warum es sie überhaupt gibt** (23.09.2026): Die Regelwerksdaten haben zwei
 * Verbraucher. Der Website-Abzug wandelt `**Fett**` in `<strong>` um, weil die
 * Insel dort HTML rendert (`scripts/quorumsbaum-export.mjs`, Kopf). Votum gibt
 * denselben Text als gewöhnliche Svelte-Interpolation aus und zeigte die
 * Sternchen deshalb wörtlich: drei Stellen in den Hilfetexten der
 * Basisfassung, «Massgebend ist der Nutzen der **Gemeinschaft**» und zweimal
 * **und** in der Erklärung zu Art. 647e Abs. 2.
 *
 * **Warum die Behebung hier steht und nicht in der Fassung:** Die Hilfetexte
 * stehen in der Basisfassung 2026-07-30, und alle späteren erben sie. Wer sie
 * dort entfernt, ändert rückwirkend, was ausgelieferte Fassungen anzeigen, und
 * genau davor schützt AD-4. Die Quelle behält ihre Auszeichnung, die Anzeige
 * zeigt sie nicht mehr.
 *
 * **Und warum entfernen statt rendern:** Rendern hiesse `@html`, also ein Weg,
 * über den künftig jeder Kartentext ungeprüft als HTML durchginge. Für drei
 * fett gesetzte Wörter in einem Hilfetext ist das kein Tausch, den man machen
 * sollte.
 */
function ohneAuszeichnung(text: string): string {
	return text.replace(/\*\*([^*]+)\*\*/g, '$1');
}

/**
 * Die Frage, wie sie auf den Bildschirm geht. Die Fassungsdaten selbst bleiben
 * unberührt; es wird kopiert, nicht überschrieben.
 */
function zurAnzeige(frage: Frage): AnzeigeFrage {
	const teile = frage.hilfe ? teileHilfe(frage.hilfe) : null;
	return {
		...frage,
		hilfeTeile: teile
			? {
					anfang: ohneAuszeichnung(teile.anfang),
					mehr: teile.mehr === null ? null : ohneAuszeichnung(teile.mehr)
				}
			: null,
		text: ohneAuszeichnung(frage.text),
		hilfe: frage.hilfe ? ohneAuszeichnung(frage.hilfe) : frage.hilfe,
		antworten: frage.antworten.map((a) => ({
			...a,
			text: ohneAuszeichnung(a.text),
			hilfe: a.hilfe ? ohneAuszeichnung(a.hilfe) : a.hilfe
		}))
	};
}

export interface Lauf {
	astId: string;
	schritte: Schritt[];
	stand: Stand;
}

/**
 * Woher das Erfordernis stammt.
 *
 * Steht auf der Ergebniskarte und im Protokoll. Der Unterschied ist keine
 * Feinheit: Ein hergeleitetes Erfordernis ist ein Vorschlag des Werkzeugs, ein
 * gewähltes eine Entscheidung der Sitzungsleitung, ein aus dem Reglement
 * stammendes die Anwendung einer hinterlegten Regel.
 */
export type Erfordernisquelle = 'hergeleitet' | 'gewaehlt' | 'reglement';

/**
 * Das geschlossene Wertobjekt, das später an einem Traktandum hängt (AD-4).
 *
 * Es trägt alles, was gebraucht wird, um das Ergebnis zu erklären: die Fassung,
 * den Weg dorthin und die Bezugsgrössen. Serialisierbar, ohne Verweis auf das
 * Regelwerk — sonst hinge die Erklärbarkeit daran, dass die Fassung noch geladen
 * werden kann.
 */
export interface Erfordernis {
	fassung: string;
	juristischGegengelesen: boolean;
	astId: string;
	knotenId: string;
	typ: Ergebnistyp;
	titel: string;
	rechtsgrundlage: string;
	kopfbasis: Kopfbasis;
	quotenbasis: Quotenbasis;
	/** Die Schwellen als Brüche. Ohne sie liesse sich später nicht nachrechnen. */
	kopfSchwelle: Schwelle | null;
	quotenSchwelle: Schwelle | null;
	/** Anknüpfungspunkt für Reglementsabweichungen — stabil über Regelfassungen. */
	geschaeftsart?: Geschaeftsart;
	/**
	 * Was eine hinterlegte Regel hier darf (ab Fassung 2026-08-15). Wandert mit
	 * dem Erfordernis, damit die Übersteuerung fassungsgerecht bleibt: Ein altes
	 * Traktandum ohne das Merkmal wird nachgerechnet, wie es damals gerechnet
	 * wurde (typbasierte Sperre).
	 */
	reglementsverhalten?: Reglementsverhalten;
	/**
	 * Ob Enthaltungen in der Bezugsgrösse bleiben (04.09.2026).
	 *
	 * **`undefined` heisst «zählen mit»**, und zwar aus zwei Gründen: So hat die
	 * Anwendung immer gerechnet, und so wird ein Traktandum aus der Zeit vor
	 * diesem Feld auch später nachgerechnet. Nur ein ausdrückliches `false`
	 * nimmt sie heraus.
	 *
	 * **Warum es hier steht und nicht nur in der Regel.** Es kam aus einer
	 * hinterlegten Reglementsregel (`enthaltungZaehltMit`), war dort seit dem
	 * 15.08.2026 erfasst, gespeichert und angezeigt, und wurde nie gerechnet:
	 * `zaehleAus` sieht nur das Erfordernis, und das Erfordernis führte das Feld
	 * nicht. Gefunden am 04.09.2026 in einem Prüfdurchgang, gemessen an einem
	 * Antrag, den die Anwendung als abgelehnt verkündete, während die
	 * angezeigte Regel ihn annimmt.
	 *
	 * Dass es **am Erfordernis** hängt und nicht als Parameter durchgereicht
	 * wird, hat denselben Grund wie bei `reglementsverhalten`: Das Erfordernis
	 * ist der Nachweis. Was die Rechnung bestimmt hat, muss darin stehen, sonst
	 * lässt sich ein Beschluss später nicht nachrechnen.
	 */
	enthaltungZaehltMit?: boolean;
	zustimmungBetroffenerNoetig: boolean;
	/**
	 * Wie die Zustimmung der Betroffenen erteilt wird, wo eine nötig ist
	 * (25.09.2026): im Saal oder vorab, oder erst nachher mit der
	 * Abänderungsurkunde. Fehlt das Feld, ordnet `betroffenenzustimmungVon`
	 * es über die Kennung zu; jedes Erfordernis vor dieser Fassung kennt es
	 * nicht.
	 *
	 * **Gespeichert seit Migration 124** (Block A2) in
	 * `agenda_item.requirement_affected_consent_form`. Bis dahin trug allein
	 * `knotenId` (`requirement_node`) die Form; Traktanden von vorher haben
	 * die Spalte leer und werden weiter über die Kennung zugeordnet.
	 */
	betroffenenzustimmung?: Betroffenenzustimmung;
	pfad: Schritt[];
	quelle: Erfordernisquelle;
	/** Bei Abweichung vom Vorschlag: die Begründung der Sitzungsleitung (Story 2.3). */
	begruendung?: string;
	/** Bei Abweichung: was der Baum vorgeschlagen hatte. */
	vorschlagTyp?: Ergebnistyp;
	/** Wahr, wenn die Abweichung angreifbar macht (Story 2.3). */
	risiko?: boolean;
	risikoGrund?: 'abschwaechung' | 'gegen_reglement';
	/** Fundstelle im Reglement, wenn das Erfordernis von dort stammt (Story 2.4). */
	fundstelle?: string;
	/**
	 * Die Lesart der Gemeinschaft, nach der das Mehr gebildet ist, mit dem, was
	 * die andere verlangt (Migration 169, `domain/lesarten.ts`). Fehlt sie,
	 * trägt der Knoten keine Lesart oder eine Regel des Reglements gilt.
	 */
	gemeinschaftslesart?: AngewandteLesart;
	/**
	 * Die Lesart L1 der Gemeinschaft (Migration 170): ob die Wertquote im
	 * Ausstand beim Mehr aller Wertquoten im Nenner bleibt. Anders als
	 * `gemeinschaftslesart` ändert sie nicht das Mehr, sondern die Zählung.
	 * Gesetzt von der Datenbank beim Speichern (Auslöser
	 * `agenda_lesart_l1_setzen`); fehlt sie, zählt `ausstandswahlVon` nach der
	 * Vorgabe.
	 */
	ausstandslesart?: Ausstandswahl;
	/**
	 * Die Lesart L3 der Gemeinschaft (Migration 172): ob die Einsprache in einer
	 * Gemeinschaft je Einheit je Eigentümer (Vorgabe) oder je Einheit zählt.
	 * Wie L1 ändert sie nicht das Mehr, sondern die Zählung; gesetzt von der
	 * Datenbank (Auslöser `agenda_lesart_l3_setzen`), fehlt sie, zählt
	 * `einsprachelesartVon` nach der Vorgabe.
	 */
	einspracheLesart?: Einsprachewahl;
	/**
	 * Die Lesart L10 der Gemeinschaft (Migration 189): ob Angehörige des
	 * Beklagten, die im Ausstand sind, an der Ermächtigung zur Ausschlussklage
	 * in der Zahl aller Eigentümer bleiben (Vorgabe) oder aus ihr fallen. Wie L1
	 * ändert sie nicht das Mehr, sondern die Zählung; gesetzt von der Datenbank
	 * (Auslöser `agenda_lesart_l10_setzen`), fehlt sie, zählt
	 * `angehoerigenlesartVon` nach der Vorgabe.
	 */
	angehoerigenlesart?: Angehoerigenlesart;
	/**
	 * Die Lesart L13 der Gemeinschaft (Migration 192): ob die Köpfe bei der
	 * «Mehrheit aller Miteigentümer» unter den Anwesenden und Vertretenen
	 * (Vorgabe) oder unter allen Eigentümern zählen. Anders als L10 ändert sie
	 * das Mehr: Wo sie wirkt (`kopfzaehlweiseWirkt`), setzt sie beim Herleiten
	 * die Kopfbasis (`mitKopfzaehlweise`), und das zweite Ergebnis rechnet nach
	 * der anderen Wahl. Gesetzt von der Datenbank beim Speichern (Auslöser
	 * `agenda_lesart_l13_setzen`) und von `wendeReglementAn`, wo L13 das
	 * Erfordernis betrifft; fehlt sie, gilt die Vorgabe.
	 */
	kopfzaehlweise?: Kopfzaehlweise;
	/**
	 * Für eine Miteigentümergemeinschaft hergeleitet (Entscheid 0067, Migration
	 * 201): `wendeReglementAn` setzt es aus `Lesartenlage`, die Datenbank hält
	 * es in `requirement_co_ownership` fest. Dann zählt L13 fest nach allen, auch
	 * an Art. 647d Abs. 1 (`zaehltNachMiteigentum`), ohne zweites Ergebnis nach
	 * den Anwesenden, und die Sätze des Stockwerkeigentums entfallen. Fehlt es,
	 * war es Stockwerkeigentum.
	 */
	miteigentum?: boolean;
	/**
	 * Das Mehr aus Gesetz und Reglement, wo die Leitung davon abgewichen ist
	 * (Migration 173, Lesarten Block 6, Anhang A). `uebersteuere` legt es zur
	 * Zeit der Wahl ab, denn das Reglement ist nicht eingefroren: Eine
	 * Neuherleitung beim Auszählen läse ein später geändertes. Fehlt es, ist
	 * nicht abgewichen worden, oder das Traktandum stammt von vorher.
	 */
	gesetzlich?: Gesetzesmass;
	/**
	 * Am Rückkommen die Lesart, nach der der aufgehobene Beschluss gerechnet war
	 * (Migration 181; F4c, B2 aus dem Review DeepSeek vom 05.11.2026). Nur
	 * `erfordernisFuerRueckkommen` setzt sie, und sie trägt kein zweites
	 * Ergebnis, nur den Satz der Leitung (`kopfbasisStreit`): Unter L6 «Klausel
	 * anwenden» sagte das Rückkommen sonst den Streit samt «strenger Lesart»,
	 * während der Beschluss selbst die Klausel als Regel der Gemeinschaft
	 * nannte. Ein von Hand gesetztes Mehr und eine Reglementsregel, die das Mehr
	 * ersetzt, tragen sie nicht.
	 *
	 * **Seit B2b auch das Mehr der anderen Wahl und den Ausgang** (Laien- und
	 * Fachprüfung F4c B2, B2-F-2 bis B2-F-4): Ob das Rückkommen nach der anderen
	 * Wahl anders ausginge, und ob der Beschluss die Ja-Stimmen aller
	 * Eigentümer hatte. Davon hängen der Satz zur Lesart an der Karte, der Rat
	 * nach der Abstimmung und das zweite Ergebnis im Durchgang danach ab. In
	 * derselben Spalte wie die Lesart (Migration 181); ältere Rückkommen tragen
	 * die Felder nicht und bekommen diese Sätze nicht.
	 */
	lesartDesBeschlusses?: Pick<AngewandteLesart, 'kennung' | 'wahl'> & {
		andere?: Lesartmehr;
		mitAllen?: boolean;
	};
	/**
	 * Das Häkchen «Begründungsakt oder Zustimmung aller» der Regel, auf die sich
	 * der Satz an der Karte stützt, wo es nur diesen Satz ändert und nicht das
	 * Mehr (Migration 198, `agenda_item.requirement_rule_secured`; Entscheid des
	 * Auftraggebers vom 18.11.2026, «Auch Häkchen einfrieren»). Gesetzt nur von
	 * `wendeReglementAn` (Fälle dort); jede andere Herkunft trägt es nicht.
	 * Gerechnet wird damit nicht: Freigabe und Kasten «nachziehen» vergleichen
	 * es (`l17Regelstand`), und nach der Freigabe nimmt die Karte den Satz von
	 * hier statt aus der Regel (`wendeReglementAnNachFreigabe`).
	 */
	regelGesichert?: boolean;
}

/**
 * Was ein Mehr ausmacht, ohne Herkunft und Wege: genug, um mit derselben
 * Zählung ein zweites Ergebnis zu bilden (`nachGesetzUndReglement`).
 */
export type Gesetzesmass = Pick<
	Erfordernis,
	| 'typ'
	| 'titel'
	| 'kopfbasis'
	| 'kopfSchwelle'
	| 'quotenbasis'
	| 'quotenSchwelle'
	| 'enthaltungZaehltMit'
	| 'zustimmungBetroffenerNoetig'
> & {
	/**
	 * Das Mass kam aus einer angewandten Bestimmung des Reglements (Fachprüfung
	 * E1 L10 Runde 3, R3-F-1). Dort wirkt L10 nicht, und das Ergebnis nach Gesetz
	 * und Reglement rechnet die Angehörigen im Ausstand mit, wie ohne Abweichung.
	 * Ältere Masse tragen das Feld nicht.
	 */
	ausReglement?: true;
	/**
	 * Die Rechtsgrundlage, nur wo L13 «Alle Eigentümer» am Mass wirkt
	 * (Codeprüfung Block C, M3): `uebersteuere` leert die Rechtsgrundlage der
	 * Wahl, und ohne sie verlöre das Ergebnis nach Gesetz und Reglement den
	 * Ausstand in der Zahl (`ausstandBleibtNachZaehlweise`). Sonst fehlt das Feld.
	 */
	rechtsgrundlage?: string;
};

/** Das Mass eines Erfordernisses, wie es `gesetzlich` trägt. */
export function gesetzesmassVon(e: Erfordernis): Gesetzesmass {
	return {
		typ: e.typ,
		titel: e.titel,
		kopfbasis: e.kopfbasis,
		kopfSchwelle: e.kopfSchwelle,
		quotenbasis: e.quotenbasis,
		quotenSchwelle: e.quotenSchwelle,
		// `undefined` heisst «zählen mit» und überlebt JSON nicht; ausgeschrieben.
		enthaltungZaehltMit: e.enthaltungZaehltMit !== false,
		zustimmungBetroffenerNoetig: e.zustimmungBetroffenerNoetig,
		...(e.quelle === 'reglement' ? { ausReglement: true as const } : {}),
		...(ausstandBleibtNachZaehlweise(e) ? { rechtsgrundlage: e.rechtsgrundlage } : {})
	};
}

/**
 * Der Vorsatz im Titel eines Rückkommens auf einen gefassten Beschluss
 * (`erfordernisFuerRueckkommen`). Daran erkennt die Auszählung das Rückkommen
 * auch im eingefrorenen Erfordernis, das Pfad und Fassung nicht trägt; 1a und
 * Anhang A gehören an den Beschluss, nicht an seine Aufhebung (Codeprüfung
 * Block 6, M1).
 */
export const RUECKKOMMEN_TITEL = 'Wie der Beschluss, der aufgehoben werden soll: ';

/** Ob ein Mass ein Mehr trägt, nach dem sich zählen lässt (Codeprüfung Block 6, H1). */
export function gesetzesmassZaehlbar(
	g: Pick<Gesetzesmass, 'typ' | 'kopfSchwelle' | 'quotenSchwelle' | 'quotenbasis'>
): boolean {
	// Auch nur nach Wertquoten, wo eine Regel die Köpfe nicht zählt (16.11.2026).
	return g.typ !== 'grenzfall' && g.typ !== 'keine_abstimmung' && (g.kopfSchwelle !== null || nurNachWertquoten(g));
}

/** Ob überhaupt ein Erfordernis feststeht. Beim Grenzfall steht keines. */
export function erfordernisSteht(e: Erfordernis): boolean {
	return e.typ !== 'grenzfall';
}

/**
 * Die Form der Betroffenenzustimmung: an einer Stelle, damit sie sich prüfen
 * lässt (25.09.2026).
 *
 * **Was das Feld nicht trägt.** Erfordernisse, die vor der Fassung 2026-09-28
 * gesetzt wurden, kennen `betroffenenzustimmung` nicht; verkündete Ergebnisse
 * sind seit dem 25.09.2026 festgeschrieben und werden nicht neu gerechnet.
 * Nachrechnen «wie damals» wäre nach der Fachprüfung vom 25.09.2026 aber
 * falsch: Die alte Rechnung erklärte bei Art. 712e Abs. 2 die fehlende
 * Zustimmung zur Ablehnung, und das ist sie nicht. Die Zuordnung steht deshalb
 * hier und nicht an den Aufrufstellen.
 *
 * **Warum über die Kennung und nicht über die Fassung.** Der Unterschied
 * hängt am Geschäft (Nutzungsrecht oder Wertquote), nicht am Alter: Auch ein
 * Erfordernis aus einer neuen Fassung ohne Feld, etwa ein frei gesetztes,
 * braucht eine Antwort. `k-wertquoten-aendern` ist der einzige Knoten mit
 * Zustimmungspflicht, der nach `nachher` gehört; alles andere mit
 * Zustimmungspflicht läuft im Saal oder vorab. Die beiden Knoten tragen das
 * Feld seit der Fassung 2026-09-28 ohnehin selbst.
 *
 * **Und eine Stelle für die Karte.** `ergebniskarte` kennt nur den Knoten und
 * kein `Erfordernis`; sie liest dieselbe Funktion über Kennung und Feld. Zwei
 * Kopien der Zuordnung liefen auseinander, und die Karte sagte etwas anderes
 * als der Satz auf der Leinwand.
 */
export function betroffenenzustimmungVonKnoten(
	knotenId: string,
	betroffenenzustimmung?: Betroffenenzustimmung
): Betroffenenzustimmung {
	return betroffenenzustimmung ?? (knotenId === 'k-wertquoten-aendern' ? 'nachher' : 'im_saal_oder_vorab');
}

/** Dasselbe am Erfordernis: seine Kennung und sein Feld. */
export function betroffenenzustimmungVon(e: Erfordernis): Betroffenenzustimmung {
	return betroffenenzustimmungVonKnoten(e.knotenId, e.betroffenenzustimmung);
}

/**
 * Der Knoten, an dem das Gesetz selbst jemanden aus der Kopfbasis nimmt: die
 * Ermächtigung zur Ausschlussklage (ZGB Art. 649b Abs. 2, «mit Ausnahme des
 * Beklagten»). Die Kennung ist über alle Fassungen stabil.
 */
export const AUSSCHLUSSKLAGE_KNOTEN = 'k-ausschlussklage';

/**
 * Der Knoten des Einsprachebeschlusses nach ZGB Art. 712c Abs. 2 (ab Fassung
 * 2026-10-20). Beschliessen die «übrigen Stockwerkeigentümer»; wer verkauft,
 * vermietet oder belastet, stimmt nicht mit. Die Kennung ist über alle
 * Fassungen stabil.
 */
export const EINSPRACHE_KNOTEN = 'k-einsprache';

/**
 * Ob die Betroffenen bei diesem Erfordernis nicht mitstimmen und nicht
 * mitzählen, weder selbst noch als Vertretung.
 *
 * Unter `alle_ausser_betroffene` immer. **Bei der Ausschlussklage auch unter
 * jeder anderen Kopfbasis** (Produktentscheid 29.09.2026, `quellen`
 * `fragen.md` Frage 52): Seit der Fassung 2026-10-07 wendet Votum dort eine
 * hinterlegte Klausel an, und die ersetzt die Kopfbasis. Hing der Ausschluss
 * des Beklagten allein an der Kopfbasis, stimmte er unter einer Klausel «der
 * Anwesenden und Vertretenen» über seine eigene Ausschlussklage mit ab.
 *
 * **Bei der Einsprache ebenso** (ab Fassung 2026-10-20): Wer verkauft,
 * vermietet oder belastet, ist von Gesetzes wegen vom Stimmrecht
 * ausgeschlossen (Handschin/Wyttenbach, S. 63; Wermelinger, SVIT-Kommentar
 * 2023, Art. 712c Rz. 185: «die übrigen Stockwerkeigentümer»). Die Kopfbasis
 * des Knotens ist die der Anwesenden; sie allein nähme ihn nicht heraus.
 */
export function betroffeneStimmenNichtMit(e: Pick<Erfordernis, 'kopfbasis' | 'knotenId'>): boolean {
	return (
		e.kopfbasis === 'alle_ausser_betroffene' ||
		e.knotenId === AUSSCHLUSSKLAGE_KNOTEN ||
		e.knotenId === EINSPRACHE_KNOTEN
	);
}

/**
 * Der Hinweis zur Zählweise je Einheit an der Einsprache, oder `null`
 * (Entscheid des Auftraggebers 19.10.2026 nach der Fachprüfung Runde 3, M1).
 *
 * **Ein Hinweis, keine Umrechnung.** Votum zählt weiter nach der Zählweise der
 * Gemeinschaft. Ob eine Zählung je Einheit bei der Einsprache gilt, ist nicht
 * geklärt; sie kann das Mehr erleichtern, und erleichtern lässt es sich hier
 * nie (Rz. 186 ad Art. 712c; nach Gesetz eine Stimme je Eigentümer, Rz. 181
 * ad Art. 712m). Eine Stelle für Karte und Leitung.
 */
export function zaehlweiseBeiEinsprache(
	knotenId: string | undefined,
	zaehlweise: HeadCountMode | null | undefined
): string | null {
	if (knotenId !== EINSPRACHE_KNOTEN || zaehlweise !== 'per_unit') return null;
	return (
		'Ihre Gemeinschaft zählt je Einheit; ob das bei der Einsprache gilt, ist nicht geklärt. Votum ' +
		'zählt je Einheit. Zählen Sie im Saal auch nach Köpfen und halten Sie beide Ergebnisse im ' +
		'Protokoll fest. Gehen sie auseinander, ist der Ausgang in beide Richtungen offen. Eine ' +
		'Einsprache, die nur je Einheit durchkommt, kann vor Gericht scheitern, eine, die nur nach ' +
		'Köpfen durchkommt, kann gelten. Auseinandergehen können sie nur, wenn jemand an mehr als ' +
		'einer Einheit beteiligt ist. Klären Sie dann schon vor der Versammlung mit einer Fachperson, ' +
		'ob Sie eine solche Einsprache überbringen.'
	);
}

/** Die erste Fassung, in der die Einsprache nach der Lesart L3 zählt. */
export const EINSPRACHE_ZAEHLWEISE_AB = '2026-10-28';

/**
 * Ob L3 an diesem Erfordernis wirkt (Migration 172): an der Einsprache ab der
 * Fassung 2026-10-28 und nur in einer Gemeinschaft je Einheit. In einer
 * Gemeinschaft je Eigentümer ergeben beide Wahlen dasselbe, und es gibt kein
 * zweites Ergebnis.
 */
export function l3Wirkt(
	e: Pick<Erfordernis, 'knotenId' | 'fassung'>,
	m: { headCountMode: HeadCountMode }
): boolean {
	return (
		e.knotenId === EINSPRACHE_KNOTEN &&
		e.fassung !== undefined &&
		istKalendertag(e.fassung) &&
		e.fassung >= EINSPRACHE_ZAEHLWEISE_AB &&
		m.headCountMode === 'per_unit'
	);
}

/** Die erste Fassung, in der das qualifizierte Kopfmehr ohne Häkchen je Eigentümer zählt (Entscheid 0087). */
export const QUALIFIZIERT_JE_EINHEIT_AB = '2026-12-16';

/**
 * Ob ein Erfordernis das gesetzliche qualifizierte Mehr unter einer Fassung ab 2026-12-16 ist, also eines, an dem das
 * Häkchen `qualifiedPerUnit` wirkt (Entscheid 0087). Für die Sätze zum sicheren Weg (`jeEinheitAmSicherenWeg`), die
 * nicht wissen, wie die Gemeinschaft eingestellt ist.
 */
export function qualifiziertAbDerFassung(e: Pick<Erfordernis, 'typ' | 'fassung'>): boolean {
	return (
		e.typ === 'qualifiziertes_mehr' &&
		e.fassung !== undefined &&
		istKalendertag(e.fassung) &&
		e.fassung >= QUALIFIZIERT_JE_EINHEIT_AB
	);
}

/**
 * Ob das Kopfmehr dieses Erfordernisses je Eigentümer zählt, obwohl die
 * Gemeinschaft je Einheit zählt (Migration 204; Entscheide 0084 und 0087).
 *
 * **Der Anlass** (`quellen` Frage 25, Nachträge 26. und 27.11.2026; Kaskade K6,
 * Zählpunkt 4): Eine Abweichung vom Gesetz im Reglement muss genügend klar sein,
 * sonst gilt das Gesetz (BGE 144 III 510 E. 2.2.4; Rz. 105 ad Art. 712g). Ob eine
 * allgemeine Klausel «eine Stimme je Einheit» das Kopfmehr des qualifizierten
 * Mehrs erfasst, ist nicht entschieden. Das Häkchen `qualifiedPerUnit` sagt, dass
 * das Reglement es klar tut; ohne es zählt das Kopfmehr nach Köpfen, und die
 * Sätze zum sicheren Weg verlangen beide Zählungen (Fachprüfung K6B-F-2).
 *
 * **Nur das gesetzliche qualifizierte Mehr** (`typ`, Entscheid 0087, «Nur
 * Gesetzesmehr»): Eine hinterlegte Regel des Reglements (`reglementsmehr`)
 * zählt, wie die Gemeinschaft eingestellt ist, auch wenn sie ein qualifiziertes
 * Geschäft regelt. **Erst ab der Fassung 2026-12-16** (AD-4, «Neue
 * Traktanden»): Ein älteres Traktandum rechnet weiter, wie es hergeleitet ist,
 * und seine Karte sagt dazu weiter «zählen Sie auch hier je Einheit».
 */
export function qualifiziertJeEigentuemer(
	e: Pick<Erfordernis, 'knotenId' | 'typ' | 'fassung'>,
	m: { headCountMode: HeadCountMode; qualifiedPerUnit?: boolean }
): boolean {
	// An der Einsprache geht L3 vor, auch wenn die Leitung dort das qualifizierte Mehr gesetzt hat (Fach K6VPM-F-1):
	// Sonst sagten Protokoll, Leitung und Mappe «je Eigentümer», wo nach L3 je Einheit gezählt ist.
	if (l3Wirkt(e, m)) return false;
	return qualifiziertAbDerFassung(e) && m.headCountMode === 'per_unit' && m.qualifiedPerUnit !== true;
}

/**
 * Die Zählweise, nach der ein Erfordernis rechnet (Lesarten Block 5).
 *
 * **Eine Funktion statt einer Kopie an vier Stellen.** Sonst gilt die Zählweise
 * der Gemeinschaft; an der Einsprache ab der Fassung 2026-10-28 in einer
 * Gemeinschaft je Einheit gilt die Wahl L3: `je_eigentuemer` zählt je Eigentümer
 * (`per_owner`), `je_einheit` je Einheit (`per_unit`). Am gesetzlichen
 * qualifizierten Mehr ab der Fassung 2026-12-16 zählt eine Gemeinschaft je
 * Einheit ohne das Häkchen `qualifiedPerUnit` je Eigentümer
 * (`qualifiziertJeEigentuemer`; an der Einsprache mit einem von Hand gesetzten
 * qualifizierten Mehr geht L3 vor). In einer Gemeinschaft je Eigentümer ändert sich nichts.
 */
export function zaehlweiseFuer(
	e: Pick<Erfordernis, 'knotenId' | 'fassung' | 'einspracheLesart' | 'typ'>,
	m: { headCountMode: HeadCountMode; qualifiedPerUnit?: boolean }
): HeadCountMode {
	if (l3Wirkt(e, m)) {
		return einsprachelesartVon(e) === 'je_eigentuemer' ? 'per_owner' : 'per_unit';
	}
	if (qualifiziertJeEigentuemer(e, m)) return 'per_owner';
	return m.headCountMode;
}

/**
 * Der Hinweis zur Zählweise an der Einsprache, auf Karte und in der Leitung
 * (Entwurf Block 5). Bis zur Fassung 2026-10-27 bleibt der alte Hinweis
 * `zaehlweiseBeiEinsprache` (Kriterium 14); ab 2026-10-28 ersetzt der Kartensatz
 * L3 ihn, in einer Gemeinschaft je Einheit. `null` ausserhalb der Einsprache
 * und ausserhalb einer Gemeinschaft je Einheit.
 */
export function einspracheZaehlweiseHinweis(
	e: Pick<Erfordernis, 'knotenId' | 'fassung' | 'einspracheLesart'>,
	zaehlweise: HeadCountMode | null | undefined
): string | null {
	if (e.knotenId !== EINSPRACHE_KNOTEN || zaehlweise !== 'per_unit') return null;
	if (e.fassung !== undefined && istKalendertag(e.fassung) && e.fassung >= EINSPRACHE_ZAEHLWEISE_AB) {
		return einsprachelesartKartensatz(einsprachelesartVon(e));
	}
	return zaehlweiseBeiEinsprache(e.knotenId, zaehlweise);
}

/**
 * Wer herausfällt, als Zusatz zur Bezugsgrösse: an der Ausschlussklage der
 * Beklagte, sonst die Betroffenen (19.10.2026). Bis zur Einsprache gab es
 * ausserhalb der Ausschlussklage keinen Knoten, an dem Betroffene unter einer
 * anderen Kopfbasis herausfielen; der Zusatz hiess deshalb überall «ohne den
 * Beklagten».
 */
export function ohneBetroffeneZusatz(knotenId: string | undefined): string {
	// An der Einsprache, wer verkauft, vermietet oder belastet (Laien- und
	// Fachprüfung Runde 2, 19.10.2026).
	if (knotenId === AUSSCHLUSSKLAGE_KNOTEN) return 'ohne den Beklagten';
	if (knotenId === EINSPRACHE_KNOTEN) return 'ohne den Eigentümer, der verkauft, vermietet oder belastet';
	return 'ohne die Betroffenen';
}

/** Die erste Fassung, in der die gemeinsame Wohnung des Beklagten mitzählt. */
export const BEKLAGTENWOHNUNG_ZAEHLT_AB = '2026-10-11';

/**
 * Ob eine beklagte Partei, der eine Wohnung mit anderen gemeinsam gehört, bei
 * der Ausschlussklage in der Bezugsgrösse bleibt, ohne abzustimmen.
 *
 * **Der Anlass** (Fachprüfung FAQ 30.09.2026, `quellen` `fragen.md` Frage 45,
 * «Präzisiert 30.09.2026»): Art. 649b Abs. 2 nimmt aus der Zahl aller
 * Miteigentümer nur den Beklagten. Wer die Wohnung mit ihm besitzt, bleibt
 * Miteigentümer ausser dem Beklagten (Rz. 5 ad Art. 712o). Die Stimme der
 * Wohnung ruht trotzdem, denn es geht «vorwiegend um die Person eines
 * gemeinschaftlichen Eigentümers» (Rz. 23 ad Art. 712o). Bis zur Fassung
 * 2026-10-10 nahm Votum die ganze Partei aus der Bezugsgrösse: bei zehn
 * Wohnungen fünf Ja von neun statt sechs von zehn.
 *
 * **Produktentscheid 30.09.2026:** Rechnung ändern, auch wenn der
 * Mitberechtigte kein Angehöriger ist; das ist die sichere Richtung.
 *
 * **Warum an der Fassung und nicht an einem eigenen Feld.** Das Erfordernis
 * am Traktandum wird spaltenweise gespeichert (`erfordernisAusZeile`), die
 * Fassung darin schon seit jeher. Ein Traktandum unter einer älteren Fassung
 * rechnet so weiter, wie es gerechnet hat (AD-4); ein neues Feld hätte dafür
 * eine Migration und einen Leseweg mehr gebraucht. Fassungen tragen ein Datum
 * als Kennung; eine andere Kennung (etwa `weisungsregel`) fällt nicht darunter.
 *
 * **Nur wo Abwesende in der Basis zählen** (Codeprüfung 30.09.2026, M1 und
 * M2). Unter einer Mehrheit der Anwesenden und Vertretenen stünde die Wohnung,
 * die nicht abstimmen kann, ohnehin nicht in der Basis; dort bleibt es beim
 * Bisherigen, und Hinweise, Handzählung und Auszählmappe («9») sagen weiter
 * dasselbe wie die Rechnung.
 */
export function beklagtenwohnungZaehltMit(
	e: Pick<Erfordernis, 'knotenId' | 'fassung' | 'kopfbasis'>
): boolean {
	return (
		e.knotenId === AUSSCHLUSSKLAGE_KNOTEN &&
		e.kopfbasis !== 'anwesend_vertreten' &&
		istKalendertag(e.fassung) &&
		e.fassung >= BEKLAGTENWOHNUNG_ZAEHLT_AB
	);
}

/** Die erste Fassung, in der Angehörige im Ausstand an der Ausschlussklage in der Zahl bleiben. */
export const AUSSTAND_IN_DER_ZAHL_AB = '2026-10-25';

/**
 * Die erste Fassung, in der die Gemeinschaft die Zahl der Angehörigen im
 * Ausstand an der Ausschlussklage selbst einstellt (L10, Migration 189).
 *
 * **Warum erst hier und nicht rückwirkend:** Ältere Traktanden rechnen nach
 * ihrer Fassung (AD-4). Bis 2026-10-24 fielen die Angehörigen aus der Zahl, ab
 * 2026-10-25 blieben sie fest darin; eine Wahl, die es damals nicht gab, darf
 * daran nichts ändern.
 */
export const ANGEHOERIGENLESART_AB = '2026-11-10';

/**
 * Ob ein gespeichertes Traktandum nachzuziehen ist, weil es fest mit den
 * Angehörigen im Ausstand in der Zahl rechnet und die Gemeinschaft auf
 * «fallen_heraus» steht (Codeprüfung E1 Block D, H2 und M3). Das gilt nur für
 * Fassungen ab 1e und vor L10: Davor rechnet das Traktandum schon ohne sie, ab
 * L10 übernimmt die Freigabe die Wahl von selbst. Eine Stelle für die Absage der
 * Freigabe (`l10Veraltet`) und den Kasten «Erfordernisse nachziehen», damit die
 * Absage keinen Weg nennt, den der Kasten nicht zeigt.
 */
export function angehoerigeNachzuziehen(
	e: { knotenId: string | null; fassung: string | null; kopfbasis: string | null; quelle: string | null },
	gemeinschaft: string | undefined
): boolean {
	return (
		gemeinschaft === 'fallen_heraus' &&
		e.knotenId === AUSSCHLUSSKLAGE_KNOTEN &&
		e.kopfbasis === 'alle_ausser_betroffene' &&
		e.quelle !== 'reglement' &&
		e.fassung !== null &&
		istKalendertag(e.fassung) &&
		e.fassung >= AUSSTAND_IN_DER_ZAHL_AB &&
		e.fassung < ANGEHOERIGENLESART_AB
	);
}

/**
 * Ob die Lesart L10 an diesem Erfordernis wirkt (Migration 189).
 *
 * **Nur an der Ausschlussklage, nur wo Abwesende in der Basis zählen, nur ohne
 * hinterlegte Regel.** Unter «Anwesende und Vertretene» zählt, wer im Ausstand
 * ist, ohnehin nicht mit; eine Reglementsregel rechnet nach ihrer eigenen
 * Vorschrift, und die Lesart der Gemeinschaft tritt dahinter zurück. Unter
 * «alle Eigentümer» wirkt sie nicht: Der Beklagte fällt dort an der
 * Ausschlussklage ebenfalls heraus (`betroffeneStimmenNichtMit`), wer im
 * Ausstand ist, bleibt fest in der Zahl (`ausstandBleibtInDerZahl`; gemessen
 * 14.11.2026, siehe `ANGEHOERIGE_BEIM_SETZEN`). Hier stand bis dahin, unter «alle
 * Eigentümer» stehe auch der Beklagte in der Zahl; das traf die Rechnung nicht
 * (Fachprüfung «Texte nach 0047», H-R3-2).
 */
export function angehoerigenlesartWirkt(
	e: Pick<Erfordernis, 'knotenId' | 'fassung' | 'kopfbasis'> &
		Partial<Pick<Erfordernis, 'quelle'>>
): boolean {
	return (
		e.knotenId === AUSSCHLUSSKLAGE_KNOTEN &&
		e.kopfbasis === 'alle_ausser_betroffene' &&
		e.quelle !== 'reglement' &&
		istKalendertag(e.fassung) &&
		e.fassung >= ANGEHOERIGENLESART_AB
	);
}

/**
 * Der Satz in der Maske «Anderes Erfordernis setzen», wo der Vorschlag die
 * Ermächtigung zur Ausschlussklage an allen Eigentümern ohne den Beklagten
 * misst (Entscheid 0047, 2; Auftrag «Texte nach 0047», Punkt 5, Fassung 3). Er
 * beschreibt die Rechnung, wie sie ist: `uebersteuere` behält Knoten und
 * Kopfbasis, und `angehoerigenlesartWirkt` fragt nicht, wer das Mehr gesetzt
 * hat. Die Wahlen heissen wie in der Auswahlliste (`basisbezeichnung`).
 *
 * **Unter «aller Eigentümer» zählt der Beklagte nicht mit** (gemessen am Kern,
 * 14.11.2026: elf Eigentümer, einer beklagt, einer im Ausstand, Bezugsgrösse
 * 10): An der Ausschlussklage stimmen Betroffene unter jeder Basis nicht und
 * fallen aus der Zahl (`betroffeneStimmenNichtMit`); wer im Ausstand ist, bleibt
 * (`ausstandBleibtInDerZahl`). Die Prüfvorlage sagte «auch der Beklagte»; das
 * trifft die Rechnung nicht und steht deshalb nicht hier.
 *
 * **Nur ab der Fassung 2026-11-10**: Die Maske leitet den Vorschlag immer nach
 * der aktuellen Fassung her, ein Satz für ältere Fassungen wäre nie erreichbar
 * (Fachprüfung Runde 2, R2-F-1).
 */
export const ANGEHOERIGE_BEIM_SETZEN =
	'Behalten Sie hier den Vorschlag, gilt weiter die Einstellung Ihrer Gemeinschaft, ob die Angehörigen des ' +
	'Beklagten im Ausstand in der Zahl bleiben. Wählen Sie eine andere Zählung, gilt die Einstellung nicht. ' +
	`Unter «Mehrheit ${basisbezeichnung('alle_eigentuemer')}» zählen alle ausser dem Beklagten, auch seine ` +
	'Angehörigen im Ausstand; sie wirken wie ein Nein. ' +
	`Unter «Mehrheit ${basisbezeichnung('anwesend_vertreten')}» zählt niemand mit, der im Ausstand ist. Eine ` +
	'Ermächtigung, die nur die Mehrheit der Anwesenden erreicht, kann aber angefochten werden, und wird sie ' +
	'aufgehoben, scheitert die Ausschlussklage. ' +
	// K5 G4, Nr 65 (Fachprüfung «Texte nach 0047» Runde 2, H-R2-2): die offene
	// Frage wie unter L9, im geprüften Wortlaut von `ZAEHLBASIS_OFFEN`
	// (`auszaehlung.ts`; hier ausgeschrieben, weil `auszaehlung.ts` von dieser
	// Datei liest).
	'Wird sie nicht rechtzeitig angefochten, gilt sie in der Regel. Ob das Gericht im Ausschlussprozess ' +
	'trotzdem prüft, ob die Mehrheit aller erreicht war, hat kein Gericht entschieden. Die Klage kann ' +
	'deshalb auch scheitern, wenn niemand angefochten hat.';

/** Der Satz am Vorschlag, oder `null`, wo L10 an ihm nicht wirkt. */
export function angehoerigeBeimSetzen(
	vorschlag: (Pick<Erfordernis, 'knotenId' | 'fassung' | 'kopfbasis'> & Partial<Pick<Erfordernis, 'quelle'>>) | null | undefined
): string | null {
	return vorschlag && angehoerigenlesartWirkt(vorschlag) ? ANGEHOERIGE_BEIM_SETZEN : null;
}

/**
 * Ob Parteien im Ausstand an diesem Erfordernis in der Bezugsgrösse bleiben,
 * ohne abzustimmen (1e, Entscheid 0018, «Fest»).
 *
 * **Der Anlass:** An der Ausschlussklage erklärt die Leitung für Ehegatte und
 * Verwandte des Beklagten in gerader Linie den Ausstand (`angehoerigenhinweis`).
 * Bis zur Fassung 2026-10-24 nahm der Ausstand sie auch aus der Zahl; das war
 * milder als der Wortlaut von Art. 649b Abs. 2, der nur den Beklagten ausnimmt.
 * Eine zu milde Zählung kann die Klage scheitern lassen (BGer 5A_735/2019
 * E. 3.3.1), deshalb fest und nicht als Lesart.
 *
 * **Ab der Fassung 2026-11-10 stellt die Gemeinschaft es ein** (L10, Migration
 * 189): Wo `angehoerigenlesartWirkt` zutrifft, entscheidet
 * `angehoerigenlesart`; fehlt das Feld, gilt die Vorgabe «bleiben». Alle
 * Sätze zu den Angehörigen hängen an dieser Funktion und folgen der Wahl mit.
 *
 * **Wie `beklagtenwohnungZaehltMit`:** an der Fassung, nur wo Abwesende in
 * der Basis zählen. Unter einer Klausel der Anwesenden zählt, wer nicht
 * abstimmen kann, ohnehin nicht. Die vertretene Partei eines Vertreters im
 * Ausstand bleibt hier in jeder Fassung in der Zahl (ruhende Vollmacht,
 * Produktentscheid 21.10.2026: «Fest wie 1e»).
 */
export function ausstandBleibtInDerZahl(
	e: Pick<Erfordernis, 'knotenId' | 'fassung' | 'kopfbasis'> &
		Partial<Pick<Erfordernis, 'angehoerigenlesart' | 'quelle'>>
): boolean {
	if (angehoerigenlesartWirkt(e)) {
		return e.angehoerigenlesart !== 'fallen_heraus';
	}
	return (
		e.knotenId === AUSSCHLUSSKLAGE_KNOTEN &&
		e.kopfbasis !== 'anwesend_vertreten' &&
		istKalendertag(e.fassung) &&
		e.fassung >= AUSSTAND_IN_DER_ZAHL_AB
	);
}

/**
 * Die erste Fassung, in der unter einer von Hand gesetzten Kopfbasis «aller
 * Eigentümer» bleibt, wer im Ausstand ist (Entscheid 0050, Antwort 1,
 * «Angleichen»).
 *
 * **Warum erst hier und nicht rückwirkend**, wie bei `AUSSTAND_IN_DER_ZAHL_AB`:
 * Ältere Traktanden rechnen nach ihrer Fassung (AD-4). Ein gesetztes Mehr trägt
 * die Fassung, unter der es gesetzt wurde (`setzeErfordernis`, `uebersteuere`
 * am Vorschlag der aktuellen Fassung); ein freigegebenes Traktandum zählte
 * sonst nach dem Ausrollen still anders, als seine Freigabe sagte.
 */
export const AUSSTAND_BEI_GEWAEHLTER_BASIS_AB = '2026-11-16';

/**
 * Der Anfang der Rechtsgrundlage eines Rückkommens auf einen Beschluss, dessen
 * Mehr die Leitung gesetzt hat (`erfordernisFuerRueckkommen` in
 * `rueckkommen.ts`): Die Rechtsgrundlage des Beschlusses ist dort leer.
 */
export const RUECKKOMMEN_AUF_GESETZTES_MEHR = 'Dasselbe Mehr wie für den Beschluss selbst';

/**
 * Ob, wer im Ausstand ist, unter einer von Hand gesetzten Kopfbasis «aller
 * Eigentümer» in der Zahl bleibt und wie ein Nein wirkt (Entscheid 0050,
 * Antwort 1): dieselbe Regel wie unter L13 «Alle Eigentümer»
 * (`ausstandBleibtNachZaehlweise`; Entscheid 0048, Antwort 9). Bis dahin fiel
 * er hier heraus wie vor Block C (DeepSeek-Review Regel 43, B5).
 *
 * **Von Hand gesetzt** heisst: `quelle 'gewaehlt'` mit leerer Rechtsgrundlage
 * (`setzeErfordernis`, `uebersteuere`), dazu das Rückkommen auf einen solchen
 * Beschluss, das dasselbe Mehr übernimmt. Nicht über `quelle` allein: Auch das
 * Rückkommen auf einen Beschluss nach einer Regel des Reglements trägt
 * `gewaehlt`, und jene Regel rechnet nach ihrer eigenen Vorschrift.
 *
 * **Nur einfaches und qualifiziertes Mehr**: Nur dort ist die Kopfbasis wählbar
 * (`waehlbareBasen`); die Einstimmigkeit misst weiter an den Stimmberechtigten.
 * **Nicht an der Ausschlussklage und nicht an der Einsprache**, wo Betroffene
 * nicht mitstimmen (`betroffeneStimmenNichtMit`; ZGB Art. 649b Abs. 2, Art. 712c
 * Abs. 2). Die Regel soll dieselbe sein wie unter L13 (Entscheid 0050,
 * Antwort 1), und L13 wirkt an keiner der beiden Karten: Ihre Rechtsgrundlagen
 * stehen nicht in `KOPFZAEHLWEISE_ARTIKEL`. An der Klage bleibt der Ausstand
 * schon nach 1e in der Zahl (`ausstandBleibtInDerZahl`, in der Mappe mit 7), an
 * der Einsprache fällt er heraus wie unter L13. Zählten die Karten hier mit,
 * liesse die Auszählmappe auch die 9 des Beklagten bzw. der Betroffenen in der
 * Zahl, denn Ausstand und Betroffene tragen dort dieselbe 9 (Fachprüfung
 * Textrunde 0050, Runde 3, R3-F-1; gemessen mit `scripts/mappe-nachrechnen.mjs`,
 * Bezugsgrösse Code 3, Calc 4). Die Einsprache auszunehmen folgt aus Entscheid
 * 0050, Antwort 1 («dieselbe Regel wie unter L13»), im Bau abgeleitet und
 * danach bestätigt (Nachtrag in Entscheid 0050).
 */
export function ausstandBleibtBeiGewaehlterBasis(
	e: Pick<Erfordernis, 'fassung' | 'typ' | 'kopfbasis' | 'quelle' | 'rechtsgrundlage' | 'knotenId'>
): boolean {
	/*
	 * Fassung und Typ zuerst, die Rechtsgrundlage null-sicher (Codeprüfung
	 * Textrunde 0050, G7): Ein Erfordernis aus der Datenbank kann sie als `null`
	 * tragen, obwohl der Typ `string` sagt.
	 */
	const rechtsgrundlage = (e.rechtsgrundlage as string | null | undefined) ?? '';
	return (
		istKalendertag(e.fassung) &&
		e.fassung >= AUSSTAND_BEI_GEWAEHLTER_BASIS_AB &&
		(e.typ === 'einfaches_mehr' || e.typ === 'qualifiziertes_mehr') &&
		e.knotenId !== AUSSCHLUSSKLAGE_KNOTEN &&
		e.knotenId !== EINSPRACHE_KNOTEN &&
		e.kopfbasis === 'alle_eigentuemer' &&
		e.quelle === 'gewaehlt' &&
		(rechtsgrundlage === '' || rechtsgrundlage.startsWith(RUECKKOMMEN_AUF_GESETZTES_MEHR))
	);
}

/**
 * Ob, wer im Ausstand ist, in der Zahl aller Eigentümer bleibt, ohne dass die
 * Ausschlussklage es verlangt: nach L13 «Alle Eigentümer» oder unter einer
 * von Hand gesetzten Kopfbasis «aller Eigentümer». Eine Stelle für Kern und
 * Auszählmappe.
 */
export function ausstandBleibtUnterAllen(e: Erfordernis): boolean {
	return ausstandBleibtNachZaehlweise(e) || ausstandBleibtBeiGewaehlterBasis(e);
}

/**
 * Was Betroffene an diesem Erfordernis bewirken (Block A2, 25.09.2026).
 *
 * `kennt`: Sie zählen überhaupt, weil ihre Zustimmung nötig ist oder sie
 * nicht mitstimmen (`betroffeneStimmenNichtMit`). `form`: wie die
 * Zustimmung erteilt wird, `null` wo keine nötig ist; nur bei
 * `im_saal_oder_vorab` gibt es den Vorab-Vermerk.
 *
 * **Eine Stelle für Seite und Server.** Die Leitungsseiten bieten den Eingriff
 * danach an, `server/betroffene.ts` lässt ihn danach zu; zwei Fassungen
 * liefen auseinander, und die Seite böte an, was der Server abweist.
 */
export function betroffenenlage(
	e:
		| (Pick<
				Erfordernis,
				'zustimmungBetroffenerNoetig' | 'kopfbasis' | 'knotenId' | 'betroffenenzustimmung'
			> &
				Partial<Pick<Erfordernis, 'fassung'>>)
		| null
): {
	kennt: boolean;
	form: Betroffenenzustimmung | null;
	beklagtenumfang: boolean;
	/**
	 * Ob die Betroffenen hier Beklagte sind (Ausschlussklage). Sonst heissen
	 * sie in der Oberfläche Betroffene, etwa bei der Einsprache (19.10.2026).
	 */
	beklagt: boolean;
} {
	if (!e) return { kennt: false, form: null, beklagtenumfang: false, beklagt: false };
	return {
		kennt: e.zustimmungBetroffenerNoetig || betroffeneStimmenNichtMit(e),
		form: e.zustimmungBetroffenerNoetig
			? betroffenenzustimmungVonKnoten(e.knotenId, e.betroffenenzustimmung ?? undefined)
			: null,
		// Ob die Leitung beim Beklagten festhält, ob nur eine Person oder alle
		// Eigentümer der gemeinsamen Wohnung beklagt sind (Migration 132).
		// `server/betroffene.ts` prüft dasselbe über `beklagtenwohnungZaehltMit`.
		beklagtenumfang: e.fassung !== undefined && beklagtenwohnungZaehltMit({ ...e, fassung: e.fassung }),
		beklagt: e.knotenId === AUSSCHLUSSKLAGE_KNOTEN
	};
}

/**
 * Die Absage im Traktandenformular, wo das Mehr keine Betroffenen kennt
 * (Entscheid 0050, Antwort 3: «Formular wie Saal»). Ein Text an die Leitung,
 * nach innen.
 */
export const BETROFFENE_IM_FORMULAR_OHNE_MEHR =
	'Bei diesem Mehrheitserfordernis gibt es keine Betroffenen; auch im Saal liessen sie sich nicht ' +
	'eintragen. Entfernen Sie die Häkchen bei den Betroffenen oder setzen Sie zuerst das passende Erfordernis.';

/**
 * Verlangt im Traktandenformular, dass das Mehr nach dem Speichern Betroffene
 * kennt, wo welche angekreuzt sind (Entscheid 0050, Antwort 3).
 *
 * **Dieselbe Prüfung wie im Saal**, nicht nachgebaut: `betroffenenlage(…).kennt`,
 * an der `trageBetroffeneEin` (`server/betroffene.ts`) absagt. Bis zum
 * 14.11.2026 schrieb das Formular Betroffene an jedes Traktandum (Codeprüfung
 * Block C, M3, N2); der Saal liess sie dort nicht zu.
 *
 * Ohne Häkchen ist nichts zu prüfen: Austragen geht immer, auch wo ältere
 * Traktanden noch Betroffene an einem solchen Mehr tragen.
 */
export function verlangeBetroffeneAmMehr(
	e: Parameters<typeof betroffenenlage>[0],
	parteiIds: readonly string[]
): void {
	if (parteiIds.length === 0 || betroffenenlage(e).kennt) return;
	throw new FachlicherFehler('ohne_betroffene', BETROFFENE_IM_FORMULAR_OHNE_MEHR, 'betroffene');
}

/**
 * Läuft den Baum vom Ast aus mit der gegebenen Antwortfolge.
 *
 * Wirft, wenn eine Antwort nicht zur erreichten Frage gehört. Das ist wichtiger,
 * als es aussieht: Kämen Antworten aus einer Adresszeile still durch, liesse
 * sich ein Ergebnis zusammenstellen, das der Baum nie hergibt.
 *
 * Die Absagen nennen den Wert nicht: Er kommt aus der Adresse, und was dort steht,
 * spricht Votum nicht als eigene Meldung aus.
 */
export function laufe(rw: Regelwerk, astId: string, antwortIds: string[] = []): Lauf {
	const ast = rw.aeste.find((a) => a.id === astId);
	if (!ast) {
		throw new FachlicherFehler('ast_unbekannt', 'Dieser Einstieg in den Entscheidbaum ist unbekannt.', 'ast');
	}

	const schritte: Schritt[] = [];
	let aktuell = ast.einstieg;

	for (const antwortId of antwortIds) {
		const frage = frageVon(rw, aktuell);
		if (!frage) {
			throw new FachlicherFehler(
				'antwort_ueberzaehlig',
				'Der Pfad enthält mehr Antworten, als der Baum Fragen stellt.',
				'pfad'
			);
		}
		const antwort = frage.antworten.find((a) => a.id === antwortId);
		if (!antwort) {
			throw new FachlicherFehler(
				'antwort_passt_nicht',
				'Eine der Antworten gehört nicht zur Frage, die der Entscheidbaum dort stellt.',
				'pfad'
			);
		}
		// **Auch die Brotkrumen** (Sicherheitsprüfung und Code-Review, 23.09.2026).
		// Der erste Entwurf reinigte nur die aktuelle Frage; die bereits
		// beantworteten wandern über `schritte` in die Anzeige und ins Protokoll
		// (`siegel.ts`) und trugen den Rohtext. Heute ohne Wirkung, weil
		// Auszeichnung nur in Hilfetexten steht, aber ungeschützt war es.
		schritte.push({
			frageId: frage.id,
			frageText: ohneAuszeichnung(frage.text),
			antwortId: antwort.id,
			antwortText: ohneAuszeichnung(antwort.text)
		});
		aktuell = antwort.ziel;
	}

	const frage = frageVon(rw, aktuell);
	if (frage) return { astId, schritte, stand: { art: 'frage', frage: zurAnzeige(frage) } };

	const knoten = knotenVon(rw, aktuell);
	if (!knoten) {
		// Kann nur eintreten, wenn eine Fassung ausgeliefert wurde, die
		// pruefeRegelwerk nicht bestanden hat.
		throw new FachlicherFehler(
			'ziel_fehlt',
			`Der Pfad endet bei «${aktuell}», das es in Fassung ${rw.fassung} nicht gibt.`,
			'pfad'
		);
	}
	return { astId, schritte, stand: { art: 'ergebnis', knoten } };
}

/** Das Wertobjekt zu einem abgeschlossenen Lauf. */
/**
 * Geschäftsarten, bei denen ein Vorhaben mehrere Zwecke tragen kann.
 *
 * Eine Dachsanierung mit Terrassenausbau ist zwei Dinge und wird getrennt
 * beurteilt; eine Wahl der Bewirtschaftung ist eines. Der Hinweis dazu stand
 * bis zum 23.08.2026 auf **jeder** Ergebniskarte (Prüflauf I, B-27).
 */
const ZWECKE_TRENNBAR = new Set([
	'baulich_notwendig',
	'baulich_nuetzlich',
	'baulich_luxurioes',
	'verwaltung_gewoehnlich',
	'verwaltung_wichtig',
	'nutzungsaenderung'
]);

export function erfordernisAus(rw: Regelwerk, lauf: Lauf): Erfordernis {
	if (lauf.stand.art !== 'ergebnis') {
		throw new FachlicherFehler(
			'lauf_offen',
			'Der Baum ist noch nicht zu Ende beantwortet.',
			'pfad'
		);
	}
	return erfordernisAusKnoten(rw, lauf.stand.knoten, lauf.astId, lauf.schritte);
}

/**
 * Das Wertobjekt zu einem Ergebnisknoten, ohne den Baum zu durchlaufen.
 *
 * Für die Pflichttraktanden (Story 3.8): Bei der Jahresrechnung gibt es nichts
 * zu fragen — sie führt immer zum selben Knoten. Ihn über den Baum anzusteuern
 * hiesse, eine Antwortfolge im Code festzuschreiben, die bei der nächsten
 * Regelfassung eine andere wäre.
 *
 * Der Pfad bleibt leer und ist es zu Recht: Es wurde keine Frage beantwortet.
 * Ein erfundener Pfad sähe im Protokoll aus wie eine Herleitung, die nie
 * stattfand.
 */
export function erfordernisAusKnoten(
	rw: Regelwerk,
	knoten: Ergebnisknoten,
	astId = '',
	pfad: Schritt[] = []
): Erfordernis {
	const def = typdefinition(rw, knoten.typ);
	return {
		fassung: rw.fassung,
		juristischGegengelesen: rw.juristischGegengelesen,
		astId,
		knotenId: knoten.id,
		typ: knoten.typ,
		titel: knoten.titel,
		rechtsgrundlage: knoten.rechtsgrundlage,
		kopfbasis: knoten.kopfbasis,
		quotenbasis: knoten.quotenbasis,
		kopfSchwelle: def.schwellen.kopf,
		quotenSchwelle: def.schwellen.quoten,
		geschaeftsart: knoten.geschaeftsart,
		reglementsverhalten: knoten.reglementsverhalten,
		zustimmungBetroffenerNoetig: knoten.zustimmungBetroffenerNoetig,
		betroffenenzustimmung: knoten.betroffenenzustimmung,
		pfad,
		quelle: 'hergeleitet',
		// Nach der Wahl, die der Knoten rechnet (`wahlDesKnotens`); die Wahl der
		// Gemeinschaft setzt `wendeReglementAn`.
		...(knoten.lesart ? { gemeinschaftslesart: lesartAusKnoten(rw, knoten) } : {})
	};
}

/** Kürzung des Pfades um einen Schritt — der Zurück-Knopf. */
export function einenZurueck(antwortIds: string[]): string[] {
	return antwortIds.slice(0, -1);
}

// ── Selbst setzen und übersteuern (Story 2.3) ───────────────────────────────

/** Erfordernisse, die sich unmittelbar wählen lassen. Der Grenzfall gehört nicht dazu — er ist keine Wahl, sondern deren Fehlen. */
export const WAEHLBARE_TYPEN: Ergebnistyp[] = [
	'keine_abstimmung',
	'einfaches_mehr',
	'qualifiziertes_mehr',
	'einstimmigkeit'
];

/**
 * Bezugsgrössen eines frei gewählten Erfordernisses.
 *
 * Nur für die freie Wahl ohne Vorschlag. Beim Übersteuern eines Vorschlags
 * bleibt die Kopfbasis des Knotens erhalten — sie folgt dem Gegenstand des
 * Beschlusses und nicht der Höhe der Mehrheit (der neunte Befund der Prüfung).
 */
function grundbasen(typ: Ergebnistyp): { kopfbasis: Kopfbasis; quotenbasis: Quotenbasis } {
	switch (typ) {
		case 'einstimmigkeit':
			return { kopfbasis: 'alle_eigentuemer', quotenbasis: 'keine' };
		case 'qualifiziertes_mehr':
			return { kopfbasis: 'anwesend_vertreten', quotenbasis: 'alle_quoten' };
		default:
			return { kopfbasis: 'anwesend_vertreten', quotenbasis: 'keine' };
	}
}

/**
 * Die Bezugsgrössen, die sich beim freien Setzen wählen lassen.
 *
 * **Warum das nötig ist** (Auftraggeber, 11.08.2026): «Es gibt halt Mehrheit aller und
 * Mehrheit der anwesenden Köpfe, als Beispiel. Das wird nicht abgebildet.» Der
 * Typ sagt nur, *wie hoch* die Schwelle liegt — «mehr als die Hälfte». Wovon,
 * sagt die Bezugsgrösse, und beides zusammen ergibt erst das Erfordernis. Bei
 * zwölf Eigentümern, von denen sieben erschienen sind, heisst «einfaches Mehr»
 * vier Stimmen oder sieben, je nach Basis.
 *
 * Streng genommen ist es kein Quorum, sondern die Frage, was die Grundgesamtheit
 * ist — aber praktisch entscheidet sie mit darüber, ob ein Beschluss zustande
 * kommt.
 *
 * **Bei Einstimmigkeit gibt es nichts zu wählen:** Einstimmigkeit nur unter den
 * Erschienenen ist keine Einstimmigkeit. Bei einer Kenntnisnahme ebenso wenig —
 * dort wird nicht gezählt.
 */
export function waehlbareBasen(typ: Ergebnistyp): {
	kopf: Kopfbasis[];
	quoten: Quotenbasis[];
} {
	switch (typ) {
		case 'einfaches_mehr':
			return { kopf: ['anwesend_vertreten', 'alle_eigentuemer'], quoten: ['keine'] };
		case 'qualifiziertes_mehr':
			return {
				kopf: ['anwesend_vertreten', 'alle_eigentuemer'],
				quoten: ['alle_quoten', 'anwesend_vertreten']
			};
		default:
			return { kopf: [], quoten: [] };
	}
}

/**
 * Die Mehrheit mitsamt ihrer Bezugsgrösse, in einem Satzteil.
 *
 * **Warum es sie gibt** (Prüflauf I, B-19): Ein gesetztes oder übersteuertes
 * Erfordernis wurde bis zum 23.08.2026 als «Qualifiziertes Mehr» angezeigt —
 * die Höhe ohne das Wovon. Wer ausdrücklich «aller Eigentümer, auch der
 * abwesenden» gewählt hatte, sah davon nichts wieder; gerechnet wurde
 * trotzdem so. Anzeige und Rechnung sagten Verschiedenes, und das fällt erst
 * am Abend auf.
 *
 * Die Vorgabe des Typs bleibt stumm: «Einfaches Mehr der anwesenden oder
 * vertretenen» an jedem Traktandum wäre Lärm, der die eine Abweichung
 * verdeckt, auf die es ankommt.
 */
export function mehrheitMitBasis(
	bezeichnung: string,
	e: { typ: Ergebnistyp; kopfbasis: Kopfbasis; quotenbasis: Quotenbasis; knotenId?: string }
): string {
	const vorgabe = grundbasen(e.typ);
	const teile: string[] = [];
	if (e.kopfbasis !== vorgabe.kopfbasis) teile.push(basisbezeichnung(e.kopfbasis));
	// Übersteuert an der Ausschlussklage: Der Beklagte fällt heraus, auch wenn
	// die gewählte Basis das nicht sagt (seit 29.09.2026); an der Einsprache die
	// Betroffenen (ab Fassung 2026-10-20).
	if (
		e.kopfbasis !== 'alle_ausser_betroffene' &&
		betroffeneStimmenNichtMit({ kopfbasis: e.kopfbasis, knotenId: e.knotenId ?? '' })
	) {
		teile.push(ohneBetroffeneZusatz(e.knotenId));
	}
	if (e.quotenbasis !== vorgabe.quotenbasis && e.quotenbasis !== 'keine')
		teile.push(`Wertquoten ${basisbezeichnung(e.quotenbasis)}`);
	return teile.length > 0 ? `${bezeichnung} ${teile.join(', ')}` : bezeichnung;
}

/** Klartext für eine Bezugsgrösse — dieselben Worte in Auswahl und Ergebniskarte. */
export function basisbezeichnung(basis: Kopfbasis | Quotenbasis): string {
	switch (basis) {
		case 'anwesend_vertreten':
			return 'der anwesenden oder vertretenen';
		case 'alle_eigentuemer':
			return 'aller Eigentümer, auch der abwesenden';
		case 'alle_ausser_betroffene':
			return 'aller ausser der Betroffenen';
		case 'alle_quoten':
			return 'aller Wertquoten, auch der abwesenden';
		case 'keine':
			return 'ohne Wertquoten';
	}
}

/**
 * Die Bezeichnung des Erfordernistyps mit ihrer Bezugsgrösse — immer.
 *
 * **Der Anlass** (Produktentscheid 08.10.2026, `docs/freigabe.md`,
 * «Nebenbefunde aus der Prüfung des Verlaufsblatts», Punkt 4): «Einfaches
 * Mehr» stand am Traktandum ohne Basis, und die Bezeichnung sagt damit nicht,
 * wovon das Mehr zu nehmen ist. Anders als `mehrheitMitBasis` bleibt die
 * Vorgabe hier nicht stumm: An den Stellen, die das Erfordernis nur als Marke
 * zeigen (Leitungsseite, Wand, Einladung), ist die Bezeichnung die ganze
 * Auskunft.
 *
 * **Nur für die Anzeige.** Der gespeicherte Titel (`mehrheitMitBasis`) bleibt
 * unverändert: Er sitzt in festgeschriebenen Erfordernissen und im Verlauf,
 * und ein neuer Wortlaut dort träfe nur neue Traktanden und liesse die
 * bestehenden ungereimt.
 */
export function bezeichnungMitBasis(rw: Regelwerk, e: Erfordernis): string {
	const def = typdefinition(rw, e.typ);
	if (e.typ === 'keine_abstimmung' || e.typ === 'grenzfall' || e.typ === 'einstimmigkeit') {
		return def.bezeichnung;
	}
	/*
	 * **Ohne Köpfe ohne Kopfbasis** (Probe Wertquotenmehr, 17.11.2026). Die
	 * Marke lautete «Reglementsmehr der anwesenden oder vertretenen; bei den
	 * Wertquoten die der anwesenden oder vertretenen»: eine Kopfbasis, die nichts
	 * zählt, und dieselbe Basis zweimal. Wo allein die Wertquoten zählen, nennt
	 * sie die Wertquoten und sagt, dass die Köpfe nicht zählen.
	 */
	if (nurNachWertquoten(e)) {
		const quoten =
			e.quotenbasis === 'alle_quoten'
				? 'aller Wertquoten, auch der abwesenden'
				: 'der anwesenden oder vertretenen Wertquoten';
		return `${def.bezeichnung} ${quoten}; die Köpfe zählen nicht`;
	}
	const kopf: string[] = [];
	// Wie in `mehrheitMitBasis`: Der Beklagte fällt an der Ausschlussklage
	// heraus, auch wenn die gewählte Basis das nicht sagt; an der Einsprache
	// die Betroffenen.
	kopf.push(basisbezeichnung(e.kopfbasis));
	if (
		e.kopfbasis !== 'alle_ausser_betroffene' &&
		betroffeneStimmenNichtMit({ kopfbasis: e.kopfbasis, knotenId: e.knotenId ?? '' })
	) {
		kopf.push(ohneBetroffeneZusatz(e.knotenId));
	}
	/*
	 * Die Quotenbasis als eigener Gliedsatz statt «Wertquoten aller Wertquoten»
	 * (Laienprüfung 09.10.2026): Die Verdoppelung war die Stelle, an der die
	 * Marke zweimal hinsehen liess.
	 */
	const quoten =
		e.quotenbasis === 'alle_quoten'
			? 'bei den Wertquoten zählen alle, auch die der abwesenden'
			: e.quotenbasis === 'anwesend_vertreten'
				? 'bei den Wertquoten die der anwesenden oder vertretenen'
				: null;
	return `${def.bezeichnung} ${kopf.join(', ')}${quoten ? `; ${quoten}` : ''}`;
}

/** Die gesetzliche Schwelle eines frei gewählten Typs. */
function pruefeWaehlbar(typ: Ergebnistyp): void {
	if (!WAEHLBARE_TYPEN.includes(typ)) {
		throw new FachlicherFehler(
			'typ_nicht_waehlbar',
			'Ein Grenzfall lässt sich nicht setzen — er besagt gerade, dass kein Erfordernis feststeht.',
			'typ'
		);
	}
}

export function pruefeBegruendung(begruendung: string): string {
	const text = begruendung?.trim() ?? '';
	if (zeichenzahl(text) < 3) {
		throw new FachlicherFehler(
			'begruendung_fehlt',
			'Wer vom Vorschlag abweicht, hält den Grund fest — mindestens drei Zeichen.',
			'begruendung'
		);
	}
	pruefeGrund(text, 'Die Begründung', 'begruendung');
	return text;
}

/**
 * Ein Erfordernis ohne Herleitung setzen.
 *
 * Der kurze Weg für den Fall, dass die Sitzungsleitung die Antwort ohnehin kennt.
 * Der Pfad bleibt leer, und die Quelle sagt, dass gewählt und nicht hergeleitet
 * wurde — auf der Ergebniskarte wie im Protokoll.
 */
export function setzeErfordernis(
	rw: Regelwerk,
	typ: Ergebnistyp,
	begruendung?: string,
	basen?: { kopfbasis?: Kopfbasis; quotenbasis?: Quotenbasis }
): Uebergang<Erfordernis> {
	pruefeWaehlbar(typ);
	const def = typdefinition(rw, typ);
	const text = begruendung?.trim() || undefined;
	pruefeGrund(text, 'Die Begründung', 'begruendung');

	/*
	 * Die Bezugsgrösse ist wählbar, wo sie es sein darf. Der Typ sagt, **wie
	 * hoch** die Schwelle liegt; wovon, sagt die Basis. Wer sie nicht angibt,
	 * bekommt die gesetzliche Vorgabe (`grundbasen`) — wer etwas Unzulässiges
	 * angibt, ebenfalls, statt einer stillen Sonderregel.
	 */
	const erlaubt = waehlbareBasen(typ);
	const vorgabe = grundbasen(typ);
	const kopfbasis =
		basen?.kopfbasis && erlaubt.kopf.includes(basen.kopfbasis)
			? basen.kopfbasis
			: vorgabe.kopfbasis;
	const quotenbasis =
		basen?.quotenbasis && erlaubt.quoten.includes(basen.quotenbasis)
			? basen.quotenbasis
			: vorgabe.quotenbasis;

	const erfordernis: Erfordernis = {
		fassung: rw.fassung,
		juristischGegengelesen: rw.juristischGegengelesen,
		astId: '',
		knotenId: '',
		typ,
		// Eine Stelle für beide Wege: Setzen und Übersteuern schreiben denselben
		// Titel, sonst hiesse dasselbe Erfordernis auf zwei Seiten verschieden.
		titel: mehrheitMitBasis(def.bezeichnung, { typ, kopfbasis, quotenbasis }),
		// Leer, wie beim Übersteuern (Produktentscheid 30.09.2026): Die
		// Rechtsgrundlage läuft in Einladung, Stimmzettel, Saalbild und
		// Protokoll, und dort steht keine Herkunft. Wie gesetzt wurde, sagt der
		// Verlauf.
		rechtsgrundlage: '',
		kopfbasis,
		quotenbasis,
		kopfSchwelle: def.schwellen.kopf,
		quotenSchwelle: def.schwellen.quoten,
		zustimmungBetroffenerNoetig: false,
		pfad: [],
		quelle: 'gewaehlt',
		begruendung: text
	};

	return uebergang(
		erfordernis,
		ereignis(EREIGNISARTEN.erfordernisGesetzt, undefined, {
			typ,
			fassung: rw.fassung,
			kopfbasis,
			quotenbasis,
			begruendung: text ?? null
		})
	);
}

/**
 * Vom Vorschlag abweichen.
 *
 * Zwei Dinge bleiben dabei stehen, weil sie nicht an der Höhe der Mehrheit
 * hängen: die Kopfbasis des Knotens und eine allfällige Zustimmungspflicht
 * Betroffener. Wer bei der Ausschlussklage auf Einstimmigkeit hochgeht, ändert
 * nichts daran, dass der Beklagte aus der Basis fällt.
 *
 * Die eine Ausnahme: Einstimmigkeit nur unter den Erschienenen ist keine
 * Einstimmigkeit. Dort wird die Basis auf alle Eigentümer gehoben.
 */
export function uebersteuere(
	rw: Regelwerk,
	vorschlag: Erfordernis,
	typ: Ergebnistyp,
	begruendung: string,
	basen?: { kopfbasis?: Kopfbasis; quotenbasis?: Quotenbasis }
): Uebergang<Erfordernis> {
	pruefeWaehlbar(typ);
	const text = pruefeBegruendung(begruendung);

	/*
	 * **Die Bezugsgrösse ist auch beim Übersteuern wählbar** (Prüflauf I, B-16
	 * und B-19).
	 *
	 * Bis hierher gab es sie nur beim Setzen ohne Baum: Wer den Entscheidbaum
	 * durchlief — der übliche Weg — und am Ende ein anderes Erfordernis wählte,
	 * bekam vier Grobstufen und erbte die Basis des Vorschlags. «Zwei Drittel
	 * der Anwesenden statt aller» liess sich so nicht setzen, und das ist im
	 * Stockwerkeigentum der häufigste Streitpunkt überhaupt.
	 *
	 * Ohne Angabe bleibt es beim Alten: Die Basis des Vorschlags wird
	 * weitergeführt, soweit der neue Typ sie zulässt. Wer übersteuert, ohne die
	 * Basis anzurühren, ändert nur die Höhe — so wie bisher.
	 */
	const erlaubt = waehlbareBasen(typ);
	const vorgabe = grundbasen(typ);
	const def = typdefinition(rw, typ);

	/*
	 * Geerbt wird nach der bisherigen Regel, Wort für Wort: Einstimmigkeit unter
	 * den Erschienenen ist keine, alles andere bleibt, wie es der Vorschlag
	 * sagte. Sie über `waehlbareBasen` nachzubauen wäre falsch — die Liste kennt
	 * `alle_ausser_betroffene` nicht (dort ist nichts zu wählen), und ein
	 * Vorschlag mit dieser Basis verlöre sie lautlos an «aller Eigentümer».
	 */
	const geerbteKopfbasis: Kopfbasis =
		typ === 'einstimmigkeit' && vorschlag.kopfbasis === 'anwesend_vertreten'
			? 'alle_eigentuemer'
			: vorschlag.kopfbasis;
	const kopfbasis: Kopfbasis =
		basen?.kopfbasis && erlaubt.kopf.includes(basen.kopfbasis)
			? basen.kopfbasis
			: geerbteKopfbasis;

	/*
	 * Bei den Quoten wird **nicht** geerbt, sondern die Vorgabe des neuen Typs
	 * genommen: Ein einfaches Mehr kennt keine Quoten, und die des Vorschlags
	 * mitzuschleppen hiesse, gegen eine Schwelle zu rechnen, die es nicht mehr
	 * gibt. Das entspricht dem bisherigen Verhalten.
	 */
	const quotenbasis: Quotenbasis =
		basen?.quotenbasis && erlaubt.quoten.includes(basen.quotenbasis)
			? basen.quotenbasis
			: vorgabe.quotenbasis;

	// Schwächer als vorgeschlagen: Der Beschluss ist binnen Monatsfrist
	// anfechtbar (ZGB Art. 75 i.V.m. Art. 712m Abs. 2), und die überstimmte
	// Minderheit muss die Kosten nicht mittragen.
	const rangVorher = strenge(vorschlag.typ);
	const rangNachher = strenge(typ);
	const abschwaechung = rangVorher !== null && rangNachher !== null && rangNachher < rangVorher;

	// Vom eigenen Reglement abzuweichen ist immer angreifbar, gleich in welche
	// Richtung: Das Reglement bindet die Gemeinschaft, das Werkzeug nicht.
	const gegenReglement = vorschlag.quelle === 'reglement';
	const risiko = abschwaechung || gegenReglement;

	const erfordernis: Erfordernis = {
		...vorschlag,
		// Wer von Hand abweicht, rechnet nach seiner eigenen Wahl, nicht nach einer
		// Lesart der Gemeinschaft (Migration 169); sonst nennte das Protokoll eine
		// Lesart, die nicht gerechnet wurde.
		gemeinschaftslesart: undefined,
		// Ebenso die Lesart des aufgehobenen Beschlusses am Rückkommen (Migration 181).
		lesartDesBeschlusses: undefined,
		typ,
		/*
		 * **Der Titel muss die neue Mehrheit nennen** (Prüflauf I, B-19).
		 *
		 * Bis zum 23.08.2026 blieb der Fallname des Vorschlags stehen: Wer ein
		 * Traktandum von der nützlichen baulichen Massnahme auf Einstimmigkeit
		 * setzte, las auf der Traktandenliste weiter «Nützliche bauliche
		 * Massnahme». Was gilt, stand nirgends — nur, dass abgewichen wurde.
		 *
		 * Wovon abgewichen wurde, steht seit dem 30.09.2026 nur noch im Verlauf
		 * (siehe `rechtsgrundlage` unten).
		 */
		titel: mehrheitMitBasis(def.bezeichnung, {
			typ,
			kopfbasis,
			quotenbasis,
			knotenId: vorschlag.knotenId
		}),
		kopfbasis,
		quotenbasis,
		/*
		 * **Die Schwellen aus dem Regelwerk, nicht aus einer zweiten Liste**
		 * (Nachprüfung 23.08.2026).
		 *
		 * Bis hierher nahm das Übersteuern sie aus einer festen Zuordnung im
		 * Code, das Setzen ohne Baum dagegen aus `typdefinition(rw, typ)`. Heute
		 * liefern beide dasselbe — sobald aber eine Fassung das qualifizierte
		 * Mehr auf zwei Drittel setzt, schriebe der eine Weg «Qualifiziertes
		 * Mehr» mit 1/2 aufs Traktandum und der andere mit 2/3. Derselbe Titel,
		 * zwei Zahlen, und gerechnet wird mit der Zahl.
		 */
		kopfSchwelle: def.schwellen.kopf,
		quotenSchwelle: def.schwellen.quoten,
		quelle: 'gewaehlt',
		fundstelle: undefined,
		// Von Hand gesetzt, also ohne Satz zur Regel an der Karte (Migration 198).
		regelGesichert: undefined,
		/*
		 * **Die Rechtsgrundlage muss mit** (22.08.2026, Befunde B-03 und D-04).
		 *
		 * Bis hierher wurde `fundstelle` gelöscht und `rechtsgrundlage` stehen
		 * gelassen — zwei Felder, die dieselbe Herkunft tragen, und nur eines
		 * wurde bereinigt. Wer im Prüflauf drei Traktanden vom Reglementsmehr auf
		 * einfaches Mehr setzte, bekam eine Einladung, die weiter «Reglement der
		 * Gemeinschaft, § 15 Reglement» druckte, während gerechnet wurde, was
		 * gewählt war. Papier und Rechnung widersprachen sich — und im
		 * Anfechtungsfall liegen dann zwei Urkunden auf dem Tisch.
		 *
		 * **Wovon abgewichen wurde, steht nicht mehr darin** (Produktentscheid
		 * 30.09.2026: «Kein Hinweis nach aussen. Vorschlag, Begründung und
		 * Risiko stehen nur im Verlauf, der ins Siegelpaket geht. Der Warnsatz an
		 * die Leitung beim Setzen bleibt.»). Bis dahin stand hier «Von der
		 * Sitzungsleitung gesetzt (abweichend von: …)», und der Satz lief in
		 * Einladung, Stimmzettel, Saalbild und Protokoll. Dort las er sich wie ein
		 * Verstoss, obwohl die Leitung entscheidet und das Werkzeug nur
		 * vorschlägt. Die Sorge vom 22.08.2026, im Anfechtungsfall müsse
		 * belegbar sein, was ohne die Abweichung gegolten hätte, trägt das
		 * Ereignis `requirement.overridden` unten: Es nennt Vorschlag, Wahl,
		 * Begründung und Risiko und ist nur anfügbar. **Im Siegelpaket liegt es
		 * am Traktandum noch nicht** (Codeprüfung 30.09.2026): `siegel.ts` liest
		 * nur Einträge mit der Versammlung als Gegenstand, und dieses hängt am
		 * Traktandum. Ob das Paket die Einträge der Traktanden aufnimmt, ist
		 * offen.
		 *
		 * Leer statt der Grundlage des Vorschlags: Die wäre falsch, denn sie
		 * begründet gerade die Mehrheit, die nicht gilt.
		 */
		rechtsgrundlage: '',
		begruendung: text,
		vorschlagTyp: vorschlag.typ,
		/*
		 * **Das Mehr des Vorschlags bleibt für die Auszählung** (Lesarten Block 6,
		 * Anhang A): Votum nennt danach der Leitung, was nach Gesetz und Reglement
		 * herausgekommen wäre (Rz. 100 ad Art. 712n). Nur ihr, nicht im Protokoll:
		 * Der Entscheid vom 30.09.2026 oben gilt weiter. War der Vorschlag schon
		 * eine Abweichung, bleibt das Mass von damals, nicht die frühere Wahl.
		 */
		// Ein Grenzfall oder eine Kenntnisnahme trägt kein Mehr, an dem sich ein
		// zweites Ergebnis messen liesse (Codeprüfung Block 6, H1). Der Vorschlag
		// kommt aus dem Baum (Route `…/erfordernis`, `/quorum`), auch an einem
		// Rückkommen; sein Mass ist dann das Gesetz des gewählten Knotens.
		gesetzlich:
			vorschlag.gesetzlich ?? (gesetzesmassZaehlbar(vorschlag) ? gesetzesmassVon(vorschlag) : undefined),
		risiko,
		risikoGrund: gegenReglement ? 'gegen_reglement' : abschwaechung ? 'abschwaechung' : undefined
	};

	return uebergang(
		erfordernis,
		ereignis(EREIGNISARTEN.erfordernisUebersteuert, undefined, {
			fassung: vorschlag.fassung,
			knoten: vorschlag.knotenId,
			vorschlag: vorschlag.typ,
			/*
			 * **Wovon abgewichen wurde, im Wortlaut** (zweite Codeprüfung
			 * 30.09.2026). Bis dahin stand es in der Rechtsgrundlage; seit sie
			 * leer ist, trägt es allein dieses Ereignis. Aus Fassung und Knoten
			 * lässt es sich nicht wiederherstellen, wenn der Vorschlag aus dem
			 * Reglement kam: Der Knoten ist dann der gesetzliche.
			 */
			vorschlagRechtsgrundlage: vorschlag.rechtsgrundlage,
			vorschlagQuelle: vorschlag.quelle,
			vorschlagFundstelle: vorschlag.fundstelle ?? null,
			gewaehlt: typ,
			begruendung: text,
			risiko,
			risikoGrund: gegenReglement ? 'gegen_reglement' : abschwaechung ? 'abschwaechung' : null
		})
	);
}

// ── Den Fall unmittelbar wählen (Story 2.3, erweitert am 02.08.2026) ────────

/**
 * Ein Ergebnisknoten, wie er in einer Auswahlliste steht.
 *
 * Der Titel benennt den Fall («Wertquoten ändern»), die Rechtsgrundlage steht
 * daneben. Beides zusammen ist die ganze Begründung — anders als beim blossen
 * Typ, der nur die Höhe der Mehrheit nennt und offen lässt, warum sie gilt.
 */
export interface Erfordernisauswahl {
	astId: string;
	astTitel: string;
	knotenId: string;
	titel: string;
	rechtsgrundlage: string;
	/** Die Mehrheit in einem Halbsatz, für die Zeile in der Auswahlliste. */
	kurz: string;
	/**
	 * Der Ergebnistyp — gebraucht, um zwei Erfordernisse der Strenge nach zu
	 * vergleichen (FR-43: Hinweis, wenn ein Folgeantrag ein anderes Mehr nach
	 * sich zieht).
	 */
	typ: Ergebnistyp;
	/**
	 * Die Geschäftsart des Knotens — fassungsübergreifend stabil.
	 *
	 * Gebraucht für den Musterwortlaut (B-18): Wer den Fall gewählt hat, hat der
	 * Anwendung gesagt, worum es geht; sie kann dann einen Antragssatz
	 * vorschlagen, statt ihn zum elften Mal frei formulieren zu lassen.
	 */
	geschaeftsart: Geschaeftsart;
	/**
	 * Beispiele aus dem Regelwerk — «Wärmepumpe», «Dachreparatur», «Marmor-
	 * Eingangshalle».
	 *
	 * Sie machen die Suche **thematisch** (Auftraggeber, 11.08.2026: «Eine Suchfunktion
	 * wäre hier noch gut, die auch thematisch sucht»): Wer «Heizung» tippt, kennt
	 * den Fallnamen «Notwendige bauliche Massnahme» nicht — die Beispiele stehen
	 * zwischen dem Wort, das er kennt, und dem Fall, den er braucht.
	 *
	 * **Aus dem Regelwerk, nicht erfunden** (AD-4): Was fachlich zu einem Fall
	 * gehört, entscheidet die Fassung, nicht die Suchfunktion.
	 */
	beispiele: string[];
	/** Der Satz, warum dieses Erfordernis gilt — ebenfalls durchsuchbar. */
	begruendung: string;
}

/**
 * Filtert eine Auswahlliste nach einem Suchwort (rein).
 *
 * Durchsucht wird alles, was den Fall beschreibt: sein Titel, das Thema
 * («Bauliche Massnahmen»), die Rechtsgrundlage, die Höhe der Mehrheit, die
 * Begründung und die Beispiele. Damit findet «Heizung» die notwendige bauliche
 * Massnahme, «647d» den Artikel und «Einstimmigkeit» alle Fälle, die sie
 * verlangen.
 *
 * **Wortweise und ohne Rücksicht auf Gross- und Kleinschreibung.** Mehrere
 * Wörter müssen alle vorkommen, aber nicht nebeneinander: «lift sanierung»
 * findet «Liftsanierung wegen Sicherheitsvorschriften» nicht über die Wortfolge,
 * sondern weil beide Teile im Text stehen. Ein leeres Suchwort gibt alles
 * zurück — eine Auswahlliste, die auf nichts hin leer wird, wäre eine Sackgasse.
 */
export function sucheErfordernisse(
	auswahl: Erfordernisauswahl[],
	suche: string
): Erfordernisauswahl[] {
	const woerter = suche
		.toLocaleLowerCase('de-CH')
		.split(/\s+/)
		.map((w) => w.trim())
		.filter(Boolean);
	if (woerter.length === 0) return auswahl;

	return auswahl.filter((e) => {
		const heuhaufen = [
			e.titel,
			e.astTitel,
			e.rechtsgrundlage,
			e.kurz,
			e.begruendung,
			...e.beispiele
		]
			.join(' ')
			.toLocaleLowerCase('de-CH');
		return woerter.every((w) => heuhaufen.includes(w));
	});
}

/**
 * Zu welchem Ast ein Knoten gehört.
 *
 * Der Knoten selbst weiss es nicht — er trägt seine Rechtsgrundlage, nicht
 * seinen Weg. Ermittelt wird es durch einen Lauf über die erreichbaren Ziele je
 * Ast.
 *
 * **Der Ast mit dem kürzesten Weg bekommt den Knoten, bei Gleichstand der
 * erste** (Fassung 2026-10-27, Codeprüfung Lesarten Block 4, M1). Bis dahin
 * bekam ihn der erste Ast, der ihn überhaupt erreichte. Seit der Ast «Organe»
 * über zwei bis drei Fragen auch zur gewöhnlichen Reglementsänderung und zur
 * Zuständigkeitsordnung führt, wären beide dorthin gewandert, in jeder
 * Auswahlliste und in `requirement_branch`, obwohl ihr eigener Ast sie nach
 * einer Frage erreicht. Für alle älteren Fassungen ergeben beide Regeln
 * dieselbe Zuordnung (`tests/domain/statt-versammlung-2026-10-27.test.ts`).
 */
function astJeKnoten(rw: Regelwerk): Map<string, Ast> {
	const zuordnung = new Map<string, { ast: Ast; tiefe: number }>();
	for (const ast of rw.aeste) {
		const offen: [string, number][] = [[ast.einstieg, 0]];
		const gesehen = new Set<string>();
		while (offen.length > 0) {
			const [ziel, tiefe] = offen.shift() as [string, number];
			if (gesehen.has(ziel)) continue;
			gesehen.add(ziel);

			const frage = rw.fragen.find((f) => f.id === ziel);
			if (frage) {
				offen.push(...frage.antworten.map((a): [string, number] => [a.ziel, tiefe + 1]));
				continue;
			}
			const bisher = zuordnung.get(ziel);
			if ((!bisher || tiefe < bisher.tiefe) && rw.knoten.some((k) => k.id === ziel)) {
				zuordnung.set(ziel, { ast, tiefe });
			}
		}
	}
	return new Map([...zuordnung].map(([id, { ast }]) => [id, ast]));
}

/**
 * Alle Erfordernisse, die sich unmittelbar wählen lassen — nach Ästen geordnet.
 *
 * **Warum es das neben dem Baum gibt.** Der Baum ist für den Fall gebaut, dass
 * jemand nicht weiss, welche Mehrheit gilt: Er fragt sich zum Ergebnis durch,
 * und der Weg steht später im Verlauf. Wer den Fall aber kennt — «das ist eine
 * Änderung der Wertquoten» —, beantwortet drei Fragen, deren Antwort er schon
 * hat. Gewünscht am 02.08.2026: «Beim Zuweisen des Traktandums soll die
 * Möglichkeit bestehen, das Quorum selbst zu bestimmen, ggf. als Dropdown mit
 * allen Variationen.»
 *
 * **Grenzfälle stehen nicht drin.** Ein Grenzfall besagt gerade, dass kein
 * Erfordernis feststeht; ihn zu wählen hiesse, die Unentschiedenheit zu
 * beschliessen. Wer in einem Grenzfall steckt, muss sich entscheiden — dafür ist
 * das Übersteuern da, und das verlangt eine Begründung.
 */
export function waehlbareErfordernisse(rw: Regelwerk): Erfordernisauswahl[] {
	const zuordnung = astJeKnoten(rw);
	const reihenfolge = new Map(rw.aeste.map((a, i) => [a.id, i]));

	return rw.knoten
		.filter((k) => k.typ !== 'grenzfall')
		.map((k) => {
			const ast = zuordnung.get(k.id);
			return {
				astId: ast?.id ?? '',
				astTitel: ast?.titel ?? 'Ohne Ast',
				knotenId: k.id,
				titel: k.titel,
				rechtsgrundlage: k.rechtsgrundlage,
				/*
				 * Mit beiden Mehren, wo eine Lesart der Gemeinschaft entscheidet
				 * (Review DeepSeek, B2): Die Auswahl steht auch am Versammlungstag
				 * mehrerer Gemeinschaften, und jede kann anders eingestellt haben.
				 */
				kurz: k.lesart
					? `${typdefinition(rw, k.typ).bezeichnung} (Voreinstellung) oder ` +
						`${typdefinition(rw, k.lesart.andere.typ).bezeichnung}, je nach Lesart`
					: typdefinition(rw, k.typ).bezeichnung,
				typ: k.typ,
				geschaeftsart: k.geschaeftsart,
				beispiele: k.beispiele ?? [],
				begruendung: k.begruendung
			};
		})
		.sort(
			(a, b) =>
				(reihenfolge.get(a.astId) ?? 99) - (reihenfolge.get(b.astId) ?? 99) ||
				a.titel.localeCompare(b.titel, 'de-CH')
		);
}

/**
 * Ein Erfordernis über seinen Knoten wählen, ohne den Baum zu durchlaufen.
 *
 * **Ohne Begründungspflicht**, anders als beim Setzen eines blossen Typs. Der
 * Unterschied ist nicht Bequemlichkeit: Ein Typ ohne Fall sagt «zwei Drittel»
 * und lässt offen, warum — deshalb braucht er einen Satz dazu. Ein Knoten sagt
 * «Wertquoten ändern, ZGB Art. 712e Abs. 2», und damit ist die Begründung die
 * Auswahl selbst. Der Pfad bleibt leer, und die Quelle sagt «gewählt»: Im
 * Protokoll steht dann, dass die Sitzungsleitung den Fall benannt und nicht
 * hergeleitet hat.
 */
export function waehleErfordernis(rw: Regelwerk, knotenId: string): Uebergang<Erfordernis> {
	const knoten = rw.knoten.find((k) => k.id === knotenId);
	if (!knoten) {
		throw new FachlicherFehler(
			'knoten_unbekannt',
			'Dieses Erfordernis gibt es in der geltenden Fassung des Regelwerks nicht.',
			'erfordernis'
		);
	}
	if (knoten.typ === 'grenzfall') {
		throw new FachlicherFehler(
			'typ_nicht_waehlbar',
			'Ein Grenzfall lässt sich nicht setzen — er besagt gerade, dass kein Erfordernis feststeht.',
			'erfordernis'
		);
	}

	const ast = astJeKnoten(rw).get(knotenId);
	const erfordernis: Erfordernis = {
		...erfordernisAusKnoten(rw, knoten, ast?.id ?? ''),
		quelle: 'gewaehlt'
	};

	return uebergang(
		erfordernis,
		ereignis(EREIGNISARTEN.erfordernisGesetzt, undefined, {
			fassung: rw.fassung,
			knoten: knotenId,
			typ: knoten.typ,
			weg: 'unmittelbar_gewaehlt'
		})
	);
}

/**
 * Der Satz der Traktandenliste zu einer umstrittenen Regel (Ä-01, Ä-02, Ä-04,
 * Entscheid 17.09.2026), oder `null`.
 *
 * **Nur, wenn das Erfordernis das des Knotens ist.** «Gerechnet wird die
 * strenge Lesart» stimmt nur für das gesetzliche Erfordernis, wie der Knoten
 * es rechnet. Kommt es aus dem Reglement oder hat die Sitzungsleitung Typ oder
 * Bezugsgrösse anders gesetzt, wird etwas anderes gerechnet, und der Satz wäre
 * falsch. Der Knoten kommt von aussen, aus der Fassung des Erfordernisses: Der
 * Kern darf das Regelwerk nicht laden.
 */
export function umstrittenSatz(e: Erfordernis | null | undefined, knoten: Ergebnisknoten | undefined): string | null {
	if (!e || !knoten?.gegenmeinung) return null;
	if (e.quelle === 'reglement' || e.knotenId !== knoten.id) return null;
	if (e.typ !== knoten.typ || e.kopfbasis !== knoten.kopfbasis || e.quotenbasis !== knoten.quotenbasis) {
		return null;
	}
	return `${UMSTRITTEN_SATZ} Nach anderer Ansicht ${knoten.gegenmeinung}`;
}

/**
 * Der Satz, der auf der Ergebniskarte und in der Präsentationssicht klarstellt,
 * wer entschieden hat.
 *
 * Die Prüfung nennt das die eine Stelle, an der das Werkzeug strenger sein muss
 * als die Website: Auf dem Beamer sieht ein Vorschlag aus wie das Ergebnis einer
 * Prüfung.
 */
export function urheberschaft(e: Erfordernis): string {
	switch (e.quelle) {
		case 'hergeleitet':
			return (
				'Vorschlag des Werkzeugs aus dem Entscheidbaum. Die Sitzungsleitung entscheidet, ' +
				'ob sie ihm folgt.'
			);
		case 'gewaehlt':
			return e.vorschlagTyp
				? 'Von der Sitzungsleitung gesetzt, abweichend vom Vorschlag des Werkzeugs.'
				: 'Von der Sitzungsleitung gesetzt, ohne Herleitung über den Entscheidbaum.';
		case 'reglement':
			return 'Aus dem hinterlegten Reglement dieser Gemeinschaft, nicht aus dem Gesetz.';
	}
}

/** Der Warnsatz bei einer Abweichung vom hinterlegten Reglement. */
export const REGLEMENTSBRUCHHINWEIS =
	'Das gewählte Erfordernis weicht vom hinterlegten Reglement dieser Gemeinschaft ab. Das ' +
	'Reglement bindet die Gemeinschaft; ein Beschluss, der es übergeht, ist binnen Monatsfrist ' +
	'anfechtbar (ZGB Art. 75 i.V.m. Art. 712m Abs. 2).';

/** Der Warnsatz bei einer Abschwächung. */
export const ANFECHTUNGSHINWEIS =
	'Das gewählte Erfordernis ist schwächer als das vorgeschlagene. Ist es zu schwach, kann ' +
	'jeder Eigentümer den Beschluss binnen Monatsfrist gerichtlich anfechten ' +
	'(ZGB Art. 75 i.V.m. Art. 712m Abs. 2), und die überstimmte Minderheit muss die Kosten ' +
	'nicht mittragen.';

// ── Ergebniskarte ───────────────────────────────────────────────────────────

/**
 * Kennzahlen der Gemeinschaft für das Zahlenbeispiel.
 *
 * Alle Werte stammen aus den erfassten Stammdaten. Erfundene Zahlen haben auf
 * einer Ergebniskarte nichts verloren: Wer im Saal «nötig sind 8 Kopfstimmen»
 * liest, rechnet damit — und nicht mit dem Lehrbuchbeispiel.
 */
export interface Kennzahlen {
	/**
	 * Kopfstimmen insgesamt.
	 *
	 * Nicht dasselbe wie die Zahl der Eigentümer: Bei der Zählung je Einheit
	 * (AD-2) trägt jede Einheit eine Stimme, und eine Gemeinschaft mit 14
	 * Eigentümern kann 20 Stimmen haben. Wer hier die Parteien zählt, rechnet
	 * die halbe Gemeinschaft weg.
	 */
	kopfstimmen: number;
	/** Summe der Stammquoten, üblich 1000. */
	gesamtquote: number;
	/** Zählweise der Gemeinschaft — bestimmt allein, wie die Zahl zu benennen ist. */
	zaehlweise: HeadCountMode;
	/** Anwesend oder vertreten. Vor der Versammlung unbekannt und dann offen zu lassen. */
	anwesend?: number;
	/** Zahl der unmittelbar Betroffenen, wo das Gesetz sie aus der Basis nimmt. */
	betroffene?: number;
	/**
	 * Davon die Beklagten, deren Wohnung mehreren gehört und in der Basis bleibt,
	 * ohne abzustimmen (`beklagtenwohnungZaehltMit`, ab Fassung 2026-10-11, und
	 * nicht «alle Eigentümer beklagt»). Nur die Seite eines Traktandums kennt
	 * sie (Codeprüfung 30.09.2026, M3: das Beispiel rechnete sonst eine Wohnung
	 * zu wenig).
	 */
	beklagtenwohnungen?: number;
	/**
	 * Die Zahl der Eigentümer mit Einheiten, also die Kopfstimmen je Eigentümer.
	 * In einer Gemeinschaft je Einheit nur für die Einsprache nach L3 gebraucht
	 * (`kennzahlenNachZaehlweise`) und für das qualifizierte Mehr ohne das
	 * Häkchen `qualifiedPerUnit`; fehlt sie dort, entfällt das Zahlenbeispiel.
	 */
	eigentuemer?: number;
	/** Das Häkchen `qualifiedPerUnit` der Gemeinschaft (Migration 204); fehlt es, gilt «nein». */
	qualifiedPerUnit?: boolean;
}

/**
 * Die Kennzahlen nach der Zählweise, nach der dieses Erfordernis rechnet
 * (Lesarten Block 5, Abnahme). An der Einsprache nach L3 «je Eigentümer»
 * rechnete das Zahlenbeispiel sonst mit den Stimmen je Einheit der Gemeinschaft
 * und nannte eine falsche Zahl nötiger Ja-Stimmen. Fehlt die Zahl der
 * Eigentümer, gibt es `null`: lieber kein Beispiel als ein falsches.
 */
export function kennzahlenNachZaehlweise(
	e: Pick<Erfordernis, 'knotenId' | 'fassung' | 'einspracheLesart' | 'typ'>,
	zahlen: Kennzahlen
): Kennzahlen | null {
	const zaehlweise = zaehlweiseFuer(e, { headCountMode: zahlen.zaehlweise, qualifiedPerUnit: zahlen.qualifiedPerUnit });
	if (zaehlweise === zahlen.zaehlweise) return zahlen;
	if (zahlen.eigentuemer === undefined) return null;
	return { ...zahlen, kopfstimmen: zahlen.eigentuemer, zaehlweise };
}

/** «Eigentümern» oder «Stimmen» — je nachdem, was die Zahl zählt. */
function stimmenwort(zaehlweise: HeadCountMode): string {
	return zaehlweise === 'per_owner' ? 'Eigentümern' : 'Stimmen';
}

/**
 * Das Zahlenbeispiel mit den echten Zahlen dieser Gemeinschaft.
 *
 * Gibt `null` zurück, wo es nichts zu rechnen gibt — bei der Kenntnisnahme und
 * beim Grenzfall. Ein Beispiel ohne feststehendes Erfordernis wäre eine
 * Behauptung.
 */
export function zahlenbeispiel(knoten: Ergebnisknoten, zahlen: Kennzahlen): string | null {
	if (knoten.typ === 'keine_abstimmung' || knoten.typ === 'grenzfall') return null;
	if (zahlen.kopfstimmen <= 0) return null;

	/*
	 * **Die Betroffenen der Einsprache zählen nicht** (ab Fassung 2026-10-20),
	 * obwohl die Kopfbasis die der Anwesenden ist (`betroffeneStimmenNichtMit`).
	 * Wie `zahlenbeispielFuerRegel` an der Ausschlussklage: «wenn alle
	 * erschienen sind» heisst dann ohne sie. Mit bekannter Anwesenheit bleibt
	 * es bei der Zahl der Anwesenden, wie dort.
	 */
	const ohneBetroffene =
		knoten.kopfbasis === 'anwesend_vertreten' &&
		zahlen.anwesend === undefined &&
		betroffeneStimmenNichtMit({ kopfbasis: knoten.kopfbasis, knotenId: knoten.id });
	const kopfbasis = ohneBetroffene
		? Math.max(0, zahlen.kopfstimmen - (zahlen.betroffene ?? 1))
		: basisZahl(knoten.kopfbasis, zahlen);
	const noetigeKoepfe =
		knoten.typ === 'einstimmigkeit' ? kopfbasis : mehrheitsschwelle(kopfbasis);

	const teile: string[] = [];
	teile.push(
		ohneBetroffene
			? `Bei ${kopfbasis} ${stimmenwort(zahlen.zaehlweise)} ${ohneBetroffeneZusatz(knoten.id)}, ` +
					'wenn alle übrigen erschienen oder vertreten sind:'
			: basisSatz(knoten.kopfbasis, zahlen, kopfbasis)
	);

	if (knoten.typ === 'einstimmigkeit') {
		teile.push(`nötig sind ${noetigeKoepfe} Ja-Stimmen — also alle.`);
		// Nicht am Zirkularbeschluss: Er ist kein Traktandum der Versammlung,
		// und wer dort fehlt, sagt der Weg der Karte (`einstimmigkeitsweg`).
		// Nicht unter der Kopfbasis der Anwesenden (L12, Fassung 2026-11-10):
		// Dort zählt, wer fehlt, nicht mit, und der Satz wäre falsch.
		if (
			zahlen.anwesend !== undefined &&
			zahlen.anwesend < zahlen.kopfstimmen &&
			knoten.id !== 'k-zirkularbeschluss' &&
			knoten.kopfbasis !== 'anwesend_vertreten'
		) {
			const fehlend = zahlen.kopfstimmen - zahlen.anwesend;
			teile.push(
				(fehlend === 1 ? 'Fehlt 1 Stimme' : `Fehlen ${fehlend} Stimmen`) +
					', fehlt an der Versammlung die Zustimmung aller.'
			);
		}
	} else {
		teile.push(`nötig sind ${noetigeKoepfe} Ja-Stimmen`);
		if (knoten.quotenbasis === 'alle_quoten' && zahlen.gesamtquote > 0) {
			teile.push(`und zugleich mindestens ${quotenschwelle(zahlen.gesamtquote)} von ${zahlen.gesamtquote} Wertquoten.`);
		} else {
			teile[teile.length - 1] += '.';
		}
	}

	return teile.join(' ').replace(/ \./g, '.');
}

function basisZahl(basis: Kopfbasis, zahlen: Kennzahlen): number {
	switch (basis) {
		case 'anwesend_vertreten':
			return zahlen.anwesend ?? zahlen.kopfstimmen;
		case 'alle_eigentuemer':
			return zahlen.kopfstimmen;
		case 'alle_ausser_betroffene':
			return Math.max(
				0,
				zahlen.kopfstimmen - (zahlen.betroffene ?? 1) + (zahlen.beklagtenwohnungen ?? 0)
			);
	}
}

function basisSatz(basis: Kopfbasis, zahlen: Kennzahlen, kopfbasis: number): string {
	const wort = stimmenwort(zahlen.zaehlweise);
	const betroffene = zahlen.betroffene ?? 1;
	switch (basis) {
		case 'anwesend_vertreten':
			return zahlen.anwesend === undefined
				? `Bei ${zahlen.kopfstimmen} ${wort}, wenn alle erschienen oder vertreten sind:`
				: `Bei ${kopfbasis} anwesenden oder vertretenen ${wort}:`;
		case 'alle_eigentuemer':
			return `Bei ${zahlen.kopfstimmen} ${wort} — unabhängig davon, wer erscheint:`;
		case 'alle_ausser_betroffene':
			if (zahlen.beklagtenwohnungen) {
				return (
					`Bei ${zahlen.kopfstimmen} ${wort} beträgt die Basis ${kopfbasis}: Die Wohnung des ` +
					'Beklagten gehört mehreren und zählt mit, ohne abzustimmen, unabhängig davon, wer ' +
					'erscheint:'
				);
			}
			return (
				`Bei ${zahlen.kopfstimmen} ${wort}, von denen ${betroffene} betroffen ` +
				`${betroffene === 1 ? 'ist' : 'sind'}, beträgt die Basis ${kopfbasis} — ` +
				`unabhängig davon, wer erscheint:`
			);
	}
}

/** Alles, was auf der Ergebniskarte steht. Eine Struktur, keine Zeichenkette — die Darstellung gehört in die Schale. */
export interface Ergebniskarte {
	titel: string;
	/**
	 * Die Karte ist nach L13 «Alle Eigentümer» gebildet (`knotenNachZaehlweise`,
	 * Fassung 4c). Daran hängen die Sätze, die sonst die herrschende Lehre als
	 * Zählung der Karte nennen (Fachprüfung Block C, Nachtrag, N-F-2 und N-F-5).
	 */
	nachZaehlweiseAlle?: true;
	/**
	 * Was die Leitung tut, wenn im Saal eine nicht hinterlegte Bestimmung
	 * eingewendet wird (`einwandImSaal`, ab Fassung 2026-11-11). Nur an den
	 * Karten mit vereinbarter Ordnung; ein eigener Abschnitt der Karte.
	 */
	einwandImSaal?: string;
	typ: Ergebnistyp;
	bezeichnung: string;
	formel: string;
	rechtsgrundlage: string;
	begruendung: string;
	/**
	 * Die Wirkung von Enthaltung, Nichtabgabe und Fernbleiben — **in Teilen**.
	 *
	 * Ein Absatz je Teil (Bedienbarkeitsprüfung 05.09.2026, Befund 31): «Der
	 * Block ‹Enthaltung, Nichtabgabe, Fernbleiben› ist zwölf Zeilen lang; der
	 * Prüfer übersprang ihn und hätte damit den Satz übersprungen, der zählt.»
	 *
	 * Der Wortlaut ist unverändert — an einem Text, der eine Rechtsfolge
	 * beschreibt, ist Kürzen die gefährlichste Verbesserung. Was sich ändert,
	 * ist allein, dass die Bezugsgrösse, die Wirkung und der Reglementsvorbehalt
	 * nicht mehr aneinanderkleben.
	 */
	stimmwirkung: string[];
	/**
	 * Die Bezugsgrösse in einem Satz — **ein eigenes Feld, kein Absatz unter
	 * vielen** (06.09.2026).
	 *
	 * Er stand bis dahin als erster Eintrag in `stimmwirkung` und stammte immer
	 * aus dem Knoten. Gilt eine Reglementsregel mit anderer Kopfbasis, sagte die
	 * Karte damit beides zugleich: oben «Hier zählen nicht die Erschienenen,
	 * sondern alle Eigentümer», und im Stimmwirkungsblock «Die Bezugsgrösse sind
	 * die anwesenden und vertretenen Stimmen». Wer dem zweiten glaubt, zählt die
	 * Erschienenen und hält das Ergebnis für richtig.
	 *
	 * Genau dieser Widerspruch wurde am 23.08.2026 schon einmal behoben (Prüflauf
	 * I, B-22) — dort für `bezugsgroesse`, den erklärenden Block. Der Satz hier
	 * war die Nachbarstelle, an die niemand gedacht hat. Als eigenes Feld lässt
	 * er sich in `karteMitReglement` mit einer Zuweisung übernehmen, statt über
	 * seine Position im Feld gesucht zu werden.
	 */
	bezugsgroessensatz: string | null;
	/**
	 * Der Weg, wenn an der Versammlung eine Zustimmung fehlt (ab Fassung
	 * 2026-10-29, nur Einstimmigkeit; `Ergebnisknoten.einstimmigkeitsweg`).
	 * Ein eigenes Feld aus demselben Grund wie `bezugsgroessensatz`: Unter einer
	 * Reglementsregel ohne Einstimmigkeit gilt er nicht (Codeprüfung
	 * 22.10.2026, Befund 3).
	 */
	einstimmigkeitsweg: string | null;
	/** Der Weg des Knotens ohne die Lesart, wo sie einen eigenen trägt (`Ergebnisknoten.einstimmigkeitswegDesKnotens`). */
	einstimmigkeitswegDesKnotens?: string | null;
	/**
	 * Die Wertquotenbasis in einem Satz — aus demselben Grund ein eigenes Feld.
	 *
	 * Der Code-Review vom 06.09.2026 fand ihn als Nachbarstelle: Der
	 * Kopfbasis-Satz war da bereits übernommen, dieser stand eine Zeile tiefer
	 * und behauptete weiter ein Quotenmehr über alle Quoten, während die
	 * angewandte Reglementsregel gar keine Quotenschranke kennt.
	 */
	quotenwirkungssatz: string | null;
	/** Steht nur da, wo die Bezugsgrösse vom Regelfall abweicht. */
	bezugsgroesse: string | null;
	zahlenbeispiel: string | null;
	wortlautHinweis: string | null;
	reglementsvorbehalt: string;
	/**
	 * Der Kasten gegliedert, ab Fassung 2026-12-20 (`KASTEN_GEGLIEDERT_AB`); `reglementsvorbehalt` ist dann sein Text
	 * in einem Stück. Wer ihn ändert, setzt beide zusammen und rechnet den Text mit `kastenText` (in `reglement.ts`:
	 * `kastenFelder`, `kastenAusText`).
	 */
	reglementskasten?: Reglementskasten;
	/** Der Rechtssatz des Knotens zur Reglementsbestimmung, wo er einen hat (ab 2026-10-15). */
	reglementsrecht?: string;
	/** Sein Anfang, den der Kasten an `vereinbart` ab 2026-12-03 vor das Tun stellt (`Ergebnisknoten`). */
	reglementskern?: string;
	/** Was gilt, kurz, offen im gegliederten Kasten ab 2026-12-20 (`Ergebnisknoten`). */
	reglementskurz?: string;
	/** Wo lange Hinweise in Absätze brechen, ab 2026-12-20 (`Ergebnisknoten`, `inAbsaetzen`). */
	hinweisabsaetze?: Ergebnisknoten['hinweisabsaetze'];
	/** Gesperrt nach der strengeren Lesart der Lehre, nicht als zwingendes Recht (`SPERRE_NACH_LEHRE`). */
	sperreNachLehre?: true;
	gemischteGeschaefte: string | null;
	hinweise: string[];
	/**
	 * Was unter einer angewandten Regel aus einzelnen Hinweisen wird, aus dem
	 * Knoten durchgereicht. Die Karte zeigt das Feld nicht; es liest allein
	 * `karteMitReglement`.
	 */
	hinweiseUnterRegel: HinweisUnterRegel[];
	/**
	 * Der Abschnitt «Zum gesetzlichen Erfordernis», nur unter einer
	 * angewandten Regel gesetzt (Produktentscheid 29.09.2026).
	 *
	 * **Warum ein eigener Abschnitt.** Bis dahin ersetzte `karteMitReglement`
	 * Formel und Bezugsgrösse, liess aber Begründung und Hinweise stehen, und
	 * die erklärten weiter das Gesetz. An der Ausschlussklage stand unter einer
	 * Klausel der Anwesenden so «folgt der strengeren Wortlaut-Lesart, genügt
	 * beiden» und «fünf Ja, unabhängig davon, wie viele erschienen sind»
	 * (Laienprüfung 29.09.2026, C1). Gestrichen wird die Erklärung nicht: Wer
	 * wissen will, was ohne die Bestimmung gälte, findet sie hier.
	 */
	zumGesetz: { einleitung: string; begruendung: string; hinweise: string[] } | null;
	beispiele: string[];
	empfehlung: string | null;
	betroffeneErlaeuterung: string | null;
	/**
	 * Wie die Zustimmung der Betroffenen erteilt wird, wo eine nötig ist;
	 * `null`, wo keine Zustimmung verlangt ist (25.09.2026).
	 *
	 * **Die Karte muss dieselbe Form nennen wie der Leinwandsatz.** Der
	 * Schlusssatz unter der Betroffenen-Erläuterung unterscheidet die beiden
	 * Formen: Bei den Nutzungsrechten gehört die Zustimmung zur Annahme, bei
	 * den Wertquoten kommt sie mit der Abänderungsurkunde. Die Zuordnung
	 * stammt aus `betroffenenzustimmungVonKnoten`, derselben Stelle wie die
	 * Rechnung.
	 */
	betroffenenzustimmung: Betroffenenzustimmung | null;
	/** Wahr, solange die Fassung nicht juristisch gegengelesen ist. */
	ohneJuristischeFreigabe: boolean;
	freigabevermerk: string;
}

/**
 * Was eine Gemeinschaft an einer Karte mit `vereinbart` erfährt (ab Fassung
 * 2026-10-15). Exportiert, weil der Satz unter einer angewandten Regel
 * (`karteMitReglement`) dieselbe Bedingung nennt.
 *
 * **Ohne «sonst gilt das Gesetz»** (Fachprüfung nach dem Bau, A3): Ob eine
 * mit weniger beschlossene Bestimmung trotzdem gilt, steht im Rechtssatz der
 * Karte; BGE 144 III 510 trägt nur die Klarheit.
 */
export function vereinbartBedingung(rechtsgrundlage: string): string {
	/*
	 * **«Aller», nicht nur der Anwesenden, und die Norm der Karte**
	 * (Fachprüfung Runde 2, 07.10.2026, B1; Codeprüfung: Art. 648 Abs. 2 trägt
	 * nur Zweckbestimmung und Verkauf). Art. 712g Abs. 2 verlangt den
	 * «einstimmigen Beschluss aller Stockwerkeigentümer» (Rz. 197 ad
	 * Art. 712m). Und «rechtmässig» statt «gilt»: Ob eine mit weniger
	 * beschlossene Bestimmung trotzdem Bestand hat, ist eine zweite Frage, die
	 * der Rechtssatz der Karte beantwortet (Laien- und Fachprüfung Runde 2, B1
	 * und B2).
	 */
	const norm = rechtsgrundlage.includes('Art. 648') ? 'Art. 648 Abs. 2' : 'Art. 712g Abs. 2';
	return (
		'Rechtmässig ist eine andere Ordnung hier nur, wenn alle Eigentümer ihr zugestimmt haben, ' +
		`nicht nur die Anwesenden, oder wenn sie im Begründungsakt steht (${norm}); eine unklar ` +
		'gefasste gilt nicht (BGE 144 III 510 E. 2.2.4). Ob eine mit weniger beschlossene trotzdem ' +
		'gilt, sagt der Rechtssatz der Karte.'
	);
}

/**
 * Was die Leitung tut, wenn eine nicht angewandte Bestimmung im Saal eingewendet wird.
 *
 * **Mit Subjekt, nicht «sie»** (Codeprüfung Runde 3, N3): Steht der Rechtssatz
 * davor, zeigte «sie» auf «Erleichterung», «Meinung» oder «Lehre».
 */
export const EINWAND_IM_SAAL =
	'Wird eine abweichende Bestimmung im Saal eingewendet, halten Sie den Einwand im Protokoll fest.';

/**
 * Was die Wahl bewirkt, eine mit weniger beschlossene Bestimmung zu
 * hinterlegen (Laienprüfung Runde 3, 1). An `vereinbart` und am Ausweg, wo
 * der Rechtssatz dieselbe Frage «nicht geklärt» nennt (Codeprüfung Runde 4, M1).
 */
const FOLGE_DER_WAHL =
	'Ob Sie eine mit weniger beschlossene hinterlegen, entscheiden Sie; die Gemeinschaft steht ' +
	'dafür ein. Hinterlegt, zählt dieses Werkzeug nach ihr, und der Beschluss ist angreifbar, ' +
	'wenn sie nicht gilt (siehe den Rechtssatz); nicht hinterlegt, zählt es nach dem Gesetz.';

/**
 * Der Schluss von `FOLGE_DER_WAHL_UNKLAR_AUFHEBEN`, `…_NOTWENDIG` (mit `…_GESUCH` und `…_GESUCH_ALLEIN`) und
 * `FOLGE_DER_WAHL_NUR_MILDER` (Schritt 7, B; Pendenzen S4-1, S6-1): Ein Gesuch vom letzten Tag der Frist wahrt sie und
 * kommt erst später an, deshalb die Wochen danach. Bis dahin hing der Teil mit Strichpunkt am Satz davor und sagte nur
 * «erst nach Ablauf der Anfechtungsfrist». In einem Satz wären es 185 Zeichen (`check:texte`, Schranke 180); geteilt wie
 * `JE_EINHEIT_OHNE_WEG_WEBSITE` der Fassung 2026-12-18. Kerntext, gilt für alle Fassungen. `FOLGE_DER_WAHL_UNKLAR`
 * (Fassungen 2026-12-03 und 2026-12-04) gehört nicht zum Auftrag und bleibt.
 */
const SONST_WARTEN =
	'Sonst vollziehen Sie Beschlüsse, die nur sie erreichen, erst, wenn die Anfechtungsfrist für alle abgelaufen ist. ' +
	'Warten Sie danach noch einige Wochen, ob Post der Schlichtungsbehörde kommt.';

/**
 * Dieselbe Wahl ab Fassung 2026-11-11, an `vereinbart` (Auftrag E2): auch für
 * eine Bestimmung, deren Einführung sich nicht feststellen lässt (R9-L-3:
 * `k-baulich-notwendig` sagte nicht, wonach dann gezählt wird), und mit dem
 * sichereren Weg je Richtung (R6-F-2: Der Kasten sagte «entscheiden Sie», die
 * Website «halten Sie sie ein»). Eine strengere, die nicht gilt, lässt einen
 * Antrag scheitern, der sich neu stellen lässt; eine mildere, die nicht gilt,
 * trägt einen Beschluss, der aufgehoben werden kann (Entwurf der Prüfrunde 7,
 * Satz 1). Nicht an `nur_mildern`: Dort wendet Votum keine strengere an.
 */
const FOLGE_DER_WAHL_UNKLAR =
	'Ob Sie eine Bestimmung hinterlegen, der nicht alle Eigentümer zugestimmt haben, oder eine, deren ' +
	'Einführung sich nicht feststellen lässt, entscheiden Sie; ein Beschluss nach ihr kann dann ' +
	'angefochten werden. Nicht hinterlegt, zählt dieses Werkzeug nach dem Gesetz. Sicherer ist, eine ' +
	'strengere zu hinterlegen: Verfehlt ein Antrag sie, wird nichts vollzogen, das sich später als ' +
	'ungültig erweisen könnte; wer meint, sie gelte nicht, kann die Ablehnung anfechten. Eine mildere ' +
	'hinterlegen Sie besser nicht; sonst vollziehen Sie Beschlüsse, die nur sie erreichen, erst nach ' +
	'Ablauf der Anfechtungsfrist.';

/**
 * Dieselbe Wahl ab Fassung 2026-12-05 (`kastenResteAb`), mit dem, was die Anfechtung einer Ablehnung bringt
 * (Fachfrage B2B-F-2-2, wie F-1-1): Das Gericht hebt sie nur auf (Rz. 234, 235 ad Art. 712m); wer das nicht weiss,
 * klagt und steht ohne Beschluss da. Wortlaut wie die Website (`strengerUnklar`).
 * Runde 1 (Laienprüfung B2B-R1-L-8): «hebt die Ablehnung» statt «hebt sie», das sich auf die Bestimmung beziehen liess.
 */
export const FOLGE_DER_WAHL_UNKLAR_AUFHEBEN =
	'Ob Sie eine Bestimmung hinterlegen, der nicht alle Eigentümer zugestimmt haben, oder eine, deren ' +
	'Einführung sich nicht feststellen lässt, entscheiden Sie. Ein Beschluss nach ihr kann dann ' +
	'angefochten werden. Nicht hinterlegt, zählt dieses Werkzeug nach dem Gesetz. Sicherer ist, eine ' +
	'strengere zu hinterlegen: Verfehlt ein Antrag sie, wird nichts vollzogen, das sich später als ' +
	'ungültig erweisen könnte. Wer meint, sie gelte nicht, kann die Ablehnung anfechten; das Gericht hebt ' +
	'die Ablehnung dann nur auf, angenommen ist der Antrag erst mit einem neuen Beschluss. Eine mildere ' +
	'hinterlegen Sie besser nicht. ' +
	// Schritt 7, B (S4-1, S6-1): die Wochen nach der Frist, als eigener Satz (`SONST_WARTEN`).
	SONST_WARTEN;

/**
 * Dieselbe Wahl an der notwendigen Massnahme ab 2026-12-05 (Fachprüfung B2B-R1-F-1): Dort trägt «hebt nur auf» nicht,
 * denn jeder Eigentümer kann verlangen, dass das Gericht die notwendigen Arbeiten anordnet, auch gegen eine geltende
 * strengere Bestimmung (ZGB Art. 647 Abs. 2 Ziff. 1; Rz. 235a ad Art. 712m nennt den Fall; Rz. 36 ad Art. 712g).
 * Runde 2 (Laien B2B-R2-L-3): «beim Gericht». Runde 3 (Fach R3-F-4, Laien R3-L-4): Rz. 235a setzt die Anordnung über
 * die Anfechtung durch, die eigene Klage nach Rz. 101, 103 ad Art. 712a ist subsidiär; ob sie nach der Frist geht,
 * steht nicht im Bestand, daher der sichere Monat. Runde 4 (R4-F-2): sicher ist der Weg über die Anfechtung, nicht nur
 * der Zeitpunkt; Wortlaut der Fachprüfung.
 */
export const FOLGE_DER_WAHL_UNKLAR_NOTWENDIG =
	'Ob Sie eine Bestimmung hinterlegen, der nicht alle Eigentümer zugestimmt haben, oder eine, deren ' +
	'Einführung sich nicht feststellen lässt, entscheiden Sie. Ein Beschluss nach ihr kann dann ' +
	'angefochten werden. Nicht hinterlegt, zählt dieses Werkzeug nach dem Gesetz. Sicherer ist, eine ' +
	'strengere zu hinterlegen: Verfehlt ein Antrag sie, wird nichts vollzogen, das sich später als ' +
	'ungültig erweisen könnte. Wer meint, sie gelte nicht, kann die Ablehnung anfechten. Zudem kann jeder ' +
	'Eigentümer beim Gericht verlangen, dass es die notwendigen Arbeiten anordnet, auch wenn die Bestimmung gilt (ZGB ' +
	'Art. 647 Abs. 2 Ziff. 1; Rz. 235a ad Art. 712m). Ob das nach einem Monat noch geht, ist nicht geklärt. Sicher ' +
	'ist, innert eines Monats nach der Ablehnung die Ablehnung anzufechten und dabei zu verlangen, dass das Gericht ' +
	'die Arbeiten anordnet. Eine mildere ' +
	'hinterlegen Sie besser nicht. ' +
	// Schritt 7, B (S4-1, S6-1): die Wochen nach der Frist, als eigener Satz (`SONST_WARTEN`).
	SONST_WARTEN;

/**
 * Dieselbe Wahl an der notwendigen Massnahme ab 2026-12-07 (`handUndAusstandAb`; Fachfrage C2-F-5-1, mittel, und
 * C2-F-5-2, Laien B2B-R4-L-3): Die Anordnung geht im summarischen Verfahren ohne Schlichtung an das Gericht am Ort der
 * Liegenschaft (ZPO Art. 29 Abs. 1 Bst. b, 198 Bst. a, 249 Bst. d Ziff. 1; Rz. 101 und 103 ad Art. 712a), die
 * Anfechtung mit Schlichtung; beides lässt sich nach ZPO Art. 90 nicht in einer Klage verbinden. Sicher ist deshalb das
 * Gesuch innert eines Monats, die Anfechtung daneben in einem eigenen Verfahren. Das Gesuch nennt die Arbeiten genau
 * (Rz. 101 ad Art. 712a).
 */
export const FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH = FOLGE_DER_WAHL_UNKLAR_NOTWENDIG.replace(
	'Zudem kann jeder Eigentümer beim Gericht verlangen, dass es die notwendigen Arbeiten anordnet, auch wenn die ' +
		'Bestimmung gilt (ZGB Art. 647 Abs. 2 Ziff. 1; Rz. 235a ad Art. 712m). Ob das nach einem Monat noch geht, ist ' +
		'nicht geklärt. Sicher ist, innert eines Monats nach der Ablehnung die Ablehnung anzufechten und dabei zu ' +
		'verlangen, dass das Gericht die Arbeiten anordnet.',
	'Zudem kann jeder Eigentümer verlangen, dass das Gericht die notwendigen Arbeiten anordnet, auch wenn die ' +
		'Bestimmung gilt (ZGB Art. 647 Abs. 2 Ziff. 1; Rz. 235a ad Art. 712m). Das Gesuch geht direkt an ' +
		'das Gericht am Ort der Liegenschaft, ohne Schlichtung, und nennt die nötigen Arbeiten genau (ZPO Art. 29 ' +
		'Abs. 1 Bst. b, 198 Bst. a, 249 Bst. d Ziff. 1; Rz. 101 und 103 ad Art. 712a). Ob das nach einem Monat noch ' +
		'geht, ist nicht geklärt. Sicher ist, das Gesuch innert eines Monats nach der Ablehnung einzureichen. Wer zudem ' +
		'die Ablehnung anfechten will, weil die Bestimmung nicht gelte, tut das in derselben Frist. Das ist ein eigenes ' +
		'Verfahren, in der Regel zuerst mit einem Gesuch an die Schlichtungsbehörde.'
);
if (FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH === FOLGE_DER_WAHL_UNKLAR_NOTWENDIG) {
	throw new Error('FOLGE_DER_WAHL_UNKLAR_NOTWENDIG trägt den Satz zum Gerichtsweg nicht mehr.');
}

/** Was ab 2026-12-09 an beiden Kästen der notwendigen Massnahme hinter der Frist des Gesuchs steht (Block c3b). */
export const GESUCH_GENUEGT =
	// Fachfrage C3B-F-1-1 (Laien C2-R5-L-2): Der individuelle Anspruch geht der Beschlussfassung vor (Rz. 124 ad
	// Art. 712a); hinter der Frist, damit der Satz das Gesuch nicht von ihr trennt.
	'Geht es nur um die Arbeiten, genügt das Gesuch; eine eigene Anfechtung der Ablehnung braucht es dafür nicht ' +
	'(Rz. 124 ad Art. 712a). ' +
	// C3B-F-1-2 (Laien C2-L-19): Die Offerte zeigt den Umfang, die Notwendigkeit zeigt der Bericht; im summarischen
	// Verfahren zählen vor allem Urkunden (ZPO Art. 254 Abs. 1).
	// Runde 1 (Fach C3B-R1-F-3): was «genau» heisst.
	'«Genau» heisst: welche Arbeiten an welchem Bauteil. ' +
	'Legen Sie eine Offerte bei und wenn möglich den Bericht einer Fachperson, dass die Arbeiten nötig sind. Das ' +
	'Gericht entscheidet hier vor allem nach Schriftstücken (ZPO Art. 254 Abs. 1).';
/** Der Rat dazu, hinter dem Satz zu zwei Verfahren (Fachfrage C3B-F-1-3, Laien C2-L-19). */
// Runde 1 (Laien C3B-L-8): bei wem.
export const GESUCH_RAT =
	// Runde 2 (Fach C3B-R2-F-3): «nebeneinander», weil die Frist der Anfechtung für Abwesende später beginnt.
	'Für das Gesuch lohnt sich der Rat einer Anwältin oder eines Anwalts, für zwei Verfahren nebeneinander erst recht.';

/** Dieselbe Wahl ab 2026-12-09 (`resteC2Ab`): das Gesuch allein und was hineingehört (Fachfrage C3B-F-1). */
export const FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH_ALLEIN = ((alt: string): string => {
	const frist = 'Sicher ist, das Gesuch innert eines Monats nach der Ablehnung einzureichen. ';
	const schluss = 'in der Regel zuerst mit einem Gesuch an die Schlichtungsbehörde.';
	if (alt.split(frist).length !== 2 || alt.split(schluss).length !== 2) {
		throw new Error('FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH ist anders gebaut.');
	}
	// Runde 1 (Laien C3B-L-5): der sichere Beginn auch für Abwesende, die den Beginn der Anfechtung sonst übertragen.
	// Runde 2 (Laien C3B-R2-L-4): «ab der Versammlung», nicht «nach der Ablehnung».
	// Codeprüfung c3b (Rand): Der Kasten spricht die Leitung an; der abwesende Eigentümer in der dritten Person.
	// Codeprüfung c3b, N1: wer das Protokoll spät erhält, wie unter einer Regel (C3B-R3-F-3).
	const fristFuerAlle =
		'Sicher ist, das Gesuch innert eines Monats ab der Versammlung einzureichen, auch für Eigentümer, die dort ' +
		// Codeprüfung c3b, Durchgang 2, B1: auch hier die dritte Person.
		'fehlten. Ist der Monat vorbei, etwa weil das Protokoll spät kam, reicht er es trotzdem ein. ';
	// Runde 2 (Fach C3B-R2-F-3): «in derselben Frist» übertrug den Beginn des Gesuchs auf die Anfechtung, deren Frist
	// für Abwesende mit dem Protokoll beginnt (Rz. 230 ad Art. 712m).
	const derselben = 'tut das in derselben Frist.';
	if (alt.split(derselben).length !== 2) throw new Error('FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH ist anders gebaut.');
	return alt
		.replace(frist, `${fristFuerAlle}${GESUCH_GENUEGT} `)
		.replace(derselben, 'tut das innert eines Monats, als Abwesender ohne Vertretung in der Regel ab Erhalt des Protokolls.')
		.replace(schluss, `${schluss} ${GESUCH_RAT}`);
})(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH);

/**
 * Dieselbe Wahl an einer Karte mit Zustimmung aller, ab Fassung 2026-12-03 (Nr 133, Laienprüfung NR133-L-8):
 * Dort kann eine Bestimmung nur weniger verlangen als das Gesetz; «Sicherer ist, eine strengere zu
 * hinterlegen» führte ins Leere.
 */
export const FOLGE_DER_WAHL_NUR_MILDER =
	'Hier kann eine Bestimmung nur weniger verlangen als das Gesetz. Ob Sie eine hinterlegen, die nicht ' +
	'nachweislich alle Eigentümer angenommen haben, entscheiden Sie; ein Beschluss nach ihr kann dann ' +
	'angefochten werden. Nicht hinterlegt, zählt dieses Werkzeug nach dem Gesetz. ' +
	'Sicherer ist, eine solche nicht zu hinterlegen. ' +
	// Schritt 7, B (S4-1, S6-1), wie oben.
	SONST_WARTEN;

/** An der notwendigen Massnahme dazu (Fachprüfung E2, F-6, eine Folgerung aus Art. 647 Abs. 2 Ziff. 1). */
const HINTERLEGEN_NOTWENDIG =
	'Bei einer notwendigen Massnahme hält eine Ablehnung aber den Unterhalt auf; hinterlegen Sie hier ' +
	'eine strengere nur, wenn ihre Einführung feststeht.';

/**
 * Dahinter ab 2026-12-04 (`vollzugKlarAb`): was mit dem Ergebnis geschieht, wenn die Leitung eine strengere kennt
 * und nicht hinterlegt hat (Laienprüfung NR133-R3-L-3: Votum zeigte «angenommen», und sie vergab sofort, während die
 * Website bis nach der Frist warten lässt). Wortlaut der Fachfrage B2A-F-5: «was eilt» nur für das, was den Schaden
 * abwendet, nicht für den ganzen Beschluss (Rz. 104 ad Art. 712a: Notmassnahme statt Gesamtsanierung).
 */
const NICHT_HINTERLEGT_NOTWENDIG =
	'Haben Sie eine strengere nicht hinterlegt, weil ihre Einführung nicht feststeht, sagen Sie vor der Abstimmung ' +
	'an, dass nach dem Gesetz gezählt wird. Halten Sie im Protokoll fest, ob der Antrag sie erreicht hätte. ' +
	// Runde 1 (Fach B2A-R1-F-1): wie die Website nur, was den Schaden abwendet; «was eilt» gab die ganze Sanierung
	// frei. L-6: die Frist hier selbst, der Abschnitt nur für die Wartezeit, weil sein Titel nicht zum Fall passt.
	'Verfehlt ein angenommener Antrag sie, lassen Sie vor Ablauf der Anfechtungsfrist nur ausführen, was einen bis ' +
	'dahin drohenden Schaden abwendet, etwa eine Notabdeckung. Den Rest vollziehen Sie erst nach Ablauf der Frist. ' +
	'Sie beträgt einen Monat, für Abwesende ohne Vertretung in der Regel ab Erhalt des Protokolls. Wie lange Sie danach ' +
	'noch warten, steht im Abschnitt «Wird im Saal eine Bestimmung eingewendet».';

/**
 * Dahinter ab 2026-12-05 (`kastenResteAb`): wie die Leitung die Unsicherheit beendet (Laienprüfung B2A-R1-L-7: An
 * dieser Karte stand der Weg nur unter einer Regel oder auf der Website an zwei anderen Karten). Wortlaut der Fachfrage
 * B2B-F-6-1: die Zustimmung aller nach Art. 712g Abs. 2, mit Nutzniesser und Wohnberechtigtem, weil sie bei
 * einstimmigen Beschlüssen nach Art. 712g Abs. 2 mitstimmen (Rz. 45 ad Art. 712o, Rz. 223a ad Art. 712m); die
 * Zustellung wie `EINFUEHRUNG_NOCH_ANFECHTBAR_ALLE` (`reglement.ts`), die Frist je Person (Rz. 230a ad Art. 712m).
 * Runde 1: der Bezug «ob Ihre Regel gilt», der Wortlaut im Antrag, wem zugestellt wird, wenn unbekannt ist, wer
 * fehlte, und was die Zustellung bringt (Laienprüfung B2B-R1-L-5, L-6); Zustimmung aller heilt nur die Einführung
 * (Fachprüfung B2B-R1-F-5); das nicht abgeholte Einschreiben (Laien L-10, Fach F-7: wann es als erhalten gilt, ist
 * offen, deshalb der zweite Weg und der spätere Tag).
 * Runde 2: «hinterlegen» nach der Zustimmung aller (Laien B2B-R2-L-6); das nicht abgeholte Einschreiben mit belegtem
 * Tag statt «vom späteren Tag» (Laien R2-L-2, Fach R2-F-4: ZPO Art. 138 Abs. 3 Bst. a greift beim unangekündigten nicht).
 */
export const UNSICHERHEIT_BEENDEN_NOTWENDIG =
	'Die Unsicherheit, ob Ihre Regel gilt, beenden Sie, wenn alle Eigentümer der Regel oder ihrer Aufhebung zustimmen. ' +
	'Am sichersten unterschreiben alle denselben Antrag mit ihrem Wortlaut. Hat jemand an einer Einheit eine ' +
	'Nutzniessung oder ein Wohnrecht, braucht es auch seine Unterschrift. Stimmen alle der Regel zu, kommt es nicht mehr ' +
	'darauf an, wie sie eingeführt wurde, und Sie können sie hinterlegen; ob ein Reglement hier verschärfen darf, ' +
	'bleibt wie oben. Lässt sich nicht ' +
	'belegen, dass ein damals Abwesender das Protokoll der Einführung erhalten hat, stellen Sie es nachweisbar zu. Es ' +
	'geht an den heutigen Eigentümer seiner Einheit, an jeden, wenn sie mehreren gehört, und an einen Nutzniesser oder ' +
	'Wohnberechtigten; das zeigt der Grundbuchauszug. Wissen Sie nicht, wer damals fehlte, stellen Sie es allen ' +
	'heutigen Eigentümern, Nutzniessern und Wohnberechtigten zu. Holt jemand ein Einschreiben nicht ab, stellen Sie es ' +
	'noch einmal so zu, dass der Tag belegt ist, etwa gegen Quittung, und rechnen ab diesem Tag. Einen Monat, nachdem der ' +
	'Letzte es erhalten hat, kann die Einführung in der Regel nicht mehr angefochten werden. Ob die Regel gilt, ist ' +
	'damit nicht geklärt, und Sie zählen weiter nach dem Gesetz.';

/**
 * Derselbe Weg ab 2026-12-09 (`resteC2Ab`) mit dem Vorbehalt des Reglements (Fachfrage C2-F-4-2, C3B-F-5 (i)): Die
 * Zustimmung aller zur Regel oder ihrer Aufhebung ist ein Beschluss nach Art. 712g Abs. 2 (Rz. 8 ad Art. 712m), keine
 * Vereinbarung; ein Ausschluss des schriftlichen Beschlusses im Reglement trifft ihn deshalb (Rz. 127 ad Art. 712m).
 */
export const UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT = ((alt: string): string => {
	const satz = 'Am sichersten unterschreiben alle denselben Antrag mit ihrem Wortlaut.';
	// Codeprüfung c3b, N4: auch die zweite Ersetzung zählt.
	const unterschrift = 'braucht es auch seine Unterschrift.';
	if (alt.split(satz).length !== 2 || alt.split(unterschrift).length !== 2) {
		throw new Error('UNSICHERHEIT_BEENDEN_NOTWENDIG ist anders gebaut.');
	}
	return alt.replace(
		satz,
		'Am sichersten unterschreiben alle denselben Antrag mit ihrem Wortlaut. Schliesst Ihr Reglement schriftliche ' +
			'Beschlüsse aus, stimmen alle an einer Versammlung zu, an der alle da oder vertreten sind (Rz. 127 ad Art. 712m).'
	).replace(
		// Runde 1 (Fach C3B-R1-F-4, Laien C3B-L-6): «Zustimmung», weil der Weg über die Versammlung keine Unterschrift
		// kennt, und der Grund, weil die Zweckbestimmung es anders sagt (Rz. 45 gegen Rz. 46 ad Art. 712o).
		unterschrift,
		// Runde 2 (Fach C3B-R2-F-5): Rz. 45 nennt eine Gegenmeinung.
		'braucht es auch seine Zustimmung. Bei einer solchen Regel stimmt er nach herrschender Lehre mit (Rz. 45 ad ' +
			'Art. 712o).'
	);
})(UNSICHERHEIT_BEENDEN_NOTWENDIG);

/**
 * Derselbe Weg ab 2026-12-12 (`resteC3b4Ab`; Laien C3B-L-7, C3B-R2-L-7; Fachfragen C3B4-F-3): Er versprach ein Ende und
 * nahm es zweimal zurück, und «bleibt wie oben» zeigte auf keinen Satz. Jetzt die Abstufung (C3B4-F-3-2: trägt, weil
 * offen ist, ob eine mit weniger eingeführte Regel nichtig oder anfechtbar ist; BGE 143 III 537 E. 4.2.4, Rz. 206 f.
 * ad Art. 712m), der Grund für die Zustellung (F-3-3, Rz. 230 ad Art. 712m) und die Einheit mehrerer am Blatt (F-3-1,
 * Rz. 22 ad Art. 712o; an der Versammlung genügt eine Person, Rz. 18a, 19).
 */
export const UNSICHERHEIT_BEENDEN_NOTWENDIG_C3B4 = ersetzeJeEinmal(
	'UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT',
	UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT,
	[
		[
			'Die Unsicherheit, ob Ihre Regel gilt, beenden Sie, wenn alle Eigentümer der Regel oder ihrer Aufhebung zustimmen.',
			'Ganz beenden lässt sich die Unsicherheit über die Einführung Ihrer Regel nur, wenn alle Eigentümer der Regel ' +
				'oder ihrer Aufhebung zustimmen.'
		],
		[
			'Bei einer solchen Regel stimmt er nach herrschender Lehre mit (Rz. 45 ad Art. 712o).',
			'Bei einer solchen Regel stimmt er nach herrschender Lehre mit (Rz. 45 ad Art. 712o). Gehört eine Einheit ' +
				'mehreren, unterschreiben alle den Antrag oder einer mit schriftlicher Vollmacht der übrigen, die diesen ' +
				'Antrag nennt (Rz. 22 ad Art. 712o). An der Versammlung stimmt für die Einheit eine Person; sicher ist es, ' +
				'wenn die übrigen ihr eine schriftliche Vollmacht geben.'
		],
		[
			'und Sie können sie hinterlegen; ob ein Reglement hier verschärfen darf, bleibt wie oben. Lässt sich nicht',
			// Runde 1 (Laien C3B4-L-7): wonach danach gezählt wird.
			// Codeprüfung c3b4, C-8: die Ausnahme sagt der Kasten oben schon («Dieses Werkzeug wendet sie dann an …»).
			'und Sie können sie hinterlegen, damit Votum nach ihr zählt. Ob ein ' +
				// Runde 2 (Fach C3B4-R2-F-4): auch eine mildere Regel ist umstritten, nicht nur das Verschärfen.
				'Reglement hier überhaupt vom Gesetz abweichen darf, ' +
				'klärt auch das nicht; das ' +
				'ist der Streit am Anfang dieses Abschnitts. Stimmen nicht alle zu, verkleinern Sie die Unsicherheit nur. ' +
				'Lässt sich nicht'
		],
		[
			'Einen Monat, nachdem der Letzte es erhalten hat, kann die Einführung in der Regel nicht mehr angefochten ' +
				'werden. Ob die Regel gilt, ist damit nicht geklärt, und Sie zählen weiter nach dem Gesetz.',
			'Mit der Zustellung beginnt für jeden die Frist von einem Monat, die Einführung anzufechten (Rz. 230 ad ' +
				'Art. 712m). Ist sie für den Letzten abgelaufen, kann die Einführung in der Regel nicht mehr angefochten ' +
				'werden. Ob die Regel dann gilt, ist nicht geklärt (dazu weiter unten); zählen Sie deshalb weiter nach dem ' +
				// Runde 1 (Laien C3B4-L-7): was die Zustellung bringt (C3B4-F-3-2: nichtig oder anfechtbar ist offen).
				'Gesetz. Ist eine so eingeführte Regel nur anfechtbar, gilt sie danach; ist sie nichtig, nützt die ' +
				'Zustellung nichts.'
		]
	]
);

/**
 * Wo die Leitung Begründungsakt und alte Protokolle bekommt, ab 2026-12-05 im Kasten ohne Regel (Laienprüfung
 * NR133-L-10: Bei einem Reglement von 1979 fehlte beides, und die Zeit bis zur Einladung ist kurz). Wortlaut der
 * Fachfrage B2B-F-3-1: zuerst die Bewirtschaftung, die das Verwaltungsdossier führt und die Protokolle aufbewahrt
 * (Rz. 154 ad Art. 712q; ZGB Art. 712n Abs. 2, Rz. 140, 144 ad Art. 712n), dann das Grundbuchamt (ZGB Art. 970,
 * GBV Art. 28). «einige Wochen» ist Erfahrung, kein Beleg (B2B-F-3-3).
 * Runde 1: «oder eine Änderung» und dass die Anmerkung eine spätere Änderung nicht zeigt (Fachprüfung B2B-R1-F-2;
 * Rz. 143a, 172 ad Art. 712g); beide gleichzeitig fragen, nicht nacheinander (Laienprüfung B2B-R1-L-9).
 */
export const HERKUNFT_FINDEN =
	'Begründungsakt, Reglement und alte Protokolle hat oft die Bewirtschaftung, nach einem Wechsel auch die frühere. ' +
	'Den Begründungsakt und ein im Grundbuch angemerktes Reglement erhalten Sie als Eigentümer auch beim Grundbuchamt. ' +
	'Dort liegt oft auch das Protokoll, mit dem das Reglement oder eine Änderung angenommen wurde. Ob es seither geändert wurde, ' +
	'zeigt die Anmerkung nicht; vergleichen Sie die Fassung dort mit der heute geltenden (SVIT-Kommentar Rz. 172 ad ' +
	'Art. 712g). Fragen Sie beide früh und nicht nacheinander; eine Auskunft des Grundbuchamts kann einige Wochen ' +
	'dauern.';

/**
 * Derselbe Satz ab 2026-12-09 (`resteC2Ab`; Laien C2-L-16, Fachfrage C3B-F-7): «angemerkt» erklärt, wer «beide» sind
 * und wann, und welche Fassung gilt, wenn das Reglement beim Grundbuchamt abweicht. Nur das Reglement: Für den
 * Begründungsakt gilt anderes (Rz. 58a ad Art. 712d); «wirksam», nicht «gültig» (C3B-F-7-2). Die Anmerkung wirkt auch
 * gegenüber Erwerbern nicht (Art. 649a Abs. 1; Rz. 172 ad Art. 712g; C3B-F-7-1).
 */
export const HERKUNFT_FINDEN_ABWEICHUNG =
	'Begründungsakt, Reglement und alte Protokolle hat oft die Bewirtschaftung, nach einem Wechsel auch die frühere. ' +
	'Den Begründungsakt und ein im Grundbuch angemerktes, also dort vermerktes Reglement erhalten Sie als Eigentümer ' +
	'auch beim Grundbuchamt. Dort liegt oft auch das Protokoll, mit dem das Reglement oder eine Änderung angenommen ' +
	'wurde. Ob es seither geändert wurde, zeigt die Anmerkung nicht; vergleichen Sie die Fassung dort mit der heute ' +
	'geltenden (SVIT-Kommentar Rz. 172 ad Art. 712g). Weicht das Reglement dort ab, suchen Sie die Protokolle der ' +
	'Änderungen. Es gilt die zuletzt wirksam beschlossene Fassung, auch wenn sie nicht angemerkt ist. Fragen Sie ' +
	'Bewirtschaftung und Grundbuchamt früh, Wochen vor der Einladung, und nicht nacheinander; eine Auskunft des ' +
	'Grundbuchamts kann einige Wochen dauern.';

/**
 * Derselbe Satz ab 2026-12-11 (`resteC3bAb`; Laien C3B-L-14): hinter dem ersten Satz das Einsichtsrecht, im Wortlaut
 * der Website (`HERKUNFT_WEBSITE` in `scripts/quorumsbaum-export.mjs`; Fachfrage C2-F-8-1). Nie «ohne
 * Interessennachweis»: Für die Belege beim Grundbuchamt braucht es nach ZGB Art. 970 Abs. 1 ein glaubhaftes Interesse.
 */
export const HERKUNFT_FINDEN_EINSICHT = ersetzeJeEinmal('HERKUNFT_FINDEN_ABWEICHUNG', HERKUNFT_FINDEN_ABWEICHUNG, [
	[
		'nach einem Wechsel auch die frühere. ',
		// Runde 1 (Fach C3B3-R1-F-5): ein Einsichtsrecht bei der früheren ist nicht im Bestand.
		// Beim Bau (Satzlänge): in zwei Sätzen, je mit ihrem Beleg.
		'nach einem Wechsel auch die frühere. Als Eigentümer dürfen Sie die Protokolle bei der Bewirtschaftung ' +
			'einsehen (SVIT-Kommentar Rz. 126b ad Art. 712n). Ohne Bewirtschaftung bewahrt sie auf, wer den Vorsitz ' +
			'führte (ZGB Art. 712n Abs. 2). '
	]
]);

/**
 * **Die Wartezeit nach der Frist, ein Wortlaut für alle Stellen** (17.11.2026).
 * Geprüft am 15.11.2026 in `EINWAND_VOLLZUG` (`quellen`
 * `pruefung/berichte/2026-11-15-votum-wartezeit-kern-*`); seit dem 17.11.2026
 * auch in `NACH_DER_ANFECHTUNGSFRIST`, dort mit Stillstand und Kostenvorschuss
 * nach der Fachprüfung (`…-antragsmuster-fonds-wartezeit-fach-runde2.md`, F2-2).
 *
 * **Exportiert**, damit `check:texte` jeden
 * Satz misst (`scripts/lib/textform.mjs`, Konstantenform): Die Form liest nur
 * `export const NAME = '…' + '…'`, auch mit Kommentaren dazwischen, und hört am ersten Bezeichner auf
 * (Codeprüfung 17.11.2026, Durchgang 2, N1).
 *
 * **Nach einem Wechsel auch die bisherige** (Block b2b, Laienprüfung B2A-R3-L-1): wie die Kurzform seit
 * 2026-12-04, denn Behörden stellen der bisherigen oft auch nach dem Wechsel zu (Rz. 118 ad Art. 712t). Kerntext
 * für alle Fassungen, bewusste Ausnahme von AD-4 (Entscheid des Auftraggebers 25.11.2026, wie die Kurzform in b2a).
 *
 * **Wen man fragt, wenn eine nicht antwortet** (Block c3b2; Codeprüfung c3a, 7; Fachfrage C3B2-F-2): die
 * Schlichtungsbehörde am Ort und nach der Klagebewilligung das Gericht, wie die Kurzform seit c3a (C3A-F-3-1), und wer
 * die Gemeinschaft in der Schlichtung vertreten hat (ZPO Art. 137; Rz. 117 ad Art. 712t; C3B2-F-2-1). Kerntext für
 * alle Fassungen wie oben. Runde 1 (Laien C3B2-L-1): nach beiden Nachfragen «Ist nichts gekommen, vollziehen Sie»
 * wie die Kurzform, sonst wartete man auch ohne Post der Schlichtungsbehörde die drei Monate ab; «endgültig» wie dort.
 */
export const WARTEZEIT_NACH_DER_FRIST =
	'Warten Sie nach Ablauf der Frist noch ' +
	'einige Wochen. Ein Schlichtungsgesuch vom letzten Tag der Frist ist rechtzeitig, und die ' +
	'Bewirtschaftung erhält es erst mit der Vorladung (ZPO Art. 62 Abs. 1, 143 Abs. 1, 202 Abs. 3). ' +
	'Fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post der Schlichtungsbehörde ' +
	'gekommen ist. Antwortet eine nicht oder nicht sicher, fragen Sie bei der Schlichtungsbehörde am Ort der ' +
	'Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde; die für Miete ist es nicht. Ist nichts ' +
	'gekommen, vollziehen Sie. Ist ein Gesuch ' +
	'eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren endgültig abgeschlossen ist. Scheitert die ' +
	'Schlichtung, erhält, wer das Gesuch gestellt hat, eine Klagebewilligung. Damit kann er noch drei ' +
	'Monate lang klagen (ZPO Art. 209 Abs. 3; SVIT-Kommentar Rz. 231a ad Art. 712m; BGE 140 III 561 ' +
	'E. 2.2.2.4 und 2.3). Diese Frist steht vom 15. Juli bis 15. August still, ebenso eine Woche vor bis ' +
	'eine Woche nach Ostern und vom 18. Dezember bis 2. Januar (ZPO Art. 145 Abs. 1). Fällt der Sommer ' +
	'hinein, dauert sie also gut einen Monat länger. Das Gericht stellt die Klage zudem oft erst zu, ' +
	'nachdem die klagende Person den Kostenvorschuss bezahlt hat (ZPO Art. 98 Abs. 1, 101). Warten Sie ' +
	'diese Zeit und danach noch einige Wochen ab und ' +
	'fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post vom Gericht gekommen ist. ' +
	'Antwortet eine nicht oder nicht sicher, fragen Sie beim Gericht am Ort der Liegenschaft nach. Hat jemand anders ' +
	'die Gemeinschaft in der Schlichtung vertreten, etwa ein Anwalt, fragen Sie auch ihn. Ist nichts gekommen, ' +
	'vollziehen Sie.';

/**
 * Bis wann ein angreifbarer Beschluss nicht vollzogen wird, mit Fristbeginn
 * (Fachprüfung Runde 3, B1): Wer den Monat ab dem Versammlungstag zählt,
 * vollzieht, während die Frist für Abwesende noch läuft (Rz. 230 ad Art. 712m).
 * «Ohne Vertretung» wie Rz. 230 («abwesenden (und nicht vertretenen)») und
 * der Bestand in `auszaehlung.ts`; «erhalten» statt «Zustellung», das
 * Laien als Versand lasen, und der Rat zur nachweisbaren Zustellung aus
 * Rz. 231 (Laien- und Fachprüfung 07.10.2026). Der Satz zur Einführung mit
 * weniger sagte in der Fassung 2026-10-15 nur «für Abwesende»; die
 * Fachprüfung des Website-Abzugs fand, dass Vertretene die Frist damit zu
 * spät rechneten, und die Fassung 2026-10-16 sagt «ohne Vertretung» wie hier.
 *
 * Dahinter die Wartezeit nach der Frist wie an `EINWAND_VOLLZUG`; ohne sie riet
 * die Karte, gleich nach Ablauf zu vollziehen (Pendenz «Wartezeit»; Laien- und
 * Fachprüfung 17.11.2026, drei Runden).
 */
export const NACH_DER_ANFECHTUNGSFRIST =
	'erst nach Ablauf der Anfechtungsfrist von einem Monat; für Abwesende ohne Vertretung ' +
	'beginnt sie in der Regel erst, wenn sie das Protokoll erhalten haben. Stellen Sie es ' +
	'deshalb rasch und nachweisbar zu (SVIT-Kommentar Rz. 230 f. ad Art. 712m). ' +
	WARTEZEIT_NACH_DER_FRIST;

/**
 * Ab welcher Fassung der Kasten «Reglement» sagt, wie die Leitung eine im Saal
 * eingewendete strengere Bestimmung einhält (Auftrag E2; Entscheid 0046, A7;
 * Fachprüfung A4, R6-F-1). Bis dahin: «zählen Sie nach dem Gesetz», auch bei
 * einer klar geltenden, in jeder Hinsicht strengeren Bestimmung, und damit ein
 * anfechtbarer Beschluss (Rz. 100 ad Art. 712n). Ältere Fassungen behalten
 * ihren Wortlaut (AD-4); am Ergebnis ändert die Fassung nichts, denn Votum
 * rechnet weiter nach dem Gesetz, und die Leitung hält «abgelehnt» über den
 * Beschluss von Hand fest.
 */
export const EINWAND_STRENGER_AB = '2026-11-11';

export function einwandStrengerAb(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= EINWAND_STRENGER_AB;
}

/**
 * Warum eine Bestimmung, die die Zustimmung aller verlangt, ausser Betracht
 * bleibt, je Karte (Fachprüfung E2, R2-F-2): an der notwendigen Massnahme nach
 * herrschender Lehre (Rz. 125 ad Art. 712a), an der nützlichen umstritten
 * (Rz. 130 ad Art. 712a, LGVE 2011 I Nr. 10), sonst nur ausnahmsweise
 * (Rz. 196 ad Art. 712m).
 */
export type EinstimmigkeitImSaal = 'notwendig' | 'nuetzlich' | 'allgemein';

/**
 * Ob an diesem Erfordernis der Weg der eingewendeten Bestimmung gilt, und mit
 * welcher Ausnahme: an den Karten mit vereinbarter Ordnung, **in jeder
 * Fassung** (Sicherheitsprüfung E2, Beobachtung; Laienprüfung E2, R3-L-6). Nur
 * dort kann eine Bestimmung des Reglements das Mehr verschärfen; an den
 * übrigen Karten zählt das Mehr der Karte. Maske, Hinweis und Kern lesen
 * dieselbe Lage; der Abschnitt auf der Karte steht zusätzlich erst ab Fassung
 * 2026-11-11 (`einwandStrengerAb`), damit ältere Fassungen ihren Wortlaut
 * behalten. Dort sagt die Karte noch «zählen Sie nach dem Gesetz», und die
 * Leitungsseite weist trotzdem auf den Grund: gewollt, denn im Saal sieht die
 * Leitung die Maske, nicht die Karte, und der Grund ist dort der richtige Weg
 * (Codeprüfung E2, N4). `einstimmigkeit`: Eine Bestimmung, die die Zustimmung aller
 * verlangt, bleibt ausser Betracht, wo Votum sie auch hinterlegt nicht
 * anwendet (nicht fallgenau, nicht an der Einstimmigkeit); `null`, wo sie gilt.
 */
export function einwandLageAm(e: {
	reglementsverhalten?: Reglementsverhalten;
	typ: Ergebnistyp;
	knotenId?: string;
	id?: string;
	fassung?: string;
	/** Am gespeicherten Erfordernis: Ein von der Leitung gesetztes Mehr ist kein Gesetz (Featureprüfung E2, Z1). */
	quelle?: Erfordernisquelle;
	rechtsgrundlage?: string;
}): { einstimmigkeit: EinstimmigkeitImSaal | null } | null {
	// Unter einer angewandten Regel rechnet Votum nicht nach dem Gesetz, und der
	// Satz im Protokoll («nach dem Gesetz hätte …») stimmte nicht (Codeprüfung E2, M1).
	if (e.reglementsverhalten !== 'vereinbart' || (e.typ as string) === 'reglementsmehr') return null;
	// Hat die Leitung das Mehr gesetzt oder übersteuert oder gilt eine Regel, wurde
	// nicht nach dem Gesetz gerechnet; der Protokollsatz «nach dem Gesetz hätte …»
	// stimmte nicht. Gesetzt heisst wie `mehrheitGesetzt` (auszaehlung.ts): gewählt
	// ohne Rechtsgrundlage. Den Fall direkt aus der Liste gewählt, mit der
	// Rechtsgrundlage des Gesetzes, lässt das zu (Codeprüfung E2, Fix-Block M1).
	if (e.quelle === 'reglement' || (e.quelle === 'gewaehlt' && !e.rechtsgrundlage)) return null;
	if (e.typ === 'einstimmigkeit' || regelNurFallgenau(e)) return { einstimmigkeit: null };
	const kennung = e.knotenId ?? e.id;
	return {
		einstimmigkeit:
			kennung === NOTWENDIGE_MASSNAHME_KNOTEN
				? 'notwendig'
				: kennung === 'k-baulich-nuetzlich'
					? 'nuetzlich'
					: 'allgemein'
	};
}

/**
 * Ob an einem Erfordernis mit Zustimmung aller der eigene Abschnitt zum Einwand im Saal gilt
 * (`EINWAND_IM_SAAL_NUR_MILDER`, ab 2026-12-05). Dort kann eine Bestimmung nur weniger verlangen als das Gesetz, und es
 * bleibt beim Gesetz; den Grund «Eingewendete Bestimmung» bietet die Maske dort deshalb nicht an, und der Kern weist ihn
 * ab (Block c2, Pendenz «Aus (b2b)»: die Maske las sich gegenläufig zur Karte). Ältere Fassungen behalten die Maske,
 * wie ihre Karte den allgemeinen Abschnitt behält (AD-4).
 */
export function einwandNurMilderAm(e: { typ: Ergebnistyp; fassung?: string }): boolean {
	return e.typ === 'einstimmigkeit' && kastenResteAb(e.fassung);
}

/** Der Satz zur Zustimmung aller je Karte (`EinstimmigkeitImSaal`). */
export function einstimmigkeitImSaalSatz(art: EinstimmigkeitImSaal): string {
	const grund =
		art === 'notwendig'
			? 'Nach herrschender Lehre darf ein Reglement notwendige Massnahmen nicht der Zustimmung aller ' +
				'unterstellen (SVIT-Kommentar Rz. 125 ad Art. 712a).'
			: art === 'nuetzlich'
				? 'Ob ein Reglement das hier verlangen darf, ist umstritten (SVIT-Kommentar Rz. 130 ad ' +
					'Art. 712a, Rz. 196 ad Art. 712m).'
				: 'Nach dem SVIT-Kommentar soll ein Reglement die Zustimmung aller nur ausnahmsweise ' +
					'verlangen (Rz. 196 ad Art. 712m).';
	return `Verlangt sie die Zustimmung aller, halten Sie sie nicht ein. ${grund} Es gilt dann, was folgt, wenn eines der drei nicht feststeht.`;
}

/** Die Karte der notwendigen baulichen Massnahme, wo der Saal zusätzlich ans Gericht kann. */
export const NOTWENDIGE_MASSNAHME_KNOTEN = 'k-baulich-notwendig';

/**
 * Was die Leitung festhält, wenn der Antrag die eingehaltene Bestimmung
 * verfehlt. Gemeinsam für den Abschnitt auf der Karte und die Maske, damit
 * beide denselben Weg nennen; der Name des Knopfs und des Grundes wie in der
 * Maske (`VON_HAND_TITEL`, `VON_HAND_GRUND_EINWAND`). Die Marke «Notweg» der
 * Maske gilt dem anderen Grund (Laienprüfung E2, L-9).
 */
export const EINWAND_ABGELEHNT_FESTHALTEN =
	'Erreicht der Antrag das Gesetz, aber nicht diese Bestimmung, ist er abgelehnt. Halten Sie das auf ' +
	'der Leitungsseite beim aufgerufenen Traktandum mit «Beschluss von Hand festhalten» fest. Am ' +
	'gemeinsamen Abend steht die Maske dort im Kasten «Notweg und Beschluss von Hand». Wählen Sie ' +
	'dort den Grund «Eingewendete Bestimmung»; die Warnung zum Notweg betrifft Sie dann nicht. Das ' +
	'Protokoll nennt die Bestimmung.';

/**
 * Die drei Bedingungen, je ein Eintrag, für Abschnitt und Maske. Erstens nach
 * Rz. 194 ad Art. 712m (auch die Zählweise, Fachprüfung E2, F-4); zweitens
 * nach `EINGEFUEHRT`, mit dem Grundbuchvermerk (R2-F-3, Rz. 172 ad Art. 712g);
 * drittens «nirgends weniger und an mindestens einer Stelle mehr», auch bei
 * der Bezugsgrösse (R2-F-1; Rz. 181, 186, 191 ad Art. 712m).
 */
export function einwandBedingungen(gegenstand: 'geschaeft' | 'erweiterung'): string[] {
	return [
		// Nr 54 (K5 Gruppe 6): «betrifft klar … und sagt klar» hiess in einem Satz zweimal «klar». Der Sinn
		// bleibt der Massstab von BGE 144 III 510 E. 2.2.4 («sufficientemente chiara»; Rz. 76 ad Art. 712g,
		// Rz. 194 ad Art. 712m): eindeutig einschlägig, nicht beim Namen genannt, und die Zählweise klar
		// festgelegt, nicht bloss genannt («ausdrücklich … nennt» war strenger und lockerer, K5G6-F-2).
		gegenstand === 'erweiterung'
			? 'Sie meint eindeutig auch diese Erweiterung und legt klar fest, wie gezählt wird.'
			: 'Sie betrifft eindeutig dieses Geschäft und legt klar fest, wie gezählt wird.',
		EINGEFUEHRT,
		'Sie ist in jeder Hinsicht strenger als das gesetzliche Mehr oben. Sie verlangt nirgends weniger, ' +
			'weder bei den Köpfen noch bei den Wertquoten noch bei der Zahl, von der aus gezählt wird. An ' +
			'mindestens einer Stelle verlangt sie mehr. Auch eine höhere Zahl kann weniger verlangen: «Zwei ' +
			'Drittel der Anwesenden» zählt keine Wertquoten, «zwei Drittel der abgegebenen Stimmen» keine ' +
			'Enthaltungen.'
	];
}

/** Der Schluss von `EINWAND_VOLLZUG`, eigen exportiert, damit `check:texte` ihn misst (N1). */
export const EINWAND_VOLLZUG_SCHLUSS =
	'Bis dahin vergibt sie nur, was eilt. Sagen Sie ihr das alles schon nach der Versammlung.';

/**
 * Was gilt, wenn ein Antrag nach dem Gesetz angenommen ist und eine
 * eingewendete Bestimmung, die nicht feststeht, nicht erreicht. Gemeinsam für
 * Abschnitt und Maske (Laienprüfung E2, R2-L-1: Im Saal sieht die Leitung nur
 * die Maske). Die Vollzugssperre ist eine Vorsichtsregel, keine Rechtsfolge:
 * Der Beschluss wirkt bis zur Aufhebung, die Aufhebung zurück (Rz. 207, 234
 * ad Art. 712m); das Warten bis zum Abschluss des Verfahrens ist Folgerung
 * (Fachprüfung E2, F-5, R2-F-4); die drei Monate nach der Klagebewilligung
 * Rz. 231a (R3-F-2).
 *
 * **Die Wochen nach der Frist** (15.11.2026) sind eine Vorsichtsregel: Die ZPO
 * belegt den Weg der Zustellung, nicht ihre Dauer. Bis dahin «einige Tage», nach der
 * Fachprüfung der Fassung 2026-11-17 (R2-M1) zu kurz. Laien- und Fachprüfung der
 * Korrektur in drei Runden (`quellen` `pruefung/berichte/2026-11-15-votum-wartezeit-kern-*`):
 * «nach Ablauf der Frist» (Laien M1), die Zustellung mit der ZPO belegt und BGE
 * 140 III 561 an den drei Monaten (Fach F-1, N-3), Stillstand und Vorschuss (F-2,
 * Laien R2 M4, Fach N-4), der Fall «Erreicht der Antrag die Bestimmung» vorn
 * (Laien R2 M5).
 *
 * **«durch das Warten» statt «bis dahin»** (Block c3b2; Fach C3A-R4-F-2, Fachfrage C3B2-F-3-2): gewartet wird auch
 * über die Frist hinaus, wie `wasEilt` seit c3a. Runde 1 (Laien C3B2-L-5): mit Beispiel und Grenze, seit der
 * Codeprüfung (N5) im Wortlaut von `wasEilt`.
 */
export const EINWAND_VOLLZUG =
	'Erreicht ein angenommener Antrag die eingewendete Bestimmung nach ihrem Wortlaut nicht, wird er erst ' +
	'vollzogen, wenn die Anfechtungsfrist für alle abgelaufen ist, ausser es eilt. Es eilt, wenn durch das Warten ' +
	'ein Schaden droht, etwa weil Wasser ins Gebäude dringt oder eine Frist einer Behörde abläuft. ' +
	'Dass die Arbeit früher fertig wäre oder ein Angebot bald verfällt, genügt in der Regel nicht. ' +
	'Erreicht der Antrag die Bestimmung, halten Sie im Protokoll fest, dass und mit welchen Zahlen; können ' +
	'Sie das nicht sicher nachrechnen, warten Sie ab wie unten beschrieben. ' +
	'Die Frist beträgt einen Monat; für Abwesende ohne Vertretung beginnt sie in der ' +
	'Regel erst, wenn sie das Protokoll erhalten haben. Stellen Sie es deshalb rasch und nachweisbar zu, ' +
	'etwa eingeschrieben (SVIT-Kommentar Rz. 230 f. ad Art. 712m). ' +
	WARTEZEIT_NACH_DER_FRIST +
	' ' +
	EINWAND_VOLLZUG_SCHLUSS;

/**
 * Wann eine Bestimmung als gültig eingeführt feststeht (Fachprüfung E2, F-2).
 * Der Regelfall ist das Reglement, das bei der Errichtung dem Begründungsakt
 * beigelegt wurde (Rz. 100a, 117, 118, 123 ad Art. 712g); sonst die
 * Zustimmung aller damaligen Eigentümer (Art. 712g Abs. 2; Rz. 78, 78a). Dass
 * ein späterer Käufer nicht zugestimmt haben muss, ist eine Folgerung aus
 * Art. 649a Abs. 1. «Nicht belegbar heisst nicht festgestellt»: Laienprüfung
 * E2, L-2.
 */
const EINGEFUEHRT =
	'Sie wurde gültig eingeführt. Das ist der Fall, wenn sie schon im Reglement stand, das bei der ' +
	'Errichtung als Bestandteil des Begründungsakts beigelegt wurde, und seither nicht geändert worden ' +
	'ist. Das sagt der Begründungsakt selbst; der Vermerk «im Grundbuch angemerkt» genügt nicht. Oder alle ' +
	'damaligen Eigentümer haben ihr zugestimmt; wer später gekauft hat, muss nicht zugestimmt haben. ' +
	'Können Sie das jetzt nicht belegen, steht es nicht fest.';

/**
 * Was die Leitung im Saal tut, wenn eine nicht hinterlegte Bestimmung
 * eingewendet wird, ab Fassung 2026-11-11 (Auftrag E2; Entscheid 0046, A7).
 * Ein eigener Abschnitt der Karte, nicht ein Satz im Kasten «Reglement»: Dort
 * stand er als etwa fünfzehnter Satz hinter dem, was vor der Einladung zu tun
 * ist, und wer im Saal suchte, hörte vorher auf (Laienprüfung E2, L-1).
 *
 * **Die Satzlogik** (Entwurf V2 der Prüfrunde 7 zu A4, ohne «stimmen Sie
 * heute nicht darüber ab»: Die Leitung darf ein angekündigtes Geschäft nicht
 * allein absetzen, Rz. 98, 98a ad Art. 712n; R7-F-1). Die Leitung bestimmt
 * das Mehr, die Versammlung beschliesst es nicht (Rz. 99 ad Art. 712n;
 * Fachprüfung E2, F-3), und ein ungültiges Mehr macht den Beschluss
 * anfechtbar (Rz. 100). Eingehalten wird nur, was klar ist (Rz. 194 ad
 * Art. 712m, auch in der Zählweise: F-4), gültig eingeführt (`EINGEFUEHRT`)
 * und in jeder Hinsicht strenger (eine gemischte rechnet Votum nach dem
 * Gesetz, Hauslinie Frage 52). Sonst bleibt es beim Gesetz, mit Einwand im
 * Protokoll und Vollzug erst nach der Frist (Rz. 207, 230 f. ad Art. 712m).
 *
 * **Die Zustimmung aller** hält die Leitung nicht ein, wo Votum sie auch als
 * hinterlegte Regel nicht anwendet (`vereinbart` ohne Fallgenauigkeit, nicht
 * an der Einstimmigkeit; Rz. 196 ad Art. 712m, an der notwendigen Massnahme
 * Rz. 125 ad Art. 712a; Fachprüfung E2, F-1). Wortlaut wie die Absage
 * `einstimmigkeit_ausgeschlossen`.
 *
 * **Kein Schlichtungsgesuch bis zum Vollzug** (F-5): eine Folgerung aus
 * Rz. 207 und 234 ad Art. 712m (Aufhebung ex tunc), nicht Wortlaut.
 */
export function einwandImSaal(lage: {
	/** `erweiterung`: an der erweiterten Bewirtschaftung, wo eine Regel für Organe hinterlegt ist. */
	gegenstand: 'geschaeft' | 'erweiterung';
	/** Warum eine Bestimmung mit der Zustimmung aller hier ausser Betracht bleibt; `null`: sie bleibt nicht. */
	einstimmigkeit: EinstimmigkeitImSaal | null;
	/** Ab 2026-12-05 an einer Karte mit Zustimmung aller, wo eine Bestimmung nur weniger verlangen kann. */
	nurMilder?: boolean;
	/** Ab 2026-12-07 dort mit Prüfpunkt, Frist, Datum, Rücklauf und Rückzug (`EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF`). */
	mitRuecklauf?: boolean;
	/** Ab 2026-12-09 dort mit den Resten aus (c2) (`EINWAND_IM_SAAL_NUR_MILDER_C3B`). */
	resteC2?: boolean;
	/** Ab 2026-12-11 dort mit den Resten aus (c3b) (`EINWAND_IM_SAAL_NUR_MILDER_C3B3`). */
	resteC3b?: boolean;
	/** Ab 2026-12-12 dort mit den Resten für (c3b4) (`EINWAND_IM_SAAL_NUR_MILDER_C3B4`). */
	resteC3b4?: boolean;
}): string {
	if (lage.nurMilder) {
		if (lage.resteC3b4) return EINWAND_IM_SAAL_NUR_MILDER_C3B4;
		if (lage.resteC3b) return EINWAND_IM_SAAL_NUR_MILDER_C3B3;
		if (lage.resteC2) return EINWAND_IM_SAAL_NUR_MILDER_C3B;
		return lage.mitRuecklauf ? EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF : EINWAND_IM_SAAL_NUR_MILDER;
	}
	const [erstens, zweitens, drittens] = einwandBedingungen(lage.gegenstand);
	return (
		'Während der Versammlung lässt sich nichts mehr hinterlegen. Lesen Sie die Bestimmung im ' +
		'Reglement nach. Ob Sie sie einhalten, entscheiden Sie als Leitung; die Versammlung stimmt ' +
		`darüber nicht ab. Halten Sie sie nur ein, wenn drei Dinge feststehen. Erstens: ${erstens} ` +
		`Zweitens: ${zweitens} Drittens: ${drittens} ` +
		(lage.einstimmigkeit ? `${einstimmigkeitImSaalSatz(lage.einstimmigkeit)} ` : '') +
		'Kommt der Einwand vor der Abstimmung, entscheiden Sie vorher und sagen an, nach welchem Mehr Sie ' +
		`das Ergebnis feststellen. ${EINWAND_ABGELEHNT_FESTHALTEN} ` +
		'Steht eines der drei nicht fest, bleibt es beim Ergebnis nach dem Gesetz. Sagen Sie das an, mit ' +
		'dem Grund, und halten Sie den Einwand beim Traktandum im Feld «Voten, Begründungen, ' +
		`Ordnungsentscheide» fest. ${EINWAND_VOLLZUG}`
	);
}

/**
 * Der Abschnitt «Wird im Saal eine Bestimmung eingewendet» an einer Karte mit Zustimmung aller, ab 2026-12-05
 * (Codeprüfung Nr 133, N1): Dort kann eine Bestimmung nur weniger verlangen als das Gesetz (Art. 648 Abs. 2), und der
 * allgemeine Abschnitt erklärte, wann die Leitung eine strengere einhält. Gezählt wurde nicht falsch, die Karte las
 * sich aber gegenläufig. Wortlaut der Fachfrage B2B-F-1: Es bleibt beim Gesetz (F-1-3); die Zustimmung aller in der
 * Regel mit Unterschrift und der schriftliche Beschluss, wenn nur Abwesende fehlen (F-1-2; Rz. 8a, 124, 128 ad
 * Art. 712m); die Ablehnung hebt das Gericht nur auf, der wirksame Weg ist ein neuer Antrag mit hinterlegter
 * Bestimmung (F-1-1; Rz. 234, 235 ad Art. 712m).
 * Runde 1: wer unterschreibt, die Anwesenden gleich im Saal, und das Protokoll der Verwaltung genügt nicht
 * (Laienprüfung B2B-R1-L-2); wer den schriftlichen Weg anstösst und statt «Gilt die Bestimmung» die prüfbare
 * Bedingung (L-7); die Urkundsperson, wenn die Zweckbestimmung im Begründungsakt steht (Fachprüfung B2B-R1-F-6;
 * Rz. 8a ad Art. 712m, Rz. 58a ad Art. 712d).
 * Runde 2: Die Anwesenden unterschreiben ein Blatt, die Abwesenden ein gleichlautendes, statt allen ein zweites
 * (Laien B2B-R2-L-1, Fach R2-F-2; Rz. 128 ad Art. 712m); wer danach noch anfechten kann (Rz. 223 ad Art. 712m); die
 * Unterschriften ersetzen keine Urkunde, das Notariat vor dem Versand und vor dem Umbau (Fach R2-F-3); «die
 * eingewendete Bestimmung» und «die Zweckbestimmung selbst» auseinander (Laien R2-L-5). Runde 3: was die Anwesenden
 * unterschreiben (Laien R3-L-1), von Hand, nicht per E-Mail (Fach R3-F-2; Rz. 128 ad Art. 712m, OR Art. 14), und der
 * Willensmangel mit «wesentlich» und Drohung (Fach R3-F-3; Rz. 223 ad Art. 712m).
 */
export const EINWAND_IM_SAAL_NUR_MILDER =
	'Während der Versammlung lässt sich nichts mehr hinterlegen. Hier kann eine Bestimmung nur weniger verlangen als ' +
	'das Gesetz. Wird im Saal eine eingewendet, die nicht hinterlegt ist, bleibt es beim Gesetz. Sagen Sie das an, ' +
	'mit dem Grund, und halten Sie den Einwand beim Traktandum im Feld «Voten, Begründungen, Ordnungsentscheide» ' +
	'fest. Angenommen ist der Antrag dann nur, wenn alle Eigentümer zustimmen, auch die abwesenden. In der Regel ' +
	'müssen alle unterschreiben. Lassen Sie die Anwesenden gleich an der Versammlung ein Blatt mit dem Wortlaut des ' +
	'Antrags von Hand unterschreiben; eine Zustimmung per E-Mail genügt nicht (Rz. 128 ad Art. 712m). Ein Protokoll, ' +
	'das nur die Verwaltung unterschreibt, genügt in der Regel nicht (SVIT-Kommentar Rz. 8a ad Art. 712m). Stimmen ' +
	'alle zu, kommt es auf die Bestimmung nicht an. Sonst ist der Antrag abgelehnt. Fehlt nur die Zustimmung von ' +
	'Abwesenden, bleibt ein schriftlicher Beschluss aller. Die Anwesenden unterschreiben ein Blatt mit dem Antrag, ' +
	'die Abwesenden erhalten ein gleichlautendes. Gefasst ist er mit der letzten Unterschrift (Rz. 124, 128 ad ' +
	'Art. 712m). Danach kann ihn in der Regel nur anfechten, wer einem wesentlichen Irrtum unterlag, getäuscht oder ' +
	'bedroht wurde, nicht, wer es sich anders überlegt (Rz. 223 ad Art. 712m). Die Unterschriften halten die Zustimmung fest, ersetzen aber keine Urkunde. Steht die Zweckbestimmung ' +
	'selbst im Begründungsakt, braucht ihre Änderung oft eine öffentliche Beurkundung (Rz. 8a ad Art. 712m, Rz. 58a ' +
	'ad Art. 712d). Fragen Sie das Notariat, bevor Sie den Abwesenden etwas schicken und bevor umgebaut wird. Haben ' +
	'alle Eigentümer der eingewendeten Bestimmung zugestimmt oder steht diese im Begründungsakt, hinterlegen Sie sie ' +
	'und legen den Antrag einer späteren Versammlung erneut vor. Wer meint, sie ' +
	'gelte, kann die Ablehnung auch innert eines Monats anfechten, für Abwesende ohne Vertretung in der Regel ab ' +
	'Erhalt des Protokolls. Das Gericht hebt die Ablehnung dann nur auf; angenommen ist der Antrag erst mit einem ' +
	'neuen Beschluss (Rz. 234, 235 ad Art. 712m).';

/**
 * Derselbe Abschnitt ab 2026-12-07 (`handUndAusstandAb`), Wortlaut der Fachfrage C2, Frage 3: An der Zweckbestimmung
 * ist die Zustimmung aller eine Vereinbarung und geht auch ausserhalb einer Versammlung (Rz. 8a ad Art. 712m); ein
 * Ausschluss des Zirkulationsbeschlusses im Reglement (Rz. 127) hindert sie kaum, daher ein Prüfpunkt statt eines
 * «ausser» (C2-F-3-1, mittel; wie der Weg derselben Karte seit 2026-10-29). Die Frist steht auf dem Blatt, sonst
 * bindet sie niemanden; jede Unterschrift mit Datum, weil der Beschluss mit dem Anbringen der letzten gefasst ist
 * (Rz. 128), im Original oder mit qualifizierter elektronischer Signatur (OR Art. 14 Abs. 2bis); ob ein Scan genügt und
 * ob sich eine Zustimmung vorher zurückziehen lässt, steht nicht im Bestand, sicher ist dann «nicht angenommen»
 * (C2-F-3-2; Laien B2B-R4-L-1, L-2).
 */
export const EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF = ((alt: string): string => {
	const von = 'In der Regel müssen alle unterschreiben.';
	const bis = 'Danach kann ihn in der Regel nur anfechten';
	const ab = 'Haben alle Eigentümer der eingewendeten Bestimmung zugestimmt';
	if (alt.split(von).length !== 2 || alt.split(bis).length !== 2 || alt.split(ab).length !== 2) {
		throw new Error('EINWAND_IM_SAAL_NUR_MILDER ist anders gebaut.');
	}
	// Der Satz zur Anfechtung nach der letzten Unterschrift (Rz. 223) bleibt, wie er war.
	const anfechtung = alt.slice(alt.indexOf(bis), alt.indexOf('Die Unterschriften halten die Zustimmung fest'));
	return (
		alt.slice(0, alt.indexOf(von)) +
		// Runde 1 (Fach C2-F-1, Laien C2-L-4): ein Blatt, die Frist darauf, bevor die Anwesenden unterschreiben, am
		// Eingang gemessen (Hauslinie Frage 38); was die Leitung verkündet, wenn nur Abwesende fehlen. Runde 2: die Frist
		// kürzer als die Anfechtungsfrist, die weiterläuft (Fach C2-R2-F-6, Laien C2-R2-L-4), für sie das Original
		// (C2-R2-F-8), der Vertreter (Laien C2-R2-L-6, Fach C2-R2-F-9), das Notariat schon vor der Versammlung (C2-R2-L-3).
		// Runde 3 (Fach C2-R3-F-3, F-6; Laien C2-R3-L-3): die signierte Datei zählt wie das Original, etwa drei Wochen,
		// das Notariat vor der Versammlung, damit das Blatt gleich danach hinausgeht.
		'In der Regel müssen alle unterschreiben, auf einem Blatt mit dem Wortlaut des Antrags. Schreiben Sie darauf eine ' +
		// Runde 4 (Laien C2-R4-L-2): warum kürzer als einen Monat.
		'Frist, kürzer als einen Monat, etwa drei Wochen; so steht vor Ablauf der Anfechtungsfrist fest, ob der Antrag ' +
		'angenommen ist. Ist bis dahin nicht jedes Blatt unterschrieben bei der ' +
		'Bewirtschaftung eingegangen, ist der Antrag nicht angenommen. Ob ein Scan genügt, ist nicht geklärt. Schreiben ' +
		// Runde 4 (Fach C2-R4-F-3): nach Schweizer Recht.
		'Sie deshalb dazu, dass für die Frist das Original zählt oder eine Datei mit qualifizierter elektronischer ' +
		'Signatur nach Schweizer Recht, nicht ein Scan. Lassen Sie die Anwesenden dieses Blatt gleich an der Versammlung von Hand ' +
		'und mit Datum unterschreiben; eine Zustimmung per E-Mail genügt nicht (Rz. 128 ad Art. 712m). Wer einen anderen ' +
		// Fach C2-R3-F-5: wie der Weg derselben Karte, das Unterschreiben genannt.
		'vertritt, unterschreibt für ihn sicher nur mit einer schriftlichen Vollmacht, die das Unterschreiben dieses ' +
		'Antrags nennt. Sonst erhält der Vertretene das Blatt wie ein Abwesender. Ein Protokoll, das nur die Verwaltung unterschreibt, genügt ' +
		'in der Regel nicht (SVIT-Kommentar Rz. 8a ad Art. 712m). Stimmen alle zu, kommt es auf die Bestimmung nicht an. ' +
		'Fehlt nur die Zustimmung von Abwesenden, verkünden Sie: an der Versammlung abgelehnt, weil ihre Zustimmung ' +
		'fehlt; sie erhalten das Blatt. Angenommen wird der Antrag dann mit der schriftlichen Zustimmung aller; hier geht ' +
		'sie auch ausserhalb einer Versammlung (Rz. 8a, 124, 128 ad Art. 712m). Die Frist für eine Anfechtung der ' +
		'Ablehnung läuft trotzdem ab der Versammlung, auch während die Blätter unterwegs sind; sagen Sie das bei der ' +
		'Verkündung. Fehlt sonst eine Zustimmung, ist der Antrag abgelehnt. ' +
		// Laien C2-L-5: die Fragen an das Notariat vor der Anleitung zum Versand, nicht dahinter.
		'Fragen Sie das Notariat schon vor der Versammlung, damit das Blatt gleich danach hinausgehen kann. Ändert seine ' +
		'Antwort das Blatt, braucht es ein neues für alle, dessen Frist möglichst vor Ablauf eines Monats seit der ' +
		'Versammlung endet. Steht die Zweckbestimmung selbst im Begründungsakt, braucht ihre Änderung oft eine öffentliche ' +
		'Beurkundung (Rz. 8a ad Art. 712m, Rz. 58a ad Art. 712d). Die Unterschriften ersetzen sie nicht. Schliesst Ihr ' +
		'Reglement schriftliche Beschlüsse aus, fragen Sie dabei auch, ob die Unterschriften aller hier trotzdem ' +
		'genügen. Die Abwesenden erhalten ein gleichlautendes Blatt mit derselben Frist und schicken es unterschrieben, ' +
		// Fach C2-R2-F-2: das Merkmal des Gesetzes, nicht die Bezeichnung (das Signaturgesetz liegt nicht im Bestand).
		'mit Datum, im Original zurück. Elektronisch genügt nur eine qualifizierte elektronische Signatur nach dem ' +
		'Schweizer Signaturgesetz, mit qualifiziertem Zeitstempel (OR Art. 14 Abs. 2bis). Eine andere elektronische ' +
		'Unterschrift genügt nicht sicher, auch wenn sie «qualifiziert» heisst; verlangen Sie dann das Blatt von Hand. ' +
		// Codeprüfung c2, N1: der Rückzug vor «Gefasst …», damit «Danach kann ihn …» am Beschluss bleibt.
		'Ob jemand seine Zustimmung vor der letzten Unterschrift zurückziehen kann, ist nicht geklärt; zieht jemand ' +
		'zurück, behandeln Sie den Antrag als nicht angenommen. Gefasst ist der Beschluss mit der letzten Unterschrift ' +
		'(Rz. 128 ad Art. 712m). ' +
		anfechtung +
		'Lassen Sie erst umbauen, wenn alle Blätter im Original oder als qualifiziert signierte Datei da sind und, wo nötig, die ' +
		'Urkunde vorliegt. ' +
		alt.slice(alt.indexOf(ab))
	);
})(EINWAND_IM_SAAL_NUR_MILDER);
if (EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF === EINWAND_IM_SAAL_NUR_MILDER) {
	throw new Error('EINWAND_IM_SAAL_NUR_MILDER trägt den Satz zum schriftlichen Beschluss nicht mehr.');
}

/** Ersetzt in einem Kerntext je Paar genau eine Stelle; sonst ist der Text anders gebaut als erwartet. */
function ersetzeJeEinmal(name: string, text: string, paare: readonly (readonly [string, string])[]): string {
	return paare.reduce((t, [alt, neu]) => {
		if (t.split(alt).length !== 2) throw new Error(`${name}: «${alt.slice(0, 50)}…» steht nicht genau einmal.`);
		return t.replace(alt, neu);
	}, text);
}

/** Die Frist für Abwesende im Abschnitt an der Zweckbestimmung, ab 2026-12-09; der Hinweis über der Maske sagt dasselbe. */
export const FRIST_ABWESENDE = 'für Abwesende ohne Vertretung in der Regel ab Erhalt des Protokolls';

/**
 * Derselbe Abschnitt ab 2026-12-09 (`resteC2Ab`; Fachfragen C3B-F-3, C3B-F-4-2). Bei einem Ausschluss im Reglement
 * der Grund und der sichere Weg: Die Zustimmung aller ist hier eine Vereinbarung, ein Protokoll genügt ihr nicht (Rz. 8a
 * ad Art. 712m), und eine Beurkundung nimmt die Urkundsperson an der Versammlung auf (Rz. 58a ad Art. 712d; Laien
 * C2-L-15, Fach C3B-F-3-1, mittel). Für eine Einheit mit Nutzniessung oder Wohnrecht unterschreibt der Eigentümer: Sie
 * stimmen bei der Zweckänderung nicht mit (Rz. 46 ad Art. 712o, ZGB Art. 769; Laien C2-L-18, Fach C3B-F-3-2, mittel).
 * Wohin das Blatt ohne Bewirtschaftung geht (Laien C2-L-14), und ab wann die Frist für Abwesende läuft (Rz. 230 ad
 * Art. 712m; Fach C3B-F-4-2).
 */
export const EINWAND_IM_SAAL_NUR_MILDER_C3B = ersetzeJeEinmal(
	'EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF',
	EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF,
	[
		[
			'In der Regel müssen alle unterschreiben, auf einem Blatt mit dem Wortlaut des Antrags. ',
			// Runde 1 (Fach C3B-R1-F-6): wer für eine Einheit mit mehreren Eigentümern unterschreibt (Rz. 22 ad Art. 712o);
			// Laien C3B-L-6: der Grund, warum der Nutzniesser hier nicht unterschreibt, anders als bei einer Regel.
			'In der Regel müssen alle unterschreiben, auf einem Blatt mit dem Wortlaut des Antrags. Gehört eine Einheit ' +
				'mehreren, unterschreiben alle oder einer mit schriftlicher Vollmacht der übrigen, die diesen Antrag nennt ' +
				'(SVIT-Kommentar Rz. 22 ad Art. 712o). Hat jemand an einer Einheit eine Nutzniessung oder ein Wohnrecht, ' +
				'unterschreibt für die Einheit der Eigentümer; bei der Zweckbestimmung stimmt er nicht mit (Rz. 46 ad ' +
				'Art. 712o). '
		],
		[
			'Ist bis dahin nicht jedes Blatt unterschrieben bei der Bewirtschaftung eingegangen, ist der Antrag nicht ' +
				'angenommen.',
			'Ist bis dahin nicht jedes Blatt unterschrieben eingegangen, bei der Bewirtschaftung oder, ohne sie, bei der ' +
				'Person, die auf dem Blatt steht, ist der Antrag nicht angenommen.'
		],
		[
			'Die Frist für eine Anfechtung der Ablehnung läuft trotzdem ab der Versammlung, auch während die Blätter ' +
				'unterwegs sind; sagen Sie das bei der Verkündung.',
			'Die Frist für eine Anfechtung der Ablehnung läuft trotzdem, auch während die Blätter unterwegs sind. Sie ' +
				`beginnt mit der Versammlung, ${FRIST_ABWESENDE}. Sagen Sie das bei der Verkündung, und schicken Sie den ` +
				'Abwesenden das Protokoll mit dem Blatt.'
		],
		[
			'Schliesst Ihr Reglement schriftliche Beschlüsse aus, fragen Sie dabei auch, ob die Unterschriften aller hier ' +
				'trotzdem genügen.',
			'Schliesst Ihr Reglement schriftliche Beschlüsse aus, fragen Sie dabei auch, ob die Unterschriften aller hier ' +
				// Runde 1 (Laien C3B-L-11): was «Zustimmung, nicht Beschluss» für den Ausschluss heisst; ob er sie hindert,
				// steht nicht im Bestand, gefolgert ist nein (Fachfrage C3B-F-3).
				'trotzdem genügen. Ein Ausschluss trifft Beschlüsse der Versammlung; die Zustimmung aller ist hier eine ' +
				// Runde 3 (Fach C3B-R3-F-1, Laien C3B-R3-L-1): mit der Vollmacht, die das Unterschreiben nennt.
				'Vereinbarung, die er wohl nicht hindert. Sicher ist sonst, dass an einer Versammlung alle dasselbe Blatt ' +
				'unterschreiben, selbst oder durch einen Vertreter mit einer Vollmacht, die das Unterschreiben dieses ' +
				'Antrags nennt. ' +
				'Braucht es eine Beurkundung, nimmt die Urkundsperson die Zustimmung dort auf (Rz. 58a ad Art. 712d).'
		]
	]
);

/**
 * Schritt 7, A-8b (Fachfrage S7F-4, Laien S7L-4): Dass auch unterschreibt, wer im Saal Nein stimmte, ist gefolgert,
 * nicht entschieden; sicher ist ein neues Blatt. Am Abschnitt der Karte (`EINWAND_IM_SAAL_NUR_MILDER_C3B3`) und am
 * Hinweis über der Maske (`VON_HAND_EINWAND_ZEIGER_NUR_MILDER`, Featureprüfung Schritt 7, Z1), aus einer Konstante,
 * damit beide nicht auseinanderlaufen. Kerntext, gilt für alle Fassungen.
 */
export const NEIN_IM_SAAL_UNTERSCHRIFT =
	'Dass auch unterschreiben kann, wer im Saal Nein stimmte, ist nicht ausdrücklich entschieden. Hängt die ' +
	'Annahme an einer solchen Unterschrift, ist sie erst mit einem neuen Blatt an alle sicher.';

/**
 * Derselbe Abschnitt ab 2026-12-11 (`resteC3bAb`; Block c3b3, Fachfragen C3B3-F-1 bis F-5,
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b3-fachfrage-fach.md`). Die Folge der Frist steht auch auf dem Blatt,
 * sonst trägt sie Rz. 128 nicht (C3B3-F-1-1); kein Verlängern, ein neues Blatt für alle, und der neue Versuch hält
 * die Anfechtungsfrist nicht auf (F-1-2, F-1-3; Rz. 230 ad Art. 712m). Wer sich im Saal enthält, kann wie die
 * Abwesenden unterschreiben (F-4-2, gefolgert aus Rz. 8a ad Art. 712m). Was ins Protokoll kommt und wer die Annahme
 * mitteilt (F-3; Laien C2-R2-L-8). Die Signatur: woran man sie nicht erkennt (F-5-2; Laien C2-R3-L-5). Angenommen am
 * Eingang, gefasst mit der letzten Unterschrift (F-2-1; Laien C2-R3-L-10).
 */
export const EINWAND_IM_SAAL_NUR_MILDER_C3B3 = ersetzeJeEinmal('EINWAND_IM_SAAL_NUR_MILDER_C3B', EINWAND_IM_SAAL_NUR_MILDER_C3B, [
	[
		'Person, die auf dem Blatt steht, ist der Antrag nicht angenommen.',
		'Person, die auf dem Blatt steht, ist der Antrag nicht angenommen. Schreiben Sie auch das auf das Blatt. Für ' +
			'einen neuen Versuch zählen die Unterschriften, die schon da sind, dann nicht. Verlängern Sie die Frist nicht; ' +
			'schicken Sie allen ein neues Blatt mit einer neuen Frist, auch denen, die schon unterschrieben haben. ' +
			// Runde 1 (Laien C3B3-L-5): welche Frist, bevor die Ablehnung eingeführt ist.
			// Runde 2 (Laien C3B3-R2-L-5): «an der Versammlung» hing am Verb.
			'Ein neuer Versuch hält die Frist für eine Anfechtung der Ablehnung an der Versammlung nicht auf (Rz. 230 ad ' +
			'Art. 712m).'
	],
	[
		'Fehlt nur die Zustimmung von Abwesenden, verkünden Sie: an der Versammlung abgelehnt, weil ihre Zustimmung ' +
			'fehlt; sie erhalten das Blatt.',
		// Runde 1 (Fach C3B3-R1-F-1): auch wer im Saal nicht gestimmt hat (Votum führt die Nichtabgabe eigens); Laien
		// C3B3-L-4: wann die Anwesenden das Blatt bekommen.
		// Runde 2 (Fach C3B3-R2-F-1, Laien C3B3-L-3, R2-L-1): auch wer Nein gestimmt hat (gefolgert aus Rz. 8a, 125 ad
		// Art. 712m; Handschin/Wyttenbach S. 81); «Fehlt sonst …, abgelehnt» entfällt deshalb unten.
		// Runde 3 (Fach C3B3-R3-F-3): an der Unterschrift, nicht an der Stimme; Laien R3-L-1: «Sie» las sich als Anrede.
		'Fehlt eine Zustimmung, erhalten das Blatt alle, die es nicht im Saal unterschrieben haben: wer fehlte, sich ' +
			'enthielt, nicht stimmte, Nein stimmte oder vor dem Unterschreiben ging. Verkünden Sie dann: an der ' +
			'Versammlung abgelehnt, weil Zustimmungen fehlen. Sagen Sie dazu, dass sie das Blatt bis zur Frist ' +
			'unterschreiben können; wer im Saal ist, erhält es gleich dort. ' +
			// Hinter der Verkündung, damit «dann» an «Fehlt eine Zustimmung» hängt (Fach S7F-R2-4, Laien S7L-R2-2).
			NEIN_IM_SAAL_UNTERSCHRIFT
	],
	[
		'Sagen Sie das bei der Verkündung, und schicken Sie den Abwesenden das Protokoll mit dem Blatt.',
		'Sagen Sie das bei der Verkündung, und schicken Sie den Abwesenden das Protokoll mit dem Blatt. Halten Sie im ' +
			// Runde 1 (Laien C3B3-L-1): «an der Versammlung» und der Weg zur Annahme, sonst schickt der Abwesende das
			// Blatt nicht; Fach C3B3-R1-F-2: mitteilen, sobald alle Blätter da sind.
			'Protokoll fest, dass der Antrag an der Versammlung abgelehnt ist, weil Zustimmungen fehlen, wer das Blatt ' +
			// Runde 2 (Fach C3B3-R2-F-3): wo es eine Urkunde braucht, erst mit ihr (ZGB Art. 712d Abs. 3; Rz. 58a ad Art. 712d).
			// Runde 3 (Fach C3B3-R3-F-1, Laien R3-L-2): die Urkunde nicht an die Frist des Blatts gebunden.
			'erhält und bis wann es eingegangen sein muss. Schreiben Sie dazu, dass er angenommen ist, wenn bis dahin ' +
			'alle Blätter unterschrieben da sind; braucht es eine öffentliche Beurkundung, ist er erst mit der Urkunde ' +
			'angenommen. Sobald alle da sind, spätestens nach der Frist, teilt die Bewirtschaftung oder, ohne sie, die ' +
			'Person auf dem Blatt allen mit, ob der Antrag angenommen ist. Braucht es eine Urkunde, nennt die Mitteilung ' +
			'auch, ob sie schon vorliegt.'
	],
	[
		'Eine andere elektronische Unterschrift genügt nicht sicher, auch wenn sie «qualifiziert» heisst; verlangen Sie ' +
			'dann das Blatt von Hand.',
		// Runde 1 (Laien C3B3-L-6): «er kann … gelten» klang wie eine Entwarnung, «im Zweifel» half nicht; die
		// Prüfstelle des Bundes (validator.admin.ch, Anleitung gelesen 26.11.2026, `docs/proben.md`, «(c3b3)»).
		'Ob eine Datei so signiert ist, sehen Sie ihr nicht an. Prüfen können Sie eine PDF-Datei beim Validator des ' +
			'Bundes, validator.admin.ch. Er bestätigt eine qualifizierte Signatur mit qualifiziertem Zeitstempel eines ' +
			// Runde 2 (Fach C3B3-R2-F-2): was gilt, wenn er nicht bestätigt, auch bei fortgeschrittenen Signaturen.
			'in der Schweiz anerkannten Anbieters. Bestätigt er sie nicht, genügt die Datei nicht, auch wenn sie ' +
			'«qualifiziert» heisst, etwa bei einem ausländischen Anbieter. Verlangen Sie dann gleich das Blatt von Hand, ' +
			'nicht erst an der Frist.'
	],
	[
		// Runde 2 (Fach C3B3-R2-F-1, Laien R2-L-1): Der Fall der Nein-Stimme steht oben beim Blatt.
		'Fehlt sonst eine Zustimmung, ist der Antrag abgelehnt. ',
		''
	],
	[
		'Gefasst ist der Beschluss mit der letzten Unterschrift (Rz. 128 ad Art. 712m).',
		'Angenommen ist der Antrag nur, wenn alle Blätter bis zur Frist eingegangen sind, so wie es auf dem Blatt steht. ' +
			'Gefasst ist er dann mit der letzten Unterschrift (Rz. 128 ad Art. 712m).'
	]
]);

/**
 * Derselbe Abschnitt ab 2026-12-12 (`resteC3b4Ab`; Block c3b4, Fachfragen
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b4-fachfrage-fach.md`): wer den neuen Versuch schickt und mit welcher
 * Frist (Laien C3B3-L-8; C3B4-F-5-1: jeder Eigentümer kann ihn anstossen, der Bestand schränkt es nicht ein; F-5-2:
 * keine Vorgabe für die Frist) und welche Tage die Mitteilung nennt (Laien C3B3-L-9; C3B4-F-6-1, Rz. 128 ad Art. 712m;
 * F-6-2: kein Satz zur Anfechtungsfrist, wer zugestimmt hat, ficht nur wegen Willensmangels an).
 */
export const EINWAND_IM_SAAL_NUR_MILDER_C3B4 = ersetzeJeEinmal('EINWAND_IM_SAAL_NUR_MILDER_C3B3', EINWAND_IM_SAAL_NUR_MILDER_C3B3, [
	[
		'Verlängern Sie die Frist nicht; schicken Sie allen ein neues Blatt mit einer neuen Frist, auch denen, die schon ' +
			'unterschrieben haben. ',
		'Verlängern Sie die Frist nicht. Einen neuen Versuch kann jeder Eigentümer anstossen. Am einfachsten schickt die ' +
			'Bewirtschaftung oder, ohne sie, die Person auf dem Blatt allen ein neues Blatt, wieder mit etwa drei Wochen ' +
			'Frist. Es geht auch an die, die schon unterschrieben haben. '
	],
	[
		'allen mit, ob der Antrag angenommen ist. Braucht es eine Urkunde, nennt die Mitteilung auch, ob sie schon vorliegt.',
		// Codeprüfung c3b4, D-5: «Sie» am Satzanfang las sich als Anrede.
		'allen mit, ob der Antrag angenommen ist. Die Mitteilung nennt den Tag, an dem das letzte Blatt eingegangen ist, ' +
			'und den Tag der letzten Unterschrift; an ihm ist der Beschluss gefasst. Braucht es eine Urkunde, nennt sie ' +
			'auch, ob die Urkunde schon vorliegt. Ist der Antrag angenommen und braucht es keine Urkunde, kann ab der Mitteilung vollzogen ' +
			'werden.'
	]
]);

/**
 * Der Satz zu einer Sperre, die nicht auf zwingendem Recht steht, sondern auf
 * der strengeren Lesart der Lehre (Ä-12, Codeprüfung 3e, 18.10.2026): Beim
 * Knoten zu Inhalten ausserhalb der Nutzungs- und Verwaltungsordnung verlangt
 * der Kommentar die Einstimmigkeit nur «möglicherweise» (Rz. 126 ad
 * Art. 712g). «Zwingendes Recht … unbeachtlich» stünde dort im Widerspruch zur
 * eigenen Karte. Erkannt am Merkmal, nicht an der Kennung: gesperrt, Rang
 * `lehre`, ohne eigenen Rechtssatz.
 */
// Gilt für alle Fassungen: Kein Traktandum friert diesen Satz ein, und die Karten
// lesen die aktuelle Fassung (Codeprüfung A4, AD-4). Ebenso `bezugsgroessensatz`.
export const SPERRE_NACH_LEHRE =
	'Ob ein Reglement hier ein anderes Mehr vorsehen kann, ist nicht geklärt. Eine Reglements- ' +
	'oder Begründungsakt-Bestimmung, die etwas anderes vorsieht, wendet dieses Werkzeug nicht ' +
	'an; gerechnet wird die strengere Lesart. ' +
	EINWAND_IM_SAAL;

export function sperreNachLehre(knoten: Ergebnisknoten): boolean {
	return knoten.reglementsverhalten === 'gesperrt_zwingend' && knoten.rang === 'lehre' && !knoten.reglementsrecht;
}

/**
 * Was die Leitung an einer Karte mit `vereinbart` tut, ohne hinterlegte Regel: nachsehen, hinterlegen, die
 * Wahl, das Traktandum nachziehen, der Saal. Bis 2026-12-02 zwischen Bedingung und Rechtssatz, ab 2026-12-03
 * zwischen dem Kern des Rechtssatzes (`reglementskern`) und seinem Rest (`kastenEinmalAb`).
 */
function tunBeiVereinbart(rw: Regelwerk, knoten: Ergebnisknoten): string {
	return (
		'Enthält Ihr Reglement hier eine abweichende Bestimmung, sehen Sie im Begründungsakt ' +
		'oder im Protokoll nach, wie sie eingeführt wurde. ' +
		// Ab 2026-12-05 wo man beides bekommt (NR133-L-10, B2B-F-3-1).
		// Ab 2026-12-09 mit der abweichenden Fassung (C2-L-16, C3B-F-7).
		// Ab 2026-12-11 mit dem Einsichtsrecht wie auf der Website (Laien C3B-L-14; Fachfrage C2-F-8-1, C3B3-F-N-3).
		(kastenResteAb(rw.fassung)
			? `${resteC3bAb(rw.fassung) ? HERKUNFT_FINDEN_EINSICHT : resteC2Ab(rw.fassung) ? HERKUNFT_FINDEN_ABWEICHUNG : HERKUNFT_FINDEN} `
			: '') +
		'Hinterlegen Sie sie vor dem Versand ' +
		'der Einladung auf der Reglementsseite, so, wie sie im Reglement steht, und halten Sie in ' +
		'der Fundstelle auch fest, wie sie eingeführt wurde, etwa «Art. 14, Begründungsakt» oder ' +
		(knoten.typ === 'einstimmigkeit'
			? '«Art. 14, Vereinbarung vom …, von allen unterschrieben». '
			: '«Art. 14, Beschluss vom …, zwei Drittel». ') +
		// Ab 2026-11-11 steht die Wahl nach dem Satz, was das Werkzeug tut: Stand sie
		// davor, bezog sich «wendet sie dann an» auf die mildere (Laienprüfung E2, L-17).
		(einwandStrengerAb(rw.fassung) ? '' : `${FOLGE_DER_WAHL} `) +
		/*
		 * Fallgenau oder nicht, nach `regelNurFallgenau` (Fassung
		 * 2026-10-30, A4): Bis dahin hing der Satz am Ergebnistyp; an
		 * der erweiterten Bewirtschaftung (`vereinbart`, qualifiziertes
		 * Mehr) hätte er die ganze Geschäftsart durchgelassen, gerade
		 * wovor die Anwendung seit derselben Fassung sperrt. Für alle
		 * Karten davor sagt die Funktion dasselbe wie der Typ.
		 */
		(regelNurFallgenau(knoten)
			? 'Dieses Werkzeug wendet sie dann an, wenn Sie sie für genau diesen Fall ' +
				'hinterlegen, nicht für die ganze Geschäftsart; '
			: 'Dieses Werkzeug wendet sie dann an, ausser sie verlangt hier die Zustimmung ' +
				'aller; ') +
		'prüfen kann es die Einführung nicht. ' +
		(einwandStrengerAb(rw.fassung)
			? // Ab 2026-12-03 an der Zustimmung aller ohne den Rat, eine strengere zu hinterlegen: Strenger als
				// das Gesetz geht dort nicht (Laienprüfung NR133-L-8).
				`${
					kastenEinmalAb(rw.fassung) && knoten.typ === 'einstimmigkeit'
						? FOLGE_DER_WAHL_NUR_MILDER
						: kastenResteAb(rw.fassung)
							? knoten.id === NOTWENDIGE_MASSNAHME_KNOTEN
								? // Ab 2026-12-07 das Gesuch ohne Schlichtung, getrennt von der Anfechtung (C2-F-5-1).
									// Ab 2026-12-09 das Gesuch allein und was hineingehört (C3B-F-1).
									resteC2Ab(rw.fassung)
									? FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH_ALLEIN
									: handUndAusstandAb(rw.fassung)
										? FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH
										: FOLGE_DER_WAHL_UNKLAR_NOTWENDIG
								: FOLGE_DER_WAHL_UNKLAR_AUFHEBEN
							: FOLGE_DER_WAHL_UNKLAR
				} ` +
				(knoten.id === NOTWENDIGE_MASSNAHME_KNOTEN
					? `${HINTERLEGEN_NOTWENDIG} ${vollzugKlarAb(rw.fassung) ? `${NICHT_HINTERLEGT_NOTWENDIG} ` : ''}` +
						// Ab 2026-12-05 der Weg aus der Unsicherheit (B2A-R1-L-7, B2B-F-6-1).
						// Ab 2026-12-09 mit dem Vorbehalt des Reglements (C2-F-4-2, C3B-F-5).
						(kastenResteAb(rw.fassung)
							? // Ab 2026-12-12 mit Abstufung und Einheit mehrerer (C3B4-F-3).
								`${resteC3b4Ab(rw.fassung) ? UNSICHERHEIT_BEENDEN_NOTWENDIG_C3B4 : resteC2Ab(rw.fassung) ? UNSICHERHEIT_BEENDEN_NOTWENDIG_VORBEHALT : UNSICHERHEIT_BEENDEN_NOTWENDIG} `
							: '')
					: '')
			: '') +
		'Ein bestehendes Traktandum ziehen Sie dort nach, ' +
		'solange die Versammlung nicht eröffnet ist; ein von Hand mit Begründung gesetztes ' +
		'setzen Sie neu.' +
		// Ab 2026-11-11 steht der Saal in einem eigenen Abschnitt (`einwandImSaal`).
		(einwandStrengerAb(rw.fassung)
			? ' Was Sie tun, wenn im Saal eine Bestimmung eingewendet wird, die nicht hinterlegt ' +
				'ist, steht im Abschnitt «Wird im Saal eine Bestimmung eingewendet».'
			: ' Wird im Saal eine Bestimmung eingewendet, die nicht hinterlegt ist, ' +
				'zählen Sie nach dem Gesetz und halten den Einwand im Protokoll fest.')
	);
}

/**
 * Ab welcher Fassung der Kasten «Reglement» an den Karten mit vereinbarter Ordnung die Bedingung nur einmal
 * nennt, im Rechtssatz, und erst danach, was zu tun ist (Nr 133; Laienprüfung A4, R6-L-5, R6-L-7, R3-L-2;
 * Codeprüfung A4, N3). Bis dahin stand `vereinbartBedingung` davor und an drei Karten die Bedingung noch
 * einmal im Rechtssatz, und «Hinterlegen Sie …» vor der Klärung zur Regel für Organe und Wahlen. Ältere
 * Fassungen behalten ihren Wortlaut (AD-4).
 */
export const KASTEN_EINMAL_AB = '2026-12-03';

export function kastenEinmalAb(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= KASTEN_EINMAL_AB;
}

/**
 * Ab welcher Fassung der Kasten «Reglement» sagt, wie die Leitung eine nicht hinterlegte strengere Bestimmung an der
 * notwendigen Massnahme behandelt, und wie die noch anfechtbare Einführung einer Bestimmung endet (Block b2a;
 * Laienprüfung NR133-R3-L-1, L-3; Fachfrage B2A-F-4, F-5). Ältere Fassungen behalten ihren Wortlaut (AD-4).
 */
export const VOLLZUG_KLAR_AB = '2026-12-04';

export function vollzugKlarAb(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= VOLLZUG_KLAR_AB;
}

/**
 * Ab welcher Fassung der Kasten «Reglement» die Reste aus Nr 133 und b2a trägt (Block b2b; Fachfragen
 * `quellen/pruefung/berichte/2026-11-25-votum-b2b-fachfrage-fach.md`): wo man Begründungsakt und alte Protokolle
 * bekommt, der Weg aus der Unsicherheit an der notwendigen Massnahme, wem ein altes Protokoll zugestellt wird, was die
 * Anfechtung einer Ablehnung bringt, und an Karten mit Zustimmung aller der eigene Abschnitt zum Einwand im Saal.
 * Ältere Fassungen behalten ihren Wortlaut (AD-4).
 */
export const KASTEN_RESTE_AB = '2026-12-05';

export function kastenResteAb(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= KASTEN_RESTE_AB;
}

/**
 * Ab welcher Fassung die Sätze aus Block (c2) gelten, «Ausstand und Beschluss von Hand» (Kaskade, «Schnitt von (c)»;
 * Fachfragen `quellen/pruefung/berichte/2026-11-25-votum-c2-fachfrage-fach.md`): der Protokollsatz unter einer Regel
 * auch für die gemischte Bestimmung, an der Zweckbestimmung der Vorbehalt des Reglements, der Rücklauf und der Rückzug
 * beim schriftlichen Beschluss, und an der notwendigen Massnahme, womit man ans Gericht geht. Ältere Fassungen behalten
 * ihren Wortlaut (AD-4).
 */
export const HAND_UND_AUSSTAND_AB = '2026-12-07';

export function handUndAusstandAb(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= HAND_UND_AUSSTAND_AB;
}

/**
 * Ab welcher Fassung die Reste aus Block (c2) gelten (Block c3b, Kaskade «Schnitt von (c3b)»; Fachfragen
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b-fachfrage-fach.md`): an der notwendigen Massnahme, dass das Gesuch
 * allein genügt und was hineingehört, an der Zweckbestimmung der Ausweg bei einem Ausschluss im Reglement, wer für eine
 * Einheit mit Nutzniessung unterschreibt, wohin das Blatt ohne Bewirtschaftung geht und wann die Frist für Abwesende
 * beginnt, im Kasten der Protokollsatz nach beiden Zählweisen der Köpfe, die Herkunft einer
 * abweichenden Fassung und der Vorbehalt des Reglements beim Weg aus der Unsicherheit. Ältere Fassungen behalten ihren
 * Wortlaut (AD-4).
 */
export const RESTE_C2_AB = '2026-12-09';

export function resteC2Ab(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= RESTE_C2_AB;
}

/**
 * Ab welcher Fassung die Reste aus Block (c3b) zum schriftlichen Weg gelten (Block c3b3, Kaskade «Schnitt von
 * (c3b3)»; Fachfragen `quellen/pruefung/berichte/2026-11-26-votum-c3b3-fachfrage-fach.md`): an der Zweckbestimmung die
 * Folge der Frist auf dem Blatt, kein Verlängern, die Enthaltung, das Protokoll und die Mitteilung, die Signatur und
 * «angenommen am Eingang»; im Kasten das Einsichtsrecht in die Protokolle. Ältere Fassungen behalten ihren Wortlaut
 * (AD-4).
 */
export const RESTE_C3B_AB = '2026-12-11';

export function resteC3bAb(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= RESTE_C3B_AB;
}

/**
 * Ab welcher Fassung die Reste aus (c3b), (c3b2) und (c3b3) zu Unsicherheit und schriftlichem Weg als Code gelten
 * (Block c3b4, Kaskade «Schnitt von (c3b3)»; Fachfragen `quellen/pruefung/berichte/2026-11-26-votum-c3b4-fachfrage-fach.md`):
 * an der Zweckbestimmung wer den neuen Versuch schickt und welche Tage die Mitteilung nennt, an der notwendigen
 * Massnahme der Weg aus der Unsicherheit mit Abstufung, dem Grund der Zustellung und der Einheit mehrerer. Die Säumigen
 * und das Blatt sind Daten der Fassung (`rules/quorum-2026-12-12.ts`). Ältere Fassungen behalten ihren Wortlaut (AD-4).
 */
export const RESTE_C3B4_AB = '2026-12-12';

export function resteC3b4Ab(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= RESTE_C3B4_AB;
}

/**
 * Ab welcher Fassung der Kasten «Reglement» hinter dem sicheren Weg der Köpfe den Satz zur Kopfstimme je Einheit trägt
 * (Block c3c, Kaskade «Schnitt von (c3c)»; Fachfrage C1-F-N-1, C3C-F-1-1 in
 * `quellen/pruefung/berichte/2026-11-26-votum-c3c-fachfrage-fach.md`). Die übrigen Sätze dieses Blocks sind Daten der
 * Fassung (`rules/quorum-2026-12-13.ts`) oder Kerntext. Ältere Fassungen behalten ihren Wortlaut (AD-4).
 */
export const RESTE_C3C_AB = '2026-12-13';

export function resteC3cAb(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= RESTE_C3C_AB;
}

/**
 * Der Reglementssatz der Karte — nach dem Verhalten des Knotens, nicht ein
 * Standardsatz für alle (Befund B-10 der Prüfung vom 15.08.2026).
 *
 * Der alte Standardsatz («Ihr Reglement … kann ein anderes Erfordernis
 * vorsehen») stand auch an Knoten mit zwingendem Erfordernis — und leitete
 * eine Sitzungsleitung mit unzulässiger Reglementsklausel zur falschen
 * Auszählung an. Ohne Verhaltensmerkmal (alte Fassungen, Grenzfall,
 * Kenntnisnahme) bleibt der Standardsatz.
 *
 * **Ab Fassung 2026-10-15 mit dem Rechtssatz des Knotens** (`reglementsrecht`),
 * wo er einen hat, in jedem Verhalten (Fach- und Laienprüfung nach dem Bau,
 * A1 und B6): Ein Rechtssatz, den kein Zweig anzeigt, steht nirgends.
 */
function reglementssatz(rw: Regelwerk, knoten: Ergebnisknoten): string {
	if (sperreNachLehre(knoten)) return SPERRE_NACH_LEHRE;
	switch (knoten.reglementsverhalten) {
		case 'gesperrt_zwingend':
			// Ab Fassung 2026-10-15 mit dem Rechtssatz des Knotens, wo er einen
			// hat (Fachprüfung 07.10.2026): «zwingendes Recht … unbeachtlich»
			// stimmte für die Erleichterung bei der Wertquotenänderung nicht.
			if (knoten.reglementsrecht) {
				return (
					`${knoten.reglementsrecht} Eine Reglements- oder Begründungsakt-Bestimmung, die ` +
					`etwas anderes vorsieht, wendet dieses Werkzeug nicht an; ausgezählt wird nach dem ` +
					`Gesetz. ${EINWAND_IM_SAAL}`
				);
			}
			return (
				'Dieses Erfordernis ist zwingendes Recht. Eine Reglements- oder ' +
				'Begründungsakt-Bestimmung, die etwas anderes vorsieht, wäre unbeachtlich — ' +
				'ausgezählt wird nach dem Gesetz.'
			);
		case 'gesperrt_vereinbarung':
			// Ab 2026-10-15: luxuriöse Massnahme und Verkauf, gesperrt mit
			// Rechtssatz. Kein «klären Sie», denn die Klärung änderte nichts.
			if (knoten.reglementsrecht) {
				return (
					`${knoten.reglementsrecht} Eine abweichende Reglementsbestimmung wendet dieses ` +
					`Werkzeug hier nicht an; gezählt wird nach dem Gesetz. ${EINWAND_IM_SAAL}`
				);
			}
			/*
			 * **«Eine solche Bestimmung» war zu unbestimmt** (23.09.2026). Der
			 * Satz davor nennt zwei Wege, den einstimmigen Beschluss und den
			 * Begründungsakt; «eine solche Bestimmung» liess offen, wovon die
			 * Rede ist. Der Nachbarzweig `gesperrt_zwingend` sagt es seit jeher
			 * genauer («eine Reglements- oder Begründungsakt-Bestimmung»).
			 *
			 * Aufgefallen ist es, weil dieser Zweig mit der Fassung 2026-09-23
			 * von vier auf elf Karten gewachsen ist (Befund B-02): Ein Text,
			 * der an vier Stellen gerade noch durchging, trägt an elf nicht
			 * mehr. Eine Probe in `entscheidbaum.test.ts` verlangt, dass die
			 * Karte das Reglement benennt.
			 */
			return (
				'Das Gesetz lässt hier eine andere Ordnung zu — aber nur, wenn sie einstimmig ' +
				'oder im Begründungsakt vereinbart wurde. Eine Reglementsbestimmung, die etwas ' +
				'anderes vorsieht, wird nicht automatisch angewandt; ob Ihre so zustande kam, ' +
				'klären Sie vor der Versammlung.'
			);
		case 'vereinbart':
			/*
			 * **Die Bedingung bleibt, nur die Sperre fällt** (Produktentscheid
			 * 07.10.2026). Kein «dürfen Sie nach ihr auszählen» mehr: Einen Weg
			 * dazu gab es nicht, jetzt tut es die Anwendung selbst.
			 *
			 * **Ohne den Grundtext davor** (Laienprüfung nach dem Bau, B1): «das
			 * gesetzliche gilt nur, wenn dort nichts anderes steht» widersprach dem
			 * nächsten Satz. Reihenfolge: Bedingung, was zu tun ist und wann, dann
			 * der Rechtssatz mit den Belegen (B2, B4, B5). Den Stand («keine
			 * Abweichung hinterlegt») stellt `karteMitReglement` voran.
			 */
			// Ab 2026-12-03 (Nr 133) der Kern des Rechtssatzes mit der Bedingung, dann was zu tun ist, dann der
			// Rest des Rechtssatzes (Laienprüfung NR133-L-1).
			if (kastenEinmalAb(rw.fassung) && knoten.reglementskern && knoten.reglementsrecht?.startsWith(knoten.reglementskern)) {
				const rest = knoten.reglementsrecht.slice(knoten.reglementskern.length).trim();
				return `${knoten.reglementskern} ${tunBeiVereinbart(rw, knoten)}${rest ? ` ${rest}` : ''}`;
			}
			return (
				`${vereinbartBedingung(knoten.rechtsgrundlage)} ` +
				tunBeiVereinbart(rw, knoten) +
				(knoten.reglementsrecht ? ` ${knoten.reglementsrecht}` : '')
			);
		case 'gesperrt_reglement':
			return (
				'Eine Reglementsbestimmung, die von diesem Erfordernis abweicht, wird hier nicht ' +
				'angewandt: Gerechnet wird nach dem Erfordernis dieser Karte. Ob die Bestimmung ' +
				'gleichwohl trägt, ist umstritten und eine Rechtsfrage der Gemeinschaftsordnung, ' +
				'keine Frage der Auszählung.'
			);
		case 'nur_mildern':
			/*
			 * **Der Kasten behauptete Geklärtes an einer Streitfrage**
			 * (Fachprüfung F-07/F-08, 23.09.2026). «Verschärfen lässt sich dieses
			 * Erfordernis allerdings nicht» ist eine Aussage über die Rechtslage,
			 * und genau die ist umstritten: Der Hinweis derselben Karte rät seit
			 * der Fassung 2026-09-23, die strengere Klausel sicherheitshalber zu
			 * erreichen. Kasten und Hinweis sagten Gegenteiliges, und der Kasten
			 * steht zuerst.
			 *
			 * **Und die Milderung war nicht umsonst zu haben.** Rz. 84 ad
			 * Art. 712g im Wortlaut: «Durch analoge Anwendung von Art. 712g Abs. 2
			 * ist eine solche Erleichterung einstimmig zu beschliessen, weil sie
			 * den Schutz der Minderheit verringert.» Wer eine mildere Klausel im
			 * Reglement findet, weiss damit noch nicht, dass sie gilt.
			 *
			 * **Und der Satz nennt keine Fundstelle** (Code-Review 23.09.2026,
			 * M-2). Ein erster Entwurf schrieb «(Rz. 84 ad Art. 712g)» hierher.
			 * Dieser Zweig gilt aber für jeden Knoten mit `nur_mildern` in **jeder**
			 * Fassung, und in den Fassungen 2026-08-15 bis 2026-09-21 trägt ihn auch
			 * `k-baulich-luxurioes-ausweg`, dessen Rechtsgrundlage Art. 647e Abs. 2
			 * ist. Der hätte dann eine Randziffer zu einer Norm bekommen, die ihn
			 * nicht betrifft. Die Bedingung für die Milderung steht deshalb im
			 * Hinweis der einzelnen Karte, wo sie zur Rechtsgrundlage passt.
			 *
			 * Bis 2026-10-05 trägt nur `k-reglement-normal` dieses Verhalten, ab
			 * 2026-10-06 trägt es keiner mehr (dort `einordnen`); ausgelieferte
			 * Fassungen sind unveränderlich und tragen es weiter (AD-4).
			 */
			/*
			 * **Der erste Versuch ersetzte die Rechtsbehauptung durch eine falsche
			 * Verhaltensbehauptung** (Gegenprüfung 23.09.2026, S-1). Er lautete
			 * «Eine mildere Regel setzt dieses Werkzeug hier durch, eine strengere
			 * nicht». Die erste Hälfte stimmt nicht: `regelStrengerAlsGesetz` gibt
			 * `null` zurück, sobald Kopf- oder Quotenbasis abweichen, und
			 * `wendeReglementAn` sperrt bei allem, was **nicht** `false` ist. Eine
			 * mildere Regel mit anderer Bezugsgrösse wird also ebenfalls nicht
			 * angewandt; der Kommentar dort sagt es wörtlich.
			 *
			 * **Und die Streitfrage gehört nicht in diesen Satz** (S-1, M-3). Sie
			 * hängt an Art. 712g Abs. 3; `k-baulich-luxurioes-ausweg` steht auf
			 * Art. 647e Abs. 2, wo Rz. 54 die Sache ohne Streit führt. Derselbe
			 * Grund, aus dem hier keine Randziffer steht: Der Zweig gilt für jeden
			 * Knoten mit `nur_mildern` in jeder Fassung.
			 *
			 * Was bleibt, ist eine Aussage über das Werkzeug, die für alle drei
			 * Fälle stimmt. Das Rechtliche steht im Hinweis der einzelnen Karte.
			 */
			/*
			 * **Der Verweis auf den Hinweis steht nur, wenn es einen gibt**
			 * (Gegenprüfung 23.09.2026, S3). `k-reglement-normal` bekam seine
			 * Hinweise erst mit der Fassung 2026-09-22; in den Fassungen
			 * 2026-08-15, -08-16 und -09-21 hat der Knoten gar keine, und der
			 * Verweis zeigte dort auf einen leeren Abschnitt. Dieselbe Rückwirkung
			 * auf eingefrorene Fassungen, die schon die Randziffer aus diesem Satz
			 * vertrieben hat.
			 */
			/*
			 * **Ab 2026-10-15 trägt `nur_mildern` der Ausweg der luxuriösen
			 * Massnahme**, mit Rechtssatz, und dort ohne den Grundtext: «das
			 * gesetzliche gilt nur, wenn dort nichts anderes steht» widerspräche
			 * «nicht erhöhen» (Laien- und Fachprüfung Runde 2, B7 und B6, wie an
			 * `vereinbart`). Der Satz zu Rz. 54 «ohne Streit» weiter oben gilt seit
			 * dieser Fassung nicht mehr: Ob Abs. 2 zwingend ist und ob ein
			 * Reglement senken darf, ist umstritten (Rechtssatz ab 2026-10-16).
			 */
			if (knoten.reglementsrecht) {
				return (
					'Dieses Werkzeug wendet eine hinterlegte Regel hier nur an, wenn sie nachweislich ' +
					'nicht strenger ist als das Gesetz und dieselbe Bezugsgrösse hat. ' +
					`${knoten.reglementsrecht} Enthält Ihr Reglement hier eine mildere Bestimmung, ` +
					'hinterlegen Sie sie vor dem Versand der Einladung und halten Sie in der Fundstelle ' +
					`fest, wie sie eingeführt wurde. ${FOLGE_DER_WAHL}`
				);
			}
			return (
				rw.reglementsvorbehalt +
				' Dieses Werkzeug wendet Ihre Regel hier nur an, wenn sie nachweislich nicht ' +
				'strenger ist als das Gesetz. Eine strengere setzt es nicht durch, und eine mit ' +
				'anderer Bezugsgrösse lässt sich nicht damit vergleichen.' +
				(knoten.hinweise?.length ? ' Was rechtlich gilt, steht im Hinweis zu dieser Karte.' : '')
			);
		case 'nur_verschaerfen':
			/*
			 * **Das Spiegelbild von `nur_mildern`** (ab Fassung 2026-10-20, Einsprache
			 * nach Art. 712c Abs. 2). Was das Werkzeug tut, und der Rechtssatz des
			 * Knotens dazu; ohne Rechtssatz der Standardsatz davor, wie bei
			 * `nur_mildern`.
			 */
			return (
				`${knoten.reglementsrecht ?? rw.reglementsvorbehalt} ` +
				'Dieses Werkzeug wendet eine Regel hier nur an, wenn sie für genau diesen Fall hinterlegt ' +
				'ist und in keiner Hinsicht milder ist als das Gesetz. Hinterlegen Sie nur ein Mehr, das so ' +
				'zustande kam. Kann es eine Bestimmung nicht einordnen, zählt es nach dem ' +
				'Gesetz; ob Ihre Bestimmung trotzdem gilt, klärt das nicht.'
			);
		case 'einordnen':
			/*
			 * **Eine Aussage über das Werkzeug, keine über die Rechtslage**, aus
			 * demselben Grund wie bei `nur_mildern` oben: Ob eine Erschwerung oder
			 * eine Erleichterung rechtlich gilt, ist umstritten und steht im Hinweis
			 * der einzelnen Karte (Produktentscheid 27.09.2026).
			 */
			return (
				rw.reglementsvorbehalt +
				' Dieses Werkzeug wendet Ihre Regel hier an, wenn sie in jeder Hinsicht strenger ' +
				'oder in jeder Hinsicht milder ist als das Gesetz. Ist sie in einem Punkt strenger ' +
				'und in einem anderen milder, rechnet es nach dem Gesetz und nennt Ihre Regel dazu, ' +
				'ohne nach ihr zu rechnen; ' +
				// Endfassung Block C, Abschnitt 7: nicht «nach jeder Lesart», denn die
				// Zählweise der Köpfe ist eine eigene Lesart.
				'erreicht ein Beschluss beide, kommt es auf den Unterschied zwischen Ihrer Regel und dem Gesetz nicht an.' +
				(knoten.hinweise?.length ? ' Was rechtlich gilt, steht im Hinweis zu dieser Karte.' : '')
			);
		default:
			return rw.reglementsvorbehalt;
	}
}

/**
 * Ab welcher Fassung der Kasten «Reglement» gegliedert ist (Schritt 8, Produktentscheid 02.12.2026): offen, was gilt
 * und was die Leitung tut, aufklappbar die Einzelheiten. Die Karte trägt dann `reglementskasten`, und
 * `reglementsvorbehalt` ist dessen Text in einem Stück (`kastenText`). Ältere Fassungen behalten ihren Kasten wortgleich (AD-4, Entscheid 0079); darüber wacht
 * `tests/domain/kasten-eingefroren.test.ts`.
 */
export const KASTEN_GEGLIEDERT_AB = '2026-12-20';

export function kastenGegliedertAb(fassung: string | undefined): boolean {
	return fassung !== undefined && istKalendertag(fassung) && fassung >= KASTEN_GEGLIEDERT_AB;
}

/**
 * Der gegliederte Kasten «Reglement» (ab `KASTEN_GEGLIEDERT_AB`). `gilt` und `tun` stehen offen, `einzelheiten`
 * zum Aufklappen. `gilt` ist nie leer: Eine Karte mit Kasten sagt zuerst, was gilt.
 */
export interface Reglementskasten {
	gilt: string;
	tun: string | null;
	einzelheiten: string | null;
}

/** Der Kasten in einem Stück, in der Reihenfolge der Abschnitte; so steht er in `reglementsvorbehalt`. */
export function kastenText(kasten: Reglementskasten): string {
	return [kasten.gilt, kasten.tun, kasten.einzelheiten].filter((t): t is string => !!t).join(' ');
}

/**
 * Was die Leitung an einer Karte mit vereinbarter Ordnung tut, offen im gegliederten Kasten (Schritt 8). Das Tun im
 * Einzelnen (`tunBeiVereinbart`) steht danach unter «Einzelheiten».
 */
export const TUN_VEREINBART =
	'Klären Sie vor der Einladung, wie eine abweichende Bestimmung eingeführt wurde; hinterlegen Sie sie, wenn alle ' +
	'Eigentümer ihr zugestimmt haben oder sie im Begründungsakt steht.';
/** Dasselbe an der Karte, die nur eine Regel für genau diesen Fall anwendet (`regelNurFallgenau`). */
export const TUN_VEREINBART_FALLGENAU =
	'Meint eine Bestimmung Ihres Reglements klar auch diese Erweiterung, hinterlegen Sie sie für diesen Fall, wenn ' +
	'alle ihr zugestimmt haben oder sie im Begründungsakt steht.';
/** Dasselbe an der Zweckbestimmung, wo das Gesetz die Zustimmung aller verlangt und nur eine Regel für genau diesen Fall greift. */
export const TUN_VEREINBART_ZWECK =
	'Regelt Ihr Reglement die Zweckbestimmung selbst, hinterlegen Sie die Bestimmung für genau diesen Fall, wenn ' +
	'alle ihr zugestimmt haben oder sie im Begründungsakt steht.';
/** Was Votum mit der hinterlegten Bestimmung tut, und wo die Wahl erklärt ist. */
export const TUN_VEREINBART_WAHL =
	'Sonst ist nicht jede Wahl gleich sicher; welche sicherer ist und wann Votum eine hinterlegte Bestimmung nicht ' +
	'anwendet, steht unter «Einzelheiten».';
/** Dasselbe am Ausweg der luxuriösen Massnahme, wo nur eine mildere Bestimmung angewandt wird (`nur_mildern`). */
export const TUN_AUSWEG =
	'Enthält Ihr Reglement hier eine mildere Bestimmung, hinterlegen Sie sie, wenn alle ihr zugestimmt haben oder sie ' +
	'im Begründungsakt steht, und nennen das in der Fundstelle.';
/**
 * An der notwendigen Massnahme statt `TUN_VEREINBART_WAHL`: was die Leitung im Saal und danach tut, wenn sie eine
 * strengere Bestimmung kennt, die nicht hinterlegt ist (`NICHT_HINTERLEGT_NOTWENDIG`, kürzer; Fachprüfung Schritt 8,
 * S8F-2). Die Wahl selbst steht unter «Einzelheiten».
 */
export const TUN_NOTWENDIG_NICHT_HINTERLEGT =
	'Kennen Sie eine strengere Bestimmung, die nicht hinterlegt ist, sagen Sie vor der Abstimmung an, dass nach dem ' +
	'Gesetz gezählt wird, und halten Sie fest, ob der Antrag sie erreicht. Verfehlt ein angenommener Antrag sie, ' +
	'lassen Sie vor Ablauf der Anfechtungsfrist nur ausführen, was einen drohenden Schaden abwendet. Die ' +
	// Fachprüfung Schritt 8, Runde 3, S8F-R3-1: Dauer und Beginn, wie unter einer angewandten Regel.
	'Anfechtungsfrist dauert einen Monat; für Abwesende ohne Vertretung beginnt sie in der Regel erst, wenn sie das ' +
	'Protokoll erhalten haben.';

/** Was Votum an einer gesperrten Karte mit Rechtssatz tut (`reglementssatz`, `gesperrt_zwingend`). */
const WERKZEUG_ZWINGEND =
	'Eine Reglements- oder Begründungsakt-Bestimmung, die etwas anderes vorsieht, wendet dieses Werkzeug nicht an; ' +
	'ausgezählt wird nach dem Gesetz.';
/** Dasselbe an `gesperrt_vereinbarung`. */
const WERKZEUG_VEREINBARUNG =
	'Eine abweichende Reglementsbestimmung wendet dieses Werkzeug hier nicht an; gezählt wird nach dem Gesetz.';

/**
 * Rat, der nicht den Abend betrifft, und der ab 2026-12-20 im Handbuch steht statt im Kasten (Schritt 8, Frage 2):
 * je Stück der erste und der letzte Satz, wie sie im Kasten stehen, und der Verweis, der an ihre Stelle tritt.
 * Ein Stück, das in einem Kasten nicht vorkommt, ändert ihn nicht; dass jedes irgendwo greift, prüft
 * `tests/domain/fassung-2026-12-20.test.ts`. Im Handbuch stehen dieselben Sätze, drei mit angepasstem Bezug.
 */
export const IM_HANDBUCH: readonly { anfang: string; ende: string; verweis: string }[] = [
	{
		anfang: 'Begründungsakt, Reglement und alte Protokolle hat oft die Bewirtschaftung',
		ende: 'eine Auskunft des Grundbuchamts kann einige Wochen dauern.',
		verweis:
			'Wo Sie Begründungsakt, Reglement und Protokolle finden und welche Fassung gilt, steht im Handbuch unter ' +
			'«Wo Sie nachsehen, wie eine Bestimmung eingeführt wurde».'
	},
	{
		anfang: 'Die Frist, den Beschluss anzufechten, mit dem',
		ende: 'Ein Schreiben an die Verwaltung genügt nicht.',
		verweis:
			'Wie und bis wann sich der Beschluss anfechten lässt, mit dem eine solche Bestimmung eingeführt wurde, steht ' +
			'im Handbuch unter «Die Einführung einer Bestimmung anfechten».'
	},
	{
		anfang: 'Das Gesuch geht direkt an das Gericht am Ort der Liegenschaft',
		ende: 'für zwei Verfahren nebeneinander erst recht.',
		verweis:
			'Wie das Gesuch aussieht und bis wann es sicher ist, steht im Handbuch unter «Notwendige Massnahme: das ' +
			'Gesuch an das Gericht».'
	},
	{
		anfang: 'Ganz beenden lässt sich die Unsicherheit',
		ende: 'ist sie nichtig, nützt die Zustellung nichts.',
		verweis:
			'Wie sich die Unsicherheit über die Einführung beenden lässt, steht im Handbuch unter «Notwendige ' +
			'Massnahme: die Unsicherheit beenden».'
	}
];

/**
 * Die Sätze eines Kastentexts, geteilt wie in `scripts/lib/textform.mjs` (`saetze`): an Satzzeichen mit Leerraum
 * danach, aber nicht hinter den Abkürzungen der Fundstellen. Der Kern lädt nichts aus `scripts/`, deshalb hier
 * eigens; dass beide gleich teilen, prüft `tests/domain/fassung-2026-12-20.test.ts`.
 */
const ABKUERZUNG_IM_KASTEN = /(?:^|[\s(«„])(?:S|Rz|Art|Abs|Ziff|Bst|Fn|Nr|E|f|ff|i\.V\.m)\.$/;
export function kastensaetze(text: string): string[] {
	const raus: string[] = [];
	for (const teil of text.split(/(?<=[.!?])\s+/)) {
		const vorher = raus[raus.length - 1];
		if (vorher !== undefined && ABKUERZUNG_IM_KASTEN.test(vorher)) raus[raus.length - 1] = `${vorher} ${teil}`;
		else if (teil.trim()) raus.push(teil);
	}
	return raus;
}

/** Unter einer hinterlegten Regel offen, wo immer sie im Text stehen: was gezählt wird. */
const IMMER_OFFEN = [
	/^Ausgezählt wird nach dem Gesetz\.$/,
	/^Gezählt wird nach dem Gesetz\.$/,
	// An der Fondsregel die Bedingung, auf die «Trifft die Bedingung zu» zeigt, und wonach sonst gezählt wird
	// (Laienprüfung Schritt 8, Runde 2, S8L-R2-1).
	/^Steht Ihre Regel in der ursprünglichen Fassung des Begründungsakts oder haben ihr alle Eigentümer zugestimmt, gilt sie auch nach der strengeren Auffassung\.$/,
	/^Nach der strengeren Auffassung gilt auch eine strengere Regel nur sicher, wenn/,
	/^Sonst wird nach dem Erfordernis dieser Karte ausgezählt\.$/
];
/**
 * Unter einer hinterlegten Regel unter «Was Sie tun», wo immer sie im Text stehen: der Saal, der Vermerk im Protokoll,
 * der Vollzug, und wie eine Regel, die hier nicht greift, doch angewandt wird (Laienprüfung Schritt 8, S8L-1, S8L-2).
 */
const IMMER_TUN = [
	/^Wird eine abweichende Bestimmung im Saal eingewendet, halten Sie den Einwand im Protokoll fest\.$/,
	/^Sagen Sie (?:vor der Abstimmung )?an\b/,
	/^Fällt das Ergebnis nach Ihrer Bestimmung anders aus als nach dem Gesetz, halten Sie im Protokoll fest/,
	// Codeprüfung Schritt 8, Block 3, zweiter Durchgang, M3: Unter einer angewandten Regel ist das der Satz für den Saal.
	/^Wird im Saal bestritten, dass Ihre Bestimmung so eingeführt wurde, halten Sie den Einwand im Protokoll fest\.$/,
	/^Erreicht ein Antrag nur Ihre Bestimmung, nicht die Zustimmung aller, halten Sie das im Protokoll fest/,
	/^Erreicht ein angenommener Beschluss das gesetzliche Erfordernis nicht sicher/,
	/^Meint sie diese Erweiterung klar mit\b/,
	/^Trifft die Bedingung zu, setzen Sie auf der Seite «Reglement»/,
	/^Eine Abweichung davon wendet dieses Werkzeug nur an, wenn Ihr Reglement die Zweckbestimmung selbst regelt/,
	// Fachprüfung Schritt 8, S8F-4, und Laien Runde 2, S8L-R2-2: an der Fondsregel, was mit einer schon freigegebenen
	// Einladung gilt (der Weg im Saal dazu steht unter «Einzelheiten»), und unter der strengeren Regel der Vermerk.
	/^Ist die Einladung schon freigegeben, zählt Votum für diese Versammlung nach dem Mehr, das beim Traktandum steht/,
	/^Trifft das zu, setzen Sie auf der Seite «Reglement» das Häkchen/,
	/^Erreicht ein Antrag das Mehr dieser Karte, aber nicht das Ihrer Regel/
];

/**
 * Wie viele Sätze unter einer hinterlegten Regel offen stehen: sechs wie ohne Regel und der Kopfsatz, der die Regel mit
 * ihrer Fundstelle nennt (Fachprüfung Schritt 8, S8F-4: Zählung und Weg im Saal gehören offen dazu).
 */
export const OFFEN_UNTER_REGEL = 7;

/** Ein Satz, der an den vorigen anschliesst und mit ihm unter «Was Sie tun» steht. */
const FOLGESATZ = /^(?:Tun Sie das|Halten Sie (?:das|es|dann)|Haben ihr alle zugestimmt oder steht sie im Begründungsakt|Die Anfechtungsfrist dauert einen Monat|Sonst rechnet Votum trotzdem nach Ihrer Regel)\b/;

/**
 * Lange Sätze im Kasten unter einer hinterlegten Regel, ab 2026-12-20 geteilt (Schritt 8, Frage 4; Ausnahmeliste
 * `scripts/texte-ausnahmen.tsv`, Bestand A6). Die Fassungen bis 2026-12-19 behalten ihren Wortlaut (Kriterium 2), die
 * Ausnahmezeilen bleiben deshalb stehen.
 */
export const GETEILT_IM_KASTEN: readonly (readonly [string, string])[] = [
	[
		// Fachprüfung Schritt 8, Runde 2, S8F-R2-1: hinterlegen nur mit der Bedingung, nicht weil die Einführung bekannt ist.
		'Meint sie diese Erweiterung klar mit, hinterlegen Sie sie vor dem Versand der Einladung für genau diesen Fall; ' +
			'ein bestehendes Traktandum ziehen Sie danach nach.',
		'Meint sie diese Erweiterung klar mit und haben ihr alle zugestimmt oder steht sie im Begründungsakt, hinterlegen ' +
			'Sie sie für genau diesen Fall. Tun Sie das vor dem Versand der Einladung; ein bestehendes Traktandum ziehen Sie ' +
			'danach nach.'
	],
	[
		// Der Vollzug unter einer angewandten Regel (Laienprüfung Schritt 8, S8L-1): offen unter «Was Sie tun».
		'Anfechtungsfrist von einem Monat; für Abwesende ohne Vertretung beginnt sie in der Regel erst,',
		'Anfechtungsfrist. Die Anfechtungsfrist dauert einen Monat; für Abwesende ohne Vertretung beginnt sie in der ' +
			'Regel erst,'
	],
	[
		// Der Satz danach zeigte mit «es» auf das Protokoll im Satz davor, der unter «Was Sie tun» steht
		// (Codeprüfung Schritt 8, Block 3, zweiter Durchgang, H1).
		'Stellen Sie es deshalb rasch und nachweisbar zu',
		'Stellen Sie das Protokoll rasch und nachweisbar zu'
	],
	[
		// Dritter Codedurchgang Schritt 8, M1: die Sätze zur Fondsregel einzeln lesbar, wo sie offen und zugeklappt stehen.
		'bis Sie es so neu herleiten.',
		'bis Sie es mit «Erfordernis neu herleiten» neu herleiten.'
	],
	['Ist sie auch schon verschickt,', 'Ist die Einladung auch schon verschickt,'],
	['Ist sie noch nicht verschickt,', 'Ist die Einladung noch nicht verschickt,'],
	[
		// Dritter Codedurchgang Schritt 8, N4: «dort» zeigte nach dem Verweis ins Handbuch auf das Handbuch.
		'Ein bestehendes Traktandum ziehen Sie dort nach,',
		'Ein bestehendes Traktandum ziehen Sie auf der Reglementsseite nach,'
	],
	[
		'Eine Abweichung davon wendet dieses Werkzeug nur an, wenn Ihr Reglement die Zweckbestimmung selbst regelt und ' +
			'Sie diese Bestimmung auf der Reglementsseite für genau diesen Fall hinterlegen, vor dem Versand der ' +
			'Einladung; ein bestehendes Traktandum ziehen Sie danach nach.',
		'Eine Abweichung davon wendet dieses Werkzeug nur an, wenn Ihr Reglement die Zweckbestimmung selbst regelt. ' +
			'Haben ihr alle zugestimmt oder steht sie im Begründungsakt, hinterlegen Sie sie dann für genau diesen Fall. ' +
			'Tun Sie das vor dem Versand der Einladung; ein bestehendes Traktandum ziehen Sie danach nach.'
	],
	[
		'Sie wird hier nicht angewandt: Sie lässt sich nicht eindeutig als strenger oder als milder einordnen als das ' +
			'Gesetz, zum Beispiel weil sie bei den Köpfen mehr verlangt, bei den Wertquoten aber weniger, oder weil sie ' +
			'einen höheren Anteil verlangt, ihn aber nur an den Anwesenden misst.',
		'Sie wird hier nicht angewandt: Sie lässt sich nicht eindeutig als strenger oder als milder einordnen als das ' +
			'Gesetz. Das ist etwa so, wenn sie bei den Köpfen mehr verlangt, bei den Wertquoten aber weniger, oder wenn ' +
			'sie einen höheren Anteil verlangt, ihn aber nur an den Anwesenden misst.'
	],
	[
		'Sie wird hier nicht angewandt: Sie lässt sich nicht eindeutig als strenger oder als milder einordnen als das ' +
			'Gesetz, weil sie die Köpfe nicht zählt, die das Gesetz hier verlangt, dafür aber Wertquoten, die das Gesetz ' +
			'hier nicht zählt.',
		'Sie wird hier nicht angewandt: Sie lässt sich nicht eindeutig als strenger oder als milder einordnen als das ' +
			'Gesetz. Sie zählt die Köpfe nicht, die das Gesetz hier verlangt, dafür aber Wertquoten, die das Gesetz hier ' +
			'nicht zählt.'
	]
];

/**
 * Der gegliederte Kasten unter einer hinterlegten Regel (ab 2026-12-20, Schritt 8, Produktentscheid 02.12.2026 «mit
 * Regel mitgliedern»). Keine neue Aussage, nur die Ordnung, und die Reihenfolge der Sätze bleibt in jedem Abschnitt:
 *  - «Was gilt»: der Kopfsatz mit der Regel und ihrer Fundstelle, wie lang er auch ist, und der Satz danach (ob die
 *    Regel gilt oder das gesetzliche Erfordernis), wenn er nicht über 180 Zeichen hat; dann die Kurzfassung des Knotens,
 *    wenn sie neben dem Übrigen in `OFFEN_UNTER_REGEL` passt, und weitere Sätze vor dem Rechtssatz, solange Platz ist;
 *    dahinter die Kurzfassung des
 *    Knotens (`reglementskurz`) und die Sätze aus `IMMER_OFFEN`;
 *  - «Was Sie tun»: die Sätze aus `IMMER_TUN`;
 *  - «Einzelheiten»: alles Übrige, ohne den Rat, der ins Handbuch gewandert ist (`imHandbuch`).
 */
export function gegliederterRegeltext(
	text: string,
	karte: Pick<Ergebniskarte, 'reglementsrecht' | 'reglementskern' | 'reglementskurz'>,
	/** Die Fundstelle der Regel: Sie kann Punkte tragen («lit. b», «1. Mai»), der Kopfsatz endet erst hinter ihr. */
	fundstelle?: string
): Reglementskasten {
	const geteilt = GETEILT_IM_KASTEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), text);
	const anker = [karte.reglementskern, karte.reglementsrecht].find((t): t is string => !!t && geteilt.includes(t));
	const vorRecht = anker ? geteilt.slice(0, geteilt.indexOf(anker)) : geteilt;
	const nachFundstelle = fundstelle && vorRecht.includes(`(${fundstelle})`) ? vorRecht.indexOf(`(${fundstelle})`) + fundstelle.length + 2 : -1;
	// Hinter der Fundstelle teilt der Satzteiler wie überall; nur die Fundstelle selbst bleibt ganz (Codeprüfung N1).
	const nachKopf = nachFundstelle < 0 ? [] : kastensaetze(vorRecht.slice(nachFundstelle));
	const kopfteil =
		nachFundstelle < 0 || nachKopf.length === 0
			? kastensaetze(vorRecht)
			: [`${vorRecht.slice(0, nachFundstelle)}${nachKopf[0]}`, ...nachKopf.slice(1)];
	const rechtsteil = kastensaetze(anker ? geteilt.slice(geteilt.indexOf(anker)) : '');
	const kurzfassung = anker && karte.reglementskurz ? kastensaetze(karte.reglementskurz) : [];
	const alle = [...kopfteil, ...rechtsteil];
	// Ein Folgesatz («Tun Sie das …») geht mit dem Satz, an den er anschliesst.
	const tun: string[] = [];
	for (const [i, satz] of alle.entries()) {
		const vorher = alle[i - 1];
		if (IMMER_TUN.some((m) => m.test(satz)) || (FOLGESATZ.test(satz) && vorher !== undefined && tun.includes(vorher))) tun.push(satz);
	}
	const auchOffen = alle.filter((s) => IMMER_OFFEN.some((m) => m.test(s)));
	const gezogen = new Set([...tun, ...auchOffen]);
	const kopfsaetze = kopfteil.filter((s) => !gezogen.has(s));
	// Vorrang: der Kopfsatz und der Satz danach, dann Tun und was gezählt wird, dann die Kurzfassung, wenn
	// sie noch in `OFFEN_UNTER_REGEL` passt (sie fasst nur den Rechtssatz unter «Einzelheiten» zusammen), dann weitere Kopfsätze.
	const fest = Math.min(kopfsaetze.length, kopfsaetze[1] !== undefined && zeichenzahl(kopfsaetze[1]) <= 180 ? 2 : 1);
	const kurz = fest + tun.length + auchOffen.length + kurzfassung.length <= OFFEN_UNTER_REGEL ? kurzfassung : [];
	let platz = OFFEN_UNTER_REGEL - fest - kurz.length - tun.length - auchOffen.length;
	const offen: string[] = [];
	const weiter: string[] = [];
	for (const [i, satz] of kopfsaetze.entries()) {
		// Der Kopfsatz nennt die Regel mit ihrer Fundstelle, die die Gemeinschaft eingibt; er steht immer offen, der zweite
		// (ob sie gilt, oder das gesetzliche Erfordernis) auch, wenn er nicht zu lang ist.
		if (i < fest || (weiter.length === 0 && platz > 0 && zeichenzahl(satz) <= 180)) {
			if (i >= fest) platz--;
			offen.push(satz);
		} else weiter.push(satz);
	}
	const einzelheiten = [...weiter, ...rechtsteil.filter((s) => !gezogen.has(s))].join(' ');
	return {
		gilt: [...offen, ...kurz, ...auchOffen].join(' '),
		tun: tun.length ? tun.join(' ') : null,
		einzelheiten: einzelheiten ? imHandbuch(einzelheiten) : null
	};
}

/**
 * Ersetzt in `text` jedes Stück aus `IM_HANDBUCH`, das darin steht, durch seinen Verweis, und teilt die Sätze aus
 * `GETEILT_IM_KASTEN`: Beides gilt für den gegliederten Kasten mit und ohne Regel.
 */
export function imHandbuch(text: string): string {
	let t = GETEILT_IM_KASTEN.reduce((x, [alt, neu]) => x.split(alt).join(neu), text);
	for (const { anfang, ende, verweis } of IM_HANDBUCH) {
		const von = t.indexOf(anfang);
		if (von < 0) continue;
		const bis = t.indexOf(ende, von);
		if (bis < 0) throw new Error(`Kasten: «${anfang.slice(0, 40)}…» steht ohne sein Ende «${ende.slice(0, 40)}…».`);
		t = t.slice(0, von) + verweis + t.slice(bis + ende.length);
	}
	return t;
}

/**
 * Der gegliederte Kasten eines Knotens ab `KASTEN_GEGLIEDERT_AB`, ohne hinterlegte Regel (Schritt 8). Offen steht, was
 * gilt und was die Leitung tut, zusammen höchstens sechs Sätze; unter «Einzelheiten» steht, was der Kasten bis
 * 2026-12-19 im Ganzen sagte, ohne den Rat, der ins Handbuch gewandert ist (`imHandbuch`). Den Stand («keine
 * Abweichung hinterlegt») stellt `karteMitReglement` zu «Was gilt».
 */
function reglementskasten(rw: Regelwerk, knoten: Ergebnisknoten): Reglementskasten {
	const recht = knoten.reglementsrecht;
	const kurz = knoten.reglementskurz;
	if (sperreNachLehre(knoten)) return { gilt: reglementssatz(rw, knoten), tun: null, einzelheiten: null };
	switch (knoten.reglementsverhalten) {
		case 'vereinbart':
			if (kurz && knoten.reglementskern && recht?.startsWith(knoten.reglementskern)) {
				return {
					gilt: kurz,
					tun: `${
						!regelNurFallgenau(knoten) ? TUN_VEREINBART : knoten.typ === 'einstimmigkeit' ? TUN_VEREINBART_ZWECK : TUN_VEREINBART_FALLGENAU
					} ${knoten.id === NOTWENDIGE_MASSNAHME_KNOTEN ? TUN_NOTWENDIG_NICHT_HINTERLEGT : TUN_VEREINBART_WAHL}`,
					// Wie bis 2026-12-19 in einem Stück: Kern, Tun im Einzelnen, Rest des Rechtssatzes.
					einzelheiten: imHandbuch(reglementssatz(rw, knoten))
				};
			}
			break;
		case 'nur_mildern':
			if (kurz && recht) {
				const satz = reglementssatz(rw, knoten);
				const tun = satz.indexOf('Enthält Ihr Reglement hier eine mildere Bestimmung');
				const folge = satz.indexOf(FOLGE_DER_WAHL);
				if (tun < 0 || folge < tun) break;
				// Offen das Hinterlegen und was Votum tut; die Folgen der Wahl unter «Einzelheiten», hinter dem Rechtssatz.
				return {
					gilt: kurz,
					tun: `${TUN_AUSWEG} ${TUN_VEREINBART_WAHL}`,
					einzelheiten: imHandbuch(`${satz.slice(0, tun).trim()} ${satz.slice(tun, folge).trim()} ${FOLGE_DER_WAHL}`)
				};
			}
			break;
		case 'gesperrt_zwingend':
		case 'gesperrt_vereinbarung':
			if (recht) {
				const werkzeug = knoten.reglementsverhalten === 'gesperrt_zwingend' ? WERKZEUG_ZWINGEND : WERKZEUG_VEREINBARUNG;
				return kurz
					? { gilt: `${kurz} ${werkzeug}`, tun: EINWAND_IM_SAAL, einzelheiten: imHandbuch(recht) }
					: { gilt: `${recht} ${werkzeug}`, tun: EINWAND_IM_SAAL, einzelheiten: null };
			}
			break;
		case 'einordnen': {
			// Der lange Satz zur gemischten Regel unter «Einzelheiten»; das Übrige offen.
			const satz = reglementssatz(rw, knoten);
			const lang = satz.indexOf('Ist sie in einem Punkt strenger und in einem anderen milder');
			const hinweis = ' Was rechtlich gilt, steht im Hinweis zu dieser Karte.';
			if (lang < 0) break;
			const mitHinweis = satz.endsWith(hinweis);
			const ohneHinweis = mitHinweis ? satz.slice(0, -hinweis.length) : satz;
			return {
				gilt: `${ohneHinweis.slice(0, lang).trim()}${mitHinweis ? hinweis : ''}`,
				tun: null,
				einzelheiten: ohneHinweis.slice(lang)
			};
		}
		case 'nur_verschaerfen': {
			const satz = reglementssatz(rw, knoten);
			const tun = satz.indexOf('Hinterlegen Sie nur ein Mehr, das so zustande kam.');
			const rest = satz.indexOf('Kann es eine Bestimmung nicht einordnen');
			if (tun < 0 || rest < tun) break;
			return { gilt: satz.slice(0, tun).trim(), tun: satz.slice(tun, rest).trim(), einzelheiten: satz.slice(rest) };
		}
	}
	return { gilt: reglementssatz(rw, knoten), tun: null, einzelheiten: null };
}

/**
 * Ab dieser Fassung trägt die Erklärung des Wortlauts an einer Karte mit gesetzlichem qualifiziertem Mehr den Satz zur
 * Kopfstimme je Einheit am qualifizierten Mehr (`L11_JE_EINHEIT_QUALIFIZIERT`), auch wo ihr Artikel den Satz zum
 * einfachen Mehr führt (Auftrag `.auftraege/2026-11-28-votum-k6-vor-prod.md`). Der Fall: die gewöhnliche Zuständigkeit
 * unter L2 «Qualifiziertes Mehr» liest Art. 647a Abs. 2 und sagte «zählen Sie auch hier je Einheit», während Votum
 * dort ohne «Gilt auch für das qualifizierte Mehr» je Eigentümer zählt (`qualifiziertJeEigentuemer`). Ältere Fassungen
 * zeigen ihren Wortlaut wie bisher (AD-4).
 */
export const QUALIFIZIERT_AM_WORTLAUT_AB = '2026-12-18';

/*
 * Die Erklärung zum Wortlaut «aller Miteigentümer», je Artikel (Fachprüfung
 * Block 3, Befund 2): Die bisherige Erklärung belegt die Zählung nach den
 * Anwesenden mit Art. 647b, 647d, 647e und BGE 144 III 510 zu Art. 647d; an
 * Art. 647a Abs. 2 trägt das nicht. Seit der Fassung 2026-10-30 führt jede
 * Fassung die Erklärung je Artikel (`wortlautErklaerungJeArtikel`); fehlt
 * der Eintrag, bleibt die bisherige (`wortlautErklaerung`), etwa an
 * Art. 647c, für den nicht geprüft ist, was trägt.
 */
function wortlautErklaerungJeArtikel(rw: Regelwerk, knoten: Ergebnisknoten): string {
	const text = wortlautErklaerungDesArtikels(rw, knoten);
	if (knoten.typ !== 'qualifiziertes_mehr' || !istKalendertag(rw.fassung) || rw.fassung < QUALIFIZIERT_AM_WORTLAUT_AB) {
		return text;
	}
	return text.split(L11_JE_EINHEIT).join(L11_JE_EINHEIT_QUALIFIZIERT);
}

function wortlautErklaerungDesArtikels(rw: Regelwerk, knoten: Ergebnisknoten): string {
	const artikel = rw.wortlautArtikel.find((a) => knoten.rechtsgrundlage.startsWith(a));
	/*
	 * **Unter «Alle Eigentümer» die Fassung 4c** (L13, Endfassung Block C,
	 * Abschnitt 4): Zählt der Knoten die Köpfe an allen Eigentümern, hat ihn
	 * `knotenNachZaehlweise` getauscht. An Art. 647d bleibt es bei 4a; dort
	 * tauscht L13 nicht.
	 */
	const alle = rw.wortlautErklaerungJeArtikelAlle;
	if (alle && artikel && knoten.kopfbasis === 'alle_eigentuemer' && alle[artikel]) return alle[artikel];
	const eigen = rw.wortlautErklaerungJeArtikel;
	if (eigen && artikel && eigen[artikel]) return eigen[artikel];
	return rw.wortlautErklaerung;
}

/**
 * **Die Karte einer Miteigentümergemeinschaft, als letzter Schritt** nach
 * `karteMitReglement` und `karteMitEnthaltung` (Codeprüfung zum zweiten Schnitt,
 * Lauf 2, M3: Die Regelkarte liest `reglementsrecht` und setzt den Einwand neu;
 * die Bereinigung gehört deshalb ans Ende, nicht in `ergebniskarte`).
 *
 * Ohne die Absätze des Stockwerkeigentums zu Einwand und Reglementsrecht
 * (Fachprüfung Runde 1, Z-2 und Z-3: Art. 712g, Rz. 230 ad Art. 712m, die
 * Monatsfrist als Rechtslage) und ohne Hinweis auf die Seite «Lesarten», wo die
 * Lesarten fest stehen. Ohne erfasste Regel der Satz zur Ordnung; mit einer, auch
 * einer nicht angewandten, bleibt der Satz, warum sie (nicht) gilt (Lauf 3, M6). Nennt die
 * Karte noch eine Monatsfrist, sagt der letzte Hinweis, dass sie im Miteigentum
 * der sichere Weg ist; der Freigabevermerk nennt an jeder Fassung eine und
 * zählt dafür nicht (Fachprüfung Runde 2).
 */
export function karteImMiteigentum<K extends Ergebniskarte>(karte: K, mitRegel: boolean): K {
	const { einwandImSaal: _einwand, reglementsrecht: _recht, reglementskern: _kern, reglementskurz: _kurz, ...ohne } = karte;
	void _einwand;
	void _recht;
	void _kern;
	void _kurz;
	const hinweise = karte.hinweise.filter((h) => !h.includes('«Lesarten»'));
	const hinweiseUnterRegel = karte.hinweiseUnterRegel.filter((h) => !JSON.stringify(h).includes('«Lesarten»'));
	const ordnung = !mitRegel && !!karte.reglementsvorbehalt;
	const reglementsvorbehalt = ordnung ? MITEIGENTUM_ORDNUNGSVORBEHALT : karte.reglementsvorbehalt;
	// Ab 2026-12-20 der gegliederte Kasten mit, sonst bliebe er hinter dem Satz zur Ordnung stehen.
	const kasten: Pick<Ergebniskarte, 'reglementskasten'> = karte.reglementskasten
		? { reglementskasten: ordnung ? { gilt: MITEIGENTUM_ORDNUNGSVORBEHALT, tun: null, einzelheiten: null } : karte.reglementskasten }
		: {};
	// Ohne den gegliederten Kasten: Er trägt noch den Text vor dem Satz zur Ordnung (Codeprüfung Schritt 8, Block 2, M1).
	const { freigabevermerk: _vermerk, reglementskasten: _alterKasten, ...gelesen } = ohne;
	void _vermerk;
	void _alterKasten;
	// Auch «einen Monat», «ein Monat» (Fachprüfung Runde 3, R3-Z-1).
	// Ab 2026-12-20 auch der Verweis, an dessen Stelle der Fristsatz ins Handbuch ging (Codeprüfung Schritt 8, M2).
	const nenntFrist = /\b(?:eines|einen|ein) Monat|Monatsfrist|«Die Einführung einer Bestimmung anfechten»/.test(
		JSON.stringify({ ...gelesen, hinweise, hinweiseUnterRegel, reglementsvorbehalt })
	);
	return {
		...ohne,
		reglementsvorbehalt,
		...kasten,
		hinweise: nenntFrist ? [...hinweise, MITEIGENTUM_FRIST_AN_DER_KARTE] : hinweise,
		hinweiseUnterRegel
	} as K;
}

export function ergebniskarte(
	rw: Regelwerk,
	knoten: Ergebnisknoten,
	zahlen?: Kennzahlen,
	/** Die Wahl L3, wo die Karte den Kartensatz L3 zeigen soll (Einsprache ab 2026-10-28). */
	einspracheLesart?: Einsprachewahl
): Ergebniskarte {
	const typ = typdefinition(rw, knoten.typ);
	const zahlenNachZaehlweise = zahlen
		? kennzahlenNachZaehlweise({ knotenId: knoten.id, fassung: rw.fassung, einspracheLesart, typ: knoten.typ }, zahlen)
		: null;
	// Nach L13 «Alle Eigentümer» getauscht (`knotenNachZaehlweise`): dieselbe Bedingung wie Fassung 4c.
	const artikel4c = rw.wortlautArtikel.find((a) => knoten.rechtsgrundlage.startsWith(a));
	// Bei Miteigentum auch an Art. 647d, der keine Fassung 4c trägt (Entscheid 0067).
	const alleNachL13 =
		knoten.kopfbasis === 'alle_eigentuemer' &&
		!!artikel4c &&
		(!!knoten.miteigentum || !!rw.wortlautErklaerungJeArtikelAlle?.[artikel4c]);
	const hinweisMiteigentum = knoten.miteigentum ? miteigentumshinweis(knoten.id) : null;
	return {
		titel: knoten.titel,
		typ: knoten.typ,
		bezeichnung: typ.bezeichnung,
		// Die knoteneigene Formel geht vor: Bei abweichender Kopfbasis sagte
		// die Typformel die falsche Bezugsgrösse (Befund B-2, Ausschlussklage).
		formel: knoten.formel ?? typ.formel,
		rechtsgrundlage: knoten.rechtsgrundlage,
		begruendung: knoten.begruendung,
		/*
		 * Unter «Alle Eigentümer» zählt die Karte bei den Köpfen gerade nicht wie
		 * die herrschende Lehre; der Satz meint die Enthaltungen (Fachprüfung
		 * Block C, Nachtrag, N-F-5).
		 */
		stimmwirkung: alleNachL13
			? stimmwirkungsteile(rw, knoten).map((t) =>
					t.replace(
						'Die Karten zählen wie die herrschende Lehre;',
						'Bei den Enthaltungen zählen die Karten wie die herrschende Lehre;'
					)
				)
			: stimmwirkungsteile(rw, knoten),
		...(alleNachL13 ? { nachZaehlweiseAlle: true as const } : {}),
		einstimmigkeitsweg: knoten.einstimmigkeitsweg ?? null,
		...(knoten.einstimmigkeitswegDesKnotens !== undefined
			? { einstimmigkeitswegDesKnotens: knoten.einstimmigkeitswegDesKnotens }
			: {}),
		/*
		 * **Dieselbe Bedingung wie in `stimmwirkungsteile`** (Code-Review
		 * 06.09.2026). Ein erster Anlauf löste den Ergebnistyp hier ein zweites
		 * Mal auf, obwohl er drei Zeilen höher schon als `typ` dasteht.
		 *
		 * Die Bedingung selbst steht damit an zwei Orten, und das bleibt so: Sie
		 * entscheidet dort, ob es Wirkungsteile gibt, und hier, ob es die Sätze
		 * zu den Bezugsgrössen gibt. Beide lesen dieselbe Angabe derselben
		 * Fassung; auseinanderlaufen könnten sie nur, wenn jemand eine von
		 * beiden ändert, ohne die andere anzusehen — davor schützt die Probe
		 * «nennt auf jeder Karte mit Erfordernis die Bezugsgrösse».
		 */
		/*
		 * Mit den Betroffenen, die nicht mitstimmen, wo die Kopfbasis sie nicht
		 * nennt (19.10.2026): an der Einsprache. Die Ausschlussklage trägt in
		 * jeder Fassung `alle_ausser_betroffene`, dort ändert das nichts.
		 */
		bezugsgroessensatz:
			typ.stimmwirkungen.art === 'festgelegt'
				? bezugsgroessensatz(
						knoten.kopfbasis,
						betroffeneStimmenNichtMit({ kopfbasis: knoten.kopfbasis, knotenId: knoten.id }),
						knoten.id === AUSSCHLUSSKLAGE_KNOTEN,
						knoten.id === EINSPRACHE_KNOTEN
					)
				: null,
		quotenwirkungssatz:
			typ.stimmwirkungen.art === 'festgelegt' ? quotenwirkungssatz(knoten.quotenbasis) : null,
		bezugsgroesse: bezugsgroessenHinweis(knoten),
		zahlenbeispiel: zahlenNachZaehlweise ? zahlenbeispiel(knoten, zahlenNachZaehlweise) : null,
		// Bei Miteigentum die Erklärung des Miteigentums (Fachprüfung, M2).
		wortlautHinweis: knoten.wortlautAbweichung
			? knoten.miteigentum && alleNachL13
				? MITEIGENTUM_WORTLAUT
				: wortlautErklaerungJeArtikel(rw, knoten)
			: null,
		// Bei Miteigentum der Satz zur Ordnung (Fachbericht, Frage 2), wo es einen Vorbehalt gibt.
		// Ab 2026-12-20 gegliedert (`reglementskasten`), `reglementsvorbehalt` dann dessen Text in einem Stück.
		...(kastenGegliedertAb(rw.fassung)
			? ((kasten: Reglementskasten) => ({ reglementskasten: kasten, reglementsvorbehalt: kastenText(kasten) }))(
					knoten.miteigentum && reglementssatz(rw, knoten)
						? { gilt: MITEIGENTUM_ORDNUNGSVORBEHALT, tun: null, einzelheiten: null }
						: reglementskasten(rw, knoten)
				)
			: {
					reglementsvorbehalt:
						knoten.miteigentum && reglementssatz(rw, knoten)
							? MITEIGENTUM_ORDNUNGSVORBEHALT
							: reglementssatz(rw, knoten)
				}),
		// Ab 2026-11-11 ein eigener Abschnitt an den Karten mit vereinbarter Ordnung (Auftrag E2).
		// Ab 2026-12-05 an Karten mit Zustimmung aller ein eigener Wortlaut (`EINWAND_IM_SAAL_NUR_MILDER`, N1).
		...((lage) =>
			lage
				? {
						einwandImSaal: einwandImSaal({
							gegenstand: 'geschaeft',
							...lage,
							nurMilder: knoten.typ === 'einstimmigkeit' && kastenResteAb(rw.fassung),
							mitRuecklauf: handUndAusstandAb(rw.fassung),
							resteC2: resteC2Ab(rw.fassung),
							resteC3b: resteC3bAb(rw.fassung),
							resteC3b4: resteC3b4Ab(rw.fassung)
						})
					}
				: {})(einwandStrengerAb(rw.fassung) ? einwandLageAm(knoten) : null),
		...(knoten.reglementsrecht ? { reglementsrecht: knoten.reglementsrecht } : {}),
		...(knoten.reglementskern ? { reglementskern: knoten.reglementskern } : {}),
		...(knoten.reglementskurz ? { reglementskurz: knoten.reglementskurz } : {}),
		...(knoten.hinweisabsaetze ? { hinweisabsaetze: knoten.hinweisabsaetze } : {}),
		...(sperreNachLehre(knoten) ? { sperreNachLehre: true as const } : {}),
		/*
		 * **Nur wo ein Geschäft mehrere Zwecke haben KANN** (23.08.2026, Prüflauf
		 * I, B-27). Der Kasten «Mehrere Zwecke im selben Geschäft» — fünf Zeilen
		 * über die Trennung von Dachsanierung und Dachterrasse — stand wortgleich
		 * auf jeder Ergebniskarte, auch bei «Wahl der Bewirtschaftung» und
		 * «Protokollgenehmigung». Ein Hinweis, der überall steht, wird nirgends
		 * gelesen; und beim dritten Mal überblättert man auch den, der zutrifft.
		 *
		 * Zutreffen kann er dort, wo eine Massnahme sich in Teile zerlegen lässt,
		 * die verschieden zu beurteilen sind: bei baulichen Massnahmen und bei
		 * Verwaltungshandlungen. Eine Wahl oder eine Décharge hat einen Zweck.
		 */
		gemischteGeschaefte: ZWECKE_TRENNBAR.has(knoten.geschaeftsart ?? '')
			? rw.gemischteGeschaefte
			: null,
		/*
		 * Mit dem Hinweis zur Zählweise an der Einsprache, wo die Kennzahlen die
		 * Zählweise mitbringen (Entscheid 19.10.2026; ab der Fassung 2026-10-28
		 * der Kartensatz L3). Er gilt auch unter einer angewandten Regel und steht
		 * deshalb nicht in `hinweiseUnterRegel`.
		 */
		hinweise: [
			// An Karten nur des Stockwerkeigentums der Hinweis auf die Ordnung zuerst (Entscheid 0067).
			...(hinweisMiteigentum ? [hinweisMiteigentum] : []),
			...(knoten.hinweise ?? []),
			...(zahlen
				? [
						einspracheZaehlweiseHinweis(
							{ knotenId: knoten.id, fassung: rw.fassung, einspracheLesart },
							zahlen.zaehlweise
						)
					].filter((h): h is string => h !== null)
				: [])
		],
		hinweiseUnterRegel: knoten.hinweiseUnterRegel ?? [],
		zumGesetz: null,
		beispiele: knoten.beispiele ?? [],
		empfehlung: knoten.empfehlung ?? null,
		betroffeneErlaeuterung: knoten.zustimmungBetroffenerNoetig
			? (knoten.betroffeneErlaeuterung ?? null)
			: null,
		betroffenenzustimmung: knoten.zustimmungBetroffenerNoetig
			? betroffenenzustimmungVonKnoten(knoten.id, knoten.betroffenenzustimmung)
			: null,
		ohneJuristischeFreigabe: !rw.juristischGegengelesen,
		freigabevermerk: rw.freigabevermerk
	};
}
