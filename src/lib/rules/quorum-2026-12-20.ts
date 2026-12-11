/**
 * Fassung 2026-12-20: der Kasten «Reglement» gegliedert (Schritt 8, Produktentscheid 02.12.2026: das Nötige offen,
 * Sonderfälle und Belege zum Aufklappen).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-19 abgeleitet. Die Fassungen bis 2026-12-19 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich; die Knoten
 * mit langem Kasten tragen neu `reglementskurz`, die Prozessführung `hinweisabsaetze`, und im Hinweis zur Partnerin
 * steht zweimal «an den Stimmen der Partnerin» statt «an diesen Stimmen» (`ERSETZUNGEN`).
 *
 * **Was sich ändert:** Ab dieser Fassung trägt die Ergebniskarte den Kasten gegliedert (`reglementskasten`,
 * `KASTEN_GEGLIEDERT_AB` in `domain/entscheidbaum.ts`): offen, was gilt und was die Leitung tut, zum Aufklappen die
 * Einzelheiten.
 *
 * **Weitergereicht** werden die Bausteine, die 2026-12-19 weiterreicht und neu bringt.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_19, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-19';

export {
	ABBRUCH,
	ANDERE_PERSON,
	AUSWEG_WARTEN,
	DAGEGEN_GESTIMMT,
	EINSTELLUNG_647D_NEU,
	FUER_DIE_ANFECHTUNG,
	GERICHT,
	GERICHT_WAHL,
	GERICHT_WEBSITE,
	HILFE_F1_1,
	JE_EINHEIT_OHNE_WEG,
	JE_EINHEIT_OHNE_WEG_WEBSITE,
	MEHRERE_SAEUMIGE,
	MEHRERE_SAEUMIGE_VOTUM,
	NACH_DER_FRIST_WEBSITE,
	NUR_FAMILIE,
	NUR_JE_EIGENTUEMER,
	PARTNER_RAT_WEBSITE,
	PARTNER_VOLLMACHT,
	PARTNER_WEBSITE,
	RAT_BEI,
	VERLAENGERN,
	VERTRETER_NICHT_EIGENTUEMER,
	VOLLMACHT_AN_IHN,
	VOLLMACHT_AN_IHN_WEBSITE,
	VOLLMACHT_NICHT_EIGENTUEMER,
	VOR_K,
	WAS_SIE_DARF,
	ZUSTAENDIGKEIT_WARTEN,
	begruendungAufDerWebsite,
	eintragungAufDerWebsite
} from './quorum-2026-12-19';

const VOR = REGELWERK_2026_12_19;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-20: ${text}`);
}

// ── Was gilt, kurz (offen im gegliederten Kasten) ───────────────────────────

/**
 * Die Rechtsgrundlage für die Bestimmung des Reglements, wie sie an den Karten mit vereinbarter Ordnung offen steht. Der
 * ganze Rechtssatz mit Kern, Belegen und Streit steht darunter unter «Einzelheiten» (`reglementskasten`).
 */
export const BEDINGUNG =
	'Rechtmässig ist eine solche Bestimmung nur, wenn alle Eigentümer ihr zugestimmt haben oder sie im Begründungsakt ' +
	'steht; eine unklar gefasste gilt nicht.';

/**
 * Je Knoten mit langem Kasten, was gilt, in ein oder zwei Sätzen (`reglementskurz`). Eine Zusammenfassung des
 * Rechtssatzes desselben Knotens, keine neue Aussage; Laien- und Fachprüfung Schritt 8.
 */
