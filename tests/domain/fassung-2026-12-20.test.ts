/**
 * Fassung 2026-12-20: der Kasten «Reglement» gegliedert (Schritt 8, Produktentscheid 02.12.2026).
 *
 * Offen stehen «Was gilt» und «Was Sie tun», zusammen höchstens sechs Sätze (unter einer Regel sieben, mit
 * Enthaltungsklausel je einer mehr) und keiner über 180 Zeichen ausser dem Satz mit der Regel; unter
 * «Einzelheiten» steht der Rest, ohne den Rat, der ins Handbuch gewandert ist. Die Lagen sind die der Einfrier-Probe
 * (`kasten-eingefroren.rechnen.ts`): ohne Regel, mit strengerer und milderer Regel, mit Enthaltungsklausel, im
 * Miteigentum und unter vier Wahlen der Lesarten. Die Kästen der älteren Fassungen hält
 * `kasten-eingefroren.test.ts` fest (Kriterium 2).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Ergebnisknoten, type Regelwerk } from '#lib/domain/regelwerk.js';
import {
	GETEILT_IM_KASTEN,
	IM_HANDBUCH,
	KASTEN_GEGLIEDERT_AB,
	OFFEN_UNTER_REGEL,
	TUN_AUSWEG,
	TUN_NOTWENDIG_NICHT_HINTERLEGT,
	TUN_VEREINBART,
	TUN_VEREINBART_FALLGENAU,
	TUN_VEREINBART_WAHL,
	TUN_VEREINBART_ZWECK,
	erfordernisAusKnoten,
	ergebniskarte,
	kastenText,
	kastensaetze,
	type Ergebniskarte
} from '#lib/domain/entscheidbaum.js';
import { inAbsaetzen } from '#lib/domain/hinweisabsaetze.js';
import { OHNE_KOEPFE_HINWEIS, karteMitReglement, wendeReglementAn } from '#lib/domain/reglement.js';
import { ERSETZUNGEN, KURZ, PARTNER_ABSAETZE, nachDieserFassung } from '#lib/rules/quorum-2026-12-20.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import { WAHLEN, kartenUnterWahl } from './kasten-eingefroren.rechnen';

const NEU = holeRegelwerk('2026-12-20');
const VOR = holeRegelwerk('2026-12-19');
const HANDBUCH = readFileSync('docs/versammlung-fuehren.md', 'utf8').replace(/\n> ?|\n/g, ' ').replace(/ {2,}/g, ' ');

/**
 * Sätze, die im Handbuch mit angepasstem Bezug stehen: Im Kasten zeigten sie auf andere Stellen desselben Kastens, und
 * der Ausweg nannte die Frist mit anderem Wortlaut als die übrigen Karten; das Handbuch führt sie einmal.
 */
const IM_HANDBUCH_ANGEPASST: readonly (readonly [string, string])[] = [
	[
		'Ob ein Reglement hier überhaupt vom Gesetz abweichen darf, klärt auch das nicht; das ist der Streit am Anfang dieses Abschnitts.',
		'Ob ein Reglement hier überhaupt vom Gesetz abweichen darf, klärt auch das nicht; das ist der Streit, den die Karte dazu nennt.'
	],
	[
		'Ob die Regel dann gilt, ist nicht geklärt (dazu weiter unten); zählen Sie deshalb weiter nach dem Gesetz.',
		'Ob die Regel dann gilt, ist nicht geklärt (dazu die Einzelheiten der Karte); zählen Sie deshalb weiter nach dem Gesetz.'
	],
	[
		'Die Frist, den Beschluss anzufechten, mit dem sie eingeführt wurde, beträgt einen Monat seit Kenntnis, für Abwesende ohne Vertretung in der Regel ab Erhalt des Protokolls (Rz. 230 ad Art. 712m).',
		'Die Frist, den Beschluss anzufechten, mit dem eine solche Bestimmung eingeführt wurde, beträgt einen Monat seit Kenntnis. Für Abwesende ohne Vertretung läuft sie in der Regel ab Erhalt des Protokolls (Rz. 230 ad Art. 712m).'
	]
];

const FUNDSTELLE_MIT_PUNKTEN = 'Reglement Art. 12 lit. b, Beschluss vom 1. Mai (erfunden)';

