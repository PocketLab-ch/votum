/**
 * Was die Paketprüfung bestätigt, und was sie gar nicht erst liest.
 *
 * Die Pakete entstehen hier von Hand, mit einer Versammlung, die diese Anwendung
 * nicht führt: Das ist der Fall, für den die Prüfseite da ist. Wie ein Paket aus
 * dem Versiegeln besteht, zeigt `siegel.test.ts`.
 */
import { createHash, randomUUID } from 'node:crypto';
import * as devalue from 'devalue';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import { holeEingespielte, nimmAuf, vorschau } from '#lib/server/einspielen.js';
import { entpacke, fasseZusammen, PaketFehler, pruefePaket } from '#lib/server/paketpruefung.js';
import { beurteileZeitstempel } from '#lib/server/zeitstempel.js';
import { manifestAlsJson, manifestInWorten, type Manifest } from '#lib/domain/siegel.js';
import { load as ladeHistorie } from '../../src/routes/gemeinschaften/[id=kennung]/historie/+page.server';
import { baueArchiv, verkettet, type Bauteil } from '../archivbauer';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';
import { KETTEN_ANTWORT, KETTEN_PRUEFSUMME } from './zeitstempel-kette.fixture';

const NAME = 'Paketweg 1';
let betreiber: string;
let benutzer: string;
let gemeinschaft: string;

const bytes = (t: string) => new TextEncoder().encode(t);
const sha256 = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const wer = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

const DATEIEN: Record<string, string> = {
	'daten/abstimmungen.json': '{"auswertung":{"zeilen":[{"nummer":"1","titel":"Dach"}]}}',
	'daten/traktanden.json': '[]'
};

function manifestZu(dateien: Record<string, Uint8Array>, aenderung: Partial<Manifest> = {}): Manifest {
	return {
		fassung: 1,
		gemeinschaft: NAME,
		versammlung: {
			kennung: randomUUID(),
			datum: '2026-11-03',
			uhrzeit: '19:00',
			ort: 'Prüfsaal',
			art: 'ordentlich',
			stufe: 'erste',
			geschlossenAm: null
		},
		versiegeltAm: '2026-11-03 21:30:00',
		versiegeltDurch: 'Prüflauf',
		zeitquelle: 'system',
		eintraege: Object.entries(dateien).map(([pfad, inhalt]) => ({
			pfad,
			groesse: inhalt.length,
			pruefsumme: sha256(inhalt),
			beschreibung: 'Prüflauf'
		})),
		nichtEnthalten: [],
		...aenderung
	} as Manifest;
}

/** Die Bestandteile eines Pakets; `anders` ändert sie, bevor das Archiv entsteht. */
function paket(
	u: {
		dateien?: Record<string, string>;
		manifest?: Partial<Manifest>;
		lesefassung?: string | null;
		zusaetzlich?: Bauteil[];
		anders?: (teile: Bauteil[]) => Bauteil[];
	} = {}
) {
	const dateien = Object.fromEntries(
		Object.entries(u.dateien ?? DATEIEN).map(([pfad, t]) => [pfad, bytes(t)])
	);
	const manifest = manifestZu(dateien, u.manifest);
	const json = bytes(manifestAlsJson(manifest));
	const siegel = sha256(json);
	let lesefassung = u.lesefassung;
	if (lesefassung === undefined) lesefassung = manifestInWorten(manifest, siegel);
	const teile: Bauteil[] = [
		{ name: 'manifest.json', inhalt: json },
		...(lesefassung === null ? [] : [{ name: 'MANIFEST.txt', inhalt: bytes(lesefassung) }]),
		...Object.entries(dateien).map(([name, inhalt]) => ({ name, inhalt })),
		...(u.zusaetzlich ?? [])
	];
	return { archiv: baueArchiv((u.anders ?? ((t) => t))(teile)), siegel, manifest, teile };
}

const pruefen = (archiv: Uint8Array, siegel: string | null = null, tsr: Uint8Array | null = null) =>
	pruefePaket(betreiber, archiv, tsr, siegel);

