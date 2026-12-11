/**
 * Prüfdatei für die Laien- und die Fachprüfung zu Schritt 8 (Kästen «Reglement», Fassung 2026-12-20), aus dem Code
 * erzeugt: je Karte, was offen steht («Was gilt», «Was Sie tun») neben dem Rechtssatz, den es zusammenfasst, und was
 * unter «Einzelheiten» steht; Beispiele unter einer hinterlegten Regel; der Hinweis zur Partnerin in Absätzen; die
 * geteilten und geänderten Sätze der Reglementsmaske. Den neuen Abschnitt im Handbuch und die zwei Handbuchreste
 * nennt die Datei mit Fundstelle, sie stehen in `docs/versammlung-fuehren.md`.
 *
 * Aufruf im Worktree, im Container:
 *
 *   docker run --rm -v "$PWD:/app" -w /app node:24-alpine ./node_modules/.bin/vite-node scripts/pruefdatei-schritt8.ts > <ziel>.md
 *
 * Alle Fundstellen von Regeln sind erfunden.
 */
import { holeRegelwerk } from '#lib/rules/index.js';
import { GETEILT_IM_KASTEN, IM_HANDBUCH, erfordernisAusKnoten, ergebniskarte, type Ergebniskarte } from '#lib/domain/entscheidbaum.js';
import { inAbsaetzen } from '#lib/domain/hinweisabsaetze.js';
import { LESARTEN_VORGABE } from '#lib/domain/lesarten.js';
import { FONDSREGEL_HAEKCHEN_ENTFERNT, KOPFBASIS_HINWEIS, OHNE_KOEPFE_HINWEIS, karteMitReglement, wendeReglementAn } from '#lib/domain/reglement.js';
import { KURZ, PARTNER_ABSAETZE } from '#lib/rules/quorum-2026-12-20.js';
// @ts-expect-error: reines JavaScript ohne Typen
import { saetze } from './lib/textform.mjs';

const NEU = holeRegelwerk('2026-12-20');
const VOR = holeRegelwerk('2026-12-19');
const aus = (t = '') => console.log(t);
const knoten = (rw: typeof NEU, id: string) => rw.knoten.find((k) => k.id === id)!;
const ohneRegel = (rw: typeof NEU, id: string) =>
	karteMitReglement(ergebniskarte(rw, knoten(rw, id)), null, null, null, null, undefined, erfordernisAusKnoten(rw, knoten(rw, id)));

type Regel = Parameters<typeof wendeReglementAn>[1][number];
function mitRegel(id: string, art: 'streng' | 'mild'): Ergebniskarte {
	const k = knoten(NEU, id);
	const e = erfordernisAusKnoten(NEU, k);
	const regel = {
		id: 'r1',
		stwegId: 's1',
		geschaeftsart: k.geschaeftsart,
		fundstelle: 'Reglement Art. 9 (erfunden)',
		kopfbasis: e.kopfbasis,
		kopfSchwelle: art === 'streng' ? { zaehler: 3, nenner: 4, art: 'mindestens' } : { zaehler: 1, nenner: 2, art: 'mehr_als' },
		quotenbasis: e.quotenbasis,
		quotenSchwelle: art === 'streng' ? e.quotenSchwelle : null,
		enthaltungZaehltMit: true
	} as unknown as Regel;
	const a = wendeReglementAn(e, [regel], null, LESARTEN_VORGABE);
	return karteMitReglement(ergebniskarte(NEU, k), a.regel, a.vorbehalt, null, null, a.lesart, a.erfordernis, a.verdraengt, a.fondsregel);
}

function kasten(karte: Ergebniskarte) {
	const k = karte.reglementskasten!;
	aus(`- **Was gilt** (offen): ${k.gilt}`);
	if (k.tun) aus(`- **Was Sie tun** (offen): ${k.tun}`);
	if (k.einzelheiten) {
		const s = saetze(k.einzelheiten) as string[];
		aus(`- **Einzelheiten** (zugeklappt, ${s.length} Sätze, Anfänge):`);
		for (const satz of s) aus(`  - ${satz.length > 110 ? `${satz.slice(0, 110)}…` : satz}`);
	}
}