const STAND_ALT = [
	'Für diesen Fall ist in dieser Gemeinschaft keine Abweichung hinterlegt; gezählt wird nach dem Gesetz.',
	'Geprüft wurde dabei nicht Ihr Reglement, sondern die Liste der hinterlegten Regeln.',
	// Mit Enthaltungsklausel: Die Ausnahme steht jetzt als eigener Satz gleich hinter dem Stand.
	'Für diesen Fall ist in dieser Gemeinschaft keine Abweichung hinterlegt; gezählt wird nach dem Gesetz, ausser bei den Enthaltungen (siehe unten).'
];
const STAND_NEU =
	'Geprüft wurde die Liste der hinterlegten Regeln, nicht Ihr Reglement, und für diesen Fall ist dort keine Abweichung hinterlegt; gezählt wird nach dem Gesetz.';

const uebersprungen: string[] = [];

/** Alle Karten eines Knotens in allen Lagen, mit Namen der Lage. */
function lagen(rw: Regelwerk, k: Ergebnisknoten): [string, Ergebniskarte][] {
	const raus: [string, Ergebniskarte][] = [];
	WAHLEN.forEach((wahl, w) => {
		try {
			kartenUnterWahl(rw, k, wahl).forEach((karte, i) => raus.push([`Wahl ${w}, Lage ${i}`, karte]));
		} catch {
			// Wahl passt nicht an diesen Knoten, wie in der Einfrier-Probe; gezählt, damit nichts still herausfällt.
			uebersprungen.push(`${rw.fassung} ${k.id} ${w}`);
		}
	});
	return raus;
}

