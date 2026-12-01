/**
 * **Die Kurzform der Wartezeit nach der Anfechtungsfrist im Kern** (K4, T2, 20.11.2026).
 *
 * Die lange Form steht in `WARTEZEIT_NACH_DER_FRIST` (`entscheidbaum.ts`), an den Stellen,
 * die als erste gelesen werden. Wo ein Satz erst nach der Auszählung, im Mustersatz oder
 * neben der langen Form steht, genügt die Kurzform; ohne sie riet der Satz, gleich nach
 * Ablauf der Frist zu vollziehen (Pendenz «Wartezeit nach Ablauf der Anfechtungsfrist»,
 * Codeprüfung 17.11.2026).
 *
 * **Wortlaut wie `WARTEN_DANACH` und `WARTEN_DANACH_WAHL`** der Fassung 2026-12-10 (bis dahin 2026-12-08, 2026-12-04, davor 2026-12-01), in
 * Block b2a neu gegliedert und in drei Runden Laien- und Fachprüfung gelesen (`quellen`
 * `pruefung/berichte/2026-11-25-votum-b2a-*`); der Satz zum Gesuch vom letzten Tag stammt aus der Fassung
 * 2026-11-17 (`…-2026-11-15-votum-textfassung-2026-11-17-*`). Der Kern darf das
 * Regelwerk nicht einbinden (`check:schichten`), daher die Abschrift; der Wächter
 * `tests/waechter/wartezeit-nach-frist.test.ts` hält sie zeichengleich. Ein eigenes Modul,
 * weil `entscheidbaum.ts` die Lesarten einbindet und die Lesarten die Kurzform brauchen.
 *
 * Gewahrt ist die Frist mit dem Gesuch (ZPO Art. 62 Abs. 1, 143 Abs. 1), zugestellt wird es
 * mit der Vorladung (Art. 202 Abs. 3) an die Verwaltung (ZGB Art. 712t Abs. 3).
 *
 * **Und was gilt, wenn eine Mitteilung eingegangen ist** (K5 Gruppe 6, Nr 132; Fachfrage B, Frage 3,
 * `quellen/pruefung/berichte/2026-11-23-votum-k5-g6-fachfrage-b-fach.md`): Die Kurzform sagte nur, was
 * zu tun ist, solange nichts kommt; wer die Bedingung wörtlich nahm, wartete ohne Ausnahme für
 * Eiliges, wer die Schlichtung als Ende las, vergab nach ihr. Der dritte und vierte Satz halten
 * Eiliges frei und sagen, dass nach gescheiterter Schlichtung noch geklagt werden kann (Rz. 109b,
 * 207, 234 ad Art. 712m). «endgültig» ist das Wort der Fachprüfung (B3-2). (Stand K5 Gruppe 6; seit b2a steht
 * zuerst die Nachfrage und «Ist nichts gekommen, vollziehen Sie», dann der Fall mit Gesuch.)
 *
 * **Und bis wann nach gescheiterter Schlichtung** (Block b2a, Laienprüfung K5G6-L-8; Fachfrage
 * `quellen/pruefung/berichte/2026-11-25-votum-b2a-fachfrage-fach.md`, B2A-F-2): «fragen Sie … weiter» hatte kein
 * Ende. Jetzt die drei Monate der Klagebewilligung (ZPO Art. 209 Abs. 3), der Stillstand (Art. 145 Abs. 1) und
 * einige Wochen danach, weil eine Klage vom letzten Tag erst nach dem Kostenvorschuss zugestellt wird (Art. 101),
 * wie die lange Form. An der Wahl dazu, dass Behörden der bisherigen auch nach dem Wechsel zustellen dürfen, bis die
 * Gemeinschaft eine andere Adresse mitteilt (Rz. 118 ad Art. 712t; B2A-F-3-3). Wortlaut wie `WARTEN_DANACH` und
 * `WARTEN_DANACH_WAHL` der Fassung 2026-12-04.
 *
 * **Und wen man fragt** (Block c3a; Fachfrage `quellen/pruefung/berichte/2026-11-25-votum-c3a-fachfrage-fach.md`,
 * C3A-F-3-1): Den Weg über die Schlichtungsbehörde am Ort der Liegenschaft (ZPO Art. 29 Abs. 1 Bst. b, Rz. 228 f. ad
 * Art. 712m; Akteneinsicht nach Art. 53 Abs. 2) nennt seither auch die gewöhnliche Kurzform; bei der zweiten Nachfrage
 * ist nach der Klagebewilligung das Gericht die Stelle. Seit Block c3b2 dort auch, wer die Gemeinschaft in der
 * Schlichtung vertreten hat (Fachfrage C3B2-F-2-1). Wortlaut wie die Fassung 2026-12-10.
 */
