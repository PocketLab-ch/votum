/**
 * Wächter: Verweise auf interne Papiere im öffentlichen Stand, und Entscheide,
 * die eine Gemeinschaft oder den Betrieb beschreiben.
 *
 * **Der Anlass** (Produktentscheid 01.12.2026). Der öffentliche Quelltext nennt
 * an Hunderten Stellen Dateien, die niemand ausserhalb des Hauses öffnen kann:
 * Aufträge, Prüfberichte, interne Doku. Der Bestand bleibt (er ist
 * veröffentlicht, und eingespielte Migrationen tragen eine Prüfsumme), neue
 * Stellen kommen nicht dazu.
 *
 * **Teil 1 ist eine Sperrklinke** wie `check-umlaute`: je Muster und Bereich
 * (oberstes Verzeichnis, unter `docs/` und `src/lib/` eine Stufe tiefer) eine
 * Obergrenze in `scripts/internverweise-sperre.tsv`. Rot über der Grenze und
 * rot, wenn die Zahl gesunken ist und die Grenze nicht. Steigen darf sie nur, wenn
 * eine neue `export-ignore`-Zeile oder ein weiteres Muster alte Verweise mitzählen lässt. Sie hält die Menge je
 * Bereich, nicht den Ort: Eine Stelle weg und eine andere im selben Bereich
 * dazu bleibt grün.
 *
 * **Teil 2 ist ein voller Wächter** über `docs/entscheide/`: Ein Entscheid sagt,
 * was gilt, nicht, wessen Reglement oder welcher Betrieb ihn ausgelöst hat.
 * Der Wortlaut (Zeilen mit `>`) bleibt frei: Ein Zitat wird nicht geändert.
 *
 * **Was er nicht liest.** Was `.gitattributes` mit `export-ignore` ausschliesst,
 * Ordner mit Geheimnissen am Stamm, `.env*`, `*.key`, `*.log`, das gebaute Handbuch, Binärformate, sich selbst, seine Sperrdatei
 * und seinen Test. Das Wort «quellen» ohne Pfad und Marke zählt nicht (es ist
 * auch ein Bezeichner). Für Teil 2 sieht er nur die Wendungen unten; eine andere
 * Umschreibung bleibt Sache der Spiegelprüfung. Hostnamen stehen hier mit
 * Absicht nicht: Diese Datei ist öffentlich.
 *
 * Läuft in `npm run pruefen`. Bricht mit Rückgabewert 1 ab.
 * Neu messen: `node scripts/check-internverweise.mjs --zaehlen`.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { mindestens } from './lib/pruefmenge.mjs';

const ARGE = process.argv.slice(2);
const ZAEHLEN = ARGE.includes('--zaehlen');
const WURZEL = ARGE.find((a) => !a.startsWith('--')) ?? process.cwd();
const SPERRDATEI = join(WURZEL, 'scripts', 'internverweise-sperre.tsv');

/** Die Zeilen der `.gitattributes` mit `export-ignore`; fehlt die Datei, gibt es keine. */
function ausschlusszeilen() {
	const pfad = join(WURZEL, '.gitattributes');
	if (!existsSync(pfad)) return [];
	return readFileSync(pfad, 'utf8')
		.split('\n')
		.map((z) => z.trim())
		.filter((z) => z && !z.startsWith('#') && /\sexport-ignore\b/.test(z))
		.map((z) => z.split(/\s+/)[0]);
}
const AUSGESCHLOSSEN = ausschlusszeilen();

