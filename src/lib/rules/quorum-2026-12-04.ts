/**
 * Fassung 2026-12-04: Fristen, Wartezeit und Vollzug (Block b2a der Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, Stand `ba4c0c3f`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-12-03 abgeleitet. Die Fassungen bis 2026-12-03 bleiben
 * unverändert; die zwei neuen Sätze im Kasten «Reglement» liest `vollzugKlarAb` in `entscheidbaum.ts` und
 * `reglement.ts`. Kein Mehr, kein Reglementsverhalten, keine Frage und keine Lesart ändert sich.
 *
 * **Was sich ändert:**
 *
 *  - **Die Kurzform der Wartezeit** an `k-grenzfall-nutzung` und `k-bewirtschaftung-waehlen-erweitert`, wie im Kern
 *    (`wartezeit.ts`): zuerst die Nachfrage einige Wochen nach der Frist und was gilt, wenn nichts gekommen ist, dann
 *    nach gescheiterter Schlichtung die drei Monate, der Stillstand und einige Wochen danach (Laienprüfung K5G6-L-8,
 *    B2A-R1-L-1; Fachfrage B2A-F-2); an der Wahl, wer die Post erhält, beide fragen, und der Weg über die
 *    Schlichtungsbehörde (K5G6-L-9, B2A-F-3-3, R1-L-10; Rz. 118 ad Art. 712t).
 *  - **An der Wahl** dahinter: Endet der bisherige Vertrag vorher, eilt der Vertrag mit der neuen, mit einem Ende
 *    für den Fall, dass das Gericht die Wahl aufhebt (B2A-F-3-2; Rz. 207, 209 ad Art. 712m, Rz. 10 ad Art. 712q);
 *    einem Gericht oder einer Schlichtungsbehörde, bei der ein Verfahren läuft, die neue mitteilen und eine Anmerkung im
 *    Grundbuch ändern lassen (B2A-F-3-3, R1-L-9; Rz. 118 ad Art. 712t, Rz. 78a ad Art. 712q).
 *  - Website, Absatz «Bei ausstehenden Beiträgen» an `k-prozessfuehrung`: die Bewirtschaftung, «die jeweils im Amt
 *    ist» (K5G6-L-7, B2A-F-3-1); bei «Ist die Ermächtigung erteilt», dass die Bewirtschaftung innert der Frist des
 *    Gerichts klagt, und am Schluss der Fall ohne sie (Fachprüfung NR133-R3-F-2, Laienprüfung R2-L-4, B2A-F-1,
 *    R1-L-11; ZPO Art. 263, Rz. 52 ad Art. 712i, Rz. 79 ad Art. 712t). Absatz «Ist der Wechsel dringlich» an der
 *    Wahl: die Mitteilung nach dem Wechsel hinter der Rückfrage bei der Schlichtungsbehörde (R1-L-8, R1-F-3).
 *
 * Laien- und Fachprüfung je als eigener Agent: `quellen/pruefung/zu-pruefen-2026-11-25-votum-b2a*.md`, Berichte
 * `quellen/pruefung/berichte/2026-11-25-votum-b2a-{laien,fach}*.md`.
 * Fachfragen vor dem Bau: `quellen/pruefung/zu-pruefen-2026-11-25-votum-b2a-fachfragen.md`, Bericht
 * `quellen/pruefung/berichte/2026-11-25-votum-b2a-fachfrage-fach.md`.
 */
import type { Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_12_03, VOR_K as VOR_K_VORHER, nachDieserFassung as nachDerVorfassung } from './quorum-2026-12-03';
import { WARTEN_DANACH as WARTEN_VORHER, WARTEN_DANACH_WAHL as WARTEN_WAHL_VORHER } from './quorum-2026-12-01';
import { NACH_K as NACH_K_VORHER, PROZESS_ID } from './quorum-2026-11-26';

const VOR = REGELWERK_2026_12_03;

function fehler(text: string): never {
	throw new Error(`Fassung 2026-12-04: ${text}`);
}

