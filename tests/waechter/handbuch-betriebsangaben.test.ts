import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	BETRIEBSANGABEN,
	BETRIEBSANGABEN_AUSNAHMEN,
	BETRIEBSANGABEN_HAUS,
	BETRIEBSANGABEN_SPERRDATEI,
	CONFIG,
	INTERNE_GESCHICHTE,
	betriebsangaben,
	betriebsangabenInterner,
	ladeBetriebsangaben,
	ohneInterneAbschnitte
} from '../../scripts/handbuch-bauen.mjs';
import { ungepruefteZweige } from './zweige';

/**
 * Betriebsangaben im öffentlichen Handbuch (`scripts/handbuch-bauen.mjs`).
 *
 * **Anlass:** `/handbuch` ist ohne Anmeldung lesbar, und eine Quelle mit
 * Betriebswissen stand dort, ohne dass ein Prüflauf fragte, was öffentlich
 * steht. Die Namen des eigenen Betriebs stehen in einer Sperrdatei ausserhalb
 * jedes öffentlichen Stands; die Beispiele hier sind erfunden.
 */
describe('das öffentliche Handbuch', () => {
	it('baut das Freigabeblatt nicht mit', () => {
		expect(CONFIG.dateien).not.toContain('freigabe.md');
	});

	it('trägt in keiner Quelle eine Betriebsangabe', () => {
		for (const datei of CONFIG.dateien ?? []) {
			// Wie der Bau: ohne die Abschnitte, die nur im Repo stehen.
			const text = ohneInterneAbschnitte(readFileSync(join(CONFIG.quellen[0], datei), 'utf8'), datei);
			expect(betriebsangaben(text, datei), datei).toEqual([]);
		}
	});

	/**
	 * **Das Werkzeug des Hauses steht nicht im öffentlichen Handbuch**
	 * (Produktentscheid 16.11.2026). Den Abschnitt zur Übernahme hält nur die
	 * Marke `nur-intern` heraus; ohne sie träfe die Regel der Sperrdatei, und der
	 * Bau bräche ab. Rot, wenn die Marke fällt oder die Regel fehlt.
	 */
	it('hält das Werkzeug des Hauses nur über die Marke aus dem Kapitel «Dienste»', () => {
		const roh = readFileSync(join(CONFIG.quellen[0], 'dienste.md'), 'utf8');
		expect(betriebsangaben(roh, 'dienste.md').some((b) => /immotool/i.test(b.treffer))).toBe(true);
		expect(betriebsangaben(ohneInterneAbschnitte(roh, 'dienste.md'), 'dienste.md')).toEqual([]);
		expect(ohneInterneAbschnitte(roh, 'dienste.md')).not.toMatch(/immotool|\bcmms\b/i);
	});

	it('jede Ausnahme trifft in ihrer Datei wirklich etwas', () => {
		for (const { datei, treffer } of BETRIEBSANGABEN_AUSNAHMEN) {
			expect(CONFIG.dateien, datei).toContain(datei);
			expect(readFileSync(join(CONFIG.quellen[0], datei), 'utf8'), `${datei}: ${treffer}`).toContain(treffer);
		}
	});
});

const PRIVAT_10 = ['10', '0', '0', '1'].join('.');
const PRIVAT_172 = ['172', '16', '0', '1'].join('.');

/** Eine erfundene Sperrdatei, wie die echte aufgebaut. */
const ERFUNDEN = {
	regeln: [
		{ was: 'ein Host oder eine Adresse dieses Hauses', muster: '\\b(host-alpha|proxy-beta)\\b|beispielhaus\\.test' },
		{ was: 'die Abwehr vor dem Betrieb', muster: 'filterwand' },
		{ was: 'der Ort eines Geheimnisses', muster: 'tresorprogramm' }
	]
};

function sperrdatei(inhalt: unknown): { pfad: string; weg: () => void } {
	const ort = mkdtempSync(join(tmpdir(), 'betriebssperre-'));
	const pfad = join(ort, 'betriebsangaben-sperre.json');
	writeFileSync(pfad, typeof inhalt === 'string' ? inhalt : JSON.stringify(inhalt));
	return { pfad, weg: () => rmSync(ort, { recursive: true, force: true }) };
}

