/**
 * Fassung 2026-12-08: Wartezeit nach der Auszählung (Block c3a der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`,
 * «Schnitt von (c3)»). Hier die Proben, dass im Regelwerk nur die Kurzform und der Vertrag mit der neuen sich ändern,
 * dass «wo es nicht eilt» und was eilt an «Mehr nicht feststellbar» und «Mehr verfehlt» erst ab dieser Fassung stehen
 * (AD-4), dass hinter der Kurzform an der Wahl der Vertrag und an der Abberufung die sofortige Wirkung stehen, dass die
 * ältere Form der Wartezeit im Kern weg ist und kein neuer Satz länger als die Schranke ist. Fachfrage `quellen`
 * `pruefung/berichte/2026-11-25-votum-c3a-fachfrage-fach.md`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk } from '#lib/domain/regelwerk.js';
import { lesartVon, pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { andereLesartInWorten, EILAUSNAHME_AB, zaehleAus, zaehleSummenAus, type Auszaehlungslage } from '#lib/domain/auszaehlung.js';
import { uebersteuere, waehleErfordernis, type Erfordernis } from '#lib/domain/entscheidbaum.js';
import { VON_HAND_FESTGEHALTEN_AUSSTAND, VON_HAND_FESTGEHALTEN_NEU_GESPERRT, VON_HAND_WAS_EILT } from '#lib/domain/vonhand.js';
import {
	ABBERUFUNG_WIRKT,
	ENTSCHEID_AN_DIE_BEWIRTSCHAFTUNG,
	KLAGE_BESTAETIGT,
	KLAGE_NACH_DER_ANFECHTUNG,
	KOSTEN_DER_AUFHEBUNG,
	nachAblaufFuerAlle,
	RAT_AN_DIE_BEWIRTSCHAFTUNG,
	VERTRAG_MIT_DER_NEUEN,
	wasEilt,
	WARTEZEIT_KURZ,
	WARTEZEIT_KURZ_WAHL
} from '#lib/domain/wartezeit.js';
import type { Snapshot, Vote, VoteChoice } from '#lib/domain/types.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ERSETZUNGEN,
	VERTRAG,
	VERTRAG_UNTERZEICHNEN,
	VERTRAG_VORHER,
	WANN_DER_VERTRAG_EILT,
	WARTEN_DANACH,
	WARTEN_DANACH_WAHL
} from '#lib/rules/quorum-2026-12-08.js';
import { VERTRAG_UNTERZEICHNEN as VERTRAG_UNTERZEICHNEN_VORHER } from '#lib/rules/quorum-2026-11-29.js';
import { WARTEN_DANACH as WARTEN_DANACH_VORHER, WARTEN_DANACH_WAHL as WARTEN_DANACH_WAHL_VORHER } from '#lib/rules/quorum-2026-12-04.js';

const NEU = holeRegelwerk('2026-12-08');
const VOR = holeRegelwerk('2026-12-07');

function snapshot(quoten: number[]): Snapshot {
	return {
		meetingId: 'v-1',
		takenAt: '2026-12-08T17:00:00.000Z',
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
	return wahlen.map(([p, choice]) => ({ partyId: p, unitId: `${p}-u`, choice, castAt: '2026-12-08T19:10:00.000Z', recordedByChair: false }));
}

/** Vier Eigentümer, alle da; p1 bis p3 Ja (300 Wertquoten), p4 Nein (700). */
function saal(e: Erfordernis): Auszaehlungslage {
	return {
		momentaufnahme: snapshot([100, 100, 100, 700]),
		erfordernis: e,
		stimmen: stimmen(['p1', 'yes'], ['p2', 'yes'], ['p3', 'yes'], ['p4', 'no']),
		anwesende: ['p1', 'p2', 'p3', 'p4'],
		geheim: false
	};
}

/** Milder gewählt als das Mehr aus Gesetz und Reglement, in der Fassung `fassung`. */
function milder(fassung: string, knotenId?: string): Erfordernis {
	const rw = holeRegelwerk(fassung);
	const e = uebersteuere(rw, waehleErfordernis(rw, 'k-verwaltung-wichtig').ergebnis!, 'einfaches_mehr', 'Entscheid der Leitung').ergebnis;
	return knotenId ? { ...e, knotenId } : e;
}