aus('# Zu prüfen: Kästen «Reglement» gegliedert, Votum Fassung 2026-12-20 (Schritt 8, Runde 1)');
aus();
aus('Erzeugt mit `scripts/pruefdatei-schritt8.ts` im Repo `versammlung`, Worktree `versammlung-schritt8`. Leserin: die');
aus('Sitzungsleitung einer Stockwerkeigentümerversammlung, im Saal und bei der Vorbereitung.');
aus();
aus('**Was sich ändert.** Der Kasten «Reglement» an der Ergebniskarte war ein Absatz mit bis zu 84 Sätzen. Ab der Fassung');
aus('2026-12-20 steht offen «Was gilt» und «Was Sie tun», zusammen höchstens sechs Sätze (mit Enthaltungsklausel sieben),');
aus('keiner über 180 Zeichen; der übrige Text steht unverändert und in seiner Reihenfolge unter «Einzelheiten» zum');
aus('Aufklappen. Rat, der nicht den Abend betrifft (Grundbuch, Anfechtung der Einführung, Gesuch an das Gericht,');
aus('Zustellung), steht im Handbuch; im Kasten steht ein Verweis. Ältere Fassungen bleiben unverändert.');
aus();
aus('**Neu und zu prüfen** sind: die Kurzfassungen unter «Was gilt» (Teil A, je Karte), die Sätze unter «Was Sie tun» an');
aus('den Karten mit vereinbarter Ordnung, die Verweise ins Handbuch, die Auswahl dessen, was offen steht (Teil A und B: Fehlt');
aus('offen etwas, ohne das die Leitung im Saal falsch zählt oder ankündigt?), die Absätze des Hinweises zur Partnerin');
aus('(Teil C), die Sätze der Reglementsmaske (Teil D) und die Handbuchstellen (Teil E). **Nicht neu** sind die Sätze unter');
aus('«Einzelheiten»: Sie sind in früheren Runden geprüft und stehen wortgleich, nur an anderer Stelle.');
aus();
aus('Volltexte für die Fachprüfung: Gebiet Stockwerkeigentum, Abschnitt «Wo die Volltexte liegen» (SVIT-Kommentar Wermelinger 2023).');
aus();

aus('## Teil A: Kasten ohne hinterlegte Regel, je Karte mit Kurzfassung');
aus();
for (const id of Object.keys(KURZ)) {
	const alt = ohneRegel(VOR, id).reglementsvorbehalt;
	aus(`### \`${id}\` (${knoten(NEU, id).reglementsverhalten})`);
	aus();
	aus(`Bisher ein Absatz mit ${(saetze(alt) as string[]).length} Sätzen. Der Rechtssatz, den die Kurzfassung zusammenfasst:`);
	aus();
	aus(`> ${knoten(NEU, id).reglementsrecht}`);
	aus();
	aus('Neu:');
	aus();
	kasten(ohneRegel(NEU, id));
	aus();
}

aus('### Übrige Karten mit gegliedertem Kasten ohne Kurzfassung');
aus();
for (const id of ['k-einsprache', 'k-reglement-normal', 'k-ausschlussklage', 'k-reglement-andere-ordnung']) {
	aus(`**\`${id}\`**`);
	aus();
	kasten(ohneRegel(NEU, id));
	aus();
}

aus('## Teil B: Kasten unter einer hinterlegten Regel (Beispiele)');
aus();
aus('Offen stehen der Kopfsatz mit der Regel, die Sätze bis zum Rechtssatz der Karte, soweit sie in sieben passen, die');
aus('Kurzfassung und «Ausgezählt wird nach dem Gesetz»; unter «Was Sie tun» die Ansage und der Einwand im Saal.');
aus();
for (const [id, art] of [
	['k-verwaltung-wichtig', 'streng'],
	['k-baulich-notwendig', 'mild'],
	['k-bewirtschaftung-erweitert', 'mild'],
	['k-zweckbestimmung', 'streng'],
	['k-grundstueck-verkauf', 'streng'],
	['k-baulich-luxurioes-ausweg', 'mild'],
	['k-erneuerungsfonds-entnahme', 'mild']
] as const) {
	aus(`### \`${id}\`, Regel ${art === 'streng' ? 'strenger als das Gesetz' : 'milder als das Gesetz'}`);
	aus();
	kasten(mitRegel(id, art));
	aus();
}

aus('## Teil C: Hinweis zur Partnerin an `k-prozessfuehrung` in Absätzen');
aus();
aus('Derselbe Wortlaut wie bisher, nur in Absätzen (Ist: ein Absatz). Zu prüfen: Trennen die Absätze richtig, kommt die');
aus('offene Abstimmung vor der geheimen, und reisst ein Bezug («dafür», «dann», «diese Stimmen») über eine Absatzgrenze?');
aus();
const prozess = knoten(NEU, 'k-prozessfuehrung');
const partner = prozess.hinweise!.find((h) => h.startsWith(PARTNER_ABSAETZE.hinweis))!;
inAbsaetzen(partner, prozess.hinweisabsaetze).forEach((absatz, i) => {
	aus(`**Absatz ${i + 1}.** ${absatz}`);
	aus();
});

