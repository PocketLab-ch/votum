/**
 * Fassung 2026-12-16 und Migration 204: «Je Einheit» gilt beim Kopfmehr des qualifizierten Mehrs nur mit eigenem
 * Häkchen (Entscheide 0084 und 0087). Auftrag `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`, Block B.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk } from '#lib/domain/regelwerk.js';
import {
	L11_JE_EINHEIT,
	L11_JE_EINHEIT_ALLGEMEIN,
	L11_JE_EINHEIT_QUALIFIZIERT,
	jeEinheitAmSicherenWeg,
	lesartVon,
	pruefeLesartenImRegelwerk
} from '#lib/domain/lesarten.js';
import {
	QUALIFIZIERT_JE_EINHEIT_AB,
	kennzahlenNachZaehlweise,
	qualifiziertAbDerFassung,
	qualifiziertJeEigentuemer,
	zaehlweiseFuer,
	type Erfordernis
} from '#lib/domain/entscheidbaum.js';
import {
	QUALIFIZIERT_JE_EIGENTUEMER_PROTOKOLL,
	kopfstimmenAn,
	parteienOhneKopfstimme,
	qualifiziertProtokollsatz,
	zaehleAus,
	type Auszaehlungslage
} from '#lib/domain/auszaehlung.js';
import {
	aendereGemeinschaft,
	legeGemeinschaftAn,
	pruefeGemeinschaft,
	QUALIFIZIERT_JE_EINHEIT_BESCHRIFTUNG,
	QUALIFIZIERT_JE_EINHEIT_HILFE,
	qualifiziertInWorten,
	zaehlweiseImKopf,
	type GemeinschaftEingabe
} from '#lib/domain/gemeinschaft.js';
import { JE_EINHEIT } from '#lib/rules/quorum-2026-12-13.js';
import {
	ERSETZUNGEN,
	JE_EINHEIT_ALLGEMEIN,
	JE_EINHEIT_ALLGEMEIN_WEBSITE,
	JE_EINHEIT_QUALIFIZIERT,
	JE_EINHEIT_QUALIFIZIERT_WEBSITE,
	nachDieserFassung
} from '#lib/rules/quorum-2026-12-16.js';
import { readFileSync } from 'node:fs';
import { MAPPE_QUALIFIZIERT_JE_EIGENTUEMER, baueAuszaehlmappe, mappenpostenAus } from '#lib/domain/auszaehlmappe.js';
import type { Snapshot, Vote, VoteChoice } from '#lib/domain/types.js';

const NEU = holeRegelwerk('2026-12-16');
const VOR = holeRegelwerk('2026-12-15');
const roh = (t: string) => JSON.stringify(t).slice(1, -1);
const knoten = (rw: typeof NEU, id: string) => JSON.stringify(rw.knoten.find((k) => k.id === id));

describe('Fassung 2026-12-16', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(QUALIFIZIERT_JE_EINHEIT_AB).toBe(NEU.fassung);
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('trägt den Wortlaut des Kerns, eingefroren', () => {
		expect(JE_EINHEIT_QUALIFIZIERT).toBe(L11_JE_EINHEIT_QUALIFIZIERT);
		expect(JE_EINHEIT_ALLGEMEIN).toBe(L11_JE_EINHEIT_ALLGEMEIN);
		expect(JE_EINHEIT).toBe(L11_JE_EINHEIT);
	});

	it('ändert den Satz nur am qualifizierten Mehr, nicht an Art. 647a Abs. 2 und 647c', () => {
		for (const id of [
			'k-bewirtschaftung-waehlen',
			'k-bewirtschaftung-waehlen-erweitert',
			'k-prozessfuehrung',
			'k-grenzfall-nutzung'
		]) {
			expect(knoten(NEU, id), id).toContain(roh(JE_EINHEIT_QUALIFIZIERT));
			expect(knoten(NEU, id), id).not.toContain(roh(JE_EINHEIT));
			expect(knoten(VOR, id), id).toContain(roh(JE_EINHEIT));
		}
		const je = NEU.wortlautErklaerungJeArtikel!;
		expect(je['ZGB Art. 647b Abs. 1']).toContain(JE_EINHEIT_QUALIFIZIERT);
		expect(je['ZGB Art. 647e Abs. 2']).toContain(JE_EINHEIT_QUALIFIZIERT);
		expect(je['ZGB Art. 647a Abs. 2']).toContain(JE_EINHEIT);
		expect(je['ZGB Art. 647c']).toContain(JE_EINHEIT);
		expect(NEU.wortlautErklaerung).toContain(JE_EINHEIT_ALLGEMEIN);
		// Ein Schlüssel der Vorfassung findet über `nachDieserFassung` den neuen Wortlaut.
		expect(nachDieserFassung(VOR.wortlautErklaerung)).toBe(NEU.wortlautErklaerung);
		expect(ERSETZUNGEN.reduce((n, [, , z]) => n + z, 0)).toBe(8);
	});

	it('auf der Website mit dem Reglement statt der Einstellung, an denselben Stellen', () => {
		expect(JE_EINHEIT_QUALIFIZIERT_WEBSITE).not.toContain('eingestellt');
		expect(JE_EINHEIT_ALLGEMEIN_WEBSITE).not.toContain('eingestellt');
		const skript = readFileSync('scripts/quorumsbaum-export.mjs', 'utf8');
		// Seit Schritt 7 zieht der Abzug die Fassung 2026-12-19, die diese Sätze unverändert trägt.
		// Seit Schritt 8 bezieht der Export die Fassung 2026-12-20.
		expect(skript).toContain("import { REGELWERK_2026_12_20 } from '../src/lib/rules/quorum-2026-12-20.ts';");
		expect(skript).toContain('.replaceAll(JE_EINHEIT_QUALIFIZIERT, JE_EINHEIT_QUALIFIZIERT_WEBSITE)');
		expect(skript).toContain('.replaceAll(JE_EINHEIT_ALLGEMEIN, JE_EINHEIT_ALLGEMEIN_WEBSITE);');
		// 4b an Art. 647b Abs. 1 und 647e Abs. 2 und die Grenzfallkarte Nutzung; Art. 647a Abs. 2 und 647c bleiben.
		expect(skript.split('${JE_EINHEIT_QUALIFIZIERT_WEBSITE}').length - 1).toBe(2);
		expect(skript.split('${JE_EINHEIT_WEBSITE}').length - 1).toBe(2);
	});

	it('lässt die Fassung 2026-12-15 unangetastet', () => {
		expect(JSON.stringify(VOR)).not.toContain(roh(JE_EINHEIT_QUALIFIZIERT));
		expect(JSON.stringify(VOR)).not.toContain('Gilt auch für das qualifizierte Mehr');
	});

	it('nennt das Häkchen an den Kerntexten: Rat zu L11, Seite «Lesarten» zu L13, Kasten am sicheren Weg', () => {
		const l11 = lesartVon('L11')!;
		expect(JSON.stringify(l11)).toContain(roh(L11_JE_EINHEIT_QUALIFIZIERT));
		expect(JSON.stringify(l11)).not.toContain(roh(L11_JE_EINHEIT));
		expect(lesartVon('L13')!.warumVorgabe).toContain(L11_JE_EINHEIT_ALLGEMEIN);
		expect(jeEinheitAmSicherenWeg(true)).toBe(L11_JE_EINHEIT_QUALIFIZIERT);
		expect(jeEinheitAmSicherenWeg(false)).toBe(L11_JE_EINHEIT);
		expect(qualifiziertAbDerFassung({ typ: 'qualifiziertes_mehr', fassung: '2026-12-16' })).toBe(true);
		expect(qualifiziertAbDerFassung({ typ: 'qualifiziertes_mehr', fassung: '2026-12-15' })).toBe(false);
		expect(qualifiziertAbDerFassung({ typ: 'einfaches_mehr', fassung: '2026-12-16' })).toBe(false);
	});
});

// ── Die Zählung ─────────────────────────────────────────────────────────────

/**
 * Partei A hat drei Wohnungen (je 100), B und C je eine (je 350). A stimmt Nein, B und C Ja. Je Einheit 2 von 5 Köpfen
 * (abgelehnt), je Eigentümer 2 von 3 (angenommen); Wertquoten 700 von 1000.
 */
