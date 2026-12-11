/**
 * Fassung 2026-12-11: Reste aus (c3b), schriftlicher Weg und Zweckbestimmung (Block c3b3 der Kaskade
 * `2026-11-19-votum-pendenzen-kaskade.md`, «Schnitt von (c3b3)»). Je Satz beide Richtungen: ab 2026-12-11 neu,
 * 2026-12-10 wie vorher (AD-4); Kerntext für alle Fassungen, wo die Fachfrage es trägt. Fachfragen
 * `quellen/pruefung/berichte/2026-11-26-votum-c3b3-fachfrage-fach.md`.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { lesartVon, pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import {
	EINWAND_IM_SAAL_NUR_MILDER_C3B,
	EINWAND_IM_SAAL_NUR_MILDER_C3B3,
	ergebniskarte,
	HERKUNFT_FINDEN_ABWEICHUNG,
	HERKUNFT_FINDEN_EINSICHT,
	RESTE_C3B_AB,
	resteC3bAb
} from '#lib/domain/entscheidbaum.js';
import { karteMitReglement } from '#lib/domain/reglement.js';
import { VON_HAND_EINWAND_ZEIGER_NUR_MILDER } from '#lib/domain/vonhand.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import { BLATT, ERSETZUNGEN, GEFASST, GEFASST_VORHER, KUERZER, NOTARIAT } from '#lib/rules/quorum-2026-12-11.js';
import { BLATT as BLATT_VORHER } from '#lib/rules/quorum-2026-12-09.js';

const NEU = holeRegelwerk('2026-12-11');
const VOR = holeRegelwerk('2026-12-10');
const ZWECK = 'k-zweckbestimmung';
const NOTWENDIG = 'k-baulich-notwendig';
const MIT_FRIST = ['k-zweckbestimmung', 'k-grundstueck-verkauf', 'k-sonderrecht-abgrenzen', 'k-vorkaufsrecht', 'k-aufhebung', 'k-reglement-andere-ordnung'];

const knoten = (rw: Regelwerk, id: string) => rw.knoten.find((x) => x.id === id)!;
const roh = (t: string) => JSON.stringify(t).slice(1, -1);
const saal = (rw: Regelwerk, id: string) => ergebniskarte(rw, knoten(rw, id)).einwandImSaal ?? '';
/** Der Kasten ohne hinterlegte Regel (wie `fassung-2026-12-09.test.ts`). */
function ohneRegel(rw: Regelwerk, id: string): string {
	const k = knoten(rw, id);
	const e = { kopfbasis: k.kopfbasis, knotenId: k.id, reglementsverhalten: k.reglementsverhalten, typ: k.typ, fassung: rw.fassung };
	return karteMitReglement(ergebniskarte(rw, k), null, null, null, null, undefined, e).reglementsvorbehalt ?? '';
}

describe('Fassung 2026-12-11', () => {
	it('ist die aktuelle und in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('ändert nur Texte: dieselben Knoten, Fragen und Mehrheiten wie 2026-12-10', () => {
		const gerüst = (rw: Regelwerk) => rw.knoten.map((k) => [k.id, k.typ, k.kopfbasis, k.reglementsverhalten]);
		expect(gerüst(NEU)).toEqual(gerüst(VOR));
		expect(NEU.fragen.map((f) => f.id)).toEqual(VOR.fragen.map((f) => f.id));
	});

	it('ersetzt das Blatt an den sechs Karten und nirgends sonst', () => {
		for (const [alt, neu, n] of ERSETZUNGEN) {
			expect(JSON.stringify(VOR).split(roh(alt)).length - 1, alt.slice(0, 40)).toBe(n);
			expect(JSON.stringify(NEU).split(roh(neu)).length - 1, neu.slice(0, 40)).toBe(n);
		}
		expect(BLATT.startsWith(BLATT_VORHER)).toBe(true);
	});

	it('der Schalter beginnt mit dieser Fassung', () => {
		expect(RESTE_C3B_AB).toBe('2026-12-11');
		expect(resteC3bAb('2026-12-11')).toBe(true);
		expect(resteC3bAb('2026-12-10')).toBe(false);
		expect(resteC3bAb(undefined)).toBe(false);
	});
});

