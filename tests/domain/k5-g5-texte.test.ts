/**
 * K5, Gruppe 5 (21.11.2026): Sätze zur Einsprache (L3) und zu Mitberechtigten.
 *
 * Je Nummer des Auftrags `.auftraege/2026-11-21-votum-k5-gruppe5-*.md`:
 *
 * - Nr 135: `nachAblehnung` an L3 sagt, was die Leitung am Abend tut, wenn
 *   niemand erreichbar ist (nur, was Rz. 190 ad Art. 712c trägt).
 * - Nr 137: Die Erklärung der Handzählung sagt, dass der Betroffene selbst die
 *   Hand nicht hebt, und dass jede Zählung in ihr eigenes Feld gehört.
 * - Nr 138: Der Rat zur Erfassung nennt die Zeit «vor der Abstimmung».
 * - Nr 139: L2 hat einen eigenen Rat nach einer Annahme, die nach der anderen
 *   Lesart scheiterte; der Satz zu L1 auf der Karte steht nur, wenn jemand im
 *   Ausstand ist (`mitAusstand`).
 * - Nr 140: Die Auszählmappe nennt, wer die Einsprache überbringt (wie die
 *   Karte nach der Annahme).
 * - Nr 146: Die Karte sagt «im Saal bekanntgeben», nicht «verkünden» (die
 *   Marke «verkündet» setzt die Leitung beim Schliessen).
 * - Nr 153: Die Quote des Betroffenen an der Einsprache liegt unter einer
 *   Regel über alle Wertquoten im Eimer `stimmtNicht`, mit eigenem Wortlaut
 *   ohne «Beklagten».
 * - Nr 154: zurückgenommen; die Zählbasen behalten den Wortlaut, der in
 *   festgeschriebenen Ergebnissen steht.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { holeRegelwerk } from '#lib/rules/index.js';
import { erfordernisAus, erfordernisAusKnoten, EINSPRACHE_KNOTEN, laufe } from '#lib/domain/entscheidbaum.js';
import { wendeReglementAn } from '#lib/domain/reglement.js';
import {
	andereLesartInWorten,
	lesartKartensatz,
	stimmtNichtQuotenInWorten,
	zaehleAus,
	ZAEHLBASIS_ALLE,
	ZAEHLBASIS_ANWESENDE,
	type Auszaehlungslage
} from '#lib/domain/auszaehlung.js';
import {
	einspracheHandzaehlungTexte,
	einsprachelesartKartensatz,
	LESARTEN_VORGABE,
	lesartVon,
	wendeLesartAn,
	type Lesartenwahl
} from '#lib/domain/lesarten.js';
import { einspracheMappensatz } from '#lib/domain/auszaehlmappe.js';
import { MITBERECHTIGUNGSNACHWEIS_VORGELEGT, vorgelegterNachweisSchluessel } from '#lib/domain/vollmacht.js';
import { wertwoerter } from '#lib/domain/verlaufswerte.js';
import { EREIGNISARTEN } from '#lib/domain/verlauf.js';
import type { Erfordernis } from '#lib/domain/entscheidbaum.js';
import type { Snapshot } from '#lib/domain/types.js';

const NEU = holeRegelwerk('2026-10-26');
const QUALIFIZIERT: Lesartenwahl = { ...LESARTEN_VORGABE, L2: 'qualifiziert' };

/** L2 an der Zuständigkeitsordnung, wie `zustaendigkeit-2026-10-26.test.ts`. */
function herleiten(wahlen: Lesartenwahl = LESARTEN_VORGABE) {
	return wendeLesartAn(erfordernisAus(NEU, laufe(NEU, 'a-sonderfaelle', ['f8-1-zustaendigkeit'])), wahlen);
}

describe('K5 G5, Nr 135: nach einer Ablehnung der Einsprache', () => {
	it('sagt, was die Leitung am Abend tut, wenn niemand erreichbar ist', () => {
		const satz = lesartVon('L3')?.nachAblehnung ?? '';
		// Fachprüfung K5 G5, F-1: entschieden wird heute; danach bleibt nur eine
		// weitere Versammlung innert der Frist (Rz. 191 ad Art. 712c).
		expect(satz).toContain('lässt sich nur heute entscheiden, solange sie tagt');
		expect(satz).toContain('in aller Regel nur noch an einer weiteren Versammlung innert der 14 Tage');
		// Fach R2-F-1: Universalversammlung, ohne Widerspruch (Rz. 28 ad Art. 712n).
		expect(satz).toContain('keiner dürfte der kurzfristigen Einladung widersprechen');
		expect(satz).toContain('ob eine Einsprache dann noch möglich ist');
		expect(satz).toContain('Wird heute nochmals abgestimmt');
		expect(satz).not.toContain('klären Sie es am nächsten Tag');
		// Nur, was Rz. 190 trägt: die Frist läuft weiter.
		expect(satz).toContain('Die Frist wird dadurch nicht länger');
	});
});