const HAUS: Snapshot = {
	meetingId: 'v-1',
	takenAt: '2026-12-20T17:00:00.000Z',
	headCountMode: 'per_unit',
	parkingCountsAsHead: false,
	qualifiedPerUnit: false,
	headCountRuleSource: 'Art. 99 Reglement',
	tieBreak: 'keiner',
	totalQuota: 1000,
	parties: [
		{
			partyId: 'a',
			displayName: 'Partei A',
			representativeName: null,
			isCommunity: false,
			units: [1, 2, 3].map((i) => ({
				unitId: `a-${i}`,
				label: `Whg A${i}`,
				kind: 'unit' as const,
				countsAsHead: true,
				quota: 100
			}))
		},
		...['b', 'c'].map((p) => ({
			partyId: p,
			displayName: `Partei ${p.toUpperCase()}`,
			representativeName: null,
			isCommunity: false,
			units: [{ unitId: `${p}-1`, label: `Whg ${p}`, kind: 'unit' as const, countsAsHead: true, quota: 350 }]
		}))
	]
};

const QUALIFIZIERT: Erfordernis = {
	fassung: '2026-12-16',
	juristischGegengelesen: false,
	astId: 'a-verwaltung',
	knotenId: 'k-verwaltung-wichtig',
	typ: 'qualifiziertes_mehr',
	titel: 'Wichtigere Verwaltungshandlung',
	rechtsgrundlage: 'ZGB Art. 647b Abs. 1',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'alle_quoten',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	zustimmungBetroffenerNoetig: false,
	pfad: [],
	quelle: 'hergeleitet'
};

