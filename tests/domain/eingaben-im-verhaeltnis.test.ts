/**
 * Was freie Eingaben kosten und was sie im Protokoll zeigen (31.12.2026).
 */
import { describe, expect, it } from 'vitest';
import { pruefeEigentuemer } from '#lib/domain/eigentuemer.js';
import { istAdresse } from '#lib/domain/kontoverknuepfung.js';
import { allesEinzeilig, einzeilig, verlangeEinzeiligenNamen } from '#lib/domain/einzeilig.js';
import { personenliste } from '#lib/domain/personenangaben.js';
import { brecheDurchgangAb, pruefeStellvertretendeStimme, ueberholeDurchgang, type Durchgang } from '#lib/domain/abstimmung.js';
import { vorDemAbmelden } from '#lib/domain/bestaetigung.js';
import { enthuelle, genannterAntragsteller, genanntePerson, maskiere, schild } from '#lib/domain/namensschutz.js';
import { protokollentwurf, type Protokolleingabe, type Protokollzeile } from '#lib/domain/protokoll.js';

/** Rund das Zehnfache dessen, was die Prüfungen auf einem belasteten Rechner brauchen. */
const HOECHSTENS_MS = 400;
function dauer(tun: () => unknown): number {
	const beginn = performance.now();
	try {
		tun();
	} catch {
		// Eine Absage ist hier ebenso recht; gemessen wird die Zeit.
	}
	return performance.now() - beginn;
}

const zeile = (u: Partial<Protokollzeile> = {}): Protokollzeile => ({
	nummer: '1', tiefe: 0, titel: 'Neue Haustüre', art: 'abstimmung', antragswortlaut: 'Die Haustüre wird ersetzt.',
	kurzfassung: null, notiz: null, erfordernis: 'Einfaches Mehr', rechtsgrundlage: 'ZGB 712m Abs. 2',
	rueckzug: null, beschlusstext: null, pendenzen: [], satz: 'Angenommen.',
	zahlen: {
		koepfe: { ja: 2, nein: 0, enthaltung: 0, ohneAbgabe: 0, nichtAnwesend: 0, basis: 2, schwelle: 2 },
		quoten: { ja: 1000, nein: 0, enthaltung: 0, ohneAbgabe: 0, nichtAnwesend: 0, basis: 1000, schwelle: null }
	},
	quotenErhoben: false, handzaehlung: null, ohneZustimmung: [], durchgang: 2, frueherenDurchgaenge: 1,
	frueherenDurchRueckkommen: 0, rueckkommenErfolglos: false, antragsteller: null, folgeantraegeAngenommen: null,
	stichentscheid: null, stellvertretend: [], spontan: false, vorgezogen: false, ...u
});
const entwurf = (u: Partial<Protokollzeile>) =>
	protokollentwurf({
		gemeinschaft: 'STWEG Probeweg', datum: '2027-08-11', uhrzeit: '19:00', ort: 'Probesaal', art: 'ordentlich',
		stufe: 'erste', schlusszeit: '21:00', sitzungsleitung: null, protokollfuehrung: null, beschlussfaehigkeit: null,
		zaehlweise: 'Eine Stimme je Einheit', stichentscheid: null, teilnehmer: [], zeilen: [zeile(u)],
		erzeugtAm: '11. August 2027, 21:30', erzeugtDurch: 'Prüfer'
	} satisfies Protokolleingabe);

describe('Lange Eingaben brauchen Zeit im Verhältnis zu ihrer Länge', () => {
	it('die E-Mail-Adresse eines Eigentümers', () => {
		const eigentuemer = (email: string) => () =>
			pruefeEigentuemer({
				stwegId: 'x', kind: 'natural', displayName: 'Erfunden Rita', isCommunity: false, representativeName: null, email
			});
		expect(dauer(eigentuemer(`a@${'.'.repeat(80_000)}@`))).toBeLessThan(HOECHSTENS_MS);
		expect(eigentuemer(`${'a'.repeat(250)}@example.ch`)).toThrow('E-Mail-Adresse');
		expect(eigentuemer('rita.erfunden@example.ch')).not.toThrow();
	});

	it('die E-Mail-Adresse eines Kontos', () => {
		expect(dauer(() => istAdresse(`a@${'.'.repeat(80_000)}@`))).toBeLessThan(HOECHSTENS_MS);
		expect(istAdresse('rita.erfunden@example.ch')).toBe(true);
		expect(istAdresse(`${'a'.repeat(250)}@example.ch`)).toBe(false);
	});

	it.each<[string, (b: string) => Partial<Protokollzeile>]>([
		['Neuabstimmung', (b) => ({ neuabstimmungen: [{ nummer: 1, begruendung: b, ergebnis: 'angenommen' }] })],
		['offene Neuabstimmung', (b) => ({ satz: null, zahlen: null, neuabstimmungOffen: { nummer: 1, begruendung: b } })]
	])('die Begründung im Protokoll: %s', (_, mit) => {
		expect(dauer(() => entwurf(mit(`Grund${' '.repeat(80_000)}x`)))).toBeLessThan(HOECHSTENS_MS);
		// Ein Schlusspunkt samt Leerzeichen fällt weiter weg, der Satz setzt seinen eigenen.
		expect(entwurf(mit('Frage falsch gestellt. . '))).toContain('(Begründung: Frage falsch gestellt)');
	});
});