describe('Das Blatt und der Weg an den sechs Karten mit Frist (C2-R2-L-9, C2-R3-L-10; Fachfrage C3B3-F-1, F-2)', () => {
	it('das Blatt sagt die Folge der Frist und kein Verlängern', () => {
		expect(BLATT).toContain('Schreiben Sie dazu, dass der Antrag nicht angenommen ist, wenn bis dahin nicht jedes Blatt eingegangen ist.');
		expect(BLATT).toContain('Verlängern lässt sich die Frist nicht; wählen Sie sie deshalb nicht zu knapp, etwa drei Wochen.');
		expect(BLATT).toContain('Wer bei einem ausländischen Anbieter signiert, schickt das Original;');
		expect(BLATT).toContain('ein neues Blatt für alle, auch für die, die schon unterschrieben haben');
	});

	it('angenommen am Eingang, gefasst mit der letzten Unterschrift, nur an den sechs Karten', () => {
		for (const id of MIT_FRIST) {
			const neu = knoten(NEU, id).einstimmigkeitsweg!;
			expect(neu, id).toContain(BLATT);
			expect(neu.split(GEFASST).length - 1, id).toBe(1);
			expect(neu, id).not.toContain(GEFASST_VORHER);
			expect(knoten(VOR, id).einstimmigkeitsweg, id).toContain(GEFASST_VORHER);
		}
		const uebrige = NEU.knoten.filter((k) => k.einstimmigkeitsweg && !MIT_FRIST.includes(k.id));
		expect(uebrige.length).toBeGreaterThan(0);
		for (const k of uebrige) {
			expect(k.einstimmigkeitsweg, k.id).not.toContain(GEFASST);
			expect(k.einstimmigkeitsweg, k.id).toBe(knoten(VOR, k.id).einstimmigkeitsweg);
		}
	});

	it('das Notariat in der Vorbereitung nur an der Zweckbestimmung (C3B-R2-L-6)', () => {
		expect(knoten(NEU, ZWECK).einstimmigkeitsweg).toContain(`${BLATT} ${KUERZER} ${NOTARIAT}`);
		expect(knoten(VOR, ZWECK).einstimmigkeitsweg).not.toContain('Fragen Sie das Notariat');
		for (const id of MIT_FRIST.filter((i) => i !== ZWECK)) expect(knoten(NEU, id).einstimmigkeitsweg, id).not.toContain(NOTARIAT);
	});
});

describe('Der Abschnitt im Saal an der Zweckbestimmung (Fachfrage C3B3-F-1 bis F-5)', () => {
	it('ab 2026-12-11 der neue Abschnitt, 2026-12-10 der bisherige', () => {
		expect(saal(NEU, ZWECK)).toBe(EINWAND_IM_SAAL_NUR_MILDER_C3B3);
		expect(saal(VOR, ZWECK)).toBe(EINWAND_IM_SAAL_NUR_MILDER_C3B);
	});

	it('Folge der Frist, kein Verlängern, Anfechtungsfrist läuft weiter (F-1)', () => {
		const t = EINWAND_IM_SAAL_NUR_MILDER_C3B3;
		expect(t).toContain('ist der Antrag nicht angenommen. Schreiben Sie auch das auf das Blatt.');
		expect(t).toContain('Verlängern Sie die Frist nicht;');
		expect(t).toContain('Ein neuer Versuch hält die Frist für eine Anfechtung der Ablehnung an der Versammlung nicht auf (Rz. 230 ad Art. 712m).');
	});

	it('alle, die nicht zugestimmt haben, erhalten das Blatt, auch wer Nein stimmte (F-4-2, R1-F-1, R2-F-1)', () => {
		expect(EINWAND_IM_SAAL_NUR_MILDER_C3B3).toContain('Fehlt eine Zustimmung, erhalten das Blatt alle, die es nicht im Saal unterschrieben haben: wer fehlte, sich enthielt, nicht stimmte, Nein stimmte oder vor dem Unterschreiben ging.');
		expect(EINWAND_IM_SAAL_NUR_MILDER_C3B3).toContain('Sagen Sie dazu, dass sie das Blatt bis zur Frist unterschreiben können; wer im Saal ist, erhält es gleich dort.');
		expect(EINWAND_IM_SAAL_NUR_MILDER_C3B3).not.toContain('Fehlt sonst eine Zustimmung');
	});

	it('Protokoll und Mitteilung (F-3)', () => {
		expect(EINWAND_IM_SAAL_NUR_MILDER_C3B3).toContain('Halten Sie im Protokoll fest, dass der Antrag an der Versammlung abgelehnt ist, weil Zustimmungen fehlen');
		expect(EINWAND_IM_SAAL_NUR_MILDER_C3B3).toContain('braucht es eine öffentliche Beurkundung, ist er erst mit der Urkunde angenommen. Sobald alle da sind, spätestens nach der Frist, teilt die Bewirtschaftung oder, ohne sie, die Person auf dem Blatt allen mit, ob der Antrag angenommen ist.');
	});

	it('Signatur und «gefasst» (F-5-2, F-2-1)', () => {
		const t = EINWAND_IM_SAAL_NUR_MILDER_C3B3;
		expect(t).toContain('Prüfen können Sie eine PDF-Datei beim Validator des Bundes, validator.admin.ch.');
		expect(t).toContain('Bestätigt er sie nicht, genügt die Datei nicht');
		expect(t).not.toContain('Eine andere elektronische Unterschrift genügt nicht sicher');
		expect(t).toContain('Angenommen ist der Antrag nur, wenn alle Blätter bis zur Frist eingegangen sind, so wie es auf dem Blatt steht. Gefasst ist er dann mit der letzten Unterschrift (Rz. 128 ad Art. 712m).');
	});
});