aus('## Teil D: Reglementsmaske und Sätze im Kasten unter einer Regel');
aus();
aus('### `OHNE_KOEPFE_HINWEIS` (Wahl «Köpfe zählen nicht», Fach S7F-R2-5)');
aus();
aus('Ist: «… Votum wendet die Regel nur an, wo das Gesetz das einfache Mehr verlangt; wo es mehr verlangt, zählt es nach');
aus('dem Gesetz. …» An der Ermächtigung zur Ausschlussklage (einfaches Mehr) ordnet Votum eine Regel ohne Köpfe als');
aus('gemischt ein und zählt nach dem Gesetz. Auch die Abberufung (einfaches Mehr, gesperrt) wendet keine Regel an.');
aus();
aus(`Neu, ganzer Hinweis: ${OHNE_KOEPFE_HINWEIS}`);
aus();
aus('### Geteilte lange Sätze (S4-2, Frage 4)');
aus();
/** Die ersten `saetzeZahl` Sätze in `text` ab `anfang` (aus der Konstante, nicht abgeschrieben). */
function stueck(text: string, anfang: string, saetzeZahl: number): string {
	if (!text.includes(anfang)) throw new Error(`Prüfdatei: «${anfang}» fehlt im Text.`);
	const ab = text.slice(text.indexOf(anfang));
	return (saetze(ab) as string[]).slice(0, saetzeZahl).join(' ');
}
const maske: [string, string][] = [
	[
		'Bei den Wertquoten (Häkchen «Zusätzlich eine Wertquotenschwelle») wählen Sie in beiden Fällen «alle Wertquoten der Gemeinschaft», ausser Ihr Reglement misst das Wertquotenmehr ausdrücklich an den Anwesenden und Vertretenen (Rz. 191 und 192a ad Art. 712m).',
		stueck(KOPFBASIS_HINWEIS, 'Bei den Wertquoten (Häkchen', 2)
	],
	[
		'Stellen Sie unten die Schwelle so ein, wie das Reglement sie nennt: für die vertretenen Wertquoten «mehr als» 1 von 2 und «nur die anwesenden oder vertretenen», bei einer neuen Regel schon so vorbelegt; für alle Wertquoten «alle Wertquoten der Gemeinschaft».',
		stueck(OHNE_KOEPFE_HINWEIS, 'Stellen Sie unten die Schwelle', 3)
	]
];
for (const [ist, neu] of [...maske, ...GETEILT_IM_KASTEN]) {
	aus(`- Ist: ${ist}`);
	aus(`- Neu: ${neu}`);
	aus();
}
aus(`Dazu in \`FONDSREGEL_HAEKCHEN_ENTFERNT\` (Hinweis auf der Reglementsseite) drei Sätze geteilt; der Hinweis neu: ${FONDSREGEL_HAEKCHEN_ENTFERNT}`);
aus();

aus('## Teil E: Handbuch (`docs/versammlung-fuehren.md`)');
aus();
aus('- Neuer Abschnitt «#### Der Kasten «Reglement»: offen, was gilt, der Rest zum Aufklappen» vor «Warnungen am');
aus('  Erfordernis»: Beschreibung und die vier Abschnitte mit dem Rat aus dem Kasten. Wortgleich übernommen bis auf zwei');
aus('  Bezüge («dazu die Einzelheiten der Karte», «der Streit, den die Karte dazu nennt») und den Einleitungssatz zum Gesuch.');
aus('  Die Verweise im Kasten:');
for (const { verweis } of IM_HANDBUCH) aus(`  - ${verweis}`);
aus('- S6-9, Fach R2 (Bestand, zu fest): Ist «Für eine rückwirkende Änderung der Kostenverteilung braucht es zudem die');
aus('  Zustimmung der Benachteiligten oder Einstimmigkeit (Rz. 79a ad Art. 712h).» Neu: «Für eine rückwirkende Änderung der');
aus('  Kostenverteilung braucht es nach dem SVIT-Kommentar zudem die Zustimmung der Benachteiligten oder Einstimmigkeit');
aus('  (Rz. 79a ad Art. 712h); aus hinreichenden Gründen kann eine Rückwirkung ausnahmsweise zulässig sein (Rz. 202a ad');
aus('  Art. 712g).»');
aus('- S6-9, Laien L-15: «im Kasten «Aktuelles Geschäft», und auch an der Zeile» wird «… «Aktuelles Geschäft» und an der');
aus('  Zeile».');
aus();
aus('## Teil F: Freigabevermerk der Fassung (Ende, neu)');
aus();
aus(`> ${NEU.freigabevermerk.slice(VOR.freigabevermerk.length).trim()}`);
