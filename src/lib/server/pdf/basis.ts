/**
 * Der PDF-Baukasten (Story 3.6, AD-13).
 *
 * pdf-lib ist eine Bibliothek, kein zweiter Dienst — AD-13 bleibt gewahrt. Der
 * Umbruch selbst steht im Kern (`domain/textsatz.ts`); hier wird nur gezeichnet.
 *
 * **Warum eine eigene Schrift statt der eingebauten:** Die Standardschriften
 * eines PDF können nur WinAnsi. Ein Eigentümer namens «Petrović» oder
 * «Nowak-Łukasik» brächte die Erzeugung zum Absturz — und zwar genau dann, wenn
 * die Einladung entstehen soll. DejaVu Sans deckt Latin Extended ab und liegt
 * als Datei im Projekt: Sie ist eine Bauzutat wie das Stylesheet und darf nicht
 * davon abhängen, welche Pakete auf dem Wirt installiert sind (AD-18).
 */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import { umbrich, type Messer } from '#lib/domain/textsatz.js';

const HIER = dirname(fileURLToPath(import.meta.url));

/**
 * Die Schriftdateien.
 *
 * Zur Bauzeit bündelt Vite sie nicht mit — sie werden zur Laufzeit gelesen.
 * Deshalb drei Kandidatenpfade: neben dem Modul, im Quelltext (Entwicklungslauf
 * und gebauter Stand im Dev-Container) und im Arbeitsverzeichnis.
 *
 * Im Betriebsabbild greift nur der letzte, `/app/schriften`: Dorthin kopiert
 * das `Dockerfile` die Schriften, und `scripts/abbild-bauen.sh` bricht ab, wenn
 * sie dort fehlen oder nicht lesbar sind. Bis zum 15.10.2026 fehlten sie, und
 * jedes PDF samt Versiegeln endete am Betrieb mit 500 (Auftrag M6). Wer diesen
 * Pfad streicht, bricht den Betrieb, nicht den Entwicklungslauf.
 */
const SCHRIFTPFADE = [
	join(HIER, 'schriften'),
	join(process.cwd(), 'src/lib/server/pdf/schriften'),
	join(process.cwd(), 'schriften')
];

async function leseSchrift(name: string): Promise<Uint8Array> {
	for (const pfad of SCHRIFTPFADE) {
		try {
			return await readFile(join(pfad, name));
		} catch {
			// nächster Kandidat
		}
	}
	throw new Error(
		`Die Schriftdatei ${name} wurde nicht gefunden. Gesucht in: ${SCHRIFTPFADE.join(', ')}`
	);
}

export interface Schriften {
	normal: PDFFont;
	fett: PDFFont;
}

export interface Blatt {
	dokument: PDFDocument;
	schriften: Schriften;
}

export async function neuesBlatt(): Promise<Blatt> {
	const dokument = await PDFDocument.create();
	dokument.registerFontkit(fontkit);
	const [normal, fett] = await Promise.all([
		leseSchrift('DejaVuSans.ttf').then((b) => dokument.embedFont(b, { subset: true })),
		leseSchrift('DejaVuSans-Bold.ttf').then((b) => dokument.embedFont(b, { subset: true }))
	]);
	return { dokument, schriften: { normal, fett } };
}

/**
 * Schon gemessene Breiten je Schrift, für Grösse 1. Derselbe Text wird mehrmals
 * gemessen: für die Höhe, für den Umbruch und beim Zeichnen. Die Schrift gehört
 * zu einem Dokument, die Liste endet mit ihm; begrenzt ist sie trotzdem, weil
 * ein Dokument lang sein kann.
 */
const breiten = new WeakMap<PDFFont, Map<string, number>>();
const BREITEN_HOECHSTENS = 20_000;

/** Eine Messfunktion für den Umbruch im Kern. */
export function messer(schrift: PDFFont, groesse: number): Messer {
	let bekannte = breiten.get(schrift);
	if (!bekannte) breiten.set(schrift, (bekannte = new Map()));
	const liste = bekannte;
	return (text) => {
		let breite = liste.get(text);
		if (breite === undefined) {
			breite = schrift.widthOfTextAtSize(text, 1);
			if (liste.size >= BREITEN_HOECHSTENS) liste.clear();
			liste.set(text, breite);
		}
		return breite * groesse;
	};
}

