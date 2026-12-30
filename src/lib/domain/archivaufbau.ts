/**
 * Ob ein ZIP nur eine Lesart hat — rein, ohne Entpacken (AD-1).
 *
 * **Die Frage dahinter.** Ein ZIP nennt seinen Inhalt zweimal: im Verzeichnis am
 * Schluss und in einem Kopf vor jeder Datei. Die Paketprüfung liest das
 * Verzeichnis; andere Programme lesen die Köpfe, oder sie finden das Verzeichnis
 * auf anderem Weg. Bestätigt wird nur ein Archiv, bei dem diese Wege zum
 * selben Ergebnis führen:
 *
 *   - Verzeichnis und Abschluss stehen am Ende und passen lückenlos aneinander,
 *   - jede Datei steht einmal da, und beide Angaben zu ihr stimmen überein,
 *   - die Dateien füllen den Platz davor ganz, ohne Lücke und ohne Überschneidung,
 *   - Zusatzfelder tragen nur, was gewöhnliche Werkzeuge schreiben.
 *
 * **Das ist die eine Hälfte.** Ob die Angaben auch zum Inhalt passen, zeigt sich
 * erst beim Entpacken; das prüft `entpackePaket` (`server/paketpruefung.ts`) an
 * der Liste, die diese Datei zurückgibt.
 *
 * **Neu gepackte Archive bestehen weiter.** Wer den entpackten Ordner mit einem
 * gewöhnlichen Werkzeug wieder zusammenpackt, bekommt verdichtete Einträge,
 * Zusatzfelder für Zeiten, Verzeichniseinträge oder nachgestellte Längen. Das
 * alles hat eine Lesart und ist erlaubt.
 */

function u16(b: Uint8Array, i: number): number {
	return b[i] | (b[i + 1] << 8);
}