export const WARTEZEIT_KURZ =
	// Block c3a (Laien B2A-R3-L-2; Fachfrage C3A-F-3-1): der Weg über die Schlichtungsbehörde wie an der Wahl, und bei
	// der zweiten Nachfrage, wen man fragt: nach der Klagebewilligung das Gericht (ZPO Art. 209 Abs. 3, 222 Abs. 1).
	// Runde 1: der erste Satz geteilt (C3A-L-20, über 180 Zeichen hinter «nach Ablauf der Frist»), wo man die Stelle
	// erfährt (C3A-L-4), die Gerichtsferien mit Dauer (C3A-L-10; ZPO Art. 145 Abs. 1), wen man erneut fragt (C3A-L-13).
	// Runde 2: nicht die Schlichtungsbehörde für Miete (Fach C3A-R2-F-3, ZPO Art. 200), «lieber zu lang» statt eines
	// Richtwerts, den der Bestand nicht hat (Laien C3A-R2-L-3; C3A-F-6-1), «je» (C3A-R2-L-12).
	'Warten Sie danach noch einige Wochen. Fragen Sie dann die Bewirtschaftung, nach einem Wechsel auch die ' +
	'bisherige, ob Post der Schlichtungsbehörde oder des Gerichts gekommen ist. Antwortet eine nicht oder nicht ' +
	'sicher, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen ' +
	'die Gemeinde; die für Miete ist es nicht. Wer am letzten Tag der Frist ein Gesuch einreicht, hat die Frist ' +
	'gewahrt; zugestellt wird es erst später, und das kann einige Wochen dauern. Rechnen Sie lieber zu lang als zu ' +
	'kurz. Ist nichts gekommen, vollziehen Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, ' +
	'bis das Verfahren endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate lang geklagt ' +
	'werden, über die Gerichtsferien länger: an Ostern und Weihnachten je gut zwei Wochen, im Sommer gut einen ' +
	'Monat. Einige Wochen nach Ablauf dieser Zeit fragen Sie die ' +
	// Block c3b2 (Fachfrage C3B2-F-2-1; C3A-F-N-2): Wer die Gemeinschaft in der Schlichtung vertreten hat, erhält die
	// Post des Gerichts (ZPO Art. 137, 209 Abs. 2 Bst. a; Rz. 117 ad Art. 712t).
	// Runde 1 (Laien C3B2-L-11): hinter «Antwortet eine nicht», sonst ist unklar, ob «eine» den Anwalt meint.
	'Bewirtschaftung erneut, ob Post des Gerichts gekommen ist. Antwortet eine nicht oder nicht sicher, fragen Sie ' +
	'beim Gericht am Ort der Liegenschaft nach. Hat jemand anders die Gemeinschaft in der Schlichtung vertreten, etwa ' +
	'ein Anwalt, fragen Sie auch ihn. Ist nichts gekommen, vollziehen Sie.';

/**
 * An der Wahl einer Bewirtschaftung: Gefragt wird zuerst die bisherige, denn ihr wird zugestellt, solange sie im Amt
 * ist, und oft auch danach (Rz. 118 ad Art. 712t); ist die neue schon im Amt, auch diese, und antwortet eine nicht,
 * die Schlichtungsbehörde (b2a, B2A-F-3-3, R1-L-10). Sonst wie oben.
 */
