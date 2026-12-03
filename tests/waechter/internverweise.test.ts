/**
 * Der Wächter über `check-internverweise`: Er findet eine neue Stelle, liest die
 * Ausschlüsse des öffentlichen Stands, hält die Grenze in beide Richtungen und
 * lässt den Wortlaut eines Entscheids in Ruhe.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ENTSCHEID, MUSTER_FEST, breit } from '../../scripts/lib/internverweise-muster.mjs';
import { fahreWaechter } from './waechterlauf';
import { ungepruefteZweige } from './zweige';

const SKRIPT = join(process.cwd(), 'scripts', 'check-internverweise.mjs');
const BAEUME: string[] = [];

function lauf(dateien: Record<string, string>, sperre = '# leer\n') {
	const wurzel = mkdtempSync(join(tmpdir(), 'internverweise-'));
	BAEUME.push(wurzel);
	for (const [pfad, inhalt] of Object.entries({ 'scripts/internverweise-sperre.tsv': sperre, ...dateien })) {
		mkdirSync(join(wurzel, pfad, '..'), { recursive: true });
		writeFileSync(join(wurzel, pfad), inhalt, 'utf8');
	}
	return fahreWaechter(SKRIPT, wurzel);
}

afterAll(() => {
	for (const w of BAEUME) rmSync(w, { recursive: true, force: true });
});

describe('interne Verweise', () => {
	it.each([
		['.auftraege', '// Auftrag `.auftraege/2026-01-01-probe.md`'],
		['pruefberichte', '// Bericht pruefung/berichte/probe.md'],
		['quellen', '// `quellen` Frage 1'],
		['quellen', '// siehe quellen/themen/probe'],
		['quellen', '// siehe ../quellen/themen/probe'],
		['quellen', '// Repo quellen, Frage 73'],
		['quellen', '// im Quellen-Repo'],
		['quellen', '// quellen Frage 88'],
		['pruefberichte', '// pruefung/zu-pruefen-probe.md'],
		['interne-doku', '// docs/pendenzen.md'],
		['interne-doku', '// siehe `pendenzen.md`'],
		['interne-doku', '// docs/proben.md']
	])('meldet eine neue Stelle (%s: %s)', (_name, zeile) => {
		const l = lauf({ 'src/lib/domain/a.ts': `${zeile}\n` });
		expect(l.rot).toBe(true);
		expect(l.ausgabe).toContain('src/lib/domain/a.ts:1');
	});

	it('leitet die interne Doku aus den Ausschlüssen ab, auch mit Stern und Verzeichnis', () => {
		const attribute = 'docs/plan-*.md export-ignore\ndocs/audit/ export-ignore\n';
		for (const pfad of ['docs/plan-probe.md', 'plan-probe.md', 'docs/audit/probe.md']) {
			const datei = { 'src/a.ts': `// ${pfad}\n` };
			expect(lauf({ ...datei, '.gitattributes': attribute }).rot, pfad).toBe(true);
			expect(lauf(datei).rot, pfad).toBe(false);
		}
	});

	it('übergeht keinen Ordner und keine Datei wegen eines Namens im Innern des Baums', () => {
		for (const pfad of ['src/lib/server/token.ts', 'src/routes/zugang/a.ts', 'src/daten/a.ts']) {
			expect(lauf({ [pfad]: '// .auftraege/x\n' }).rot, pfad).toBe(true);
		}
	});

	it('verwechselt Code nicht mit dem Verweis', () => {
		expect(lauf({ 'src/a.ts': 'const quellen = CONFIG.quellen[0]; // die Quellen\n' }).rot).toBe(false);
	});

	it('liest nicht, was der öffentliche Stand ausschliesst, auch mit Stern und als Verzeichnis', () => {
		const dateien = {
			'docs/pendenzen.md': '.auftraege/x',
			'docs/plan-a.md': '.auftraege/x',
			'docs/audit/a.md': '.auftraege/x'
		};
		const attribute = 'docs/pendenzen.md export-ignore\ndocs/plan-*.md export-ignore\ndocs/audit/ export-ignore\n';
		expect(lauf({ ...dateien, '.gitattributes': attribute }).rot).toBe(false);
		expect(lauf(dateien).rot).toBe(true);
	});

	it('hält die Grenze je Bereich in beide Richtungen', () => {
		const eine = { 'src/lib/domain/a.ts': '// .auftraege/x\n' };
		expect(lauf(eine, 'auftraege\tsrc/lib/domain\t1\n').rot).toBe(false);
		expect(lauf(eine, 'auftraege\tsrc/lib/server\t1\n').rot).toBe(true);
		const zuHoch = lauf(eine, 'auftraege\tsrc/lib/domain\t2\n');
		expect(zuHoch.rot).toBe(true);
		expect(zuHoch.ausgabe).toContain('senken');
	});

	it('ist rot bei einer unlesbaren Sperrzeile', () => {
		expect(lauf({}, 'auftraege\tsrc\tviele\n').rot).toBe(true);
		expect(lauf({}, 'unbekannt\tsrc\t1\n').rot).toBe(true);
	});
});

describe('Entscheide', () => {
	it.each([
		'Das bleibt bis nach der\nersten Versammlung.',
		'Das Reglement der ersten Gemeinschaft sieht das nicht vor.',
		'Votum führte einen Beschluss der Halle als angenommen.',
		'Die erste echte Versammlung steht bevor.',
		'Was soll vor dem ersten Abend gebaut werden?',
		'Das gilt bis zur ersten Versammlung.',
		'Es hing daran, ob sie vor die erste Versammlung gehören.',
		'Innert drei Tagen nach der ersten Versammlung wird gebaut.',
		'Das Reglement der Halle kennt das.',
		'In der Prod-Datenbank stehen drei.',
		'Am Betrieb gemessen: drei Gemeinschaften.',
		'Auf dem Prod-System gibt es drei.',
		'Auf Prod gibt es drei Gemeinschaften.'
	])('beschreiben weder Gemeinschaft noch Betrieb: %s', (satz) => {
		const l = lauf({ 'docs/entscheide/0001-a.md': `# Titel\n\n${satz}\n` });
		expect(l.rot).toBe(true);
		expect(l.ausgabe).toContain('0001-a.md:3');
	});

	it('lassen den Wortlaut und die Rechtslage der ersten und zweiten Versammlung frei', () => {
		const text = [
			'> Das kommt nach der ersten Versammlung.',
			'Gewählt: «nach der ersten\nVersammlung».',
			'Die Beschlussfähigkeit an der ersten Versammlung nach Art. 712p.',
			'Die Frist beginnt am Tag nach der ersten Versammlung.',
			'Sie findet nach der ersten Versammlung (Art. 712p Abs. 2) statt.',
			'Nach jedem Prod-Ausrollen.'
		].join('\n');
		expect(lauf({ 'docs/entscheide/0001-a.md': text }).rot).toBe(false);
	});

	it('werden nur unter docs/entscheide/ gelesen', () => {
		expect(lauf({ 'docs/versammlung-fuehren.md': 'nach der ersten Versammlung' }).rot).toBe(false);
	});
});

/**
 * S6-10: Jeder Zweig der festen Muster hat eine Probe, die ohne ihn anders ausfiele (`zweige.ts`). Ohne Lauf über einen
 * Baum, deshalb hier vollständig; die Läufe oben belegen, dass der Wächter die Muster anwendet.
 */
