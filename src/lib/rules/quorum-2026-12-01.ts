/**
 * Fassung 2026-12-01: was für eine eingetragene Partnerin des Eigentümers gilt, als Eigentümerin und als
 * Vertreterin, wenn offen ist, ob sie bei einer Ermächtigung der Bewirtschaftung gegen ihn mitstimmt (Nr 47); was die
 * Ermächtigung im Voraus trägt und umfasst (F-1). Auftrag K5, Gruppe 6, Stand `42620364`.
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-11-30 abgeleitet. Die Fassungen bis 2026-11-30
 * bleiben unverändert. Kein Mehr, kein Reglementsrecht, keine Frage ändert sich; an der Lesart von
 * `k-bewirtschaftung-waehlen-erweitert` nur der Text eines Hinweises (die Kurzform der Wartezeit).
 *
 * **Was sich ändert:**
 *
 *  - An `k-prozessfuehrung` (Nr 47, Fachfrage A, Frage 1): Der Absatz zu den Angehörigen bekommt einen
 *    Schritt für den Saal, als eigener Block hinter dem Satz zu den Vollmachten an den Eigentümer und seine
 *    Angehörigen. Das Gesetz nennt die eingetragene Partnerin bei Art. 68 nicht; sie stimmt mit, ihre Stimme
 *    wird festgehalten (offen im Protokoll, geheim auf dem Zettel oder in der Aufzeichnung), und sicher ist
 *    der Beschluss, wenn er auch mit ihren Stimmen als Nein reicht. Anwendung und Handbuch tragen
 *    `PARTNER_ANWENDUNG` (mit dem Satz zu Votum), die Website `PARTNER_SAETZE` (mit dem Satz zu beiden Proben,
 *    `PARTNER_ZUSAMMEN`), alle drei dazu `PARTNER_VOLLMACHT`; sonst dieselben Sätze (Laien- und Fachprüfung
 *    K5 G6, sechs Runden: drei Fassungen liessen verschieden handeln).
 *  - An `k-prozessfuehrung` (F-1, Fachprüfung der Website-FAQ): Die Ermächtigung im Voraus gilt «für alle
 *    Verfahren», nicht «für alle» (Rz. 88 f. ad Art. 712t), der Antrag auf die definitive Eintragung des
 *    Pfandrechts gehört dazu (Rz. 14 ad Art. 712i), und als sicher gilt der eigene Beschluss, auch wenn
 *    eine allgemeine Ermächtigung besteht (Runde 4, F4-1). Der erste Satz «eigens für seine fälligen und
 *    künftigen Beiträge» trägt den Antrag auf die Eintragung nicht (Rz. 89a ad Art. 712t). Dazu das eigene
 *    Traktandum (Rz. 31 und 40 ad Art. 712n), wie die geprüfte FAQ der Website, und in ihrer Reihenfolge:
 *    Pfandrecht und eigener Beschluss erst nach dem Satz zum Bundesgericht, dessen «dabei» sonst auf sie
 *    zeigte (K5G6-F-5, L-6; BGer 5A_590/2011 betraf die Forderungsklage). Pfandrecht, eigener
 *    Beschluss und Traktandum stehen nur im Website-Absatz (`VOR_K`): Der Hinweis der Anwendung
 *    (`AUSSTEHENDE_BEITRAEGE`, 2026-11-27) nimmt aus dem Absatz nur die Sätze vor «Ist die Ermächtigung
 *    erteilt …», und die Sätze zur Ermächtigung im Voraus gehören nicht dazu. In der Anwendung ändert F-1
 *    nur `NUR_ANWENDUNG`.
 *  - Der Stand «für alle im Voraus» steht an zwei Orten: im Website-Absatz (`VOR_K`, hier nachgeführt) und
 *    in der Begründung der Karte in der Anwendung (`NUR_ANWENDUNG`, seit der Fassung 2026-11-24). `AUSSTEHENDE_BEITRAEGE` enthält
 *    ihn nicht und bleibt, wie es ist.
 *
 *  - Die Kurzform der Wartezeit (Nr 132, Fachfrage B, Frage 3): `WARTEN_DANACH` und `WARTEN_DANACH_WAHL`
 *    der Fassung 2026-11-17 stehen an `k-grenzfall-nutzung` und `k-bewirtschaftung-waehlen-erweitert`;
 *    die Abschrift im Kern (`domain/wartezeit.ts`) bekommt dieselben zwei Sätze. Der Wächter
 *    `tests/waechter/wartezeit-nach-frist.test.ts` hält Kern und diese Fassung zeichengleich.
 *
 * Laien- und Fachprüfung, je als eigener Agent: `quellen/pruefung/zu-pruefen-2026-11-24-votum-k5-g6.md`, dazu
 * `…-runde2.md` bis `…-runde6.md`.
 * Die Wortlaute stammen aus den Fachfragen vor dem Bau,
 * `quellen/pruefung/berichte/2026-11-23-votum-k5-g6-fachfrage-{a,b}-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_11_30, nachDieserFassung as nachDerVorfassung } from './quorum-2026-11-30';
import { VOR_K as VOR_K_VORHER, PROZESS_ID } from './quorum-2026-11-26';
import { WARTEN_DANACH as WARTEN_VORHER, WARTEN_DANACH_WAHL as WARTEN_WAHL_VORHER } from './quorum-2026-11-17';
import type { Absatz } from './quorum-2026-11-23';
import { VOLLMACHT_AN_IHN } from './quorum-2026-11-15';

const VOR = REGELWERK_2026_11_30;

// ── Nr 47: die eingetragene Partnerin, wenn offen ist, ob sie im Ausstand ist ─

/**
 * Der Schritt für den Saal (Fachfrage A, Frage 1, Wortlautvorschlag). Fachlich: Art. 68 nennt die
 * eingetragene Partnerin nicht; wo das Gesetz sie meint, sagt es sie (Art. 21 Abs. 1, ZPO Art. 47), und
 * eine Stimme unter Verletzung von Art. 68 zählt nicht, auch nicht die als Vertreterin (BGE 134 III 481
 * E. 3.8 und 3.9). Die Zählung als Nein ist eine Probe, nicht die Feststellung des Ergebnisses
 * (K5G6-F-1). «Im Protokoll festhalten», weil die Handzählung und die Summen von Hand keine Einzelstimmen
 * kennen (K5G6-L-2, F-3; `server/pdf/stimmnachweis.ts`); nur bei offener Abstimmung, denn bei geheimer
 * gehört die Stimme nicht ins Protokoll (Rz. 160 f. ad Art. 712m; K5G6-R2-F-2). Bei geheimer stehen die
 * Stimmen an dieser Karte auf gekennzeichneten Zetteln, weil das qualifizierte Mehr die Wertquoten braucht
 * (Rz. 162 ad Art. 712m), oder in der Aufzeichnung der Stimmen; deshalb aufbewahren und nachher prüfen
 * (K5G6-R3-F-1, R4-F-1). Der Rat auch nach einer Ablehnung, denn die Anfechtungsfrist läuft für Anwesende
 * ab der Versammlung, und das Gericht kann die Ablehnung nur aufheben (Rz. 230, 234, 235 ad Art. 712m;
 * R2-F-1).
 *
 * **Ein eigener Block hinter den Sätzen des Bestands**, nicht in ihnen: Am Ende des Absatzes zu den
 * Angehörigen zeigte «Wer ihm …» danach auf den Vollmachtgeber, auf der Website «trotzdem … auch ihre» auf
 * die Partnerin (Codeprüfung K5 G6, Runden 3 und 4, je M1). In der Anwendung und im Handbuch steht er
 * hinter `VOLLMACHT_AN_IHN`, dem Schluss des Hinweises; auf der Website hinter der Probe zum Ausstand.
 */
