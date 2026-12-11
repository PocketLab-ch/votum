/**
 * Block (c3f) der Kaskade `2026-11-19-votum-pendenzen-kaskade.md` («Schnitt von (c3e)», «Schnitt von (c3f)»): kein
 * Stichentscheid der Verwaltung in eigener Sache (Migration 203). Fachfragen
 * `quellen/pruefung/berichte/2026-11-27-votum-c3f-fachfrage-fach.md`.
 *
 * Was hier gilt: Der Eintrag wirkt nur unter der Regel «der Verwalter entscheidet», löst den Gleichstand nach dem
 * Gesetz als Ablehnung auf und ist kein Stichentscheid (`durchStichentscheid` falsch). Die Warnung hängt am Häkchen L8
 * und nur am offenen Gleichstand (Entscheid des Auftraggebers 27.11.2026: warnen, nicht sperren).
 */
import { describe, expect, it } from 'vitest';
import {
	KEIN_STICHENTSCHEID_FOLGE,
	WARNUNG_VERWALTUNG_IN_EIGENER_SACHE,
	ergebnisInWorten,
	ergebnislage,
	ergebniswertung,
	zaehleAus,
	zaehleSummenAus,
	type Auszaehlungslage
} from '#lib/domain/auszaehlung.js';
import type { Erfordernis } from '#lib/domain/entscheidbaum.js';
import type { Snapshot, Vote, VoteChoice } from '#lib/domain/types.js';
import { ausFestschreibung, festschreibung } from '#lib/domain/festschreibung.js';
import { keinStichentscheidZeile } from '#lib/domain/protokoll.js';
import {
	KEIN_STICHENTSCHEID_RAT,
	STICHENTSCHEID_VERWALTER_UMSTRITTEN,
	STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG,
	VERMERK_GESCHAEFT_DER_VERWALTUNG
} from '#lib/domain/auszaehlung.js';
import { stichentscheidMappensatz } from '#lib/domain/auszaehlmappe.js';
import {
	EIGENE_SACHE_EINTRAG,
	EIGENE_SACHE_IM_VORSITZ,
	EIGENE_SACHE_BEHARREN,
	VORLESEN_EIGENE_SACHE,
	eigeneSacheKartensatz,
	gleichstandInZahlen
} from '#lib/domain/auszaehlung.js';
import { stichentscheidInWorten } from '#lib/domain/gemeinschaft.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';

const EINFACHES_MEHR: Erfordernis = {
	fassung: '2026-07-30',
	juristischGegengelesen: false,
	astId: 'a-verwaltung',
	knotenId: 'k-verwaltung-gewoehnlich',
	typ: 'einfaches_mehr',
	titel: 'Einfaches Mehr',
	rechtsgrundlage: 'ZGB Art. 712m Abs. 2',
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'keine',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenSchwelle: null,
	zustimmungBetroffenerNoetig: false,
	pfad: [],
	quelle: 'hergeleitet'
};

function momentaufnahme(regel: Snapshot['tieBreak']): Snapshot {
	return {
		meetingId: 'v-1',
		takenAt: '2026-11-27T17:00:00.000Z',
		headCountMode: 'per_unit',
		parkingCountsAsHead: true,
		headCountRuleSource: null,
		tieBreak: regel,
		totalQuota: 1000,
		parties: ['Einheit Nord', 'Einheit Süd'].map((name, i) => ({
			partyId: `p${i + 1}`,
			displayName: name,
			representativeName: null,
			isCommunity: false,
			units: [{ unitId: `p${i + 1}-u1`, label: name, kind: 'unit' as const, countsAsHead: true, quota: 500 }]
		}))
	};
}

function stimme(parteiId: string, wahl: VoteChoice): Vote {
	return { partyId: parteiId, unitId: `${parteiId}-u1`, choice: wahl, castAt: '2026-11-27T19:10:00.000Z', recordedByChair: false };
}

/** Ein Ja, ein Nein: Gleichstand beim einfachen Mehr nach Köpfen. */
function gleichstand(regel: Snapshot['tieBreak'], dazu: Partial<Auszaehlungslage> = {}): Auszaehlungslage {
	const m = momentaufnahme(regel);
	return {
		momentaufnahme: m,
		erfordernis: EINFACHES_MEHR,
		stimmen: [stimme('p1', 'yes'), stimme('p2', 'no')],
		anwesende: ['p1', 'p2'],
		...dazu
	};
}

