/**
 * Fassung 2026-12-06: Zahlen zu jedem weiteren Ergebnis und was an derselben Probe hängt (Block c1 der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c)», Stand `7a9b8a5e`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-05 abgeleitet. Die Fassungen bis 2026-12-05 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Zahlen auch zu einem gleich ausfallenden weiteren Ergebnis** (Laien F1-L-1, Fach F1-F-1): Ab dieser Fassung
 *    nennt Votum bei offener Abstimmung hinter «dasselbe Ergebnis» die Zahlen, in Leitung, Protokoll, Auswertung und
 *    Stimmnachweis. Das ist Code, kein Wortlaut des Regelwerks: `ZAHLEN_AUCH_GLEICH_AB` in `domain/auszaehlung.ts`
 *    setzt beim Auszählen das Merkmal `zahlenAuchGleich` am Ergebnis. Bei geheimer Abstimmung bleiben die Zahlen weg
 *    (Produktentscheid 28.09.2026).
 *  - **Der sichere Weg ohne Zahlen** an `k-prozessfuehrung` (`OHNE_ZAHLEN`, nur Anwendung und Handbuch): Er gilt
 *    jetzt, wo Votum keine Zahlen zeigt, vor allem bei geheimer Abstimmung, mit den Köpfen je Einheit (F1-R3-F-1),
 *    der Handzählung (F1-R3-L-2; Fachfrage C1-F-2-1) und der strengeren Bestimmung «so wie sie das Mehr misst»
 *    (F1-R3-L-1, F1-R3-H-1).
 *  - **Die eingetragene Partnerin** (Nr 47, an derselben Karte, Anwendung, Handbuch und Website): «Seine»
 *    (K5G6-R6-L-1), die Probe für eine Ablehnung (K5G6-L-5, R3-L-2; Fachfrage C1-F-5-1) und die Eile, wenn die
 *    Frist zur Klage nach der vorläufigen Eintragung des Pfandrechts schon läuft (C1-F-5-2).
 *
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-25-votum-c1-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-25-votum-c1-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_05, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-05';
import {
	AN_JEDEM_ERGEBNIS,
	OHNE_ZAHLEN as OHNE_ZAHLEN_VORHER,
	PARTNER_ANWENDUNG as PARTNER_ANWENDUNG_VORHER,
	RAT as RAT_ANWENDUNG,
	RAT_VORHER as RAT_WEBSITE
} from './quorum-2026-12-02';
import {
	PARTNER_SAETZE,
	PARTNER_VOLLMACHT,
	PARTNER_WEBSITE as PARTNER_WEBSITE_VORHER,
	PARTNER_ZUSAMMEN
} from './quorum-2026-12-01';

const VOR = REGELWERK_2026_12_05;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-06: ${text}`);
}

// ── Der sichere Weg, wo Votum keine Zahlen zeigt ────────────────────────────

/**
 * Seit dieser Fassung zeigt Votum bei offener Abstimmung zu jedem weiteren Ergebnis Zahlen; der sichere Weg bleibt
 * für die geheime Abstimmung (dort hat die Leitung im Saal keine Zahlen, gerechnet wird nachher am
 * Stimmnachweisblatt, wie der Satz danach sagt; C1-F-2-3), L8 und die Handzählung ohne Wertquoten. Fachfrage C1,
 * Frage 2: die Köpfe je Einheit (Rz. 186 ad Art. 712m; BGE 143 III 537 E. 4.2.3 und 4.2.4), beide Proben unter
 * einer strengeren Bestimmung, und an der Handzählung, was im Saal noch geht (C1-F-2-1: nach der Versammlung lassen
 * sich die Wertquoten nicht mehr erheben).
 */
