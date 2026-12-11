/**
 * Fassung 2026-12-13: Prozessführung und sicherer Weg (Block c3c der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c3c)», Stand `1680265e`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-12 abgeleitet. Die Fassungen bis 2026-12-12 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Die Kopfstimme je Einheit** hinter jedem sicheren Weg «mehr als die Hälfte aller Eigentümer» (Fachfrage
 *    C1-F-N-1, Laien C1-L-9; C3C-F-1-1, F-1-3): an den Karten der Zählweise (4b), in der allgemeinen Erklärung, in der
 *    Erklärung zum qualifizierten Mehr an der Wahl der Bewirtschaftung, an der erweiterten Wahl (unter der Regel und
 *    unter L4), am Grenzfall der Nutzung und im sicheren Weg ohne Zahlen; zehn Stellen.
 *  - **Die Probe für eine Ablehnung** an `k-prozessfuehrung` (Laien C1-R2-L-4, L-5; C3C-F-2): ohne die Stimmen, die
 *    die eingetragene Partnerin auch als Vertreterin abgibt, und ohne sie und die Vertretenen in der Zahl; auf der
 *    Website, wie der Eigentümer und seine Angehörigen dabei zählen.
 *  - **Der Rat** (Laien C1-R2-L-6, C1-R3-L-4, C1-L-14; C3C-F-3): bei wem, wenn keine Anwältin vorgesehen ist; die
 *    Verlängerung der Frist mit der Bewirtschaftung vereinbaren, ob das Gericht sie gewährt; der Rat in der Einladung,
 *    die Vollmacht nicht der eingetragenen Partnerin zu geben, allgemein statt nur bei einer bekannten Vollmacht.
 *  - **Das Blatt statt der weiteren Versammlung** bei mehreren Säumigen (Laien C3B4-R2-L-1, R3-L-1; C3C-F-4): an alle
 *    Eigentümer, mit Frist, Absender, Anhörung des Säumigen und Einheit mehrerer.
 *  - Was sonst ab dieser Fassung gilt, ist Code und liest `RESTE_C3C_AB` in `domain/entscheidbaum.ts`.
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-26-votum-c3c-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-26-votum-c3c-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import {
	REGELWERK_2026_12_12,
	MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER,
	VOLLMACHT_AN_IHN as VOLLMACHT_AN_IHN_VORHER,
	MEHRERE_SAEUMIGE_VOTUM as MEHRERE_SAEUMIGE_VOTUM_VORHER,
	VOR_K as VOR_K_VORHER,
	nachDieserFassung as nachDerVorfassung
} from './quorum-2026-12-12';
import { PARTNER_WEBSITE as PARTNER_WEBSITE_VORHER, ABLEHNUNG as ABLEHNUNG_VORHER, RAT_BEI as RAT_BEI_VORHER } from './quorum-2026-12-06';
import { PARTNER_VOLLMACHT as PARTNER_VOLLMACHT_VORHER, PARTNER_ZUSAMMEN as PARTNER_ZUSAMMEN_VORHER } from './quorum-2026-12-01';
import { QUALIFIZIERT_ERKLAERT } from './quorum-2026-11-25';

const VOR = REGELWERK_2026_12_12;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-13: ${text}`);
}

/** Ersetzt `alt` genau einmal in `text`, sonst bricht das Laden ab. */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`${wo}: «${alt.slice(0, 50)}…» steht ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Die Kopfstimme je Einheit ───────────────────────────────────────────────

/**
 * Derselbe Satz wie `L11_JE_EINHEIT` im Kern (`domain/lesarten.ts`), hier als Wortlaut dieser Fassung, damit eine
 * spätere Änderung des Kerns diese Fassung nicht verschiebt (Test). Fachfrage C3C-F-1-3: ohne den zweiten Satz zählte
 * die Leitung Einstellplätze mit, die nach dem Reglement keine Stimme haben.
 */
export const JE_EINHEIT =
	'Ist für Ihre Gemeinschaft «Eine Kopfstimme je Einheit» eingestellt (Seite der Gemeinschaft, Kasten «So wird ' +
	'gezählt»), zählen Sie auch hier je Einheit. ' +
	'Einstellplätze und andere Nebenobjekte zählen dabei nur, wenn auch «Nebenobjekte tragen eine eigene Kopfstimme» ' +
	'eingestellt ist.';
/** Der Satz der Fassung 2026-12-06 im sicheren Weg ohne Zahlen (`OHNE_ZAHLEN`). */
const JE_EINHEIT_VORHER = 'Zählt Ihre Gemeinschaft die Köpfe je Einheit, zählen Sie auch hier je Einheit.';

/** Die Sätze der Fassung 2026-11-17 an den Karten der Zählweise (4b) und in der allgemeinen Erklärung (T4). */
const SICHER_KOEPFE =
	'Weil die Zählweise umstritten ist, ist bei den Köpfen nur ein Beschluss ganz sicher, dem mehr als die ' +
	'Hälfte aller Eigentümer zustimmt.';
const VOLLMACHTEN = 'Holen Sie dafür vor der Versammlung Vollmachten ein.';
const WERTQUOTEN = 'Mehr als die Hälfte aller Wertquoten braucht es in jedem Fall.';
const T4_WEITER = 'Wo das Gesetz zugleich die Wertquoten verlangt';
const SICHER_647C =
	'Am sichersten ist ein Beschluss, dem mehr als die Hälfte aller Eigentümer zustimmt; holen Sie dafür vor der ' +
	'Versammlung Vollmachten ein.';
/** `k-grenzfall-nutzung`, Hinweis 3. */
const GRENZFALL =
	'Ganz sicher ist bei den Köpfen deshalb nur ein Beschluss, dem mehr als die Hälfte aller Eigentümer zustimmt; ' +
	'holen Sie dafür vor der Versammlung Vollmachten ein.';
/** `k-bewirtschaftung-waehlen-erweitert`, unter der Regel zum Gesetz. */
const SICHER_REGEL =
	'Stimmt dabei mehr als die Hälfte aller Eigentümer zu, die abwesenden mitgezählt, kommt es auch auf den Streit um ' +
	'die Zählweise der Köpfe nicht an.';
/** Die Wahl unter L4 (`SICHER_L4`, Fassung 2026-11-29), mit dem Satz dahinter, auf den sich «Dann» bezieht. */
const SICHER_L4_DANN =
	'Sicher ist die Wahl, wenn mehr als die Hälfte aller Eigentümer zustimmt, die abwesenden mitgezählt, und sie ' +
	'zusammen mehr als die Hälfte aller Wertquoten halten. Dann kommt es weder auf den Streit um das Mehr noch auf den ' +
	'um die Zählweise der Köpfe an.';
const QUALIFIZIERT_SCHLUSS = 'Weil das umstritten ist, ist nur ein Beschluss ganz sicher, dem mehr als die Hälfte aller Eigentümer zustimmt.';
if (!QUALIFIZIERT_ERKLAERT.endsWith(QUALIFIZIERT_SCHLUSS)) fehler('«QUALIFIZIERT_ERKLAERT» endet anders.');

/** Hinter dem Satz, an dem ein «dafür» oder «Dann» hängt, nicht dazwischen. */
const JE_EINHEIT_ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[`${SICHER_KOEPFE} ${VOLLMACHTEN}`, `${SICHER_KOEPFE} ${VOLLMACHTEN} ${JE_EINHEIT}`, 1],
	[`${SICHER_KOEPFE} ${WERTQUOTEN} ${VOLLMACHTEN}`, `${SICHER_KOEPFE} ${WERTQUOTEN} ${VOLLMACHTEN} ${JE_EINHEIT}`, 2],
	[`${SICHER_KOEPFE} ${T4_WEITER}`, `${SICHER_KOEPFE} ${JE_EINHEIT} ${T4_WEITER}`, 1],
	[SICHER_647C, `${SICHER_647C} ${JE_EINHEIT}`, 1],
	[GRENZFALL, `${GRENZFALL} ${JE_EINHEIT}`, 1],
	[SICHER_REGEL, `${SICHER_REGEL} ${JE_EINHEIT}`, 1],
	[SICHER_L4_DANN, `${SICHER_L4_DANN} ${JE_EINHEIT}`, 1],
	[QUALIFIZIERT_SCHLUSS, `${QUALIFIZIERT_SCHLUSS} ${JE_EINHEIT}`, 1],
	[JE_EINHEIT_VORHER, JE_EINHEIT, 1]
];

/** Auf der Website: kein «eingestellt», das Reglement (Fachfrage C3C-F-1-3, Website). */
export const JE_EINHEIT_WEBSITE =
	'Gibt Ihr Reglement jeder Einheit eine Kopfstimme, zählen Sie auch hier je Einheit, Einstellplätze und andere ' +
	'Nebenobjekte aber nur, wenn das Reglement auch ihnen eine gibt.';

// ── Die eingetragene Partnerin: Probe für die Ablehnung, Rat, Vollmacht ─────

/**
 * Laien C1-R2-L-4; Fachfrage C3C-F-2-1: ohne die Vertretenen in der Zahl, die mildere der zwei offenen Lesarten
 * (Hauslinie Frage 83), damit die Probe keine Ablehnung übersieht (9 Anwesende, 4 Ja: 4 von 8 sagt «hängt nicht», 4
 * von 7 wäre angenommen). F-2-2: die vertretenen Wertquoten herauszunehmen kostet höchstens einen Rat zu viel.
 */
export const ABLEHNUNG =
	'Eine Ablehnung hängt an diesen Stimmen, wenn der Antrag ohne sie angenommen wäre. Rechnen Sie dafür ohne die ' +
	'Stimmen, die sie selbst und als Vertreterin abgibt. Nehmen Sie dabei sie und die von ihr Vertretenen aus der Zahl, ' +
	'an der das Mehr gemessen wird, mit Kopf und Wertquote. Alle anderen zählen wie im Ergebnis. Das verkündete ' +
	'Ergebnis bleibt.';
/** Website (Laien C1-R2-L-5; C3C-F-2-3): «weiter wie Nein» gilt nur für die erste Probe; in der zweiten fände sie weniger. */
const ABLEHNUNG_WEBSITE = ABLEHNUNG.replace(
	'Alle anderen zählen wie im Ergebnis.',
	'Alle anderen zählen wie im Ergebnis der Versammlung, auch der Eigentümer und seine Angehörigen.'
	// Runde 1 (Laien C3C-L-7): hinter dem Satz zum Eigentümer zeigte «diesen Stimmen» auf dessen Nein.
).replace('Eine Ablehnung hängt an diesen Stimmen,', 'Eine Ablehnung hängt an den Stimmen der Partnerin,');
const PARTNER_ZUSAMMEN = 'Bei dieser Probe zählen Sie den Eigentümer und seine Angehörigen weiter wie Nein-Stimmen.';

/** Laien C1-R2-L-6; C3C-F-3-1: ein praktischer Rat, keine Wertung. */
export const RAT_BEI =
	'Rat gibt etwa die Anwältin oder der Anwalt, die für die Klage vorgesehen sind; ist niemand vorgesehen, eine ' +
	'Anwältin oder ein Anwalt mit Erfahrung im Stockwerkeigentum.';

/** Der Schluss von `EILE` (Fassung 2026-12-06), in Anwendung und Website gleich. */
const VERLAENGERN_VORHER =
	'Bis eine weitere Versammlung entscheidet, kann die Bewirtschaftung beim Gericht eine Verlängerung der Frist ' +
	'beantragen, aber nur vor ihrem Ablauf.';
/**
 * Laien C1-R3-L-4; Fachfrage C3C-F-3-2: Die Leitung kann der Bewirtschaftung nichts befehlen, aber vereinbaren; das
 * Gesuch stellt sie ohne Beschluss (C1-R2-F-1). Erstreckt wird nur aus zureichenden Gründen (ZPO Art. 144 Abs. 2);
 * ungenutzt fällt die Massnahme dahin (Art. 263).
 */
export const VERLAENGERN =
	// Runde 1 (Laien C3C-L-1, Fach C3C-R1-F-3): bei geheimer Abstimmung steht die Abhängigkeit erst nachher fest;
	// F-4: «gestellt» statt «eingehen» (ZPO Art. 143 Abs. 1).
	'Vereinbaren Sie mit der Bewirtschaftung, dass sie beim Gericht eine Verlängerung der Frist beantragt, bis eine ' +
	// Runde 2 (Laien C3C-R2-L-5, Fach C3C-R2-F-5): bei geheimer Abstimmung vorsorglich ansprechen und wann geprüft wird.
	'weitere Versammlung entscheidet. Tun Sie das noch im Saal. Stimmt die Versammlung geheim ab, sprechen Sie es dort ' +
	'vorsorglich an und prüfen Sie gleich nach der Versammlung. Hängt die Ablehnung an diesen Stimmen, vereinbaren Sie ' +
	'es sofort. Einen Beschluss braucht sie dafür nicht. Das Gesuch muss vor ' +
	'Ablauf der Frist gestellt sein, besser einige Tage vorher, und nennt den Grund, möglichst mit dem Datum der weiteren ' +
	'Versammlung. Ob das Gericht die Frist verlängert, entscheidet es. Läuft sie ungenutzt ab, fällt die vorläufige ' +
	'Eintragung dahin (ZPO Art. 263); laden Sie deshalb sofort zur weiteren Versammlung ein.';

/**
 * Laien C1-L-14; Fachfrage C3C-F-3-3: Bei der Einladung weiss die Leitung nicht, wer der Partnerin eine Vollmacht
 * gibt, und ein Satz nur bei einer Partnerin verriete die Partnerschaft. Der Rat steht deshalb allgemein in
 * `VOLLMACHT_AN_IHN`, hier nur, was gilt, wenn sie später bekannt wird.
 */
export const PARTNER_VOLLMACHT =
	'Erfahren Sie, dass jemand, der mitstimmen darf, der eingetragenen Partnerin eine Vollmacht gegeben hat, bitten ' +
	// Runde 1 (Laien C3C-L-2): auch wenn sie nicht selbst Eigentümerin ist, sonst fehlen die Proben.
	// Runde 2 (Fach C3C-R2-F-4): «ebenso» trägt die offene Abstimmung mit. Runde 3 (Fach C3C-R3-F-1, Laien C3C-R3-L-3):
	// die Proben gelten auch bei geheimer Abstimmung (BGE 134 III 481 E. 3.9; Hauslinie Frage 97).
	'Sie ihn, sie einer anderen Person zu geben. Legt die Partnerin sie im Saal vor, lassen Sie sie damit stimmen, auch ' +
	'wenn sie selbst nicht Eigentümerin ist, und rechnen Sie die Proben wie oben. Stimmt die Versammlung offen ab, ' +
	'halten Sie dazu ebenso fest, wie sie stimmt.';

/** Runde 1 (Laien C3C-L-3; Fach C3C-R1-F-5): als Rat, nicht in der Reihe der Personen im Ausstand. */
const PARTNER_RAT_EINLADUNG = 'Raten Sie dasselbe für seine eingetragene Partnerin oder seinen eingetragenen Partner.';
/** Bei mehreren Säumigen folgt kein Absatz zur Partnerin; dort mit dem Grund (Runde 2, Laien C3C-R2-L-4: «Diese»). */
const PARTNER_RAT_SAEUMIGE =
	'Raten Sie dasselbe für seine eingetragene Partnerin oder seinen eingetragenen Partner: Diese stimmen mit, ob zu ' +
	'Recht, ist aber nicht geklärt.';
const EINLADUNG_VORHER = 'Raten Sie deshalb in der Einladung beim Traktandum zur Klage, die Vollmacht dafür nicht diesen Personen zu geben.';
/** C3C-F-3-3: immer gleich, damit er keine Partnerschaft verrät (Hauslinie Frage 97: zulässig). */
export const VOLLMACHT_AN_IHN = einmal(
	VOLLMACHT_AN_IHN_VORHER,
	EINLADUNG_VORHER,
	// Runde 1 (Laien C3C-L-3, L-6; Fach C3C-R1-F-5): ein Rat, keine Rechtsfolge. Runde 2 (Laien C3C-R2-L-4): ohne den
	// Grund, den der Absatz zur Partnerin gleich danach nennt («ob sie nicht mitstimmen, ist nicht geklärt»).
	`${EINLADUNG_VORHER} ${PARTNER_RAT_EINLADUNG}`,
	'«VOLLMACHT_AN_IHN», Einladung'
);

// ── Mehrere Säumige: das Blatt statt der weiteren Versammlung ───────────────

const EINLADUNG_SAEUMIGE_VORHER =
	'Raten Sie deshalb in der Einladung beim Traktandum, das den Säumigen nennt, die Vollmacht dafür nicht ihm, ' +
	'seinem Ehegatten oder einem Verwandten in gerader Linie zu geben. ';
const BLATT_STELLE = 'je Klage auf einem eigenen Blatt mit dem Wortlaut (Rz. 125 ad Art. 712m). ';

/**
 * Laien C3B4-R2-L-1, R3-L-1; Fachfrage C3C-F-4: Absender gleichgültig (BGer 5A_773/2019 E. 3.2), Frist ohne Vorgabe,
 * kürzer nur so, dass danach noch geklagt werden kann (F-4-2). F-4-3 (mittel): Der Säumige muss sich vor dem Beschluss
 * äussern können (BGer 5A_198/2014 E. 5.3.4, E. 5.4; für das Blatt Folgerung); deshalb an alle Eigentümer, und
 * zuerst an ihn (Runde 1, C3C-R1-F-1). F-4-4: die
 * eingetragene Partnerin unterschreibt mit, so offen wie ihre Stimme; eine Einheit, an der der Säumige mitberechtigt
 * ist, unterschreibt nicht (Rz. 23 ad Art. 712o). F-4-1: die Vollmacht «am besten für diesen Antrag» (Rz. 22).
 */
export const MEHRERE_SAEUMIGE = einmal(
	einmal(
		MEHRERE_SAEUMIGE_VORHER,
		EINLADUNG_SAEUMIGE_VORHER,
		`${EINLADUNG_SAEUMIGE_VORHER}${PARTNER_RAT_SAEUMIGE} `,
		'«MEHRERE_SAEUMIGE», Einladung'
	),
	BLATT_STELLE,
	BLATT_STELLE +
		// Runde 1 (Fach C3C-R1-F-1, mittel; Laien C3C-L-4): Das Blatt ist mit der letzten Unterschrift gefasst
		// (Rz. 128 ad Art. 712m); die Anhörung muss davor liegen (E. 5.3.4 «préalablement»). Fristen als Folgerung aus
		// Rz. 26, 27 ad Art. 712n. Laien C3C-L-9: was mit der Einladung geschieht, wenn alle unterschreiben.
		// Runde 2 (Fach C3C-R2-F-2): die Angehörigen wie an der Versammlung (Hinweis derselben Karte); F-3, Laien
		// C3C-R2-L-2: an der Versammlung hört man ihn trotzdem an. F-1, L-1: mit dem ersten Schreiben einladen, auf
		// einen Tag nach der Frist des Blatts, sonst kommt die Versammlung später als die «sofort einberufene» (Rz. 78).
		'Schicken Sie den Antrag zuerst dem Eigentümer, gegen den geklagt werden soll, mit einer Frist von etwa zehn ' +
		// Runde 3 (Fach C3C-R3-F-3): das Bundesgericht verlangt die Äusserung vor dem Beschluss, nicht Schreiben und Frist.
		'Tagen, sich dazu zu äussern. Sich vor dem Beschluss äussern zu können, verlangt das Bundesgericht für die ' +
		'Versammlung; auch dort hören Sie ihn vor der Abstimmung an (BGer 5A_198/2014 E. 5.3.4). Sind sein Ehegatte oder Verwandte in gerader Linie hier Eigentümer, ' +
		'schicken Sie den Antrag sicherheitshalber auch ihnen. Danach schicken Sie das Blatt allen Eigentümern, am einfachsten ' +
		'über die Bewirtschaftung, mit den Äusserungen und einer Frist von etwa zwei Wochen. Eilt es, wählen Sie kürzere ' +
		// Runde 3 (Fach C3C-R3-F-2): eingeladen werden alle (Rz. 48 ad Art. 712n); Laien C3C-R3-L-1: die Einladungsfrist.
		'Fristen, die ihm noch einige Tage lassen und nach denen noch rechtzeitig geklagt werden kann. Laden Sie dann, ' +
		// Runde 4 (Fach C3C-R4-F-1 bis F-3, Laien C3C-R4-L-1): keine gesetzliche Einladungsfrist (Rz. 25 ad Art. 712n),
		// angemessen, in der Regel zehn Tage (Rz. 26, 27), ab Erhalt (Rz. 30, 42); kommt sie zu spät, ist es dringend.
		'wenn Sie ihm schreiben, alle Eigentümer zu einer ausserordentlichen Versammlung ein. Sie findet gleich nach der ' +
		'Frist des Blatts statt, aber nicht vor Ablauf der Einladungsfrist Ihres Reglements, ab Erhalt gerechnet. Nennt es ' +
		// Codeprüfung c3c, N3: ein Massstab mit «sofort einberufen» weiter unten; reicht der Tag nach dem Blatt nicht,
		// der erste Tag nach der Einladungsfrist, und erst wenn auch der zu spät kommt, ist es dringend (Rz. 78).
		'keine, lassen Sie in der Regel mindestens zehn Tage (Rz. 26, 27 ad Art. 712n). Wäre sie so zu spät für die ' +
		'Klage, setzen Sie sie auf den ersten Tag nach der Einladungsfrist an, auch vor dem Ende des Blatts. Kommt auch ' +
		'das zu spät und unterschreiben nicht alle, ist der Fall dringend (Rz. 78 ad Art. 712t); was dann gilt, steht ' +
		'weiter unten. ' +
		'Unterschreiben alle, die mitstimmen dürfen, sagen Sie sie wieder ab. ' +
		// Runde 6 (Fach C3C-R6-F-1): wer unterschrieben hat, bliebe sonst weg (Rz. 131, 135 ad Art. 712m, Folgerung).
		'Schreiben Sie in die Einladung, dass eine Unterschrift auf dem Blatt an der Versammlung nicht als Stimme zählt. ' +
		'Wer zustimmt und nicht kommen kann, gibt für die Versammlung eine Vollmacht. Er, sein Ehegatte und seine ' +
		'Verwandten in gerader Linie unterschreiben das Blatt gegen ' +
		'ihn nicht, ebenso wenig eine Einheit, die ihm mit anderen gehört. Seine eingetragene Partnerin unterschreibt mit, ' +
		'wenn sie Eigentümerin ist. Gehört eine Einheit, die ' +
		'mitstimmt, mehreren, unterschreiben alle oder einer mit schriftlicher Vollmacht der übrigen, am besten für ' +
		'diesen Antrag (Rz. 22 ad Art. 712o). ',
	'«MEHRERE_SAEUMIGE», Blatt'
);

/** Der zweite Weg über ein Blatt, nur in der Anwendung (Codeprüfung c3c, N1): mit Verweis auf die Anleitung oben. */
export const MEHRERE_SAEUMIGE_VOTUM = einmal(
	MEHRERE_SAEUMIGE_VOTUM_VORHER,
	'oder mit einem Blatt aller, die mitstimmen dürfen. ',
	'oder mit einem Blatt aller, die mitstimmen dürfen. Für das Blatt gilt, was oben dazu steht, mit der Anhörung zuerst. ' +
		// Runde 6 (Laien C3C-R6-L-1, mittel): bei laufender Frist des Gerichts nicht zurückhalten, wie an der Partnerin
		// (`EILE`, Fachfrage C1-F-1). Runde 7 (Fach C3C-R7-F-1, F-2, Wortlaut der Fachprüfung): gestützt auf den
		// verkündeten Beschluss, kein dringender Fall (Rz. 76 ad Art. 712t; anfechtbar, Rz. 209 ad Art. 712m), und was
		// nach einer abgelehnten Bestätigung gilt.
		'Läuft schon die Frist, die das Gericht bei der vorläufigen Eintragung des Pfandrechts für die Klage gesetzt hat, ' +
		'und fehlt die Bestätigung noch, klagt die Bewirtschaftung. Sie reicht die Klage einige Tage vor Ablauf der Frist ' +
		'ein, gestützt auf den verkündeten Beschluss und am besten auf anwaltlichen Rat (Rz. 76 ad Art. 712t). Die ' +
		'Bestätigung holen Sie danach trotzdem ein. Kommt sie nicht innert der Frist, die das Gericht dafür setzt, können ' +
		'die Kosten an der Bewirtschaftung hängen bleiben (Rz. 79 ad Art. 712t). Lehnt eine weitere Versammlung die ' +
		'Bestätigung ab, entscheidet die Bewirtschaftung nur auf Rat, ob sie klagt oder die Klage weiterführt. ',
	'«MEHRERE_SAEUMIGE_VOTUM», Blatt'
);

// ── Das Regelwerk ───────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	...JE_EINHEIT_ERSETZUNGEN,
	[ABLEHNUNG_VORHER, ABLEHNUNG, 1],
	[RAT_BEI_VORHER, RAT_BEI, 1],
	[VERLAENGERN_VORHER, VERLAENGERN, 1],
	[PARTNER_VOLLMACHT_VORHER, PARTNER_VOLLMACHT, 1],
	[VOLLMACHT_AN_IHN_VORHER, VOLLMACHT_AN_IHN, 1],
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
 * Ein Wortlaut der Fassungen bis 2026-12-12, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Website ─────────────────────────────────────────────────────────────────

/**
 * Die Sätze zur eingetragenen Partnerin auf der Website (`scripts/quorumsbaum-export.mjs`): wie in der Anwendung, mit
 * der Probe der Website (C3C-F-2-3) und dem Satz zur ersten Probe an ihr gebunden.
 */
const PARTNER_WEBSITE_PROBEN = einmal(
	einmal(nachDieserFassung(PARTNER_WEBSITE_VORHER), ABLEHNUNG, ABLEHNUNG_WEBSITE, '«PARTNER_WEBSITE», Ablehnung'),
	PARTNER_ZUSAMMEN_VORHER,
	PARTNER_ZUSAMMEN,
	'«PARTNER_WEBSITE», erste Probe'
);
/**
 * Codeprüfung c3c, N4: Hinter «auch der Eigentümer und seine Angehörigen» zeigte «an diesen Stimmen» auf diese; wie
 * Laien C3C-L-7 an der Probe. Und der Rat zur Partnerin für die Einladung steht auf der Website hinter dem Satz, der
 * sie nennt: Dort folgen dem Rat zur Vollmacht sonst die Sätze zu den Wertquoten im Ausstand.
 */
const PARTNER_ANFANG_SATZ = 'ob sie nicht mitstimmen, ist nicht geklärt.';
export const PARTNER_RAT_WEBSITE =
	// Runde 6 (Laien C3C-R6-L-2): für sich gelesen läge es nahe, gezielt zu schreiben (C3C-F-3-3).
	// Runde 7 (Fach C3C-R7-F-3): nur in jeder Einladung mit einer solchen Klage schützt es die Person.
	'Raten Sie deshalb in jeder Einladung mit einer solchen Klage, allgemein und ohne Namen, die Vollmacht dafür auch ' +
	'nicht einer solchen Person zu geben.';
export const PARTNER_WEBSITE = einmal(
	PARTNER_WEBSITE_PROBEN.split('Ergebnis an diesen Stimmen').join('Ergebnis an den Stimmen der Partnerin')
		.split('Ablehnung an diesen Stimmen').join('Ablehnung an den Stimmen der Partnerin')
		// Mit dem längeren Bezug über 180 Zeichen: geteilt.
		.split(' auf und prüfen Sie nach der Versammlung, ob das Ergebnis').join(' auf. Prüfen Sie nach der Versammlung, ob das Ergebnis'),
	PARTNER_ANFANG_SATZ,
	`${PARTNER_ANFANG_SATZ} ${PARTNER_RAT_WEBSITE}`,
	'«PARTNER_WEBSITE», Rat'
);
if (PARTNER_WEBSITE.includes('an diesen Stimmen')) fehler('«PARTNER_WEBSITE» trägt noch «an diesen Stimmen».');
/** Die Vollmacht an den Säumigen auf der Website, ohne den Rat zur Partnerin, der dort in `PARTNER_WEBSITE` steht. */
export const VOLLMACHT_AN_IHN_WEBSITE = einmal(VOLLMACHT_AN_IHN, ` ${PARTNER_RAT_EINLADUNG}`, '', '«VOLLMACHT_AN_IHN», Website');

const ABSATZ = 'Bei ausstehenden Beiträgen';
const PROZESS_ID = 'k-prozessfuehrung';

/** Der Absatz der Website mit den mehreren Säumigen dieser Fassung; sonst wie in der Fassung 2026-12-12. */
export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: (VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`)).map((a) =>
		a.vorspann === ABSATZ ? { ...a, text: einmal(a.text, MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE, `«${ABSATZ}»`) } : a
	)
};
if (JSON.stringify(VOR_K) === JSON.stringify(VOR_K_VORHER)) fehler('VOR_K trägt die mehreren Säumigen nicht.');

export const REGELWERK_2026_12_13 = {
	...ersetzt,
	fassung: '2026-12-13',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-13 nennt jeder sichere Weg «mehr als die Hälfte aller Eigentümer» auch die Kopfstimme ' +
		'je Einheit. An der Prozessführung rechnet die Probe für eine Ablehnung ohne die Vertretenen der eingetragenen ' +
		'Partnerin, der Rat nennt, wer ihn gibt und wie die Frist verlängert wird, und das Blatt statt der weiteren ' +
		'Versammlung geht an alle Eigentümer, mit Frist und Anhörung des Säumigen.'
} satisfies Regelwerk;