describe('Abschnitte nur für das Repo', () => {
	const auf = '<!-- nur-intern: Probe -->';
	const zu = '<!-- /nur-intern -->';

	it('lässt sie weg und hält die Zeilennummern', () => {
		const roh = ['vorher', auf, 'geheim', zu, 'nachher'].join('\n');
		const aus = ohneInterneAbschnitte(roh, 'probe.md');
		expect(aus.split('\n')).toEqual(['vorher', '', '', '', 'nachher']);
	});

	it('bricht ab, wenn eine Marke kein Gegenstück hat', () => {
		expect(() => ohneInterneAbschnitte(['a', auf, 'b'].join('\n'), 'probe.md')).toThrow(/ohne Ende/);
		expect(() => ohneInterneAbschnitte(['a', zu, 'b'].join('\n'), 'probe.md')).toThrow(/ohne Anfang/);
		expect(() => ohneInterneAbschnitte([auf, auf, zu].join('\n'), 'probe.md')).toThrow(/noch offen/);
	});

	it('bricht ab, wenn eine Marke nicht erkannt wird, statt den Abschnitt stehen zu lassen', () => {
		for (const falsch of ['  <!-- nur-intern -->', '<!-- nur intern -->', '<!-- nur-intern', 'Text <!-- /nur-intern -->']) {
			expect(() => ohneInterneAbschnitte(['a', falsch, 'b', zu].join('\n'), 'probe.md'), falsch).toThrow(/nicht erkannt/);
		}
		// Der stille Fall: falscher Anfang und falsches Ende zusammen (Codeprüfung, Durchgang 2, N3).
		expect(() => ohneInterneAbschnitte(['a', '<!-- nur intern -->', 'b', '<!-- / nur intern -->'].join('\n'), 'probe.md')).toThrow(/nicht erkannt/);
	});
});

describe('Betriebsangaben innerhalb der Marke (N21)', () => {
	const roh = (innen: string) => ['vorher host-alpha', '<!-- nur-intern: Probe -->', innen, '<!-- /nur-intern -->', 'nachher'].join('\n');
	const regeln = [
		{ was: 'ein Host oder eine Adresse dieses Hauses', muster: /\bhost-alpha\b/g },
		{ was: 'ein Werkzeug dieses Hauses (Probe)', muster: /\bhauswerkzeug\b/g }
	];

	it('meldet sie mit der Zeile der Quelle, ausserhalb nichts', () => {
		expect(betriebsangabenInterner(roh('läuft auf host-alpha'), 'probe.md', regeln)).toEqual([
			{ zeile: 3, treffer: 'host-alpha', was: regeln[0].was }
		]);
		expect(betriebsangabenInterner(roh('leer'), 'probe.md', regeln)).toEqual([]);
	});

	it('lässt das Werkzeug des Hauses stehen, deretwegen es die Marke gibt', () => {
		expect(betriebsangabenInterner(roh('das hauswerkzeug'), 'probe.md', regeln)).toEqual([]);
	});

	it('findet im Bestand keine und läuft im Bau mit', () => {
		for (const datei of CONFIG.dateien ?? []) {
			const text = readFileSync(join(CONFIG.quellen[0], datei), 'utf8');
			expect(betriebsangabenInterner(text, datei), datei).toEqual([]);
		}
		expect(readFileSync(join(process.cwd(), 'scripts/handbuch-bauen.mjs'), 'utf8').split('betriebsangabenInterner(').length - 1).toBe(2);
	});
});