export const OHNE_ZAHLEN =
	'Zeigt Votum zu einem Ergebnis keine Zahlen, etwa bei geheimer Abstimmung, bleibt ein sicherer Weg. Sicher ' +
	'ist der Beschluss dann, wenn auch mit diesen Stimmen als Nein mehr als die Hälfte aller Eigentümer zustimmt ' +
	'und diese mehr als die Hälfte aller Wertquoten halten. Zählt Ihre Gemeinschaft die Köpfe je Einheit, zählen ' +
	'Sie auch hier je Einheit. Mitgezählt werden die abwesenden Eigentümer und die im Ausstand, mit Kopf und ' +
	'Wertquote. Zählen Sie bei offener Abstimmung hier deshalb nicht nur die Köpfe von Hand. Ist es schon ' +
	'geschehen, halten Sie noch im Saal fest, wer zugestimmt hat, und rechnen Sie mit deren Wertquoten. Geht das ' +
	'nicht mehr, holen Sie Rat ein, bevor Sie den Beschluss umsetzen; läuft schon die Frist für die Klage, gilt, ' +
	'was unten zur Frist steht. Verlangt eine hinterlegte Bestimmung Ihres Reglements ein strengeres Mehr, ' +
	'rechnen Sie auch nach ihr, so wie sie das Mehr misst.';

// ── Nr 47: wessen Partnerin, die Probe für eine Ablehnung, der Rat ─────────

/**
 * «Seine»: nur die Partnerin des Beklagten selbst (K5G6-R6-L-1; Fachfrage C1, Frage 6: Art. 68 knüpft an die
 * Person, die stimmt).
 */
export const PARTNER_ANFANG_VORHER =
	'Eingetragene Partnerinnen und Partner nennt das Gesetz hier nicht; ob auch sie nicht mitstimmen, ist nicht geklärt.';
export const PARTNER_ANFANG =
	'Seine eingetragene Partnerin oder seinen eingetragenen Partner nennt das Gesetz hier nicht; ob sie nicht ' +
	'mitstimmen, ist nicht geklärt.';

/**
 * Die Probe «wie ein Nein» misst nur eine Annahme (K5G6-L-5, R3-L-2). Für eine Ablehnung rechnet die Leitung ohne
 * ihre Stimmen, auch in der Zahl, an der das Mehr gemessen wird; bleibt die Partnerin dort, findet die Probe nie
 * eine Ablehnung, die an ihrem Nein hängt (Fachfrage C1-F-5-1, mittel: 8 Anwesende, 4 Ja, abgelehnt; ohne sie 4 von
 * 7, angenommen). Direkt hinter der Probe für die Annahme, nicht beim geheimen Weg (Laien C1-L-1); als Rechnung,
 * nicht als Streichung, und das verkündete Ergebnis bleibt (Fach C1-F-2, Laien C1-L-5; Hauslinie Frage 97); alle
 * anderen wie im Ergebnis, auch auf der Website, wo davor die Angehörigen als Nein zählen (C1-F-3).
 */
export const ABLEHNUNG =
	'Eine Ablehnung hängt an diesen Stimmen, wenn der Antrag ohne sie angenommen wäre. Rechnen Sie dafür ohne ihre ' +
	'Stimmen und ohne sie in der Zahl, an der das Mehr gemessen wird, mit Kopf und Wertquote; alle anderen zählen ' +
	'wie im Ergebnis. Das verkündete Ergebnis bleibt.';

/** «Beide Proben» statt «das» (Fach C1-F-3): auch die für eine Ablehnung an jedem weiteren Ergebnis. */
export const AN_JEDEM_ERGEBNIS_NEU =
	'Rechnen Sie beide Proben auch an jedem weiteren Ergebnis, das Votum nach der Auszählung nennt.';

/** Der Schluss des Rats (`PARTNER_RAT`, Fassung 2026-12-01), auf der Website und in der Anwendung gleich. */
export const RAT_SCHLUSS = ': bei einer Annahme, bevor Sie den Beschluss umsetzen, bei einer Ablehnung gleich nach der Versammlung.';
/**
 * Die Sätze nur der Anwendung und des Handbuchs zu Nr 47 (die Website nennt keine weiteren Ergebnisse); der Abzug prüft,
 * dass keiner davon auf die Website gelangt (`scripts/quorumsbaum-export.mjs`).
 */