export const SCHWARZ = rgb(0.1, 0.1, 0.12);
/**
 * Die leise Textfarbe der PDF.
 *
 * **Dunkler als sie aussieht** (Auftraggeber, 28.08.2026): «Graue Schrift auf den PDF
 * vermeiden. Drucker geben Grau verschieden gut wieder, und für Menschen mit
 * schwächeren Augen ist es schlecht lesbar.» Sie stand auf
 * `rgb(0.42, 0.44, 0.48)` — am Bildschirm angenehm zurückhaltend, im Druck je
 * nach Gerät blass bis fehlend.
 *
 * Der Wert bleibt eine eigene Farbe und wird nicht zu `SCHWARZ`: Was leise ist,
 * soll leise bleiben, sonst tritt jede Fussnote so laut auf wie der Beschluss
 * daneben. Er ist nur so weit gedunkelt, dass er auch auf einem müden
 * Bürodrucker steht — **gerechnet 4,96:1 Kontrast auf Weiss vorher, 9,68:1
 * jetzt** (`SCHWARZ` läge bei 17,42:1). Die alte Farbe erfüllte WCAG AA damit
 * knapp; im Druck ist «knapp» zu wenig.
 *
 * `tests/domain/pdf-farben.test.ts` hält die Schwelle fest, damit sie nicht
 * beim nächsten Feinschliff wieder aufgehellt wird.
 */
export const GRAU = rgb(0.25, 0.27, 0.3);
export const LINIE = rgb(0.82, 0.83, 0.85);

export interface Textstil {
	schrift: PDFFont;
	groesse: number;
	farbe?: RGB;
	/** Zeilenabstand als Vielfaches der Schriftgrösse. */
	durchschuss?: number;
}

/**
 * Zeichnet umbrochenen Text auf **eine** Seite und gibt die neue Grundlinie zurück.
 *
 * Nur für Text mit festem Platz: Seitenkopf, Fusszeile, Stimmzettel. Alles andere
 * geht über `fliesse`, sonst stehen die letzten Zeilen unter der Blattkante.
 *
 * Der Rückgabewert ist die Höhe, an der es weitergeht — dadurch kann der Aufrufer
 * einen Absatz nach dem anderen setzen, ohne selbst zu rechnen, wie hoch der
 * vorige war.
 */
export function zeichneText(
	seite: PDFPage,
	text: string,
	x: number,
	y: number,
	breite: number,
	stil: Textstil
): number {
	const abstand = stil.groesse * (stil.durchschuss ?? 1.35);
	let grundlinie = y;
	for (const zeile of umbrich(text, breite, messer(stil.schrift, stil.groesse))) {
		if (zeile !== '') {
			seite.drawText(zeile, {
				x,
				y: grundlinie,
				size: stil.groesse,
				font: stil.schrift,
				color: stil.farbe ?? SCHWARZ
			});
		}
		grundlinie -= abstand;
	}
	return grundlinie;
}

/** Wie hoch ein umbrochener Text würde, ohne ihn zu zeichnen. */
export function hoeheVon(text: string, breite: number, stil: Textstil): number {
	const abstand = stil.groesse * (stil.durchschuss ?? 1.35);
	return umbrich(text, breite, messer(stil.schrift, stil.groesse)).length * abstand;
}

/** Wo ein Text weiterläuft, wenn die Seite voll ist. */
export interface Lauf {
	/** Die Seite, auf der gerade gezeichnet wird. */
	seite: () => PDFPage;
	/** Keine Grundlinie liegt darunter. */
	unten: number;
	/** Beginnt die nächste Seite und gibt ihre erste Grundlinie zurück. */
	umbrich: () => number;
}

/** Eine Spalte: Absätze untereinander, jeder in seinem Stil. */
export interface Spalte {
	x: number;
	breite: number;
	absaetze: { text: string; stil: Textstil; /** Rückt den Absatz nach oben. */ hoeher?: number }[];
}

/** Nach so vielen Zeilen kommt bei `fliesseMitLuft` die übrige Arbeit des Servers an die Reihe. */
const ZEILEN_AM_STUECK = 100;

/**
 * Setzt Spalten nebeneinander, Zeile um Zeile, und blättert um, wenn eine unten
 * ankommt; die übrigen laufen auf derselben neuen Seite weiter. Zurück kommt die
 * tiefste Grundlinie auf der letzten Seite.
 */