const PARTNER_PROBE =
	'Eingetragene Partnerinnen und Partner nennt das Gesetz hier nicht; ob auch sie nicht mitstimmen, ' +
	'ist nicht geklärt. Ist eine solche Person hier Eigentümerin, lassen Sie sie mitstimmen; stimmt die ' +
	'Versammlung offen ab, halten Sie im Protokoll fest, wie sie gestimmt hat, auch als Vertreterin. Sicher ' +
	'ist der Beschluss in diesem Punkt, wenn er auch dann reicht, wenn ihre Stimme und die Stimmen, die sie ' +
	'als Vertreterin abgibt, wie ein Nein zählen.';
const PARTNER_GEHEIM =
	'Stimmt die Versammlung geheim ab, bewahren Sie die Stimmzettel oder die Aufzeichnung der Stimmen auf ' +
	'und prüfen Sie nach der Versammlung, ob das Ergebnis an diesen Stimmen hängt.';

/**
 * Nur auf der Website, direkt hinter der Probe zur Partnerin: Dort steht die Probe zum Ausstand im Satz davor,
 * und nur zusammen sind beide sicher (Fachprüfung K5 G6, R5-F-1: 16 Köpfe, 10 Ja, davon 2 von ihr; je für sich
 * reicht es, zusammen 8 von 16). In der Anwendung steht keine solche Probe daneben.
 */