export const NR47_ANWENDUNG = `${AN_JEDEM_ERGEBNIS_NEU} ${OHNE_ZAHLEN}`;
/** Bei wem (Laien C1-L-3), wie an der Familienwohnung der Ausschlussklage (Fassung 2026-12-05). */
export const RAT_BEI = 'Rat gibt etwa die Anwältin oder der Anwalt, die für die Klage vorgesehen sind.';
/** Was nach einer verkündeten Ablehnung gilt, auch wenn ein weiteres Ergebnis anders lautet (nur Anwendung). */
export const WEITERES_ANDERS = ', auch wenn ein weiteres Ergebnis anders lautet.';
/**
 * Die Eile (K5G6-L-5; Fachfrage C1-F-5-2), getrennt nach dem Ausgang (Fach C1-F-1, mittel; Laien C1-L-1, hoch): Die
 * Frist, die das Gericht bei der vorläufigen Eintragung für die Klage setzt, wartet nicht auf den Rat (ZPO Art. 263;
 * Rz. 52 ad Art. 712i). Nach einer Annahme lässt sich eine Klage in der Frist mit nachgeholter Ermächtigung meist
 * retten (Rz. 79 ad Art. 712t, Rz. 56 ad Art. 712i). Nach einer Ablehnung fehlt die Ermächtigung; ob der Vorbehalt
 * dringender Fälle dann greift, ist offen (Rz. 77, 78 ad Art. 712t; Fach C1-R3-F-3), und die Nachfrist setzt ein
 * Versehen voraus (Rz. 56 ad Art. 712i, letzter Satz). Eine gerichtliche Frist lässt sich nur auf ein Gesuch vor
 * ihrem Ablauf erstrecken (ZPO Art. 144 Abs. 2); das Gesuch stellt die Bewirtschaftung im summarischen Verfahren
 * ohne Beschluss (Fach C1-R2-F-1, Folgerung aus Rz. 51 ad Art. 712i, Rz. 64 und 82 ad Art. 712t; Laien
 * C1-R2-L-1). Massgeblich ist das verkündete Ergebnis, nicht ein weiteres (C1-R2-F-3; Rz. 234 und 235 ad Art. 712m).
 */
export const EILE =
	'Läuft schon die Frist, die das Gericht bei der vorläufigen Eintragung des Pfandrechts für die Klage gesetzt hat, ' +
	'holen Sie den Rat sofort ein. Nach einer verkündeten Annahme reicht die Bewirtschaftung die Klage in dieser ' +
	'Frist ein, auch wenn der Rat noch aussteht. Nach einer verkündeten Ablehnung fehlt die Ermächtigung' +
	WEITERES_ANDERS +
	' Geklagt wird dann nur auf Rat. Bis eine weitere Versammlung entscheidet, ' +
	'kann die Bewirtschaftung beim Gericht eine Verlängerung der Frist beantragen, aber nur vor ihrem Ablauf.';

/** Der Text zwischen zwei Stellen, die je genau einmal stehen; sonst bricht die Fassung ab. */
function zwischen(text: string, von: string, bis: string, wo: string): string {
	const a = text.split(von);
	if (a.length !== 2) fehler(`«${von.slice(0, 50)}…» steht in ${wo} ${a.length - 1}-mal statt einmal.`);
	const b = a[1].split(bis);
	if (b.length !== 2) fehler(`«${bis.slice(0, 50)}…» steht in ${wo} ${b.length - 1}-mal statt einmal.`);
	return b[0];
}

/** Die Probe für die Annahme, wie bisher, mit «Seine». */
const PROBE = `${PARTNER_ANFANG}${zwischen(
	PARTNER_ANWENDUNG_VORHER,
	PARTNER_ANFANG_VORHER,
	` ${AN_JEDEM_ERGEBNIS}`,
	'«PARTNER_ANWENDUNG»'
)}`;
/** Der geheime Weg der Anwendung (`GEHEIM` und `PARTNER_IN_VOTUM` der Vorfassungen), unverändert. */
const GEHEIM_ANWENDUNG = zwischen(
	PARTNER_ANWENDUNG_VORHER,
	`${OHNE_ZAHLEN_VORHER} `,
	` ${RAT_ANWENDUNG}`,
	'«PARTNER_ANWENDUNG»'
);
/** Der geheime Weg der Website (`PARTNER_GEHEIM`, Fassung 2026-12-01), unverändert. */
const GEHEIM_WEBSITE = zwischen(
	PARTNER_WEBSITE_VORHER,
	`${PARTNER_ZUSAMMEN} `,
	` ${RAT_WEBSITE}`,
	'«PARTNER_WEBSITE»'
);

