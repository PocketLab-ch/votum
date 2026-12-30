/**
 * Baut ZIP-Archive, wie sie andere Werkzeuge schreiben, und auch solche, deren
 * Angaben einander widersprechen. Nur für Prüfläufe.
 *
 * Der eigene Packer (`domain/archiv.ts`) kann beides mit Absicht nicht.
 */
import { deflateRawSync } from 'node:zlib';
import { pruefsumme } from '#lib/domain/archiv.js';

export interface Bauteil {
	name: string;
	inhalt: Uint8Array;
	verdichtet?: boolean;
	/** Längen hinter der Datei statt im Kopf, mit oder ohne Kennzeichen. */
	nachgestellt?: 'mit' | 'ohne';
	zusatz?: Uint8Array;
	/** Was der Kopf vor der Datei abweichend sagt. */
	imKopf?: { name?: string; verfahren?: number; groesse?: number; crc?: number };
	/** Kein Eintrag im Verzeichnis: Nur wer die Köpfe liest, sieht die Datei. */
	ohneVerzeichnis?: boolean;
	/** Dieselbe Stelle wie ein früheres Bauteil, statt einer eigenen Datei. */
	wie?: number;
	/** Bemerkung am Verzeichniseintrag. */
	bemerkung?: string;
	/** Bytes hinter dem Ende des Verdichtungsstroms, die das Archiv zur Datei zählt. */
	hinterStrom?: Uint8Array;
	/** Was beide Angaben über den Inhalt behaupten, ohne dass es stimmt. */
	behauptet?: { groesse: number; crc: number };
	/** Dateiart und Rechte, wie Unix sie in die oberen Bits schreibt. */
	attribute?: number;
	/** Zusatzfeld nur im Verzeichnis. */
	zusatzVerzeichnis?: Uint8Array;
}

export interface Abweichung {
	/** Bytes vor der ersten Datei. */
	davor?: Uint8Array;
	/** Bytes zwischen den Dateien und dem Verzeichnis. */
	vorVerzeichnis?: Uint8Array;
	/** Bytes zwischen Verzeichnis und Abschluss. */
	vorAbschluss?: Uint8Array;
	verzeichnislaenge?: number;
	anzahl?: number;
	bemerkung?: Uint8Array;
}

const zahl = (wert: number, breite: 2 | 4) =>
	Uint8Array.from({ length: breite }, (_, i) => (wert >>> (8 * i)) & 0xff);
const text = (t: string) => new TextEncoder().encode(t);

export function verkettet(...teile: Uint8Array[]): Uint8Array {
	const aus = new Uint8Array(teile.reduce((s, t) => s + t.length, 0));
	let stelle = 0;
	for (const t of teile) {
		aus.set(t, stelle);
		stelle += t.length;
	}
	return aus;
}

export function baueArchiv(bauteile: Bauteil[], ab: Abweichung = {}): Uint8Array {
	const daten: Uint8Array[] = [ab.davor ?? new Uint8Array()];
	const verzeichnis: Uint8Array[] = [];
	const orte: number[] = [];
	const laenge = () => daten.reduce((s, t) => s + t.length, 0);

	for (const b of bauteile) {
		const verfahren = b.verdichtet ? 8 : 0;
		const strom = b.verdichtet ? new Uint8Array(deflateRawSync(b.inhalt)) : b.inhalt;
		const gepackt = b.hinterStrom ? verkettet(strom, b.hinterStrom) : strom;
		const crc = b.behauptet?.crc ?? pruefsumme(b.inhalt);
		const groesse = b.behauptet?.groesse ?? b.inhalt.length;
		const merkmale = 0x0800 | (b.nachgestellt ? 0x0008 : 0);
		const zusatz = b.zusatz ?? new Uint8Array();
		const ort = b.wie === undefined ? laenge() : orte[b.wie];
		orte.push(ort);
		if (b.wie === undefined) {
			const name = text(b.imKopf?.name ?? b.name);
			const g = b.imKopf?.groesse ?? gepackt.length;
			daten.push(
				zahl(0x04034b50, 4), zahl(20, 2), zahl(merkmale, 2), zahl(b.imKopf?.verfahren ?? verfahren, 2),
				zahl(0, 4), zahl(b.nachgestellt ? 0 : (b.imKopf?.crc ?? crc), 4),
				zahl(b.nachgestellt ? 0 : g, 4), zahl(b.nachgestellt ? 0 : groesse, 4),
				zahl(name.length, 2), zahl(zusatz.length, 2), name, zusatz, gepackt
			);
			if (b.nachgestellt) {
				if (b.nachgestellt === 'mit') daten.push(zahl(0x08074b50, 4));
				daten.push(zahl(crc, 4), zahl(gepackt.length, 4), zahl(groesse, 4));
			}
		}
		if (b.ohneVerzeichnis) continue;
		const name = text(b.name);
		const bemerkung = text(b.bemerkung ?? '');
		const imVerzeichnis = b.zusatzVerzeichnis ?? zusatz;
		verzeichnis.push(
			zahl(0x02014b50, 4), zahl(20, 2), zahl(20, 2), zahl(merkmale, 2), zahl(verfahren, 2), zahl(0, 4),
			zahl(crc, 4), zahl(gepackt.length, 4), zahl(groesse, 4), zahl(name.length, 2),
			zahl(imVerzeichnis.length, 2), zahl(bemerkung.length, 2), zahl(0, 4), zahl(b.attribute ?? 0, 4),
			zahl(ort, 4), name, imVerzeichnis, bemerkung
		);
	}
	daten.push(ab.vorVerzeichnis ?? new Uint8Array());
	const beginn = laenge();
	const teil = verkettet(...verzeichnis);
	const anzahl = ab.anzahl ?? bauteile.filter((b) => !b.ohneVerzeichnis).length;
	return verkettet(
		...daten, teil, ab.vorAbschluss ?? new Uint8Array(),
		zahl(0x06054b50, 4), zahl(0, 4), zahl(anzahl, 2), zahl(anzahl, 2),
		zahl(ab.verzeichnislaenge ?? teil.length, 4), zahl(beginn, 4),
		zahl(ab.bemerkung?.length ?? 0, 2), ab.bemerkung ?? new Uint8Array()
	);
}