const alleLagen = NEU.knoten.flatMap((k) => lagen(NEU, k).map(([lage, karte]) => ({ k, lage, karte })));
const vorLagen = new Map(VOR.knoten.map((k) => [k.id, new Map(lagen(VOR, k))]));
const KOPFSATZ = /^(?:Für diese Geschäftsart ist eine Reglementsregel hinterlegt \(|Angewandt wird die hinterlegte Regel dieser Gemeinschaft \()/;
const offenerText = (karte: Ergebniskarte) =>
	[karte.reglementskasten?.gilt, karte.reglementskasten?.tun].filter(Boolean).join(' ');

describe('Fassung 2026-12-20', () => {
	it('ist die aktuelle, gliedert ab sich selbst und ist in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(KASTEN_GEGLIEDERT_AB).toBe('2026-12-20');
		expect(OFFEN_UNTER_REGEL).toBe(7);
		expect(pruefeRegelwerk(NEU)).toEqual([]);
		expect(NEU.freigabevermerk).toContain('In der Fassung 2026-12-20 steht der Abschnitt «Reglementsvorbehalt» gegliedert');
		expect(NEU.freigabevermerk).toContain('steht ohne hinterlegte Regel im Handbuch');
	});

	it('ändert an den Knoten nur die Kurzfassung und die Absätze, keine Frage und keinen Ast', () => {
		const ohneNeues = (k: Ergebnisknoten) => {
			const { reglementskurz: _kurz, hinweisabsaetze: _absaetze, ...rest } = k;
			void _kurz;
			void _absaetze;
			return rest;
		};
		const nurDiese = (t: string) => ERSETZUNGEN.reduce((x, [alt, neu]) => x.split(alt).join(neu), t);
		expect(NEU.knoten.map(ohneNeues)).toEqual(VOR.knoten.map((k) => JSON.parse(nurDiese(JSON.stringify(k)))));
		expect(JSON.stringify(NEU.fragen)).toBe(JSON.stringify(VOR.fragen));
		expect(JSON.stringify(NEU.aeste)).toBe(JSON.stringify(VOR.aeste));
		expect(Object.keys(KURZ).sort()).toEqual(NEU.knoten.filter((k) => k.reglementskurz).map((k) => k.id).sort());
	});
});

describe('Der gegliederte Kasten (Kriterien 3 und 4)', () => {
	it('liegt in jeder Lage vor, `reglementsvorbehalt` ist sein Text in einem Stück', () => {
		expect(alleLagen.length).toBeGreaterThan(2000);
		// Nur die zwei Knoten, an denen die vierte Wahl schon vor dem Umbau abbricht (Einfrier-Probe).
		expect([...new Set(uebersprungen.filter((u) => u.startsWith('2026-12-20')))].sort()).toEqual([
			'2026-12-20 k-bewirtschaftung-waehlen-erweitert 3',
			'2026-12-20 k-zustaendigkeit-gewoehnlich 3'
		]);
		for (const { k, lage, karte } of alleLagen) {
			expect(karte.reglementskasten, `${k.id}, ${lage}`).toBeDefined();
			expect(karte.reglementsvorbehalt, `${k.id}, ${lage}`).toBe(kastenText(karte.reglementskasten!));
		}
	});

	it('trägt an jeder Karte mit Kasten den ersten Abschnitt «Was gilt» (Kriterium 3)', () => {
		for (const { k, lage, karte } of alleLagen) {
			if (!karte.reglementsvorbehalt) continue;
			expect(karte.reglementskasten?.gilt.trim().length ?? 0, `${k.id}, ${lage}`).toBeGreaterThan(0);
		}
	});

	it('zeigt offen höchstens sechs Sätze, unter einer Regel oder mit Enthaltungsklausel sieben, keinen über 180 Zeichen (Kriterium 4)', () => {
		const zuViel: string[] = [];
		for (const { k, lage, karte } of alleLagen) {
			// Die Fundstelle mit Punkten (erfunden) zählt als ein Stück; der Satzteiler kennt «lit.» und «1. Mai» nicht.
			const offen = saetze(offenerText(karte).split(FUNDSTELLE_MIT_PUNKTEN).join('F')) as string[];
			const klausel = karte.reglementsvorbehalt.includes('Ihre Einstellung zu den Enthaltungen');
			const regel = KOPFSATZ.test(offen[0] ?? '');
			// Fest, nicht aus der Umsetzung (Featureprüfung Schritt 8, Prüfer B, K4): sechs; unter einer Regel (Kopfsatz)
			// oder mit Enthaltungsklausel (deren Ausnahme) sieben, auch beides zusammen nie mehr (Prüfer A, Befund 3).
			const grenze = regel || klausel ? 7 : 6;
			if (offen.length > grenze) zuViel.push(`${k.id}, ${lage}: ${offen.length} Sätze`);
			// Ausgenommen der Kopfsatz unter einer Regel: Er trägt ihre Fundstelle, und die gibt die Gemeinschaft ein.
			for (const s of offen.filter((x) => !KOPFSATZ.test(x)))
				if (s.length > HOECHSTE_SATZLAENGE) zuViel.push(`${k.id}, ${lage}: ${s.slice(0, 60)}`);
		}
		expect(zuViel).toEqual([]);
	});

	it('teilt im Kern wie der Textwächter', () => {
		for (const { karte } of alleLagen) expect(kastensaetze(karte.reglementsvorbehalt)).toEqual(saetze(karte.reglementsvorbehalt));
	});

	it('gliedert mit einer Fundstelle mit Punkten wie mit einer ohne (Codeprüfung Block 3, M1 und zweiter Durchgang M2)', () => {
		// Dieselbe gemischte Regel einmal mit «lit. b … 1. Mai», einmal mit einer Fundstelle ohne Punkte: Die Gliederung muss
		// gleich sein, sonst hat ein Punkt in der Fundstelle den Kopfsatz zerrissen.
		const EINFACH = 'Reglement Art 12 (erfunden)';
		for (const k of NEU.knoten) {
			const e = erfordernisAusKnoten(NEU, k);
			const kasten = (fundstelle: string) => {
				const regel = {
					id: 'r3',
					stwegId: 's1',
					geschaeftsart: k.geschaeftsart,
					fundstelle,
					kopfbasis: 'anwesend_vertreten',
					kopfSchwelle: { zaehler: 3, nenner: 4, art: 'mindestens' },
					quotenbasis: 'anwesend_vertreten',
					quotenSchwelle: { zaehler: 1, nenner: 3, art: 'mindestens' },
					enthaltungZaehltMit: true
				} as unknown as Parameters<typeof wendeReglementAn>[1][number];
				const a = wendeReglementAn(e, [regel], null, WAHLEN[0]);
				const karte = karteMitReglement(ergebniskarte(NEU, k), a.regel, a.vorbehalt, null, null, a.lesart, a.erfordernis);
				return JSON.stringify(karte.reglementskasten).split(fundstelle).join('F');
			};
			expect(kasten(FUNDSTELLE_MIT_PUNKTEN), k.id).toBe(kasten(EINFACH));
		}
	});

	it('verliert keinen Satz: jeder steht im Kasten, im Handbuch oder geteilt (Frage 1 B)', () => {
		const fehlt: string[] = [];
		for (const { k, lage, karte } of alleLagen) {
			const alt = vorLagen.get(k.id)?.get(lage);
			if (!alt) continue;
			const neu = karte.reglementsvorbehalt;
			for (const satz of saetze(alt.reglementsvorbehalt) as string[]) {
				// Ein Satz mit einem Stück aus `GETEILT_IM_KASTEN` steht im neuen Wortlaut, geteilt oder mit klarem Bezug.
				const umgeschrieben = GETEILT_IM_KASTEN.reduce((t, [a, n]) => t.split(a).join(n), satz);
				if (umgeschrieben !== satz && (saetze(umgeschrieben) as string[]).every((x) => neu.includes(x))) continue;
				const geteilt = GETEILT_IM_KASTEN.find(([vorher]) => vorher === satz);
				const angepasst = IM_HANDBUCH_ANGEPASST.find(([vorher]) => vorher === satz);
				if (neu.includes(satz) || HANDBUCH.includes(satz) || (geteilt && neu.includes(geteilt[1]))) continue;
				if (angepasst && HANDBUCH.includes(angepasst[1])) continue;
				// Der Stand in einem Satz (S8F-1, S8F-2): beide Sätze stecken in ihm.
				if (STAND_ALT.includes(satz) && neu.includes(STAND_NEU)) continue;
				fehlt.push(`${k.id}, ${lage}: ${satz.slice(0, 70)}`);
			}
		}
		expect([...new Set(fehlt)]).toEqual([]);
	});

	it('nennt an den langen Karten offen die Kurzfassung und unter «Was Sie tun» das Hinterlegen', () => {
		for (const id of ['k-baulich-notwendig', 'k-baulich-nuetzlich', 'k-verwaltung-wichtig', 'k-benutzungsweise']) {
			const k = NEU.knoten.find((x) => x.id === id)!;
			const kasten = ergebniskarte(NEU, k).reglementskasten!;
			expect(kasten.gilt, id).toBe(KURZ[id]);
			expect(kasten.tun, id).toMatch(/^Klären Sie vor der Einladung, wie eine abweichende Bestimmung eingeführt wurde; hinterlegen Sie sie, wenn alle Eigentümer ihr zugestimmt haben oder sie im Begründungsakt steht\./);
			expect(kasten.einzelheiten, id).toContain(k.reglementskern);
		}
		const erweitert = ergebniskarte(NEU, NEU.knoten.find((x) => x.id === 'k-bewirtschaftung-erweitert')!).reglementskasten!;
		expect(erweitert.tun).toMatch(/^Meint eine Bestimmung Ihres Reglements klar auch diese Erweiterung, hinterlegen Sie sie für diesen Fall, wenn alle/);
		const zweck = ergebniskarte(NEU, NEU.knoten.find((x) => x.id === 'k-zweckbestimmung')!).reglementskasten!;
		expect(zweck.gilt).toBe(KURZ['k-zweckbestimmung']);
		expect(zweck.tun).toMatch(/^Regelt Ihr Reglement die Zweckbestimmung selbst, hinterlegen Sie die Bestimmung für genau diesen Fall, wenn alle/);
		expect(zweck.tun).not.toContain('Erweiterung');
		// S8F-2: an der notwendigen Massnahme offen, was bei einer bekannten, nicht hinterlegten strengeren Bestimmung gilt.
		const notwendig = ergebniskarte(NEU, NEU.knoten.find((x) => x.id === 'k-baulich-notwendig')!).reglementskasten!;
		expect(notwendig.tun).toContain('sagen Sie vor der Abstimmung an, dass nach dem Gesetz gezählt wird');
		expect(notwendig.tun).toContain('nur ausführen, was einen drohenden Schaden abwendet');
	});
});

describe('Sonst an der Karte nichts (Codeprüfung Block 2 N2, Block 3 M3)', () => {
	it('ändert ausser Kasten, Kurzfassung, Absätzen, Ersetzungen und Freigabevermerk nichts an der Karte', () => {
		const nurDiese = (t: string) => ERSETZUNGEN.reduce((x, [alt, neu]) => x.split(alt).join(neu), t);
		const ohne = (karte: Ergebniskarte) => {
			const { reglementskasten: _a, reglementsvorbehalt: _b, reglementskurz: _c, hinweisabsaetze: _d, freigabevermerk: _e, ...rest } =
				karte as Ergebniskarte & { freigabevermerk?: string };
			void [_a, _b, _c, _d, _e];
			return rest;
		};
		for (const { k, lage, karte } of alleLagen) {
			const alt = vorLagen.get(k.id)?.get(lage);
			if (!alt) continue;
			expect(ohne(karte), `${k.id}, ${lage}`).toEqual(JSON.parse(nurDiese(JSON.stringify(ohne(alt)))));
		}
	});
});

describe('Rat ausserhalb des Abends im Handbuch (Frage 2)', () => {
	it('jedes Stück greift an mindestens einer Karte, und das Handbuch trägt es', () => {
		for (const { anfang, ende, verweis } of IM_HANDBUCH) {
			const vorher = VOR.knoten.some((k) => lagen(VOR, k).some(([, karte]) => karte.reglementsvorbehalt.includes(anfang)));
			const nachher = alleLagen.some(({ karte }) => karte.reglementsvorbehalt.includes(verweis));
			expect(vorher && nachher, anfang).toBe(true);
			expect(alleLagen.some(({ karte }) => karte.reglementsvorbehalt.includes(anfang)), anfang).toBe(false);
			expect(HANDBUCH, anfang).toContain(anfang);
			expect(HANDBUCH, ende).toContain(ende);
			const titel = verweis.match(/«([^»]+)»\.$/)![1];
			expect(HANDBUCH, titel).toContain(`**${titel}.**`);
		}
	});

	it('trägt im Handbuch jede Kurzfassung und jeden Satz unter «Was Sie tun» (Kriterium 11)', () => {
		for (const t of [...Object.values(KURZ), TUN_VEREINBART, TUN_VEREINBART_WAHL, TUN_VEREINBART_FALLGENAU, TUN_VEREINBART_ZWECK, TUN_AUSWEG, TUN_NOTWENDIG_NICHT_HINTERLEGT])
			expect(HANDBUCH, t.slice(0, 50)).toContain(t);
	});

	it('beschreibt im Handbuch den gegliederten Kasten mit den Sätzen unter «Was Sie tun»', () => {
		expect(HANDBUCH).toContain('#### Der Reglementsvorbehalt: offen, was gilt, der Rest zum Aufklappen');
		const tun = ergebniskarte(NEU, NEU.knoten.find((x) => x.id === 'k-verwaltung-wichtig')!).reglementskasten!.tun!;
		expect(HANDBUCH).toContain(tun);
	});
});

describe('Die langen Sätze aus Frage 4 (Kriterium 7)', () => {
	/** Die Kästen aller Lagen und dazu einer Regel, die bei den Köpfen mehr und bei den Wertquoten weniger verlangt. */
	function texte(rw: Regelwerk): string[] {
		const raus = rw.knoten.flatMap((k) => lagen(rw, k).map(([, karte]) => karte.reglementsvorbehalt));
		for (const k of rw.knoten.filter((x) => x.reglementsverhalten === 'einordnen')) {
			const e = erfordernisAusKnoten(rw, k);
			const regel = {
				id: 'r3',
				stwegId: 's1',
				geschaeftsart: k.geschaeftsart,
				fundstelle: 'Reglement Art. 9 (erfunden)',
				kopfbasis: 'anwesend_vertreten',
				kopfSchwelle: { zaehler: 3, nenner: 4, art: 'mindestens' },
				quotenbasis: 'anwesend_vertreten',
				quotenSchwelle: { zaehler: 1, nenner: 3, art: 'mindestens' },
				enthaltungZaehltMit: true
			} as unknown as Parameters<typeof wendeReglementAn>[1][number];
			const ohneKoepfe = { ...regel, id: 'r4', kopfbasis: null, kopfSchwelle: null, quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' } } as unknown as typeof regel;
			for (const r of [regel, ohneKoepfe]) {
				const a = wendeReglementAn(e, [r], null, WAHLEN[0]);
				raus.push(karteMitReglement(ergebniskarte(rw, k), a.regel, a.vorbehalt, null, null, a.lesart, a.erfordernis).reglementsvorbehalt);
			}
		}
		return raus;
	}

	/**
	 * Die drei langen Sätze aus Frage 4 (Ausnahmeliste Z. 112 bis 114 und die Variante ohne Köpfe) fest, nicht aus
	 * `GETEILT_IM_KASTEN` gelesen (Featureprüfung Schritt 8, Prüfer B, K7): Fehlte dort eine Zeile, fehlte sonst auch ihre
	 * Prüfung.
	 */
	const FRAGE_4_ALT = [
		'Eine Abweichung davon wendet dieses Werkzeug nur an, wenn Ihr Reglement die Zweckbestimmung selbst regelt und Sie diese Bestimmung auf der Reglementsseite für genau diesen Fall hinterlegen, vor dem Versand der Einladung; ein bestehendes Traktandum ziehen Sie danach nach.',
		'Sie wird hier nicht angewandt: Sie lässt sich nicht eindeutig als strenger oder als milder einordnen als das Gesetz, zum Beispiel weil sie bei den Köpfen mehr verlangt, bei den Wertquoten aber weniger, oder weil sie einen höheren Anteil verlangt, ihn aber nur an den Anwesenden misst.',
		'Sie wird hier nicht angewandt: Sie lässt sich nicht eindeutig als strenger oder als milder einordnen als das Gesetz, weil sie die Köpfe nicht zählt, die das Gesetz hier verlangt, dafür aber Wertquoten, die das Gesetz hier nicht zählt.'
	];

	it('stehen die langen Sätze aus Frage 4 ab 2026-12-20 nirgends mehr ungeteilt, in 2026-12-19 wie bisher', () => {
		const vor = texte(VOR);
		const neu = texte(NEU);
		for (const satz of FRAGE_4_ALT) {
			expect(vor.some((t) => t.includes(satz)), satz.slice(0, 60)).toBe(true);
			expect(neu.some((t) => t.includes(satz)), satz.slice(0, 60)).toBe(false);
		}
	});

	it('stehen ab 2026-12-20 geteilt, in den älteren Fassungen wie bisher', () => {
		const vor = texte(VOR);
		const neu = texte(NEU);
		for (const [alt, geteilt] of GETEILT_IM_KASTEN) {
			expect(vor.some((t) => t.includes(alt)), alt).toBe(true);
			expect(neu.some((t) => t.includes(alt)), alt).toBe(false);
			for (const satz of saetze(geteilt) as string[])
				expect(neu.some((t) => t.includes(satz.replace(/,$/, ''))), satz).toBe(true);
		}
	});

	it('lässt in der Ausnahmeliste zu reglement.ts nur die Sätze der älteren Fassungen und die Gegenmeinung', () => {
		const zeilen = readFileSync('scripts/texte-ausnahmen.tsv', 'utf8')
			.split('\n')
			.filter((z) => z.startsWith('src/lib/domain/reglement.ts\t'));
		expect(zeilen.map((z) => z.split('\t')[1].slice(0, 30))).toEqual([
			'gilt die Klausel nicht, und es',
			'Sie wird hier nicht automatisc',
			'Eine Abweichung davon wendet d',
			'Sie wird hier nicht angewandt:'
		]);
	});
});

describe('Hinweis zur Partnerin in Absätzen (Kriterium 5)', () => {
	const hinweis = (rw: Regelwerk) =>
		rw.knoten.find((k) => k.id === 'k-prozessfuehrung')!.hinweise!.find((h) => h.startsWith(PARTNER_ABSAETZE.hinweis))!;

	it('ändert nur «diesen Stimmen», über die Ersetzungen der Fassung, die auch die Website-Schlüssel nachführen', () => {
		expect(hinweis(NEU)).toBe(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), hinweis(VOR)));
		expect(hinweis(NEU)).not.toBe(hinweis(VOR));
		for (const [, neu] of ERSETZUNGEN) expect(hinweis(NEU)).toContain(neu);
		expect(readFileSync('scripts/quorumsbaum-export.mjs', 'utf8')).toContain(
			"import { nachDieserFassung } from '../src/lib/rules/quorum-2026-12-20.ts';"
		);
	});

	it('nennt in den Absätzen der geheimen Abstimmung und der Frist die Stimmen der Partnerin beim Namen (S8L-3)', () => {
		const k = NEU.knoten.find((x) => x.id === 'k-prozessfuehrung')!;
		const absaetze = inAbsaetzen(hinweis(NEU), ergebniskarte(NEU, k).hinweisabsaetze);
		// Der erste Bezug im Absatz nennt die Partnerin; der nächste Satz schliesst daran an.
		expect(absaetze[2].indexOf('an den Stimmen der Partnerin')).toBeGreaterThan(-1);
		expect(absaetze[2].indexOf('an den Stimmen der Partnerin')).toBeLessThan(absaetze[2].indexOf('diesen Stimmen'));
		expect(absaetze[4]).toContain('Hängt die Ablehnung an den Stimmen der Partnerin');
	});

	it('teilt in sechs Absätze, wer nicht mitstimmt zuerst, dann offen, dann geheim, Rat, Frist, Vollmacht', () => {
		const k = NEU.knoten.find((x) => x.id === 'k-prozessfuehrung')!;
		const absaetze = inAbsaetzen(hinweis(NEU), ergebniskarte(NEU, k).hinweisabsaetze);
		expect(absaetze).toHaveLength(6);
		expect(absaetze.join(' ')).toBe(hinweis(NEU));
		expect(absaetze[0]).toMatch(/^Geht es um einen Prozess/);
		expect(absaetze[1]).toMatch(/stimmt die Versammlung offen ab/);
		expect(absaetze[2]).toMatch(/^Stimmt die Versammlung geheim ab/);
		expect(absaetze[3]).toMatch(/^Rat gibt etwa/);
		expect(absaetze[4]).toMatch(/^Läuft schon die Frist/);
		expect(absaetze[5]).toMatch(/^Erfahren Sie, dass jemand/);
	});

	it('bricht in jeder Lage an jedem Anfang, wo der Hinweis steht', () => {
		for (const { k, lage, karte } of alleLagen.filter(({ k }) => k.id === 'k-prozessfuehrung')) {
			for (const h of karte.hinweise.filter((x) => x.startsWith(PARTNER_ABSAETZE.hinweis))) {
				expect(inAbsaetzen(h, karte.hinweisabsaetze), `${k.id}, ${lage}`).toHaveLength(6);
			}
		}
	});

	it('zeigt die Absätze an der Karte', () => {
		const seite = readFileSync('src/lib/components/Ergebniskarte.svelte', 'utf8');
		expect(seite).toContain('{#each inAbsaetzen(hinweis, karte.hinweisabsaetze) as absatz, i (i)}');
	});
});

