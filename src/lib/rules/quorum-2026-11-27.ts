/**
 * Fassung 2026-11-27: ausstehende Beiträge an der Ermächtigung zur Prozessführung, in der Anwendung
 * (VK-L-3; Pendenz «Fassung 2026-11-23, offen nach der Website-Prüfung am Abzug 2026-11-22», Kaskade
 * `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`, K4; Laienbericht
 * `quellen/pruefung/berichte/2026-11-18-votum-korrektur-abzug-2026-11-21-laien.md`).
 *
 * **Daten, kein Code** (AD-4), von der Fassung 2026-11-26 abgeleitet. Die Fassungen bis
 * 2026-11-26 bleiben unverändert. Kein Mehr ändert sich.
 *
 * **Was sich ändert:** An `k-prozessfuehrung` ein Hinweis zu ausstehenden Beiträgen, bei denen keine
 * Frist des Gerichts läuft: Verjährung, Pfandrecht nur für drei abgeschlossene Rechnungsjahre, Frist zur
 * Klage nach der vorläufigen Eintragung, und was dann dringlich ist. Auf der Website steht das seit der
 * Fassung 2026-11-23 als Absatz im Kasten «Wortlaut und Rechtsprechung» (`VOR_K`, «Bei ausstehenden
 * Beiträgen»), dort in vier Runden Laien- und Fachprüfung gelesen
 * (`quellen/pruefung/berichte/2026-11-18-votum-korrektur-abzug-2026-11-22-*`). Der Hinweis nimmt
 * dessen Sätze zur Verjährung, zum Pfandrecht und zur Frist nach der vorläufigen Eintragung zeichengleich.
 * Eigen sind:
 *
 *  - der Anfang (`ANFANG`): In der Anwendung steht kein Absatz davor, auf den «keine solche Frist» zeigt;
 *  - der Schluss (`SCHLUSS`): «dringlich» meint in der Begründung dieser Karte den Eilweg ohne
 *    Ermächtigung, auf der Website den Verzicht auf die Wartezeit (Fachprüfung K4, K4-F-2);
 *  - es fehlen die Sätze zur Ermächtigung im Voraus und zur Erneuerung, die die Begründung der Karte seit
 *    der Fassung 2026-11-24 trägt (`IM_VORAUS_NUR_ANWENDUNG`), und der Übergang zum Kernsatz K.
 *
 * Laien- und Fachprüfung: `quellen/pruefung/berichte/2026-11-20-votum-k4-kerntexte-*`.
 *
 * **Nur in der Anwendung.** Der Website-Abzug nimmt den Hinweis heraus (`NUR_ANWENDUNG` in
 * `scripts/quorumsbaum-export.mjs`); dort stünde er neben dem Absatz, aus dem er stammt.
 */
import type { Ergebnisknoten, Regelwerk } from '#lib/domain/regelwerk.js';
import { REGELWERK_2026_11_26, VOR_K, PROZESS_ID } from './quorum-2026-11-26';

const VOR = REGELWERK_2026_11_26;

export { PROZESS_ID };

/** Der Anfang des Website-Absatzes, der auf den Absatz davor zeigt. */
export const ANFANG_WEBSITE =
	'Bei ausstehenden Beiträgen läuft oft keine solche Frist, ob die Ermächtigung schon erteilt ist oder nicht. ';
/**
 * Der Anfang ohne Bezug auf einen Absatz davor; dazu, warum es trotzdem eilt (Laienprüfung K4,
 * K4-L-8: ohne den Absatz der Website klang «läuft oft keine Frist» als Entwarnung).
 */
export const ANFANG =
	'Bei ausstehenden Beiträgen setzt oft kein Gericht eine Frist, mit oder ohne Ermächtigung. Warten kann ' +
	'trotzdem kosten. ';
/** Ab hier sagt die Website, was «dringlich» heisst; in der Anwendung meint die Begründung den Eilweg. */
export const SCHLUSS_WEBSITE = 'Ist die Ermächtigung erteilt, ist die Sache mit dieser Frist dringlich.';
/**
 * Der Schluss ohne das Wort «dringlich» im Sinn der Website (Fachprüfung K4, K4-F-2; Laienprüfung
 * K4-L-2): In der Begründung derselben Karte heisst dringlich der Eilweg ohne Ermächtigung (ZGB
 * Art. 712t Abs. 2; Rz. 78 ad Art. 712t). Mit erteilter Ermächtigung klagt die Bewirtschaftung, ohne die
 * Anfechtungsfrist abzuwarten, wie `NACH_EINFACHEM_MEHR` derselben Karte («Eilt die Klage …»).
 */
export const SCHLUSS =
	'Ist die Ermächtigung erteilt, klagt die Bewirtschaftung in dieser Frist, auch wenn die Frist zur ' +
	'Anfechtung der Ermächtigung noch läuft. Fehlt sie noch, lassen Sie die Versammlung so früh entscheiden, ' +
	'dass vor Ablauf der Frist geklagt werden kann. Reicht die Zeit dafür nicht, darf die Bewirtschaftung ' +
	'als dringenden Fall klagen und die Ermächtigung nachholen (ZGB Art. 712t Abs. 2; SVIT-Kommentar Rz. 78 ' +
	'ad Art. 712t).';

const absatz = VOR_K[PROZESS_ID]?.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')?.text ?? '';
if (!absatz.startsWith(ANFANG_WEBSITE) || absatz.split(SCHLUSS_WEBSITE).length !== 2) {
	throw new Error('Fassung 2026-11-27: Der Absatz «Bei ausstehenden Beiträgen» der Website lautet nicht mehr wie erwartet.');
}

/**
 * Der neue Hinweis an `k-prozessfuehrung`, nur in der Anwendung (VK-L-3): Anfang und Schluss eigen, die
 * Sätze dazwischen (Verjährung, Pfandrecht, vorläufige Eintragung, Frist zur Klage) zeichengleich von
 * der Website.
 */
export const AUSSTEHENDE_BEITRAEGE =
	ANFANG + absatz.slice(ANFANG_WEBSITE.length, absatz.indexOf(SCHLUSS_WEBSITE)).trim() + ' ' + SCHLUSS;

function mitNeuemHinweis(k: Ergebnisknoten): Ergebnisknoten {
	return k.id === PROZESS_ID ? { ...k, hinweise: [...(k.hinweise ?? []), AUSSTEHENDE_BEITRAEGE] } : k;
}

if (VOR.knoten.filter((k) => k.id === PROZESS_ID).length !== 1) {
	throw new Error(`Fassung 2026-11-27: «${PROZESS_ID}» steht nicht genau einmal im Regelwerk.`);
}

// ── Die Fassung ─────────────────────────────────────────────────────────────

export const REGELWERK_2026_11_27 = {
	...VOR,
	fassung: '2026-11-27',
	knoten: VOR.knoten.map(mitNeuemHinweis),

	freigabevermerk:
		VOR.freigabevermerk +
		' In der Fassung 2026-11-27 sagt die Ermächtigung zur Prozessführung, was bei ausstehenden Beiträgen ' +
		'gilt, wenn keine Frist des Gerichts läuft: Verjährung, Pfandrecht für drei Jahre und die Frist zur Klage ' +
		'nach der vorläufigen Eintragung.'
} satisfies Regelwerk;