export const WARTEZEIT_KURZ_WAHL =
	// Runde 1 (B2A-R1-L-1, L-10; Fach R1-F-4): wie oben, dazu wer die Post erhält und der Weg über die
	// Schlichtungsbehörde, wenn eine Bewirtschaftung nicht antwortet (wie der Hinweis «Ist der Wechsel dringlich»).
	// Block c3a (Laien B2A-R2-L-5; C3A-F-3-1; Runde 1 C3A-L-4, L-10, L-20): wie die gewöhnliche.
	'Warten Sie danach noch einige Wochen. Fragen Sie dann die bisherige Bewirtschaftung, ob Post der ' +
	'Schlichtungsbehörde oder des Gerichts gekommen ist. Zugestellt wird ihr, solange sie im Amt ist, und oft auch ' +
	'danach; ist die neue schon im Amt, fragen Sie auch diese. Antwortet eine nicht oder nicht sicher, fragen Sie bei ' +
	'der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde; die für ' +
	'Miete ist es nicht. Wer am letzten Tag der Frist ein Gesuch einreicht, hat die Frist gewahrt; zugestellt wird es ' +
	'erst später, und das kann einige Wochen dauern. Rechnen Sie lieber zu lang als zu kurz. Ist nichts gekommen, ' +
	'vollziehen Sie. Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren ' +
	'endgültig abgeschlossen ist. Scheitert die Schlichtung, kann noch drei Monate lang geklagt werden, über die ' +
	'Gerichtsferien länger: an Ostern und Weihnachten je gut zwei Wochen, im Sommer gut einen Monat. Einige Wochen ' +
	'nach Ablauf dieser Zeit fragen Sie die bisherige Bewirtschaftung erneut, ' +
	'ist die neue im Amt, auch diese, ob Post des Gerichts gekommen ist. Antwortet eine nicht oder nicht sicher, ' +
	'fragen Sie beim Gericht am Ort der Liegenschaft nach. Hat jemand anders die Gemeinschaft in der Schlichtung ' +
	'vertreten, etwa ein Anwalt, fragen Sie auch ihn. Ist nichts gekommen, vollziehen Sie.';

/**
 * Die Kurzform direkt hinter dem Fristbeginn für Abwesende (Codeprüfung K5 G6, N10): Endet der Satz davor mit
 * «… wenn sie das Protokoll erhalten haben», bezog man «Warten Sie danach» auf den Erhalt des Protokolls statt auf
 * den Ablauf der Frist. Inhalt unverändert, nur der Bezug ausgeschrieben.
 */
export function nachAblaufDerFrist(kurz: string, frist = 'der Frist'): string {
	const anfang = 'Warten Sie danach ';
	if (!kurz.startsWith(anfang)) throw new Error('Die Kurzform der Wartezeit beginnt nicht mit «Warten Sie danach».');
	return `Warten Sie nach Ablauf ${frist} ${kurz.slice(anfang.length)}`;
}

/**
 * **Was eilt, vor Ablauf der Frist** (Block c3a; Fach B2A-R2-F-3, Entscheid des Auftraggebers 25.11.2026; Fachfrage
 * C3A-F-1-1, mittel): «Eilt die Sache, darf er ausgeführt werden» gab den ganzen Beschluss frei. Jetzt mit dem Umfang
 * («Was eilt»), dem Mass, das das Haus an `EINWAND_VOLLZUG` schon hat (ein drohender Schaden; ZGB Art. 647 Abs. 2
 * Ziff. 2, Art. 712s Abs. 1, Rz. 27, 27a ad Art. 712s), und «auch vor Ablauf» wie an L13 (K5G6-L-10). «denn der
 * Beschluss gilt, bis ein Gericht ihn aufhebt»: Rz. 206, 207 ad Art. 712m; auch beim verfehlten zwingenden Mehr in der
 * Regel (Rz. 209; BGE 143 III 537 E. 4.2.4). Der Satz der Fachfrage zu Angebot und Termin ist eine Wertung ohne Beleg
 * und fehlt deshalb.
 */
export function wasEilt(frist: 'der Frist' | 'der Fristen'): string {
	return (
		`Was eilt, darf auch vor Ablauf ${frist} ausgeführt werden, denn der Beschluss gilt, bis ein Gericht ihn ` +
		// Runde 4 (Fach C3A-R4-F-2): «durch das Warten», denn gewartet wird auch über die Frist hinaus.
		'aufhebt. Es eilt, wenn durch das Warten ein Schaden droht, etwa weil Wasser ins Gebäude dringt oder eine ' +
		// Runde 5 (Laien C3A-R5-L-3): eine ablaufende Offerte als Schaden gelesen; der Satz der Fachfrage C3A-F-1-1 mit
		// «in der Regel», den sie für genau diesen Fall vorbehalten hatte (Fachprüfung Runde 1).
		'Frist einer Behörde abläuft. Dass die Arbeit früher fertig wäre oder ein Angebot bald verfällt, genügt in der ' +
		'Regel nicht. Halten Sie im Protokoll fest, warum es eilt.'
	);
}