export const PARTNER_ZUSAMMEN = 'Zählen Sie dabei den Eigentümer und seine Angehörigen weiter wie Nein-Stimmen.';
const PARTNER_RAT =
	'Hängt das Ergebnis an diesen Stimmen, holen Sie Rat ein: bei einer Annahme, bevor Sie den Beschluss ' +
	'umsetzen, bei einer Ablehnung gleich nach der Versammlung.';

/** Nur in der Anwendung und im Handbuch: wo die Stimmen bei geheimer Abstimmung in Votum stehen (K5G6-R4-L-1). */
export const PARTNER_IN_VOTUM = 'In Votum stehen sie dann auf dem Stimmnachweisblatt im Abschlusspaket.';

/** Die Sätze, wie die Website sie trägt. */
export const PARTNER_SAETZE = `${PARTNER_PROBE} ${PARTNER_ZUSAMMEN} ${PARTNER_GEHEIM} ${PARTNER_RAT}`;

/** Dieselben Sätze in der Anwendung und im Handbuch, mit dem Satz zum Stimmnachweisblatt, ohne `PARTNER_ZUSAMMEN`. */
export const PARTNER_ANWENDUNG = `${PARTNER_PROBE} ${PARTNER_GEHEIM} ${PARTNER_IN_VOTUM} ${PARTNER_RAT}`;

/**
 * Vollmachten an die Partnerin (K5G6-R2-F-3, R3-F-2): eine Bitte vor der Versammlung, kein Zurückweisen im
 * Saal, und nur von jemandem, der mitstimmen darf; die Vollmacht des Eigentümers selbst oder seiner
 * Angehörigen zählt in keiner Lesart (BGE 134 III 481 E. 3.8).
 */
export const PARTNER_VOLLMACHT =
	'Hat jemand, der mitstimmen darf, der eingetragenen Partnerin eine Vollmacht gegeben, ' +
	'bitten Sie ihn möglichst schon mit der Einladung, sie einer anderen Person zu geben. Legt die Partnerin ' +
	'sie im Saal vor, lassen Sie sie damit stimmen.';

/** In der Anwendung: der Schluss des Hinweises (`VOLLMACHT_AN_IHN`, Fassung 2026-11-15) mit dem Block dahinter. */
export const PARTNER = `${VOLLMACHT_AN_IHN} ${PARTNER_ANWENDUNG} ${PARTNER_VOLLMACHT}`;

/** Auf der Website (`scripts/quorumsbaum-export.mjs`, Schlüssel `GEGEN_EIGENTUEMER`), hinter der Probe zum Ausstand. */
export const PARTNER_WEBSITE = `${PARTNER_SAETZE} ${PARTNER_VOLLMACHT}`;

