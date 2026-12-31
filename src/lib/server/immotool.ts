/**
 * Stammdaten aus immotool holen — die Schale (FR-7).
 *
 * **Ein Dienst wie jeder andere: hilfreich, nie Voraussetzung** (FR-7, dritte
 * Konsequenz). Ist nichts eingerichtet, gibt es die Wahl auf der
 * Übernahmeseite gar nicht erst; antwortet immotool nicht, steht das im
 * Betriebsband, und die CSV-Datei sowie die Erfassung von Hand funktionieren
 * unverändert. Keine Versammlung hängt daran — die Übernahme geschieht bei der
 * Vorbereitung, nicht im Saal.
 *
 * **Nur lesen, und nur an einer Stelle.** Diese Datei fragt zwei Endpunkte ab
 * und gibt weiter, was sie bekommt. Umgerechnet wird im Kern
 * (`domain/immotool.ts`), geschrieben über den bestehenden Weg
 * (`server/uebernahme.ts`) — so gibt es keinen zweiten Schreibpfad in die
 * Stammdaten, den man einzeln absichern müsste.
 *
 * **Zeitlimit an jedem Aufruf** (AD-9). Ohne eines hinge die Übernahmeseite,
 * bis das Betriebssystem aufgibt.
 */
import { AntwortZuGross, liesJson } from './fremdantwort';
import { sql } from './db';
import { erreichbarkeitsfrage, PRUEFUNG_HOECHSTENS_MS } from './erreichbarkeit';
import {
	VERSAMMLUNG_IMMOTOOL_BETREIBER,
	VERSAMMLUNG_IMMOTOOL_TOKEN,
	VERSAMMLUNG_IMMOTOOL_URL
} from '$app/env/private';
import { ERREICHBARKEIT_ZEITLIMIT_MS, type Erreichbarkeit } from '#lib/domain/anmeldewege.js';
import { ohneSchluss } from '#lib/domain/textgrenzen.js';
import type { ImmotoolStammdaten } from '#lib/domain/immotool.js';

export interface ImmotoolEinstellungen {
	/** Basisadresse ohne Pfad, etwa `https://immotool.example.ch`. */
	basis: string;
	token: string;
}