describe('K5 G5, Nr 137: Handzählung an der Einsprache', () => {
	it('sagt, dass der Betroffene selbst nicht mitstimmt, und wohin die zweite Zahl gehört', () => {
		for (const wahl of ['je_eigentuemer', 'je_einheit'] as const) {
			const t = einspracheHandzaehlungTexte(wahl);
			expect(t.erklaerung, wahl).toContain('für jede Zählung eine Zahl');
			expect(t.erklaerung, wahl).toContain(
				'Wer verkauft, vermietet oder belastet, stimmt nicht mit. Sagen Sie das vor der Abstimmung allen: Er hebt die Hand nicht'
			);
			// Fachprüfung K5 G5, F-3: auch wer ihn vertritt, zählt für ihn nicht.
			expect(t.erklaerung, wahl).toContain('niemand hebt sie für ihn, auch wer seine Vollmacht hat');
		}
	});
});

describe('K5 G5, Nr 139: L2 und der Satz zu L1 auf der Karte', () => {
	it('hat an L2 einen eigenen Rat nach einer Annahme, die nach der anderen Lesart scheiterte', () => {
		const satz = lesartVon('L2')?.nachAnnahme ?? '';
		expect(satz).toContain('wenden Sie die neue Regelung erst an, wenn die Fristen abgelaufen sind');
		expect(satz).toContain('Wird die Regelung aufgehoben, fällt sie rückwirkend weg');
		expect(satz).toContain('Sicher wird sie, wenn alle Eigentümer denselben Antrag schriftlich annehmen');
	});

	it('nennt den Satz zu L1 nur, wenn jemand im Ausstand ist', () => {
		const e = herleiten(QUALIFIZIERT);
		const mit = lesartKartensatz(e, undefined, undefined, true)!;
		expect(mit).toContain('Zum Mehr:');
		expect(mit).toContain('Zur Wertquote im Ausstand:');
		expect(mit).toContain('Steht jemand im Ausstand');
		const ohne = lesartKartensatz(e, undefined, undefined, false)!;
		expect(ohne).toContain('Dieses Traktandum rechnet nach der Lesart');
		expect(ohne).not.toContain('Zur Wertquote im Ausstand');
		expect(ohne).not.toContain('Steht jemand im Ausstand');
		expect(ohne).not.toContain('wenn jemand im Ausstand ist');
	});

	it('lässt auch am anderen Mehr den Satz weg, wenn niemand im Ausstand ist', () => {
		// Unter L2 «einfach» rechnet das zweite Ergebnis über alle Wertquoten;
		// der Satz dazu nennt ohne Ausstand keinen.
		const e = herleiten(LESARTEN_VORGABE);
		const ohne = lesartKartensatz(e, undefined, undefined, false)!;
		expect(ohne).toContain('Dieses Traktandum rechnet nach der Lesart');
		expect(ohne).not.toContain('Steht jemand im Ausstand');
		// Mit Ausstand steht er (Vorgabe des Aufrufs).
		const mit = lesartKartensatz(e)!;
		expect(mit).toContain('Steht jemand im Ausstand');
	});
});

/*
 * Das Tor auch im Zweig mit L13 (`lesartenDerGemeinschaftKartensatz`), ab der
 * Fassung 2026-11-14; die Fälle oben laufen auf einer Fassung ohne L13
 * (Codeprüfung K5 G5, Runde 2, mittel).
 */
describe('K5 G5, Nr 139: der Satz zu L1 mit L13 «Alle Eigentümer»', () => {
	const RW13 = holeRegelwerk('2026-11-14');
	const mitL13 = (l2: 'einfach' | 'qualifiziert') => {
		const k = RW13.knoten.find((x) => x.id === 'k-zustaendigkeit-gewoehnlich')!;
		return wendeReglementAn(erfordernisAusKnoten(RW13, k), [], null, { ...LESARTEN_VORGABE, L2: l2, L13: 'alle' })
			.erfordernis;
	};
	const L1_ANGABE = /Steht jemand im Ausstand|Zur Wertquote im Ausstand|wenn jemand im Ausstand ist/;

	it.each([['qualifiziert'], ['einfach']] as const)('L2 «%s»: nur mit Ausstand', (l2) => {
		const e = mitL13(l2);
		expect(lesartKartensatz(e, undefined, undefined, true)!).toMatch(L1_ANGABE);
		expect(lesartKartensatz(e, undefined, undefined, false)!).not.toMatch(L1_ANGABE);
	});
});