describe('Eine von der Leitung erfasste Stimme im Protokoll', () => {
	const stellvertretend = [{ name: 'Rita Erfunden', grund: 'lehnt ab, Telefon leer' }];
	it('steht bei geheimer Abstimmung ohne Begründung', () => {
		const t = entwurf({ geheim: true, stellvertretend });
		expect(t).toContain('- Für Rita Erfunden erfasste die Sitzungsleitung die Stimme.');
		expect(t).not.toContain('lehnt ab');
	});
	it('steht sonst mit Begründung', () => {
		expect(entwurf({ stellvertretend })).toContain(
			'- Für Rita Erfunden erfasste die Sitzungsleitung die Stimme: lehnt ab, Telefon leer'
		);
	});
});

describe('Zeichen, die die Leserichtung umstellen', () => {
	it('kommen in keinen getippten Namen und in keine Ausgabe', () => {
		for (const z of ['\u202A', '\u202E', '\u2066', '\u2069']) {
			expect(() => verlangeEinzeiligenNamen(`Rita ${z}Erfunden`, 'name')).toThrow('Leserichtung');
			expect(einzeilig(`Rita ${z}Erfunden`)).toBe('Rita Erfunden');
			expect(einzeilig(`${z} Rita`)).toBe('Rita');
			expect(allesEinzeilig({ name: `Rita${z}` }, new Set())).toEqual({ name: 'Rita' });
		}
	});
	it('lassen Namen in anderen Schriften, wie sie sind', () => {
		for (const name of ['אורי לוי', 'ليلى حداد', 'می‌خواهم', 'Zoë D’Ambrosio-Łuk']) {
			expect(() => verlangeEinzeiligenNamen(name, 'name')).not.toThrow();
			expect(einzeilig(name)).toBe(name);
		}
	});
});

describe('Die Personen am gemeinsamen Eigentum', () => {
	const liste = (n: number) => {
		const je = (w: string) => Array.from({ length: n }, () => w);
		return personenliste({
			kennungen: je('k'), namen: je('n'), emails: je(''), telefone: je(''), adressen: je(''), wahlen: je('neu'), personIds: je('')
		});
	};
	it('sind höchstens hundert auf einmal', () => {
		expect(liste(100).hindernis).toBeNull();
		expect(liste(101).hindernis).toContain('Höchstens 100');
		// Was getippt ist, kommt mit der Absage zurück.
		expect(liste(101).beteiligte).toHaveLength(101);
	});
});

describe('Die Begründungen zu einer Abstimmung', () => {
	const grund = (n: number) => 'x'.repeat(n);
	const durchgang = (zustand: 'offen' | 'geschlossen') =>
		({ id: 'd', meetingId: 'm', traktandumId: 't', nummer: 1, zustand, ueberholtAm: null, verkuendetAm: null }) as unknown as Durchgang;
	const jetzt = '2027-08-11T19:00:00.000Z';
	it.each<[string, (g: string) => unknown]>([
		['Neuabstimmung', (g) => ueberholeDurchgang(durchgang('geschlossen'), jetzt, g, 'Haustüre')],
		['Abbruch', (g) => brecheDurchgangAb(durchgang('offen'), jetzt, g, 'Haustüre')],
		['erfasste Stimme', (g) => pruefeStellvertretendeStimme({ betriebsart: 'gefuehrt', begruendung: g })],
		['freiwillige Begründung', (g) => pruefeStellvertretendeStimme({ betriebsart: 'einfach', begruendung: g })]
	])('haben höchstens 500 Zeichen: %s', (_, tun) => {
		expect(() => tun(grund(500))).not.toThrow();
		expect(() => tun(grund(501))).toThrow('Die Begründung ist länger als 500 Zeichen (501).');
	});
});