const KEIN = { wer: 'Vorsitz Probe' };

describe('Kein Stichentscheid unter der Regel «der Verwalter entscheidet»', () => {
	it('ohne Eintrag bleibt der Gleichstand offen', () => {
		const a = zaehleAus(gleichstand('verwalter'));
		expect(a.stichentscheidOffen).toBe(true);
		expect(a.ohneStichentscheid).toBeUndefined();
		expect(ergebnislage(a)).toBe('offen');
	});

	it('mit dem Eintrag abgelehnt nach dem Gesetz, ohne dass jemand entschieden hat', () => {
		const a = zaehleAus(gleichstand('verwalter', { keinStichentscheid: KEIN }));
		expect(a.stichentscheidOffen).toBe(false);
		expect(a.durchStichentscheid).toBe(false);
		expect(a.ohneStichentscheid).toBe(true);
		expect(a.stichentscheidArt).toBe('verwalter');
		expect(a.angenommen).toBe(false);
		expect(ergebnislage(a)).toBe('abgelehnt');
		// Leinwand: der Gleichstand mit Zahlen und warum er nicht aufgelöst wurde, kein «entschied der Verwalter».
		const leinwand = ergebnisInWorten(a, EINFACHES_MEHR);
		expect(leinwand).toContain('Stimmengleichheit bei 1 zu 1 Kopfstimmen.');
		expect(leinwand).toContain(KEIN_STICHENTSCHEID_FOLGE);
		expect(leinwand).not.toContain('entschieden');
		// Protokoll: ohne Namen, mit dem Grund.
		const protokoll = ergebniswertung(a, EINFACHES_MEHR);
		expect(protokoll).toContain('gab es keinen Stichentscheid der Verwaltung');
		expect(protokoll).not.toContain('entschied nach dem Reglement der Verwalter');
		// Hinweis an der Leitung: wer es festgestellt hat.
		expect(a.hinweise.join(' ')).toContain('Vorsitz Probe hat festgestellt');
	});

	it('geheim ohne die Zahlen', () => {
		const a = zaehleAus(gleichstand('verwalter', { keinStichentscheid: KEIN, geheim: true }));
		expect(a.ohneStichentscheid).toBe(true);
		expect(a.hinweise.join(' ')).not.toMatch(/\(1 zu 1\)/);
		expect(ergebnisInWorten(a, EINFACHES_MEHR)).not.toMatch(/1 zu 1/);
	});

	it('auch als zweite Stufe nach gleichen Wertquoten', () => {
		const a = zaehleAus(gleichstand('wertquote_verwalter', { keinStichentscheid: KEIN }));
		expect(a.ohneStichentscheid).toBe(true);
		expect(a.angenommen).toBe(false);
		expect(a.stichentscheidOffen).toBe(false);
	});

	it('auch bei der Handzählung', () => {
		const { stimmen: _s, ...ohne } = gleichstand('verwalter', { keinStichentscheid: KEIN });
		const a = zaehleSummenAus(ohne, { ja: 1, nein: 1, enthaltung: 0 });
		expect(a.ohneStichentscheid).toBe(true);
		expect(a.stichentscheidOffen).toBe(false);
		expect(ergebnislage(a)).toBe('abgelehnt');
	});

	it('ein eingetragener Stichentscheid geht vor; der Eintrag bleibt dann ohne Wirkung', () => {
		const a = zaehleAus(
			gleichstand('verwalter', { stichentscheid: { wahl: 'yes', wer: 'Verwaltung Probe' }, keinStichentscheid: KEIN })
		);
		expect(a.durchStichentscheid).toBe(true);
		expect(a.ohneStichentscheid).toBeUndefined();
		expect(a.angenommen).toBe(true);
	});

	it('bleibt über die Festschreibung erhalten', () => {
		const a = zaehleAus(gleichstand('verwalter', { keinStichentscheid: KEIN }));
		expect(ausFestschreibung(JSON.parse(JSON.stringify(festschreibung(a))))?.ohneStichentscheid).toBe(true);
	});
});

describe('Beim Vorsitz wirkt der Eintrag nicht (Entscheid des Auftraggebers 27.11.2026)', () => {
	it('der Gleichstand bleibt offen; der Weg ist ein anderer Vorsitz', () => {
		const a = zaehleAus(gleichstand('vorsitz', { keinStichentscheid: KEIN }));
		expect(a.stichentscheidOffen).toBe(true);
		expect(a.ohneStichentscheid).toBeUndefined();
	});
});

