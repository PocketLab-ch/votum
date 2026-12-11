/**
 * Block (c3d) der Kaskade `2026-11-19-votum-pendenzen-kaskade.md` («Schnitt von (c3d)»): Texte im Saal, Zählblatt
 * und Auszählmappe, Kerntext ohne neue Fassung. Fachfragen `quellen/pruefung/berichte/2026-11-27-votum-c3d-fachfrage-fach.md`.
 */
import { describe, expect, it } from 'vitest';
import { L11_JE_EINHEIT, lesartVon } from '#lib/domain/lesarten.js';
import { zaehlweiseInWorten } from '#lib/domain/gemeinschaft.js';
import { ZETTEL_GEHEIM } from '#lib/server/pdf/stimmzettel.js';
import {
	AUSWEG_ANDERE_LESART,
	GEHEIM_HINWEIS_LEITUNG,
	L8_OHNE_ZAHLEN,
	STICHENTSCHEID_VERWALTER_UMSTRITTEN,
	sichererWegOhneZahlenAb,
	VORLESEN_OHNE_ZWEITEN_SATZ,
	andereLesartInWorten,
	widerspruchVorlesen,
	type ErgebnisNachAndererLesart
} from '#lib/domain/auszaehlung.js';
import { readFileSync } from 'node:fs';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';

const datei = (p: string) => readFileSync(p, 'utf8');

describe('Rat von L13 nach einer Annahme in der Sie-Form (Laien C1-L-12)', () => {
	it('kein «er» mehr, das offen liess, wer wartet und fragt', () => {
		const l13 = lesartVon('L13')!;
		for (const t of [l13.nachAnnahme!, l13.nachAnnahmeBeiDerWahl!]) {
			expect(t).not.toMatch(/\b(Er|er) (wartet|fragt|rechnet)\b/);
			expect(t).toContain('Wollen Sie sicher gehen, stellen Sie das Protokoll rasch und nachweisbar allen zu, etwa eingeschrieben.');
			expect(t).toContain('Warten Sie dann, bis die Frist für alle abgelaufen ist.');
			for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		}
	});
});

