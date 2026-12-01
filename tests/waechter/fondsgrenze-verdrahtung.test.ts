/**
 * Die Bestimmung zur Einlage in den Erneuerungsfonds an den Seiten (Migration
 * 193, Fassung 2026-11-18; Featureprüfung Erneuerungsfonds, Kriterium 4 und 7).
 *
 * **Warum ein Wächter über den Quelltext.** Der Kern ist geprüft
 * (`tests/domain/fondsgrenze.test.ts`), die Verdrahtung in den Seiten nicht:
 * Strich jemand den Satz aus einer Leitungsseite oder den Parameter an
 * `mehrhinweise`, blieb jeder Test grün, und der Durchstich
 * (`e2e/durchspielen.mjs`) läuft nur gegen den Dev-Stapel. Die Probe hier ist
 * schwächer als ein Lauf durch die Seite, aber sie wird rot, wenn eine
 * Anzeigestelle fehlt.
 *
 * **Und der Filter nach Kennung an der Traktandenseite** (Fachprüfung Runde 4,
 * N4-1): `gesetzlichesErfordernis` filterte selbst nach `k-reglement-normal`,
 * und der Vermerk zur strengeren Klausel kam an den neuen Karten nie an. Kommt
 * ein solcher Filter zurück, wird die Probe rot.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lies = (pfad: string) => readFileSync(join(WURZEL, pfad), 'utf8');

const ERFORDERNIS = 'src/routes/versammlungen/[id=kennung]/traktanden/[traktandumId]/erfordernis';
const TRAKTANDEN = 'src/routes/versammlungen/[id=kennung]/traktanden/+page.server.ts';
const LEITUNG = 'src/routes/versammlungen/[id=kennung]/leitung/+page.server.ts';
const ABEND = 'src/routes/tage/[id=kennung]/leitung/+page.server.ts';
const REGLEMENT = 'src/routes/gemeinschaften/[id=kennung]/reglement';
const QUORUM = 'src/routes/quorum';

describe('Die Bestimmung zum Erneuerungsfonds an den Seiten', () => {
	it('steht an der Frage im Entscheidbaum, mit Marke und Änderungsschranke, an beiden Seiten des Baums', () => {
		// Seit K3 Block F (Erhebung Nr 8) eine Stelle für Erfordernisseite und Finder `/quorum`;
		// was sie liefert, prüft `tests/domain/fondsgrenze.test.ts`.
		for (const pfad of [ERFORDERNIS, QUORUM]) {
			expect(lies(`${pfad}/+page.server.ts`), pfad).toMatch(/hinterlegt(:| =) hinterlegtAnDerFrage\(gemeinschaft\)/);
			const seite = lies(`${pfad}/+page.svelte`);
			expect(seite, pfad).toContain('<HinterlegtAnDerFrage hinterlegt={data.hinterlegt} frage={data.stand.frage} />');
			expect(seite, pfad).toContain('passtZurBestimmung(data.hinterlegt, data.stand.frage.id, antwort.id)');
		}
		const komponente = lies('src/lib/components/HinterlegtAnDerFrage.svelte');
		expect(komponente).toContain('frage.id === hinterlegt.fondsgrenze.frage');
		expect(komponente).toContain('frage.id === hinterlegt.fondsgrenzeSchranke.frage');
		expect(komponente).toContain('{hinterlegt.fondsgrenze.satz}');
		expect(komponente).toContain('{hinterlegt.fondsgrenzeSchranke.satz}');
		expect(komponente).toContain("frage.antworten.some((a) => a.id === 'f3-1-selbst')");
		// Ab der Fassung 2026-11-28 nimmt der Kasten die Rücknahme aus (Codeprüfung Auftrag D, M1). Bedingung und
		// Satz zusammen, damit eine umgedrehte Bedingung oder ein Satz ausserhalb des Blocks rot wird
		// (Featureprüfung, Gegenprobe B). Dargestellt wird die Komponente in keinem Test: Die Kerntests übersetzen
		// kein Svelte (AD-1).
		expect(komponente).toMatch(
			/\{#if frage\.antworten\.some\(\(a\) => a\.id === 'f3-1-ruecknahme'\)\},\s+und die Rücknahme einer Übertragung[^{]*Dafür wählen Sie «Eine Übertragung[^{]*hinterlegte Antwort\{\/if\}/
		);
	});

	it('steht an der Karte am Traktandum und vor der Abstimmung, in beiden Leitungen', () => {
		expect(lies(TRAKTANDEN)).toMatch(/gemeinschaft\?\.fondsgrenze\s*\)/);
		expect(lies(LEITUNG)).toMatch(/fondsgrenzeKartensatz\(\s*e,\s*gemeinschaft\?\.fondsgrenze\s*\)/);
		expect(lies(ABEND)).toMatch(/fondsgrenzeKartensatz\(\s*e,\s*hausgemeinschaft\?\.fondsgrenze\s*\)/);
	});

	it('lässt sich auf der Reglementsseite hinterlegen', () => {
		expect(lies(`${REGLEMENT}/+page.server.ts`)).toMatch(/fondsgrenze: async \(/);
		expect(lies(`${REGLEMENT}/+page.server.ts`)).toMatch(/speichereFondsgrenze\(/);
		const seite = lies(`${REGLEMENT}/+page.svelte`);
		expect(seite).toContain('action="?/fondsgrenze"');
		for (const feld of ['fondsgrenzeArt', 'fondsgrenzeWortlaut', 'fondsgrenzeFundstelle']) {
			expect(seite, feld).toContain(`name="${feld}"`);
		}
	});

	it('filtert an der Traktandenseite nicht selbst nach Kennung, bevor die Klausel verglichen wird', () => {
		const text = lies(TRAKTANDEN);
		const anfang = text.indexOf('function gesetzlichesErfordernis(');
		expect(anfang).toBeGreaterThan(-1);
		// Nur Code, ohne Kommentare: Der Kommentar im Rumpf nennt den alten Filter mit Absicht.
		const rumpf = text
			.slice(anfang, text.indexOf('\n}\n', anfang))
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.replace(/\/\/.*$/gm, '');
		expect(rumpf).toMatch(/erfordernisAusKnoten\(/);
		expect(rumpf).not.toMatch(/knotenId\s*!==/);
		expect(rumpf).not.toMatch(/REGLEMENT_NORMAL_KNOTEN|mitMehrDerReglementsaenderung/);
	});

	it('gibt dem Errichten auf der Website das Signet «mild»', () => {
		// Featureprüfung, Kriterium 1: ohne Eintrag in `STREITFRAGEN_MILD` stünde das Errichten ohne Signet da.
		expect(lies('scripts/quorumsbaum-export.mjs')).toMatch(
			/const STREITFRAGEN_MILD = new Set\(\[[^\]]*FONDS_ERRICHTEN_ID[^\]]*\]\)/
		);
	});
});