beforeAll(async () => {
	betreiber = await pruefbetreiber('Paketgrenzen');
	benutzer = await pruefbenutzer(betreiber, 'paketleitung');
	const g = await erstelleGemeinschaft(wer(), {
		name: NAME,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null
	});
	gemeinschaft = g.id;
});

afterAll(verbindungenSchliessen);

describe('Der Aufbau des Archivs', () => {
	it('besteht auch neu gepackt, mit Ordnern und verdichtet', async () => {
		const { archiv, siegel } = paket({
			anders: (t) => [
				{ name: 'daten/', inhalt: new Uint8Array() },
				...t.map((b) => ({ ...b, verdichtet: true, nachgestellt: 'mit' as const }))
			]
		});
		const befund = await pruefen(archiv, siegel);
		expect(befund.satz).toMatch(/^Das Siegel hält/);
		expect(befund.inhalt?.zusaetzlich).toEqual([]);
	});

	it('weist ein Archiv ab, in dem eine Datei zweimal oder verschieden steht', async () => {
		const falsch = { name: 'daten/traktanden.json', inhalt: bytes('[1]') };
		for (const anders of [
			(t: Bauteil[]) => [falsch, ...t],
			(t: Bauteil[]) => [...t, { ...falsch, ohneVerzeichnis: true }],
			(t: Bauteil[]) =>
				t.map((b) => (b.name === falsch.name ? { ...b, imKopf: { name: 'daten/traktanden.jso_' } } : b))
		]) {
			await expect(pruefen(paket({ anders }).archiv)).rejects.toThrow(/nicht eindeutig aufgebaut/);
		}
		const { teile } = paket();
		const zweitesVerzeichnis = baueArchiv(teile, { vorAbschluss: bytes('x'.repeat(46)) });
		await expect(pruefen(zweitesVerzeichnis)).rejects.toThrow(PaketFehler);
	});

	it('liest dieselbe Stelle nicht unter vielen Namen', async () => {
		const gross = new Uint8Array(256 * 1024);
		const teile: Bauteil[] = [{ name: 'a0', inhalt: gross }];
		for (let i = 1; i < 400; i++) teile.push({ name: `a${i}`, inhalt: gross, wie: 0 });
		await expect(pruefen(baueArchiv(teile))).rejects.toThrow(/nicht eindeutig/);
		// Auch der nachsichtige Weg, über den Excel-Dateien kommen, fällt nicht darauf herein.
		expect(() => entpacke(baueArchiv(teile))).toThrow(/überschneiden/);
	});
});

describe('Der Inhalt gegen die Angaben', () => {
	it('weist Daten hinter dem Ende einer verdichteten Datei ab', async () => {
		const falsch = baueArchiv([{ name: 'daten/traktanden.json', inhalt: bytes('[1]') }]);
		for (const nachgestellt of [undefined, 'mit' as const]) {
			const { archiv } = paket({
				anders: (t) =>
					t.map((b, i) => ({ ...b, verdichtet: true, nachgestellt, hinterStrom: i === 0 ? falsch : undefined }))
			});
			await expect(pruefen(archiv)).rejects.toThrow(/die niemand nennt/);
		}
	});

	it('weist eine Länge oder Prüfsumme ab, die nicht zum Inhalt passt', async () => {
		for (const verdichtet of [true, false]) {
			for (const behauptet of [{ groesse: 1, crc: 0xe8b7be43 }, { groesse: 2, crc: 1 }]) {
				if (!verdichtet && behauptet.groesse === 1) continue; // schon ein Widerspruch in den Angaben
				const { archiv } = paket({
					anders: (t) =>
						t.map((b) => (b.name === 'daten/traktanden.json' ? { ...b, verdichtet, behauptet } : b))
				});
				await expect(pruefen(archiv)).rejects.toThrow(/nicht eindeutig/);
			}
		}
	});
});