describe('Kerntext für alle Fassungen', () => {
	it('der Hinweis über der Maske: Ergebnis, Folge der Frist, Enthaltung, Protokoll (C3B-L-13, C2-R2-L-9, C3B-L-12, C2-R2-L-8)', () => {
		const d = VON_HAND_EINWAND_ZEIGER_NUR_MILDER;
		expect(d).toContain('brauchen Sie dafür nicht; das Ergebnis stellen Sie wie sonst mit der Abstimmung fest.');
		expect(d).toContain('Es nennt, bei wem die Blätter eingehen, eine Frist dafür von etwa drei Wochen, kürzer als einen Monat, und dass der Antrag sonst nicht angenommen ist.');
		expect(d).toContain('Fehlt eine Zustimmung, erhalten das Blatt alle, die es nicht im Saal unterschrieben haben, auch wo die Karte nur die Abwesenden nennt; die Anwesenden erhalten es gleich dort.');
		expect(d).toContain('Halten Sie im Protokoll fest: an der Versammlung abgelehnt, weil Zustimmungen fehlen, wer das Blatt erhält und bis wann. Schreiben Sie dazu, dass der Antrag angenommen ist, wenn bis dahin alle Blätter da sind; braucht es eine öffentliche Beurkundung, ist er erst mit der Urkunde angenommen.');
	});

	it('nach einer Ablehnung notwendiger Arbeiten: festhalten und die Rechnung (C2-R3-L-7; C3B3-F-6-1)', () => {
		const r = lesartVon('L13')?.ratNachAblehnungBeiNotwendigenArbeiten ?? '';
		expect(r).toContain('und gibt ihr danach die Rechnung. Davon hängt ab, ob die Gemeinschaft die Kosten trägt');
		expect(r).toContain('Hat die Gemeinschaft keine Bewirtschaftung, geht die Rechnung an alle Eigentümer.');
		expect(r).toContain('(Rz. 159, 178 ad Art. 712b)');
	});
});

describe('Das Einsichtsrecht im Kasten (C3B-L-14)', () => {
	it('ab 2026-12-11 mit dem Satz der Website, 2026-12-10 ohne', () => {
		expect(HERKUNFT_FINDEN_EINSICHT).toContain('Als Eigentümer dürfen Sie die Protokolle bei der Bewirtschaftung einsehen (SVIT-Kommentar Rz. 126b ad Art. 712n). Ohne Bewirtschaftung bewahrt sie auf, wer den Vorsitz führte (ZGB Art. 712n Abs. 2).');
		expect(ohneRegel(NEU, NOTWENDIG)).toContain(HERKUNFT_FINDEN_EINSICHT);
		expect(ohneRegel(VOR, NOTWENDIG)).toContain(HERKUNFT_FINDEN_ABWEICHUNG);
		expect(ohneRegel(VOR, NOTWENDIG)).not.toContain('Als Eigentümer dürfen Sie die Protokolle');
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		// Codeprüfung c3b3, Durchgang 2: ohne Anker liefe `slice(-1)` still durch.
		expect(lesartVon('L13')!.ratNachAblehnungBeiNotwendigenArbeiten!.indexOf('Wer selbst handelt')).toBeGreaterThan(-1);
		// Laien C3B3-R3-L-5: auch der neue Teil des Rats zur Notmassnahme, den `check:texte` nicht misst (der Satz davor ist Bestand).
		const neu = [BLATT, GEFASST, KUERZER, NOTARIAT, EINWAND_IM_SAAL_NUR_MILDER_C3B3, VON_HAND_EINWAND_ZEIGER_NUR_MILDER, HERKUNFT_FINDEN_EINSICHT, ((r) => r.slice(r.indexOf('Wer selbst handelt')))(lesartVon('L13')!.ratNachAblehnungBeiNotwendigenArbeiten!)];
		for (const t of neu) for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