describe('K5 G5, Nr 138: der Rat zur Erfassung vor der Abstimmung', () => {
	it('nennt die Zeit', () => {
		const e = herleiten(LESARTEN_VORGABE);
		const satz = lesartKartensatz(e)!;
		expect(satz).toContain('Erfassen Sie dafür die Stimmen einzeln, nicht nur als Summen von Hand, und entscheiden Sie das vor der Abstimmung');
	});
});

describe('K5 G5, Nr 140: wer die Einsprache überbringt, in der Mappe', () => {
	it('für die Zeit nach der Abstimmung, mit Werk und Artikel', () => {
		for (const wahl of ['je_eigentuemer', 'je_einheit'] as const) {
			const satz = einspracheMappensatz(wahl);
			expect(satz, wahl).toContain(
				'Bestimmen Sie noch in der Versammlung, wer die Einsprache überbringt. Halten Sie fest, wann sie zugegangen ist, etwa mit Übergabe gegen Quittung (SVIT-Kommentar Rz. 192 ad Art. 712c).'
			);
		}
	});
});

describe('K5 G5, Nr 146: bekanntgeben statt verkünden', () => {
	it('auf der Karte nach beiden Wahlen und im Katalog', () => {
		for (const wahl of ['je_eigentuemer', 'je_einheit'] as const) {
			const satz = einsprachelesartKartensatz(wahl);
			expect(satz, wahl).toContain('bevor Sie das Ergebnis im Saal bekanntgeben');
			expect(satz, wahl).not.toContain('Ergebnis verkünden');
		}
		expect(lesartVon('L3')?.warumVorgabe ?? '').toContain('bevor Sie das Ergebnis im Saal bekanntgeben');
	});
});

// ── Nr 153: die Quote des Betroffenen an der Einsprache ─────────────────────

const EINSPRACHE_MIT_QUOTEN: Erfordernis = {
	fassung: '2026-11-30',
	juristischGegengelesen: false,
	astId: 'a-sonderfall',
	knotenId: EINSPRACHE_KNOTEN,
	typ: 'einfaches_mehr',
	titel: 'Einsprache gegen Verkauf, Vermietung, Nutzniessung oder Wohnrecht',
	rechtsgrundlage: 'ZGB Art. 712c Abs. 2 und 3',
	// Eine Regel über alle Wertquoten, wie `vergleicheMasse` sie an der
	// Einsprache als strenger anwendet.
	kopfbasis: 'anwesend_vertreten',
	quotenbasis: 'alle_quoten',
	kopfSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	quotenSchwelle: { zaehler: 1, nenner: 2, art: 'mehr_als' },
	zustimmungBetroffenerNoetig: false,
	pfad: [],
	quelle: 'reglement',
	einspracheLesart: 'je_eigentuemer'
};

const VIER: Snapshot = {
	meetingId: 'v-1',
	takenAt: '2026-11-30T17:00:00.000Z',
	headCountMode: 'per_owner',
	parkingCountsAsHead: true,
	headCountRuleSource: null,
	tieBreak: 'keiner',
	totalQuota: 1000,
	parties: [100, 200, 300, 400].map((quota, i) => ({
		partyId: `p${i + 1}`,
		displayName: `W${i + 1}`,
		representativeName: null,
		isCommunity: false,
		units: [{ unitId: `u${i + 1}`, label: `W${i + 1}`, kind: 'unit' as const, countsAsHead: true, quota }]
	}))
};

function lage(u: Partial<Auszaehlungslage> = {}): Auszaehlungslage {
	return {
		momentaufnahme: VIER,
		erfordernis: EINSPRACHE_MIT_QUOTEN,
		stimmen: ['p2', 'p3', 'p4'].map((partyId, i) => ({
			partyId,
			unitId: `u${i + 2}`,
			choice: 'yes' as const,
			castAt: '2026-11-30T19:10:00.000Z',
			recordedByChair: false
		})),
		anwesende: ['p1', 'p2', 'p3', 'p4'],
		betroffeneParteiIds: ['p1'],
		...u
	};
}

