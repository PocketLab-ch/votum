/**
 * Fassung 2026-12-13: Prozessführung und sicherer Weg (Block c3c der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`,
 * «Schnitt von (c3c)»). Je Satz beide Richtungen: ab 2026-12-13 neu, 2026-12-12 wie vorher (AD-4); Kerntext für alle
 * Fassungen, wo die Fachfrage es trägt. Fachfragen `quellen/pruefung/berichte/2026-11-26-votum-c3c-fachfrage-fach.md`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { L11_JE_EINHEIT, L11_JE_EINHEIT_ALLGEMEIN, L11_JE_EINHEIT_QUALIFIZIERT, L9_JE_EINHEIT, L9_WERTQUOTEN, lesartVon, pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { ergebniskarte, RESTE_C3C_AB, resteC3cAb } from '#lib/domain/entscheidbaum.js';
import { karteMitReglement, type Reglementsregel } from '#lib/domain/reglement.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ABLEHNUNG,
	ERSETZUNGEN,
	JE_EINHEIT,
	JE_EINHEIT_WEBSITE,
	MEHRERE_SAEUMIGE,
	PARTNER_VOLLMACHT,
	PARTNER_WEBSITE,
	RAT_BEI,
	VERLAENGERN,
	VOLLMACHT_AN_IHN,
	VOR_K
} from '#lib/rules/quorum-2026-12-13.js';
import { MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER } from '#lib/rules/quorum-2026-12-12.js';
import { MEHRERE_SAEUMIGE_VOTUM, PARTNER_RAT_WEBSITE, VOLLMACHT_AN_IHN_WEBSITE } from '#lib/rules/quorum-2026-12-13.js';
import { ZAEHLBASIS_WEG } from '#lib/domain/auszaehlung.js';

const NEU = holeRegelwerk('2026-12-13');
const VOR = holeRegelwerk('2026-12-12');
const PROZESS = 'k-prozessfuehrung';
const WURZEL = join(__dirname, '..', '..');
const datei = (pfad: string) => readFileSync(join(WURZEL, pfad), 'utf8');

const knoten = (rw: Regelwerk, id: string) => rw.knoten.find((x) => x.id === id)!;
const roh = (t: string) => JSON.stringify(t).slice(1, -1);
/** Der Kasten unter einer angewandten Regel (wie `fassung-2026-12-09.test.ts`). */
function kasten(rw: Regelwerk, id: string): string {
	const k = knoten(rw, id);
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
	return karteMitReglement(ergebniskarte(rw, k), regel, null, null, null, undefined, e).reglementsvorbehalt ?? '';
}

