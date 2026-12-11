/**
 * Fassung 2026-11-28 (Auftrag D): An den Antworten steht nur, was beim Wählen hilft. Hier die Proben,
 * dass kein Mehr sich ändert, dass jeder Satz der bisherigen Hilfen eine Stelle in der neuen Fassung hat
 * (an der Antwort, an einer Frage oder an der Karte), dass keine geänderte Hilfe länger als 300 Zeichen ist
 * und dass die Rücknahme dieselben Ziele erreicht wie die geprüften Sätze der Fassung 2026-11-26.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Ergebnisknoten, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { teileHilfe } from '#lib/domain/hilfetext.js';
import {
	ANTWORT_HILFEN,
	FRAGE_RUECKNAHME,
	RUECKNAHME_ANTWORT,
	RUECKNAHME_FRAGE,
	RUECKNAHME_IN_VOTUM,
	RUECKNAHME_IN_VOTUM_VORHER,
	ERSETZUNGEN
} from '#lib/rules/quorum-2026-11-28.js';

const NEU = holeRegelwerk('2026-11-28');
const VOR = holeRegelwerk('2026-11-27');
const saetze = (t: string) => t.split(/(?<=[.»])\s+(?=[A-ZÄÖÜ«])/);
const antwort = (rw: Regelwerk, id: string) => rw.fragen.flatMap((f) => f.antworten).find((a) => a.id === id)!;
const frage = (rw: Regelwerk, id: string) => rw.fragen.find((f) => f.id === id)!;
const knoten = (rw: Regelwerk, id: string): Ergebnisknoten => rw.knoten.find((k) => k.id === id)!;
/**
 * Ein Knoten der Vorfassung nach der Ersetzung dieser Fassung (der Hinweis zur Rücknahme an den Wahlkarten).
 * Nur `ERSETZUNGEN` dieser Fassung, nicht `nachDieserFassung`: Die Ersetzungen der Vorfassungen sind in der
 * Vorfassung schon enthalten und nicht idempotent.
 */
const ersetzt = (id: string): Ergebnisknoten =>
	JSON.parse(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(knoten(VOR, id))));

/**
 * Wo eine Stelle in der neuen Fassung liegt: `antwort:<id>` (Text und Hilfe), `frage:<id>` (Text und
 * Hilfe), `karte:<id>` (Begründung, Rechtsgrundlage, Beispiele, Hinweise).
 */
function stelle(ort: string): string {
	const [art, id] = ort.split(':');
	if (art === 'antwort') {
		const a = antwort(NEU, id);
		return `${a.text} ${a.hilfe ?? ''}`;
	}
	if (art === 'frage') {
		const f = frage(NEU, id);
		return `${f.text} ${f.hilfe ?? ''}`;
	}
	const k = knoten(NEU, id);
	return [k.begruendung, k.rechtsgrundlage, ...(k.beispiele ?? []), ...(k.hinweise ?? [])].join(' ');
}

/**
 * Je Antwort und je Satz der bisherigen Hilfe (in dieser Reihenfolge): wo er jetzt steht und woran man es
 * sieht. Ein Satz kann an mehreren Stellen belegt sein; Belege sind wörtliche Ausschnitte der neuen Stelle.
 */