export const KURZ: Readonly<Record<string, string>> = {
	'k-baulich-notwendig':
		// Ohne `BEDINGUNG`: An dieser Karte nennt sie der Satz unter «Was Sie tun» schon, und offen steht dort dazu die
		// Frist (Fachprüfung Schritt 8, Runde 3, S8F-R3-1); im Kern unter «Einzelheiten» steht sie wörtlich.
		'Ihr Reglement darf dieses Mehr nach den meisten Autoren verschärfen, aber nicht bis zur Einstimmigkeit; ob es das ' +
		'Mehr erleichtern darf, ist umstritten.',
	'k-baulich-nuetzlich':
		'Ihr Reglement darf dieses Mehr nach dem Kommentar verschärfen, aber nicht bis zur Einstimmigkeit; ob es das Mehr ' +
		`bis zum einfachen Mehr erleichtern darf, ist umstritten. ${BEDINGUNG}`,
	'k-verwaltung-wichtig':
		'Ihr Reglement darf dieses Mehr nach dem SVIT-Kommentar erschweren oder erleichtern, wenn das nicht missbräuchlich ' +
		`ist; ob es sich überhaupt ändern lässt, ist umstritten. ${BEDINGUNG}`,
	'k-benutzungsweise':
		'Ihr Reglement darf dieses Mehr nach dem SVIT-Kommentar erschweren oder erleichtern, wenn das nicht missbräuchlich ' +
		`ist; ob es sich überhaupt ändern lässt, ist umstritten. ${BEDINGUNG}`,
	'k-bewirtschaftung-erweitert':
		'Ihr Reglement kann hier ein anderes Mehr vorsehen, aber nur mit einer Bestimmung, die klar diese Erweiterung ' +
		`meint; ob sich das Mehr überhaupt ändern lässt, ist umstritten. ${BEDINGUNG}`,
	'k-zweckbestimmung':
		'Ihr Reglement darf für die Änderung der Zweckbestimmung ein anderes Mehr vorsehen. Rechtmässig ist eine solche ' +
		'Ordnung nur, wenn alle Eigentümer ihr zugestimmt haben, in der Regel mit ihrer Unterschrift, oder wenn sie im ' +
		'Begründungsakt steht.',
	'k-baulich-luxurioes-ausweg':
		'Nach dem SVIT-Kommentar darf Ihr Reglement das Mehr für diesen Ausweg nicht erhöhen; ob es das Mehr senken darf, ' +
		`ist umstritten. ${BEDINGUNG}`,
	'k-grundstueck-verkauf':
		'Eine andere Ordnung für Verkauf und Belastung lässt das Gesetz zu, wenn alle Eigentümer sie vereinbart haben; ob ' +
		'das hier gilt und spätere Erwerber bindet, ist offen.',
	'k-wertquoten-aendern':
		'Wer von der Änderung unmittelbar betroffen ist, muss einzeln zustimmen; ohne die Zustimmung eines betroffenen ' +
		'Eigentümers ist die Änderung nichtig.',
	'k-zirkularbeschluss':
		'Ohne Versammlung ist ein Beschluss sicher, wenn alle Eigentümer schriftlich zustimmen; ein Mehrheitsbeschluss auf ' +
		'diesem Weg ist unsicher, auch wenn Ihr Reglement ihn vorsieht.',
	'k-baulich-luxurioes':
		'Strenger als die Zustimmung aller geht nicht, und ob Ihr Reglement sie erleichtern darf, ist umstritten.',
	'k-sonderrecht-abgrenzen':
		'Ob ein Teil gemeinschaftlich ist oder zum Sonderrecht gehört, ändert nur eine öffentlich beurkundete Vereinbarung ' +
		'aller, nicht ein Beschluss nach einer Mehrheitsregel.',
	'k-erneuerungsfonds-entnahme-ausserhalb':
		'Eine Regel der Gemeinschaft senkt die Zustimmung aller hier nicht; haben die Eigentümer diesen Zweck bei der ' +
		'Schaffung des Fonds ausdrücklich vereinbart, gilt eine eigene Karte.',
	'k-bewirtschaftung-abberufen':
		'Ein Reglement darf das einfache Mehr der Abberufung nach herrschender Lehre weder erschweren noch erleichtern.'
};

for (const id of Object.keys(KURZ)) {
	const k = VOR.knoten.find((x) => x.id === id) ?? fehler(`«${id}» fehlt.`);
	if (!k.reglementsrecht) fehler(`«${id}» hat keinen Rechtssatz, den die Kurzfassung zusammenfasst.`);
}