function stimmen(m: Snapshot, wahl: Record<string, VoteChoice>): Vote[] {
	return m.parties.flatMap((p) =>
		p.units.map((u) => ({
			partyId: p.partyId,
			unitId: u.unitId,
			choice: wahl[p.partyId],
			castAt: '2026-12-20T19:10:00.000Z',
			recordedByChair: false
		}))
	);
}

function lage(e: Erfordernis = QUALIFIZIERT, m: Snapshot = HAUS): Auszaehlungslage {
	return {
		momentaufnahme: m,
		erfordernis: e,
		stimmen: stimmen(m, { a: 'no', b: 'yes', c: 'yes' }),
		anwesende: m.parties.map((p) => p.partyId)
	};
}

describe('Das Kopfmehr eines qualifizierten Mehrs ohne Häkchen (Kriterium 3)', () => {
	it('zählt je Eigentümer: 2 Ja von 3 Köpfen, angenommen', () => {
		expect(zaehlweiseFuer(QUALIFIZIERT, HAUS)).toBe('per_owner');
		const a = zaehleAus(lage());
		expect(a.koepfe).toMatchObject({ ja: 2, basis: 3 });
		expect(a.angenommen).toBe(true);
	});

	it('zählt mit Häkchen je Einheit: 2 Ja von 5 Köpfen, abgelehnt', () => {
		const mit = { ...HAUS, qualifiedPerUnit: true };
		expect(zaehlweiseFuer(QUALIFIZIERT, mit)).toBe('per_unit');
		const a = zaehleAus(lage(QUALIFIZIERT, mit));
		expect(a.koepfe).toMatchObject({ ja: 2, basis: 5 });
		expect(a.angenommen).toBe(false);
	});

	it('liest ein fehlendes Häkchen als «nein», die Vorgabe', () => {
		const { qualifiedPerUnit: _weg, ...ohne } = HAUS;
		void _weg;
		expect(zaehlweiseFuer(QUALIFIZIERT, ohne)).toBe('per_owner');
	});

	it('lässt ältere Fassungen, das einfache Mehr, ein Reglementsmehr und «je Eigentümer» wie sie sind', () => {
		expect(zaehlweiseFuer({ ...QUALIFIZIERT, fassung: '2026-12-15' }, HAUS)).toBe('per_unit');
		expect(zaehleAus(lage({ ...QUALIFIZIERT, fassung: '2026-12-15' })).angenommen).toBe(false);
		expect(zaehlweiseFuer({ ...QUALIFIZIERT, typ: 'einfaches_mehr' }, HAUS)).toBe('per_unit');
		// Entscheid 0087, «Nur Gesetzesmehr».
		const regel: Erfordernis = { ...QUALIFIZIERT, typ: 'reglementsmehr', vorschlagTyp: 'qualifiziertes_mehr' };
		expect(zaehlweiseFuer(regel, HAUS)).toBe('per_unit');
		expect(zaehlweiseFuer(QUALIFIZIERT, { ...HAUS, headCountMode: 'per_owner' })).toBe('per_owner');
		expect(qualifiziertJeEigentuemer(QUALIFIZIERT, { ...HAUS, headCountMode: 'per_owner' })).toBe(false);
	});

	it('zeigt die Kopfstimmen der Partei und das Zahlenbeispiel nach derselben Zählweise', () => {
		expect(kopfstimmenAn(HAUS.parties[0], QUALIFIZIERT, HAUS)).toBe(1);
		expect(kopfstimmenAn(HAUS.parties[0], QUALIFIZIERT, { ...HAUS, qualifiedPerUnit: true })).toBe(3);
		const zahlen = { kopfstimmen: 5, eigentuemer: 3, gesamtquote: 1000, zaehlweise: 'per_unit' as const };
		expect(kennzahlenNachZaehlweise(QUALIFIZIERT, zahlen)).toMatchObject({ kopfstimmen: 3, zaehlweise: 'per_owner' });
		expect(kennzahlenNachZaehlweise(QUALIFIZIERT, { ...zahlen, qualifiedPerUnit: true })).toMatchObject({
			kopfstimmen: 5
		});
	});
});