function u32(b: Uint8Array, i: number): number {
	return (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
}

const LOKALER_KOPF = 0x04034b50;
const VERZEICHNISKOPF = 0x02014b50;
const ABSCHLUSS = 0x06054b50;
const LAENGEN_DANACH = 0x08074b50;
const ABSCHLUSSLAENGE = 22;

/**
 * Der Wegweiser zu einem zweiten Abschluss (Zip64), zwanzig Bytes vor dem ersten.
 * Programme, die ihn kennen, folgen ihm und lesen ein anderes Verzeichnis.
 */
const ZIP64_WEGWEISER = 0x07064b50;
const ZIP64_WEGWEISER_LAENGE = 20;

const VERSCHLUESSELT = 0x0001 | 0x0040;
const LAENGEN_NACHGESTELLT = 0x0008;

/** Mehr hat kein Paket; begrenzt auch die Arbeit an einem Archiv, das keines ist. */
export const HOECHSTE_EINTRAEGE = 1000;
/** Bytes je Name. Eigene Pakete kürzen auf 120 Zeichen, dazu der Ordner. */
export const HOECHSTE_NAMENSLAENGE = 600;
/** Eigene Pakete haben einen Ordner. */
const HOECHSTE_TIEFE = 10;

/** Ein Name in UTF-8 neben dem eigentlichen (Info-ZIP): Fassung, Prüfsumme, dann der Name. */
const ZWEITER_NAME = 0x7075;
/** Zeiten und Eigentümer unter Unix und Windows, dazu die leere Marke von Java. */
const UEBLICHE_ZUSAETZE = new Set([0x5455, 0x7875, 0x7855, 0x5855, 0x000a, 0xcafe, ZWEITER_NAME]);

/** Die Dateiart in den oberen Bits der Attribute, wie Unix sie schreibt. */
const DATEIART = 0xf0000000;
const GEWOEHNLICHE_DATEI = 0x80000000;
const ORDNER = 0x40000000;
const DOS_ORDNER = 0x10;

function gleich(a: Uint8Array, b: Uint8Array): boolean {
	return a.length === b.length && a.every((w, i) => w === b[i]);
}

/** Ob das Zusatzfeld nur Übliches trägt und keinen anderen Namen nennt. */
function zusatzUnverfaenglich(zusatz: Uint8Array, name: Uint8Array): boolean {
	let i = 0;
	while (i < zusatz.length) {
		if (i + 4 > zusatz.length) return false;
		const art = u16(zusatz, i);
		const bis = i + 4 + u16(zusatz, i + 2);
		if (bis > zusatz.length || !UEBLICHE_ZUSAETZE.has(art)) return false;
		// Denselben Namen zu wiederholen ist üblich.
		if (art === ZWEITER_NAME && !gleich(zusatz.subarray(i + 9, bis), name)) return false;
		i = bis;
	}
	return true;
}

/**
 * Wie Windows und macOS zwei Namen vergleichen: ohne Gross- und Kleinschreibung,
 * Umlaute zusammengesetzt, ohne Punkt und Leerzeichen am Ende. Zwei Dateien mit
 * gleicher Form können beim Auspacken einander ersetzen.
 *
 * **Kein Grund, ein Archiv abzuweisen:** Pakete tragen hochgeladene Dateien mit
 * ihren Namen, und «Scan.JPG» neben «scan.jpg» kommt vor. Erst wenn eine davon
 * nicht im Inhaltsverzeichnis steht, wird es heikel; das prüft
 * `server/paketpruefung.ts`.
 *
 * Nur für Namen bis `HOECHSTE_NAMENSLAENGE`: Das Zusammensetzen dauert bei sehr
 * langen Folgen von Akzenten unverhältnismässig lange.
 */
export function vergleichsform(name: string): string {
	const ohneEnden = name.split('/').map((teil) => {
		let ende = teil.length;
		while (ende > 0 && (teil[ende - 1] === '.' || teil[ende - 1] === ' ')) ende--;
		return teil.slice(0, ende);
	});
	return ohneEnden
		.join('/')
		.normalize('NFKC')
		.toUpperCase()
		.toLowerCase();
}

/**
 * Ob jedes Programm den Namen so auspackt, wie er dasteht.
 *
 * Nur für Dateien, die niemand geprüft hat: Unsichtbare Zeichen, fremde
 * Zeichensätze, angehängte Fassungsnummern (`;1`) und Kurznamen (`~1`) führen je
 * nach Programm auf den Namen einer anderen, geprüften Datei.
 */
export function eindeutigerName(name: string): boolean {
	return /^[\x20-\x7e]+$/.test(name) && !/[;~]/.test(name);
}

/** Eine Datei des Archivs, wie beide Angaben sie nennen. */
export interface Archivdatei {
	name: string;
	verfahren: number;
	/** Wo ihre Bytes im Archiv stehen, noch verdichtet. */
	beginn: number;
	gepackt: number;
	groesse: number;
	crc: number;
}

/**
 * Die Dateien des Archivs, oder der Grund, weshalb es mehr als eine Lesart hat.
 *
 * Der Satz ergänzt «Das Archiv ist nicht eindeutig aufgebaut: …».
 */
export function liesAufbau(archiv: Uint8Array): { dateien: Archivdatei[] } | { grund: string } {
	// Ohne Bemerkung am Schluss: Sie könnte selbst wie ein Abschluss aussehen.
	const ende = archiv.length - ABSCHLUSSLAENGE;
	if (ende < 0 || u32(archiv, ende) !== ABSCHLUSS || u16(archiv, ende + 20) !== 0) {
		return { grund: 'Am Schluss steht nicht das Ende des Verzeichnisses.' };
	}
	const anzahl = u16(archiv, ende + 10);
	const verzeichnis = u32(archiv, ende + 16);
	if (anzahl > HOECHSTE_EINTRAEGE) return { grund: `Es hat mehr als ${HOECHSTE_EINTRAEGE} Einträge.` };
	if (u16(archiv, ende + 4) !== 0 || u16(archiv, ende + 6) !== 0 || u16(archiv, ende + 8) !== anzahl) {
		return { grund: 'Es gibt sich als Teil eines mehrteiligen Archivs aus.' };
	}
	if (verzeichnis + u32(archiv, ende + 12) !== ende) {
		return { grund: 'Das Verzeichnis endet nicht dort, wo es enden soll.' };
	}
	if (ende >= ZIP64_WEGWEISER_LAENGE && u32(archiv, ende - ZIP64_WEGWEISER_LAENGE) === ZIP64_WEGWEISER) {
		return { grund: 'Es verweist auf ein zweites Verzeichnis.' };
	}

	// Eine Marke am Anfang gehört zum Namen und wird nicht verschluckt.
	const dekodierer = new TextDecoder('utf-8', { ignoreBOM: true });
	const namen = new Set<string>();
	const dateien: Archivdatei[] = [];
	const strecken: { von: number; bis: number }[] = [];
	let stelle = verzeichnis;

	for (let n = 0; n < anzahl; n++) {
		if (stelle + 46 > ende || u32(archiv, stelle) !== VERZEICHNISKOPF) {
			return { grund: 'Das Verzeichnis führt weniger Dateien auf, als es angibt.' };
		}
		const merkmale = u16(archiv, stelle + 8);
		const verfahren = u16(archiv, stelle + 10);
		const crc = u32(archiv, stelle + 16);
		const gepackt = u32(archiv, stelle + 20);
		const groesse = u32(archiv, stelle + 24);
		const namenslaenge = u16(archiv, stelle + 28);
		const attribute = u32(archiv, stelle + 38);
		const ort = u32(archiv, stelle + 42);
		const naechste = stelle + 46 + namenslaenge + u16(archiv, stelle + 30);
		if (u16(archiv, stelle + 32) !== 0) return { grund: 'Eine Datei trägt eine Bemerkung.' };
		if (naechste > ende) return { grund: 'Das Verzeichnis reicht über sein Ende hinaus.' };
		if (namenslaenge > HOECHSTE_NAMENSLAENGE) return { grund: 'Ein Dateiname ist übermässig lang.' };

		// Manche Werkzeuge schreiben Umlaute nicht als UTF-8. Die Datei erscheint dann
		// unter einem Ersatznamen, und die Prüfung nennt sie fehlend und zusätzlich.
		const rohname = archiv.subarray(stelle + 46, stelle + 46 + namenslaenge);
		const name = dekodierer.decode(rohname);
		// eslint-disable-next-line no-control-regex -- genau diese Zeichen sind gemeint
		if (name === '' || /[\u0000-\u001f\\:*?"<>|]/.test(name) || /^\/|\/\/|(^|\/)\.\.?(\/|$)/.test(name)) {
			return { grund: 'Ein Dateiname enthält Zeichen, die Programme verschieden lesen.' };
		}
		if (namen.has(name)) return { grund: `«${name}» kommt mehrmals vor.` };
		namen.add(name);

		if (merkmale & VERSCHLUESSELT) return { grund: `«${name}» ist verschlüsselt.` };
		if (verfahren !== 0 && verfahren !== 8) {
			return { grund: `«${name}» ist auf eine Art verdichtet, die hier nicht gelesen wird.` };
		}
		if (verfahren === 0 && gepackt !== groesse) {
			return { grund: `Die Längen von «${name}» widersprechen sich.` };
		}

		if (name.split('/').length > HOECHSTE_TIEFE) return { grund: `«${name}» liegt übermässig tief.` };
		// Ein leerer Ordner steht nirgends im Befund; sein Name darf deshalb keinen anderen verdecken.
		if (name.endsWith('/') && !eindeutigerName(name)) {
			return { grund: 'Ein Ordnername enthält Zeichen, die Programme verschieden lesen.' };
		}

		// Eine Verknüpfung oder ein Gerät packt ein Programm als etwas anderes aus als eine Datei.
		const istOrdner = name.endsWith('/');
		const art = (attribute & DATEIART) >>> 0;
		const artPasst = art === 0 || art === (istOrdner ? ORDNER : GEWOEHNLICHE_DATEI);
		if (!artPasst || (attribute & DOS_ORDNER && !istOrdner) || (istOrdner && groesse !== 0)) {
			return { grund: `«${name}» ist keine gewöhnliche Datei.` };
		}
		if (!zusatzUnverfaenglich(archiv.subarray(stelle + 46 + namenslaenge, naechste), rohname)) {
			return { grund: `Zu «${name}» stehen Zusatzangaben, die Programme verschieden lesen.` };
		}

		// ── Der Kopf vor der Datei muss dasselbe sagen ──
		if (ort + 30 > verzeichnis || u32(archiv, ort) !== LOKALER_KOPF) {
			return { grund: `Zu «${name}» fehlt die Datei.` };
		}
		const kopfname = u16(archiv, ort + 26);
		const beginn = ort + 30 + kopfname + u16(archiv, ort + 28);
		const bis = beginn + gepackt;
		if (bis > verzeichnis) return { grund: `«${name}» reicht über das Ende der Dateien hinaus.` };
		if (
			!gleich(rohname, archiv.subarray(ort + 30, ort + 30 + kopfname)) ||
			u16(archiv, ort + 8) !== verfahren ||
			u16(archiv, ort + 6) !== merkmale
		) {
			return { grund: `Zu «${name}» stehen zwei verschiedene Angaben im Archiv.` };
		}
		if (!zusatzUnverfaenglich(archiv.subarray(ort + 30 + kopfname, beginn), rohname)) {
			return { grund: `Zu «${name}» stehen Zusatzangaben, die Programme verschieden lesen.` };
		}
		const imKopf = [u32(archiv, ort + 14), u32(archiv, ort + 18), u32(archiv, ort + 22)];
		const richtig = [crc, gepackt, groesse];
		const nachgestellt = Boolean(merkmale & LAENGEN_NACHGESTELLT);
		// Unverdichtet und ohne Länge davor findet niemand das Ende, der von vorne liest.
		const darfFehlen = nachgestellt && (verfahren === 8 || groesse === 0);
		if (!imKopf.every((w, i) => w === richtig[i] || (darfFehlen && w === 0))) {
			return { grund: `Zu «${name}» stehen zwei verschiedene Längen im Archiv.` };
		}

		let danach = bis;
		if (nachgestellt) {
			// Mit oder ohne Kennzeichen davor; beides kommt vor.
			if (danach + 16 <= verzeichnis && u32(archiv, danach) === LAENGEN_DANACH) danach += 4;
			if (danach + 12 > verzeichnis || !richtig.every((w, i) => u32(archiv, danach + 4 * i) === w)) {
				return { grund: `Zu «${name}» stehen zwei verschiedene Längen im Archiv.` };
			}
			danach += 12;
		}
		strecken.push({ von: ort, bis: danach });
		dateien.push({ name, verfahren, beginn, gepackt, groesse, crc });
		stelle = naechste;
	}
	if (stelle !== ende) return { grund: 'Das Verzeichnis führt mehr Dateien auf, als es angibt.' };

	// Heisst eine Datei wie der Ordner einer anderen, lässt sich nur eines von beiden auspacken.
	const ordner = new Set<string>();
	const formen = dateien.map((d) => ({ name: d.name, form: vergleichsform(d.name) }));
	for (const { form } of formen) {
		for (let i = form.indexOf('/'); i >= 0; i = form.indexOf('/', i + 1)) ordner.add(form.slice(0, i));
	}
	for (const { name, form } of formen) {
		if (!name.endsWith('/') && ordner.has(form)) return { grund: `«${name}» ist zugleich Datei und Ordner.` };
	}

	strecken.sort((a, b) => a.von - b.von);
	let gelesen = 0;
	for (const s of strecken) {
		if (s.von < gelesen) return { grund: 'Dateien überschneiden sich.' };
		if (s.von > gelesen) {
			return { grund: 'Zwischen den Dateien stehen Daten, die das Verzeichnis nicht nennt.' };
		}
		gelesen = s.bis;
	}
	if (gelesen !== verzeichnis) {
		return { grund: 'Vor dem Verzeichnis stehen Daten, die es nicht nennt.' };
	}
	return { dateien };
}