const verfehlt = (e: Erfordernis) => andereLesartInWorten(zaehleAus(saal(e)).nachGesetzUndReglement!, false).leitung;
function nichtFeststellbar(e: Erfordernis): string {
	const { stimmen: _s, ...lage } = saal(e);
	void _s;
	const r = zaehleSummenAus(lage, { ja: 3, nein: 1, enthaltung: 0 }).nachGesetzUndReglement!;
	expect(r).toMatchObject({ feststellbar: false, nichtFeststellbarWeil: 'summen' });
	return andereLesartInWorten(r, false).leitung;
}

describe('Fassung 2026-12-08', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(EILAUSNAHME_AB).toBe('2026-12-08');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('ändert im Regelwerk nur die Kurzform und die zwei Sätze zum Vertrag', () => {
		expect(ERSETZUNGEN.map(([alt]) => alt)).toEqual([WARTEN_DANACH_VORHER, WARTEN_DANACH_WAHL_VORHER, VERTRAG_VORHER, VERTRAG_UNTERZEICHNEN_VORHER]);
		expect(lesartVon('L4')!.folgeMilderWahl).toContain(VERTRAG_UNTERZEICHNEN);
		const ohneVermerk = (rw: typeof NEU) => JSON.stringify({ ...rw, fassung: '', freigabevermerk: '' });
		let vorher = ohneVermerk(VOR);
		for (const [alt, neu] of ERSETZUNGEN) vorher = vorher.split(JSON.stringify(alt).slice(1, -1)).join(JSON.stringify(neu).slice(1, -1));
		expect(ohneVermerk(NEU)).toBe(vorher);
		const karte = (id: string) => JSON.stringify(NEU.knoten.find((k) => k.id === id));
		expect(karte('k-grenzfall-nutzung')).toContain(JSON.stringify(WARTEN_DANACH).slice(1, -1));
		expect(karte('k-bewirtschaftung-waehlen-erweitert')).toContain(JSON.stringify(`${WARTEN_DANACH_WAHL} ${VERTRAG}`).slice(1, -1));
		expect(karte('k-bewirtschaftung-waehlen-erweitert')).toContain(JSON.stringify(`${WANN_DER_VERTRAG_EILT} ${VERTRAG_UNTERZEICHNEN} ${WARTEN_DANACH_WAHL}`).slice(1, -1));
		expect(JSON.stringify(VOR)).not.toContain(JSON.stringify(VERTRAG).slice(1, -1));
	});
});

