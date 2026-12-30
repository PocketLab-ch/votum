/**
 * Die erste Anmeldung über Authentik, zwischen Rückweg und Einmalcode.
 *
 * Authentik hat die Person bestätigt, hier kennt sie noch kein Konto. Bis sie
 * den Code der Verwaltung eingegeben hat, muss jemand festhalten, wer da vor
 * der Tür steht. Das geschieht im Speicher des Dienstes und nicht im Keks: Der
 * Browser trägt nur ein Merkmal, keine Angaben, die er ändern könnte.
 *
 * **Im Speicher und nicht in der Datenbank**, weil es zehn Minuten gilt. Startet
 * der Dienst dazwischen neu, meldet sich die Person nochmals an.
 *
 * **Je Kennung ein Eintrag.** Wer sich wiederholt anmeldet, ersetzt den eigenen
 * und behält dessen Zahl der Fehlversuche. Sie gilt zehn Minuten ab dem ersten;
 * eine neue Anmeldung verlängert nur die Zeit zum Eintippen.
 */
import { randomBytes } from 'node:crypto';
import { findeBenutzer, type AuthentikPerson } from './authentik';
import type { AngemeldeterBenutzer } from './auth';

export const ERSTANMELDUNG_COOKIE = 'votum_erstanmeldung';
export const ERSTANMELDUNG_PFAD = '/anmelden/erste';
export const ERSTANMELDUNG_SEKUNDEN = 600;
const FRIST_MS = ERSTANMELDUNG_SEKUNDEN * 1000;
const VERSUCHE_HOECHSTENS = 10;

interface Wartend {
	merkmal: string;
	person: AuthentikPerson;
	ziel: string;
	/** Bis wann die Person den Code eingeben kann. */
	bis: number;
	versuche: number;
	/** Bis wann die gezählten Versuche gelten; `0` vor dem ersten. */
	versucheBis: number;
}

const jeKennung = new Map<string, Wartend>();

function raeumeAuf(jetzt: number): void {
	for (const [kennung, w] of jeKennung) {
		if (w.versucheBis <= jetzt) w.versuche = 0;
		if (w.bis <= jetzt && w.versuche === 0) jeKennung.delete(kennung);
	}
}

/** Merkt sich die Person und gibt das Merkmal für den Keks zurück. */
export function merkePerson(person: AuthentikPerson, ziel: string, jetzt = Date.now()): string {
	raeumeAuf(jetzt);
	const vorher = jeKennung.get(person.subject);
	const merkmal = randomBytes(32).toString('base64url');
	jeKennung.set(person.subject, {
		merkmal,
		person,
		ziel,
		bis: jetzt + FRIST_MS,
		versuche: vorher?.versuche ?? 0,
		versucheBis: vorher?.versucheBis ?? 0
	});
	return merkmal;
}

function finde(merkmal: string | undefined, jetzt: number): Wartend | null {
	if (!merkmal) return null;
	raeumeAuf(jetzt);
	for (const w of jeKennung.values()) if (w.merkmal === merkmal && w.bis > jetzt) return w;
	return null;
}

/** Unter welchem Namen die Person bei Authentik angemeldet ist, oder `null`, wenn niemand wartet. */
export function wartendePerson(
	merkmal: string | undefined,
	jetzt = Date.now()
): { benutzername: string } | null {
	const w = finde(merkmal, jetzt);
	return w ? { benutzername: w.person.benutzername } : null;
}

export type Einloesung =
	| { art: 'verknuepft'; benutzer: AngemeldeterBenutzer; ziel: string }
	| { art: 'abgelehnt' }
	/** Die Versuche sind aufgebraucht; auch ein richtiger Code gilt erst danach wieder. */
	| { art: 'gesperrt'; verbleibendSekunden: number }
	/** Niemand wartet, oder die Frist ist um. */
	| { art: 'vorbei' };

/** Löst den Code für die wartende Person ein. */
export async function loeseEinmalcodeEin(
	merkmal: string | undefined,
	code: string,
	jetzt = Date.now()
): Promise<Einloesung> {
	const w = finde(merkmal, jetzt);
	if (!w) return { art: 'vorbei' };
	if (w.versuche >= VERSUCHE_HOECHSTENS) {
		return { art: 'gesperrt', verbleibendSekunden: Math.ceil((w.versucheBis - jetzt) / 1000) };
	}
	// Vor dem Warten auf die Datenbank, sonst zählten gleichzeitige Versuche einmal.
	if (w.versuche === 0) w.versucheBis = jetzt + FRIST_MS;
	w.versuche += 1;
	const benutzer = await findeBenutzer(w.person, code);
	if (!benutzer) return { art: 'abgelehnt' };
	jeKennung.delete(w.person.subject);
	return { art: 'verknuepft', benutzer, ziel: w.ziel };
}