/** Ersetzt genau einmal, sonst bricht die Fassung ab (Muster `einmal` der Fassung 2026-12-01). */
function einmal(text: string, alt: string, neu: string, wo: string): string {
	const teile = text.split(alt);
	if (teile.length !== 2) fehler(`«${alt.slice(0, 50)}…» steht in ${wo} ${teile.length - 1}-mal statt einmal.`);
	return teile.join(neu);
}

// ── Die Kurzform der Wartezeit ──────────────────────────────────────────────

/**
 * Wortlaut der Fachfrage B2A-F-2 und F-3-3, nach Runde 1 neu gegliedert (Laienprüfung B2A-R1-L-1: Die Kurzform nannte
 * nur die Nachfrage nach gescheiterter Schlichtung; «warten, bis keine Mitteilung eingegangen ist» liess sich nicht
 * befolgen, und der Fall ohne Gesuch hatte kein Ende). Jetzt zuerst die Nachfrage einige Wochen nach der Frist und
 * «Ist nichts gekommen, vollziehen Sie», dann der Fall mit Gesuch. Ohne «einige Wochen» nach den drei Monaten wäre
 * sie lockerer als die lange Form (`WARTEZEIT_NACH_DER_FRIST`), weil eine Klage vom letzten Tag erst nach dem
 * Kostenvorschuss zugestellt wird (ZPO Art. 101); der Sommer wie dort (L-2). Abschrift im Kern: `WARTEZEIT_KURZ`.
 */
export const WARTEN_DANACH =
	// Runde 2: nach einem Wechsel auch die bisherige (B2A-R2-L-2, Rz. 118 ad Art. 712t); «länger» (R2-L-1).
	'Warten Sie danach noch einige Wochen und fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ' +
	'ob Post der Schlichtungsbehörde oder des Gerichts gekommen ist. Wer am letzten Tag der Frist ein Gesuch ' +
	'einreicht, hat die Frist gewahrt; zugestellt wird es erst später, und das kann einige Wochen dauern. Ist nichts ' +
	'gekommen, vollziehen Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren ' +
	'endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate lang geklagt werden, über die ' +
	'Gerichtsferien länger, im Sommer gut einen Monat länger. Fragen Sie die Bewirtschaftung einige Wochen nach Ablauf ' +
	'dieser Zeit erneut; ist nichts gekommen, vollziehen Sie.';

/**
 * An der Wahl (B2A-F-3-3; Runde 1, L-10, Fach R1-F-4): «und oft auch danach» (Rz. 118 ad Art. 712t), beide fragen,
 * und der Weg über die Schlichtungsbehörde, wenn eine nicht antwortet. Abschrift im Kern: `WARTEZEIT_KURZ_WAHL`.
 */
export const WARTEN_DANACH_WAHL =
	'Warten Sie danach noch einige Wochen und fragen Sie die bisherige Bewirtschaftung, ob Post der ' +
	'Schlichtungsbehörde oder des Gerichts gekommen ist. Zugestellt wird ihr, solange sie im Amt ist, und oft auch ' +
	'danach; ist die neue schon im Amt, fragen Sie auch diese. Antwortet eine nicht oder nicht sicher, fragen Sie bei ' +
	'der Schlichtungsbehörde am Ort der Liegenschaft nach. Wer am letzten Tag der Frist ein Gesuch einreicht, hat die ' +
	'Frist gewahrt; zugestellt wird es erst später, und das kann einige Wochen dauern. Ist nichts gekommen, vollziehen ' +
	'Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren endgültig ' +
	'abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate lang geklagt werden, über die Gerichtsferien ' +
	'länger, im Sommer gut einen Monat länger. Fragen Sie einige Wochen nach Ablauf dieser Zeit erneut; ist nichts ' +
	'gekommen, vollziehen Sie.';

/**
 * Nach dem Wechsel der Behörde die neue Bewirtschaftung mitteilen, mit Beispiel und Grundbuchauszug (Runde 1, L-9:
 * «nach dem Wechsel einer Behörde» las sich als Wechsel der Behörde; die Anmerkung war unerklärt). Die Anmerkung ist
 * nicht Pflicht (Rz. 78a ad Art. 712q); Behörden dürfen der bisherigen zustellen, bis eine andere Adresse mitgeteilt
 * ist (Rz. 118 ad Art. 712t; ZGB Art. 962a Ziff. 5).
 */
