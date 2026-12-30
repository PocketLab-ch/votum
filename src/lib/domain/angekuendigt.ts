/**
 * Was mit der Einladung angekündigt ist, bleibt fest (Produktentscheid
 * 30.12.2026; `docs/entscheide/0094-angekuendigtes-bleibt-fest.md`).
 *
 * Ab der Freigabe ändert sich weder Titel noch Wortlaut, Art oder Bestand eines
 * angekündigten Traktandums. Ist es falsch oder überholt, wird es am Abend
 * aufgerufen, und die Versammlung hält fest, was damit geschieht.
 *
 * Was nach der Freigabe dazukommt, sperrt Votum nicht. Die Sitzungsleitung sieht
 * einen Hinweis und entscheidet.
 */
import { NICHT_ANGEKUENDIGT_GRUNDSATZ } from './ausnahmen';
import { FachlicherFehler } from './fehler';

/** «A», «A» und «B», «A», «B» und «C». */
function aufgezaehlt(haeuser: readonly string[]): string {
	const namen = haeuser.map((h) => `«${h}»`);
	return namen.length < 2 ? (namen[0] ?? '') : `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}`;
}

/** Die Absage am gemeinsamen Abend, mit den Häusern und dem Weg, der offensteht. */
export function angekuendigtBleibt(
	vorhaben: 'aendern' | 'entfernen' | 'herausnehmen',
	haeuser: readonly string[]
): FachlicherFehler {
	const satz = {
		aendern: 'Titel, Wortlaut und Art bleiben deshalb, wie sie angekündigt sind.',
		entfernen: 'Es bleibt deshalb auf der Liste.',
		herausnehmen: 'Dort bleibt es deshalb auf der Liste.'
	}[vorhaben];
	return new FachlicherFehler(
		'schon_angekuendigt',
		`Dieses Traktandum steht schon auf der freigegebenen Einladung von ${aufgezaehlt(haeuser)}. ${satz} ` +
			'Ist es falsch oder überholt, rufen Sie es an der Versammlung auf. Zieht die Person, die den ' +
			'Antrag gestellt hat, ihn nicht zurück, entscheidet die Versammlung, ob sie ihn verschiebt oder ' +
			'darüber abstimmt. Halten Sie das Ergebnis fest. Oder Sie nehmen die Freigabe zurück und laden ' +
			'neu ein. Das geht, solange dort keine Vollmacht erfasst ist und die Einladungsfrist noch reicht.' +
			(vorhaben === 'entfernen'
				? ' Aus Gemeinschaften, deren Einladung noch nicht freigegeben ist, nehmen Sie es unter «Ändern» heraus.'
				: ''),
		vorhaben === 'herausnehmen' ? 'meetings' : 'id'
	);
}

/** Der Zusatz zur Meldung, wenn etwas in einem schon eingeladenen Haus dazukam; sonst leer. */
export function dazugekommenInWorten(haeuser: readonly string[]): string {
	if (haeuser.length === 0) return '';
	const kopf =
		haeuser.length === 1
			? `Die Einladung von ${aufgezaehlt(haeuser)} ist schon freigegeben.`
			: `Die Einladungen von ${aufgezaehlt(haeuser)} sind schon freigegeben.`;
	return (
		` ${kopf} Der Verlauf hält dort fest, dass das erst danach dazukam. Melden Sie es den Eigentümern ` +
		'rechtzeitig nach, sonst wird darüber in der Regel nicht beschlossen.'
	);
}

/** Was `nachFreigabeDazugekommen` je Traktandum braucht. */
export interface Ankuendigungslage {
	id: string;
	/** Die Nummer aus der Einladung (`released_number`, Migration 072). */
	nummerFest?: string | null;
	/** Im Saal aufgenommen; dafür gibt es eigene Regeln und Hinweise. */
	spontan?: boolean;
}

/**
 * Welche Traktanden nach der Freigabe dazukamen.
 *
 * Bei der Freigabe bekommt jedes Traktandum seine feste Nummer; wer keine hat,
 * stand noch nicht auf der Liste. Hat keines eine, sagt die Nummer nichts aus.
 */
export function nachFreigabeDazugekommen(
	zustand: string,
	traktanden: readonly Ankuendigungslage[]
): Set<string> {
	if (zustand === 'entwurf' || !traktanden.some((t) => t.nummerFest)) return new Set();
	return new Set(traktanden.filter((t) => !t.nummerFest && !t.spontan).map((t) => t.id));
}

/**
 * Der Hinweis an die Sitzungsleitung. Er sperrt nichts: Ob abgestimmt wird,
 * entscheidet sie (Produktentscheid 30.12.2026).
 */
export const NACH_FREIGABE_HINWEIS =
	'Dieses Traktandum kam erst nach der Freigabe der Einladung dazu. Prüfen Sie, ob es allen ' +
	'Eigentümern dieser Gemeinschaft rechtzeitig angekündigt wurde: mit der verschickten Einladung ' +
	'oder mit einem Nachtrag innert der Einladungsfrist. Wenn nicht, gilt: ' +
	`${NICHT_ANGEKUENDIGT_GRUNDSATZ} Fehlt beides, lässt sich ein Beschluss anfechten. Liegt eine ` +
	'Ausnahme vor, halten Sie das im Protokoll fest. Votum sperrt die Abstimmung hier nicht, der ' +
	'Entscheid liegt bei Ihnen. Im Zweifel nehmen Sie das Geschäft nur zur Kenntnis und beschliessen ' +
	'an der nächsten Versammlung.';