/** Die Folge, wenn ein Gericht den früh ausgeführten Beschluss aufhebt (wie `HERGELEITET_EILT` seit Block c1). */
export const KOSTEN_DER_AUFHEBUNG =
	// Block c3b4 (Codeprüfung c3b2, H-b): «den Beschluss», denn davor steht «warum es eilt», kein Bezugswort.
	'Hebt ein Gericht den Beschluss auf, kann das Kosten nach sich ziehen, etwa für einen Rückbau oder für die Auflösung eines ' +
	'schon geschlossenen Vertrags.';

/**
 * **Der Vertrag mit der neuen Bewirtschaftung nach der Auszählung** (Block c3a; Codeprüfung b2a, 2; Fachfrage
 * C3A-F-2-1): An der Karte zur Wahl steht er seit 2026-12-04 (`WECHSEL_WAHL`), in den Sätzen nach der Auszählung fehlte
 * er, und «vollziehen Sie nur, was eilt» las sich als Verbot, den Vertrag zu unterschreiben. Die Vergütung, weil ein
 * Vertrag ohne Klausel nach der Aufhebung liquidiert wird, gegebenenfalls mit Entschädigung (Rz. 94, 129, 130 ad
 * Art. 712q; Rz. 10 ad Art. 712r). Wortlaut wie `VERTRAG` der Fassung 2026-12-10 (dort Anfang von `WECHSEL_WAHL`).
 */
export const VERTRAG_MIT_DER_NEUEN =
	'Ist die bisherige Bewirtschaftung abberufen oder endet ihr Vertrag vorher, und führt sonst niemand die laufende ' +
	// Runde 5 (Fach C3A-R5-F-1, Hinweis, Wortlaut übernommen): die Zeit für die Übernahme.
	'Verwaltung, eilt der Vertrag mit der neuen. Rechnen Sie dabei die Zeit ein, die die neue für die Übernahme ' +
	'braucht, etwa für die Vollmachten bei der Bank. Vereinbaren Sie darin, dass er endet, wenn ein Gericht die Wahl ' +
	// Block c3b2 (Laien C3A-L-12; Fach C3A-R2-F-4, Fachfrage C3B2-F-7-1): wer die Klausel vereinbart. Die Wahl ist das
	// Angebot (Rz. 123, 124 ad Art. 712q); wer danach verhandelt, braucht eine Vollmacht (Rz. 61 ad Art. 712l).
	// Runde 1 (Laien C3B2-L-2): Nach der Auszählung ist die Wahl schon beschlossen; was dann noch im Saal geht. Die
	// Vollmacht unter dem Traktandum der Wahl folgert die Fachprüfung aus der Einheit von Wahl und Vertrag (C3A-R2-F-4).
	// Runde 2 (Laien C3B2-R2-L-1): «Teil des Antrags», denn «steht schon im Antrag» las sich als «stand in der Einladung».
	'aufhebt, und dass dann nur die bis dahin geleistete Arbeit bezahlt wird. Am einfachsten wird die Klausel Teil des ' +
	'Antrags, über den abgestimmt wird; nimmt die neue die Wahl an, gilt sie. Ist das nicht geschehen, bestimmen Sie noch in dieser ' +
	'Versammlung, wer sie mit der neuen vereinbart. Diese Person braucht dafür eine Vollmacht der Versammlung, wenn das ' +
	'Reglement es nicht regelt.';

/**
 * **An der Abberufung** (Block c3a; Fachfrage C3A-F-3-3, niedrig): «vollziehen Sie nur, was eilt» lief dort verkehrt,
 * denn die Abberufung wirkt mit dem Empfang und ist unwiderruflich (Rz. 4, 8, 9 ad Art. 712r); Herausgabe der
 * Unterlagen und Mitteilung an Dritte eilen (Rz. 10, 12). Ob nach einer Aufhebung der Abberufung die abberufene
 * zurückkehrt, ist nicht im Bestand (Fachfrage c3a, Frage 2 c).
 */