describe('K5 G5, Nr 153: die Quote des Betroffenen an der Einsprache', () => {
	it('liegt unter einer Regel über alle Wertquoten im Eimer stimmtNicht', () => {
		const a = zaehleAus(lage());
		expect(a.quoten.basis).toBe(1000);
		expect(a.quoten.stimmtNicht).toBe(100);
		expect(a.quoten.stimmtNichtGrund).toBe('einsprache');
		const eimer =
			a.quoten.ja +
			a.quoten.nein +
			a.quoten.enthaltung +
			a.quoten.ohneAbgabe +
			a.quoten.nichtAnwesend +
			(a.quoten.stimmtNicht ?? 0) +
			(a.quoten.imAusstand ?? 0);
		expect(eimer).toBe(a.quoten.basis);
	});

	it('fehlt ohne Quotenerfordernis und unter einer Quote der Anwesenden', () => {
		const ohne = zaehleAus(lage({ erfordernis: { ...EINSPRACHE_MIT_QUOTEN, quotenbasis: 'keine', quotenSchwelle: null } }));
		expect(ohne.quoten.stimmtNicht).toBeUndefined();
		const anwesend = zaehleAus(
			lage({ erfordernis: { ...EINSPRACHE_MIT_QUOTEN, quotenbasis: 'anwesend_vertreten' } })
		);
		expect(anwesend.quoten.stimmtNicht).toBeUndefined();
	});

	it('der Wortlaut nennt keinen Beklagten', () => {
		expect(stimmtNichtQuotenInWorten(100, 'einsprache')).toBe(
			'100 beim Eigentümer, der verkauft, vermietet oder belastet und nicht mitstimmt'
		);
		expect(stimmtNichtQuotenInWorten(100, 'einsprache')).not.toContain('Beklagten');
		// Der geprüfte Wortlaut der Ausschlussklage bleibt.
		expect(stimmtNichtQuotenInWorten(100)).toBe('100 bei der Wohnung des Beklagten, die nicht abstimmt');
	});
});

// ── Nr 154: die Einzahl bleibt, weil der Wortlaut im Ergebnis steht ─────────

/*
 * Nr 154 ist zurückgenommen (Prüfschritt K5 G5, Codeprüfung H1): Die beiden
 * Zählbasen stehen wörtlich in jedem festgeschriebenen Ergebnis
 * (`andereZaehlbasis` in `result_json`), und `zaehlbasisInWorten` wählt den
 * Zweig am Wortlaut. Ein neuer Wortlaut liesse alte Ergebnisse im
 * Abenddokument, im Stimmnachweis und in der Auswertung anders lesen.
 */
describe('K5 G5, Nr 154: die Zählbasen behalten den festgeschriebenen Wortlaut', () => {
	it('die Zählbasen lauten wie in festgeschriebenen Ergebnissen', () => {
		expect(ZAEHLBASIS_ALLE).toBe('an allen Eigentümern ausser dem Beklagten');
		expect(ZAEHLBASIS_ANWESENDE).toBe('an den Anwesenden und Vertretenen ausser dem Beklagten');
	});

	it('ein Ergebnis mit dem festgeschriebenen Wortlaut nennt die Ablehnung im Protokoll', () => {
		const s = andereLesartInWorten(
			{
				kennung: '1a',
				eigeneWahl: 'an allen Eigentümern ausser dem Beklagten',
				wahl: 'an den Anwesenden und Vertretenen ausser dem Beklagten',
				verlangt: 'die Mehrheit der Anwesenden und Vertretenen ohne den Beklagten',
				feststellbar: true,
				angenommen: true,
				koepfe: { ja: 4, basis: 6, schwelle: 4, erreicht: true },
				quoten: null,
				abweichend: true
			},
			false
		);
		expect(s.protokoll).toContain('Verkündet ist die Ablehnung');
	});
});

// ── Nr 128: der Verlauf nennt den Nachweis der Mitberechtigung ───────────────