// ── F-1: «im Voraus» heisst «für alle Verfahren» ─────────────────────────────

/** Im Absatz «Bei ausstehenden Beiträgen» (`VOR_K`, nur Website-Abzug; der Anwendungshinweis enthält ihn nicht). */
export const IM_VORAUS_VORHER = 'Ob eine Ermächtigung für alle im Voraus trägt, ist umstritten (Rz. 88 f. ad Art. 712t).';
export const IM_VORAUS =
	// Fachprüfung der Website-FAQ, F-1: Rz. 88 f. handelt von der Erweiterung auf alle Verfahren, nicht von
	// allen Eigentümern. Wortlaut der geprüften FAQ der Website.
	'Ob eine Ermächtigung im Voraus für alle Verfahren trägt, ist umstritten (Rz. 88 f. ad Art. 712t).';

/** Nur in der Anwendung: dieselbe Aussage mit «für alle Eigentümer oder künftige Beiträge» (F-1). */
export const NUR_ANWENDUNG_VORHER =
	'Ob eine Ermächtigung für alle Eigentümer oder für künftige Beiträge im Voraus trägt, ist ' +
	'umstritten (Rz. 88 bis 89a ad Art. 712t).';
export const NUR_ANWENDUNG =
	'Ob eine Ermächtigung im Voraus für alle Verfahren oder für künftige Beiträge trägt, ist ' +
	'umstritten (Rz. 88 bis 89a ad Art. 712t).';

/**
 * Der Antrag auf die definitive Eintragung und der eigene Beschluss, am säumigen Eigentümer (F-1:
 * «Nennen Sie im Beschluss auch das Pfandrecht für diese Beiträge (Rz. 14 ad Art. 712i)»; Runde 4,
 * F4-1: «Sicher ist nur der eigene Beschluss, auch wenn schon eine allgemeine Ermächtigung besteht»).
 * Hinter dem Satz zum Bundesgericht, wie in der FAQ (K5G6-F-5, L-6); «die Bewirtschaftung» statt «sie»,
 * weil davor «die fälligen» steht.
 */
export const PFANDRECHT_VORHER = 'Das Bundesgericht hat dabei auf die fälligen abgestellt (BGer 5A_590/2011 E. 8.3).';
export const PFANDRECHT =
	PFANDRECHT_VORHER +
	' Ermächtigen Sie die Bewirtschaftung im selben Beschluss auch, für diese Beiträge die definitive ' +
	'Eintragung des Pfandrechts beim Gericht zu beantragen (Rz. 14 ad Art. 712i). Sicher ist auch dann der ' +
	'eigene Beschluss, wenn schon eine allgemeine Ermächtigung besteht.';

/** Im selben Absatz nach dem Erneuern: das eigene Traktandum (geprüfte FAQ der Website, Rz. 31 und 40 ad Art. 712n). */
export const TRAKTANDUM_VORHER = 'Erneuern Sie die Ermächtigung an jeder ordentlichen Versammlung, solange er nicht zahlt.';
export const TRAKTANDUM =
	TRAKTANDUM_VORHER + ' Kündigen Sie den Beschluss als eigenes Traktandum an (Rz. 31 und 40 ad Art. 712n).';

// ── Nr 132: die Kurzform der Wartezeit, wenn eine Mitteilung eingegangen ist ─

/**
 * Der dritte und vierte Satz (Fachfrage B, Frage 3, Wortlautvorschlag; «endgültig» B3-2). An der Wahl
 * ohne «die Bewirtschaftung», weil offen ist, welche die Post erhält.
 */
export const WARTEN_DANACH =
	WARTEN_VORHER +
	' Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren endgültig ' +
	'abgeschlossen ist. Auch wenn die Schlichtung scheitert, kann noch geklagt werden; fragen Sie die ' +
	'Bewirtschaftung weiter, ob Post vom Gericht kommt.';