describe('Zusammenspiel mit Block A (Kriterium 4)', () => {
	/** Partei P hat nur einen Parkplatz; «Nebenobjekte tragen keine Kopfstimme». */
	const MIT_PARKPLATZ: Snapshot = {
		...HAUS,
		parties: [
			...HAUS.parties,
			{
				partyId: 'p',
				displayName: 'Partei P',
				representativeName: null,
				isCommunity: false,
				units: [{ unitId: 'p-1', label: 'Platz 1', kind: 'parking', countsAsHead: true, quota: 0 }]
			}
		]
	};

	it('ohne Häkchen zählt das qualifizierte Kopfmehr je Eigentümer, die zweite Rechnung betrifft niemanden', () => {
		expect(parteienOhneKopfstimme({ erfordernis: QUALIFIZIERT, momentaufnahme: MIT_PARKPLATZ })).toBe(0);
		expect(zaehleAus(lage(QUALIFIZIERT, MIT_PARKPLATZ)).ohneKopfstimme).toBeUndefined();
	});

	it('mit Häkchen bleibt sie (Gegenprobe)', () => {
		const mit = { ...MIT_PARKPLATZ, qualifiedPerUnit: true };
		expect(parteienOhneKopfstimme({ erfordernis: QUALIFIZIERT, momentaufnahme: mit })).toBe(1);
	});
});

