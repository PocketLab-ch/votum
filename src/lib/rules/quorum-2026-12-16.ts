/**
 * Fassung 2026-12-16: Die Kopfstimme je Einheit gilt beim qualifizierten Mehr nur mit eigenem Häkchen (Block B des
 * Auftrags `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`; Entscheide 0084 und 0087; Migration 204).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-15 abgeleitet. Die Fassungen bis 2026-12-15 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich.
 *
 * **Was sich ändert:** Ab dieser Fassung zählt das gesetzliche qualifizierte Mehr in einer Gemeinschaft je Einheit die
 * Köpfe je Eigentümer, wenn nicht auch «Gilt auch für das qualifizierte Mehr» eingestellt ist
 * (`qualifiziertJeEigentuemer` in `domain/entscheidbaum.ts`; BGE 144 III 510 E. 2.2.4; Rz. 105 ad Art. 712g; ob eine
 * allgemeine Klausel genügt, ist nicht entschieden, `quellen` Frage 25, Nachtrag 27.11.2026). Ohne Häkchen ist ein
 * Beschluss deshalb ganz sicher nur nach beiden Zählungen (Fachprüfung K6B-F-2). Der Satz «zählen Sie auch hier je Einheit» der Fassung
 * 2026-12-13 (`JE_EINHEIT`) sagt deshalb an den sieben Stellen zum qualifizierten Mehr, wann je Einheit gezählt wird
 * (`JE_EINHEIT_QUALIFIZIERT`), und in der allgemeinen Erklärung des Wortlauts, die beide Mehre meint, dasselbe als
 * Zusatz (`JE_EINHEIT_ALLGEMEIN`). An Art. 647a Abs. 2 und 647c (einfaches Mehr) bleibt er.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { JE_EINHEIT } from './quorum-2026-12-13';
import { REGELWERK_2026_12_15, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-15';

export {
	MEHRERE_SAEUMIGE,
	MEHRERE_SAEUMIGE_VOTUM,
	PARTNER_VOLLMACHT,
	PARTNER_RAT_WEBSITE,
	PARTNER_WEBSITE,
	RAT_BEI,
	VERLAENGERN,
	VOLLMACHT_AN_IHN,
	VOLLMACHT_AN_IHN_WEBSITE,
	VOR_K,
	begruendungAufDerWebsite,
	eintragungAufDerWebsite
} from './quorum-2026-12-15';

const VOR = REGELWERK_2026_12_15;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-16: ${text}`);
}

// ── Die Kopfstimme je Einheit am qualifizierten Mehr ────────────────────────

/**
 * Derselbe Satz wie `L11_JE_EINHEIT_QUALIFIZIERT` im Kern (`domain/lesarten.ts`), hier als Wortlaut dieser Fassung,
 * damit eine spätere Änderung des Kerns diese Fassung nicht verschiebt (Test).
 */
export const JE_EINHEIT_QUALIFIZIERT =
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

/** Derselbe Satz wie `L11_JE_EINHEIT_ALLGEMEIN` im Kern, für die allgemeine Erklärung des Wortlauts (T4). */
export const JE_EINHEIT_ALLGEMEIN =
	// Runde 1 (Fach K6B-F-2; Laien K6B-L-3): wie am qualifizierten Mehr, beide Zählungen ohne Häkchen.
	'Ist für Ihre Gemeinschaft «Eine Kopfstimme je Einheit» eingestellt (Seite der Gemeinschaft, Kasten «So wird ' +
	'gezählt»), zählen Sie auch hier je Einheit. ' +
	'Beim qualifizierten Mehr gilt das nur, wenn auch «Gilt auch für das qualifizierte Mehr» eingestellt ist. Zählen ' +
	'Sie je Einheit ohne dieses Häkchen, ist ein solcher Beschluss ganz sicher nur, wenn er die Mehrheit je ' +
	'Eigentümer und je Einheit gezählt erreicht. ' +
	'Je Einheit zählen Einstellplätze und andere Nebenobjekte nur, wenn auch «Nebenobjekte tragen eine eigene ' +
	'Kopfstimme» eingestellt ist.';

/** Auf der Website: das Reglement statt der Einstellung, wie `JE_EINHEIT_WEBSITE` der Fassung 2026-12-13. */
export const JE_EINHEIT_QUALIFIZIERT_WEBSITE =
	// Runde 1 (Fach K6B-F-1, F-2; Laien K6B-L-3): wie in der Anwendung.
	// Runde 2 (Fach K6B-R2-F-1, F-2): wie in der Anwendung.
	'Gibt Ihr Reglement jeder Einheit eine Kopfstimme und sagt es klar, dass das auch für das qualifizierte Mehr gilt, ' +
	'zählen Sie auch hier je Einheit. Gibt es jeder Einheit eine Kopfstimme, ohne das klar auch dafür zu sagen, ist der ' +
	'Beschluss ganz sicher nur, wenn er die Mehrheit je Eigentümer und je Einheit gezählt erreicht. Je Einheit zählen ' +
	'Einstellplätze und andere Nebenobjekte nur, wenn das Reglement auch ihnen eine gibt. Je Eigentümer hat auch eine ' +
	'Stimme, wem nur ein Einstellplatz als eigene Einheit gehört.';
export const JE_EINHEIT_ALLGEMEIN_WEBSITE =
	'Gibt Ihr Reglement jeder Einheit eine Kopfstimme, zählen Sie auch hier je Einheit, Einstellplätze und andere ' +
	'Nebenobjekte aber nur, wenn das Reglement auch ihnen eine gibt. Beim qualifizierten Mehr gilt das nur, wenn das ' +
	// Runde 3 (Laien K6B-R3-L-3): die Bedingung «jeder Einheit eine Kopfstimme» ausdrücklich, wie im ersten Absatz.
	'Reglement es klar auch dafür sagt. Gibt es jeder Einheit eine Kopfstimme, ohne das klar auch dafür zu sagen, ist ' +
	'ein solcher Beschluss ganz sicher nur, wenn er die Mehrheit je Eigentümer und je Einheit gezählt erreicht.';