export const MITTEILEN_NACH_DEM_WECHSEL =
	'Läuft ein Verfahren, etwa die Klage gegen einen säumigen Eigentümer, teilen Sie dem Gericht oder der ' +
	'Schlichtungsbehörde nach dem Wechsel die neue Bewirtschaftung mit. Ist die Bewirtschaftung im Grundbuch ' +
	'angemerkt, was der Grundbuchauszug zeigt, lassen Sie die Anmerkung ändern.';

/**
 * An der Wahl hinter der Kurzform (B2A-F-3-2, F-3-3): Ohne den ersten Satz las die Leitung «vollziehen Sie nur, was
 * eilt» so, dass sie den Vertrag der neuen nicht unterschreibt und die Gemeinschaft nach dem Ende des alten ohne
 * Verwaltung dasteht; ohne den zweiten liegt die Vorladung bei der bisherigen.
 */
export const WECHSEL_WAHL =
	'Endet der Vertrag der bisherigen Bewirtschaftung vorher und führt sonst niemand die laufende Verwaltung, eilt ' +
	'der Vertrag mit der neuen. Vereinbaren Sie darin, dass er endet, wenn das Gericht die Wahl aufhebt. ' +
	MITTEILEN_NACH_DEM_WECHSEL;

// ── Das Regelwerk ────────────────────────────────────────────────────────────

