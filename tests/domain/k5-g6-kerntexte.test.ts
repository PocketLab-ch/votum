/**
 * K5, Gruppe 6: die Sätze an der Wand, in der Auszählmappe und an der Prozessführung (Nr 53, 54, 157, 159) und
 * die vier Kern-Stellen aus K4 (Weisung, Frist, Fonds, Willensmangel). Je Probe der Satz, den die Fachfrage
 * vorgibt, und wo er fehlen müsste, damit sie ihn nicht mehr findet.
 *
 * Wortlaute: `quellen/pruefung/berichte/2026-11-23-votum-k5-g6-fachfrage-{b,c}-fach.md`; Prüfdatei
 * `quellen/pruefung/zu-pruefen-2026-11-24-votum-k5-g6.md` und `…-runde2.md` bis `…-runde4.md`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	EINWAND_WAND_SATZ,
	ergebnisInWorten,
	zaehleAus,
	type Auszaehlung,
	type Auszaehlungslage
} from '#lib/domain/auszaehlung.js';
import { EINWAND_MAPPENSATZ, stichentscheidMappensatz } from '#lib/domain/auszaehlmappe.js';
import { einwandBedingungen } from '#lib/domain/entscheidbaum.js';
import { FONDSREGEL_HAEKCHEN_ENTFERNT } from '#lib/domain/reglement.js';
import { VON_HAND_EINWAND_HIER_NICHT } from '#lib/domain/vonhand.js';
import { WARTEZEIT_KURZ, nachAblaufDerFrist } from '#lib/domain/wartezeit.js';
import { erfordernisAusKnoten, waehleErfordernis, type Erfordernis } from '#lib/domain/entscheidbaum.js';
import { holeRegelwerk } from '#lib/rules/index.js';
import type { Snapshot, Vote, VoteChoice } from '#lib/domain/types.js';

const RW = holeRegelwerk();

function snapshot(quoten: number[]): Snapshot {
	return {
		meetingId: 'v-1',
		takenAt: '2026-11-23T18:00:00.000Z',
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		headCountRuleSource: null,
		tieBreak: 'keiner',
		totalQuota: quoten.reduce((a, b) => a + b, 0),
		parties: quoten.map((quote, i) => ({
			partyId: `p${i + 1}`,
			displayName: `Partei ${i + 1}`,
			representativeName: null,
			isCommunity: false,
			units: [{ unitId: `p${i + 1}-u`, label: `Whg ${i + 1}`, kind: 'unit' as const, countsAsHead: true, quota: quote }]
		}))
	};
}

function stimmen(...wahlen: [string, VoteChoice][]): Vote[] {
	return wahlen.map(([p, choice]) => ({
		partyId: p,
		unitId: `${p}-u`,
		choice,
		castAt: '2026-11-23T19:10:00.000Z',
		recordedByChair: false
	}));
}

const EINFACH: Erfordernis = waehleErfordernis(RW, 'k-organ-waehlen').ergebnis!;

/** Vier Eigentümer; p1 bis p3 Ja, p4 Nein — drei von vier Köpfen, also angenommen. */
function saal(e: Erfordernis): Auszaehlungslage {
	return {
		momentaufnahme: snapshot([250, 250, 250, 250]),
		erfordernis: e,
		stimmen: stimmen(['p1', 'yes'], ['p2', 'yes'], ['p3', 'yes'], ['p4', 'no']),
		anwesende: ['p1', 'p2', 'p3', 'p4'],
		geheim: false
	};
}

