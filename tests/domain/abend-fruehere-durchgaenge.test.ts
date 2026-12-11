/**
 * Die früheren Durchgänge im Protokoll des Abends (Erhebung N5, Kaskade
 * `2026-11-19-votum-pendenzen-kaskade.md`, K3 Block A): Weggang ohne Namen,
 * Neuabstimmung, konsultative Abstimmung davor und Rückkommen ohne Beschluss,
 * mit denselben Zeilen wie im Hausprotokoll (`fruehereDurchgaengeZeilen`).
 *
 * Vor dem Bau stand am Abend davon nichts; jeder Test hier wird rot, wenn der
 * Kern die Zeilen nicht setzt.
 */
import { describe, expect, it } from 'vitest';
import {
	gemeinsamerProtokollentwurf,
	type Abendergebnis,
	type GemeinsamesProtokoll
} from '#lib/domain/gemeinsamesprotokoll.js';
import { fruehereDurchgaengeZeilen, stufeImProtokoll, type FruehereDurchgaengeLage } from '#lib/domain/protokoll.js';

const HAUS = 'Prüflauf Hangweg';

function ergebnis(ueber: Partial<Abendergebnis> = {}): Abendergebnis {
	return {
		nummer: '4',
		gemeinschaft: HAUS,
		abweichenderTitel: null,
		satz: 'Angenommen: 3 Ja von 3 Kopfstimmen, nötig 2.',
		erfordernis: 'mehr als die Hälfte der anwesenden Kopfstimmen',
		rechtsgrundlage: 'Art. 67 Abs. 2 ZGB',
		rueckzug: null,
		beschlusstext: null,
		pendenzen: [],
		ruegen: [],
		notiz: null,
		art: 'abstimmung',
		...ueber
	};
}

function abend(e: Abendergebnis): string {
	const p: GemeinsamesProtokoll = {
		bezeichnung: 'Prüflauf Abend',
		datum: '2036-07-10',
		uhrzeit: '19:00',
		ort: 'Prüflauf Gemeinschaftsraum',
		teilnahme: [],
		punkte: [{ nummer: '4', titel: 'Gartenpflege', antragswortlaut: null, ergebnisse: [e] }],
		erzeugtAm: '19.11.2026, 10:00',
		erzeugtDurch: 'Prüfer'
	};
	return gemeinsamerProtokollentwurf(p);
}

const lage = (ueber: Partial<FruehereDurchgaengeLage>): FruehereDurchgaengeLage => ({
	durchgang: 2,
	frueherenDurchgaenge: 1,
	rueckkommenErfolglos: false,
	...ueber
});