describe('«Köpfe zählen nicht» und das Verhalten an der Ausschlussklage (Kriterium 6)', () => {
	type Regel = Parameters<typeof wendeReglementAn>[1][number];
	function ohneKoepfe(id: string) {
		const k = NEU.knoten.find((x) => x.id === id)!;
		const e = erfordernisAusKnoten(NEU, k);
		const regel = {
			id: 'r1',
			stwegId: 's1',
			geschaeftsart: k.geschaeftsart,
			fundstelle: 'Reglement Art. 31 (erfunden)',
			kopfbasis: null,
			kopfSchwelle: null,
			quotenbasis: 'anwesend_vertreten',
			quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
			enthaltungZaehltMit: true
		} as unknown as Regel;
		return wendeReglementAn(e, [regel], null, { ...WAHLEN[0] });
	}

	it('sagt, dass Votum an der Ausschlussklage nach dem Gesetz zählt, und so rechnet es', () => {
		expect(OHNE_KOEPFE_HINWEIS).toContain('An der Ermächtigung zur Ausschlussklage zählt es deshalb nach dem Gesetz');
		expect(OHNE_KOEPFE_HINWEIS).not.toMatch(/nur an, wo das Gesetz das einfache Mehr verlangt;/);
		const a = ohneKoepfe('k-ausschlussklage');
		expect(a.vorbehalt).toBe('gemischt');
		expect(a.erfordernis.quelle).not.toBe('reglement');
	});
});

describe('Anzeige', () => {
	it('zeigt den Kasten gegliedert, mit Einzelheiten zum Aufklappen, und ältere Fassungen in einem Absatz', () => {
		const seite = readFileSync('src/lib/components/Ergebniskarte.svelte', 'utf8');
		expect(seite).toContain('{#if karte.reglementskasten}');
		expect(seite).toContain('<h4>Was gilt</h4>');
		expect(seite).toContain('<h4>Was Sie tun</h4>');
		expect(seite).toMatch(/<details class="einzelheiten">\s*<summary>Einzelheiten<\/summary>/);
		expect(seite).toMatch(/\{:else\}\s*<p>\{karte\.reglementsvorbehalt\}<\/p>/);
	});
});