describe('Eigene Pakete', () => {
	it('bestehen mit Dateien, deren Namen sich nur in der Schreibweise unterscheiden', async () => {
		const { archiv, siegel } = paket({
			dateien: { ...DATEIEN, 'vollmachten/Scan.JPG': 'a', 'vollmachten/scan.jpg': 'b', 'unterlagen/Müller.pdf': 'c' }
		});
		expect((await pruefen(archiv, siegel)).satz).toMatch(/^Das Siegel hält/);
	});

	it('nennen eine Datei fehlend, deren Umlaut ein Werkzeug anders schrieb', async () => {
		const { archiv, siegel } = paket({
			dateien: { ...DATEIEN, 'unterlagen/M\u00fcller.pdf': 'c' },
			anders: (t) => t.map((b) => ({ ...b, name: b.name.normalize('NFD') }))
		});
		const befund = await pruefen(archiv, siegel);
		expect(befund.inhalt?.fehlend).toEqual(['unterlagen/M\u00fcller.pdf']);
	});

	it('bestehen nicht, wenn eine davon nicht im Inhaltsverzeichnis steht', async () => {
		for (const [name, grund] of [
			['Daten/Traktanden.json', /zwei Schreibweisen/],
			['Manifest.json', /zwei Schreibweisen/],
			['daten/traktanden.json.', /zwei Schreibweisen/],
			['daten/traktanden.json;1', /verschieden lesen/],
			['daten/traktanden\u007f.json', /verschieden lesen/],
			['daten/traktanden\u200c.json', /verschieden lesen/]
		] as const) {
			const { archiv, siegel } = paket({ zusaetzlich: [{ name, inhalt: bytes('[1]') }] });
			await expect(pruefen(archiv, siegel), name).rejects.toThrow(grund);
		}
	});

	it('lassen sich über 64 MB weiterhin auseinandernehmen', () => {
		const gross = new Uint8Array(9 * 1024 * 1024);
		const teile = Array.from({ length: 8 }, (_, i) => ({ name: `unterlagen/${i}.pdf`, inhalt: gross }));
		expect(entpacke(baueArchiv(teile)).size).toBe(8);
	});
});

describe('Grenzen im Archiv', () => {
	it('liest ein übergrosses Inhaltsverzeichnis nicht', async () => {
		const viele = Array.from({ length: 1500 }, (_, i) => ({ pfad: `${i}`, pruefsumme: 'a' }));
		const lang = [{ ...viele[0], beschreibung: 'x'.repeat(2 * 1024 * 1024) }];
		const gross = baueArchiv([
			{ name: 'manifest.json', inhalt: bytes(JSON.stringify({ eintraege: lang })), verdichtet: true }
		]);
		await expect(pruefen(gross)).rejects.toThrow(/Inhaltsverzeichnis ist grösser als 2 MB/);
		const zuViele = baueArchiv([
			{ name: 'manifest.json', inhalt: bytes(JSON.stringify({ eintraege: viele })) }
		]);
		await expect(pruefen(zuViele)).rejects.toThrow(/nennt mehr als 1000 Bestandteile/);
	});

	it('liest einen Zeitstempel über 1 MB auch im Paket nicht', async () => {
		const { archiv, siegel } = paket({
			zusaetzlich: [{ name: 'zeitstempel.tsr', inhalt: new Uint8Array(3 * 1024 * 1024), verdichtet: true }]
		});
		const befund = await pruefen(archiv, siegel);
		expect(befund.zeitstempel?.gueltig).toBe(false);
		expect(befund.zeitstempel?.satz).toMatch(/grösser als 1 MB/);
	});

	it('nimmt kein Paket auf, dessen Datendatei übergross ist', async () => {
		const { archiv } = paket({
			dateien: { ...DATEIEN, 'daten/traktanden.json': `[${'[],'.repeat(3_500_000)}[]]` },
			anders: (t) => t.map((b) => ({ ...b, verdichtet: true }))
		});
		await expect(vorschau(betreiber, archiv, gemeinschaft, null)).rejects.toThrow(PaketFehler);
	});
});

