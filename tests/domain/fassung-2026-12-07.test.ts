/**
 * Fassung 2026-12-07: Ausstand und Beschluss von Hand (Block c2 der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`,
 * «Schnitt von (c)»). Hier die Proben, dass im Regelwerk nur die mehreren Säumigen und das Blatt im Weg zur
 * Zustimmung aller sich ändern (der Hinweis zur Vollmacht bleibt, Codeprüfung c2, M1), die neuen Sätze im Kasten und im Abschnitt zum Einwand im Saal erst ab dieser Fassung stehen
 * (AD-4), die Maske an der Zweckbestimmung ab 2026-12-05 ohne den Grund «Eingewendete Bestimmung» auskommt, die
 * Lesarten den Vorbehalt des Reglements tragen und kein neuer Satz länger als die Schranke ist. Fachfrage `quellen`
 * `pruefung/berichte/2026-11-25-votum-c2-fachfrage-fach.md`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { lesartVon, pruefeLesartenImRegelwerk, SCHRIFTLICH_AUSGESCHLOSSEN } from '#lib/domain/lesarten.js';
import {
	EINWAND_IM_SAAL_NUR_MILDER,
	EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF,
	einwandNurMilderAm,
	ergebniskarte,
	FOLGE_DER_WAHL_UNKLAR_NOTWENDIG,
	FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH,
	handUndAusstandAb
} from '#lib/domain/entscheidbaum.js';
import { karteMitReglement, type Reglementsregel } from '#lib/domain/reglement.js';
import { verlangeEinwandOhneOffenenDurchgang, VON_HAND_EINWAND_ZEIGER_NUR_MILDER } from '#lib/domain/vonhand.js';
import { saetze } from '../../scripts/lib/textform.mjs';
import { satzlaengeInOrdnung } from './satzlaenge-schritt8';
import { ERSETZUNGEN, MEHRERE_SAEUMIGE, MEHRERE_SAEUMIGE_VOTUM, VOR_K } from '#lib/rules/quorum-2026-12-07.js';
import { MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER } from '#lib/rules/quorum-2026-12-03.js';
import { VOR_K as VOR_K_VORHER } from '#lib/rules/quorum-2026-12-04.js';

const NEU = holeRegelwerk('2026-12-07');
const VOR = holeRegelwerk('2026-12-06');
const PROZESS = 'k-prozessfuehrung';
const ZWECK = 'k-zweckbestimmung';
const NOTWENDIG = 'k-baulich-notwendig';

/** Der Kasten ohne Regel, unter einer angewandten Regel, und der Abschnitt zum Einwand im Saal (wie 2026-12-05). */
function kaesten(rw: Regelwerk, id: string): { ohne: string; mit: string; saal: string } {
	const k = rw.knoten.find((x) => x.id === id)!;
	const karte = ergebniskarte(rw, k);
	const e = { kopfbasis: k.kopfbasis, knotenId: k.id, reglementsverhalten: k.reglementsverhalten, typ: k.typ, fassung: rw.fassung };
	const regel = {
		id: 'r1',
		stwegId: 's1',
		geschaeftsart: 'organe',
		knotenId: k.id,
		kopfbasis: 'anwesend_vertreten',
		kopfSchwelle: { zaehler: 2, nenner: 3, art: 'mindestens' },
		quotenbasis: 'keine',
		quotenSchwelle: null,
		fundstelle: 'Reglement Art. 14',
		gueltigAb: '2020-01-01',
		gueltigBis: null
	} as unknown as Reglementsregel;
	const ohne = karteMitReglement(karte, null, null, null, null, undefined, e).reglementsvorbehalt ?? '';
	const mit = karteMitReglement(karte, regel, null, null, null, undefined, e).reglementsvorbehalt ?? '';
	return { ohne, mit, saal: karte.einwandImSaal ?? '' };
}

const GEMISCHT = 'Fällt das Ergebnis nach Ihrer Bestimmung anders aus als nach dem Gesetz, halten Sie im Protokoll fest';
const NUR_STRENGER = 'Scheitert ein Antrag nur an einer strengeren Bestimmung oder erreicht er nur eine mildere';

