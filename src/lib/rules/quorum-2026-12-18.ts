/**
 * Fassung 2026-12-18: Der sichere Weg zur Kopfstimme je Einheit auch an den Karten mit gesetzlichem qualifiziertem
 * Mehr, die keinen sicheren Weg «mehr als die Hälfte aller Eigentümer» tragen (Auftrag
 * `.auftraege/2026-11-28-votum-k6-vor-prod.md`; Fachprüfung K6B-R5-F-1, R5-F-2; Laien K6B-R4-L-1, R5-L-1; Entscheide
 * 0084 und 0087).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-17 abgeleitet. Die Fassungen bis 2026-12-17 bleiben
 * unverändert. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart dieser Fassung ändert sich.
 *
 * **Was sich ändert:** Seit der Fassung 2026-12-16 zählt Votum das gesetzliche qualifizierte Mehr in einer Gemeinschaft
 * je Einheit ohne das Häkchen «Gilt auch für das qualifizierte Mehr» je Eigentümer (`qualifiziertJeEigentuemer` in
 * `domain/entscheidbaum.ts`). Der Satz `JE_EINHEIT_QUALIFIZIERT` der Fassung 2026-12-16 sagt das nur dort, wo die Karte
 * einen sicheren Weg «mehr als die Hälfte aller Eigentümer» nennt, also am Streit Anwesende gegen alle Eigentümer
 * (L13). An Art. 647d Abs. 1 gibt es diesen Streit nicht (BGE 144 III 510 E. 2.2.4), an Art. 712g Abs. 3 keine
 * Erklärung des Wortlauts; dort stand nichts (K6B-R5-F-1). Neu sagt es `JE_EINHEIT_OHNE_WEG`:
 *  - an Art. 647d Abs. 1 am Ende der Erklärung des Wortlauts (`k-baulich-nuetzlich`),
 *  - an den vier Karten zu Art. 712g Abs. 3 als letzter Hinweis (unter einer Regel des Reglements beim gesetzlichen
 *    Erfordernis, denn dort zählt die Gemeinschaft, wie sie eingestellt ist, Entscheid 0087),
 *  - am qualifizierten Mehr der Lesart L6 «Nach dem Gesetz» (`k-reglement-eigene-schranke`, Art. 712g Abs. 3), vor dem
 *    sicheren Weg der schriftlichen Zustimmung aller.
 * Dazu sagt die Erklärung zu Art. 647d, welche Einstellung dort nicht gilt (die Zählweise L13, nicht die Kopfstimme je
 * Einheit; Fachprüfung K6B-R5, Hinweis).
 *
 * Die Karte der gewöhnlichen Zuständigkeit unter L2 «Qualifiziertes Mehr» liest den Wortlaut von Art. 647a Abs. 2,
 * der den Satz zum einfachen Mehr trägt; das löst ab dieser Fassung der Kern (`wortlautErklaerungJeArtikel` in
 * `domain/entscheidbaum.ts`, `QUALIFIZIERT_AM_WORTLAUT_AB`).
 *
 * **Weitergereicht** werden die Bausteine, die 2026-12-17 weiterreicht.
 */
import type { Ergebnisknoten, Regelwerk } from '$lib/domain/regelwerk';
import { REGELWERK_2026_12_17, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-17';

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
} from './quorum-2026-12-17';