describe('Nr 53: die Wand nennt den Grund «Eingewendete Bestimmung»', () => {
	const vonHand = (a: Auszaehlung, mitEinwand: boolean): Auszaehlung => ({
		...a,
		angenommen: false,
		vonHand: {
			erfassung: 'summen' as const,
			...(mitEinwand ? { einwand: { bestimmung: 'Reglement Art. 14', einfuehrung: 'Begründungsakt' } } : {})
		}
	});

	const WAND = { namentlich: false, anDerWand: true };

	it('sagt an der Wand am Ergebnis von Hand «Abgelehnt» und den Grund, wenn der Einwand der Grund ist', () => {
		const a = vonHand(zaehleAus(saal(EINFACH)), true);
		const satz = ergebnisInWorten(a, EINFACH, WAND);
		expect(satz).toContain('Abgelehnt.');
		expect(satz).toContain(EINWAND_WAND_SATZ);
		expect(EINWAND_WAND_SATZ).toContain('erreicht das Gesetz, aber nicht eine strengere Bestimmung des Reglements');
		expect(EINWAND_WAND_SATZ).not.toContain('Reglement Art. 14');
	});

	it('nennt den Grund nicht beim Notweg und nicht bei einem gewöhnlichen Ergebnis', () => {
		expect(ergebnisInWorten(vonHand(zaehleAus(saal(EINFACH)), false), EINFACH, WAND)).not.toContain(EINWAND_WAND_SATZ);
		expect(ergebnisInWorten(zaehleAus(saal(EINFACH)), EINFACH, WAND)).not.toContain(EINWAND_WAND_SATZ);
	});

	it('nennt ihn nur an der Wand, nicht in Auswertung und Protokoll (Codeprüfung K5 G6, M1)', () => {
		const a = vonHand(zaehleAus(saal(EINFACH)), true);
		expect(ergebnisInWorten(a, EINFACH)).not.toContain(EINWAND_WAND_SATZ);
		expect(ergebnisInWorten(a, EINFACH, { namentlich: false })).not.toContain(EINWAND_WAND_SATZ);
		const quelle = readFileSync('src/lib/server/versammlungsstand.ts', 'utf-8');
		expect(quelle).toContain('satz: ergebnisInWorten(e.auszaehlung, massgebend.erfordernis, { namentlich: false, anDerWand: true }),');
		for (const datei of ['src/lib/server/auswertung.ts', 'src/lib/server/gemeinsamesprotokoll.ts', 'src/lib/server/protokoll.ts'])
			expect(readFileSync(datei, 'utf-8'), datei).not.toContain('anDerWand');
	});
});

describe('Nr 54: die Bedingung sagt «klar» einmal', () => {
	it.each(['geschaeft', 'erweiterung'] as const)('Gegenstand %s ohne doppeltes «klar», im Massstab der Quelle', (g) => {
		const [erstens] = einwandBedingungen(g);
		expect(erstens.match(/klar/g) ?? []).toHaveLength(1);
		// «eindeutig», nicht «ausdrücklich»; «legt klar fest», nicht «nennt» (K5G6-F-2, BGE 144 III 510 E. 2.2.4).
		expect(erstens).toMatch(/eindeutig/);
		expect(erstens).toMatch(/legt klar fest, wie gezählt wird\.$/);
		expect(erstens).not.toMatch(/ausdrücklich|nennt die Zählweise/);
	});
});

describe('Nr 157: die Mappe rät, Einwände gegen Mehr oder Zählung festzuhalten', () => {
	it('nennt den Rat und nicht die Folge des Schweigens', () => {
		expect(EINWAND_MAPPENSATZ).toBe(
			'Wendet jemand etwas gegen das Mehr oder die Zählung ein, prüfen Sie es gleich im Saal nach. Halten Sie den Einwand mit Name und Uhrzeit im Protokoll fest, auch wenn das Ergebnis bleibt.'
		);
		expect(EINWAND_MAPPENSATZ).not.toContain('schweigt');
		expect(EINWAND_MAPPENSATZ).not.toContain('Rüge');
		// Wortlaut aus der Fachfrage: «gleich im Saal».
		expect(EINWAND_MAPPENSATZ).toContain('gleich im Saal');
	});
});

describe('Nr 159: der Stichentscheid einer Drittperson im Vorsitz', () => {
	it('nennt für Eigentümer dieser Gemeinschaft, die Verwaltung und eine Drittperson die Ablehnung', () => {
		const satz = stichentscheidMappensatz('vorsitz');
		// Block c3f (Fach C3D-R4-F-3): mit dem Ausstand, wie in der Anwendung.
		expect(satz).toContain(
			'Führt ein Eigentümer dieser Gemeinschaft den Vorsitz, gilt sein Entscheid.'
		);
		// Block c3f (Fach C3D-R4-F-3; Laien C3F-R2-L-2): der Ausstand des Eigentümers im Vorsitz, vor dem Entscheid.
		expect(satz).toContain(
			'Darf ein Eigentümer im Vorsitz hier nicht mitstimmen, etwa bei einem Auftrag an ihn selbst, lassen Sie ' +
				'ebenso schon vor der Abstimmung einen anderen Vorsitz bestimmen.'
		);
		expect(satz).not.toContain('Führt ein Eigentümer den Vorsitz');
		expect(satz).toContain(
			// Ohne «ebenfalls»: Der Satz davor sagt «umstritten» (Codeprüfung K5 G6, N8).
			'Führt ihn jemand, der in dieser Gemeinschaft nicht Eigentümer ist, ist nicht geklärt, ob der Stichentscheid gilt.'
		);
		expect(satz).toContain(
			'Auch dieser Person ist die Ablehnung empfohlen, weil sie die Folgen nicht trägt; das Ergebnis ist dann dasselbe wie nach dem Gesetz.'
		);
		// Der Streit um die Verwaltung bleibt mit seiner Fundstelle.
		expect(satz).toContain('ist umstritten, ob ihr Stichentscheid gilt, wenn sie nicht selbst Eigentümerin in dieser Gemeinschaft ist; eine Annahme dadurch lässt sich anfechten (SVIT-Kommentar Rz. 187 ad Art. 712m, Rz. 75 ad Art. 712s)');
	});
});