describe('Die Warnung am Traktandum mit dem Häkchen L8', () => {
	it('nur beim Verwalter, nur am offenen Gleichstand, vor dem übrigen Hinweis', () => {
		const offen = zaehleAus(gleichstand('verwalter', { verwaltungsGeschaeft: true }));
		expect(offen.stichentscheidInEigenerSache).toBe(true);
		const hinweis = offen.hinweise.find((h) => h.includes('Gleichstand bei den Kopfstimmen'))!;
		expect(hinweis).toContain(WARNUNG_VERWALTUNG_IN_EIGENER_SACHE);
		// Runde 1 (Laien C3F-L-2, L-4; Fach C3F-R1-F-1): ein Weg, kein zweiter daneben, und der Satz für den Saal passt.
		expect(hinweis).toContain(`Sie können sagen: «${VORLESEN_EIGENE_SACHE}».`);
		expect(hinweis).toContain(EIGENE_SACHE_EINTRAG);
		expect(hinweis).toContain(EIGENE_SACHE_IM_VORSITZ);
		// Runde 2 (Laien C3F-R2-L-5): erst den Saal fragen, dann eintragen; kein Befehl zum Eintragen des Stichentscheids.
		expect(hinweis.indexOf('Fragen Sie vor dem Eintrag den Saal')).toBeLessThan(hinweis.indexOf(EIGENE_SACHE_EINTRAG));
		expect(hinweis).not.toContain('Tragen Sie ihren Stichentscheid trotzdem ein');
		// Seit c3g im eigenen Satz zum Beharren der Verwaltung (Laien C3F-R3-L-6), gleich hinter der Frage an den Saal;
		// wer feststellt und der andere Vorsitz davor, der Eintrag zuletzt.
		expect(EIGENE_SACHE_BEHARREN).toContain('empfohlen ist es nicht');
		const stelle = (t: string) => hinweis.indexOf(t);
		expect(stelle(EIGENE_SACHE_IM_VORSITZ)).toBeLessThan(stelle('Fragen Sie vor dem Eintrag den Saal'));
		expect(stelle(`«${VORLESEN_EIGENE_SACHE}»`)).toBeLessThan(stelle(EIGENE_SACHE_BEHARREN));
		expect(stelle(EIGENE_SACHE_BEHARREN)).toBeLessThan(stelle(EIGENE_SACHE_EINTRAG));
		expect(hinweis).not.toContain('Votum empfiehlt die Ablehnung');
		expect(hinweis).not.toContain('Tragen Sie den Stichentscheid danach ein');
		expect(hinweis).not.toContain('entscheidet nach unserem Reglement die Verwaltung');

		const ohneHaekchen = zaehleAus(gleichstand('verwalter'));
		expect(ohneHaekchen.stichentscheidInEigenerSache).toBeUndefined();
		expect(ohneHaekchen.hinweise.join(' ')).not.toContain(WARNUNG_VERWALTUNG_IN_EIGENER_SACHE);

		const vorsitz = zaehleAus(gleichstand('vorsitz', { verwaltungsGeschaeft: true }));
		expect(vorsitz.stichentscheidInEigenerSache).toBeUndefined();

		// Nach dem Eintrag nicht mehr: Festgeschrieben wird nur, was nicht offen ist.
		const danach = zaehleAus(gleichstand('verwalter', { verwaltungsGeschaeft: true, keinStichentscheid: KEIN }));
		expect(danach.stichentscheidInEigenerSache).toBeUndefined();
		const entschieden = zaehleAus(
			gleichstand('verwalter', { verwaltungsGeschaeft: true, stichentscheid: { wahl: 'yes', wer: 'Verwaltung Probe' } })
		);
		expect(entschieden.stichentscheidInEigenerSache).toBeUndefined();
	});
});

describe('Die Zeile im Protokoll', () => {
	it('mit dem Namen dessen, der es festgestellt hat, und dem Gleichstand am Abend', () => {
		expect(keinStichentscheidZeile({ wer: 'Vorsitz Probe', begruendung: null })).toBe(
			'- Bei Stimmengleichheit kein Stichentscheid, festgestellt von Vorsitz Probe'
		);
		expect(keinStichentscheidZeile({ wer: 'Vorsitz Probe', begruendung: 'Entlastung' }, '1 zu 1 Kopfstimmen')).toBe(
			'- Bei Stimmengleichheit (1 zu 1 Kopfstimmen) kein Stichentscheid, festgestellt von Vorsitz Probe. Begründung: Entlastung'
		);
	});
});