const VOR = REGELWERK_2026_12_17;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-18: ${text}`);
}

// ── Die Sätze ───────────────────────────────────────────────────────────────

/**
 * Der sichere Weg zur Kopfstimme je Einheit an einer Karte mit gesetzlichem qualifiziertem Mehr ohne den sicheren Weg
 * «mehr als die Hälfte aller Eigentümer». Wie `JE_EINHEIT_QUALIFIZIERT` der Fassung 2026-12-16, aber mit dem, was Votum
 * zählt (Kriterium 1), und ohne «auch hier»: Davor steht kein sicherer Weg, an den er anschliesst. «Die Mehrheit» ist
 * die des Mehrs dieser Karte, an Art. 647d die der Anwesenden und Vertretenen (BGE 144 III 510 E. 2.2.4). Die
 * Vollmachten, weil der Satz vor der Versammlung nützt (K6B-R5-F-2).
 *
 * Prüfrunden (`quellen/pruefung/berichte/2026-11-28-votum-k6vp-*`): Runde 1 (Laien K6VP-L-1; Fach K6VP-F-1) was gilt,
 * wenn er nur je Eigentümer reicht, ohne Pflicht zur Handrechnung; Runde 2 (Fach K6VP-R2-F-1, Variante B; Laien
 * K6VP-R2-L-2) Fristbeginn für Abwesende und Wartezeit (wie `NACH_DER_ANFECHTUNGSFRIST` im Kern, der mit 1895 Zeichen
 * an fünf Karten zu lang wäre); Runde 3 (Fach K6VP-R3-F-1) der Fall mit Gesuch und die Klagefrist nach der
 * Schlichtung, nach der Kurzform `WARTEN_DANACH` der Fassung 2026-12-10. **Keine Kommentare in der Verkettung:**
 * Dann misst `check:texte` die Sätze nicht (Fach K6VP-R3, Hinweis).
 */
export const JE_EINHEIT_OHNE_WEG =
	'Zählt Ihre Gemeinschaft je Einheit, zählt Votum die Köpfe hier je Eigentümer, ausser es ist auch «Gilt auch für ' +
	'das qualifizierte Mehr» eingestellt. Ohne dieses Häkchen ist der Beschluss ganz sicher nur, wenn er die Mehrheit ' +
	'je Eigentümer und je Einheit gezählt erreicht. Holen Sie dafür vor der Versammlung Vollmachten ein. Votum zeigt ' +
	'nur die Zählung je Eigentümer; je Einheit zählen Sie bei Bedarf selbst nach. Reicht er nur je Eigentümer, gilt er ' +
	'als angenommen, aber wer nicht zugestimmt hat, kann ihn innert eines Monats beim Gericht anfechten. Wer weder da ' +
	'noch vertreten war, hat dafür in der Regel einen Monat ab Erhalt des Protokolls; stellen Sie es deshalb rasch und ' +
	'nachweisbar zu. Ist die Sache nicht dringlich, setzen Sie ihn erst um, wenn die Frist für alle abgelaufen ist und ' +
	'einige Wochen danach keine Post der Schlichtungsbehörde gekommen ist. Ist ein Gesuch gekommen, setzen Sie nur um, ' +
	'was eilt, bis das Verfahren endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate lang ' +
	'geklagt werden, über die Gerichtsferien länger. Ist einige Wochen danach keine Post des Gerichts gekommen, setzen ' +
	'Sie ihn um. Beide Einstellungen stehen auf der Seite der Gemeinschaft im Kasten «So wird gezählt». Je Einheit ' +
	'zählen Einstellplätze und andere Nebenobjekte nur, wenn auch «Nebenobjekte tragen eine eigene Kopfstimme» ' +
	'eingestellt ist. Je Eigentümer hat auch eine Stimme, wem nur ein Einstellplatz als eigene Einheit gehört.';

/**
 * Auf der Website: das Reglement statt der Einstellung, wie `JE_EINHEIT_QUALIFIZIERT_WEBSITE` der Fassung 2026-12-16,
 * und beide Richtungen der Anfechtung, weil dort niemand für die Leserin zählt (Laien K6VP-R2-L-1; Fach K6VP-R2-F-3).
 * Der erste Satz als Frage, weil er sonst 219 Zeichen hätte (`check:texte`, Schranke 180).
 */
export const JE_EINHEIT_OHNE_WEG_WEBSITE =
	'Gibt Ihr Reglement jeder Einheit eine Kopfstimme, sagt es aber nicht klar, dass das auch für das qualifizierte ' +
	'Mehr gilt? Dann ist der Beschluss ganz sicher nur, wenn er die Mehrheit je Eigentümer und je Einheit gezählt ' +
	'erreicht. Holen Sie dafür vor der Versammlung Vollmachten ein. Erreicht er die Mehrheit nur nach einer der beiden ' +
	'Zählungen, ist er angreifbar, wie Sie ihn auch verkünden. Als angenommen kann ihn anfechten, wer nicht zugestimmt ' +
	'hat, als abgelehnt, wer nicht Nein gestimmt hat, je innert eines Monats beim Gericht. Wer weder da noch vertreten ' +
	'war, hat dafür in der Regel einen Monat ab Erhalt des Protokolls; stellen Sie es deshalb rasch und nachweisbar zu. ' +
	'Ist die Sache nicht dringlich, setzen Sie einen angenommenen Beschluss erst um, wenn die Frist für alle abgelaufen ' +
	'ist. Warten Sie danach noch einige Wochen, ob Post der Schlichtungsbehörde kommt. Ist ein Gesuch gekommen, setzen ' +
	'Sie nur um, was eilt, bis das Verfahren endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei ' +
	'Monate lang geklagt werden, über die Gerichtsferien länger. Ist einige Wochen danach keine Post des Gerichts ' +
	'gekommen, setzen Sie den Beschluss um. Je Einheit zählen Einstellplätze und andere Nebenobjekte nur, wenn das ' +
	'Reglement auch ihnen eine gibt. Je Eigentümer hat auch eine Stimme, wem nur ein Einstellplatz als eigene Einheit ' +
	'gehört.';

/** Wörtlich aus `WORTLAUT_647D` der Fassung 2026-11-14: Gemeint ist die Wahl L13, nicht die Kopfstimme je Einheit. */
export const EINSTELLUNG_647D_ALT = 'Die Einstellung Ihrer Gemeinschaft zur Zählweise gilt hier deshalb nicht.';

/** Kriterium 3: mit den Namen der beiden Wahlen zu L13, wie sie auf der Seite der Gemeinschaft stehen. */
export const EINSTELLUNG_647D_NEU =
	'Ob Ihre Gemeinschaft die Köpfe unter den Anwesenden und Vertretenen oder unter allen Eigentümern zählt, spielt ' +
	'hier deshalb keine Rolle.';

// ── Die Stellen ─────────────────────────────────────────────────────────────

const ART_647D = 'ZGB Art. 647d Abs. 1';

/** Die Karten zu Art. 712g Abs. 3 mit gesetzlichem qualifiziertem Mehr und ohne sicheren Weg (K6B-R5-F-1). */
export const KARTEN_712G_ABS_3 = [
	'k-reglement-normal',
	'k-nutzungsrecht-zuteilung',
	'k-erneuerungsfonds-ueber-reglement',
	'k-erneuerungsfonds-grenze-in-der-regel'
] as const;

/** Die Karte, deren Lesart L6 «Nach dem Gesetz» das qualifizierte Mehr nach Art. 712g Abs. 3 rechnet. */
export const KARTE_L6 = 'k-reglement-eigene-schranke';

/** Der Satz, was das qualifizierte Mehr unter L6 heisst (wörtlich aus der Fassung 2026-12-17). */
const QUALIFIZIERT_HEISST_712G =
	'Das qualifizierte Mehr heisst: Mehr als die Hälfte der anwesenden und vertretenen Eigentümer stimmt zu, und die ' +
	'Zustimmenden halten zusammen mehr als die Hälfte aller Wertquoten (ZGB Art. 712g Abs. 3; SVIT-Kommentar Rz. 190 ' +
	'f. ad Art. 712m).';

/**
 * Der Satz, hinter dem `JE_EINHEIT_OHNE_WEG` unter L6 steht (wörtlich aus der Fassung 2026-12-17). Runde 1 (Fach
 * K6VP-F-4): nicht gleich hinter dem Satz zum qualifizierten Mehr, sonst bezöge «dieses Mehr» im Satz danach sich auf
 * die Mehrheit nach beiden Zählungen; sondern am Ende dessen, was nicht sicher macht, vor dem sicheren Weg.
 */
const NICHT_SICHER_L6 = 'Unterschriften nur derer, die gefehlt haben, machen ihn nicht sicher.';

function genauEinmal(text: string, teil: string, wo: string): void {
	const n = text.split(teil).length - 1;
	if (n !== 1) fehler(`${wo}: «${teil.slice(0, 50)}…» steht ${n}-mal statt einmal.`);
}

const WORTLAUT_647D_ALT = VOR.wortlautErklaerungJeArtikel?.[ART_647D] ?? fehler(`keine Erklärung zu ${ART_647D}.`);
genauEinmal(WORTLAUT_647D_ALT, EINSTELLUNG_647D_ALT, ART_647D);
export const WORTLAUT_647D_NEU = `${WORTLAUT_647D_ALT.replace(EINSTELLUNG_647D_ALT, EINSTELLUNG_647D_NEU)} ${JE_EINHEIT_OHNE_WEG}`;

function mitSatz(k: Ergebnisknoten): Ergebnisknoten {
	if ((KARTEN_712G_ABS_3 as readonly string[]).includes(k.id)) {
		if (k.typ !== 'qualifiziertes_mehr' || !k.rechtsgrundlage.startsWith('ZGB Art. 712g Abs. 3')) {
			fehler(`«${k.id}» rechnet nicht das qualifizierte Mehr nach Art. 712g Abs. 3.`);
		}
		return {
			...k,
			hinweise: [...(k.hinweise ?? []), JE_EINHEIT_OHNE_WEG],
			// Unter einer Regel des Reglements beim gesetzlichen Erfordernis, nicht unter «Zu beachten» (Entscheid 0087).
			hinweiseUnterRegel: [...(k.hinweiseUnterRegel ?? []), { hinweis: JE_EINHEIT_OHNE_WEG, zumGesetz: true }]
		};
	}
	if (k.id === KARTE_L6) {
		const andere = k.lesart?.andere;
		if (k.lesart?.kennung !== 'L6' || andere?.typ !== 'qualifiziertes_mehr' || !andere.einstimmigkeitsweg) {
			fehler(`«${k.id}» rechnet unter L6 kein qualifiziertes Mehr mit Weg.`);
		}
		genauEinmal(andere.einstimmigkeitsweg, QUALIFIZIERT_HEISST_712G, `${k.id}, L6`);
		genauEinmal(andere.einstimmigkeitsweg, NICHT_SICHER_L6, `${k.id}, L6`);
		return {
			...k,
			lesart: {
				...k.lesart,
				andere: {
					...andere,
					einstimmigkeitsweg: andere.einstimmigkeitsweg.replace(NICHT_SICHER_L6, `${NICHT_SICHER_L6} ${JE_EINHEIT_OHNE_WEG}`)
				}
			}
		};
	}
	return k;
}

/** Je Paar: der alte Wortlaut, der neue (für den Website-Abzug, dessen Schlüssel den Wortlaut der Anwendung tragen). */
export const ERSETZUNGEN: readonly (readonly [string, string])[] = [[WORTLAUT_647D_ALT, WORTLAUT_647D_NEU]];

/**
 * Ein Wortlaut der Fassungen bis 2026-12-17, wie er in dieser Fassung lautet. Der neue Wortlaut enthält den alten
 * nicht; zweimal anwenden ändert nichts.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

const knoten = VOR.knoten.map(mitSatz);
{
	const n = knoten.filter((k, i) => k !== VOR.knoten[i]).length;
	if (n !== KARTEN_712G_ABS_3.length + 1) fehler(`${n} Karten geändert statt ${KARTEN_712G_ABS_3.length + 1}.`);
}

export const REGELWERK_2026_12_18 = {
	...VOR,
	fassung: '2026-12-18',
	knoten,
	wortlautErklaerungJeArtikel: { ...VOR.wortlautErklaerungJeArtikel, [ART_647D]: WORTLAUT_647D_NEU },

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-12-18 sagen auch die Karten zu nützlichen baulichen Massnahmen und zur Änderung des ' +
		'Reglements, dass das qualifizierte Mehr in einer Gemeinschaft, die je Einheit zählt, ohne «Gilt auch für das ' +
		'qualifizierte Mehr» die Köpfe je Eigentümer zählt und der Beschluss ganz sicher nur nach beiden Zählungen ist.'
} satisfies Regelwerk;