/*
 * Die Sätze, hinter denen `JE_EINHEIT` seit der Fassung 2026-12-13 steht, wörtlich aus jener Fassung. Ersetzt wird mit
 * dem Satz davor, damit die Stellen am einfachen Mehr (Art. 647a Abs. 2 und 647c) unberührt bleiben.
 */
const SICHER_KOEPFE =
	'Weil die Zählweise umstritten ist, ist bei den Köpfen nur ein Beschluss ganz sicher, dem mehr als die ' +
	'Hälfte aller Eigentümer zustimmt.';
const VOLLMACHTEN = 'Holen Sie dafür vor der Versammlung Vollmachten ein.';
const WERTQUOTEN = 'Mehr als die Hälfte aller Wertquoten braucht es in jedem Fall.';
const T4_WEITER = 'Wo das Gesetz zugleich die Wertquoten verlangt';
const GRENZFALL =
	'Ganz sicher ist bei den Köpfen deshalb nur ein Beschluss, dem mehr als die Hälfte aller Eigentümer zustimmt; ' +
	'holen Sie dafür vor der Versammlung Vollmachten ein.';
const SICHER_REGEL =
	'Stimmt dabei mehr als die Hälfte aller Eigentümer zu, die abwesenden mitgezählt, kommt es auch auf den Streit um ' +
	'die Zählweise der Köpfe nicht an.';
const SICHER_L4_DANN =
	'Dann kommt es weder auf den Streit um das Mehr noch auf den um die Zählweise der Köpfe an.';
const QUALIFIZIERT_SCHLUSS = 'Weil das umstritten ist, ist nur ein Beschluss ganz sicher, dem mehr als die Hälfte aller Eigentümer zustimmt.';
/** `k-prozessfuehrung`, der sichere Weg ohne Zahlen (Fassung 2026-12-06, seit 2026-12-13 mit `JE_EINHEIT`). */
const OHNE_ZAHLEN = 'und diese mehr als die Hälfte aller Wertquoten halten.';

/** Je Paar: der alte Wortlaut, der neue, und wie oft er im Regelwerk steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	// Art. 647b Abs. 1 und 647e Abs. 2 (qualifiziertes Mehr).
	[`${SICHER_KOEPFE} ${WERTQUOTEN} ${VOLLMACHTEN} ${JE_EINHEIT}`, `${SICHER_KOEPFE} ${WERTQUOTEN} ${VOLLMACHTEN} ${JE_EINHEIT_QUALIFIZIERT}`, 2],
	// Die allgemeine Erklärung des Wortlauts (T4): einfaches und qualifiziertes Mehr.
	[`${SICHER_KOEPFE} ${JE_EINHEIT} ${T4_WEITER}`, `${SICHER_KOEPFE} ${JE_EINHEIT_ALLGEMEIN} ${T4_WEITER}`, 1],
	// `k-grenzfall-nutzung`, Hinweis 3: «Beim qualifizierten Mehr …».
	[`${GRENZFALL} ${JE_EINHEIT}`, `${GRENZFALL} ${JE_EINHEIT_QUALIFIZIERT}`, 1],
	// `k-bewirtschaftung-waehlen-erweitert`, unter der Regel zum Gesetz und in der Lesart: das qualifizierte Mehr.
	[`${SICHER_REGEL} ${JE_EINHEIT}`, `${SICHER_REGEL} ${JE_EINHEIT_QUALIFIZIERT}`, 1],
	[`${SICHER_L4_DANN} ${JE_EINHEIT}`, `${SICHER_L4_DANN} ${JE_EINHEIT_QUALIFIZIERT}`, 1],
	// `k-bewirtschaftung-waehlen`, Hinweis 2: was das qualifizierte Mehr des ersten Hinweises heisst.
	[`${QUALIFIZIERT_SCHLUSS} ${JE_EINHEIT}`, `${QUALIFIZIERT_SCHLUSS} ${JE_EINHEIT_QUALIFIZIERT}`, 1],
	// `k-prozessfuehrung`: der sichere Weg ohne Zahlen, mehr als die Hälfte aller Eigentümer und Wertquoten.
	[`${OHNE_ZAHLEN} ${JE_EINHEIT}`, `${OHNE_ZAHLEN} ${JE_EINHEIT_QUALIFIZIERT}`, 1]
];

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-12-15). */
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
// Am einfachen Mehr bleibt der Satz: Art. 647a Abs. 2 und 647c.
{
	const z = { n: 0 };
	ersetzeUeberall(ersetzt, JE_EINHEIT, JE_EINHEIT, z);
	if (z.n !== 2) fehler(`«JE_EINHEIT» steht ${z.n}-mal statt 2-mal am einfachen Mehr.`);
}

/**
 * Ein Wortlaut der Fassungen bis 2026-12-15, wie er in dieser Fassung lautet (für den Website-Abzug, dessen Schlüssel
 * den Wortlaut der Anwendung tragen).
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

export const REGELWERK_2026_12_16 = {
	...ersetzt,
	fassung: '2026-12-16',

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-16 zählt das qualifizierte Mehr in einer Gemeinschaft, die je Einheit zählt, die Köpfe ' +
		'je Eigentümer, wenn nicht auch «Gilt auch für das qualifizierte Mehr» eingestellt ist; die Sätze zur Kopfstimme ' +
		'je Einheit am sicheren Weg sagen es.'
} satisfies Regelwerk;