/** Je Ersetzung: alt, neu, wie oft sie im Regelwerk der Vorfassung steht. */
export const ERSETZUNGEN: readonly (readonly [string, string, number])[] = [
	[WARTEN_VORHER, WARTEN_DANACH, 1],
	[WARTEN_WAHL_VORHER, `${WARTEN_DANACH_WAHL} ${WECHSEL_WAHL}`, 1]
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
 * Ein Wortlaut der Fassungen bis 2026-12-03, wie er in dieser Fassung lautet. Für den Website-Abzug, dessen
 * Schlüssel den Wortlaut der Anwendung tragen.
 */
export function nachDieserFassung(text: string): string {
	let t = nachDerVorfassung(text);
	for (const [alt, neu] of ERSETZUNGEN) t = t.split(alt).join(neu);
	return t;
}

// ── Website: der Absatz «Bei ausstehenden Beiträgen» ────────────────────────

const ABSATZ = 'Bei ausstehenden Beiträgen';

/** Die Ermächtigung an die Bewirtschaftung, «die jeweils im Amt ist» (B2A-F-3-1; ob sie beim Wechsel weiter trägt, ist nicht im Bestand). */
const EIGENS_VORHER = 'ermächtigen Sie die Bewirtschaftung deshalb eigens für seine';
export const EIGENS = 'ermächtigen Sie die Bewirtschaftung, die jeweils im Amt ist, deshalb eigens für seine';

/**
 * Die Folge der Anfechtungsfrist für die Klage (NR133-R3-F-2, B2A-F-1): Ohne sie hielt der Schlusssatz die Klage über
 * die Frist des Gerichts hinaus auf, und die vorläufige Eintragung fiel weg (ZPO Art. 263). Nach Runde 1 (L-11) steht
 * die Frist des Gerichts dort, wo der Absatz sie nennt, und am Schluss nur der Fall ohne sie; ohne gerichtliche Frist
 * ist Abwarten der sichere Rat, sonst können die Kosten die Bewirtschaftung treffen (Rz. 79 ad Art. 712t).
 */
const DRINGLICH_VORHER = 'Ist die Ermächtigung erteilt, ist die Sache mit dieser Frist dringlich.';
export const DRINGLICH =
	'Ist die Ermächtigung erteilt, ist die Sache mit dieser Frist dringlich. Die Bewirtschaftung klagt dann innert ' +
	'dieser Frist, auch wenn die Anfechtungsfrist gegen die Ermächtigung noch läuft.';
const SCHLUSS_VORHER = 'Auch gegen diesen Beschluss läuft die Anfechtungsfrist.';
export const SCHLUSS =
	'Auch gegen diesen Beschluss läuft die Anfechtungsfrist. Setzt das Gericht keine Frist für die Klage, wartet die ' +
	'Bewirtschaftung besser ab, bis die Anfechtungsfrist und die Wartezeit danach von einigen Wochen vorbei sind.';

const prozessVorK = VOR_K_VORHER[PROZESS_ID] ?? fehler(`«${PROZESS_ID}» fehlt in VOR_K.`);
if (prozessVorK.filter((a) => a.vorspann === ABSATZ).length !== 1) {
	fehler(`«${PROZESS_ID}» hat in «VOR_K» nicht genau einen Absatz «${ABSATZ}».`);
}

export const VOR_K: typeof VOR_K_VORHER = {
	...VOR_K_VORHER,
	[PROZESS_ID]: prozessVorK.map((a) =>
		a.vorspann !== ABSATZ
			? a
			: {
					...a,
					text: einmal(
						einmal(
							einmal(a.text, EIGENS_VORHER, EIGENS, `«VOR_K» / «${ABSATZ}»`),
							DRINGLICH_VORHER,
							DRINGLICH,
							`«VOR_K» / «${ABSATZ}»`
						),
						SCHLUSS_VORHER,
						SCHLUSS,
						`«VOR_K» / «${ABSATZ}»`
					)
				}
	)
};

// ── Website: nach dem Wechsel der Bewirtschaftung ───────────────────────────

const WAHL_ID = 'k-bewirtschaftung-waehlen-erweitert';
const POST_VORHER =
	'Antwortet eine nicht oder nicht sicher, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach.';
/**
 * Die Website fragt schon beide (Fassung 2026-11-22) und nennt den Wechsel bei auslaufendem Vertrag dringlich; es
 * fehlte, dass Behörden der bisherigen weiter zustellen dürfen, bis die Gemeinschaft eine andere Adresse mitteilt
 * (B2A-F-3-3). Hinter der Rückfrage bei der Schlichtungsbehörde, nicht davor (Runde 1, L-8, Fach R1-F-3: «eine» bezog
 * sich sonst auf die Behörde).
 */
export const POST_NACH_DEM_WECHSEL = `${POST_VORHER} ${MITTEILEN_NACH_DEM_WECHSEL}`;

const wahlNachK = NACH_K_VORHER[WAHL_ID] ?? fehler(`«${WAHL_ID}» fehlt in NACH_K.`);
export const NACH_K: typeof NACH_K_VORHER = {
	...NACH_K_VORHER,
	[WAHL_ID]: { ...wahlNachK, text: einmal(wahlNachK.text, POST_VORHER, POST_NACH_DEM_WECHSEL, '«NACH_K»') }
};

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_12_04 = {
	...ersetzt,
	fassung: '2026-12-04',

	freigabevermerk:
		VOR.freigabevermerk +
		// Codeprüfung b2a, 6: alle vier sichtbaren Änderungen.
		// Codeprüfung Durchgang 2, N3, und Runde 4 (Laien R4-L-2, L-3; Fach R4-F-1, deren Wortlaut zur Frist).
		' In der Fassung 2026-12-04 sagt die Kurzform der Wartezeit, wann Sie nach der Frist nachfragen und vollziehen, ' +
		'auch nach einer gescheiterten Schlichtung, und dass Sie nach einem Wechsel auch die bisherige Bewirtschaftung ' +
		'fragen. Der Kasten «Reglement» sagt, wie die Frist gegen eine noch anfechtbare Einführung einer Bestimmung ' +
		'endet. An der Wahl einer Bewirtschaftung steht, was beim Wechsel eilt, und an der notwendigen baulichen ' +
		'Massnahme, wie Sie zählen und vollziehen, wenn Sie eine strengere Bestimmung nicht hinterlegt haben.'
} satisfies Regelwerk;