/**
 * Ein Wortlaut der Fassungen bis 2026-12-19, wie er in dieser Fassung lautet: die Ersetzungen der Vorfassungen und die
 * dieser Fassung. Für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Der Hinweis zur Partnerin in Absätzen ─────────────────────────────────

/**
 * Der lange Hinweis an der Prozessführung (Ausstand, eingetragene Partnerin, Rat und Frist) in Absätzen, derselbe
 * Wortlaut (Schritt 8, Frage 2, Antwort b): zuerst wer nicht mitstimmt, dann die Partnerin als Eigentümerin und die
 * offene Abstimmung mit den Proben, dann die geheime Abstimmung, der Rat, die Frist des Gerichts und die Vollmacht an
 * die Partnerin. Website-Schlüssel und Ersetzungen bleiben, weil der Text bleibt.
 */
export const PARTNER_ABSAETZE = {
	hinweis: 'Geht es um einen Prozess zwischen der Gemeinschaft und einem Eigentümer, gleich wer klagt,',
	absaetze: [
		'Ist eine solche Person hier Eigentümerin, lassen Sie sie mitstimmen;',
		'Stimmt die Versammlung geheim ab, bewahren Sie die Stimmzettel',
		'Rat gibt etwa die Anwältin oder der Anwalt',
		'Läuft schon die Frist, die das Gericht bei der vorläufigen Eintragung',
		'Erfahren Sie, dass jemand, der mitstimmen darf, der eingetragenen Partnerin eine Vollmacht gegeben hat,'
	]
} as const;

const PROZESS = 'k-prozessfuehrung';

/**
 * «Diesen Stimmen» zeigte über die neue Absatzgrenze hinweg auf die Stimmen der Partnerin (Laienprüfung Schritt 8,
 * S8L-3); die Website sagt seit der Fassung 2026-12-13 schon «an den Stimmen der Partnerin». Der erste Satz dazu in
 * zwei Sätzen, sonst über 180 Zeichen. Je Paar: alt, neu, wie oft im Regelwerk.
 */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[
		'Stimmt die Versammlung geheim ab, bewahren Sie die Stimmzettel oder die Aufzeichnung der Stimmen auf und prüfen ' +
			'Sie nach der Versammlung, ob ein Ergebnis an diesen Stimmen hängt.',
		'Stimmt die Versammlung geheim ab, bewahren Sie die Stimmzettel oder die Aufzeichnung der Stimmen auf. Prüfen Sie ' +
			'nach der Versammlung, ob ein Ergebnis an den Stimmen der Partnerin hängt.',
		1
	],
	['Hängt die Ablehnung an diesen Stimmen, vereinbaren Sie es sofort.', 'Hängt die Ablehnung an den Stimmen der Partnerin, vereinbaren Sie es sofort.', 1]
];

/** Ersetzt in jedem Text des Regelwerks und zählt, wie oft (wie in der Fassung 2026-12-19). */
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
{
	const k = ersetzt.knoten.find((x) => x.id === PROZESS) ?? fehler(`«${PROZESS}» fehlt.`);
	const h = k.hinweise?.find((x) => x.startsWith(PARTNER_ABSAETZE.hinweis)) ?? fehler('Der Hinweis zur Partnerin fehlt.');
	let rest = h;
	for (const a of PARTNER_ABSAETZE.absaetze) {
		const bei = rest.indexOf(` ${a}`);
		if (bei < 0) fehler(`Absatz «${a.slice(0, 40)}…» steht nicht in seiner Reihenfolge im Hinweis zur Partnerin.`);
		rest = rest.slice(bei + 1);
	}
}

export const REGELWERK_2026_12_20 = {
	...ersetzt,
	fassung: '2026-12-20',
	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-20 steht der Abschnitt «Reglementsvorbehalt» gegliedert: offen, was gilt und was die Leitung tut, ' +
		'zum Aufklappen die Einzelheiten; Rat, der nicht den Abend betrifft, steht ohne hinterlegte Regel im Handbuch.',
	knoten: ersetzt.knoten.map((k) => ({
		...k,
		...(KURZ[k.id] ? { reglementskurz: KURZ[k.id] } : {}),
		...(k.id === PROZESS ? { hinweisabsaetze: [PARTNER_ABSAETZE] } : {})
	}))
} satisfies Regelwerk;