/** Was die Regeln der internen Geschichte treffen; je Zweig mindestens eine Probe (S6-10). */
const ERKENNT = [
	'(Produktentscheid 27.08.2026)',
	'Der Auftraggeber wollte das so.',
	'aus dem Praxisdurchlauf',
	'Bei Miteigentum zählt Votum nach allen (Entscheide 0066 und 0067).',
	'siehe Entscheid 0045, Punkt 11',
	'Laien- und Fachprüfung',
	'Befund B2 der Codeprüfung',
	'Befund K6B-2 war offen',
	'aus der Erhebung N3',
	'seit `248c9d90`',
	`in ${['proben', 'md'].join('.')}`,
	'(FR-52)',
	'(NFR-3)',
	'(AD-9)',
	'Laienprüfung',
	'Codeprüfung',
	'Featureprüfungen',
	'Zweitprüfung',
	'Rechtsprüfung',
	'Sicherheitsprüfung',
	'im Prüfverbund',
	'der Prüfbestand',
	'Prüflauf vor jedem Commit',
	'gemeldet am 3. Mai',
	'die Migrationsnummer 87',
	// Zur Laufzeit zusammengesetzt: Wörtlich zählte `check-internverweise` sie als neue Verweise.
	...['pendenzen-sicherheit', 'freigabe'].map((n) => `in ${n}.md`),
	...[
		'rechtspruefung',
		'befunde',
		'plan',
		'bericht',
		'erhebung',
		'abgleich',
		'anwaltsfragen',
		'zweitpruefung',
		'echte-protokolle',
		'einordnung',
		'gegenlesung',
		'juristische-pruefung',
		'pruefauftrag',
		'vorbereitung',
		'veroeffentlichung'
	].map((n) => `siehe ${n}-x.md`),
	...['audit', 'ausit', 'pruefung'].map((n) => `unter ${['docs', n, ''].join('/')}`),
	'aus den quellen nachgelesen',
	`im Ordner ${['.auf', 'traege'].join('')}`,
	'aus der Korrekturrunde',
	'Audit vom 08.08.2026',
	'Entscheid vom 11.08.2026',
	'(Block A3b)',
	'Seit Block c3b2',
	'F4c B2b',
	'Prüfdurchgang vom 05.09.2026',
	'(M2, 06.10.2026)',
	'Ä-28',
	'Review DeepSeek',
	'Commit 2433c990',
	`siehe ${['anwaltspaket-x', 'md'].join('.')}`,
	'Bis zum 25.08. stand hier etwas anderes.',
	// S6-3: Migrationsnummern in jeder Schreibweise.
	'(`quorum_finding`, Migration 080)',
	'die Migrationen 012, 015 und 111',
	'die Migrationsdatei 087',
	'seit Migrationsstand 140',
	'Migration Nr. 5',
	'in migrations/112 steht der Grund',
	`steht in ${['112_geloeste_kennung', 'sql'].join('.')}`,
	'von 080 bis zur 087',
	'von 080 bis zum 087',
	// Codeprüfung Block E, N1: jede Regel über den Zeilenumbruch.
	'Entscheid\n0045',
	'Audit\nvom 3. Mai'
];

/** Was frei bleibt: Fachwörter, Fundstellen, Daten und Zahlen ohne Migration. */
const LAESST = [
	'Entscheidet der Vorsitz, tragen Sie den Entscheid ein; der Entscheidbaum hilft.',
	'Die Prüfung kann diesen Satz als Befund zurückgeben.',
	'BGE 144 III 510 E. 2.2.4; SVIT-Kommentar Rz. 190 ad Art. 712m',
	'Ab der Fassung 2026-11-18 rechnet Votum anders.',
	'Migrationen laufen beim Start des Anwendungscontainers durch.',
	'Die Frist läuft bis zum 04.08.2026.',
	'bis zum 100. Tag',
	// Codeprüfung Block E, N3: «bis zum» nur nach einer Nummer.
	'gilt bis zum 2027 so',
	'Wertquoten bis zur 1000'
];