function* spaltenschritte(spalten: Spalte[], y: number, lauf: Lauf): Generator<void, number> {
	let offen = spalten.map((s) => ({
		x: s.x,
		y,
		stelle: 0,
		zeilen: s.absaetze.flatMap(({ text, stil, hoeher = 0 }) =>
			umbrich(text, s.breite, messer(stil.schrift, stil.groesse)).map((zeile, i) => ({
				zeile,
				stil,
				hoeher: i === 0 ? hoeher : 0
			}))
		)
	}));
	let gezeichnet = 0;
	for (let frisch = false; ; frisch = true) {
		for (const s of offen) {
			const beginn = s.stelle;
			while (s.stelle < s.zeilen.length) {
				const { zeile, stil, hoeher } = s.zeilen[s.stelle];
				const grundlinie = s.y + hoeher;
				// Die erste Zeile einer frischen Seite steht in jedem Fall, sonst käme der Lauf nie ans Ende.
				if (grundlinie < lauf.unten && !(frisch && s.stelle === beginn)) break;
				if (zeile !== '') {
					lauf.seite().drawText(zeile, {
						x: s.x,
						y: grundlinie,
						size: stil.groesse,
						font: stil.schrift,
						color: stil.farbe ?? SCHWARZ
					});
				}
				s.y = grundlinie - stil.groesse * (stil.durchschuss ?? 1.35);
				s.stelle++;
				if (++gezeichnet % ZEILEN_AM_STUECK === 0) yield;
			}
		}
		const tiefste = Math.min(...offen.map((s) => s.y));
		offen = offen.filter((s) => s.stelle < s.zeilen.length);
		if (offen.length === 0) return tiefste;
		const oben = lauf.umbrich();
		for (const s of offen) s.y = oben;
	}
}

/** Text über so viele Seiten, wie er braucht; zurück kommt die Grundlinie, an der es weitergeht. */
export function fliesse(text: string, x: number, y: number, breite: number, stil: Textstil, lauf: Lauf): number {
	return fliesseSpalten([{ x, breite, absaetze: [{ text, stil }] }], y, lauf);
}

/** Wie `fliesse`, für mehrere Spalten nebeneinander. */
export function fliesseSpalten(spalten: Spalte[], y: number, lauf: Lauf): number {
	const schritte = spaltenschritte(spalten, y, lauf);
	for (;;) {
		const schritt = schritte.next();
		if (schritt.done) return schritt.value;
	}
}

/** Wie `fliesseSpalten`, lässt zwischendurch andere Anfragen durch: für Texte von beliebiger Länge. */
export async function fliesseMitLuft(spalten: Spalte[], y: number, lauf: Lauf): Promise<number> {
	const schritte = spaltenschritte(spalten, y, lauf);
	for (;;) {
		const schritt = schritte.next();
		if (schritt.done) return schritt.value;
		await luft();
	}
}

/** Gibt den Prozess für einen Umlauf frei. */
export function luft(): Promise<void> {
	return new Promise((weiter) => setImmediate(weiter));
}

/**
 * Prüft vorab, ob sich eine Briefkopfvorlage einbetten lässt.
 *
 * Der Umweg über ein Wegwerf-Dokument ist nötig, weil pdf-lib das Einbetten
 * **aufschiebt**: `embedPage` merkt es nur vor, ausgeführt wird es erst beim
 * Speichern. Ein `try` um `embedPage` fängt deshalb nichts — die Ausnahme
 * entsteht später, ausserhalb, und reisst die ganze Erzeugung mit. Genau das
 * geschah beim Bauen dieser Story mit einer Vorlage ohne Inhalt.
 *
 * `flush()` zieht das Einbetten vor. Was hier durchkommt, kommt auch im
 * eigentlichen Dokument durch.
 *
 * **Exportiert seit dem 07.09.2026** (Code-Review): Die Einladung entscheidet
 * anhand dieser Frage zweierlei — wie viel oben für den Briefkopf frei bleibt,
 * und ob sie den Absender selbst in den Kopf setzt. Sie kann dafür nicht auf
 * `legeBriefkopfUnter` warten; das läuft erst nach dem Textsatz.
 */
export async function briefkopfBrauchbar(
	vorlage: Uint8Array
): Promise<{ brauchbar: boolean; grund?: string }> {
	try {
		const quelle = await PDFDocument.load(vorlage, { ignoreEncryption: true });
		if (quelle.getPageCount() === 0) {
			return { brauchbar: false, grund: 'Die Briefkopfvorlage hat keine Seite.' };
		}

		const probe = await PDFDocument.create();
		const eingebettet = await probe.embedPage(quelle.getPage(0));
		const seite = probe.addPage([595, 842]);
		seite.drawPage(eingebettet, { x: 0, y: 0, width: 595, height: 842 });
		await probe.flush();

		return { brauchbar: true };
	} catch (fehler) {
		return {
			brauchbar: false,
			grund: `Die Briefkopfvorlage liess sich nicht einbetten: ${(fehler as Error).message}`
		};
	}
}