describe('Wer die Wertquote auf den Zettel schreibt (Laien C1-L-13)', () => {
	it('das Zählblatt sagt es, mit klarem Bezug statt «Dort»', () => {
		expect(ZETTEL_GEHEIM).not.toContain('Dort zählen Sie');
		expect(ZETTEL_GEHEIM).toContain('ein Zettel je Kopfstimme mit deren Wertquote. Zählt Ihre Gemeinschaft oder das Traktandum eine Kopfstimme je Eigentümer, trägt sein Zettel die Summe seiner Einheiten.');
		expect(ZETTEL_GEHEIM).toContain('Geben Sie jedem Stimmenden seine Zettel, auch die der Vertretenen.');
		for (const s of saetze(ZETTEL_GEHEIM)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});

describe('Der Satz zur Kopfstimme je Einheit und der Kasten «So wird gezählt» (Codeprüfung c3c, H6)', () => {
	it('der Kasten nennt die Einstellung mit denselben Worten, auf die der Satz zeigt', () => {
		// Der Satz zitiert die Beschriftungen der Maske; die Leitung sucht sie im Kasten. Wird der Kasten umformuliert,
		// fiel das bisher keinem Wächter auf (nur die Maske war gedeckt, `fassung-2026-12-13.test.ts`).
		expect(L11_JE_EINHEIT).toContain('«Eine Kopfstimme je Einheit»');
		expect(L11_JE_EINHEIT).toContain('«Nebenobjekte tragen eine eigene Kopfstimme»');
		// Der Titel des Kastens, auf den der Satz zeigt (Codeprüfung c3d, niedrig 7).
		expect(L11_JE_EINHEIT).toContain('Kasten «So wird gezählt»');
		expect(datei('src/routes/gemeinschaften/[id=kennung]/+page.svelte')).toContain("'So wird gezählt'");
		const mit = zaehlweiseInWorten('per_unit', true, 'Art. 5 Reglement');
		const ohne = zaehlweiseInWorten('per_unit', false, 'Art. 5 Reglement');
		expect(mit.toLowerCase()).toContain('eine kopfstimme je einheit');
		expect(ohne.toLowerCase()).toContain('eine kopfstimme je einheit');
		expect(mit).toContain('Nebenobjekte tragen dabei eine eigene Kopfstimme');
		expect(ohne).toContain('Nebenobjekte tragen dabei keine Kopfstimme');
	});
});

describe('«dasselbe Ergebnis» mit der Zahl aller Eigentümer (Laien C1-L-10)', () => {
	const r: ErgebnisNachAndererLesart = {
		// Wie die Anwendung es unter «Alle Eigentümer» und L11 «Einfaches Mehr» erzeugt (Fach C3D-R1, Nebenbefund).
		kennung: 'L11',
		eigeneWahl: 'Einfaches Mehr',
		wahl: 'Qualifiziertes Mehr',
		verlangt: 'mehr als die Hälfte aller Eigentümer und mehr als die Hälfte aller Wertquoten',
		feststellbar: true,
		angenommen: false,
		koepfe: { ja: 3, basis: 10, schwelle: 6, erreicht: false },
		quoten: null,
		abweichend: false,
		zahlenAuchGleich: true
	};
	it('nur wo das andere Mehr die Köpfe aller zählt, sagt die Leitung, woher die Zahl kommt', () => {
		const mit = andereLesartInWorten({ ...r, anderesNachZaehlweiseAlle: true }, false);
		expect(mit.leitung).toContain('dasselbe Ergebnis: 3 Ja von 10 Kopfstimmen, nötig 6. Dieses zweite Ergebnis zählt die Köpfe unter allen Eigentümern');
		// Das Protokoll behält seinen Wortlaut.
		expect(mit.protokoll).not.toContain('zählt die Köpfe unter allen Eigentümern');
		expect(andereLesartInWorten(r, false).leitung).not.toContain('zählt die Köpfe unter allen Eigentümern');
		// Ohne Zahlen (geheim) kein Satz zu einer Zahl, die nicht dasteht.
		expect(andereLesartInWorten({ ...r, anderesNachZaehlweiseAlle: true }, true).leitung).not.toContain('Dieses zweite Ergebnis');
	});
});

const ohneLeerraum = (t: string) => t.replace(/\s+/g, ' ').replace(/> /g, '');
const kurz = (t: string) => {
	for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
};

describe('Rat nach einer Annahme an L17 (Laien C1-L-7; Fachfrage C3D-F-1)', () => {
	it('erst nach den Fristen aus dem Fonds, mit der Bedingung zum gemeinsamen Antrag', () => {
		const t = lesartVon('L17')!.nachAnnahme!;
		expect(t).toContain('aus dem Fonds wird dann erst bezahlt, wenn die Fristen abgelaufen sind und nichts gekommen ist.');
		// Rechnung und Vergabe vor der Wartezeit (Laien C3D-L-3), Dringliches (C3D-L-5, Fach C3D-R1-F-2).
		expect(t.indexOf('Standen Arbeit und Bezahlung')).toBeLessThan(t.indexOf('Warten Sie danach noch einige Wochen'));
		expect(t).toContain('veranlasst die Bewirtschaftung auch vorher (ZGB Art. 712s Abs. 1)');
		expect(t).not.toContain('oder trotzdem aus dem Fonds');
		expect(t).toContain('Hat der Fonds schon bezahlt und soll er es nicht tragen, legt sie zugleich fest');
		expect(t).toContain('Was davon eilt, etwa eine Notabdichtung');
		expect(t).not.toContain('sobald die Fristen abgelaufen sind: Warten Sie danach');
		expect(t).toContain('Wurde über die Arbeit eigens beschlossen, schuldet die Gemeinschaft die Rechnung ohnehin');
		expect(t).toContain('Standen Arbeit und Bezahlung in einem Antrag, kann die Aufhebung auch die Arbeit treffen');
		// Wer nachfragt, wie an L13 (Laien C3D-R2-L-1); nur die Notmassnahme vorher (Fach C3D-R2-F-2).
		expect(t).toContain('ob die Gemeinschaft zuwartet und wer nachfragt');
		expect(t).toContain('etwa eine Notabdichtung');
		expect(t).not.toContain('nicht geklärt');
		kurz(t);
	});
	it('steht hinter dem allgemeinen Rat, wenn die Annahme nur nach «Nach dem SVIT-Kommentar» besteht', () => {
		const w = andereLesartInWorten(
			{
				kennung: 'L17',
				eigeneWahl: 'Nach dem SVIT-Kommentar',
				wahl: 'Strengere Auffassung',
				verlangt: 'das qualifizierte Mehr',
				feststellbar: true,
				angenommen: false,
				koepfe: null,
				quoten: null,
				abweichend: true
			},
			false
		);
		expect(w.leitung).toContain('Er gilt ab heute; ohne Anfechtung ist er nach Ablauf dieser Fristen nicht mehr angreifbar. Wollen Sie sicher gehen');
		expect(w.protokoll).not.toContain('aus dem Fonds wird dann erst bezahlt');
	});
});

describe('L11: die Klage wartet nicht auf die weitere Versammlung (Laien C1-L-11; Fachfrage C3D-F-6)', () => {
	it('in beiden Räten, vor dem Verweis auf die Karte, für jede Frist', () => {
		const l11 = lesartVon('L11')!;
		const frist =
			'Läuft schon eine Frist für die Klage, etwa eine des Gerichts oder eine Verjährung, handelt die Bewirtschaftung ' +
			'in dieser Frist und wartet nicht auf die weitere Versammlung. Gibt es keine Bewirtschaftung, handelt, wer im ' +
			// Block c3h (Fachfrage C3H-F-6-1): wer ohne Bewirtschaftung handelt.
			'Beschluss dazu bestimmt ist. Ist niemand bestimmt, handelt im dringenden Fall eine Eigentümerin für die Gemeinschaft ' +
			'(ZGB Art. 647 Abs. 2 Ziff. 2). Läuft eine Frist des Gerichts, beantragt sie vor ihrem Ablauf eine Erstreckung (ZPO ' +
			'Art. 144 Abs. 2). Droht die Verjährung, unterbricht sie diese, bei Geld mit einer Betreibung, sonst mit einem ' +
			'Schlichtungsgesuch (OR Art. 135 Ziff. 2).';
		// Codeprüfung c3e, M1: nicht «danach», sondern sofort einladen.
		expect(l11.ratNachAnnahme!).toContain(`${frist} Laden Sie sicherheitshalber trotzdem sofort zur weiteren Versammlung ein, nicht erst, wenn die Bewirtschaftung gehandelt hat. Bitten Sie die Abwesenden vorher um eine Vollmacht. Wie die Bewirtschaftung jetzt vorgeht`);
		// Nach der Lehre braucht es ohne Anfechtung keine weitere Versammlung (Fach C3D-R1-F-1); die Bestätigung nach
		// einer Anfechtung sagt der Rat schon davor, nur einmal (Codeprüfung c3d).
		expect(l11.ratNachAnnahmeNachDerLehre!).toContain(`${frist} Wie die Bewirtschaftung jetzt vorgeht`);
		expect(l11.ratNachAnnahmeNachDerLehre!).not.toContain('trotzdem');
		expect(l11.ratNachAnnahmeNachDerLehre!.split('Geht eine Anfechtung ein').length - 1).toBe(1);
		// Nur die neuen Sätze; der Fristsatz davor ist Bestand.
		for (const s of saetze(lesartVon('L11')!.ratNachAnnahme!).filter((s) => s.includes('Frist für die Klage') || s.includes('sicherheitshalber trotzdem') || s.includes('Abwesenden vorher'))) {
			expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		}
	});
});

describe('L8 ohne Zahlen und der sichere Weg (Entscheid 26.11.2026; Fachfrage C3D-F-4)', () => {
	const basis: ErgebnisNachAndererLesart = {
		kennung: 'L8',
		eigeneWahl: 'Vollmachten ruhen',
		wahl: 'Die Sitzungsleitung entscheidet',
		verlangt: '',
		feststellbar: true,
		angenommen: true,
		koepfe: null,
		quoten: null,
		abweichend: false,
		sichererWegOhneZahlen: true
	};
	it('an beiden Sätzen mit der Spanne, nicht im Protokoll', () => {
		const ruhend = andereLesartInWorten({ ...basis, ruhendeVollmachten: 2 }, false);
		expect(ruhend.leitung).toContain(`gleich wie die Verwaltung damit gestimmt hätte. ${L8_OHNE_ZAHLEN}`);
		expect(ruhend.protokoll).toBeNull();
		const summen = andereLesartInWorten({ ...basis, summenGrenzen: true }, false);
		expect(summen.leitung).toContain(`gleich wie die Verwaltung mit ihren Vollmachten gestimmt hat. ${L8_OHNE_ZAHLEN}`);
		expect(L8_OHNE_ZAHLEN).toContain('die Stimmen aus den Vollmachten der Verwaltung zählen dabei wie ein Nein');
		// Die Grenze selbst (Codeprüfung c3d, N5): ab 2026-12-02, nicht davor, nicht ohne Fassung mit Datum.
		expect(sichererWegOhneZahlenAb({ fassung: '2026-12-02' })).toBe(true);
		expect(sichererWegOhneZahlenAb({ fassung: '2026-12-13' })).toBe(true);
		expect(sichererWegOhneZahlenAb({ fassung: '2026-12-01' })).toBe(false);
		expect(sichererWegOhneZahlenAb({ fassung: undefined } as never)).toBe(false);
		// Vor der Fassung 2026-12-02 kennt die Karte den sicheren Weg nicht (Codeprüfung c3d, M1).
		const { sichererWegOhneZahlen: _w, ...alt } = basis;
		expect(andereLesartInWorten({ ...alt, ruhendeVollmachten: 2 }, false).leitung).not.toContain('sichere Weg');
		expect(andereLesartInWorten({ ...alt, summenGrenzen: true }, false).leitung).not.toContain('sichere Weg');
		kurz(L8_OHNE_ZAHLEN);
	});
});

describe('Der Ausweg auf Papier und eine andere Lesart nach Wertquoten (Laien C1-R6-L-5; Fachfrage C3D-F-5)', () => {
	it('am Häkchen «geheim» und im Handbuch, mit drei Wegen', () => {
		expect(GEHEIM_HINWEIS_LEITUNG.endsWith(AUSWEG_ANDERE_LESART)).toBe(true);
		expect(AUSWEG_ANDERE_LESART).not.toContain('knapp');
		expect(AUSWEG_ANDERE_LESART).toContain('Offen abzustimmen kann die Versammlung mit dem einfachen Mehr beschliessen');
		expect(ohneLeerraum(datei('docs/versammlung-fuehren.md'))).toContain(AUSWEG_ANDERE_LESART);
		kurz(AUSWEG_ANDERE_LESART);
	});
});

describe('Auszählmappe: die Zahlen statt «nur das Ergebnis» (Laien C1-R3-L-6; Fachfrage C3D-F-3)', () => {
	it('sagt, wo die Zahlen stehen, was ins Protokoll gehört und wann der Umschlag aufgeht', () => {
		const mappe = datei('src/lib/domain/auszaehlmappe.ts');
		expect(mappe).not.toContain('Halten Sie nur das Ergebnis fest');
		expect(mappe).toContain("Ins Protokoll gehört nur, dass geheim abgestimmt wurde und ob das ' +");
		// Seit c3g in `ZETTEL_AUFBEWAHREN`, mit dem Zählblatt geteilt (tests/domain/c3g-saal-reste.test.ts).
		expect(mappe).toContain('`Mehr erreicht ist. ${ZETTEL_AUFBEWAHREN}`');
		expect(mappe).not.toContain('Das Blatt bleibt bei der Verwaltung');
	});
});

describe('Stichentscheid des Verwalters bedingt (Codeprüfung c3b4; Entscheid 26.11.2026; Fachfrage C3D-F-2)', () => {
	it('der Satz zum Vorlesen nennt die Bedingung, und wann er wegfällt', () => {
		const v = widerspruchVorlesen('die Verwaltung');
		expect(v).toContain('Ob sie hier so entscheiden darf, ist umstritten.');
		expect(v).not.toContain('Ob jemand ohne Eigentum');
		expect(v.endsWith(VORLESEN_OHNE_ZWEITEN_SATZ)).toBe(true);
		// Am Vorsitz unverändert.
		expect(widerspruchVorlesen('die Person im Vorsitz')).toContain('Ob jemand ohne Eigentum hier so entscheiden darf, ist nicht geklärt.');
		expect(widerspruchVorlesen('die Person im Vorsitz')).not.toContain(VORLESEN_OHNE_ZWEITEN_SATZ);
	});
	it('eine Stelle für Hinweis, Ergebnisnachgang, Maske und Handbuch', () => {
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN).toContain('Ist der Verwalter nicht selbst Eigentümer in dieser Gemeinschaft');
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN).toContain('zählt nur, ob der Firma selbst eine Einheit gehört');
		kurz(STICHENTSCHEID_VERWALTER_UMSTRITTEN);
		// Block c3f (Fach C3F, 3.2): die Maske der Gemeinschaft mit der Fassung, die auf das Häkchen verweist.
		for (const [p, konstante] of [
			['src/lib/components/Ergebnisnachgang.svelte', '{STICHENTSCHEID_VERWALTER_UMSTRITTEN}'],
			['src/lib/components/GemeinschaftFormular.svelte', '{STICHENTSCHEID_VERWALTER_UMSTRITTEN_EINSTELLUNG}']
		]) {
			expect(datei(p)).toContain(konstante);
			expect(datei(p)).not.toContain('Ob die Klausel trägt, ist umstritten');
		}
		const handbuch = ohneLeerraum(datei('docs/versammlung-fuehren.md'));
		expect(handbuch).toContain(VORLESEN_OHNE_ZWEITEN_SATZ);
		// Der Behelf über den eigenen Namen der Leitung schrieb «entschied der Verwalter» ins Protokoll (Codeprüfung c3d,
		// H1); der Ausschluss bei Entschädigung, Vertrag und Entlastung bleibt Pendenz (Entscheid 27.11.2026).
		// Runde 4: der Ausschluss genannt. Seit Block c3f mit dem Eintrag «Kein Stichentscheid» und ohne «auch als
		// Eigentümerin» (C3D-R5-F-2); Wortlaut in `tests/domain/c3f-kein-stichentscheid.test.ts`.
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN).toContain('Als Eigentümerin ist sie dabei vom Stimmrecht ausgeschlossen');
		expect(STICHENTSCHEID_VERWALTER_UMSTRITTEN).not.toContain('nicht geben');
		// Seit c3g sagt der Satz, was die Leitung dort tut (Laien C3G-R4-L-1).
		expect(VORLESEN_OHNE_ZWEITEN_SATZ).toContain('Geht es um ihre Entschädigung, einen Vertrag oder Rechtsstreit mit ihr oder ihre Entlastung, lesen Sie diesen Text nicht vor');
		expect(handbuch).not.toContain('Ihren eigenen Namen ein');
		// Die übrigen Stellen zum Verwalter sagen dasselbe (Codeprüfung c3d, niedrig 3).
		expect(handbuch.toLowerCase()).not.toContain('ob ein verwalter den stichentscheid haben darf, ist umstritten');
		expect(datei('src/lib/domain/auszaehlmappe.ts')).toContain('Stichentscheid gilt, wenn ');
		expect(handbuch).toContain('zählt nur, ob der Firma selbst eine Einheit gehört');
	});
});