describe('interne Geschichte (Schritt 6)', () => {
	it('steht in keinem Kapitel', () => {
		for (const datei of CONFIG.dateien ?? []) {
			const text = ohneInterneAbschnitte(readFileSync(join(CONFIG.quellen[0], datei), 'utf8'), datei);
			expect(betriebsangaben(text, datei, INTERNE_GESCHICHTE), datei).toEqual([]);
		}
	});

	it.each(ERKENNT)('erkennt «%s»', (text) => {
		expect(betriebsangaben(text, 'probe.md', INTERNE_GESCHICHTE)).not.toEqual([]);
	});

	it.each(LAESST)('lässt «%s» stehen', (text) => {
		expect(betriebsangaben(text, 'probe.md', INTERNE_GESCHICHTE)).toEqual([]);
	});

	/** S6-10: Jeder Zweig jeder Regel hat eine Probe, die ohne ihn anders ausfiele (`zweige.ts`). */
	it('hat für jeden Zweig eine eigene Probe', () => {
		expect(ungepruefteZweige(INTERNE_GESCHICHTE.map((r) => r.muster), [...ERKENNT, ...LAESST])).toEqual([]);
	});

	/** S6-3: Markdown bricht um; die Regel sieht die Nummer auch auf der nächsten Zeile und nennt die Zeile des Anfangs. */
	it('findet eine Migrationsnummer über den Zeilenumbruch', () => {
		expect(betriebsangaben('erste Zeile\nein Konto gehören darf (Migration\n155):', 'probe.md', INTERNE_GESCHICHTE)).toEqual([
			{ zeile: 2, treffer: 'Migration\n155', was: 'eine Migrationsnummer' }
		]);
	});
});

/** Der Bau selbst über eine Wegwerfquelle: Ohne ihn hielte nur eine Zählung der Aufrufe. */
describe('der Bau bricht ab', () => {
	function baue(datei: string, zusatz: string): { status: number | null; ausgabe: string } {
		const ort = realpathSync(mkdtempSync(join(tmpdir(), 'handbuchbau-')));
		try {
			mkdirSync(join(ort, 'scripts'));
			mkdirSync(join(ort, 'docs'));
			for (const n of ['handbuch-bauen.mjs', 'betriebsangaben-sperre.json']) {
				if (existsSync(join('scripts', n))) cpSync(join('scripts', n), join(ort, 'scripts', n));
			}
			for (const d of CONFIG.dateien ?? []) cpSync(join(CONFIG.quellen[0], d), join(ort, 'docs', d));
			const pfad = join(ort, 'docs', datei);
			writeFileSync(pfad, `${readFileSync(pfad, 'utf8')}\n\n${zusatz}\n`);
			const lauf = spawnSync('node', [join(ort, 'scripts', 'handbuch-bauen.mjs')], { cwd: ort, encoding: 'utf8' });
			return { status: lauf.status, ausgabe: `${lauf.stdout}${lauf.stderr}` };
		} finally {
			rmSync(ort, { recursive: true, force: true });
		}
	}

	/**
	 * **Mit 20 Sekunden statt 5** (gemessen 02.12.2026): Drei Kindprozesse prüfen je die ganze Quelle, rund ein halbes
	 * MB, einer rendert sie; allein 70 bis 140 ms je Lauf, in der vollen Sammlung 471 ms für alle drei. Am 02.12.2026
	 * riss er unter fremder Last die 5 Sekunden, ohne Befund. Die Grenze der Datenbanktests (`vitest.config.db.ts`).
	 */
	it('an interner Geschichte, an einer Betriebsangabe in der Marke, sonst nicht', { timeout: 20_000 }, () => {
		const gut = baue('verbund.md', 'Ein gewöhnlicher Satz.');
		expect(gut.status, gut.ausgabe).toBe(0);
		const geschichte = baue('verbund.md', 'Der Auftraggeber wollte das so.');
		expect(geschichte.status, geschichte.ausgabe).toBe(1);
		expect(geschichte.ausgabe).toContain('der Auftraggeber');
		const adresse = baue('verbund.md', `<!-- nur-intern: Probe -->\nläuft auf ${PRIVAT_10}\n<!-- /nur-intern -->`);
		expect(adresse.status, adresse.ausgabe).toBe(1);
		expect(adresse.ausgabe).toContain('eine private IP-Adresse');
	});
});