describe('Die lesbare Fassung des Inhaltsverzeichnisses', () => {
	it('wird verglichen, und eine Abweichung steht im Befund', async () => {
		const echt = paket();
		const gut = await pruefen(echt.archiv, echt.siegel);
		expect(gut.lesefassung).toBe('stimmt');
		expect(gut.satz).not.toMatch(/MANIFEST\.txt/);

		const anders = paket({ lesefassung: 'Beschlossen wurde etwas anderes.' });
		const befund = await pruefen(anders.archiv, anders.siegel);
		expect(befund.lesefassung).toBe('abweichend');
		expect(befund.satz).toMatch(/^Das Siegel hält.*MANIFEST\.txt/s);

		// Ein Paket aus einer anderen Fassung: anderer Wortlaut, richtige Werte.
		const werte = [
			`   ${echt.siegel}`,
			...echt.manifest.eintraege.flatMap((e) => [e.pfad, `    ${e.groesse} B · ${e.pruefsumme}`])
		].join('\n');
		const mitText = (t: string, m: Partial<Manifest> = {}) =>
			paket({ manifest: { ...echt.manifest, ...m }, lesefassung: t });
		const aelter = mitText(`Früherer Wortlaut\n${werte}`);
		const frueher = await pruefen(aelter.archiv, aelter.siegel);
		expect(frueher.lesefassung).toBe('andere_fassung');
		expect(frueher.satz).not.toMatch(/MANIFEST\.txt/);
		const [erste, zweite] = echt.manifest.eintraege.map((e) => e.pruefsumme);
		for (const falsch of [
			werte.replace(echt.siegel, 'a'.repeat(64)),
			werte.replace(erste, 'x').replace(zweite, erste).replace('x', zweite),
			`${'b'.repeat(64)}\n${werte}`,
			`${werte}\n${'b'.repeat(64)}`
		]) {
			const p = mitText(`Früherer Wortlaut\n${falsch}`);
			expect((await pruefen(p.archiv, p.siegel)).lesefassung).toBe('abweichend');
		}
		// Ein riesiger Text wird gar nicht erst zerlegt.
		const riesig = mitText('abc '.repeat(5_000_000));
		expect((await pruefen(riesig.archiv, riesig.siegel)).lesefassung).toBe('abweichend');

		const ohne = paket({ lesefassung: null });
		expect((await pruefen(ohne.archiv, ohne.siegel)).lesefassung).toBe('fehlt');
	});

	it('steht neben den übrigen Dateien, die das Siegel nicht deckt', async () => {
		const { archiv, siegel } = paket({
			zusaetzlich: [{ name: 'Nachtrag.pdf', inhalt: bytes('%PDF') }]
		});
		expect((await pruefen(archiv, siegel)).satz).toMatch(/Nachtrag\.pdf/);
	});
});

describe('Der Vergleich mit dem Siegel', () => {
	it('sagt ohne Vergleichswert nicht, das Siegel halte', async () => {
		const befund = await pruefen(paket().archiv);
		expect(befund.inhalt?.manifestStimmt).toBeNull();
		expect(befund.inhalt?.satz).not.toMatch(/Siegel hält/);
	});

	it('nimmt eine Eingabe, die kein Siegel ist, nicht stillschweigend hin', async () => {
		const { archiv, siegel } = paket();
		await expect(pruefen(archiv, siegel.slice(1))).rejects.toThrow(/63/);
		// Leerzeichen und Grossbuchstaben sind keine Abweichung.
		const getippt = ` ${siegel.toUpperCase().match(/.{8}/g)!.join(' ')} `;
		expect((await pruefen(archiv, getippt)).inhalt?.manifestStimmt).toBe(true);
	});

	it('nimmt ein Paket nicht auf, das vom eingegebenen Siegel abweicht', async () => {
		const { archiv, siegel } = paket();
		const falsch = 'b'.repeat(64);
		const gesehen = await vorschau(betreiber, archiv, gemeinschaft, falsch);
		expect(gesehen.beschluesse).toEqual([]);
		expect(gesehen.moeglich.hindernis).toBe('siegel_weicht_ab');
		await expect(nimmAuf(wer(), archiv, gemeinschaft, null, falsch)).rejects.toThrow(/Siegel/);
		expect((await vorschau(betreiber, archiv, gemeinschaft, null)).moeglich.satz).toMatch(/nicht verglichen/);
		expect((await vorschau(betreiber, archiv, gemeinschaft, siegel)).moeglich.satz).toMatch(/ist unverändert/);
		await nimmAuf(wer(), archiv, gemeinschaft, null, siegel);
	});
});