/** Ein Pfadmuster der `.gitattributes` als Ausdruck, ohne Anker. */
const alsAusdruck = (m) => m.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/\\s`»)]*');

/*
 * Die interne Doku folgt aus den Ausschlüssen: Was nicht im öffentlichen Stand
 * liegt, kann dort niemand öffnen. Dazu die Kurzformen ohne `docs/`.
 */
const INTERNE_DOKU = new RegExp(
	[
		...AUSGESCHLOSSEN.filter((m) => m.startsWith('docs/')).map(alsAusdruck),
		// Die Kurzform ohne `docs/`, für jedes Papier mit Muster oder Namen, nicht für Verzeichnisse.
		...AUSGESCHLOSSEN.filter((m) => /^docs\/[^/]+\.md$/.test(m)).map((m) => `(?<![\\w/-])${alsAusdruck(m.slice(5))}`),
		'(?<![\\w-])(?:pendenzen(?:-sicherheit)?|freigabe|proben)\\.md'
	].join('|'),
	'g'
);

const MUSTER = {
	auftraege: /\.auftraege\b/g,
	pruefberichte: /pruefung\/(?:berichte|zu-pruefen)/g,
	quellen: /`quellen(?=[`/])|\bquellen,? Frage\b|(?<!\w)quellen\/(?:themen|pruefung|volltexte|_tools)|\b[Qq]uellen-Repo\b|\bRepo(?:s|sitory)? quellen\b|«quellen»|\bserver-infrastruktur\b/g,
	'interne-doku': INTERNE_DOKU
};

/** Wendungen, mit denen ein Entscheid eine Gemeinschaft oder den Betrieb beschreibt. */
const ENTSCHEID = [
	{
		// Nicht die Frist des Gesetzes: «am Tag nach der ersten Versammlung», «… (Art. 712p)».
		was: 'eine bestimmte Versammlung',
		muster: /(?<!\b(?:Tag|Frist|Ablauf) )\b(?:(?:vor|nach) (?:der|dem)|bis zu[rm]|vor (?:die|den)) erste[n]? (?:echten )?(?:Versammlung|Gemeinschaft|Abend|Sitzung)\b(?! \((?:Art|Rz)\.)/i
	},
	{ was: 'eine bestimmte Gemeinschaft', muster: /voraussichtlich ersten? Gemeinschaft|(?:Reglement|Beschluss|Halle) der (?:ersten Gemeinschaft|(?:Einstell)?Halle)\b|\bHalle aus dem Anlass\b|\bersten? echten? (?:Versammlung|Gemeinschaft)\b/i },
	{ was: 'eine Zählung oder ein Zustand am Betrieb', muster: /\b(?:auf|am|im) (?:dem )?Prod\b(?!-Ausrollen)|\bProd-(?:Host|Datenbank|Bestand|System)|\b(?:gemessen|gezählt|abgefragt) am Betrieb\b|\bam Betrieb (?:gemessen|gezählt|abgefragt)\b/i }
];

const AUS = new Set(['.git', 'node_modules']);
const AUS_AM_STAMM = new Set(['.svelte-kit', 'build', 'dist', 'certs', 'daten', 'zugang', 'secrets']);
const BINAER = /\.(ttf|woff2?|otf|eot|png|jpe?g|gif|webp|bmp|ico|svgz|pdf|zip|jar|xlsx?|docx?|odt|ods|odp)$/i;
const SELBST = new Set([
	'scripts/check-internverweise.mjs',
	'scripts/internverweise-sperre.tsv',
	'tests/waechter/internverweise.test.ts',
	'.gitattributes'
]);

const AUSSCHLUESSE = AUSGESCHLOSSEN.map((m) => new RegExp(m.endsWith('/') ? `^${alsAusdruck(m)}` : `^${alsAusdruck(m)}(?:/|$)`));

function dateien(ordner, treffer = []) {
	for (const name of readdirSync(ordner)) {
		const pfad = join(ordner, name);
		const rel = relative(WURZEL, pfad);
		if (AUS.has(name) || (ordner === WURZEL && AUS_AM_STAMM.has(name)) || rel === 'static/handbuch') continue;
		if (/^\.env(?!\.example)|\.key$|\.log$/.test(name)) continue;
		if (AUSSCHLUESSE.some((a) => a.test(rel) || a.test(`${rel}/`))) continue;
		// Ein toter Symlink ist hier kein Befund.
		const art = statSync(pfad, { throwIfNoEntry: false });
		if (!art) continue;
		if (art.isDirectory()) dateien(pfad, treffer);
		else if (!BINAER.test(name) && !SELBST.has(rel)) treffer.push(rel);
	}
	return treffer;
}

function bereich(rel) {
	const t = rel.split('/');
	if (t.length === 1) return '.';
	if (t[0] === 'docs') return t.length > 2 ? `docs/${t[1]}` : 'docs';
	if (t[0] === 'src' && t[1] === 'lib') return t.length > 3 ? `src/lib/${t[2]}` : 'src/lib';
	return t[0];
}

const alle = mindestens(dateien(WURZEL), 1100, `Dateien des öffentlichen Stands unter ${WURZEL}`);
const funde = new Map();
const entscheide = [];
for (const rel of alle) {
	const text = readFileSync(join(WURZEL, rel), 'utf8');
	text.split('\n').forEach((zeile, i) => {
		for (const [name, muster] of Object.entries(MUSTER)) {
			const n = [...zeile.matchAll(muster)].length;
			if (!n) continue;
			const schluessel = `${name}\t${bereich(rel)}`;
			if (!funde.has(schluessel)) funde.set(schluessel, []);
			for (let k = 0; k < n; k += 1) funde.get(schluessel).push(`${rel}:${i + 1}`);
		}
	});
	if (!rel.startsWith('docs/entscheide/')) continue;
	// Zeilenumbrüche mitten in der Wendung zählen mit; Zitate fallen heraus.
	const zeilen = text.split('\n').map((z) => (/^\s*>/.test(z) ? '' : z.replace(/«[^»]*»/g, (m) => ' '.repeat(m.length))));
	const fliess = zeilen.join('\n').replace(/«[^»]*»/g, (m) => m.replace(/[^\n]/g, ' '));
	for (const { was, muster } of ENTSCHEID) {
		const breit = new RegExp(muster.source.replaceAll(' ', '\\s+'), 'gi');
		for (const m of fliess.matchAll(breit)) {
			const zeile = fliess.slice(0, m.index).split('\n').length;
			entscheide.push(`${rel}:${zeile}: «${m[0].replace(/\s+/g, ' ')}», ${was}`);
		}
	}
}
mindestens(alle.filter((r) => r.startsWith('docs/entscheide/')), 60, 'Entscheide unter docs/entscheide/');

if (ZAEHLEN) {
	for (const k of [...funde.keys()].sort()) console.log(`${k}\t${funde.get(k).length}`);
	process.exit(0);
}

if (!existsSync(SPERRDATEI)) {
	console.error('\nscripts/internverweise-sperre.tsv fehlt. Ohne Sperrliste wäre der Wächter grün und blind.\n');
	process.exit(1);
}
const sperre = new Map();
for (const zeile of readFileSync(SPERRDATEI, 'utf8').split('\n')) {
	if (!zeile.trim() || zeile.startsWith('#')) continue;
	const [name, ort, zahl, ...rest] = zeile.trim().split('\t');
	const grenze = Number(zahl);
	if (rest.length || !(name in MUSTER) || !ort || !zahl || !Number.isInteger(grenze) || grenze < 1 || sperre.has(`${name}\t${ort}`)) {
		console.error(`\nscripts/internverweise-sperre.tsv: unlesbar oder doppelt: «${zeile}». Erwartet: Muster<Tab>Bereich<Tab>Obergrenze ab eins.\n`);
		process.exit(1);
	}
	sperre.set(`${name}\t${ort}`, grenze);
}

let rot = false;
for (const k of new Set([...funde.keys(), ...sperre.keys()])) {
	const orte = funde.get(k) ?? [];
	const grenze = sperre.get(k) ?? 0;
	if (orte.length === grenze) continue;
	rot = true;
	const [name, ort] = k.split('\t');
	if (orte.length > grenze) {
		console.error(`\nInterne Verweise: ${orte.length} «${name}» unter ${ort}, erlaubt ${grenze}. Das Papier kann ausserhalb niemand öffnen; die Aussage in den Satz nehmen.`);
		for (const o of orte) console.error(`  ${o}`);
	} else {
		console.error(`\nInterne Verweise: nur noch ${orte.length} «${name}» unter ${ort}, die Obergrenze steht auf ${grenze}. Bitte in scripts/internverweise-sperre.tsv senken.`);
	}
}
if (entscheide.length) {
	rot = true;
	console.error('\nEntscheide beschreiben weder eine bestimmte Gemeinschaft noch den Betrieb (Produktentscheid 01.12.2026):');
	for (const e of entscheide) console.error(`  ${e}`);
}
if (rot) process.exit(1);
console.log(`Interne Verweise: in Ordnung (${alle.length} Dateien, ${[...funde.values()].reduce((s, o) => s + o.length, 0)} Stellen im Bestand, keine neue).`);