describe('die Sperrdatei des Betriebs', () => {
	// Im öffentlichen Stand fehlt sie mit Absicht; dort ist dieser Test rot wie der
	// Personendaten-Wächter (docs/veroeffentlichung-personendaten.md). Im internen Repo
	// verhindert er, dass der Wächter still auf die allgemeinen Muster schrumpft.
	it('liegt im internen Repo, trägt Regeln und ist eingebunden', () => {
		expect(existsSync(BETRIEBSANGABEN_SPERRDATEI)).toBe(true);
		expect(BETRIEBSANGABEN_HAUS?.length ?? 0).toBeGreaterThanOrEqual(4);
		for (const regel of BETRIEBSANGABEN_HAUS ?? []) expect(BETRIEBSANGABEN).toContain(regel);
		// So heisst die Regel, die innerhalb der Marke nicht gilt; sonst griffe die Ausnahme ins Leere.
		expect((BETRIEBSANGABEN_HAUS ?? []).filter((r) => /^ein Werkzeug dieses Hauses\b/.test(r.was))).toHaveLength(1);
	});

	it('fällt aus jedem öffentlichen Stand', () => {
		const attribute = readFileSync('.gitattributes', 'utf8');
		expect(attribute).toMatch(/^scripts\/betriebsangaben-sperre\.json export-ignore$/m);
		expect(readFileSync('scripts/spiegel-stand.sh', 'utf8')).toContain('scripts/betriebsangaben-sperre.json');
	});

	it('bricht ab, wenn sie da ist und nicht taugt', () => {
		for (const kaputt of ['{}', '{"regeln":[]}', '{"regeln":[{"was":"x"}]}', 'kein json']) {
			const d = sperrdatei(kaputt);
			try {
				expect(() => ladeBetriebsangaben(d.pfad), kaputt).toThrow();
			} finally {
				d.weg();
			}
		}
		expect(ladeBetriebsangaben(join(tmpdir(), 'gibt-es-nicht.json'))).toBeNull();
	});
});