describe('Die Angaben im Inhaltsverzeichnis', () => {
	const mit = (feld: string, wert: unknown) => {
		const v = manifestZu({}).versammlung as unknown as Record<string, unknown>;
		return { versammlung: { ...v, [feld]: wert } as never };
	};

	it.each<[string, Partial<Manifest>]>([
		['kein Datum', mit('datum', undefined)],
		['eine Zahl als Datum', mit('datum', 20261103)],
		['ein Tag, den es nicht gibt', mit('datum', '2026-02-31')],
		['eine Kennung, die keine ist', mit('kennung', 'abc')],
		['ein Ort, der kein Text ist', mit('ort', { a: 1 })],
		['eine Liste mit leeren Einträgen', { nichtEnthalten: [null] as never }],
		['keine Liste dessen, was fehlt', { nichtEnthalten: undefined as never }],
		['eine Gemeinschaft, die kein Text ist', { gemeinschaft: 7 as never }]
	])('verhindern die Aufnahme: %s', async (_, manifest) => {
		const { archiv } = paket({ manifest, lesefassung: null });
		const gesehen = await vorschau(betreiber, archiv, gemeinschaft, null);
		expect(gesehen.moeglich.hindernis).toBe('angaben_unbrauchbar');
		await expect(nimmAuf(wer(), archiv, gemeinschaft, null, null)).rejects.toThrow(/Angaben/);
		await pruefen(archiv); // prüfen lässt es sich trotzdem
	});

	it('dürfen alles Mögliche sein, ohne dass die Prüfung abbricht', async () => {
		const wirr = { toString: 1 };
		for (const inhalt of [
			{ eintraege: [], versammlung: { kennung: wirr } },
			{ eintraege: [], versammlung: 7, zeitstempelstelle: wirr },
			{ art: 'nachtragssiegel', eintraege: [], versammlung: { kennung: wirr }, vorgaenger: { siegel: wirr }, grundsiegel: wirr },
			{ eintraege: [{ pfad: 'a\u0301\u0323'.repeat(40_000), pruefsumme: 'x' }] },
			{ eintraege: [], zeitquelle: wirr, versiegeltDurch: 'a\u0000b' },
			'{"eintraege":[],"__proto__":{"a":1}}',
			'{"eintraege":[],"__proto\\u0000__":{"a":1},"zeitquelle":{"toString\\u0000":1}}',
			`{"eintraege":[],"x":${'['.repeat(20_000)}${']'.repeat(20_000)}}`,
			null
		]) {
			const archiv = baueArchiv([{ name: 'manifest.json', inhalt: bytes(typeof inhalt === 'string' ? inhalt : JSON.stringify(inhalt)) }]);
			const befund = await pruefen(archiv);
			expect(befund.satz).not.toBe('');
			// So geht der Befund an die Seite.
			expect(() => devalue.stringify(befund)).not.toThrow();
			const gesehen = await vorschau(betreiber, archiv, gemeinschaft, null);
			expect(gesehen.moeglich.moeglich).toBe(false);
			expect(gesehen.angabenBrauchbar).toBe(false);
		}
	});

	it('gelangen gezähmt in die Datenbank und auf die Seite', async () => {
		const wirr = { toString: 1 } as never;
		const v = manifestZu({}).versammlung;
		const { archiv } = paket({
			lesefassung: null,
			manifest: { zeitquelle: 'system\u0000\ud800', versammlung: { ...v, geschlossenAm: wirr } }
		});
		const { id } = await nimmAuf(wer(), archiv, gemeinschaft, null, null);
		const eintrag = (await holeEingespielte(betreiber, gemeinschaft)).find((e) => e.id === id)!;
		expect(eintrag.manifest.zeitquelle).toBe('system\ufffd');
		expect(() => String(eintrag.manifest.versammlung.geschlossenAm)).not.toThrow();
	});

	it('halten die Historie nicht auf, wenn ein früher aufgenommenes Paket sie nicht hat', async () => {
		await admin`
			INSERT INTO imported_meeting (id, operator_id, stweg_id, meeting_key, seal_hash, manifest,
			                              package_checksum, package_size, imported_by)
			VALUES (uuidv7(), ${betreiber}, ${gemeinschaft}, ${randomUUID()}, ${'a'.repeat(64)},
			        ${admin.json({ versammlung: { datum: 7 } })}, ${'c'.repeat(64)}, 1, 'Prüflauf')
		`;
		const daten = await ladeHistorie({
			locals: { benutzer: { operatorId: betreiber, id: benutzer, role: 'admin' } },
			params: { id: gemeinschaft },
			url: new URL('http://prueflauf.example/historie')
		} as never);
		const { eingespielte } = daten as { eingespielte: { datum: unknown }[] };
		expect(eingespielte.length).toBe((await holeEingespielte(betreiber, gemeinschaft)).length);
		for (const e of eingespielte) expect(e.datum === null || /^\d{4}-/.test(String(e.datum))).toBe(true);
	});
});