describe('K5 G5, Nr 128: der Verlauf unterscheidet die Art des Nachweises', () => {
	it('wählt den Schlüssel nach Grund und Vermerk', () => {
		expect(
			vorgelegterNachweisSchluessel({ vertretungsgrund: 'mitberechtigt', mitberechtigung: 'nicht_eingetragen' })
		).toBe('mitberechtigung_vorgelegt');
		expect(vorgelegterNachweisSchluessel({ vertretungsgrund: 'mitberechtigt', mitberechtigung: 'eingetragen' })).toBe(
			'original_vorgelegt'
		);
		expect(vorgelegterNachweisSchluessel({ vertretungsgrund: 'mitberechtigt', mitberechtigung: null })).toBe(
			'original_vorgelegt'
		);
		expect(vorgelegterNachweisSchluessel({ vertretungsgrund: null, mitberechtigung: null })).toBe('original_vorgelegt');
	});

	it('übersetzt die Schlüssel für Verlauf und Siegelpaket', () => {
		const bestaetigt = wertwoerter(EREIGNISARTEN.vollmachtBestaetigt);
		expect(bestaetigt('mitberechtigung_vorgelegt', 'nachweis')).toBe(MITBERECHTIGUNGSNACHWEIS_VORGELEGT);
		expect(bestaetigt('original_vorgelegt', 'nachweis')).toBe('Original vorgelegt');
		const nachgereicht = wertwoerter(EREIGNISARTEN.vollmachtNachweisNachgereicht);
		expect(nachgereicht('mitberechtigung_vorgelegt', 'art')).toBe(MITBERECHTIGUNGSNACHWEIS_VORGELEGT);
		expect(nachgereicht('original_vorgelegt', 'art')).toBe('Original vorgelegt');
	});

	it('der Wortlaut des Mitberechtigungsnachweises ist der der Maske', () => {
		expect(MITBERECHTIGUNGSNACHWEIS_VORGELEGT).toBe('Nachweis der Mitberechtigung hat vorgelegen');
	});
});

// ── Verdrahtung (Codeprüfung K5 G5, N1 und M1) ───────────────────────────────

describe('K5 G5: die Verdrahtung an den Aufrufern', () => {
	const text = (pfad: string) => readFileSync(pfad, 'utf8');

	it('Nr 139: beide Leitungsseiten geben an, ob jemand im Ausstand steht', () => {
		const tage = text('src/routes/tage/[id=kennung]/leitung/+page.server.ts');
		expect(tage).toContain('lesartKartensatz(e, undefined, undefined, stehtJemandImAusstand)');
		expect(tage).toContain('const stehtJemandImAusstand = ausstand.some((a) => !a.vertreter);');
		expect(text('src/routes/versammlungen/[id=kennung]/leitung/+page.server.ts')).toContain(
			'const parteiImAusstand = ausstandAmAktuellen.some((a) => !a.vertreter);'
		);
		expect(text('src/routes/versammlungen/[id=kennung]/leitung/+page.server.ts')).toContain(
			'lesartKartensatz(e, undefined, undefined, parteiImAusstand)'
		);
	});

	it('Nr 136: /z nennt keine Kopfstimmen, wer als betroffen ausgenommen ist', () => {
		expect(text('src/routes/z/+page.server.ts')).toContain(
			"stimmtNichtMit: sperreDerEigenen !== null && sperreDerEigenen.art === 'betroffen'"
		);
	});

	it('Nr 153: der Grund des Eimers wandert in Protokoll und Auswertung', () => {
		expect(text('src/lib/server/protokoll.ts')).toContain(
			'...(sp.stimmtNichtGrund ? { stimmtNichtGrund: sp.stimmtNichtGrund } : {})'
		);
		expect(text('src/lib/server/pdf/auswertung.ts')).toContain(
			"stimmtNichtQuotenInWorten(q.stimmtNicht ?? 0, q.stimmtNichtGrund ?? 'beklagter')"
		);
	});

	it('Nr 126: der Hinweis zu Mitberechtigten steht in jeder Freigabe und jedem Einlesen je Haus', () => {
		const einlass = text('src/routes/tage/[id=kennung]/einlass/+page.server.ts');
		// Auch die geteilten Aktionen des Hauses: Einlesen, Freigabe, Einlass, Saalmeldung.
		expect(text('src/lib/server/einlassaktionen.ts').match(/mitVertretung\(e\)/g)?.length).toBe(6);
		expect(einlass.match(/mitVertretung\(e\)/g)?.length).toBe(4);
		// Je Freigabe und Saalmeldung.
		for (const seite of ['tage', 'versammlungen']) {
			const leitung = text(`src/routes/${seite}/[id=kennung]/leitung/+page.server.ts`);
			expect(leitung.match(/mitVertretung\(e\)/g)?.length, seite).toBe(2);
		}
		expect(text('src/routes/versammlungen/[id=kennung]/vollmachten/+page.server.ts')).toContain(
			'mitberechtigte = mitberechtigtenSaetze(e);'
		);
	});
});