describe('jeder Zweig hat eine Probe', () => {
	const VERWEISE: [string, boolean][] = [
		['Auftrag .auftraege/probe.md', true],
		['pruefung/berichte/probe.md', true],
		['pruefung/zu-pruefen-probe.md', true],
		['`quellen` Frage 1', true],
		['in `quellen/themen`', true],
		['quellen Frage 88', true],
		['quellen, Frage 88', true],
		['siehe quellen/themen/probe', true],
		['siehe quellen/pruefung/probe', true],
		['siehe quellen/volltexte/probe', true],
		['siehe quellen/_tools/probe', true],
		['im Quellen-Repo', true],
		['im quellen-Repo', true],
		['im Repo quellen', true],
		['in den Repos quellen', true],
		['im Repository quellen', true],
		['im Repo «quellen»', true],
		['im Repo server-infrastruktur', true],
		['const quellen = CONFIG.quellen[0]; // die Quellen', false],
		['dequellen/themen', false],
		['quellen/andere', false]
	];
	const SAETZE: [string, boolean][] = [
		['Das bleibt bis nach der ersten Versammlung.', true],
		['Das kommt nach dem ersten Abend.', true],
		['Das gilt bis zur ersten Versammlung.', true],
		['Das gilt bis zum ersten Abend.', true],
		['Es gehört vor die erste Versammlung.', true],
		['Es gehört vor den ersten Abend.', true],
		['Vor der ersten echten Sitzung.', true],
		['Nach der ersten Gemeinschaft.', true],
		['Nach der ersten Sitzung.', true],
		['Am Tag nach der ersten Versammlung.', false],
		['Innert der Frist nach der ersten Versammlung.', false],
		['Mit Ablauf nach der ersten Versammlung.', false],
		['Nach der ersten Versammlung (Art. 712p).', false],
		['Nach der ersten Versammlung (Rz. 12).', false],
		['Die voraussichtlich erste Gemeinschaft.', true],
		['Das Reglement der ersten Gemeinschaft.', true],
		['Ein Beschluss der Halle.', true],
		['Die Halle der Einstellhalle.', true],
		['Die Halle aus dem Anlass.', true],
		['Die erste echte Versammlung.', true],
		['Die erste echte Gemeinschaft.', true],
		['Auf Prod gibt es drei.', true],
		['Am Prod gibt es drei.', true],
		['Im Prod gibt es drei.', true],
		['Auf dem Prod gibt es drei.', true],
		['Nach jedem Prod-Ausrollen.', false],
		['In der Prod-Datenbank.', true],
		['Der Prod-Host.', true],
		['Der Prod-Bestand.', true],
		['Das Prod-System.', true],
		['Gezählt am Betrieb: drei.', true],
		['Gemessen am Betrieb: drei.', true],
		['Abgefragt am Betrieb: drei.', true],
		['Am Betrieb gemessen: drei.', true],
		['Am Betrieb gezählt: drei.', true],
		['Am Betrieb abgefragt: drei.', true]
	];

	it.each(VERWEISE)('Verweis «%s»: %s', (probe, erwartet) => {
		const muster = Object.values(MUSTER_FEST).map((m) => new RegExp(m.source, m.flags.replace('g', '')));
		expect(muster.some((m) => m.test(probe))).toBe(erwartet);
	});

	it.each(SAETZE)('Entscheid «%s»: %s', (probe, erwartet) => {
		expect(ENTSCHEID.some(({ muster }) => new RegExp(breit(muster).source, 'i').test(probe))).toBe(erwartet);
	});

	it('an den Verweisen', () => {
		expect(ungepruefteZweige(Object.values(MUSTER_FEST), VERWEISE.map(([p]) => p))).toEqual([]);
	});

	it('an den Entscheiden', () => {
		expect(ungepruefteZweige(ENTSCHEID.map((e) => e.muster), SAETZE.map(([p]) => p), breit)).toEqual([]);
	});
});

it('läuft im Prüflauf', () => {
	expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.pruefen).toContain('check:internverweise');
});
