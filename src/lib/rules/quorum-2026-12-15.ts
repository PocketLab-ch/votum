/**
 * Fassung 2026-12-15: Prozessführung ohne Bewirtschaftung (Block c3h der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c3h)», Stand `dbe1951f`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-14 abgeleitet. Die Fassungen bis 2026-12-14 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich; alles
 * steht an `k-prozessfuehrung`.
 *
 * **Warum ein Absatz statt dreissig geänderter Sätze.** Votum weiss nicht, ob eine Gemeinschaft eine Bewirtschaftung
 * hat, und die Karte nennt sie seit ihrer ersten Fassung an rund dreissig Stellen. Die Laienprüfung von (c3e) las sie als
 * Gemeinschaft, in der zwei Eigentümer ohne Wahl verwalten, und konnte den Antrag nicht schreiben (C3E-R3-L-1, mittel).
 * Ein Absatz am Anfang der Begründung sagt, wer ohne Bewirtschaftung gemeint ist, und was nicht übergeht: die
 * Befugnisse ohne Ermächtigung und der Vorbehalt dringender Fälle (Fachfrage C3H, «Zum Schluss»). Eigens geändert sind
 * nur die Stellen, an denen es die Person zu dem Zeitpunkt noch nicht gibt.
 *
 * **Was sich ändert:**
 *
 *  - **Ohne Bewirtschaftung** (`OHNE_BEWIRTSCHAFTUNG`, Anwendung und Website): wer als Bewirtschaftung gilt (C3H-F-1-1),
 *    die Wahl einer Eigentümerin als anderer Weg (F-1-6), die Vertreterin im selben Beschluss mit ihrem Umfang (F-1-2),
 *    Ankündigung (F-1-4), Mehr, Protokollauszug (F-1-3), und der dringende Fall (F-2-1 bis F-2-3).
 *  - **Die vorläufige Eintragung ohne Bewirtschaftung** braucht vorher einen Beschluss (`EINTRAGUNG_OHNE`; C3H-F-B-1).
 *  - **Die Erstreckung nach einer Ablehnung** mit der Eigentümerin, die die Eintragung verlangt hat (C3H-F-B-2).
 *  - **Der Rat ohne Bewirtschaftung** mit eigenem, angekündigtem Antrag (`RAT_BEI`; C3H-F-3-1).
 *  - **Die Frist für die Äusserung** ab Erhalt (C3E-R4-L-2; C3H-F-4-1) und **die Adresse im Ausland** (C3E-R4-L-3;
 *    C3H-F-5-1).
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-27-votum-c3h-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-27-votum-c3h-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import {
	REGELWERK_2026_12_14,
	MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER,
	RAT_BEI as RAT_BEI_VORHER,
	VERLAENGERN as VERLAENGERN_VORHER,
	PARTNER_WEBSITE as PARTNER_WEBSITE_VORHER,
	VOR_K as VOR_K_VORHER,
	nachDieserFassung as nachDerVorfassung
} from './quorum-2026-12-14';

export {
	MEHRERE_SAEUMIGE_VOTUM,
	PARTNER_VOLLMACHT,
	PARTNER_RAT_WEBSITE,
	VOLLMACHT_AN_IHN,
	VOLLMACHT_AN_IHN_WEBSITE
} from './quorum-2026-12-14';

const VOR = REGELWERK_2026_12_14;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-15: ${text}`);
}

/** Ersetzt `alt` genau einmal in `text`, sonst bricht das Laden ab. */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`${wo}: «${alt.slice(0, 50)}…» steht ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Ohne Bewirtschaftung, am Anfang der Begründung ──────────────────────────

/** Der erste Satz der Begründung, in Anwendung und Website gleich; der Absatz steht dahinter. */
const ERSTER_SATZ =
	'Führt die Bewirtschaftung für die Gemeinschaft einen Zivilprozess, braucht sie vorher die Ermächtigung der ' +
	'Versammlung (ZGB Art. 712t Abs. 2).';

/**
 * Fachfrage C3H-F-1-1 (mittel): «gewählt» allein trennt nicht; ein Ausschuss ist auch gewählt und hat keine
 * gesetzliche Vertretungsmacht (Rz. 29 ad Art. 712t; Rz. 61 ad Art. 712l), eine als Verwalterin gewählte Eigentümerin
 * ist die Bewirtschaftung (Rz. 15 ad Art. 712q, Selbstorganschaft). Ein abgelaufener Vertrag ist ein verwalterloser
 * Zustand (Rz. 70 ad Art. 712q). F-1-6 (Hinweis): die Wahl als anderer Weg (Rz. 15, 46 ad Art. 712q).
 * Runde 1 (Fach C3H-R1-F-1, mittel; Laien C3H-L-2, L-13): die Wahl angekündigt, mit dem Vorbehalt des Reglements und vor
 * der Ermächtigung (ZGB Art. 67 Abs. 3; BGE 126 III 5); auch eine Bewirtschaftung, nicht nur eine Eigentümerin. Laien
 * L-14: «Abgeordnete» erklärt.
 */
const WER_ALS_BEWIRTSCHAFTUNG_GILT =
	// Runde 5 (Laien C3H-R5-L-2): bis wohin.
	'Hat Ihre Gemeinschaft keine Bewirtschaftung, gilt Folgendes bis zum Satz «Was folgt, gilt für jede Gemeinschaft». ' +
	'Bewirtschaftung ist hier, wen die Versammlung zur ' +
	'Verwaltung gewählt oder das Gericht eingesetzt hat, auch eine Eigentümerin (Rz. 15 ad Art. 712q). Ein Ausschuss, ' +
	'eine Person, der die Versammlung nur einzelne Aufgaben übertragen hat, oder Eigentümer, die ohne Wahl verwalten, ' +
	'sind es nicht (Rz. 29 ad Art. 712t). Ebenso wenig ist es eine Bewirtschaftung, deren Vertrag ' +
	'abgelaufen ist (Rz. 70 ad Art. 712q). Dann vertritt niemand die Gemeinschaft von Gesetzes wegen. Die Versammlung ' +
	'kann eine Bewirtschaftung wählen, auch eine Eigentümerin, in einem eigenen Traktandum, das die Wahl ankündigt. ' +
	'Dafür genügt das einfache Mehr, wenn Ihr Reglement nichts anderes sagt (Rz. 46 ad Art. 712q). Stimmen Sie darüber ' +
	'vor der Ermächtigung ab; dann gilt diese Karte für sie wie für eine Bewirtschaftung.';

/**
 * C3H-F-1-2 (mittel): Die Vollmacht reicht so weit, wie der Beschluss sagt (OR Art. 33 Abs. 2); Vergleich und
 * Rechtsmittel (Rz. 76 ad Art. 712t), und was die Bewirtschaftung ohne Ermächtigung darf (Rz. 29, 31 ad Art. 712t).
 * F-1-4: Ankündigen genügt, der Name nicht (BGE 126 III 5; Rz. 40 ad Art. 712n). F-1-3: der Protokollauszug als
 * Folgerung (Rz. 31, 76, 103 ad Art. 712t; Unterschrift Rz. 124 ad Art. 712n), die Anwältin mit eigener Vollmacht.
 * F-1(e): die Gegenpartei und ihre Angehörigen nicht, als Rat.
 * Runde 1: jeder Prozess, auch die Verteidigung (Fach C3H-R1-F-2); Betreibung, Rechtsöffnung und vorläufige Eintragung
 * mit einfachem Mehr in einem eigenen Antrag vorweg (R1-F-3, Laien C3H-L-1; Rz. 113 ad Art. 712a, Rz. 17 ad
 * Art. 712i), angekündigt und ohne den Säumigen (Laien L-7; Art. 68, Folgerung); ein Betrag (Laien L-8).
 */
const VERTRETERIN =
	// Runde 2 (Fach C3H-R2-F-1): Über die Wahl stimmt der Säumige mit (BGE 134 III 481 E. 3.5), sie kann scheitern;
	// R2-F-5: wer Angehörige sind, wie an der Karte.
	'Über die Wahl stimmt auch der Säumige mit (BGE 134 III 481 E. 3.5). Steht sie nicht in der Einladung oder kommt sie ' +
	// Runde 3 (Laien C3H-R3-L-7): welcher Beschluss.
	'nicht zustande, bestimmen Sie in der Ermächtigung, wer die Gemeinschaft in diesem Prozess vertritt, etwa eine ' +
	'Eigentümerin. Das ist nicht die Gegenpartei und keiner ihrer Angehörigen (Ehegatte, Verwandte in gerader Linie). Nennen Sie im ' +
	'Beschluss, was sie darf. Bei ausstehenden Beiträgen sind das Schlichtung, Klage und die definitive Eintragung des ' +
	'Pfandrechts, bei einem Prozess gegen die Gemeinschaft die Verteidigung. Nennen Sie in jedem Fall, dass sie einen ' +
	// Runde 2 (Fach C3H-R2-F-4, Laien R2-L-6): wofür der Betrag gilt (ZPO Art. 98, 101 Abs. 3).
	'Vergleich schliessen, ein Rechtsmittel ergreifen und eine Anwältin beauftragen darf. Nennen Sie auch, bis zu welchem ' +
	'Betrag sie Geld der Gemeinschaft ausgeben darf, für die Anwältin und für Vorschüsse des Gerichts oder des ' +
	'Betreibungsamts. Sie darf nur, was der Beschluss nennt. Für Betreibung, Rechtsöffnung und die vorläufige Eintragung genügt ein eigener ' +
	// Runde 3 (Fach C3H-R3-F-4, Laien R3-L-2): auch hier ein Betrag.
	'Antrag mit dem einfachen Mehr, der dieselbe Person bestimmt und einen Betrag nennt. Stimmen Sie darüber vor der Ermächtigung zur Klage ab, ' +
	'damit diese Schritte nicht mit ihr scheitern; der Säumige und seine Angehörigen stimmen auch darüber nicht mit. ' +
	'Kündigen Sie im Traktandum beides an und dass die Versammlung bestimmt, wer die Gemeinschaft vertritt, auch wenn ' +
	'die Wahl in der Einladung steht. Steht die Person fest, nennen Sie sie. Der Beschluss zur Klage braucht dasselbe Mehr wie die Ermächtigung. Vorsitz und ' +
	'Protokollführung unterschreiben das Protokoll, wenn möglich zwei verschiedene Personen. Vor Gericht legt die ' +
	'Vertreterin einen Auszug daraus als Vollmacht vor (Rz. 31, 76, 103 ad Art. 712t). Beauftragt sie eine Anwältin, ' +
	'unterschreibt sie deren Vollmacht für die Gemeinschaft.';

/** Fachfrage, «Zum Schluss», Bedingungen 1 und 2 (C3H-F-B-3): beide Wörter, und was nicht übergeht. */
const WER_GEMEINT_IST =
	'Wo diese Karte von der Bewirtschaftung oder der Verwaltung spricht, ist dann diese Person gemeint, mit zwei ' +
	'Ausnahmen. Was die Karte die Bewirtschaftung ohne Ermächtigung tun lässt, darf sie nur, soweit der Beschluss es ' +
	'nennt. Und im dringenden Fall gilt ohne Bewirtschaftung nicht, was weiter unten für sie steht (ZGB Art. 712t Abs. 2).';

/**
 * C3H-F-2-1 (mittel): zuerst das Mildere, Betreibung (OR Art. 135 Ziff. 2) und Erstreckung durch die, die die
 * vorläufige Eintragung verlangt hat (Folgerung aus Rz. 14 ad Art. 712i); dann Art. 647 Abs. 2 Ziff. 2 (Rz. 30 ad
 * Art. 712t; Rz. 104 ad Art. 712a). F-2-2: nicht «nur eine Bewirtschaftung». F-2-3: die Genehmigung sofort, weil die
 * Nachfrist nach ZPO Art. 132 Abs. 1 ein Versehen voraussetzt (Rz. 56 ad Art. 712i). Kosten: «können … hängen bleiben»
 * trägt (Frage 2 (2)).
 * Runde 1: wer betreibt (Fach C3H-R1-F-4, Laien L-3; Rz. 105 ad Art. 712a); eine Eigentümerin beantragt die Erstreckung,
 * auch wenn die frühere Bewirtschaftung die Eintragung verlangt hat (Laien L-5; Folgerung wie R1-F-2: das Gesuch ist
 * derselben Art wie der Rechtsvorschlag in Rz. 105), und auch gegen die Gemeinschaft (R1-F-2); der Zeitpunkt (Laien L-4);
 * die Genehmigung bestimmt auch die Vertreterin (R1-F-8, Laien L-9); nach einem Nein (R1-F-7, Hinweis).
 */
const DRINGEND_OHNE =
	// Runde 3 (Fach C3H-R3-F-1): bei Geld die Betreibung, sonst das Schlichtungsgesuch (OR Art. 135 Ziff. 2).
	'Droht die Verjährung, unterbricht sie bei Geld schon eine Betreibung, sonst ein Schlichtungsgesuch (OR Art. 135 ' +
	// Runde 4 (Fach C3H-R4-F-2, Laien R4-L-2): «es» zeigte auf das Schlichtungsgesuch; der nächste Schritt danach
	// (ZPO Art. 203 Abs. 1). R4-F-5: die Frist gegen die Gemeinschaft im selben Satz.
	'Ziff. 2). Ist noch niemand dafür bestimmt, darf eine Eigentümerin die Verjährung so für die Gemeinschaft ' +
	'unterbrechen (ZGB Art. 647 Abs. 2 Ziff. 2; Rz. 105 ad Art. 712a). Ein Schlichtungsgesuch lassen Sie vor der ' +
	'Verhandlung genehmigen, die innert zwei Monaten stattfindet (ZPO Art. 203 Abs. 1). Bestimmen Sie dabei, wer die ' +
	'Gemeinschaft dort vertritt. Läuft eine Frist des Gerichts, auch gegen die Gemeinschaft, etwa für die Antwort auf ' +
	'eine Klage, beantragt eine Eigentümerin vor Ablauf eine Erstreckung (ZPO Art. 144 Abs. 2). ' +
	// Runde 3 (Laien C3H-R3-L-7): wer am besten, gleich dahinter.
	'Bei der Frist für die Klage nach der vorläufigen Eintragung tut das am besten die, die diese verlangt hat. ' +
	// Runde 2 (Fach C3H-R2-F-2): die Grundlage nennen (Rz. 30 ad Art. 712t), und die Genehmigung, wenn das Gericht eine
	// Vollmacht verlangt (ZPO Art. 132 Abs. 1). Runde 3 (Fach R3-F-2, Laien R3-L-1): die Nachfrist des Gerichts, nicht
	// die erbetene, und die Folge.
	'Sie stellt das Gesuch für die Gemeinschaft und nennt als Grundlage ZGB Art. 647 Abs. 2 Ziff. 2 (Rz. 30 ad ' +
	// Runde 4 (Fach C3H-R4-F-3): die Nachfrist lässt sich ihrerseits erstrecken (ZPO Art. 144 Abs. 2).
	'Art. 712t). Verlangt das Gericht eine Vollmacht, genehmigen Sie das Gesuch an einer Versammlung oder mit einem ' +
	'Blatt aller, die mitstimmen dürfen. Reichen Sie die Genehmigung in der Frist ein, die das Gericht dafür setzt. Reicht ' +
	'die Frist dafür nicht, beantragen Sie vor ihrem Ablauf auch für sie eine Erstreckung (ZPO Art. 144 Abs. 2). Sonst ' +
	'gilt das Gesuch als nicht gestellt (ZPO Art. 132 Abs. 1). Ist die Erstreckung kurz vor Ablauf ' +
	'nicht gewährt, darf eine Eigentümerin tun, was sofort nötig ist, um Schaden abzuwenden (ZGB Art. 647 ' +
	'Abs. 2 Ziff. 2; Rz. 104 ad Art. 712a). Ob sie so auch für die Gemeinschaft klagen darf, ist nicht geklärt. Klagt ' +
	'sie so, dann nur auf anwaltlichen Rat. Lassen Sie die Klage sofort genehmigen, an einer ausserordentlichen ' +
	'Versammlung oder mit einem Blatt aller, die mitstimmen dürfen. Bestimmen Sie dabei, wer die Gemeinschaft weiter ' +
	'vertritt, mit dem Umfang oben. Hat die Versammlung die Klage abgelehnt, rechnen Sie damit, dass die Genehmigung ' +
	// Runde 2 (Laien C3H-R2-L-1): «an ihr» zeigte nach den neuen Sätzen auf die Versammlung.
	'scheitert. Gelingt sie nicht, können die Kosten an der Eigentümerin hängen bleiben, die geklagt hat. ' +
	// Codeprüfung c3h, N1; Laien C3H-L-16: wo der Teil endet, und der Bezug von «Diese Ermächtigung» danach. Runde 5
	// (Fach C3H-R5-F-1): mit den Ausnahmen, sonst widerspräche er der zweiten.
	'Was folgt, gilt für jede Gemeinschaft, ohne Bewirtschaftung mit den zwei Ausnahmen oben.';

export const OHNE_BEWIRTSCHAFTUNG = `${WER_ALS_BEWIRTSCHAFTUNG_GILT} ${VERTRETERIN} ${WER_GEMEINT_IST} ${DRINGEND_OHNE}`;
const BEGRUENDUNG_TEIL = [ERSTER_SATZ, `${ERSTER_SATZ} ${OHNE_BEWIRTSCHAFTUNG}`] as const;

// ── Die vorläufige Eintragung ohne Bewirtschaftung ──────────────────────────

const EINTRAGUNG_ANKER = 'Die Bewirtschaftung braucht dafür keine Ermächtigung.';
/**
 * C3H-F-B-1 (mittel): Bald nach Abschluss des Rechnungsjahres gibt es noch keine Vertreterin; ohne Bewirtschaftung
 * braucht die vorläufige Eintragung vorher einen Beschluss mit einfachem Mehr, das Gericht oder das Reglement
 * (Art. 712i Abs. 2; Rz. 16 bis 18 ad Art. 712i). Auch auf der Website, die diesen Absatz für sich liest.
 */
export const EINTRAGUNG_OHNE =
	// Codeprüfung c3h, N1: für sich lesbar, weil der Satz danach die Bewirtschaftung meint.
	'Gibt es keine Bewirtschaftung, braucht es für die vorläufige Eintragung vorher einen Beschluss, der eine ' +
	'Eigentümerin dazu ermächtigt. Dafür ' +
	// Runde 1 (Fach C3H-R1-F-5): der Weg über das Gericht (Rz. 17 ad Art. 712i); Laien L-7: angekündigt, ohne den Säumigen.
	'genügt das einfache Mehr (ZGB Art. 712i Abs. 2; Rz. 17 ad Art. 712i). Kommt er nicht zustande, kann jede ' +
	'Eigentümerin das Gericht bitten, sie dazu zu ermächtigen. Erlaubt Ihr Reglement es jeder Eigentümerin, genügt das ' +
	'Reglement (Rz. 18 ad Art. 712i). Stimmen Sie darüber in einem eigenen, angekündigten Antrag ab, vor der Ermächtigung ' +
	'zur Klage, damit die Eintragung nicht mit der Klage scheitert. Der Säumige und seine Angehörigen stimmen nicht mit.';
const EINTRAGUNG_TEIL = [EINTRAGUNG_ANKER, `${EINTRAGUNG_ANKER} ${EINTRAGUNG_OHNE}`] as const;

/** C3H-F-B-1, zweiter Teil: der dringende Fall am Ende desselben Hinweises (nur Anwendung). */
const EILE_ANKER =
	'darf die Bewirtschaftung als dringenden Fall klagen und die Ermächtigung nachholen (ZGB Art. 712t Abs. 2; ' +
	'SVIT-Kommentar Rz. 78 ad Art. 712t).';
const EILE_TEIL = [
	EILE_ANKER,
	// Codeprüfung c3h, M2: ein zitierter Satzanfang als Ziel, wie «beim Satz «In dringenden Fällen …»»; die Begründung hat
	// keine Überschrift, und «Begründung» heisst auf der Website auch die Errichtung.
	// Runde 5 (Fach C3H-R5-F-4, Laien R5-L-4): der Satz, an dem die Antwort steht.
	`${EILE_ANKER} Ohne Bewirtschaftung gilt dafür, was in dieser Karte ab dem Satz «Droht die Verjährung, unterbricht ` +
		'sie bei Geld» steht.'
] as const;

// ── Äusserung und Einladung ─────────────────────────────────────────────────

const AEUSSERUNG_ANKER = 'mit einer Frist von etwa zehn Tagen, sich dazu zu äussern.';
/** Laien C3E-R4-L-2; C3H-F-4-1: als Rat, die sieben Tage sind die späteste Lesart (BGE 143 III 15 E. 4.1). */
const AEUSSERUNG_TEIL = [
	AEUSSERUNG_ANKER,
	`${AEUSSERUNG_ANKER} Rechnen Sie die zehn Tage wie bei der Einladung unten ab Erhalt, am besten mit einem Versand, ` +
		'dessen Zustellung erfasst wird. Bei einem Einschreiben rechnen Sie sieben Tage für die Abholung dazu.'
] as const;

const AUSLAND_ANKER = 'ein Einschreiben holt, wer nicht zu Hause ist, oft erst Tage später ab.';
/** Laien C3E-R4-L-3; C3H-F-5-1: zuerst die Adresse in der Schweiz (Rz. 24a), und mehr Zeit (Rz. 26 ad Art. 712n). */
const AUSLAND_TEIL = [
	AUSLAND_ANKER,
	`${AUSLAND_ANKER} Wohnt jemand im Ausland, schicken Sie die Einladung an die Adresse in der Schweiz, die er dafür ` +
		'genannt hat. Sonst rechnen Sie mehr Tage für die Post und lassen ihm mehr Zeit als sonst (Rz. 24a, 26 ad ' +
		// Runde 1 (Laien C3H-L-14): «keinen solchen» zeigte zwei Sätze zurück.
		'Art. 712n). Gibt es dorthin keinen Versand, dessen Zustellung erfasst wird, schicken Sie ein Einschreiben mit ' +
		'Rückschein, zusätzlich per ' +
		'E-Mail, wenn Sie seine Adresse haben.'
] as const;

export const MEHRERE_SAEUMIGE = einmal(
	einmal(MEHRERE_SAEUMIGE_VORHER, AEUSSERUNG_TEIL[0], AEUSSERUNG_TEIL[1], '«MEHRERE_SAEUMIGE», Äusserung'),
	AUSLAND_TEIL[0],
	AUSLAND_TEIL[1],
	'«MEHRERE_SAEUMIGE», Ausland'
);

// ── Rat und Erstreckung ─────────────────────────────────────────────────────

const RAT_ALT =
	'Gibt es keine Bewirtschaftung, gibt ihn, wer zum Prozess ermächtigt ist; sonst klären Sie vor der Versammlung, ' +
	'wer ihn geben darf.';
/**
 * Laien C3E-R3-L-2; C3H-F-3-1: nach einer Ablehnung ist niemand bestimmt, und ein Beschluss im Saal ist nicht
 * angekündigt (Art. 67 Abs. 3); sicher ist ein eigener Antrag vor der Klage (einfaches Mehr, Rz. 165 ad Art. 712m;
 * Säumiger im Ausstand, Art. 68). Ob die Gemeinschaft einen Rat ohne Beschluss bezahlt, ist offen (Rz. 82 ad
 * Art. 712q gegen BGer 5A_831/2020 E. 5.3).
 */
const RAT_NEU =
	// Runde 1 (Laien C3H-L-11): die Bedingung des Antrags und «vor der Abstimmung über die Klage».
	'Gibt es keine Bewirtschaftung, gibt ihn, wen der Beschluss zum Prozess bestimmt hat. Für den Fall einer Ablehnung ' +
	'kündigen Sie in der Einladung einen eigenen Antrag an, über den Sie vor der Abstimmung über die Klage abstimmen. Er ' +
	'bestimmt, wer für die Gemeinschaft Rat einholt, wenn ein Ergebnis an den Stimmen einer eingetragenen Partnerin ' +
	'hängt, und bis zu welchem Betrag. Dafür genügt das ' +
	'einfache Mehr; der Säumige und seine Angehörigen stimmen nicht mit. Fehlt ein solcher Beschluss und läuft die ' +
	'Frist des Gerichts, kann eine Eigentümerin den Rat selbst einholen. Ob die Gemeinschaft ihn dann bezahlt, ist ' +
	'nicht geklärt (ZGB Art. 647 Abs. 2 Ziff. 2).';
export const RAT_BEI = einmal(RAT_BEI_VORHER, RAT_ALT, RAT_NEU, '«RAT_BEI»');

const ERSTRECKUNG_ANKER = 'eine Erstreckung der Frist beantragt, also eine Verlängerung, bis eine weitere Versammlung entscheidet.';
/** C3H-F-B-2: Nach einer Ablehnung ist niemand zum Prozess bestimmt (Folgerung aus Rz. 14 ad Art. 712i). */
const ERSTRECKUNG_TEIL = [
	ERSTRECKUNG_ANKER,
	// Runde 1 (Laien C3H-L-5): auch wenn noch die frühere Bewirtschaftung die Eintragung verlangt hat.
	`${ERSTRECKUNG_ANKER} Gibt es keine Bewirtschaftung, vereinbaren Sie es mit einer Eigentümerin, am besten mit der, ` +
		'die die vorläufige Eintragung verlangt hat.'
] as const;
const KEIN_BESCHLUSS_ANKER = 'Einen Beschluss braucht sie dafür nicht.';
/**
 * Runde 2 (Fach C3H-R2-F-2): «Einen Beschluss braucht sie dafür nicht» trägt nur bis zur Vollmacht; Runde 3 (Fach
 * R3-F-3, Laien R3-L-3): der Verweis hinter diesen Satz, mit dem Zielsatz.
 */
const KEIN_BESCHLUSS_TEIL = [
	KEIN_BESCHLUSS_ANKER,
	// Runde 5 (Laien C3H-R5-L-1, Fach R5-F-4): der Satz, an dem die Antwort steht.
	`${KEIN_BESCHLUSS_ANKER} Verlangt das Gericht ohne Bewirtschaftung eine Vollmacht, gilt, was in dieser Karte beim ` +
		'Satz «Verlangt das Gericht eine Vollmacht, genehmigen Sie» steht.'
] as const;
export const VERLAENGERN = einmal(
	einmal(VERLAENGERN_VORHER, ERSTRECKUNG_TEIL[0], ERSTRECKUNG_TEIL[1], '«VERLAENGERN»'),
	KEIN_BESCHLUSS_TEIL[0],
	KEIN_BESCHLUSS_TEIL[1],
	'«VERLAENGERN», Vollmacht'
);

// ── Das Regelwerk ───────────────────────────────────────────────────────────

/**
 * Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. Teilsätze statt ganzer Konstanten, weil
 * dieselben Sätze in mehreren Konstanten der Vorfassungen stehen; die Zahl hält fest, dass jeder nur einmal trifft.
 */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[BEGRUENDUNG_TEIL[0], BEGRUENDUNG_TEIL[1], 1],
	[EINTRAGUNG_TEIL[0], EINTRAGUNG_TEIL[1], 1],
	[EILE_TEIL[0], EILE_TEIL[1], 1],
	[AEUSSERUNG_TEIL[0], AEUSSERUNG_TEIL[1], 1],
	[AUSLAND_TEIL[0], AUSLAND_TEIL[1], 1],
	[RAT_ALT, RAT_NEU, 1],
	[ERSTRECKUNG_TEIL[0], ERSTRECKUNG_TEIL[1], 1],
	[KEIN_BESCHLUSS_TEIL[0], KEIN_BESCHLUSS_TEIL[1], 1]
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
 * Ein Wortlaut der Fassungen bis 2026-12-14, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen. Weil hier Teilsätze
 * ersetzt werden, deren neuer Wortlaut den alten enthält, nur auf einen Text anwenden, der ihn noch nicht trägt.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) if (!t.includes(neu)) t = t.split(alt).join(neu);
	return t;
}

// ── Website ─────────────────────────────────────────────────────────────────

/**
 * Die Begründung der Website mit dem Absatz ohne Bewirtschaftung: Sie beginnt mit demselben Satz wie die der Anwendung
 * und trägt die Sätze zum dringenden Fall, auf die der Absatz verweist.
 */
export function begruendungAufDerWebsite(text: string): string {
	return einmal(text, BEGRUENDUNG_TEIL[0], BEGRUENDUNG_TEIL[1], 'Begründung der Website');
}

/** Der Hinweis «Bei ausstehenden Beiträgen» der Website mit der vorläufigen Eintragung ohne Bewirtschaftung. */
export function eintragungAufDerWebsite(text: string): string {
	return einmal(text, EINTRAGUNG_TEIL[0], EINTRAGUNG_TEIL[1], 'Hinweis der Website zur vorläufigen Eintragung');
}

/** Die Sätze zur eingetragenen Partnerin auf der Website: wie in der Fassung 2026-12-14, mit Rat und Erstreckung dieser Fassung. */
export const PARTNER_WEBSITE = einmal(
	einmal(
		einmal(PARTNER_WEBSITE_VORHER, RAT_BEI_VORHER, RAT_BEI, '«PARTNER_WEBSITE», Rat bei'),
		ERSTRECKUNG_TEIL[0],
		ERSTRECKUNG_TEIL[1],
		'«PARTNER_WEBSITE», Erstreckung'
	),
	KEIN_BESCHLUSS_TEIL[0],
	KEIN_BESCHLUSS_TEIL[1],
	'«PARTNER_WEBSITE», Vollmacht'
);

const ABSATZ = 'Bei ausstehenden Beiträgen';
const PROZESS_ID = 'k-prozessfuehrung';

/**
 * Der Absatz der Website mit den mehreren Säumigen und der vorläufigen Eintragung dieser Fassung (C3H-F-B-1: die Website
 * liest den Absatz für sich); sonst wie in der Fassung 2026-12-14.
 */
export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) =>
		a.vorspann === ABSATZ
			? {
					...a,
					text: eintragungAufDerWebsite(
						einmal(a.text, MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, `«${ABSATZ}»`)
					)
				}
			: a
	)
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt die mehreren Säumigen nicht.');

export const REGELWERK_2026_12_15 = {
	...ersetzt,
	fassung: '2026-12-15',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-15 sagt die Prozessführung, was ohne Bewirtschaftung gilt: wer als Bewirtschaftung gilt, ' +
		'wer die Gemeinschaft dann vertritt und was sie darf, der dringende Fall, die vorläufige Eintragung, die ' +
		'Erstreckung und der Rat. Dazu die Frist für die Äusserung des Säumigen ab Erhalt und die Einladung ins Ausland.'
} satisfies Regelwerk;
