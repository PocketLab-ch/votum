import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EINWAND_VOLLZUG, NACH_DER_ANFECHTUNGSFRIST } from '#lib/domain/entscheidbaum.js';
import { lesartVon } from '#lib/domain/lesarten.js';
import {
	VON_HAND_EINWAND_HIER_NICHT,
	VON_HAND_EINWAND_NICHT_FEST,
	VON_HAND_FESTGEHALTEN_AUSSTAND,
	VON_HAND_FESTGEHALTEN_NEU_GESPERRT
} from '#lib/domain/vonhand.js';
import { nachAblaufDerFrist, nachAblaufFuerAlle, WARTEZEIT_KURZ, WARTEZEIT_KURZ_WAHL } from '#lib/domain/wartezeit.js';
import * as entscheidbaum from '#lib/domain/entscheidbaum.js';
import * as lesarten from '#lib/domain/lesarten.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import { JE_EINHEIT_OHNE_WEG } from '#lib/rules/quorum-2026-12-18.js';
import { JE_EINHEIT_OHNE_WEG_WEBSITE } from '#lib/rules/quorum-2026-12-19.js';
import { VERTRAG, WARTEN_DANACH, WARTEN_DANACH_WAHL } from '#lib/rules/quorum-2026-12-10.js';
import { VERTRAG_MIT_DER_NEUEN } from '#lib/domain/wartezeit.js';
import { ungepruefteZweige } from './zweige';

/**
 * Die Wartezeit nach Ablauf der Anfechtungsfrist (15.11.2026). «Einige Tage»
 * war zu kurz: Ein Schlichtungsgesuch vom letzten Tag wahrt die Frist (ZPO
 * Art. 62 Abs. 1, 143 Abs. 1), und die Bewirtschaftung erhält es erst mit der
 * Vorladung (Art. 202 Abs. 3). Fachprüfung der Fassung 2026-11-17, R2-M1;
 * Korrektur in drei Runden Laien- und Fachprüfung (`quellen`
 * `pruefung/berichte/2026-11-15-votum-wartezeit-kern-*`). Ohne diese Probe
 * bliebe ein Rückfall auf «einige Tage» grün (Codeprüfung, N2).
 */
describe('Wartezeit nach der Anfechtungsfrist im Kern', () => {
	it.each([
		['EINWAND_VOLLZUG', EINWAND_VOLLZUG],
		['VON_HAND_FESTGEHALTEN_NEU_GESPERRT', VON_HAND_FESTGEHALTEN_NEU_GESPERRT],
		['VON_HAND_FESTGEHALTEN_AUSSTAND', VON_HAND_FESTGEHALTEN_AUSSTAND],
		// An drei Reglementskarten (`reglement.ts`); bis zum 17.11.2026 ohne Wartezeit
		// (Auftrag `.auftraege/2026-11-17-votum-pendenzen-folge.md`, Teil 5).
		['NACH_DER_ANFECHTUNGSFRIST', NACH_DER_ANFECHTUNGSFRIST]
	])('%s rechnet Wochen, nicht Tage, und fragt bei der Bewirtschaftung', (_, satz) => {
		expect(satz).toContain('einige Wochen');
		expect(satz).not.toMatch(/einige Tage/);
		expect(satz).toMatch(/[Ff]ragen Sie (dann )?die Bewirtschaftung, (nach einem Wechsel auch die bisherige, )?ob Post der Schlichtungsbehörde/);
	});

	it.each([
		['EINWAND_VOLLZUG', EINWAND_VOLLZUG],
		['NACH_DER_ANFECHTUNGSFRIST', NACH_DER_ANFECHTUNGSFRIST]
	])('%s fragt nach einem Wechsel auch die bisherige, bei der Schlichtungsbehörde und beim Gericht (b2b, B2A-R3-L-1)', (_, satz) => {
		expect(satz.split('Fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post').length - 1).toBe(1);
		expect(satz.split('fragen Sie die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post vom Gericht').length - 1).toBe(1);
	});

	it('steht an allen Reglementskarten, die nach der Frist vollziehen lassen (Featureprüfung 17.11.2026)', () => {
		// Die Konstante allein zu prüfen, liess die Karten aus: Eine ersetzte Stelle blieb grün.
		// Vier seit K5 Gruppe 6 (K4): der Rat am Häkchen der Fondsregel (`FONDSREGEL_HAEKCHEN_ENTFERNT`) trägt
		// die Wartezeit wie die drei Karten davor.
		const quelle = readFileSync('src/lib/domain/reglement.ts', 'utf-8');
		expect(quelle.split('${NACH_DER_ANFECHTUNGSFRIST}').length - 1).toBe(4);
		expect(quelle).not.toMatch(/(vollziehen Sie ihn|vergeben Sie den Auftrag) erst nach Ablauf der (Anfechtungs)?[Ff]rist/);
	});

	it('nennt beim Einwand den Stillstand und den Fall, dass der Antrag die Bestimmung erreicht, vorn', () => {
		expect(EINWAND_VOLLZUG).toContain('(ZPO Art. 145 Abs. 1)');
		expect(EINWAND_VOLLZUG.indexOf('Erreicht der Antrag die Bestimmung')).toBeLessThan(
			EINWAND_VOLLZUG.indexOf('Die Frist beträgt einen Monat')
		);
	});
});