export const ABBERUFUNG_WIRKT =
	// Runde 1 (Fach C3A-F-1): die Löschung der Anmerkung vor «eilt», denn sie schafft den Rechtsschein (Rz. 12 ad
	// Art. 712r; Rz. 41, 118 ad Art. 712t). Laien C3A-L-6: wen man fragt, solange keine neue im Amt ist. Runde 2: die
	// Mitteilung an die Bewirtschaftung, denn die Abberufung wirkt erst mit dem Empfang (Rz. 8 ad Art. 712r; C3A-R2-L-6),
	// wo man die Anmerkung sieht (wie `MITTEILEN_NACH_DEM_WECHSEL`; C3A-R2-L-7). Runde 3 (Fach C3A-R3-F-1): nicht
	// «zuerst», denn Dritten lässt sich die Abberufung schon vorher entgegenhalten (Rz. 12 ad Art. 712r; OR Art. 34
	// Abs. 3); wozu die Nachfragen dienen (Laien C3A-R3-L-5).
	'Die Abberufung wirkt, sobald die Bewirtschaftung davon erfährt. Ist sie nicht im Saal, teilen Sie ihr die ' +
	'Abberufung gleich mit, schriftlich und nachweisbar. Teilen Sie sie ebenso gleich der Bank, den Versicherungen ' +
	'und den übrigen Vertragspartnern mit und verlangen Sie die Unterlagen heraus. Warten Sie damit nicht, bis die ' +
	// Block c3b2 (Laien C3A-R4-L-3; Wortlaut der Fachprüfung c3a Runde 5, Fachfrage C3B2-F-8): Rz. 12 ad Art. 712r,
	// OR Art. 34 Abs. 3.
	'Bewirtschaftung die Mitteilung erhalten hat. Der Bank und den anderen Vertragspartnern gegenüber wirkt die ' +
	'Abberufung schon mit Ihrer Mitteilung an sie. Ist die Bewirtschaftung im Grundbuch angemerkt, was der ' +
	'Grundbuchauszug zeigt, lassen Sie die Anmerkung gleich löschen. Das alles eilt. Die Nachfragen weiter unten zeigen, ob jemand die ' +
	'Abberufung anficht. Ist noch keine neue Bewirtschaftung im Amt, fragen Sie dabei die abberufene und zur selben ' +
	'Zeit die Schlichtungsbehörde, später das Gericht.';

/**
 * **Wann die Ausschlussklage am sichersten erhoben wird** (Block c3a; Codeprüfung b2a, Durchgang 2; Fachfrage
 * C3A-F-4-2): Die ältere Form sagte nur «wenn die Bewirtschaftung bestätigt, dass keine Vorladung und keine Klage
 * eingegangen ist», ohne die bisherige nach einem Wechsel (Rz. 118 ad Art. 712t) und ohne was gilt, wenn eine Anfechtung
 * eingegangen ist. Die Klage während einer hängigen Anfechtung setzt der Kommentar voraus (Rz. 219a ad Art. 712a,
 * Vereinigung nach ZPO Art. 125 Bst. c); deshalb «am sichersten» statt «frühestens» (zu streng). Die Ausschlussklage
 * verjährt nicht (Rz. 218 ad Art. 712a; Fachprüfung Runde 1, C3A-F-2). «in der Regel» bei den Kosten wegen ZPO Art. 106 Abs. 1, 107 Abs. 1 Bst. b. Unpersönlich,
 * weil die Stellen davor verschieden anreden.
 */
// Runde 1: als Auftrag, nicht als Tatsache (C3A-L-15); wessen Klage nach der Schlichtung läuft (C3A-L-7) und der
// nächste Schritt (C3A-L-7; Fach C3A-F-3, eine Folgerung aus Rz. 218, 219a ad Art. 712a). Runde 2 (Fach C3A-R2-F-1,
// hoch): Die Ausschlussklage führen die Eigentümer in eigenem Namen, nicht die Gemeinschaft (Rz. 215 ad Art. 712a,
// Rz. 60 ad Art. 712l); die Kosten tragen die Klagenden (ZPO Art. 106 Abs. 1), wie `KLAGE_UND_KOSTEN` der Karte. Die
// Gerichtsferien, die Stelle und der letzte Schritt wie die Kurzform (C3A-R2-F-5, C3A-R2-L-10).
export const KLAGE_BESTAETIGT =
	'Zuvor lässt man sich von der Bewirtschaftung, nach einem Wechsel auch von der bisherigen, bestätigen, dass ' +
	'keine Anfechtung eingegangen ist.';