describe('Der Wortlaut nach der Fachfrage (C3F-F-…)', () => {
	it('die Warnung begründet beide Fälle, mit und ohne Eigentum (C3F-F-2-1)', () => {
		expect(WARNUNG_VERWALTUNG_IN_EIGENER_SACHE).toContain('Ist sie Eigentümerin, ist sie hier vom Stimmrecht ausgeschlossen');
		expect(WARNUNG_VERWALTUNG_IN_EIGENER_SACHE).toContain('Ist sie es nicht, ist ihr Stichentscheid schon sonst umstritten');
		expect(WARNUNG_VERWALTUNG_IN_EIGENER_SACHE).toContain('Dass sie deshalb keinen Stichentscheid gibt, ist eine Folgerung:');
	});

	it('das Ergebnis heisst «abgelehnt», nicht «nicht gefasst» (C3F-F-1-1)', () => {
		expect(KEIN_STICHENTSCHEID_FOLGE).toContain('Ohne Stichentscheid ist der Antrag bei Stimmengleichheit abgelehnt, wie nach dem Gesetz.');
		expect(KEIN_STICHENTSCHEID_FOLGE).not.toContain('nicht gefasst');
		const a = zaehleAus(gleichstand('verwalter', { keinStichentscheid: KEIN }));
		expect(ergebniswertung(a, EINFACHES_MEHR)).not.toContain('nicht gefasst');
	});

	it('«auch als Eigentümerin» ist weg; der Ausschluss vom Stimmrecht nur bei der Eigentümerin (C3D-R5-F-2)', () => {
		for (const t of [STICHENTSCHEID_VERWALTER_UMSTRITTEN, STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG]) {
			expect(t).not.toContain('auch als Eigentümerin');
			expect(t).toContain('Als Eigentümerin ist sie dabei vom Stimmrecht ausgeschlossen');
			expect(t).toContain('Dass sie dann keinen Stichentscheid gibt, ist eine Folgerung.');
		}
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN).toContain('Votum hat dafür den Eintrag «Kein Stichentscheid»');
		// In der Maske der Gemeinschaft das Häkchen statt des Eintrags (Fach C3F, 3.2).
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG).toContain('Setzen Sie an solchen Traktanden das Häkchen');
	});

	it('der Vermerk im Protokoll, wenn die Verwaltung trotz Häkchen entscheidet (C3F-F-2-2)', () => {
		const trotzdem = zaehleAus(
			gleichstand('verwalter', { verwaltungsGeschaeft: true, stichentscheid: { wahl: 'yes', wer: 'Verwaltung Probe' } })
		);
		expect((trotzdem.protokollhinweise ?? []).map((h) => h.satz)).toContain(VERMERK_GESCHAEFT_DER_VERWALTUNG);
		const ohneHaekchen = zaehleAus(gleichstand('verwalter', { stichentscheid: { wahl: 'yes', wer: 'Verwaltung Probe' } }));
		expect((ohneHaekchen.protokollhinweise ?? []).map((h) => h.satz)).not.toContain(VERMERK_GESCHAEFT_DER_VERWALTUNG);
		const vorsitz = zaehleAus(
			gleichstand('vorsitz', { verwaltungsGeschaeft: true, stichentscheid: { wahl: 'yes', wer: 'Vorsitz Probe' } })
		);
		expect((vorsitz.protokollhinweise ?? []).map((h) => h.satz)).not.toContain(VERMERK_GESCHAEFT_DER_VERWALTUNG);
	});

	it('die Mappe: eigene Sache beim Verwalter, anderer Vorsitz bei der Verwaltung im Vorsitz (C3F-F-4-1, F-4-2)', () => {
		const verwalter = stichentscheidMappensatz('verwalter');
		expect(verwalter).toContain('Ist die Verwaltung eine Firma, zählt nur, ob der Firma selbst eine Einheit gehört.');
		// Seit c3g mit dem Rechtsstreit und in zwei Sätzen (Fach C3G-R2-F-3).
		expect(verwalter).toContain('gibt sie keinen Stichentscheid. Der Antrag ist dann abgelehnt; das ist eine Folgerung.');
		expect(verwalter).toContain('Wer das anders sieht, sagt es jetzt; ich halte es mit Namen fest.');
		expect(verwalter).toContain('Wer schweigt, kann das Recht verlieren, den Beschluss deswegen anzufechten».');
		expect(verwalter).toContain('Schreiben Sie jeden Widerspruch mit Name und Uhrzeit auf das Blatt');
		expect(verwalter).toContain('Nennt Ihr Reglement für diesen Fall eine andere Person, entscheidet sie.');
		// Runde 1 (Laien C3F-L-1, Fach C3F-R1-F-2): die Ausnahme vor «lassen Sie den Verwalter … entscheiden».
		expect(verwalter.indexOf('Geht es um die Entschädigung der Verwaltung')).toBeLessThan(
			verwalter.indexOf('lassen Sie den Verwalter gleich im Saal entscheiden')
		);
		expect(verwalter).toContain(`«${VORLESEN_EIGENE_SACHE}»`);
		const vorsitz = stichentscheidMappensatz('vorsitz');
		expect(vorsitz).toContain('Lassen Sie für ein solches Traktandum schon vor der Abstimmung einen anderen Vorsitz bestimmen');
		expect(vorsitz).toContain('Findet sich keiner oder lehnt die Versammlung den Wechsel ab, ist der Antrag abgelehnt (Folgerung).');
		expect(vorsitz).not.toContain('gibt sie keinen Stichentscheid. Der Antrag ist dann abgelehnt');
	});

	it('der Kopfsatz der Auswertung: bedingt, mit dem Eigentümer, die eigene Sache nur mit Anlass (C3F-F-5-1, 5.2)', () => {
		const ohne = stichentscheidInWorten('verwalter', 'Art. 7')!;
		expect(ohne).toContain('Umstritten ist der Stichentscheid eines Verwalters, der nicht selbst Eigentümer in dieser Gemeinschaft ist');
		expect(ohne).toContain('Ist er es, richtet der Kommentar den Einwand nicht gegen ihn; geklärt ist die Frage damit nicht');
		expect(ohne).not.toContain('Entschädigung');
		const mit = stichentscheidInWorten('verwalter', 'Art. 7', true)!;
		expect(mit).toContain('gibt er keinen Stichentscheid, weil es dann um seine eigene Sache geht; das ist eine Folgerung');
	});

	it('vor der Abstimmung der Satz zum Gleichstand, nur mit Häkchen und wo eine Person entscheidet (Laien C3F-L-6)', () => {
		expect(eigeneSacheKartensatz(EINFACHES_MEHR, 'verwalter', true)).toContain('gibt sie keinen Stichentscheid');
		expect(eigeneSacheKartensatz(EINFACHES_MEHR, 'wertquote_verwalter', true)).toContain('gibt sie keinen Stichentscheid');
		expect(eigeneSacheKartensatz(EINFACHES_MEHR, 'vorsitz', true)).toContain('anderen Vorsitz bestimmen');
		expect(eigeneSacheKartensatz(EINFACHES_MEHR, 'verwalter', false)).toBeNull();
		expect(eigeneSacheKartensatz(EINFACHES_MEHR, 'wertquote', true)).toBeNull();
		expect(eigeneSacheKartensatz(EINFACHES_MEHR, 'keiner', true)).toBeNull();
		// Beim qualifizierten Mehr gibt es keinen Stichentscheid, also nichts anzusagen.
		const qualifiziert: Erfordernis = {
			...EINFACHES_MEHR,
			typ: 'qualifiziertes_mehr',
			quotenbasis: 'alle_quoten',
			quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' }
		};
		expect(eigeneSacheKartensatz(qualifiziert, 'verwalter', true)).toBeNull();
	});

	it('aus der Codeprüfung: Kaskade, Wand, Zahlen am Abend, gleiche Wertquoten (M1, M2, N1, N2)', () => {
		// M1: Bei der Kaskade entscheiden zuerst die Wertquoten.
		expect(eigeneSacheKartensatz(EINFACHES_MEHR, 'wertquote_verwalter', true)).toContain(
			'Stehen bei der Abstimmung Köpfe und Wertquoten gleich'
		);
		expect(eigeneSacheKartensatz(EINFACHES_MEHR, 'verwalter', true)).not.toContain('Wertquoten gleich');
		// N7: Wo nur die Wertquoten zählen, nicht «Köpfe und Wertquoten».
		const nurQuoten: Erfordernis = {
			...EINFACHES_MEHR,
			kopfSchwelle: null,
			quotenbasis: 'anwesend_vertreten',
			quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' }
		};
		const satz = eigeneSacheKartensatz(nurQuoten, 'wertquote_verwalter', true);
		expect(satz).not.toBeNull();
		expect(satz).toContain('die Wertquoten gleich, nach denen hier allein gezählt wird');
		expect(satz).not.toContain('Köpfe und Wertquoten');
		// M2: An der Wand nicht «entscheidet der Verwalter», solange die Leitung im Saal das Gegenteil sagt.
		const offen = zaehleAus(gleichstand('verwalter', { verwaltungsGeschaeft: true }));
		expect(ergebnisInWorten(offen, EINFACHES_MEHR)).toContain('Das Traktandum betrifft die Verwaltung selbst');
		expect(ergebnisInWorten(offen, EINFACHES_MEHR)).not.toContain('entscheidet der Verwalter');
		expect(ergebnisInWorten(zaehleAus(gleichstand('verwalter')), EINFACHES_MEHR)).toContain('entscheidet der Verwalter');
		// N1: die Zahlen für die Zeile am Abend.
		const ohne = zaehleAus(gleichstand('verwalter', { keinStichentscheid: KEIN }));
		expect(gleichstandInZahlen(ohne)).toBe('1 zu 1 Kopfstimmen');
		expect(gleichstandInZahlen(zaehleAus(gleichstand('verwalter', { keinStichentscheid: KEIN, geheim: true })))).toBeNull();
		// N2: bei der Kaskade die gleichen Wertquoten.
		const kaskade = zaehleAus(gleichstand('wertquote_verwalter', { keinStichentscheid: KEIN }));
		expect(ergebniswertung(kaskade, EINFACHES_MEHR)).toContain('und gleichen Wertquoten (500 zu 500)');
		expect(ergebnisInWorten(kaskade, EINFACHES_MEHR)).toContain('Auch die Wertquoten standen gleich, 500 zu 500.');
	});

	it('jeder neue Satz bleibt unter der Satzlänge', () => {
		const texte = [
			WARNUNG_VERWALTUNG_IN_EIGENER_SACHE,
			KEIN_STICHENTSCHEID_FOLGE,
			KEIN_STICHENTSCHEID_RAT,
			VERMERK_GESCHAEFT_DER_VERWALTUNG,
			EIGENE_SACHE_EINTRAG,
			EIGENE_SACHE_IM_VORSITZ,
			EIGENE_SACHE_BEHARREN,
			VORLESEN_EIGENE_SACHE,
			STICHENTSCHEID_VERWALTER_UMSTRITTEN,
			STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG,
			stichentscheidInWorten('verwalter', 'Art. 7', true)!,
			eigeneSacheKartensatz(EINFACHES_MEHR, 'verwalter', true)!,
			eigeneSacheKartensatz(EINFACHES_MEHR, 'vorsitz', true)!,
			eigeneSacheKartensatz(EINFACHES_MEHR, 'wertquote_verwalter', true)!,
			ergebnisInWorten(zaehleAus(gleichstand('verwalter', { verwaltungsGeschaeft: true })), EINFACHES_MEHR),
			ergebnisInWorten(zaehleAus(gleichstand('wertquote_verwalter', { keinStichentscheid: KEIN })), EINFACHES_MEHR),
			KEIN_STICHENTSCHEID_RAT,
			zaehleAus(gleichstand('verwalter', { verwaltungsGeschaeft: true })).hinweise.join(' ')
		];
		for (const t of texte) for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		// In der Mappe nur die Sätze aus Block c3f; der Bestand hat eigene, längere (Pendenz nicht dieses Blocks).
		const neu = /Firma|Entschädigung|Widerspruch|anderen Vorsitz|andere Person|Bei diesem Traktandum|Sie gibt deshalb|Wer das anders|Findet sich|diese Person entscheidet|vom Stimmrecht ausgeschlossen/;
		for (const t of [stichentscheidMappensatz('verwalter'), stichentscheidMappensatz('vorsitz')]) {
			for (const s of saetze(t).filter((x) => neu.test(x))) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		}
	});
});