/**
 * Weiss die Leitung nicht, wie sie gestimmt hat, etwa auf neutralen Zetteln im Ausfall, rechnet sie mit der
 * ungünstigen Annahme (Laien C1-R2-L-2): Sonst hätte der geheime Weg dort keinen Ausgang. Mit ihren Stimmen als
 * Vertreterin (Laien C1-R3-L-1, Fach C1-R3-F-1), als Annahme darüber, wie sie gestimmt hat, nicht als Zählweise
 * (Laien C1-R4-L-1, Fach C1-R4-F-1, Wortlaut der Fachprüfung Runde 4).
 */
export const UNBEKANNT =
	'Wissen Sie nicht, wie sie gestimmt hat, auch als Vertreterin, etwa auf neutralen Zetteln, nehmen Sie an, alle ' +
	'diese Stimmen lauteten bei einer Annahme Ja, bei einer Ablehnung Nein. Rechnen Sie damit die Proben wie oben.';

/**
 * Die Sätze der Anwendung und des Handbuchs zur eingetragenen Partnerin, neu geordnet wie auf der Website (Laien
 * C1-L-1, C1-L-4, C1-R2-L-2): die zwei Proben, dass sie an jedem Ergebnis gelten, der Weg ohne Zahlen und der
 * geheime Weg beisammen, am Schluss der Rat mit der Eile.
 */
export const PARTNER_ANWENDUNG =
	`${PROBE} ${ABLEHNUNG} ${AN_JEDEM_ERGEBNIS_NEU} ${OHNE_ZAHLEN} ${GEHEIM_ANWENDUNG} ${UNBEKANNT} ` +
	`${RAT_ANWENDUNG}${RAT_SCHLUSS} ${RAT_BEI} ${EILE}`;

/** Dieselben Sätze auf der Website (`scripts/quorumsbaum-export.mjs`), dort weiter mit «das Ergebnis» und ohne Votum. */
export const PARTNER_WEBSITE =
	`${PROBE} ${PARTNER_ZUSAMMEN} ${ABLEHNUNG} ${GEHEIM_WEBSITE} ${UNBEKANNT} ${RAT_WEBSITE}${RAT_SCHLUSS} ${RAT_BEI} ` +
	// Ohne «auch wenn ein weiteres Ergebnis anders lautet»: Die Website nennt keine weiteren Ergebnisse (Codeprüfung c1, 7).
	`${EILE.replace(WEITERES_ANDERS, '.')} ` +
	PARTNER_VOLLMACHT;
if (`${PARTNER_SAETZE} ${PARTNER_VOLLMACHT}` !== PARTNER_WEBSITE_VORHER)
	fehler('«PARTNER_WEBSITE» der Fassung 2026-12-01 ist anders gebaut.');

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [[PARTNER_ANWENDUNG_VORHER, PARTNER_ANWENDUNG, 1]];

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
 * Ein Wortlaut der Fassungen bis 2026-12-05, wie er in dieser Fassung lautet: die Ersetzungen der
 * Vorfassungen und die dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der
 * Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_12_06 = {
	...ersetzt,
	fassung: '2026-12-06',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-06 nennt Votum bei offener Abstimmung auch zu einem weiteren Ergebnis, das gleich ' +
		'ausfällt, die Zahlen. An der Karte zur Prozessführung sagt der Hinweis zur eingetragenen Partnerin des ' +
		'Eigentümers, wie Sie eine Ablehnung prüfen und wann der Rat eilt.'
} satisfies Regelwerk;