/**
 * Legt eine Briefkopfvorlage als Hintergrund unter die angegebenen Seiten.
 *
 * Die Vorlage bleibt unverändert: Ihre erste Seite wird eingebettet und
 * gezeichnet, nicht verschmolzen. Damit kann ein späterer Wechsel der Vorlage
 * kein bereits erzeugtes Dokument verändern.
 *
 * Ist die Vorlage unbrauchbar — beschädigt, verschlüsselt, ohne Seite, ohne
 * Inhalt —, entsteht das PDF **ohne** Briefkopf statt gar nicht. Eine Einladung
 * ohne Logo ist ein Schönheitsfehler; keine Einladung am Tag des Versands ist
 * ein Problem.
 */
export async function legeBriefkopfUnter(
	blatt: Blatt,
	vorlage: Uint8Array,
	seiten: PDFPage[]
): Promise<{ verwendet: boolean; grund?: string }> {
	const befund = await briefkopfBrauchbar(vorlage);
	if (!befund.brauchbar) return { verwendet: false, grund: befund.grund };

	const quelle = await PDFDocument.load(vorlage, { ignoreEncryption: true });
	const eingebettet = await blatt.dokument.embedPage(quelle.getPage(0));
	for (const seite of seiten) {
		const { width, height } = seite.getSize();
		seite.drawPage(eingebettet, { x: 0, y: 0, width, height });
	}

	// Hier wird bewusst **nicht** geflusht. Das Dokument trägt eine als Teilmenge
	// eingebettete Schrift; ein Flush schliesst diese Teilmenge ab, und das
	// anschliessende Speichern läuft dann in eine Schrift ohne Zeichenbreiten.
	// Die Vorprüfung oben ist die Absicherung: Was sich in ein leeres Dokument
	// einbetten liess, lässt sich auch hier einbetten — das Einbetten einer
	// Seite hängt nicht davon ab, was sonst im Zieldokument steht.
	return { verwendet: true };
}

/**
 * Zerlegt ein PDF in Teile; `seitenJeTeil` nennt, wie viele Seiten jeder hat.
 *
 * **Wozu** (07.09.2026, aus dem Code-Review): Der Versandsatz legt je Person
 * ein Vollmachtsformular bei. Es je Person **einzeln zu erzeugen** hiesse, für
 * jede Partei ein neues Dokument aufzuspannen und beide DejaVu-Schriften neu
 * von der Platte zu lesen und als Teilmenge einzubetten — bei vierzig Parteien
 * achtzig Dateilesevorgänge im Anfragepfad. Erzeugt wird deshalb **ein**
 * Dokument für alle, und hier werden die Teile herausgelöst.
 *
 * Das Kopieren nimmt die Schriften mit; ein zweites Einbetten gibt es nicht.
 * Die Quelle wird einmal geladen, nicht je Teil.
 */
export async function zerlegeInTeile(bytes: Uint8Array, seitenJeTeil: number[]): Promise<Uint8Array[]> {
	const quelle = await PDFDocument.load(bytes, { ignoreEncryption: true });
	const teile: Uint8Array[] = [];
	let erste = 0;
	for (const anzahl of seitenJeTeil) {
		const ziel = await PDFDocument.create();
		const stellen = Array.from({ length: anzahl }, (_, i) => erste + i);
		for (const seite of await ziel.copyPages(quelle, stellen)) ziel.addPage(seite);
		teile.push(await ziel.save());
		erste += anzahl;
	}
	return teile;
}

/**
 * Fügt fertige PDF an eines an.
 *
 * Für den Versandsatz aus Traktandenliste und Zugangskarte (Story 3.7).
 */
export async function fuegeZusammen(teile: Uint8Array[]): Promise<Uint8Array> {
	const ziel = await PDFDocument.create();
	for (const teil of teile) {
		const quelle = await PDFDocument.load(teil, { ignoreEncryption: true });
		const seiten = await ziel.copyPages(quelle, quelle.getPageIndices());
		for (const s of seiten) ziel.addPage(s);
	}
	return ziel.save();
}