describe('Der Aussteller eines Zeitstempels', () => {
	const roh = Buffer.from(KETTEN_ANTWORT, 'base64');

	it('ist nur bestätigt, wenn sein Zertifikat hier hinterlegt ist', () => {
		const unbekannt = beurteileZeitstempel(roh, KETTEN_PRUEFSUMME, []);
		expect(unbekannt).toMatchObject({ gueltig: true, ausstellerBestaetigt: false });
		expect(unbekannt.satz).toMatch(/Unterschrift stimmt, Aussteller nicht bestätigt/);

		const andere = beurteileZeitstempel(roh, KETTEN_PRUEFSUMME, ['AA:BB']);
		expect(andere.satz).toMatch(/Aussteller nicht bestätigt/);

		const bekannt = beurteileZeitstempel(roh, KETTEN_PRUEFSUMME, [unbekannt.fingerabdruck!]);
		expect(bekannt.ausstellerBestaetigt).toBe(true);
		expect(bekannt.satz).not.toMatch(/nicht bestätigt/);

		// Und so steht es auch in der Hauptaussage der Prüfseite.
		const inhalt = {
			bestandteileStimmen: true, manifestStimmt: true, abweichungen: [], fehlend: [], zusaetzlich: [], satz: ''
		};
		const herkunft = { bekannt: false, stimmtUeberein: null, satz: '' };
		expect(fasseZusammen(inhalt, 'eingegeben', unbekannt, herkunft)).not.toMatch(/bezeugt/);
		expect(fasseZusammen(inhalt, 'eingegeben', unbekannt, herkunft)).toMatch(/nicht bestätigt/);
		expect(fasseZusammen(inhalt, 'eingegeben', bekannt, herkunft)).toMatch(/bezeugt es/);
	});

	it('beurteilt verfälschte Stempel zu Ende, ohne zu werfen', () => {
		for (let i = 0; i < roh.length; i += 7) {
			const anders = Uint8Array.from(roh);
			anders[i] ^= 0xff;
			expect(beurteileZeitstempel(anders, KETTEN_PRUEFSUMME, []).satz).not.toBe('');
		}
		const angehaengt = verkettet(Uint8Array.from(roh), new Uint8Array(1000));
		expect(typeof beurteileZeitstempel(angehaengt, KETTEN_PRUEFSUMME, []).gueltig).toBe('boolean');
	});
});