describe('Namen aus Feldern, in die jemand von Hand schreibt', () => {
	const person = (name: string) => schild(genanntePerson('x', name));
	const antrag = (name: string) => schild(genannterAntragsteller('x', name));
	const beide = [person, antrag];

	it.each([
		'Kunibert Erfunden, Verwaltung',
		'Hauswart Kunibert Erfunden',
		'Kunibert Erfunden, Architekt',
		'Präsident Baukommission Kunibert Erfunden',
		'Kunibert Erfunden, Erfunden Immobilien AG',
		'Kunibert Erfunden (Ausschuss)',
		'Erfunden, Kunibert',
		'Rita Muster und Kunibert Erfunden'
	])('schützen die Person neben ihrer Aufgabe: %s', (name) => {
		for (const mit of beide) expect(maskiere(mit(name), 'Kunibert Erfunden und Herr Erfunden').text).not.toMatch(/Kunibert|Erfunden/);
	});
	it.each([
		['Walter Führer', 'Herr Führer und W. Führer'],
		['Vera Nachbar', 'Frau Nachbar'],
		['Kurt Schleiter', 'Herr Schleiter'],
		['Anna Castelle', 'Anna Castelle, Frau Castelle'],
		['Maria de Sa', 'Maria de Sa']
	])('schützen Familiennamen, die wie eine Aufgabe klingen: %s', (name, satz) => {
		for (const mit of beide) expect(maskiere(mit(name), satz).text).not.toMatch(/Führer|Nachbar|Schleiter|Castelle|Sa\b/);
	});
	it.each([
		['Führer, Walter', 'Herr Führer'],
		['Leiter, Anna', 'Frau Leiter'],
		['Führer Hans Peter', 'Herr Führer'],
		['Führer/Kunz', 'Herr Führer und Frau Kunz'],
		['Führer', 'Herr Führer'],
		['Block, Vera', 'Frau Block'],
		['Vera Haus', 'Frau Haus']
	])('schützen sie bei Bevollmächtigten in jeder Reihenfolge: %s', (name, satz) => {
		expect(maskiere(person(name), satz).text).not.toMatch(/Führer|Leiter|Kunz|Block|Haus/);
	});
	it('lassen Paare beisammen', () => {
		for (const mit of beide) {
			const m = maskiere(mit('Anna und Peter Meier'), 'Anna Meier und Frau Meier');
			expect(m.text).not.toMatch(/Anna|Meier/);
			expect(enthuelle(m.rueckweg, m.text)).not.toContain('Anna Peter');
		}
	});
	it.each([
		['Anna Meier (Haus A)', 'Das Haus B braucht ein Dach.'],
		['Anna Meier – Verwaltung', 'Abberufung der Verwaltung']
	])('lassen neben einer Person gewöhnliche Wörter stehen: %s', (name, satz) => {
		expect(maskiere(person(name), satz).text).toBe(satz);
	});
	it('schützen bei Bevollmächtigten auch, was sich nicht zuordnen lässt', () => {
		for (const name of ['Kunibert Erfunden Bauausschuss', 'Kunibert Erfunden von der Muster AG'])
			expect(maskiere(person(name), 'Kunibert Erfunden, Herr Erfunden').text).not.toMatch(/Kunibert|Erfunden/);
	});
	it('halten zwei Personen auseinander', () => {
		const m = maskiere(antrag('Kunibert Erfunden und Rita Muster'), 'Antrag von Frau Muster');
		expect(enthuelle(m.rueckweg, m.text)).toBe('Antrag von Rita Muster');
	});
	it('gilt für erfasste Eigentümer nicht: Dort kann das Wort der Familienname sein', () => {
		for (const name of ['Peter Garten', 'Anna Partner', 'Vera Nachbar'])
			expect(maskiere(schild([{ id: 'p', name }]), `Frau ${name.split(' ')[1]}`).text).toMatch(/^\[Person \d+\]$/);
	});
	it.each([
		['Arbeitsgruppe Umgebung', 'Die Umgebung wird neu bepflanzt.'],
		['Arbeitsgruppe Neue Haustüre', 'Die Haustüre klemmt.'],
		['Kunibert Erfunden, Verwaltung', 'Abberufung der Verwaltung'],
		['Verwalterin', 'Abberufung der Verwalterin'],
		['Verwaltungsrat', 'Der Verwaltungsrat tagt.'],
		['Bauausschuss', 'Der Bauausschuss berichtet.'],
		['Eigentümer Haus A', 'Das Haus B braucht ein Dach.'],
		['Eigentümer Whg. 3', 'Die Whg. 5 ist leer.'],
		['Grosse Verwaltung AG', 'Abberufung der Verwaltung'],
		['Muster Architekten GmbH', 'Der Architekt legt Pläne vor.']
	])('lassen gewöhnliche Wörter stehen: %s', (name, satz) => {
		for (const mit of beide.filter((m) => m === antrag || !/^(Arbeitsgruppe Neue|Eigentümer)/.test(name)))
			expect(maskiere(mit(name), satz).text).toBe(satz);
	});
	it('schützen eine Firma als Ganzes', () => {
		const m = maskiere(antrag('Grosse Verwaltung AG'), 'Offerte der Grosse Verwaltung AG');
		expect(m.text).not.toContain('Grosse');
		expect(enthuelle(m.rueckweg, m.text)).toBe('Offerte der Grosse Verwaltung AG');
	});
});

describe('Eine Anmeldung beim zentralen Dienst', () => {
	const jetzt = Date.parse('2027-01-01T12:00:00Z');
	const um = (sekunden: number) => new Date(jetzt + sekunden * 1000);
	it('gilt nach dem Abmelden nur, wenn sie nicht älter ist', () => {
		expect(vorDemAbmelden(um(-600), jetzt)).toBe(true);
		for (const gut of [um(5), um(-30), um(3600), null, undefined]) expect(vorDemAbmelden(gut, jetzt)).toBe(false);
		expect(vorDemAbmelden(um(-600), Number.NaN)).toBe(false);
	});
});