/**
 * Die Kurzform an den übrigen Stellen im Kern (K4, T2, 20.11.2026): Bis dahin sprachen sieben
 * Stellen nur von «nach Ablauf», ohne die Wochen danach (Pendenz «Wartezeit nach Ablauf der
 * Anfechtungsfrist», Codeprüfung 17.11.2026). Gezählt an der Quelle, weil drei der Sätze in
 * Funktionen von `auszaehlung.ts` und `reglement.ts` stehen, die nicht exportiert sind.
 *
 * **Seit der Fassung 2026-12-01 gegen deren Wortlaut** (K5 Gruppe 6, Nr 132): Die Karten
 * `k-grenzfall-nutzung` und `k-bewirtschaftung-waehlen-erweitert` tragen die Kurzform im Regelwerk; ohne
 * den Vergleich sagte der Kern das eingegangene Gesuch und die Karten nicht
 * (gemessen 24.11.2026).
 */
describe('Kurzform der Wartezeit an den übrigen Stellen im Kern', () => {
	// Seit der Fassung 2026-12-04 mit dem Ende nach gescheiterter Schlichtung (b2a, K5G6-L-8, B2A-F-2).
	// Seit der Fassung 2026-12-08 mit dem Weg über die Schlichtungsbehörde und dem Gericht bei der zweiten Nachfrage
	// (c3a, C3A-F-3-1); dazu der Vertrag mit der neuen (C3A-F-2-1).
	// Seit der Fassung 2026-12-10 mit der Vertretung in der Schlichtung bei der zweiten Nachfrage (c3b2, C3B2-F-2-1) und der
	// Klausel im Wahlbeschluss (C3B2-F-7-1).
	it('ist zeichengleich mit dem Wortlaut der Fassung 2026-12-10', () => {
		expect(WARTEZEIT_KURZ).toBe(WARTEN_DANACH);
		expect(WARTEZEIT_KURZ_WAHL).toBe(WARTEN_DANACH_WAHL);
		expect(VERTRAG_MIT_DER_NEUEN).toBe(VERTRAG);
	});

	it('nennt an beiden Kurzformen die Schlichtungsbehörde und bei der zweiten Nachfrage das Gericht (c3a)', () => {
		for (const k of [WARTEZEIT_KURZ, WARTEZEIT_KURZ_WAHL]) {
			expect(k).toContain('fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde; die für Miete ist es nicht.');
			// Seit c3b2 dazwischen die Vertretung in der Schlichtung (C3B2-F-2-1).
			expect(k).toContain('fragen Sie beim Gericht am Ort der Liegenschaft nach. Hat jemand anders die Gemeinschaft in der Schlichtung vertreten, etwa ein Anwalt, fragen Sie auch ihn. Ist nichts gekommen, vollziehen Sie.');
		}
	});

	it('sagt an beiden Kurzformen, was bei eingegangenem Gesuch gilt (Nr 132)', () => {
		for (const satz of [WARTEZEIT_KURZ, WARTEZEIT_KURZ_WAHL]) {
			expect(satz).toContain('Ist eine solche Mitteilung eingegangen, vollziehen Sie nur, was eilt, bis das Verfahren endgültig abgeschlossen ist.');
			// Mit dem Ende: drei Monate, Stillstand, einige Wochen danach (K5G6-L-8, B2A-F-2).
			expect(satz).toContain('Scheitert die Schlichtung, kann noch drei Monate lang geklagt werden, über die Gerichtsferien länger: an Ostern und Weihnachten je gut zwei Wochen, im Sommer gut einen Monat.');
			// Seit c3a mit der Stelle der zweiten Nachfrage (C3A-F-3-1).
			// Seit c3b2 dahinter, wer die Gemeinschaft in der Schlichtung vertreten hat (C3B2-F-2-1; Runde 1, C3B2-L-11).
			expect(satz).toMatch(/Einige Wochen nach Ablauf dieser Zeit fragen Sie die .*erneut, .*ob Post des Gerichts gekommen ist\. Antwortet eine nicht oder nicht sicher, fragen Sie beim Gericht am Ort der Liegenschaft nach\. Hat jemand anders die Gemeinschaft in der Schlichtung vertreten, etwa ein Anwalt, fragen Sie auch ihn\. Ist nichts gekommen, vollziehen Sie\.$/);
			// Runde 1 (B2A-R1-L-1): zuerst die Nachfrage und was gilt, wenn nichts gekommen ist.
			// Seit c3a, Runde 1, geteilt (C3A-L-20).
			expect(satz.startsWith('Warten Sie danach noch einige Wochen. Fragen Sie dann')).toBe(true);
			expect(satz).toContain('Ist nichts gekommen, vollziehen Sie. Ist eine solche Mitteilung eingegangen');
			expect(satz).not.toMatch(/fragen Sie (die Bewirtschaftung )?weiter/);
			expect(satz).not.toMatch(/Wer schweigt/);
			for (const s of satz.split(/(?<=[.!?])\s+/)) expect(s.length).toBeLessThanOrEqual(180);
		}
		// An der Wahl beide fragen, weil Behörden der bisherigen auch nach dem Wechsel zustellen dürfen (B2A-F-3-3).
		expect(WARTEZEIT_KURZ_WAHL).toContain('Zugestellt wird ihr, solange sie im Amt ist, und oft auch danach; ist die neue schon im Amt, fragen Sie auch diese.');
		expect(WARTEZEIT_KURZ_WAHL).toContain('Antwortet eine nicht oder nicht sicher, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle');
		expect(WARTEZEIT_KURZ).toContain('Fragen Sie dann die Bewirtschaftung, nach einem Wechsel auch die bisherige, ob Post der Schlichtungsbehörde oder des Gerichts gekommen ist.');
	});

	it.each([
		// Hinter dem Fristbeginn mit «nach Ablauf der Frist» statt «danach» (Codeprüfung K5 G6, N10).
		['VON_HAND_EINWAND_HIER_NICHT', VON_HAND_EINWAND_HIER_NICHT, nachAblaufDerFrist(WARTEZEIT_KURZ)],
		// Seit c3a hinter dem Vertrag mit «nach Ablauf der Frist für alle» (C3A-R2-L-1).
		['L4, Folge der milderen Wahl', lesartVon('L4')?.folgeMilderWahl ?? '', nachAblaufFuerAlle(WARTEZEIT_KURZ_WAHL, 'der Frist')],
		['L6, nach der Annahme', lesartVon('L6')?.nachAnnahme ?? '', WARTEZEIT_KURZ]
	])('%s trägt die Kurzform', (_, satz, kurz) => {
		expect(satz).toContain(kurz);
	});

	it('schreibt hinter dem Fristbeginn aus, wonach gewartet wird (N10)', () => {
		expect(VON_HAND_EINWAND_HIER_NICHT).toContain('erhalten haben. Warten Sie nach Ablauf der Frist noch einige Wochen');
		expect(VON_HAND_EINWAND_HIER_NICHT).not.toContain('erhalten haben. Warten Sie danach');
		expect(nachAblaufDerFrist(WARTEZEIT_KURZ_WAHL).startsWith('Warten Sie nach Ablauf der Frist noch einige Wochen. Fragen Sie dann die bisherige')).toBe(true);
	});

	it('steht im Mustersatz für das Protokoll beim nicht feststehenden Einwand', () => {
		// Ohne den Satz für die Leitung dahinter, der die lange Form trägt.
		const muster = VON_HAND_EINWAND_NICHT_FEST.slice(0, VON_HAND_EINWAND_NICHT_FEST.indexOf(EINWAND_VOLLZUG));
		// Seit Schritt 7 (S4-2) in zwei Sätzen, der erste hatte 250 Zeichen.
		expect(muster).toContain('abgelaufen ist. Dazu muss auch einige Wochen danach keine Mitteilung der Schlichtungsbehörde');
		expect(muster).toContain('Ein Gesuch vom letzten Tag der Frist wahrt sie und wird erst später zugestellt.');
	});

	it('steht in der Auswertung dreimal und am Kasten älterer Fassungen einmal', () => {
		const auszaehlung = readFileSync('src/lib/domain/auszaehlung.ts', 'utf-8');
		const reglement = readFileSync('src/lib/domain/reglement.ts', 'utf-8');
		// Zwei der drei seit K5 Gruppe 6 mit der Form für die Wahl der Bewirtschaftung (K4-F-8).
		// Seit c3a gehen zwei über `kurzformNachDerAuszaehlung` (Ergebnisse vor 2026-12-08, an der Wahl mit dem Vertrag;
		// C3A-F-2-1); ab 2026-12-08 über `eiligesZuerst`.
		expect(auszaehlung.split('${WARTEZEIT_KURZ}').length - 1).toBe(1);
		expect(auszaehlung.split('${kurzformNachDerAuszaehlung(r)}').length - 1).toBe(1);
		// Die dritte hinter dem Fristbeginn, mit «nach Ablauf der Frist» (N10).
		expect(auszaehlung.split('${kurzformNachDerAuszaehlung(r, nachAblaufDerFrist)}').length - 1).toBe(1);
		// Am Kasten älterer Fassungen seit b2b mit dem Fristbeginn davor und «nach Ablauf der Frist» (B2A-R2-F-1).
		expect(reglement.split('${WARTEZEIT_KURZ}').length - 1).toBe(0);
		expect(
			reglement.split(
				"'Für Abwesende ohne Vertretung beginnt sie in der Regel erst, wenn sie das Protokoll erhalten haben. ' +\n\t\t\t\t\tnachAblaufDerFrist(WARTEZEIT_KURZ)"
			).length - 1
		).toBe(1);
		expect(auszaehlung).not.toMatch(/ohne Anfechtung ' \+\s*'abgelaufen|Fristen ohne Anfechtung abgelaufen/);
	});
});