export const WARTEN_DANACH_WAHL =
	WARTEN_WAHL_VORHER +
	' Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren endgültig ' +
	'abgeschlossen ist. Auch wenn die Schlichtung scheitert, kann noch geklagt werden; fragen Sie weiter, ' +
	'ob Post vom Gericht kommt.';

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-01: ${text}`);
}

/** Ersetzt genau einmal, sonst bricht die Fassung ab (Muster `ersetzeGenau` der früheren Fassungen). */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`«${alt.slice(0, 50)}…» steht in ${wo} ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Der Website-Absatz in `VOR_K` ────────────────────────────────────────────
// Der Absatz «Bei ausstehenden Beiträgen» der Website lebt in `VOR_K` (`quorum-2026-11-23.ts`, nur für den
// Abzug). Der Anwendungshinweis `AUSSTEHENDE_BEITRAEGE` (2026-11-27) nimmt nur seine Sätze vor «Ist die
// Ermächtigung erteilt …» und trägt F-1 deshalb nicht. Nur dieser Absatz trägt F-1; die übrigen Absätze der
// Karte bleiben, wie sie sind.

const ABSATZ = 'Bei ausstehenden Beiträgen';
const prozessVorK = VOR_K_VORHER[PROZESS_ID];
if (!prozessVorK || prozessVorK.filter((a) => a.vorspann === ABSATZ).length !== 1) {
	fehler(`«${PROZESS_ID}» hat in «VOR_K» nicht genau einen Absatz «${ABSATZ}».`);
}

export const VOR_K: Readonly<Record<string, readonly Absatz[]>> = {
	...VOR_K_VORHER,
	[PROZESS_ID]: prozessVorK.map((a) =>
		a.vorspann !== ABSATZ
			? a
			: {
					...a,
					text: einmal(
						einmal(
							einmal(a.text, IM_VORAUS_VORHER, IM_VORAUS, `«VOR_K» / «${ABSATZ}»`),
							PFANDRECHT_VORHER,
							PFANDRECHT,
							`«VOR_K» / «${ABSATZ}»`
						),
						TRAKTANDUM_VORHER,
						TRAKTANDUM,
						`«VOR_K» / «${ABSATZ}»`
					)
				}
	)
};

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[NUR_ANWENDUNG_VORHER, NUR_ANWENDUNG, 1],
	[WARTEN_VORHER, WARTEN_DANACH, 1],
	[WARTEN_WAHL_VORHER, WARTEN_DANACH_WAHL, 1],
	[VOLLMACHT_AN_IHN, PARTNER, 1]
];

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-11-30). */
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

/** Die Ersetzungen allein im Website-Absatz «Bei ausstehenden Beiträgen». */
export const NUR_VOR_K: readonly (readonly [string, string])[] = [
	[IM_VORAUS_VORHER, IM_VORAUS],
	[PFANDRECHT_VORHER, PFANDRECHT],
	[TRAKTANDUM_VORHER, TRAKTANDUM]
];

/**
 * Ein Wortlaut der Fassungen bis 2026-11-30, wie er in dieser Fassung lautet: die Ersetzungen der
 * Vorfassungen und die dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der
 * Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	// Die drei Sätze aus `VOR_K` sind nie Schlüssel eines Eintrags im Abzug und gehen hier nur mit.
	for (const [alt, neu] of NUR_VOR_K) {
		t = t.split(alt).join(neu);
	}
	return t;
}

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_12_01 = {
	...ersetzt,
	fassung: '2026-12-01',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-01 bekommt die Karte zur Prozessführung einen Schritt für den Saal zur ' +
		'eingetragenen Partnerin des Eigentümers (ZGB Art. 68; BGE 134 III 481 E. 3.8 und 3.9), und die ' +
		'Ermächtigung im Voraus heisst dort eine für alle Verfahren (Rz. 88 bis 89a ad Art. 712t). Die ' +
		'Wartezeit nach der Anfechtungsfrist sagt auch, was gilt, wenn ein Gesuch eingegangen ist (Rz. 207 ' +
		'und 234 ad Art. 712m).'
} satisfies Regelwerk;