type Beleg = readonly [ort: string, ausschnitt: string];
const VERBLEIB: Readonly<Record<string, readonly (readonly Beleg[])[]>> = {
	'f4-1-verwendung': [
		[['frage:f4-1-verwendung-beschluss', 'Eine Heizungssanierung wird nicht dadurch einfacher, dass sie aus dem Fonds bezahlt wird.']],
		[
			['frage:f4-1-verwendung-beschluss', 'braucht zwei Beschlüsse, jeden mit seinem eigenen Mehr'],
			['frage:f4-1-verwendung-beschluss', 'Kündigen Sie beide in der Einladung an.']
		],
		[['antwort:f4-1-verwendung', 'Die nächste Frage führt zu beiden Beschlüssen']]
	],
	'f3-1-vorkaufsrecht': [
		[
			['antwort:f3-1-vorkaufsrecht', 'und nicht «Reglement, gewöhnliche Bestimmung», auch wenn das Recht im Reglement steht'],
			['karte:k-vorkaufsrecht', 'Ändern und Aufheben verlangen deshalb die Zustimmung aller'],
			['karte:k-vorkaufsrecht', 'das Mehr der Reglementsänderung genügt nicht']
		]
	],
	'f8-1-einsprache': [
		[['antwort:f8-1-einsprache', 'Nur möglich, wenn das Einspracherecht im Begründungsakt']],
		[
			['antwort:f8-1-einsprache', 'im Begründungsakt beim Grundbuchamt'],
			['antwort:f8-1-einsprache', 'etwa mit ihrer Unterschrift unter das Reglement'],
			['antwort:f8-1-einsprache', 'ein mit Mehrheit beschlossenes genügt nicht']
		],
		[['karte:k-einsprache', 'wirkt das Einspracherecht nur, wenn es im Grundbuch vorgemerkt ist (Grundbuchauszug).']],
		[['karte:k-einsprache', 'Sonst bleibt der Vertrag gültig; erheben Sie die Einsprache trotzdem fristgerecht.']],
		[['karte:k-einsprache', 'Hält sich der Eigentümer nicht daran, bleibt Schadenersatz.']],
		[['karte:k-einsprache', 'auch das Ausschlussverfahren (Rz. 181 f. und 195 ad Art. 712c).']],
		[['antwort:f8-1-einsprache', 'Es einführen oder aufheben: «Grundstück und Grundordnung».']]
	],
	'f2-1-uebertragung-statt': [
		[['frage:f2-1-uebertragung', 'Das Gesetz behält der Versammlung vor, wer die Bewirtschaftung ist']],
		[['frage:f2-1-uebertragung', 'Ebenso, ob Budget, Jahresrechnung und Kostenverteilung gelten']],
		[['antwort:f2-1-uebertragung-statt', 'Vorbereiten und vorschlagen ist noch kein letztes Wort.']],
		[
			['karte:k-uebertragung-statt-versammlung', 'Der Ausschuss legt das Pflichtenheft der Bewirtschaftung fest'],
			['karte:k-uebertragung-statt-versammlung', 'Der Ausschuss genehmigt die Jahresrechnung abschliessend']
		],
		[['frage:f2-1-uebertragung', 'Wichtigere Verwaltungshandlungen wie Miet- oder Pachtverträge']],
		[['frage:f2-1-uebertragung', 'Das gilt auch mit Zustimmung aller']],
		[['antwort:f2-1-uebertragung-statt', 'Was nur Ihr Reglement der Versammlung zuweist']],
		[['antwort:f2-1-uebertragung-statt', 'ändern lässt es sich nur mit einer Änderung des Reglements']]
	],
	'f2-1-uebertragung-gewoehnlich': [
		[['antwort:f2-1-uebertragung-gewoehnlich', 'gemessen am Wert der Liegenschaft eher unbedeutend']],
		[
			['antwort:f2-1-uebertragung-gewoehnlich', 'grössere sind bauliche Massnahmen und bleiben bei der Versammlung'],
			['frage:f2-1-uebertragung', 'Über bauliche Massnahmen und das Reglement beschliesst sie immer selbst.']
		],
		[['karte:k-zustaendigkeit-gewoehnlich', 'trifft die Bewirtschaftung nach Gesetz selbst (ZGB Art. 712s Abs. 1).']],
		[['antwort:f2-1-uebertragung-gewoehnlich', 'Regelt Ihr Reglement, wer solche Aufträge vergibt']],
		[
			['antwort:f2-1-uebertragung-gewoehnlich', 'wählen Sie unter «Reglement oder Hausordnung ändern» die gewöhnliche Bestimmung'],
			['antwort:f3-1-quoren', 'Für eine Klausel, die nur sagt, wer alltägliche Aufträge vergibt, wählen Sie die gewöhnliche Bestimmung']
		],
		[['frage:f2-1-uebertragung', 'Wichtigere Verwaltungshandlungen wie Miet- oder Pachtverträge']],
		[['frage:f2-1-uebertragung', 'Das gilt auch mit Zustimmung aller']]
	],
	'f2-1-statt-gewoehnlich': [
		[['antwort:f2-1-statt-gewoehnlich', 'gemessen am Wert der Liegenschaft eher unbedeutend']],
		[
			['antwort:f2-1-statt-gewoehnlich', 'grössere sind bauliche Massnahmen und bleiben bei der Versammlung'],
			['frage:f2-1-statt', 'Bauliche Massnahmen und das Reglement lassen sich gar nicht übertragen']
		],
		[['karte:k-zustaendigkeit-gewoehnlich', 'trifft die Bewirtschaftung nach Gesetz selbst (ZGB Art. 712s Abs. 1).']],
		[['antwort:f2-1-statt-gewoehnlich', 'Regelt Ihr Reglement, wer solche Aufträge vergibt']],
		[
			['antwort:f2-1-statt-gewoehnlich', 'wählen Sie unter «Reglement oder Hausordnung ändern» die gewöhnliche Bestimmung'],
			['antwort:f3-1-quoren', 'Für eine Klausel, die nur sagt, wer alltägliche Aufträge vergibt, wählen Sie die gewöhnliche Bestimmung']
		]
	],
	'f2-1-uebertragung-anderes': [
		[['antwort:f2-1-uebertragung-anderes', 'Etwa die Versammlung einberufen, die Hausordnung entwerfen']],
		[['frage:f2-1-uebertragung', 'Wichtigere Verwaltungshandlungen wie Miet- oder Pachtverträge']],
		[['frage:f2-1-uebertragung', 'Das gilt auch mit Zustimmung aller']],
		[['frage:f2-1-uebertragung', 'Miet- oder Pachtverträge kann die Versammlung der Bewirtschaftung übertragen']],
		[['frage:f2-1-uebertragung', 'Über bauliche Massnahmen und das Reglement beschliesst sie immer selbst.']],
		[
			['antwort:f2-1-uebertragung-anderes', 'Den Hauswart stellt sicher die Versammlung an oder, mit erweiterten Kompetenzen, die Bewirtschaftung; ob ein Ausschuss es darf, ist nicht geklärt.'],
			['karte:k-uebertragung-beschluss', 'Ob ein Ausschuss den Hauswart selbst anstellen darf, ist nicht geklärt.']
		],
		[['karte:k-uebertragung-beschluss', 'Wichtigere Verwaltungshandlungen lassen sich nicht abtreten (SVIT-Kommentar Rz. 115 ad Art. 712m).']],
		[['karte:k-uebertragung-beschluss', 'Ohne Verwalter kann ein Ausschuss aber dessen Aufgaben übernehmen (Rz. 72 ad Art. 712m).']],
		[['karte:k-uebertragung-beschluss', 'Sicher ist die Anstellung durch die Versammlung']],
		[['karte:k-uebertragung-beschluss', 'Die Anstellung kann auch im Vertrag mit der Bewirtschaftung stehen (Rz. 79 ad Art. 712s).']],
		[['karte:k-uebertragung-beschluss', 'Das geht über ihr ordentliches Pflichtenheft hinaus']],
		[['karte:k-uebertragung-beschluss', 'Dem Ausschuss können Sie die Vorbereitung übertragen']]
	],
	'f2-1-uebertragung-beraten': [
		[['karte:k-organ-waehlen', 'Beraten, prüfen und berichten nennt das Gesetz für den Ausschuss (ZGB Art. 712m Abs. 1 Ziff. 3).'], ['karte:k-organ-waehlen', 'Die Aufsicht kann die Versammlung ihm ebenfalls übertragen (SVIT-Kommentar Rz. 59 ad Art. 712m).']],
		[['antwort:f2-1-uebertragung-beraten', 'folgt derselben Regel wie die Wahl des Ausschusses']]
	],
	'f1-4-keine-uebernahme': [
		[
			['karte:k-baulich-luxurioes', 'Fehlt eine davon, bleibt es bei der Einstimmigkeit'],
			['frage:f1-4', 'Alle drei müssen zutreffen und feststehen.']
		],
		[['karte:k-baulich-luxurioes', 'können Sie sie in den Antrag aufnehmen, auch die Übernahme der laufenden Kosten.']],
		[['antwort:f1-4-keine-uebernahme', 'Stehen die Zusagen im Antrag, über den abgestimmt wird, wählen Sie «Nein, und die übrigen übernehmen']],
		[['frage:f1-4', 'soweit ihn die Arbeiten vorübergehend beeinträchtigen']],
		[['antwort:f1-4-keine-uebernahme', 'genügt die Zusage, Ersatz zu leisten, soweit das geschieht']]
	],
	'f3-1-quoren': [
		[['antwort:f3-1-quoren', 'Wählen Sie diese Antwort, wenn die Bestimmung festlegt, welches Mehr gilt']],
		[
			['karte:k-reglement-quoren', 'Das geht nur mit der Zustimmung aller.'],
			['karte:k-reglement-quoren', 'ZGB Art. 712g Abs. 2']
		],
		[['antwort:f3-1-quoren', '(ZGB Art. 647a Abs. 2; SVIT-Kommentar Rz. 78 ad Art. 712g)']],
		[['antwort:f3-1-quoren', 'Für eine Klausel, die nur sagt, wer alltägliche Aufträge vergibt, wählen Sie die gewöhnliche Bestimmung']],
		[
			['antwort:f3-1-ruecknahme-mehrheit', 'die erst eine spätere Änderung mit Mehrheit neu ins Reglement brachte'],
			['antwort:f3-1-ruecknahme-mehrheit', '(SVIT-Kommentar Rz. 70 ad Art. 712s)']
		],
		[['frage:f3-1-ruecknahme-weg', 'Passt eine der ersten drei Antworten und verlangt Ihr Reglement für seine eigene Änderung Einstimmigkeit']],
		[
			['antwort:f3-1-ruecknahme-begruendung', 'die schon im Begründungsakt stand oder mit der Zustimmung aller ins Reglement kam'],
			['antwort:f3-1-ruecknahme-begruendung', 'der sichere Weg']
		],
		[
			['antwort:f3-1-ruecknahme-auftraege', 'Eine Klausel, die nur sagt, wer alltägliche Aufträge vergibt'],
			['antwort:f3-1-ruecknahme-auftraege', '(ZGB Art. 647a Abs. 2, 712g Abs. 3)']
		],
		[['antwort:f3-1-ruecknahme-auftraege', 'Auch wenn sie schon im Begründungsakt stand oder später erweitert wurde']],
		[['antwort:f3-1-ruecknahme-erweiterung', 'Nur eine spätere, mit Mehrheit beschlossene Erweiterung einer anderen Übertragung']],
		[['frage:f3-1-ruecknahme-weg', 'Eines gilt der Erweiterung, mit der dritten Antwort, eines dem Rest, mit der letzten.']],
		[['frage:f3-1-ruecknahme-weg', 'Begründungsakt heisst die Urkunde, mit der das Stockwerkeigentum errichtet wurde.'], ['frage:f3-1-ruecknahme-weg', 'Hat eine spätere Revision sie unverändert übernommen, gilt das weiter.']],
		[['frage:f3-1', 'Soll die Bewirtschaftung mehr Kompetenzen erhalten, gilt die Karte «Bewirtschaftung mit erweiterten Kompetenzen».']],
		[['frage:f3-1', 'kennt das Gesetz einen eigenen, einfacheren Weg: Sie finden ihn unter «Sonderfälle».']]
	],
	'f3-1-hausordnung': [
		[['antwort:f3-1-hausordnung', 'Nur wenn die Regel in einer eigenen Hausordnung steht oder stehen soll.']],
		[['antwort:f3-1-hausordnung', 'Steht sie im Reglement, wählen Sie «Reglement, gewöhnliche Bestimmung»']]
	]
};