describe('K4 Weisung: das Zuwarten lässt sich bitten und beschliessen', () => {
	it('steht in der Warnung am Rückkommen, hinter «entscheidet sie»', () => {
		// Zeilenumbrüche und Verkettung entfernt, damit ein über zwei Zeilen geteilter Satz gefunden wird.
		const quelle = readFileSync('src/lib/domain/auszaehlung.ts', 'utf-8').replace(/(['"])\s*\+\s*\n\s*(?:\/\/[^\n]*\n\s*)*(['"])/g, '');
		// Die Sätze der Fachfrage C, Frage 7, wörtlich.
		for (const s of [
			'Sie können sie bitten, damit zu warten.',
			'Verbindlich wird das erst mit einem Beschluss der Versammlung, der sie dazu anweist (ZGB Art. 712s Abs. 1).',
			// «demselben Mehr wie der frühere Beschluss» statt «des Beschlusses selbst» (K5G6-L-14).
			'Auf der sicheren Seite ist er mit demselben Mehr wie der frühere Beschluss und in einem Traktandum, das die Einladung nennt.',
			'Ob weniger genügt, ist nicht geklärt.'
		])
			expect(quelle).toContain(s);
		// Nur am Zweig `ausfuehrbar`, also hinter «entscheidet sie.» desselben Zweigs.
		const stelle = quelle.indexOf('Sie können sie bitten, damit zu warten.');
		expect(quelle.slice(stelle - 260, stelle)).toContain('entscheidet sie. ');
		expect(quelle.slice(stelle, stelle + 400)).toContain('Was schon umgesetzt ist');
	});
});

describe('K4 Frist: der Grund «Eingewendete Bestimmung» nennt den Fristbeginn für Abwesende', () => {
	it('beginnt für Abwesende ohne Vertretung mit dem Protokoll, mit der Wartezeit danach', () => {
		expect(VON_HAND_EINWAND_HIER_NICHT).toContain(
			// Seit Schritt 7 (S4-2) am Strichpunkt geteilt, der Satz hatte 258 Zeichen.
			'vollziehen Sie ihn, ausser es eilt, erst nach Ablauf der Anfechtungsfrist von einem Monat. Für Abwesende ohne Vertretung beginnt sie in der Regel erst, wenn sie das Protokoll erhalten haben.'
		);
		expect(VON_HAND_EINWAND_HIER_NICHT).not.toContain('erhalten haben, ausser es eilt');
		// «nach Ablauf der Frist» statt «danach» hinter dem Erhalt des Protokolls (Codeprüfung K5 G6, N10).
		expect(VON_HAND_EINWAND_HIER_NICHT).toContain(nachAblaufDerFrist(WARTEZEIT_KURZ));
	});
});

describe('K4 Fonds: das Häkchen nennt die Wartezeit nach der Frist', () => {
	it('wartet Wochen und fragt nach Post der Schlichtungsbehörde, wie die übrigen sieben Stellen', () => {
		expect(FONDSREGEL_HAEKCHEN_ENTFERNT).toContain('Warten Sie nach Ablauf der Frist noch einige Wochen');
		expect(FONDSREGEL_HAEKCHEN_ENTFERNT).toContain('ob Post der Schlichtungsbehörde gekommen ist');
		// Der Baustein beginnt klein; nach einem Punkt stand er als Satz ohne Anfang.
		expect(FONDSREGEL_HAEKCHEN_ENTFERNT).toContain('oder bezahlen aus dem Fonds erst nach Ablauf der Anfechtungsfrist von einem Monat');
		expect(FONDSREGEL_HAEKCHEN_ENTFERNT).not.toMatch(/\. erst nach Ablauf/);
	});
});

describe('K4 Willensmangel: die Anfechtung nach zugestimmtem Beschluss ist erklärt', () => {
	it('sagt in Alltagssprache, was damit gemeint ist, und behält den Beleg', () => {
		const quelle = readFileSync('src/lib/domain/auszaehlung.ts', 'utf-8').replace(/(['"])\s*\+\s*\n\s*(?:\/\/[^\n]*\n\s*)*(['"])/g, '');
		// An Beispielen, nicht abschliessend, samt der Drohung (K5G6-F-7).
		expect(quelle).toContain(
			'Wer zugestimmt hat, kann ihn nur noch wegen eines Willensmangels anfechten (Rz. 223 ad Art. 712m). Das ist etwa ein wesentlicher Irrtum, eine Täuschung oder eine Drohung (OR Art. 23 bis 30).'
		);
		expect(quelle).not.toContain('geirrt hat oder getäuscht wurde');
	});
});

void erfordernisAusKnoten;

/**
 * **Die Website-Sätze der Gruppe 6 am Exportskript** (Nr 46, Nr 134, Nr 132 am Grenzfall). Das Skript
 * schreibt den Abzug nur auf die Standardausgabe; die Probe am erzeugten Abzug steht in `docs/proben.md`.
 */
describe('Website-Abzug: Nr 46, Nr 134 und die Wartezeit am Grenzfall', () => {
	const skript = readFileSync('scripts/quorumsbaum-export.mjs', 'utf-8');

	it('Nr 46: `strengerUnklar` endet mit dem Weg aus der Unsicherheit, samt Fristbeginn und Wartezeit', () => {
		// Eigener Absatz, der erste Satz zeigt auf die Regel und ist hervorgehoben (K5G6-L-3, R2-L-3); an der
		// erweiterten Bewirtschaftung ohne Absätze, weil dort eine Eingrenzung den ganzen Kasten trägt (R4-L-3).
		// Seit b2b eine Funktion: an der notwendigen Massnahme mit eigenem Schluss (B2B-F-6-2).
		expect(skript).toContain('\t(alsAbsatz ? `<br><br>${UNKLAR_BEENDEN()}<br><br>` : ` ${UNKLAR_BEENDEN()}`);');
		expect(skript).toContain('${STRENGER_UNKLAR_NOTWENDIG}<br><br>${UNKLAR_BEENDEN(true)}<br><br>');
		expect(skript).toContain('${EINFUEHRUNG(strengerUnklar(false, false))}');
		// Dort auch die Eingrenzung fett, damit wer zum fetten Weg springt, sie sieht (R5-L-3).
		expect(skript).toContain("'Anfechtungsfrist aus. <strong>Das Folgende gilt nur für ' +");
		expect(skript).toContain("'eine Regel, die diese Erweiterung eigens nennt oder klar mitmeint.</strong> Ob sich das Mehr überhaupt ' +");
		expect(skript).toContain('${ohneLeerNachAbsatz(EINFUEHRUNG(strengerUnklar(true)))}');
		// Seit Block c3b4 (Laien C3B4-L-6, Fach C3B4-R1-F-8): nur die Unsicherheit über die Einführung.
		expect(skript).toContain("'<strong>Ganz beenden lässt sich die Unsicherheit über die Einführung Ihrer Regel</strong> nur mit der Zustimmung ' +");
		expect(skript).toContain("'Für Abwesende ohne Vertretung beginnt sie in der Regel erst, wenn sie das Protokoll erhalten haben. ' +");
		// Seit b2b folgt ein Satz zur Aufhebung mit weniger als allen (B2B-R1-L-13).
		expect(skript).toContain("'Warten Sie auch dann nach Ablauf der Frist noch einige Wochen, wie oben beschrieben. ' +");
		// Der freigestellte Satz der Fachfrage ist nicht übernommen.
		expect(skript).not.toContain('Eine Bestätigung mit weniger Stimmen macht die Regel nicht sicherer.');
	});

	it('Nr 134: `ZUSTAENDIGKEIT_WEBSITE` bleibt beim geprüften Wortlaut (Pendenz)', () => {
		// Ohne den Doppelpunkt stand «nachdem Sie davon erfahren haben» im Satz mit «wer» (Codeprüfung K5 G6, M3).
		const block = skript.slice(skript.indexOf('const ZUSTAENDIGKEIT_WEBSITE ='), skript.indexOf('const HAUSWART_WEBSITE ='));
		expect(block).toContain("kann ihn aber anfechten, wer nicht zugestimmt hat: ' +");
		expect(block).not.toContain("kann ihn aber, wer nicht zugestimmt hat, ' +");
	});

	it('Nr 132: am Grenzfall ersetzt der Abzug den Hinweis der neuen Fassung samt den zwei Sätzen', () => {
		expect(skript).toContain('nachDieserFassung(GRENZFALL),');
	});
});