describe('Die Eilausnahme vor Ablauf der Frist (B2A-R2-F-3, C3A-F-1-1)', () => {
	it('Mehr verfehlt: ab 2026-12-08 «wo es nicht eilt», was eilt und die Kosten', () => {
		const neu = verfehlt(milder('2026-12-08'));
		expect(neu).toContain('Führen Sie ihn deshalb, wo es nicht eilt, erst aus, wenn diese Fristen abgelaufen sind und die Nachfrage unten nichts ergeben hat.');
		// Was eilt gleich hinter «wo es nicht eilt», dann die Kurzform, am Ende der Rat an die Bewirtschaftung (C3A-L-1, L-2).
		expect(neu).toContain(
			`nichts ergeben hat. ${wasEilt('der Fristen')} ${KOSTEN_DER_AUFHEBUNG} ${nachAblaufFuerAlle(WARTEZEIT_KURZ, 'der Fristen')} Ohne Anfechtung bleibt der Beschluss in der Regel bestehen. ${RAT_AN_DIE_BEWIRTSCHAFTUNG} Sie können`
		);
	});

	it('Mehr verfehlt: in der Fassung davor die Sperre von vorher', () => {
		const alt = verfehlt(milder('2026-12-07'));
		expect(alt).toContain('Führen Sie ihn deshalb erst aus, wenn diese Fristen abgelaufen sind.');
		expect(alt).not.toContain('Was eilt');
		expect(alt).toContain(`${WARTEZEIT_KURZ} Ohne Anfechtung bleibt`);
	});

	it('Mehr nicht feststellbar: ab 2026-12-08 dasselbe, mit «der Frist»', () => {
		const neu = nichtFeststellbar(milder('2026-12-08'));
		expect(neu).toContain('Führen Sie ihn, wo es nicht eilt, erst aus, wenn die Anfechtungsfrist abgelaufen ist und die Nachfrage unten nichts ergeben hat.');
		expect(neu).toContain(
			`Protokolls. ${wasEilt('der Frist')} ${KOSTEN_DER_AUFHEBUNG} ${nachAblaufFuerAlle(WARTEZEIT_KURZ, 'der Frist')} Ohne Anfechtung bleibt der Beschluss in der Regel bestehen. ${RAT_AN_DIE_BEWIRTSCHAFTUNG} Sie können den Antrag auch`
		);
		// Laien C3A-R2-L-9: was gilt, wenn die Nachfrage im Saal das Mehr ergibt; nicht bei geheimer Abstimmung.
		expect(neu).toContain('messen Sie daran das Mehr aus Gesetz und Reglement. Ist es erreicht, betrifft Sie der Rest dieses Hinweises nicht.');
		const alt = nichtFeststellbar(milder('2026-12-07'));
		expect(alt).not.toContain('Ist es erreicht, betrifft Sie');
		expect(alt).toContain('Führen Sie ihn erst aus, wenn die Anfechtungsfrist abgelaufen ist');
		expect(alt).not.toContain('Was eilt');
	});

	it('nennt das Mass und verlangt den Grund', () => {
		for (const f of ['der Frist', 'der Fristen'] as const) {
			expect(wasEilt(f)).toContain('Es eilt, wenn durch das Warten ein Schaden droht');
			expect(wasEilt(f)).toContain('Halten Sie im Protokoll fest, warum es eilt.');
			expect(wasEilt(f).startsWith(`Was eilt, darf auch vor Ablauf ${f} ausgeführt werden`)).toBe(true);
		}
	});
});

describe('Hinter der Kurzform je Karte (Codeprüfung b2a, 2; C3A-F-2-1, F-3-3)', () => {
	it('an der Wahl der Vertrag mit der neuen, an beiden Stellen', () => {
		const e = milder('2026-12-08', 'k-bewirtschaftung-waehlen-erweitert');
		const r = zaehleAus(saal(e)).nachGesetzUndReglement!;
		expect(r.wahlDerBewirtschaftung).toBe(true);
		expect(verfehlt(e)).toContain(`${KOSTEN_DER_AUFHEBUNG} ${VERTRAG_MIT_DER_NEUEN} ${nachAblaufFuerAlle(WARTEZEIT_KURZ_WAHL, 'der Fristen')}`);
		expect(nichtFeststellbar(e)).toContain(`${KOSTEN_DER_AUFHEBUNG} ${VERTRAG_MIT_DER_NEUEN} ${nachAblaufFuerAlle(WARTEZEIT_KURZ_WAHL, 'der Frist')}`);
	});

	it('an der Abberufung die sofortige Wirkung, ohne den Vertrag', () => {
		const e = milder('2026-12-08', 'k-bewirtschaftung-abberufen');
		const r = zaehleAus(saal(e)).nachGesetzUndReglement!;
		expect([r.abberufungDerBewirtschaftung, r.wahlDerBewirtschaftung]).toEqual([true, undefined]);
		expect(verfehlt(e)).toContain(`${KOSTEN_DER_AUFHEBUNG} ${ABBERUFUNG_WIRKT} ${nachAblaufFuerAlle(WARTEZEIT_KURZ, 'der Fristen')} Ohne Anfechtung bleibt der Beschluss in der Regel bestehen. Sie können`);
		expect(verfehlt(e)).not.toContain(VERTRAG_MIT_DER_NEUEN);
		// Codeprüfung c3a, 3: in einer Fassung davor ohne den Zusatz, der dort hinter der Kurzform ins Leere wiese.
		const alt = milder('2026-12-07', 'k-bewirtschaftung-abberufen');
		expect(zaehleAus(saal(alt)).nachGesetzUndReglement!.abberufungDerBewirtschaftung).toBe(true);
		expect(verfehlt(alt)).not.toContain(ABBERUFUNG_WIRKT);
		expect(verfehlt(alt)).toContain(`erst aus, wenn diese Fristen abgelaufen sind. ${WARTEZEIT_KURZ} Ohne Anfechtung`);
	});

	it('an L4 vor der Abstimmung und an L13 nach einer Annahme an der Wahl', () => {
		const l4 = lesartVon('L4')!;
		expect(JSON.stringify(l4)).toContain(JSON.stringify(`${VERTRAG_MIT_DER_NEUEN} ${nachAblaufFuerAlle(WARTEZEIT_KURZ_WAHL, 'der Frist')}`).slice(1, -1));
		const l13 = lesartVon('L13')!;
		expect(l13.nachAnnahmeBeiDerWahl).toContain('eilt der Vertrag mit der neuen. Dabei wird die Zeit eingerechnet');
		expect(l13.nachAnnahmeBeiDerWahl).toContain('Darin wird vereinbart, dass er endet');
		expect(l13.nachAnnahme).not.toContain('Vertrag mit der neuen');
		expect(l13.nachAnnahme).toContain('fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt die Gemeinde; die für Miete ist es nicht.');
		expect(l13.nachAnnahme!.endsWith(ENTSCHEID_AN_DIE_BEWIRTSCHAFTUNG)).toBe(true);
		expect(l13.nachAnnahmeBeiDerWahl).toContain('Fragen Sie die bisherige Bewirtschaftung und, ist die neue im Amt, auch diese einige Wochen');
	});
});