describe('Fassung 2026-12-13', () => {
	it('ist die aktuelle und in sich stimmig', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('ändert nur Texte: dieselben Knoten, Fragen und Mehrheiten wie 2026-12-12', () => {
		const gerüst = (rw: Regelwerk) => rw.knoten.map((k) => [k.id, k.typ, k.kopfbasis, k.reglementsverhalten]);
		expect(gerüst(NEU)).toEqual(gerüst(VOR));
		expect(NEU.fragen.map((f) => f.id)).toEqual(VOR.fragen.map((f) => f.id));
	});

	it('jede Ersetzung greift so oft wie erwartet, die alte steht nicht mehr da', () => {
		for (const [alt, neu, n] of ERSETZUNGEN) {
			expect(JSON.stringify(VOR).split(roh(alt)).length - 1, alt.slice(0, 40)).toBe(n);
			// Die Sätze zur Kopfstimme je Einheit hängen hinter dem alten Wortlaut, der deshalb bleibt.
			if (!neu.startsWith(alt)) expect(JSON.stringify(NEU).includes(roh(alt)), alt.slice(0, 40)).toBe(false);
		}
	});

	it('der Schalter beginnt mit dieser Fassung', () => {
		expect(RESTE_C3C_AB).toBe('2026-12-13');
		expect(resteC3cAb('2026-12-13')).toBe(true);
		expect(resteC3cAb('2026-12-12')).toBe(false);
		expect(resteC3cAb(undefined)).toBe(false);
	});
});

describe('Die Kopfstimme je Einheit am sicheren Weg (Fachfrage C1-F-N-1, Laien C1-L-9; C3C-F-1)', () => {
	it('der Satz der Fassung ist der des Kerns, mit der Einstellung und den Nebenobjekten (F-1-3)', () => {
		expect(JE_EINHEIT).toBe(L11_JE_EINHEIT);
		expect(JE_EINHEIT).toContain('«Eine Kopfstimme je Einheit» eingestellt (Seite der Gemeinschaft, Kasten «So wird gezählt»)');
		expect(datei('src/routes/gemeinschaften/[id=kennung]/+page.svelte')).toContain("'So wird gezählt'");
		expect(JE_EINHEIT).toContain('«Nebenobjekte tragen eine eigene Kopfstimme»');
		// Die Beschriftungen, auf die der Satz zeigt, stehen so in der Maske der Gemeinschaft.
		const maske = datei('src/lib/components/GemeinschaftFormular.svelte');
		expect(maske).toContain('<strong>Eine Kopfstimme je Einheit</strong>');
		expect(maske).toContain('Nebenobjekte tragen eine eigene Kopfstimme');
	});

	it('ab 2026-12-13 hinter jedem sicheren Weg im Regelwerk, 2026-12-12 nicht', () => {
		const neu = JSON.stringify(NEU);
		const vor = JSON.stringify(VOR);
		// Zehn Stellen: 4b an vier Artikeln, die allgemeine Erklärung, die Erklärung zum qualifizierten Mehr an der Wahl,
		// die Wahl unter L4, die Regel an der erweiterten Wahl, der Grenzfall und der sichere Weg ohne Zahlen.
		expect(neu.split(roh(JE_EINHEIT)).length - 1).toBe(10);
		expect(vor.includes(roh(JE_EINHEIT))).toBe(false);
		for (const a of ['ZGB Art. 647a Abs. 2', 'ZGB Art. 647b Abs. 1', 'ZGB Art. 647c', 'ZGB Art. 647e Abs. 2']) {
			expect(NEU.wortlautErklaerungJeArtikel?.[a], a).toContain(JE_EINHEIT);
		}
		expect(NEU.wortlautErklaerung).toContain(JE_EINHEIT);
		// «dafür» und «Dann» behalten ihren Bezug: der Satz steht dahinter.
		expect(neu).toContain(roh(`Holen Sie dafür vor der Versammlung Vollmachten ein. ${JE_EINHEIT}`));
		expect(neu).toContain(roh(`um die Zählweise der Köpfe an. ${JE_EINHEIT}`));
		expect(neu).not.toContain(roh(`zustimmt. ${JE_EINHEIT} Holen Sie dafür`));
		// Nicht an der Beschlussfähigkeit (Rz. 16a ad Art. 712p).
		expect(JSON.stringify(knoten(NEU, 'k-reglement-beschlussfaehigkeit'))).not.toContain(roh(JE_EINHEIT));
	});

	it('im Kern an L11, L13, im Kasten ab 2026-12-13 und an der Ausschlussklage (F-1-1, F-1-2)', () => {
		const l13 = lesartVon('L13')!;
		// Seit Block B K6 (Entscheid 0087) mit dem Satz zum Häkchen beim qualifizierten Mehr (`fassung-2026-12-16.test.ts`).
		expect(l13.warumVorgabe).toContain(`Zählweisen. ${L11_JE_EINHEIT_ALLGEMEIN}`);
		expect(l13.wahlen.find((a) => a.wert === 'alle')!.wirkung).toContain(`nach beiden Zählweisen. ${L11_JE_EINHEIT_ALLGEMEIN}`);
		expect(lesartVon('L10')!.stattNaechsterVersammlung).toContain(`ausser dem Beklagten. ${L9_JE_EINHEIT}`);
		expect(L9_JE_EINHEIT).toContain('ist nicht geklärt, ob das auch für diese Ermächtigung gilt');
		// Runde 1 (Laien C3C-L-5, Fach C3C-R1-F-2): die zwei Zählungen beim Namen, nicht «beide Zählweisen» wie an L13.
		expect(L9_JE_EINHEIT).toContain('Je Eigentümer gezählt, sind es mehr als die Hälfte aller Eigentümer ausser dem Beklagten. Je Einheit gezählt, sind es mehr als die Hälfte aller Einheiten ausser denen, die ihm allein gehören.');
		expect(L9_JE_EINHEIT).not.toContain('beiden Zählweisen');
		const k = 'k-baulich-notwendig';
		expect(kasten(NEU, k)).toContain(`mehr als die Hälfte aller Eigentümer zugestimmt hat. ${L11_JE_EINHEIT}`);
		expect(kasten(VOR, k)).not.toContain(L11_JE_EINHEIT);
		const auszaehlung = datei('src/lib/domain/auszaehlung.ts');
		// Seit Schritt 7 (A-3) dahinter der Satz zur Regel allein nach Wertquoten (`fassung-2026-12-19.test.ts`).
		expect(auszaehlung).toContain('`${L9_JE_EINHEIT} ${L9_WERTQUOTEN} ` +');
		expect(auszaehlung).toContain('kann angefochten werden. \' +\n\t\t\t// Block c3c');
	});

	it('auf der Website mit dem Reglement statt der Einstellung', () => {
		expect(JE_EINHEIT_WEBSITE).toContain('Gibt Ihr Reglement jeder Einheit eine Kopfstimme');
		expect(JE_EINHEIT_WEBSITE).not.toContain('eingestellt');
		const skript = datei('scripts/quorumsbaum-export.mjs');
		expect(skript).toContain('.replaceAll(JE_EINHEIT, JE_EINHEIT_WEBSITE)');
		// Seit Block B K6 zwei der vier am qualifizierten Mehr mit dem Satz der Fassung 2026-12-16 (`fassung-2026-12-16.test.ts`).
		expect(skript.split('${JE_EINHEIT_WEBSITE}').length - 1).toBe(2);
		expect(skript).toContain('nachDieserFassung(SICHER_JE_ARTIKEL[artikel]), SICHER_4B_WEBSITE[artikel]');
	});
});

describe('Die eingetragene Partnerin (Laien C1-R2-L-4 bis L-6, C1-R3-L-4, C1-L-14; Fachfrage C3C-F-2, F-3)', () => {
	const prozess = (rw: Regelwerk) => JSON.stringify(knoten(rw, PROZESS));

	it('die Probe für eine Ablehnung ohne die Vertretenen in der Zahl (F-2-1)', () => {
		expect(ABLEHNUNG).toContain('Rechnen Sie dafür ohne die Stimmen, die sie selbst und als Vertreterin abgibt.');
		expect(ABLEHNUNG).toContain('Nehmen Sie dabei sie und die von ihr Vertretenen aus der Zahl, an der das Mehr gemessen wird, mit Kopf und Wertquote.');
		expect(ABLEHNUNG).toContain('Das verkündete Ergebnis bleibt.');
		expect(prozess(NEU)).toContain(roh(ABLEHNUNG));
		expect(prozess(VOR)).toContain('Rechnen Sie dafür ohne ihre Stimmen und ohne sie in der Zahl');
	});

	it('auf der Website: wie der Eigentümer und seine Angehörigen in beiden Proben zählen (F-2-3)', () => {
		expect(PARTNER_WEBSITE).toContain('Bei dieser Probe zählen Sie den Eigentümer und seine Angehörigen weiter wie Nein-Stimmen. Eine Ablehnung hängt an den Stimmen der Partnerin,');
		expect(PARTNER_WEBSITE).toContain('Alle anderen zählen wie im Ergebnis der Versammlung, auch der Eigentümer und seine Angehörigen.');
		expect(PARTNER_WEBSITE).not.toContain('Zählen Sie dabei den Eigentümer');
		expect(PARTNER_WEBSITE).toContain(RAT_BEI);
		// Auf der Website mit dem Bezug auf ihre Stimmen (Codeprüfung c3c, N4).
		expect(PARTNER_WEBSITE).toContain(VERLAENGERN.replace('Ablehnung an diesen Stimmen', 'Ablehnung an den Stimmen der Partnerin'));
		expect(PARTNER_WEBSITE).toContain(PARTNER_VOLLMACHT);
		// Die Website nennt keine weiteren Ergebnisse (Codeprüfung c1, 7).
		expect(PARTNER_WEBSITE).not.toContain('weiteres Ergebnis');
	});

	it('der Rat: bei wem, die Verlängerung und die Vollmacht (F-3-1 bis F-3-3)', () => {
		expect(RAT_BEI).toContain('ist niemand vorgesehen, eine Anwältin oder ein Anwalt mit Erfahrung im Stockwerkeigentum.');
		expect(VERLAENGERN).toContain('Stimmt die Versammlung geheim ab, sprechen Sie es dort vorsorglich an und prüfen Sie gleich nach der Versammlung. Hängt die Ablehnung an diesen Stimmen, vereinbaren Sie es sofort.');
		expect(VERLAENGERN).toContain('Das Gesuch muss vor Ablauf der Frist gestellt sein');
		expect(VERLAENGERN).toContain('Ob das Gericht die Frist verlängert, entscheidet es.');
		expect(VERLAENGERN).toContain('fällt die vorläufige Eintragung dahin (ZPO Art. 263)');
		expect(PARTNER_VOLLMACHT).not.toContain('schon mit der Einladung');
		expect(PARTNER_VOLLMACHT).toContain('auch wenn sie selbst nicht Eigentümerin ist, und rechnen Sie die Proben wie oben. Stimmt die Versammlung offen ab, halten Sie dazu ebenso fest, wie sie stimmt.');
		expect(VOLLMACHT_AN_IHN).toContain('Raten Sie dasselbe für seine eingetragene Partnerin oder seinen eingetragenen Partner.');
		expect(VOLLMACHT_AN_IHN).not.toContain('Diese stimmen mit');
		for (const t of [RAT_BEI, VERLAENGERN, PARTNER_VOLLMACHT, VOLLMACHT_AN_IHN]) expect(prozess(NEU)).toContain(roh(t));
		expect(prozess(VOR)).toContain('kann die Bewirtschaftung beim Gericht eine Verlängerung der Frist beantragen');
	});
});

describe('Das Blatt statt der weiteren Versammlung (Laien C3B4-R2-L-1, R3-L-1; Fachfrage C3C-F-4)', () => {
	it('an alle Eigentümer, mit Frist, Anhörung und Einheit mehrerer', () => {
		// Runde 1 (Fach C3C-R1-F-1): die Anhörung vor dem Blatt, nicht in derselben Frist.
		const zuerst = MEHRERE_SAEUMIGE.indexOf('Schicken Sie den Antrag zuerst dem Eigentümer, gegen den geklagt werden soll, mit einer Frist von etwa zehn Tagen, sich dazu zu äussern. Sich vor dem Beschluss äussern zu können, verlangt das Bundesgericht für die Versammlung; auch dort hören Sie ihn vor der Abstimmung an (BGer 5A_198/2014 E. 5.3.4). Sind sein Ehegatte oder Verwandte in gerader Linie hier Eigentümer, schicken Sie den Antrag sicherheitshalber auch ihnen.');
		const danach = MEHRERE_SAEUMIGE.indexOf('Danach schicken Sie das Blatt allen Eigentümern, am einfachsten über die Bewirtschaftung, mit den Äusserungen und einer Frist von etwa zwei Wochen.');
		expect(zuerst).toBeGreaterThan(-1);
		expect(danach).toBeGreaterThan(zuerst);
		expect(MEHRERE_SAEUMIGE).toContain('Eilt es, wählen Sie kürzere Fristen, die ihm noch einige Tage lassen und nach denen noch rechtzeitig geklagt werden kann.');
		expect(MEHRERE_SAEUMIGE).toContain('Laden Sie dann, wenn Sie ihm schreiben, alle Eigentümer zu einer ausserordentlichen Versammlung ein. Sie findet gleich nach der Frist des Blatts statt, aber nicht vor Ablauf der Einladungsfrist Ihres Reglements, ab Erhalt gerechnet. Nennt es keine, lassen Sie in der Regel mindestens zehn Tage (Rz. 26, 27 ad Art. 712n). Wäre sie so zu spät für die Klage, setzen Sie sie auf den ersten Tag nach der Einladungsfrist an, auch vor dem Ende des Blatts. Kommt auch das zu spät und unterschreiben nicht alle, ist der Fall dringend (Rz. 78 ad Art. 712t); was dann gilt, steht weiter unten. Unterschreiben alle, die mitstimmen dürfen, sagen Sie sie wieder ab.');
		expect(MEHRERE_SAEUMIGE).toContain('Seine eingetragene Partnerin unterschreibt mit, wenn sie Eigentümerin ist.');
		// Runde 6 (Fach C3C-R6-F-1): wer unterschrieben hat, zählt an der Versammlung nicht.
		expect(MEHRERE_SAEUMIGE).toContain('Schreiben Sie in die Einladung, dass eine Unterschrift auf dem Blatt an der Versammlung nicht als Stimme zählt.');
		expect(MEHRERE_SAEUMIGE).toContain('Gehört eine Einheit, die mitstimmt, mehreren, unterschreiben alle oder einer mit schriftlicher Vollmacht der übrigen, am besten für diesen Antrag (Rz. 22 ad Art. 712o).');
		// Runde 1 (Laien C3C-L-3): die Partnerin als eigener Rat, nicht in der Reihe der Personen im Ausstand.
		expect(MEHRERE_SAEUMIGE).toContain('seinem Ehegatten oder einem Verwandten in gerader Linie zu geben. Raten Sie dasselbe für seine eingetragene Partnerin oder seinen eingetragenen Partner: Diese stimmen mit, ob zu Recht, ist aber nicht geklärt.');
		expect(MEHRERE_SAEUMIGE_VORHER).not.toContain('Schicken Sie das Blatt');
		expect(JSON.stringify(knoten(NEU, PROZESS))).toContain(roh(MEHRERE_SAEUMIGE));
	});

	it('die Website nimmt denselben Absatz', () => {
		const absatz = VOR_K[PROZESS]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!;
		expect(absatz.text).toContain(MEHRERE_SAEUMIGE);
		const skript = datei('scripts/quorumsbaum-export.mjs');
		// Seit 2026-12-14 (c3e), 2026-12-15 (c3h) und 2026-12-19 (Schritt 7) Absatz, Regelwerk und Partnerin von der Folgefassung.
		expect(skript).toContain("import { MEHRERE_SAEUMIGE, VOR_K } from '../src/lib/rules/quorum-2026-12-19.ts';");
		expect(skript).toContain("import { JE_EINHEIT, JE_EINHEIT_WEBSITE } from '../src/lib/rules/quorum-2026-12-13.ts';");
		expect(skript).toContain("import { PARTNER_WEBSITE, VOLLMACHT_AN_IHN_WEBSITE } from '../src/lib/rules/quorum-2026-12-19.ts';");
		expect(skript).toContain("import { VOLLMACHT_AN_IHN } from '../src/lib/rules/quorum-2026-12-19.ts';");
	});
});

describe('Codeprüfung c3c', () => {
	it('M1: der Satz an jedem sicheren Weg der Ausschlussklage, auch nach einer Annahme', () => {
		expect(lesartVon('L9')!.folgeMilderWahl).toContain(`ohne den Beklagten. ${L9_JE_EINHEIT}`);
		// Klasse (Codeprüfung c3c, M1, M2): Jedes Textfeld von L9 und L10, das einen sicheren Weg der Ausschlussklage
		// nennt, trägt den Satz, auch nach einer Annahme und in der Folge der milden Wahl.
		const WEGE = [
			'nötig ist dann mehr als die Hälfte aller Eigentümer ausser dem Beklagten',
			'Den Streit um die Zahl vermeidet nur eine Ermächtigung'
		];
		const felder: [string, string][] = [];
		for (const k of ['L9', 'L10']) {
			const lauf = (v: unknown, pfad: string): void => {
				if (typeof v === 'string') felder.push([pfad, v]);
				else if (v && typeof v === 'object') for (const [n, x] of Object.entries(v)) lauf(x, `${pfad}.${n}`);
			};
			lauf(lesartVon(k), k);
		}
		const mitWeg = felder.filter(([, t]) => WEGE.some((w) => t.replace(/\s+/g, ' ').includes(w)));
		expect(mitWeg.length).toBeGreaterThanOrEqual(4);
		for (const [pfad, t] of mitWeg) expect(t, pfad).toContain(L9_JE_EINHEIT);
		// Auf der Karte der Leitung (`auszaehlung.ts`): ZAEHLBASIS_WEG am Schluss, die zwei Stellen zum «sicher» (N7).
		// Seit Schritt 7 (A-3) jeweils mit `L9_WERTQUOTEN` dahinter.
		expect(ZAEHLBASIS_WEG.endsWith(`wie ein Nein. ${L9_JE_EINHEIT} ${L9_WERTQUOTEN}`)).toBe(true);
		// Seit der Codeprüfung zu Schritt 7 (M3) steht `L9_WERTQUOTEN` hier hinter dem Satz mit «Sonst».
		expect(datei('src/lib/domain/auszaehlung.ts')).toContain('ist die Ermächtigung sicher. ${L9_JE_EINHEIT} Sonst ist ein');
	});

	it('der Satz nicht an der Einsprache (L3) und nicht an der Beschlussfähigkeit', () => {
		expect(JSON.stringify(lesartVon('L3'))).not.toContain('Kopfstimme je Einheit» eingestellt');
		expect(JSON.stringify(knoten(NEU, 'k-reglement-beschlussfaehigkeit'))).not.toContain('Kopfstimme je Einheit» eingestellt');
	});

	it('N1: der zweite Weg über ein Blatt verweist auf die Anleitung mit der Anhörung', () => {
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('oder mit einem Blatt aller, die mitstimmen dürfen. Für das Blatt gilt, was oben dazu steht, mit der Anhörung zuerst.');
		expect(JSON.stringify(knoten(NEU, PROZESS))).toContain(roh(MEHRERE_SAEUMIGE_VOTUM));
		// Runde 6 (Laien C3C-R6-L-1): bei laufender Frist des Gerichts in der Frist klagen, wie an der Partnerin.
		expect(MEHRERE_SAEUMIGE_VOTUM).toContain('und fehlt die Bestätigung noch, klagt die Bewirtschaftung. Sie reicht die Klage einige Tage vor Ablauf der Frist ein, gestützt auf den verkündeten Beschluss und am besten auf anwaltlichen Rat (Rz. 76 ad Art. 712t).');
	});

	it('N4: auf der Website der Rat zur Partnerin hinter ihrem Satz und die Bezüge auf ihre Stimmen', () => {
		expect(VOLLMACHT_AN_IHN_WEBSITE).not.toContain('eingetragene Partnerin');
		expect(PARTNER_WEBSITE).toContain(`ob sie nicht mitstimmen, ist nicht geklärt. ${PARTNER_RAT_WEBSITE}`);
		expect(PARTNER_WEBSITE).not.toContain('an diesen Stimmen');
		expect(PARTNER_RAT_WEBSITE).toContain('in jeder Einladung mit einer solchen Klage, allgemein und ohne Namen');
		expect(PARTNER_WEBSITE).toContain('Hängt das Ergebnis an den Stimmen der Partnerin, holen Sie Rat ein');
		expect(datei('scripts/quorumsbaum-export.mjs')).toContain('`${VOLLMACHT_AN_IHN_WEBSITE} Bei den Wertquoten');
	});

	it('H3: der Wächter des Abzugs kennt die Einstellungen der Anwendung', () => {
		expect(datei('scripts/check-abzug.mjs')).toContain('Der Abzug nennt eine Einstellung der Anwendung.');
	});
});

describe('Handbuch', () => {
	it('trägt die Sätze der Karte und das Blatt dieser Fassung', () => {
		const handbuch = datei('docs/versammlung-fuehren.md').replace(/\s+/g, ' ');
		// Seit 2026-12-14 (c3e) trägt das Handbuch die Vollmacht der Partnerin der Folgefassung (`fassung-2026-12-14.test.ts`).
		// Seit c3e auch den Hinweis zur Vollmacht der Folgefassung («zu einem solchen Prozess»).
		// Seit Block B K6 (Entscheid 0087) am qualifizierten Mehr mit dem Häkchen (`fassung-2026-12-16.test.ts`).
		for (const t of [L11_JE_EINHEIT_QUALIFIZIERT, L9_JE_EINHEIT]) expect(handbuch, t.slice(0, 40)).toContain(t);
		expect(handbuch).toContain('Ab der Fassung 2026-12-13 sagt die Karte dazu: Schicken Sie den Antrag zuerst dem Eigentümer');
		// Seit 2026-12-15 (c3h) mit der Folgefassung, seit Block B K6 mit 2026-12-16.
		expect(handbuch).toContain('ergänzt in den Fassungen 2026-12-02, 2026-12-06, 2026-12-13, 2026-12-14, 2026-12-15 und 2026-12-16,');
	});
});

describe('Satzlänge', () => {
	it('kein neuer Satz über der Schranke', () => {
		const neu = [JE_EINHEIT, JE_EINHEIT_WEBSITE, L9_JE_EINHEIT, ABLEHNUNG, PARTNER_WEBSITE, RAT_BEI, VERLAENGERN, PARTNER_VOLLMACHT, VOLLMACHT_AN_IHN, MEHRERE_SAEUMIGE, MEHRERE_SAEUMIGE_VOTUM, ZAEHLBASIS_WEG];
		for (const t of neu) for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});
});