export const KLAGE_NACH_DER_ANFECHTUNG =
	'Antwortet eine nicht oder nicht sicher, hilft eine Nachfrage bei der Schlichtungsbehörde am Ort der ' +
	'Liegenschaft; welche Stelle das ist, sagt die Gemeinde. Die für Miete ist es nicht. Ein Gesuch vom letzten Tag ' +
	'der Frist kommt erst Wochen ' +
	'später. Ist eine Anfechtung eingegangen, wartet man besser, bis sie endgültig erledigt ist und die Ermächtigung ' +
	'bestehen bleibt. Scheitert die Schlichtung zu dieser Anfechtung, kann der Anfechtende noch drei Monate lang ' +
	'klagen. Über die Gerichtsferien dauert das länger: an Ostern und Weihnachten je gut zwei Wochen, im Sommer gut ' +
	// Runde 3 (Fach C3A-R3-F-2): der Weg zum Gericht wie in der Kurzform.
	// Block c3b2 (Fachfrage C3B2-F-2-2): beklagt ist bei der Anfechtung die Gemeinschaft (Rz. 227 ad Art. 712m), also
	// erhält ihre Vertretung die Post, nicht ein Anwalt der Klagenden.
	// Runde 1 (Laien C3B2-L-7, L-11): «die ermächtigten Eigentümer» statt «die Klagenden» neben «der Anfechtende»,
	// und hinter «antwortet eine nicht».
	'einen Monat. Einige Wochen danach fragt man erneut, ob Post des Gerichts gekommen ist; antwortet eine nicht oder ' +
	'nicht sicher, fragt man beim Gericht am Ort der Liegenschaft nach. Hat jemand anders die Gemeinschaft in der ' +
	'Schlichtung zu dieser Anfechtung vertreten, etwa ein Anwalt, fragt man auch ihn. Ein Anwalt, der nur die ' +
	'ermächtigten Eigentümer berät, erhält diese Post nicht. Ist auch dann nichts gekommen, kann man ' +
	'klagen. Hebt das Gericht die Ermächtigung auf, braucht es für die Klage eine neue an einer ' +
	'weiteren Versammlung. Wird früher geklagt und hebt das Gericht die Ermächtigung auf, scheitert die ' +
	'Ausschlussklage. Die Kosten tragen dann in der Regel die Klagenden, denn sie klagen in eigenem Namen, nicht in ' +
	'dem der Gemeinschaft. Wer abwartet, bis die Ermächtigung feststeht, trägt dieses Risiko nicht.';

/**
 * Wer den Rat liest und wer ausführt (Block c3a, Laienprüfung Runde 1, C3A-L-2): Ausführen wird die Bewirtschaftung, und
 * den Satz nach der Auszählung liest nur die Leitung. Wie `RAT_WEITERGEBEN` an der Ausschlussklage.
 */
export const RAT_AN_DIE_BEWIRTSCHAFTUNG =
	'Geben Sie diesen Rat der Bewirtschaftung weiter, die den Beschluss ausführt, am besten schriftlich mit dem Protokoll.';

/**
 * Hinter dem Eiligen und an L4 (Block c3a, Runde 2): «nach Ablauf der Frist» liess die Leitung ab dem Abend rechnen,
 * obwohl die Frist für Abwesende später endet (Laien C3A-R2-L-1, L-2; Fach C3A-R2-F-2).
 */
export function nachAblaufFuerAlle(kurz: string, frist: 'der Frist' | 'der Fristen'): string {
	return nachAblaufDerFrist(kurz, `${frist} für alle`);
}

/**
 * Am abwägenden Rat von L13 (Block c3a, Laienprüfung Runde 3, C3A-R3-L-3): Der Rat lässt die Leitung abwägen; gibt sie
 * ihn bloss weiter, wägt die Bewirtschaftung selbst ab, ohne zu wissen, wie die Gemeinschaft entschieden hat.
 */
// Runde 4 (Fach C3A-R4-F-1): wer entscheidet; die Bewirtschaftung richtet sich nach Beschlüssen der Versammlung (Rz. 24 f.
// ad Art. 712s), nicht nach der Sitzungsleitung.
export const ENTSCHEID_AN_DIE_BEWIRTSCHAFTUNG =
	// Block c3d (Laien C3D-L-1): Die Sie-Form des Rats von L13 machte die Leitung für das Nachfragen zuständig; wer es
	// tut, wird deshalb mit dem Zuwarten bestimmt.
	'Klären Sie noch in der Versammlung, ob die Gemeinschaft zuwartet und wer nachfragt, und halten Sie beides im ' +
	'Protokoll fest. Geben Sie ' +
	'diesen Rat der Bewirtschaftung, die den Beschluss ausführt, schriftlich mit dem Protokoll weiter.';