describe('Die ältere Form der Wartezeit ist aus dem Kern weg (Codeprüfung b2a, Durchgang 2)', () => {
	it('an der Quelle', () => {
		for (const datei of ['auszaehlung.ts', 'lesarten.ts', 'vonhand.ts']) {
			const quelle = readFileSync(`src/lib/domain/${datei}`, 'utf-8');
			expect(quelle, datei).not.toMatch(/keine Vorladung und keine Klage/);
			expect(quelle, datei).not.toMatch(/Rechnen Sie einige Wochen dazu/);
		}
		expect(readFileSync('src/lib/domain/auszaehlung.ts', 'utf-8').split('${KLAGE_BESTAETIGT} ${KLAGE_NACH_DER_ANFECHTUNG}').length - 1).toBe(4);
	});

	it('L1 und die Quittungen tragen die Kurzform, die Quittungen mit der Bedingung (C3A-F-4-1)', () => {
		expect(lesartVon('L1')!.nachAnnahme!.endsWith(`${WARTEZEIT_KURZ} ${RAT_AN_DIE_BEWIRTSCHAFTUNG}`)).toBe(true);
		for (const q of [VON_HAND_FESTGEHALTEN_NEU_GESPERRT, VON_HAND_FESTGEHALTEN_AUSSTAND]) {
			// Seit c3b2 zwischen Kurzform und Rat, was eilt (Fachfrage C3B2-F-4-1; `fassung-2026-12-10.test.ts`).
			expect(q.endsWith(`seit mehr als einem Monat erhalten haben und keine Anfechtung bekannt ist. ${WARTEZEIT_KURZ} ${VON_HAND_WAS_EILT} ${RAT_AN_DIE_BEWIRTSCHAFTUNG}`)).toBe(true);
		}
	});

	it('L10 mit dem Rest zur Klage', () => {
		expect(JSON.stringify(lesartVon('L10'))).toContain(JSON.stringify(`${KLAGE_BESTAETIGT} ${KLAGE_NACH_DER_ANFECHTUNG}`).slice(1, -1));
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		const neu = [
			WARTEZEIT_KURZ,
			WARTEZEIT_KURZ_WAHL,
			wasEilt('der Fristen'),
			KOSTEN_DER_AUFHEBUNG,
			VERTRAG_MIT_DER_NEUEN,
			ABBERUFUNG_WIRKT,
			RAT_AN_DIE_BEWIRTSCHAFTUNG,
			`Er klagt am sichersten erst einige Wochen danach. ${KLAGE_BESTAETIGT} ${KLAGE_NACH_DER_ANFECHTUNG}`,
			lesartVon('L13')!.nachAnnahme!,
			lesartVon('L13')!.nachAnnahmeBeiDerWahl!
		];
		for (const t of neu) for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