describe('Auszählmappe (Codeprüfung K6 Block B, H1)', () => {
	/** Eine Einsprache nach L3 «je Eigentümer» (Fassung ab 2026-10-28), für den Mischfall (Durchgang 2, N3). */
	const EINSPRACHE: Erfordernis = {
		...QUALIFIZIERT,
		knotenId: 'k-einsprache',
		typ: 'einfaches_mehr',
		titel: 'Einsprache',
		rechtsgrundlage: 'ZGB Art. 712c Abs. 2 und 3',
		quotenbasis: 'keine',
		quotenSchwelle: null,
		einspracheLesart: 'je_eigentuemer'
	};
	const mappe = (m: Snapshot, mitEinsprache = false) =>
		JSON.stringify(
			baueAuszaehlmappe({
				gemeinschaftName: 'Prüf (erfunden)',
				datum: '20. Dezember 2026',
				uhrzeit: '19:00',
				ort: 'Saal',
				gesamtquote: 1000,
				jeEinheit: true,
				parteien: m.parties.map((p) => ({
					name: p.displayName,
					kopfstimmen: p.units.length,
					kopfstimmenJeEigentuemer: 1,
					wertquote: p.units.reduce((s, u) => s + u.quota, 0)
				})),
				posten: [
					mappenpostenAus({ nummer: '1', titel: 'Neue Heizung' }, QUALIFIZIERT, m, {
						neuAnZweiter: false,
						wahl: 'erste'
					})!,
					...(mitEinsprache
						? [mappenpostenAus({ nummer: '2', titel: 'Einsprache' }, EINSPRACHE, m, { neuAnZweiter: false, wahl: 'erste' })!]
						: [])
				]
			})
		);

	it('rechnet ohne Häkchen mit der Spalte je Eigentümer und nennt das qualifizierte Mehr, nicht die Einsprache', () => {
		const ohne = mappe(HAUS);
		expect(ohne).toContain('Stimme je Eigentümer');
		expect(ohne).toContain(roh(MAPPE_QUALIFIZIERT_JE_EIGENTUEMER));
		expect(ohne).not.toContain('Bei der Einsprache');
	});

	it('nennt mit einer Einsprache nach L3 beide Sätze, jeden für seinen Fall', () => {
		const beide = mappe(HAUS, true);
		expect(beide).toContain(roh(MAPPE_QUALIFIZIERT_JE_EIGENTUEMER));
		expect(beide).toContain('Bei der Einsprache hat nach der Einstellung Ihrer Gemeinschaft jeder Eigentümer eine Stimme.');
		// Mit Häkchen zählt nur die Einsprache je Eigentümer.
		const nurEinsprache = mappe({ ...HAUS, qualifiedPerUnit: true }, true);
		expect(nurEinsprache).not.toContain(roh(MAPPE_QUALIFIZIERT_JE_EIGENTUEMER));
		expect(nurEinsprache).toContain('Bei der Einsprache hat nach der Einstellung Ihrer Gemeinschaft jeder Eigentümer eine Stimme.');
	});

	it('mit Häkchen ohne die zweite Spalte und ohne den Satz', () => {
		const mit = mappe({ ...HAUS, qualifiedPerUnit: true });
		expect(mit).not.toContain(roh(MAPPE_QUALIFIZIERT_JE_EIGENTUEMER));
		expect(mit).not.toContain('Bei der Einsprache');
	});
});