export function einstellungen(): ImmotoolEinstellungen | null {
	const basis = ohneSchluss(VERSAMMLUNG_IMMOTOOL_URL ?? '', /\//);
	const token = VERSAMMLUNG_IMMOTOOL_TOKEN;
	if (!basis || !token) return null;
	return { basis, token };
}

export function istEingerichtet(): boolean {
	return einstellungen() !== null;
}

/** Die Stammdaten einer ganzen Liegenschaft; so viel wie eine Datei der Übernahme. */
const BESTAND_HOECHSTENS = 10 * 1024 * 1024;

/**
 * Ein Aufruf gegen immotool, mit Zeitlimit und Schlüssel im Kopf.
 *
 * Der Schlüssel geht als `Authorization`-Kopfzeile mit, nie in der Adresse:
 * Adressen stehen in Zugriffsprotokollen, Kopfzeilen nicht.
 */
async function frage<T>(pfad: string, zeitlimit: number): Promise<T> {
	const e = einstellungen();
	if (!e) throw new Error('immotool ist nicht eingerichtet.');

	const antwort = await fetch(`${e.basis}${pfad}`, {
		headers: { authorization: `Bearer ${e.token}` },
		signal: AbortSignal.timeout(zeitlimit)
	});

	if (antwort.status === 401 || antwort.status === 403) {
		throw new ImmotoolFehler(
			'immotool weist den hinterlegten Schlüssel zurück. Er gehört in ' +
				'VERSAMMLUNG_IMMOTOOL_TOKEN und muss demselben Wert entsprechen, der dort als ' +
				'IMMOTOOL_VERSAMMLUNG_EXPORT_TOKEN steht.'
		);
	}
	if (antwort.status === 503) {
		throw new ImmotoolFehler(
			'In immotool ist für die Übernahme kein Schlüssel hinterlegt; der Endpunkt ist ' +
				'deshalb abgeschaltet (IMMOTOOL_VERSAMMLUNG_EXPORT_TOKEN).'
		);
	}
	if (!antwort.ok) {
		throw new ImmotoolFehler(`immotool antwortet mit ${antwort.status}.`);
	}

	try {
		return await liesJson<T>(antwort, BESTAND_HOECHSTENS);
	} catch (fehler) {
		if (fehler instanceof AntwortZuGross) throw new ImmotoolFehler(fehler.message);
		throw fehler;
	}
}

/** Was schiefgehen kann, in Worten, die auf der Seite stehen dürfen. */
export class ImmotoolFehler extends Error {}

/**
 * Prüft, ob immotool antwortet.
 *
 * Gefragt wird die Liegenschaftsliste — sie ist der kleinste Aufruf, der
 * zugleich den Schlüssel prüft. Ein reiner Erreichbarkeitspfad ohne Schlüssel
 * sagte «antwortet» und verschwiege, dass jeder Abruf danach an der Anmeldung
 * scheitert.
 */
const antwortet = erreichbarkeitsfrage(async () => {
	await frage<unknown>('/api/integration/versammlung/liegenschaften', PRUEFUNG_HOECHSTENS_MS);
	return true;
});

export async function pruefeErreichbarkeit(): Promise<Erreichbarkeit> {
	if (!istEingerichtet()) return 'nicht_eingerichtet';
	return (await antwortet()) ? 'erreichbar' : 'nicht_erreichbar';
}

/**
 * Ob dieser Betreiber die Anbindung benutzt.
 *
 * Der Zugang gilt für die ganze Installation, und immotool kennt die Betreiber
 * hier nicht. Gibt es nur einen, gehört er ihm. Bei mehreren nennt
 * `VERSAMMLUNG_IMMOTOOL_BETREIBER` die Kennung; fehlt sie, benutzt ihn niemand
 * (Entscheid 0108).
 */
export async function gehoertBetreiber(operatorId: string): Promise<boolean> {
	if (!istEingerichtet()) return false;
	const genannt = VERSAMMLUNG_IMMOTOOL_BETREIBER?.trim().toLowerCase();
	if (genannt) return genannt === operatorId.toLowerCase();
	const [z] = await sql<{ einzig: boolean }[]>`SELECT ist_einziger_betreiber(${operatorId}) AS einzig`;
	return z.einzig;
}

export interface ImmotoolLiegenschaft {
	id: string;
	short_code: string;
	name: string;
	/** Der Mandant in immotool — dieselbe Kurzbezeichnung kann es zweimal geben. */
	mandant: string;
	einheiten: number;
}

export async function holeLiegenschaften(): Promise<ImmotoolLiegenschaft[]> {
	const antwort = await frage<{ liegenschaften: ImmotoolLiegenschaft[] }>(
		'/api/integration/versammlung/liegenschaften',
		ERREICHBARKEIT_ZEITLIMIT_MS * 4
	);
	return antwort.liegenschaften ?? [];
}

/**
 * Die Stammdaten einer Liegenschaft zum Stichtag.
 *
 * **Der Stichtag ist derselbe, ab dem die Zuordnung hier gilt.** immotool führt
 * Eigentum mit Gültigkeitszeitraum; wer zum 1. Januar übernimmt, will die
 * Eigentümer vom 1. Januar, nicht die von heute. Ohne Stichtag wären es zwei
 * verschiedene Tage in einem Vorgang, und niemand sähe, welcher gilt.
 *
 * Grosszügigeres Zeitlimit als bei der Erreichbarkeitsprüfung: Der Aufruf holt
 * die Namen der Eigentümer aus Tryton, und das ist kein Datenbankzugriff,
 * sondern ein zweiter Dienst hinter dem ersten.
 */
export async function holeStammdaten(
	liegenschaftId: string,
	stichtag: string
): Promise<ImmotoolStammdaten> {
	const pfad =
		`/api/integration/versammlung/stammdaten/${encodeURIComponent(liegenschaftId)}` +
		`?stichtag=${encodeURIComponent(stichtag)}`;
	return frage<ImmotoolStammdaten>(pfad, 30_000);
}