describe('Weggang', () => {
	const weggang = { nummer: 1, handzaehlung: false, namen: ['#1', '#2'], nurDurchLeitung: [{ name: '#2', vertreter: '' }] };

	it('zählt am Abend die Parteien und nennt keinen Namen', () => {
		const text = abend(ergebnis({ durchgang: 2, frueherenDurchgaenge: 1, nachWeggang: [weggang] }));
		expect(text).toContain('- 2. Durchgang.');
		expect(text).toContain(
			'- Der 1. Durchgang ergab keinen Beschluss: Eine Partei hatte die Versammlung vor dem Schluss der ' +
				'Abstimmung verlassen, ohne vorher abzustimmen. Eine Partei war bei der Abstimmung nur durch eine ' +
				'Person vertreten, die für die Sitzungsleitung oder die Verwaltung handelt.'
		);
		expect(text).not.toMatch(/#\d/);
	});

	it('nennt im Hausprotokoll weiter die Namen (Gegenprobe)', () => {
		const zeilen = fruehereDurchgaengeZeilen(
			lage({
				nachWeggang: [
					{ nummer: 1, handzaehlung: true, namen: ['Erika Beispiel'], nurDurchLeitung: [] }
				]
			})
		);
		expect(zeilen.join('\n')).toContain('Erika Beispiel hatte die Versammlung während der Abstimmung verlassen.');
	});

	it('mehrere Gegangene in der Mehrzahl', () => {
		const zeilen = fruehereDurchgaengeZeilen(
			lage({ nachWeggang: [{ nummer: 1, handzaehlung: true, namen: ['#1', '#2'], nurDurchLeitung: [] }] }),
			{ namentlich: false }
		);
		expect(zeilen.join('\n')).toContain('2 Parteien hatten die Versammlung während der Abstimmung verlassen.');
	});
});

describe('Neuabstimmung, konsultativ davor, Rückkommen ohne Beschluss', () => {
	it('nennt die Neuabstimmung mit dem massgebenden Durchgang', () => {
		const text = abend(
			ergebnis({
				durchgang: 2,
				frueherenDurchgaenge: 1,
				neuabstimmungen: [{ nummer: 1, begruendung: 'Zählfehler', ergebnis: null, unentschieden: true }]
			})
		);
		expect(text).toContain('Begründung: Zählfehler');
		expect(text).toContain('massgebend ist der 2. Durchgang.');
	});

	it('nennt die konsultative Abstimmung davor mit ihren Zahlen', () => {
		const spiegel = { ja: 1, nein: 0, enthaltung: 0, ohneAbgabe: 0, nichtAnwesend: 2, basis: 1, schwelle: null };
		const text = abend(
			ergebnis({
				durchgang: 2,
				frueherenDurchgaenge: 1,
				konsultativFrueher: [{ nummer: 1, zahlen: { koepfe: spiegel, quoten: null } }]
			})
		);
		expect(text).toContain('- Im 1. Durchgang wurde konsultativ abgestimmt, weil die Versammlung nicht beschlussfähig war');
	});

	it('nennt das Rückkommen ohne Beschluss', () => {
		const text = abend(ergebnis({ durchgang: 1, frueherenDurchgaenge: 1, rueckkommenErfolglos: true }));
		expect(text).toContain('Der oben festgehaltene Beschluss bleibt in Kraft.');
	});

	it('wiederholt die Sätze nicht, die am Abend schon unter dem Ergebnis stehen', () => {
		const zeilen = fruehereDurchgaengeZeilen(lage({ rueckkommenNichtGenutzt: 'Prüflauf' }), {
			namentlich: false,
			ohneNachgang: true
		});
		expect(zeilen.join('\n')).not.toContain('Prüflauf');
	});
});

describe('N20: Stufe und L16 je Haus', () => {
	it('nennt die Stufe einer zweiten nach L16 in der Teilnahme und den Satz am Beschluss', () => {
		const p: GemeinsamesProtokoll = {
			bezeichnung: 'Prüflauf Abend',
			datum: '2036-07-10',
			uhrzeit: '19:00',
			ort: 'Prüflauf Gemeinschaftsraum',
			teilnahme: [
				{
					gemeinschaft: HAUS,
					zustand: 'geschlossen',
					beschlussfaehigkeit: null,
					versiegelt: false,
					protokoll: false,
					aufPapier: 0,
					eingelassen: 3,
					stufe: stufeImProtokoll({ stufe: 'zweite', stufeNachLesart: true })
				}
			],
			punkte: [
				{
					nummer: '4',
					titel: 'Gartenpflege',
					antragswortlaut: null,
					ergebnisse: [ergebnis({ nachLesartErsteFehlte: { angenommen: true, vonHand: false }, nachLesartAngenommen: true })]
				}
			],
			erzeugtAm: '19.11.2026, 10:00',
			erzeugtDurch: 'Prüfer'
		};
		const text = gemeinsamerProtokollentwurf(p);
		expect(text).toContain(`- ${HAUS} — geschlossen. Zweite Versammlung nach ZGB 712p Abs. 3. Die vertagte Versammlung war schon beschlussfähig`);
		expect(text).toContain('Bei diesem Beschluss war die Beschlussfähigkeit einer ersten Versammlung nicht erreicht.');
	});

	it('schweigt an einer ersten (Gegenprobe)', () => {
		expect(stufeImProtokoll({ stufe: 'erste' })).toBeNull();
		expect(abend(ergebnis())).not.toContain('Beschlussfähigkeit einer ersten Versammlung');
	});
});

describe('N1: «Bei diesem Traktandum» unter Folgeantrag und Rückkommen', () => {
	const satz = 'Bei diesem Traktandum ging es um Entschädigung, Vertrag oder Entlastung der Verwaltung; die Stimmen aus ihren Vollmachten wurden nicht gezählt. Für eine vertretene Partei zählte deshalb keine Stimme.';
	const mit = (rueckkommen: boolean) =>
		abend(
			ergebnis({
				bezugsgroessenvermerke: [satz],
				folgeantraege: [
					{
						...ergebnis({ bezugsgroessenvermerke: [satz] }),
						nummer: '4.1',
						titel: rueckkommen ? 'Rückkommen auf 4' : 'Nur die Südseite',
						antragswortlaut: null,
						...(rueckkommen ? { rueckkommen: true } : {})
					}
				]
			})
		);

	it('nennt am Folgeantrag den Folgeantrag und am Grundantrag weiter das Traktandum', () => {
		const text = mit(false);
		expect(text).toContain('- Bei diesem Folgeantrag ging es um Entschädigung');
		expect(text).toContain('- Bei diesem Traktandum ging es um Entschädigung');
	});

	it('nennt am Rückkommen das Rückkommen', () => {
		expect(mit(true)).toContain('- Bei diesem Rückkommen ging es um Entschädigung');
	});
});