describe('Protokoll und Kasten', () => {
	it('nennt die Zählung je Eigentümer an der Zeile des Traktandums, ohne Einstellung (Entscheid 0062)', () => {
		expect(qualifiziertProtokollsatz(QUALIFIZIERT, HAUS)).toBe(QUALIFIZIERT_JE_EIGENTUEMER_PROTOKOLL);
		expect(qualifiziertProtokollsatz(QUALIFIZIERT, { ...HAUS, qualifiedPerUnit: true })).toBeNull();
		expect(qualifiziertProtokollsatz({ ...QUALIFIZIERT, fassung: '2026-12-15' }, HAUS)).toBeNull();
		expect(QUALIFIZIERT_JE_EIGENTUEMER_PROTOKOLL).not.toContain('Einstellung');
	});

	it('nennt das qualifizierte Mehr im Kopf nur, wo eine Zeile es sagt', () => {
		const ohne = zaehlweiseImKopf('per_unit', false, 'Art. 14');
		expect(ohne).toContain('Nur an der Einsprache kann eine andere gelten; die Zeile des Traktandums sagt es.');
		const mit = zaehlweiseImKopf('per_unit', false, 'Art. 14', false, true);
		expect(mit).toContain('An der Einsprache und beim qualifizierten Mehr kann eine andere gelten');
		expect(zaehlweiseImKopf('per_owner', false, null, false, true)).not.toContain('qualifizierten');
	});

	it('sagt im Kasten «So wird gezählt», was gilt', () => {
		expect(qualifiziertInWorten(false)).toBe(
			'Beim qualifizierten Mehr nach dem Gesetz zählt eine Kopfstimme je Eigentümer, an Traktanden ab der Fassung 2026-12-16 des Regelwerks. Die Fassung eines Traktandums steht auf der Seite zu seinem Erfordernis unter «Bisher gesetzt».'
		);
		expect(qualifiziertInWorten(true)).toBe('Die Zählung je Einheit gilt auch für das qualifizierte Mehr.');
	});
});

/*
 * Kriterium 2: Der Satz an der Maske ist Rechtstext und so abgenommen, wie er in
 * `quellen/pruefung/zu-pruefen-2026-11-27-votum-k6b-runde2.md`, Stelle 1, steht (Laien- und Fachprüfung Runde 2,
 * «erledigt» bzw. «kein Befund»). Bis zur Featureprüfung K6 hielt ihn kein Test fest: «genügt dafür nicht sicher» zu
 * «genügt dafür sicher» blieb grün. Wer ihn ändert, ändert diesen Test bewusst und legt den Satz neu zur Prüfung vor.
 */
describe('Der Satz an der Maske (Kriterium 2)', () => {
	it('steht im geprüften Wortlaut', () => {
		expect(QUALIFIZIERT_JE_EINHEIT_BESCHRIFTUNG).toBe('Gilt auch für das qualifizierte Mehr');
		expect(QUALIFIZIERT_JE_EINHEIT_HILFE).toBe(
			// Seit Schritt 7 (S4-2) der erste Satz geteilt, er hatte 197 Zeichen.
			'Setzen Sie den Haken nur, wenn Ihr Reglement die Stimme je Einheit klar auch für das qualifizierte Mehr ' +
				'vorsieht. Klar ist es etwa, wenn es diese Beschlüsse nennt oder die Stimme ausdrücklich für alle Beschlüsse gibt. Ein ' +
				'allgemeiner Satz wie «Jede Einheit hat eine Stimme» genügt dafür nicht sicher; lassen Sie den Haken dann ' +
				'leer, und Votum zählt dort eine Kopfstimme je Eigentümer.'
		);
	});
});

describe('Die Einstellung der Gemeinschaft (Kriterium 1)', () => {
	const GRUND: GemeinschaftEingabe = {
		name: 'Musterweg 3',
		quotaDenominator: 1000,
		headCountMode: 'per_unit',
		parkingCountsAsHead: false,
		parentStwegId: null
	};

	it('ist ohne Angabe «nein» und bei «je Eigentümer» immer «nein»', () => {
		expect(pruefeGemeinschaft(GRUND).qualifiedPerUnit).toBe(false);
		expect(pruefeGemeinschaft({ ...GRUND, qualifiedPerUnit: true }).qualifiedPerUnit).toBe(true);
		expect(
			pruefeGemeinschaft({ ...GRUND, headCountMode: 'per_owner', qualifiedPerUnit: true }).qualifiedPerUnit
		).toBe(false);
	});

	it('kommt in den Verlauf, wenn sie sich ändert', () => {
		const bisher = legeGemeinschaftAn('s1', 'op1', GRUND).ergebnis;
		const u = aendereGemeinschaft(bisher, { ...GRUND, qualifiedPerUnit: true });
		const felder = u.ereignisse[0].angaben?.felder as Record<string, unknown>;
		expect(felder.qualifiedPerUnit).toEqual({ vorher: false, nachher: true });
	});
});