describe('der Wächter selbst', () => {
	const d = sperrdatei(ERFUNDEN);
	const haus = ladeBetriebsangaben(d.pfad) ?? [];
	d.weg();
	const allgemein = BETRIEBSANGABEN.filter((r) => !(BETRIEBSANGABEN_HAUS ?? []).includes(r));
	const regeln = [...haus, ...allgemein];

	it.each([
		['Der Dienst läuft auf host-alpha hinter proxy-beta.', ['host-alpha', 'proxy-beta']],
		['Post über mail.beispielhaus.test.', ['beispielhaus.test']],
		['Prüfwörter: Filterwand, als trusted, trusted IPs.', ['Filterwand', 'als trusted', 'trusted IPs']],
		['Ein trusted Proxy davor.', ['trusted Proxy']],
		['Das Geheimnis liegt im Tresorprogramm.', ['Tresorprogramm']],
		['Offen in docs/pendenzen-sicherheit.md.', ['pendenzen-sicherheit']],
		// Private Adressen: erkennbar erfunden und zur Laufzeit zusammengesetzt. Der
		// Personendaten-Wächter (`scripts/check-personendaten.mjs`) meldet jede private
		// Adresse im Quelltext ausser `192.168.4.1`; diese hier gehören keinem Host.
		[`Erreichbar unter ${PRIVAT_10}, ${PRIVAT_172} und 192.168.4.1.`, [PRIVAT_10, PRIVAT_172, '192.168.4.1']],
		[`Nicht privat: ${['172', '15', '0', '1'].join('.')} und ${['172', '32', '0', '1'].join('.')}.`, []],
		['Liegt in /root/geheim und .env.betrieb.', ['/root/geheim', '.env.betrieb']]
	])('findet «%s»', (satz, erwartet) => {
		expect(betriebsangaben(satz, 'dienste.md', regeln).map((b) => b.treffer)).toEqual(erwartet);
	});

	it('ohne Sperrdatei bleiben die allgemeinen Muster', () => {
		expect(betriebsangaben('Auf host-alpha, Schlüssel in /root/geheim.', 'dienste.md', allgemein).map((b) => b.treffer)).toEqual([
			'/root/geheim'
		]);
	});

	it('nennt die Zeile', () => {
		expect(betriebsangaben('erste Zeile\nzweite auf host-alpha', 'dienste.md', regeln)).toEqual([
			{ zeile: 2, treffer: 'host-alpha', was: 'ein Host oder eine Adresse dieses Hauses' }
		]);
	});

	it('lässt die Ausnahmen nur in ihrer Datei und nur genau zu', () => {
		const satz = 'Vorgabe 192.168.4.1, Schlüssel /root/.ssh/beispiel, Werte in .env.betrieb.';
		// Seit die Skripte `~/.ssh/…` vorgeben, ist ein Pfad unter /root/ auch in installation.md nicht frei.
		expect(betriebsangaben(satz, 'installation.md').map((b) => b.treffer)).toEqual(['/root/.ssh/beispiel']);
		expect(betriebsangaben(satz, 'dienste.md').map((b) => b.treffer)).toEqual([
			'192.168.4.1',
			'/root/.ssh/beispiel',
			'.env.betrieb'
		]);
		// Codeprüfung, N3: ein anderer Pfad unter /root/ ist auch in installation.md nicht frei.
		expect(betriebsangaben('Schlüssel in /root/sicherung-schluessel.asc.', 'installation.md').map((b) => b.treffer)).toEqual([
			'/root/sicherung-schluessel.asc'
		]);
	});

	it('lässt Dienste der Anwendung durch', () => {
		expect(betriebsangaben('Anmeldung über Authentik, Meldungen über Gotify, Zeitstempel über FreeTSA.', 'dienste.md')).toEqual([]);
		expect(betriebsangaben('Trusted Timestamping nach RFC 3161, ein Passwortmanager nach Wahl.', 'dienste.md')).toEqual([]);
		expect(betriebsangaben('Ein kleiner Rechner im Keller, Namen über einen eigenen DNS-Dienst, davor ein Reverse Proxy.', 'installation.md')).toEqual([]);
	});

	/** Ein Wegwerfbaum mit dem Bauskript, leeren Kapiteln und wahlweise der erfundenen Sperrdatei. */
	function bau(dienste: string, mitSperre: boolean) {
		const wurzel = realpathSync(mkdtempSync(join(tmpdir(), 'handbuchbetrieb-')));
		mkdirSync(join(wurzel, 'scripts'));
		mkdirSync(join(wurzel, 'docs'));
		cpSync(join(process.cwd(), 'scripts', 'handbuch-bauen.mjs'), join(wurzel, 'scripts', 'handbuch-bauen.mjs'));
		if (mitSperre) writeFileSync(join(wurzel, 'scripts', 'betriebsangaben-sperre.json'), JSON.stringify(ERFUNDEN));
		for (const d of CONFIG.dateien ?? []) writeFileSync(join(wurzel, 'docs', d), '# Kapitel\n');
		writeFileSync(join(wurzel, 'docs', 'dienste.md'), `# Kapitel\n\n${dienste}\n`);
		const lauf = spawnSync('node', [join(wurzel, 'scripts', 'handbuch-bauen.mjs')], { encoding: 'utf8' });
		const geschrieben = existsSync(join(wurzel, 'static', 'handbuch'));
		rmSync(wurzel, { recursive: true, force: true });
		return { ...lauf, geschrieben };
	}

	it('bricht den Bau ab, bevor etwas geschrieben wird', () => {
		const lauf = bau('Der Dienst läuft auf host-alpha.', true);
		expect(lauf.status).toBe(1);
		expect(lauf.stderr).toContain('dienste.md:3: «host-alpha»');
		expect(lauf.stderr).not.toContain('fehlt');
		expect(lauf.geschrieben).toBe(false);
	});

	it('baut ohne Sperrdatei mit Hinweis und hält die allgemeinen Muster', () => {
		const sauber = bau('Der Dienst läuft auf host-alpha.', false);
		// Leere Kapitel scheitern später an den Ankern der Seitenhilfe; hier zählt nur der Wächter.
		expect(sauber.stderr).toContain('betriebsangaben-sperre.json fehlt');
		expect(sauber.stderr).not.toContain('Betriebsangaben in einer Quelle');
		const pfad = bau('Schlüssel in /root/geheim.', false);
		expect(pfad.status).toBe(1);
		expect(pfad.stderr).toContain('dienste.md:3: «/root/geheim»');
	});
});
