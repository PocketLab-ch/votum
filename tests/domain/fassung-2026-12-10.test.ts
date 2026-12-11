/**
 * Fassung 2026-12-10: Reste aus (c3a) (Block c3b2 der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von
 * (c3b2)»). Je Satz beide Richtungen: ab 2026-12-10 neu, 2026-12-09 wie vorher (AD-4); Kerntext für alle Fassungen,
 * wo die Fachfrage es trägt. Fachfragen `quellen/pruefung/berichte/2026-11-26-votum-c3b2-fachfrage-fach.md`.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { lesartVon, pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { EINWAND_VOLLZUG, WARTEZEIT_NACH_DER_FRIST } from '#lib/domain/entscheidbaum.js';
import { VON_HAND_FESTGEHALTEN_AUSSTAND, VON_HAND_FESTGEHALTEN_NEU_GESPERRT, VON_HAND_WAS_EILT } from '#lib/domain/vonhand.js';
import {
	ABBERUFUNG_WIRKT,
	KLAGE_NACH_DER_ANFECHTUNG,
	VERTRAG_MIT_DER_NEUEN,
	WARTEZEIT_KURZ,
	WARTEZEIT_KURZ_WAHL
} from '#lib/domain/wartezeit.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ABGELTUNG,
	ABGELTUNG_VORHER,
	ANWESENDE_AUFTRAEGE,
	ANWESENDE_AUFTRAEGE_VORHER,
	AUSSCHLUSS_KLAGE,
	AUSSCHLUSS_KLAGE_VORHER,
	EINFACHES_MEHR_KLAGE,
	EINFACHES_MEHR_KLAGE_VORHER,
	ERSETZUNGEN,
	MEHRERE_SAEUMIGE,
	NACH_K,
	VERTRAG,
	VOR_K,
	WARTEN_DANACH,
	WARTEN_DANACH_WAHL,
	WARTEZEIT_K,
	WARTEZEIT_KK
} from '#lib/rules/quorum-2026-12-10.js';
import { MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER } from '#lib/rules/quorum-2026-12-09.js';
import { WARTEZEIT_K as WARTEZEIT_K_VORHER, WARTEZEIT_KK as WARTEZEIT_KK_VORHER } from '#lib/rules/quorum-2026-12-05.js';

const NEU = holeRegelwerk('2026-12-10');
const VOR = holeRegelwerk('2026-12-09');
const VERTRETUNG = 'Hat jemand anders die Gemeinschaft in der Schlichtung vertreten, etwa ein Anwalt';

const karte = (rw: Regelwerk, id: string) => JSON.stringify(rw.knoten.find((k) => k.id === id));
const roh = (t: string) => JSON.stringify(t).slice(1, -1);

describe('Fassung 2026-12-10', () => {
	it('ist die aktuelle und in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('ändert nur Texte: dieselben Knoten, Fragen und Mehrheiten wie 2026-12-09', () => {
		const gerüst = (rw: Regelwerk) => rw.knoten.map((k) => [k.id, k.typ, k.kopfbasis, k.reglementsverhalten]);
		expect(gerüst(NEU)).toEqual(gerüst(VOR));
		expect(NEU.fragen.map((f) => f.id)).toEqual(VOR.fragen.map((f) => f.id));
	});

	it('ersetzt jede Stelle so oft wie erwartet und nirgends sonst', () => {
		for (const [alt, neu, n] of ERSETZUNGEN) {
			expect(JSON.stringify(VOR).split(roh(alt)).length - 1, alt.slice(0, 40)).toBe(n);
			// Der Vertrag wächst nur am Ende: Dort steht der alte Wortlaut im neuen.
			if (!neu.includes(alt)) expect(JSON.stringify(NEU).split(roh(alt)).length - 1, alt.slice(0, 40)).toBe(0);
			expect(JSON.stringify(NEU).split(roh(neu)).length - 1, neu.slice(0, 40)).toBeGreaterThanOrEqual(n);
		}
	});
});

describe('Die drei Karten mit der älteren Form (Codeprüfung c3a, 6; Fachfrage C3B2-F-1)', () => {
	it('Ausschlussklage: bisherige, Schlichtungsbehörde, Warten nach einer Anfechtung, Beleg der Vorladung', () => {
		expect(karte(NEU, 'k-ausschlussklage')).toContain(roh(AUSSCHLUSS_KLAGE));
		expect(karte(VOR, 'k-ausschlussklage')).toContain(roh(AUSSCHLUSS_KLAGE_VORHER));
		expect(AUSSCHLUSS_KLAGE).not.toContain('keine Vorladung und keine Klage');
		expect(AUSSCHLUSS_KLAGE).toContain('(ZPO Art. 62 Abs. 1, 202 Abs. 3; BGE 140 III 561 E. 2.2.2.4)');
		expect(AUSSCHLUSS_KLAGE).toContain('die für Miete ist es nicht');
	});

	it('Prozessführung nach einfachem Mehr: «am sichersten erst», an beiden Stellen', () => {
		expect(karte(NEU, 'k-prozessfuehrung').split(roh(EINFACHES_MEHR_KLAGE)).length - 1).toBe(2);
		expect(karte(VOR, 'k-prozessfuehrung').split(roh(EINFACHES_MEHR_KLAGE_VORHER)).length - 1).toBe(2);
		expect(EINFACHES_MEHR_KLAGE).toMatch(/^Die Klage reicht sie am sichersten erst ein/);
	});

	it('luxuriöse Massnahme: «frühestens» bleibt, mit der Nachfrage und dem sicheren Weg (C3B2-F-1-2)', () => {
		expect(karte(NEU, 'k-baulich-luxurioes')).toContain(roh(ANWESENDE_AUFTRAEGE));
		expect(karte(VOR, 'k-baulich-luxurioes')).toContain(roh(ANWESENDE_AUFTRAEGE_VORHER));
		expect(ANWESENDE_AUFTRAEGE).toMatch(/^Vergeben Sie Aufträge deshalb frühestens/);
		expect(ANWESENDE_AUFTRAEGE).toContain('Ganz sicher, und ohne Wartezeit, ist es erst, wenn alle unterschrieben haben.');
	});

	it('keine der drei sagt noch «keine Vorladung eingegangen»', () => {
		for (const id of ['k-ausschlussklage', 'k-prozessfuehrung', 'k-baulich-luxurioes']) {
			expect(karte(NEU, id), id).not.toMatch(/keine Vorladung (und keine Klage )?(zu einer Anfechtung dieses Beschlusses )?eingegangen/);
		}
	});
});

describe('Die Vertretung bei der zweiten Nachfrage (C3A-F-N-2; Fachfrage C3B2-F-2)', () => {
	it('steht in Kurzform, Kurzform an der Wahl, langer Form und L13, an der Ausschlussklage mit der Gemeinschaft', () => {
		for (const t of [WARTEZEIT_KURZ, WARTEZEIT_KURZ_WAHL, WARTEZEIT_NACH_DER_FRIST, EINWAND_VOLLZUG]) expect(t).toContain(VERTRETUNG);
		expect(lesartVon('L13')!.nachAnnahme).toContain(`${VERTRETUNG}, fragen Sie auch ihn.`);
		expect(lesartVon('L13')!.nachAnnahmeBeiDerWahl).toContain(`${VERTRETUNG}, fragen Sie auch ihn.`);
		expect(KLAGE_NACH_DER_ANFECHTUNG).toContain(
			'Hat jemand anders die Gemeinschaft in der Schlichtung zu dieser Anfechtung vertreten, etwa ein Anwalt, fragt man auch ihn. Ein Anwalt, der nur die ermächtigten Eigentümer berät, erhält diese Post nicht.'
		);
	});

	it('die lange Form fragt bei der Schlichtungsbehörde und beim Gericht nach (Codeprüfung c3a, 7)', () => {
		expect(WARTEZEIT_NACH_DER_FRIST).toContain(
			'Antwortet eine nicht oder nicht sicher, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde; die für Miete ist es nicht.'
		);
		// Runde 1 (Laien C3B2-L-1): nach beiden Nachfragen, was gilt, wenn nichts gekommen ist.
		expect(WARTEZEIT_NACH_DER_FRIST.split('Ist nichts gekommen, vollziehen Sie.').length - 1).toBe(2);
		expect(WARTEZEIT_NACH_DER_FRIST).toContain('bis das Verfahren endgültig abgeschlossen ist');
		expect(WARTEZEIT_NACH_DER_FRIST.endsWith('fragen Sie auch ihn. Ist nichts gekommen, vollziehen Sie.')).toBe(true);
	});

	it('die Karten tragen die Kurzform des Kerns ab 2026-12-10, die Vorfassung ohne Vertretung', () => {
		expect([WARTEN_DANACH, WARTEN_DANACH_WAHL, VERTRAG]).toEqual([WARTEZEIT_KURZ, WARTEZEIT_KURZ_WAHL, VERTRAG_MIT_DER_NEUEN]);
		expect(karte(NEU, 'k-grenzfall-nutzung')).toContain(roh(WARTEN_DANACH));
		expect(karte(NEU, 'k-bewirtschaftung-waehlen-erweitert')).toContain(roh(WARTEN_DANACH_WAHL));
		expect(karte(VOR, 'k-grenzfall-nutzung')).not.toContain(VERTRETUNG);
		expect(karte(VOR, 'k-bewirtschaftung-waehlen-erweitert')).not.toContain(VERTRETUNG);
	});
});

describe('Eile, Vertrag und Abberufung im Kern', () => {
	it('L13 mit Umfang und Mass, ohne «Eilt die Arbeit» (C3B2-F-3-1)', () => {
		const l13 = lesartVon('L13')!.nachAnnahme!;
		expect(l13).toContain('Was eilt, darf auch vor Ablauf der Frist ausgeführt werden, denn der Beschluss gilt, bis ein Gericht ihn aufhebt.');
		expect(l13).toContain('Es eilt, wenn durch das Warten ein Schaden droht');
		expect(l13).not.toContain('Eilt die Arbeit');
		// Das Zuwarten bleibt ein Rat: ohne «genügt in der Regel nicht».
		expect(l13).not.toContain('genügt in der Regel nicht');
	});

	it('am Einwand «durch das Warten» statt «bis dahin» (C3A-R4-F-2, C3B2-F-3-2)', () => {
		// Runde 1 (Laien C3B2-L-5): mit Beispiel und Grenze, seit der Codeprüfung (N5) im Wortlaut von `wasEilt`.
		expect(EINWAND_VOLLZUG).toContain('Es eilt, wenn durch das Warten ein Schaden droht, etwa weil Wasser ins Gebäude dringt oder eine Frist einer Behörde abläuft. Dass die Arbeit früher fertig wäre oder ein Angebot bald verfällt, genügt in der Regel nicht.');
		expect(EINWAND_VOLLZUG).not.toContain('Es eilt, wenn bis dahin');
	});

	it('die Quittungen mit übergangener Sperre sagen, was eilt, ohne «gilt» (C3B2-F-4-1)', () => {
		for (const q of [VON_HAND_FESTGEHALTEN_NEU_GESPERRT, VON_HAND_FESTGEHALTEN_AUSSTAND]) {
			expect(q).toContain(`${WARTEZEIT_KURZ} ${VON_HAND_WAS_EILT}`);
		}
		expect(VON_HAND_WAS_EILT).toContain('(Rz. 109b ad Art. 712n)');
		expect(VON_HAND_WAS_EILT).not.toMatch(/\bg[ie]lt/);
	});

	it('der Vertrag mit der neuen nennt die Klausel im Wahlbeschluss und die Vollmacht (C3B2-F-7-1)', () => {
		expect(VERTRAG_MIT_DER_NEUEN).toContain('Am einfachsten wird die Klausel Teil des Antrags, über den abgestimmt wird; nimmt die neue die Wahl an, gilt sie.');
		// Runde 1 (Laien C3B2-L-2): was nach der Auszählung noch im Saal geht.
		expect(VERTRAG_MIT_DER_NEUEN).toContain('Ist das nicht geschehen, bestimmen Sie noch in dieser Versammlung, wer sie mit der neuen vereinbart.');
		expect(lesartVon('L13')!.nachAnnahmeBeiDerWahl).toContain('Ist das nicht geschehen, wird noch in dieser Versammlung bestimmt, wer sie mit der neuen vereinbart.');
	});

	it('die Abberufung wirkt gegenüber der Bank mit der Mitteilung (C3A-R4-L-3, C3B2-F-8)', () => {
		expect(ABBERUFUNG_WIRKT).toContain(
			'Warten Sie damit nicht, bis die Bewirtschaftung die Mitteilung erhalten hat. Der Bank und den anderen Vertragspartnern gegenüber wirkt die Abberufung schon mit Ihrer Mitteilung an sie.'
		);
	});
});

describe('Mehrere Säumige: wann geklagt wird (C3B-R2-L-2; Fachfrage C3B2-F-6-1)', () => {
	it('ab 2026-12-10 in Anwendung und Website, 2026-12-09 wie vorher', () => {
		// Runde 1: nur der Mangel der Ankündigung (Fach C3B2-R1-F-2), welche Versammlung (Laien C3B2-L-3).
		expect(MEHRERE_SAEUMIGE).toContain('Was die Ankündigung angeht, darf die Bewirtschaftung dann schon in der Anfechtungsfrist klagen.');
		expect(MEHRERE_SAEUMIGE).toContain('erst nach der Versammlung ein, an der darüber abgestimmt wird.');
		// Runde 2 (Fach C3B2-R2-F-1): mit der Erstreckung vor Ablauf.
		expect(MEHRERE_SAEUMIGE).toContain('(ZPO Art. 132 Abs. 1, 144 Abs. 2; Rz. 79 ad Art. 712t)');
		expect(MEHRERE_SAEUMIGE).toContain('Bei einer Beanstandung stimmen Sie über keine Klage dieses Traktandums ab');
		expect(karte(NEU, 'k-prozessfuehrung')).toContain(roh(MEHRERE_SAEUMIGE));
		expect(karte(VOR, 'k-prozessfuehrung')).toContain(roh(MEHRERE_SAEUMIGE_VORHER));
		expect(karte(VOR, 'k-prozessfuehrung')).not.toContain('in der Anfechtungsfrist klagen');
		expect(JSON.stringify(VOR_K)).toContain(roh(MEHRERE_SAEUMIGE));
	});
});

describe('Die Wartezeit der Website, K auch im Regelwerk (Fachfragen C3B2-F-9; Codeprüfung H1)', () => {
	it('K mit der Schlichtungsbehörde, «die für Miete ist es nicht», dem Gericht und der Vertretung', () => {
		expect(WARTEZEIT_K).toContain(
			'Antwortet eine nicht oder nicht sicher, oder hat die Gemeinschaft keine Bewirtschaftung, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde; die für Miete ist es nicht.'
		);
		expect(WARTEZEIT_K).toContain(`${VERTRETUNG}, fragen Sie auch ihn.`);
		expect(WARTEZEIT_K).toContain(
			'oder hat die Gemeinschaft keine Bewirtschaftung, fragen Sie beim Gericht am Ort der Liegenschaft nach.'
		);
		expect(WARTEZEIT_K_VORHER).not.toContain(VERTRETUNG);
		expect(WARTEZEIT_K.split('Ist nichts gekommen, führen Sie aus.').length - 1).toBe(2);
		// Jeder Satz der Fassung 2026-12-05 bleibt, ausser dem, den der Fall ohne Bewirtschaftung ersetzt.
		const ersetzt = 'Hat die Gemeinschaft keine Bewirtschaftung, fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach.';
		for (const satz of saetze(WARTEZEIT_K_VORHER)) if (satz !== ersetzt) expect(WARTEZEIT_K, satz).toContain(satz);
		expect(WARTEZEIT_KK.startsWith(WARTEZEIT_KK_VORHER)).toBe(true);
		expect(WARTEZEIT_KK).toContain('Ist nichts gekommen, führen Sie aus.');
	});

	it('K steht auch im Regelwerk an `k-reglement-quoren`, dort in der neuen Form (Codeprüfung c3b2, H1)', () => {
		expect(karte(NEU, 'k-reglement-quoren')).toContain(roh(WARTEZEIT_K));
		expect(karte(NEU, 'k-reglement-quoren')).not.toContain(roh(WARTEZEIT_K_VORHER));
		expect(karte(VOR, 'k-reglement-quoren')).toContain(roh(WARTEZEIT_K_VORHER));
	});

	it('an der Wahl die Klausel statt «nach Vertragsrecht» (C3B2-F-9-2)', () => {
		const wahl = NACH_K['k-bewirtschaftung-waehlen-erweitert']!.text;
		expect(wahl).toContain(ABGELTUNG);
		expect(wahl).not.toContain(ABGELTUNG_VORHER);
		expect(ABGELTUNG).not.toContain('nach Vertragsrecht');
		expect(ABGELTUNG).toContain('(SVIT-Kommentar Rz. 125 ad Art. 712q; für die Abberufung Rz. 94)');
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		const neu = [
			AUSSCHLUSS_KLAGE,
			EINFACHES_MEHR_KLAGE,
			ANWESENDE_AUFTRAEGE,
			VON_HAND_WAS_EILT,
			ABGELTUNG,
			VERTRAG_MIT_DER_NEUEN,
			WARTEZEIT_KURZ,
			WARTEZEIT_KURZ_WAHL,
			WARTEZEIT_NACH_DER_FRIST,
			KLAGE_NACH_DER_ANFECHTUNG,
			ABBERUFUNG_WIRKT,
			MEHRERE_SAEUMIGE,
			WARTEZEIT_K,
			lesartVon('L13')!.nachAnnahme!,
			lesartVon('L13')!.nachAnnahmeBeiDerWahl!
		];
		for (const t of neu) {
			for (const s of saetze(t)) {
				expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
			}
		}
	});
});