describe('Fassung 2026-12-07', () => {
	it('ist die aktuelle und in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toEqual([]);
		expect(handUndAusstandAb('2026-12-06')).toBe(false);
		expect(handUndAusstandAb('2026-12-07')).toBe(true);
		expect(handUndAusstandAb(undefined)).toBe(false);
	});

	it('ändert gegenüber der Vorfassung nur die mehreren Säumigen, das Blatt im Weg und den Freigabevermerk', () => {
		const ersetzt: Regelwerk = JSON.parse(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(VOR)));
		const ohne = (rw: Regelwerk) => ({ ...rw, fassung: '', freigabevermerk: '' });
		expect(ohne(NEU)).toEqual(ohne(ersetzt));
		expect(ERSETZUNGEN).toHaveLength(3);
		expect(NEU.freigabevermerk.startsWith(VOR.freigabevermerk)).toBe(true);
	});

	it('an k-prozessfuehrung die Angehörigen und die Vertretung, in der Vorfassung der alte Satz', () => {
		const neu = NEU.knoten.find((k) => k.id === PROZESS)!;
		const vor = VOR.knoten.find((k) => k.id === PROZESS)!;
		expect(neu.begruendung).toContain(MEHRERE_SAEUMIGE);
		// Wie es in Votum geht, nur in der Anwendung (C2-R2-F-4).
		expect(neu.begruendung).toContain(`${MEHRERE_SAEUMIGE} ${MEHRERE_SAEUMIGE_VOTUM}`);
		expect(vor.begruendung).toContain(MEHRERE_SAEUMIGE_VORHER);
		expect(neu.begruendung).not.toContain(MEHRERE_SAEUMIGE_VORHER);
		// Fachfrage C2-F-1-1: die Vertretung an allen Ausgeschlossenen, nicht nur am Säumigen.
		expect(MEHRERE_SAEUMIGE).toContain('Über die Klage gegen ihn stimmen er, sein Ehegatte und seine Verwandten in gerader Linie nicht mit, auch wenn diese selbst zahlen');
		expect(MEHRERE_SAEUMIGE).toContain('weder selbst noch durch einen Vertreter noch als Vertreter anderer');
		expect(MEHRERE_SAEUMIGE).toContain('Wer einem von ihnen eine Vollmacht gegeben hat, zählt dafür wie ein Abwesender (BGE 134 III 481 E. 3.9).');
		// Der Hinweis derselben Karte bleibt unverändert (Codeprüfung c2, M1).
		expect(neu.hinweise).toEqual(vor.hinweise);
	});

	it('Website: derselbe Satz im Absatz «Bei ausstehenden Beiträgen»', () => {
		const absatz = (k: typeof VOR_K) => (k[PROZESS] ?? []).find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')?.text ?? '';
		expect(absatz(VOR_K)).toContain(MEHRERE_SAEUMIGE);
		expect(absatz(VOR_K_VORHER)).toContain(MEHRERE_SAEUMIGE_VORHER);
		expect(absatz(VOR_K)).not.toContain(MEHRERE_SAEUMIGE_VORHER);
		expect(absatz(VOR_K)).not.toContain(MEHRERE_SAEUMIGE_VOTUM);
	});

	it('Protokollsatz unter einer Regel: ab dieser Fassung auch die gemischte Bestimmung (NR133-R3-F-5)', () => {
		for (const id of ['k-baulich-nuetzlich', 'k-benutzungsweise', NOTWENDIG]) {
			const neu = kaesten(NEU, id).mit;
			const vor = kaesten(VOR, id).mit;
			expect(neu, id).toContain(GEMISCHT);
			expect(neu, id).not.toContain(NUR_STRENGER);
			expect(vor, id).toContain(NUR_STRENGER);
			expect(vor, id).not.toContain(GEMISCHT);
		}
		// An der notwendigen Massnahme ersetzt das Urteil den Beschluss (C2-R3-F-1), sonst hebt es nur auf.
		expect(kaesten(NEU, NOTWENDIG).mit).toContain('Zudem kann jeder Eigentümer, auch wenn die Bestimmung gilt, mit einem eigenen Gesuch verlangen, dass das Gericht die notwendigen Arbeiten anordnet.');
		expect(kaesten(NEU, NOTWENDIG).mit).toContain('Das Gesuch geht ohne Schlichtung an das Gericht am Ort der Liegenschaft');
		expect(kaesten(NEU, NOTWENDIG).mit).not.toContain('Das Gericht hebt die Ablehnung dann nur auf');
		expect(kaesten(NEU, 'k-benutzungsweise').mit).toContain('Das Gericht hebt die Ablehnung dann nur auf');
		// An der Zweckbestimmung bleibt der eigene Satz (nur der mildere Fall).
		expect(kaesten(NEU, ZWECK).mit).toContain('Erreicht ein Antrag nur Ihre Bestimmung, nicht die Zustimmung aller');
	});

	it('Zweckbestimmung: Prüfpunkt, Frist, Datum, Original und Rückzug ab dieser Fassung (C2-F-3-1, C2-F-3-2)', () => {
		expect(kaesten(NEU, ZWECK).saal).toBe(EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF);
		expect(kaesten(VOR, ZWECK).saal).toBe(EINWAND_IM_SAAL_NUR_MILDER);
		const s = EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF;
		expect(s).toContain('hier geht sie auch ausserhalb einer Versammlung (Rz. 8a, 124, 128 ad Art. 712m)');
		expect(s).toContain('Fragen Sie das Notariat schon vor der Versammlung');
		expect(s).toContain('Schliesst Ihr Reglement schriftliche Beschlüsse aus, fragen Sie dabei auch');
		expect(s).toContain('Fehlt nur die Zustimmung von Abwesenden, verkünden Sie: an der Versammlung abgelehnt, weil ihre Zustimmung fehlt');
		expect(s).toContain('nach dem Schweizer Signaturgesetz, mit qualifiziertem Zeitstempel');
		expect(s).toContain('Die Frist für eine Anfechtung der Ablehnung läuft trotzdem ab der Versammlung');
		expect(s).toContain('Schreiben Sie darauf eine Frist, kürzer als einen Monat, etwa drei Wochen; so steht vor Ablauf der Anfechtungsfrist fest');
		expect(s).toContain('dass für die Frist das Original zählt oder eine Datei mit qualifizierter elektronischer Signatur nach Schweizer Recht');
		expect(s).toContain('zieht jemand zurück, behandeln Sie den Antrag als nicht angenommen.');
		// Kein «ausser Ihr Reglement schliesst ihn aus» (C2-F-3-1: zu streng an einer Vereinbarung).
		expect(s).not.toMatch(/ausser Ihr Reglement/);
		expect(s).not.toContain('bleibt ein schriftlicher Beschluss aller');
		// Codeprüfung c2, N1 und Durchgang 2, H-2: der Rückzug vor «Gefasst ist …», damit «Danach kann ihn …» am Beschluss bleibt.
		const [rueckzug, gefasst, danach] = ['zieht jemand zurück', 'Gefasst ist der Beschluss mit der letzten', 'Danach kann ihn'].map((t) => s.indexOf(t));
		expect(rueckzug).toBeGreaterThan(-1);
		expect(rueckzug).toBeLessThan(gefasst);
		expect(gefasst).toBeLessThan(danach);
	});

	it('notwendige Massnahme: das Gesuch ohne Schlichtung, getrennt von der Anfechtung (C2-F-5-1)', () => {
		expect(kaesten(NEU, NOTWENDIG).ohne).toContain(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH);
		expect(kaesten(VOR, NOTWENDIG).ohne).toContain(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG);
		expect(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH).not.toContain('dabei zu verlangen');
		expect(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH).toContain('Sicher ist, das Gesuch innert eines Monats nach der Ablehnung einzureichen.');
		expect(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH).toContain('Das ist ein eigenes Verfahren, in der Regel zuerst mit einem Gesuch an die Schlichtungsbehörde');
		expect(FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH).toContain('249 Bst. d Ziff. 1');
	});

	it('Maske: an der Zustimmung aller ab 2026-12-05 ohne den Grund, der Kern weist ihn ab', () => {
		expect(einwandNurMilderAm({ typ: 'einstimmigkeit', fassung: '2026-12-05' })).toBe(true);
		expect(einwandNurMilderAm({ typ: 'einstimmigkeit', fassung: '2026-12-04' })).toBe(false);
		expect(einwandNurMilderAm({ typ: 'qualifiziertes_mehr', fassung: '2026-12-07' })).toBe(false);
		expect(() =>
			verlangeEinwandOhneOffenenDurchgang({
				grund: 'eingewendete_bestimmung',
				durchgangOffen: false,
				amErfordernis: false,
				nachGesetzAngenommen: true
			})
		).toThrow();
		expect(VON_HAND_EINWAND_ZEIGER_NUR_MILDER).toContain('auch die abwesenden');
		// Seit Block c3b mit dem Namen der Maske (Laien C2-R3-L-9).
		expect(VON_HAND_EINWAND_ZEIGER_NUR_MILDER).toContain('Die Maske «Beschluss von Hand festhalten» brauchen Sie dafür nicht');
		const svelte = readFileSync('src/lib/components/BeschlussVonHand.svelte', 'utf8');
		expect(svelte).toContain('{#if einwand && !einwand.nurMilder}');
		const server = readFileSync('src/lib/server/abstimmung.ts', 'utf8');
		expect(server).toContain('!einwandNurMilderAm(t.erfordernis)');
	});

	it('Lesarten: der Vorbehalt des Reglements beim schriftlichen Weg (K5G5 H-2, C2-F-4-1), Kerntext', () => {
		const l2 = lesartVon('L2')!;
		expect(l2.nachAnnahme).toContain(SCHRIFTLICH_AUSGESCHLOSSEN('wird sie'));
		const l6 = JSON.stringify(lesartVon('L6'));
		expect(l6.split(SCHRIFTLICH_AUSGESCHLOSSEN('gilt sie')).length - 1).toBe(2);
		expect(l6.split(SCHRIFTLICH_AUSGESCHLOSSEN('wird sie')).length - 1).toBe(1);
		expect(lesartVon('L12')!.ratNachAnnahme).toContain('sofern Ihr Reglement das nicht ausschliesst (Rz. 127 ad Art. 712m)');
		expect(lesartVon('L11')!.stattNaechsterVersammlung).toContain('Alle stimmen schriftlich zu, wenn Ihr Reglement das nicht ausschliesst');
	});

	it('Ergebnisnachgang: die drei Sätze zum Widerspruch beim Verwalter und beim Vorsitz', () => {
		const svelte = readFileSync('src/lib/components/Ergebnisnachgang.svelte', 'utf8');
		// Block c3f: ein dritter Zweig, der Verwalter in eigener Sache (Häkchen L8).
		expect(svelte.split('{WIDERSPRUCH_FRAGEN}').length - 1).toBe(3);
		expect(svelte.split('{WIDERSPRUCH_FESTHALTEN}').length - 1).toBe(3);
		expect(svelte.split('{WIDERSPRUCH_FOLGE_SCHWEIGEN}').length - 1).toBe(3);
	});

	it('neue Sätze nicht länger als die Hausgrenze', () => {
		const neue = [
			MEHRERE_SAEUMIGE,
			MEHRERE_SAEUMIGE_VOTUM,
			EINWAND_IM_SAAL_NUR_MILDER_RUECKLAUF,
			FOLGE_DER_WAHL_UNKLAR_NOTWENDIG_GESUCH,
			VON_HAND_EINWAND_ZEIGER_NUR_MILDER,
			SCHRIFTLICH_AUSGESCHLOSSEN('wird sie'),
			GEMISCHT + ', ob der Antrag das gesetzliche Erfordernis erreicht hätte.',
			// Codeprüfung c2, N2: auch der Kasten an der notwendigen Massnahme und L11.
			((t) => t.slice(t.indexOf('Fällt das Ergebnis'), t.indexOf('Wird im Saal bestritten')))(kaesten(NEU, NOTWENDIG).mit),
			lesartVon('L11')!.stattNaechsterVersammlung ?? ''
		];
		// Seit Schritt 8 misst der Satzteiler über «Bst.» und «i.V.m.» hinweg; die seither bekannten langen Sätze nimmt `satzlaengeInOrdnung` aus (S8-1).
		expect(neue.flatMap((t) => saetze(t)).filter((s) => !satzlaengeInOrdnung(s))).toEqual([]);
	});
});