describe('Fassung 2026-11-28', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('ändert kein Mehr, keine Lesart und kein Reglementsrecht', () => {
		const { fassung: _f1, freigabevermerk: v1, knoten: k1, fragen: _q1, ...neu } = NEU;
		const { fassung: _f2, freigabevermerk: v2, knoten: k2, fragen: _q2, ...vor } = VOR;
		expect(neu).toEqual(vor);
		expect(v1.startsWith(v2)).toBe(true);
		expect(k1.map((k) => k.id)).toEqual(k2.map((k) => k.id));
		for (const k of k1) {
			const { hinweise: _h1, begruendung: _b1, ...rest1 } = k;
			const { hinweise: _h2, begruendung: _b2, ...rest2 } = ersetzt(k.id);
			expect(rest1, k.id).toEqual(rest2);
		}
	});

	it('ersetzt den Hinweis zur Rücknahme an beiden Wahlkarten, sonst nichts an ihnen (Codeprüfung M2)', () => {
		for (const id of ['k-bewirtschaftung-waehlen', 'k-bewirtschaftung-waehlen-erweitert']) {
			expect(JSON.stringify(knoten(VOR, id))).toContain(RUECKNAHME_IN_VOTUM_VORHER);
			expect(knoten(NEU, id)).toEqual(ersetzt(id));
			expect(JSON.stringify(knoten(NEU, id))).not.toContain(RUECKNAHME_IN_VOTUM_VORHER);
			expect(knoten(NEU, id).hinweise![0]).toContain(RUECKNAHME_IN_VOTUM);
		}
		// Der Antworttext, auf den der Hinweis zeigt, gibt es.
		expect(RUECKNAHME_IN_VOTUM).toContain(`«${antwort(NEU, RUECKNAHME_ANTWORT).text.split(',')[0]}`);
	});

	it('ändert an den Karten nur die fünf genannten, und dort nur durch Hinzufügen', () => {
		const geaendert = NEU.knoten.filter((k) => JSON.stringify(k) !== JSON.stringify(ersetzt(k.id))).map((k) => k.id);
		expect(geaendert.sort()).toEqual(
			['k-baulich-luxurioes', 'k-einsprache', 'k-organ-waehlen', 'k-vorkaufsrecht', 'k-zustaendigkeit-gewoehnlich'].sort()
		);
		for (const id of geaendert) {
			const alt = ersetzt(id);
			const neu = knoten(NEU, id);
			expect(neu.begruendung.startsWith(alt.begruendung), id).toBe(true);
			// Jeder bisherige Hinweis bleibt, in derselben Reihenfolge.
			const rest = (neu.hinweise ?? []).filter((h) => (alt.hinweise ?? []).includes(h));
			expect(rest, id).toEqual(alt.hinweise ?? []);
			expect((neu.hinweise ?? []).length - (alt.hinweise ?? []).length, id).toBeLessThanOrEqual(1);
		}
	});

	it('gibt jedem Satz der bisherigen Hilfen eine Stelle in der neuen Fassung', () => {
		expect(Object.keys(VERBLEIB).sort()).toEqual(Object.keys(ANTWORT_HILFEN).sort());
		for (const [id, belege] of Object.entries(VERBLEIB)) {
			const alt = saetze(antwort(VOR, id).hilfe!);
			expect(alt.length, `${id}: Zahl der Sätze`).toBe(belege.length);
			belege.forEach((je, i) => {
				expect(je.length, `${id}, Satz ${i + 1}`).toBeGreaterThan(0);
				for (const [ort, ausschnitt] of je) expect(stelle(ort), `${id}, Satz ${i + 1}: «${alt[i]}»`).toContain(ausschnitt);
			});
		}
	});

	it('lässt keinen umgezogenen Satz an seiner Antwort stehen (ohne Doppel)', () => {
		/*
		 * Featureprüfung, Gegenprobe F: Ein Satz, der laut Bilanz nicht an der eigenen Antwort bleibt, darf dort
		 * auch nicht wörtlich stehen geblieben sein; die Satzbilanz allein sähe das nicht.
		 */
		for (const [id, belege] of Object.entries(VERBLEIB)) {
			const alt = saetze(antwort(VOR, id).hilfe!);
			const neu = antwort(NEU, id).hilfe ?? '';
			belege.forEach((je, i) => {
				if (je.some(([ort]) => ort === `antwort:${id}`)) return;
				expect(neu, `${id}, Satz ${i + 1} steht noch an der Antwort`).not.toContain(alt[i]);
			});
		}
	});

	it('hält jede geänderte und jede neue Antwort-Hilfe bei höchstens 300 Zeichen und zwei Sätzen', () => {
		// Featureprüfung: auch die neue Antwort an `f3-1`.
		const neue = [...Object.keys(ANTWORT_HILFEN), RUECKNAHME_ANTWORT, ...FRAGE_RUECKNAHME.antworten.map((a) => a.id)];
		for (const id of neue) {
			const h = antwort(NEU, id).hilfe ?? '';
			expect(h.length, id).toBeLessThanOrEqual(300);
			expect(saetze(h).length, id).toBeLessThanOrEqual(2);
		}
	});

	it('hält jede Antwort-Hilfe bei höchstens 300 Zeichen, ausser zwei reinen Wahlhilfen', () => {
		/*
		 * Produktentscheid 20.11.2026: Die Grenze gilt für Erläuterungen, die das Ergebnis erklären. Diese zwei
		 * sagen in jedem Satz, welche Antwort zu wählen ist: `f4-1-fonds-anpassbar` (Auftrag D, «Wahlhilfe,
		 * bleibt») und `f3-1-selbst` (nur in der Anwendung, die Website blendet sie aus; Lesart L6).
		 */
		const AUSNAHMEN = ['f3-1-selbst', 'f4-1-fonds-anpassbar'];
		const lang = NEU.fragen
			.flatMap((f) => f.antworten)
			.filter((a) => (a.hilfe ?? '').length > 300)
			.map((a) => a.id);
		expect(lang.sort()).toEqual(AUSNAHMEN);
	});

	it('führt den dreifachen Satz nur noch einmal, an der Frage', () => {
		const satz = 'lassen sich einem Ausschuss nicht übertragen';
		const an = frage(NEU, 'f2-1-uebertragung').antworten.filter((a) => a.hilfe?.includes(satz));
		expect(an).toEqual([]);
		expect(frage(NEU, 'f2-1-uebertragung').hilfe).toContain(satz);
		// Die Vorbehaltsliste wortgleich wie an `f2-1-statt`.
		const liste = saetze(frage(NEU, 'f2-1-statt').hilfe!).slice(0, 2).join(' ');
		expect(frage(NEU, 'f2-1-uebertragung').hilfe).toContain(liste);
	});

	it('führt die Rücknahme über die Folgefrage zu denselben Karten wie die geprüften Sätze', () => {
		const f31 = frage(NEU, 'f3-1').antworten.map((a) => a.id);
		expect(f31.indexOf(RUECKNAHME_ANTWORT)).toBe(f31.indexOf('f3-1-quoren') + 1);
		expect(antwort(NEU, RUECKNAHME_ANTWORT).ziel).toBe(RUECKNAHME_FRAGE);
		// Als Liste, nicht als Objekt (Codeprüfung N2): Die Hilfe zeigt auf Stellen («die letzte», «die dritte»).
		expect(frage(NEU, RUECKNAHME_FRAGE).antworten.map((a) => [a.id, a.ziel])).toEqual([
			['f3-1-ruecknahme-auftraege', 'k-reglement-normal'],
			['f3-1-ruecknahme-mehrheit', 'k-reglement-normal'],
			['f3-1-ruecknahme-erweiterung', 'k-reglement-normal'],
			['f3-1-ruecknahme-begruendung', 'k-reglement-quoren']
		]);
		// Die übrigen Antworten an f3-1 bleiben in Reihenfolge und Ziel.
		expect(frage(NEU, 'f3-1').antworten.filter((a) => a.id !== RUECKNAHME_ANTWORT).map((a) => [a.id, a.ziel])).toEqual(
			frage(VOR, 'f3-1').antworten.map((a) => [a.id, a.ziel])
		);
	});

	it('nennt an der Hausordnung die Einstimmigkeitsklausel (Pendenz «Hilfe an «Hausordnung»»)', () => {
		expect(antwort(NEU, 'f3-1-hausordnung').hilfe).toContain(
			'verlangt Ihr Reglement für seine eigene Änderung Einstimmigkeit, die Antwort dazu'
		);
		expect(frage(NEU, 'f3-1').antworten.some((a) => a.id === 'f3-1-selbst')).toBe(true);
	});

	it('stellt, was die Wahl kippen kann, vor «Mehr dazu» (Laienprüfung L-1, L-2, L-6; Fachprüfung F-1, F-2)', () => {
		const sichtbar = (id: string) => teileHilfe(frage(NEU, id).hilfe!).anfang;
		expect(sichtbar('f2-1-uebertragung')).toContain('lassen sich einem Ausschuss nicht übertragen');
		expect(sichtbar('f2-1-uebertragung')).toContain('ob und wogegen das Gebäude versichert wird');
		expect(sichtbar('f3-1')).toContain('Wollen Sie eine Übertragung an die Bewirtschaftung zurücknehmen');
		expect(sichtbar('f3-1')).toContain('nicht die gewöhnliche Bestimmung');
		expect(sichtbar('f3-1')).toContain('wo eine Hilfe hier sagt, Sie sollen die gewöhnliche Bestimmung wählen');
		// Runde 2, L2-6: auch der Weg «Ja, im Reglement», der an `f3-1` vorbeiführt.
		// Runde 3, F3-1 und L3-2: ganz sichtbar, an das Ja gebunden, mit dem Ziel.
		expect(sichtbar('f2-1-uebertragung-reglement')).toContain(
			'wählen Sie statt Ja die Antwort «Das Reglement verlangt …» unter «Reglement oder Hausordnung ändern».'
		);
		// Runde 2, F2-1: die letzte Antwort bleibt bei der Einstimmigkeitsklausel.
		expect(frage(NEU, RUECKNAHME_FRAGE).hilfe).not.toContain('keine der ersten drei Antworten hier. Wählen');
		expect(sichtbar(RUECKNAHME_FRAGE)).toContain('wählen Sie die letzte Antwort');
		expect(sichtbar(RUECKNAHME_FRAGE)).toContain('Passt eine der ersten drei Antworten und verlangt Ihr Reglement');
		expect(sichtbar(RUECKNAHME_FRAGE)).toContain('wählen Sie an der Frage davor «Das Reglement verlangt …».');
		// Die Antwort, auf die die Folgefrage verweist, gibt es an `f3-1` unter diesem Text.
		expect(frage(NEU, 'f3-1').antworten.find((a) => a.id === 'f3-1-selbst')!.text).toBe(
			'Das Reglement verlangt für seine eigene Änderung Einstimmigkeit'
		);
		// Codeprüfung N3: Die vierte Antwort verweist auf «Mehr dazu»; dort steht der Satz zu den zwei Traktanden.
		expect(antwort(NEU, 'f3-1-ruecknahme-begruendung').hilfe).toContain('unter «Mehr dazu»');
		expect(teileHilfe(frage(NEU, RUECKNAHME_FRAGE).hilfe!).mehr).toContain('legen Sie zwei Traktanden an');
		// Der Weg zur Rücknahme auch unter «Bewirtschaftung und Organe» (L-5), ohne andere Hilfe davor.
		expect(frage(VOR, 'f2-1').hilfe).toBeUndefined();
		expect(frage(NEU, 'f2-1').hilfe).toContain('die Antwort zur Rücknahme');
	});

	it('lässt die Vorfassung unangetastet', () => {
		expect(antwort(VOR, 'f3-1-quoren').hilfe!.length).toBeGreaterThan(1500);
		expect(VOR.fragen.some((f) => f.id === RUECKNAHME_FRAGE)).toBe(false);
	});
});