/**
 * Das Regelwerk selbst (Fach K6VP-R2-F-1): «Setzen Sie ihn dann erst nach Ablauf der Frist um» stand in einer Fassung,
 * ohne dass etwas rot wurde, weil der Wächter oben nur `reglement.ts` liest. Gelesen werden die geltende Fassung, die
 * exportierten Texte der Lesarten und des Entscheidbaums und der Website-Text (S4-3); ältere Fassungen sind
 * eingefroren, und Sätze, die eine Funktion erst zusammensetzt, sieht er nicht. Ein fremdes «einige Wochen» nach dem
 * Rat deckt ihn nicht: «Einige Wochen danach fragen Sie» zählt nur am Satz gleich nach dem Rat (S6-5, 02.12.2026). Als Rat zählen
 * «erst», «frühestens», «nicht vor», «sobald», «warten Sie» und jede Aufforderung in der Sie-Form, mit dem Ende der Frist im
 * selben Teilsatz (bis zum Strichpunkt); «erst dann steht fest» ist kein Rat (S6-5, an der Ausschlussklage). Andere Wendungen
 * nicht. Jeder Zweig der Muster hat eine eigene Probe (S6-10, unten).
 */
describe('Die bekannten Wendungen raten nicht, gleich nach Ablauf der Frist zu handeln', () => {
	const RAT = /\b(?:erst(?! dann steht\b)|frühestens|nicht vor|sobald)\b|\b[a-zäöüß]+(?:en|ern|eln) Sie\b/i;
	/** Die Wochen am Rat selbst; die späteren («einige Wochen danach keine Post des Gerichts») sind ein anderer Schritt (Codeprüfung Schritt 4, M1). */
	const WARTEN =
		/(?:Warten Sie (?:danach|nach Ablauf (?:der|dieser) Frist(?:en)?(?: für alle)?) noch|abgelaufen (?:ist|sind) und|\berst) einige Wochen/;
	/** Die Wochen im Satz gleich nach dem Rat («Warten Sie dann, bis die Frist abgelaufen ist. Einige Wochen danach fragen Sie …»). */
	const GLEICH_DANACH = /^Einige Wochen danach fragen Sie\b/;
	/** Das Ende der Frist, nicht die Zeit davor («vor Ablauf der Frist») und nicht die Frist der Klage. */
	const FRISTENDE =
		/(?<!\bvor )\bAblauf (?:[\wäöü]+ ){0,3}(?:Anfechtungsf|F)rist\b(?! für die Klage)|\bFristablauf\b|\b(?:Anfechtungsf|F)rist(?:en)?\b.*\b(?:abgelaufen|verstrichen|vorbei)\b/;
	/** Im selben Satz ein fremdes «erst einige Wochen» deckt den Rat nicht: Es steht vor dem Ende der Frist. */
	const FREMD = /\berst einige Wochen\b(?! nach Ablauf)(?=.*(?:Ablauf|abgelaufen|verstrichen|vorbei))/;

	/** Ob ein Satz rät, nach dem Ende der Frist zu handeln: Rat und Fristende im selben Teilsatz. */
	const gibtRat = (s: string) => s.split(/;\s*/).some((t) => RAT.test(t) && FRISTENDE.test(t));

	/** Die Sätze eines Textes, die einen solchen Rat geben, ohne dass er oder der Text danach die Wochen nennt. */
	function ohneWartezeit(text: string): string[] {
		const saetze = text.split(/(?<=[.!?])\s+/);
		return saetze.filter(
			(s, i) =>
				gibtRat(s) &&
				!GLEICH_DANACH.test(saetze[i + 1] ?? '') &&
				!WARTEN.test([s.replace(FREMD, ''), ...saetze.slice(i + 1).map((t) => t.replace(/\berst einige Wochen(?! nach Ablauf)/g, ''))].join(' '))
		);
	}

	/** Der Text ohne die Wochen am ersten Rat, in beiden Formen. */
	const ohneWochen = (t: string) =>
		t.replace(WARTEN, (m) => m.replace('einige Wochen', '')).replace(/(?<=[.!?]\s)Einige Wochen danach fragen Sie/, 'Danach fragen Sie');

	/** Jeder Text unter einem Wert, mit dem Pfad (Knoten nach Kennung). */
	function texte(wert: unknown, pfad = ''): [string, string][] {
		if (typeof wert === 'string') return [[pfad, wert]];
		if (wert === null || typeof wert !== 'object') return [];
		return Object.entries(wert).flatMap(([k, v]) =>
			texte(v, `${pfad}/${(v as { id?: string } | null)?.id ?? k}`)
		);
	}

	/**
	 * Bekannt und offen: leer seit Schritt 7 (Fassung 2026-12-19, Pendenz S4-1). Wer eine Stelle ergänzt, braucht dafür
	 * eine neue Fassung mit Laien- und Fachprüfung; eine Zeile hier ist eine Ausnahme mit Grund, eine überflüssige ist rot.
	 */
	const OFFEN: string[] = [];

	/** Die Texte, die der Kern und die Website ausserhalb der Fassung zeigen (S4-3). */
	function texteDesKerns(): [string, string][] {
		return [
			...texte(lesarten, 'lesarten'),
			...texte(entscheidbaum, 'entscheidbaum'),
			['website/JE_EINHEIT_OHNE_WEG_WEBSITE', JE_EINHEIT_OHNE_WEG_WEBSITE]
		];
	}

	/** Ebenso offen im Kern: leer seit Schritt 7 (Pendenz S6-1; Kerntexte, gelten für alle Fassungen). */
	const OFFEN_IM_KERN: string[] = [];

	it('nennt an jeder Stelle einige Wochen danach, ausser an den offenen', () => {
		const { freigabevermerk: _, ...inhalt } = holeRegelwerk() as unknown as Record<string, unknown>;
		const alle = texte(inhalt);
		const gefunden = alle.flatMap(([pfad, text]) => ohneWartezeit(text).map((s) => `${pfad}: ${s}`));
		expect([...new Set(gefunden)].sort()).toEqual([...OFFEN].sort());
		// Ein Lauf, der die Stellen nicht mehr findet, wäre grün ohne Prüfung; gemessen sind es am 01.12.2026 siebzehn weitere.
		const mitWartezeit = alle.filter(([, t]) =>
			t.split(/(?<=[.!?])\s+/).some(gibtRat) && ohneWartezeit(t).length === 0
		);
		expect(mitWartezeit.length).toBeGreaterThanOrEqual(15);
		// Und der Wächter beisst an jeder: Ohne die Wochen am Rat darf keine spätere Stelle im selben Text genügen.
		for (const [pfad, t] of mitWartezeit) expect(ohneWartezeit(ohneWochen(t)), pfad).not.toEqual([]);
	});

	it('gilt auch für Lesarten, Entscheidbaum und Website-Text', () => {
		const alle = texteDesKerns();
		expect(alle.length).toBeGreaterThan(300);
		const gefunden = alle.flatMap(([pfad, text]) => ohneWartezeit(text).map((s) => `${pfad}: ${s}`));
		expect([...new Set(gefunden)].sort()).toEqual([...OFFEN_IM_KERN].sort());
		// Der Website-Text muss auffallen, wenn ihm die Wochen fehlen.
		expect(ohneWartezeit(JE_EINHEIT_OHNE_WEG_WEBSITE.replace('Warten Sie danach noch einige Wochen', 'Warten Sie danach'))).not.toEqual([]);
	});

	it.each([
		'Setzen Sie ihn nach Ablauf der Frist um.',
		'Sobald die Frist abgelaufen ist, vergeben Sie die Arbeiten.',
		'Vollziehen Sie ihn erst, wenn die Frist verstrichen ist.',
		'Führen Sie ihn aus, wenn die Frist vorbei ist.',
		'Warten Sie, bis die Frist abgelaufen ist.',
		'Handeln Sie erst nach Fristablauf.',
		'Setzen Sie ihn um, wenn die Frist abgelaufen ist. Die Antwort des Gerichts kommt oft erst einige Wochen später.',
		'Setzen Sie ihn nach Ablauf der Frist um. Ein Urteil kommt erst einige Wochen nach der Klage.',
		'Die Antwort kommt erst einige Wochen später; setzen Sie ihn um, wenn die Frist abgelaufen ist.',
		// S6-5: Ein späteres «Einige Wochen danach fragen Sie» gehört zu einem anderen Schritt und deckt den Rat nicht.
		'Setzen Sie ihn nach Ablauf der Frist um. Scheitert die Schlichtung, kann drei Monate lang geklagt werden. Einige Wochen danach fragen Sie das Gericht.'
	])('erkennt «%s» (Pendenz S4-3)', (satz) => {
		expect(ohneWartezeit(satz)).toEqual([satz.split(/(?<=[.!?])\s+/)[0]]);
	});

	it.each([
		'Schreiben Sie darauf eine Frist, so steht vor Ablauf der Anfechtungsfrist fest, ob er angenommen ist.',
		'Liegt die Versammlung nach Ablauf der Frist für die Klage, nennen Sie auch die Genehmigung.',
		// S6-5: Wie an der Ausschlussklage; der Rat steht vor dem Strichpunkt, das Fristende dahinter, und «erst dann steht fest» rät nichts.
		'Stellen Sie das Protokoll rasch allen zu; erst dann steht fest, wann die Frist für alle abgelaufen ist.',
		'Erst dann steht fest, wann die Frist für alle abgelaufen ist.',
		// Die Wochen im Satz gleich nach dem Rat, wie im abwägenden Rat von L13.
		'Warten Sie dann, bis die Frist für alle abgelaufen ist. Einige Wochen danach fragen Sie die Bewirtschaftung.'
	])('lässt «%s» in Ruhe', (satz) => {
		expect(ohneWartezeit(satz)).toEqual([]);
	});

	it('erkennt den Satz aus Runde 1 und lässt ihn mit der Wartezeit durch', () => {
		const satz = 'Setzen Sie ihn dann erst nach Ablauf der Frist um.';
		expect(ohneWartezeit(`Wer nicht zugestimmt hat, kann ihn anfechten. ${satz}`)).toEqual([satz]);
		expect(ohneWartezeit(`${satz} Warten Sie danach noch einige Wochen.`)).toEqual([]);
		expect(ohneWartezeit('Die Klage ist einige Wochen offen. Führen Sie ihn erst aus, wenn die Frist für alle abgelaufen ist.')).toHaveLength(1);
		// Der geltende Text ohne die Wochen am Rat, mit denen nach der Schlichtung: Das muss auffallen.
		const ohne = JE_EINHEIT_OHNE_WEG.replace(' und einige Wochen danach keine Post der Schlichtungsbehörde gekommen ist', '');
		expect(ohne).not.toBe(JE_EINHEIT_OHNE_WEG);
		expect(ohne).toContain('einige Wochen danach keine Post des Gerichts');
		expect(ohneWartezeit(JE_EINHEIT_OHNE_WEG)).toEqual([]);
		expect(ohneWartezeit(ohne)).toHaveLength(1);
		expect(ohneWartezeit('Sie findet nicht vor Ablauf der Einladungsfrist statt.')).toEqual([]);
	});

	/** S6-10: Jeder Zweig der vier Muster hat eine Probe, die ohne ihn anders ausfiele (`zweige.ts`). */
	const PROBEN: [string, RegExp, [string, boolean][]][] = [
		[
			'RAT',
			RAT,
			[
				['Das gilt erst später.', true],
				['frühestens dann', true],
				['nicht vor dem Ende', true],
				['sobald es geht', true],
				['Setzen Sie ihn um.', true],
				['Ändern Sie ihn.', true],
				['Handeln Sie.', true],
				['Erst dann steht fest, wann.', false],
				['Die Frist läuft.', false]
			]
		],
		[
			'WARTEN',
			WARTEN,
			[
				['Warten Sie danach noch einige Wochen.', true],
				['Warten Sie nach Ablauf der Frist noch einige Wochen.', true],
				['Warten Sie nach Ablauf dieser Fristen für alle noch einige Wochen.', true],
				['wenn die Frist abgelaufen ist und einige Wochen danach nichts kam', true],
				['wenn die Fristen abgelaufen sind und einige Wochen danach nichts kam', true],
				['Handeln Sie erst einige Wochen danach.', true],
				['Einige Wochen danach fragen Sie.', false]
			]
		],
		[
			'FRISTENDE',
			FRISTENDE,
			[
				['nach Ablauf der Frist', true],
				['nach Ablauf der Anfechtungsfrist', true],
				['nach Fristablauf', true],
				['wenn die Frist abgelaufen ist', true],
				['wenn die Anfechtungsfrist abgelaufen ist', true],
				['wenn die Frist verstrichen ist', true],
				['wenn die Frist vorbei ist', true],
				['vor Ablauf der Frist', false],
				['nach Ablauf der Frist für die Klage', false]
			]
		],
		[
			'FREMD',
			FREMD,
			[
				['Sie kommt erst einige Wochen später, nach Ablauf der Frist.', true],
				['Sie kommt erst einige Wochen später, wenn die Frist abgelaufen ist.', true],
				['Sie kommt erst einige Wochen später, wenn die Frist verstrichen ist.', true],
				['Sie kommt erst einige Wochen später, wenn die Frist vorbei ist.', true],
				['Handeln Sie erst einige Wochen nach Ablauf der Frist.', false]
			]
		]
	];

	it.each(PROBEN)('%s trifft, was es soll, und hat für jeden Zweig eine Probe', (_, muster, proben) => {
		for (const [probe, erwartet] of proben) expect(muster.test(probe), probe).toBe(erwartet);
		expect(ungepruefteZweige([muster], proben.map(([p]) => p))).toEqual([]);
	});

	it('nimmt die Wochen im nächsten Satz nur gleich nach dem Rat', () => {
		expect(GLEICH_DANACH.test('Einige Wochen danach fragen Sie die Bewirtschaftung.')).toBe(true);
		expect(GLEICH_DANACH.test('Danach fragen Sie. Einige Wochen danach fragen Sie die Bewirtschaftung.')).toBe(false);
	});
});
