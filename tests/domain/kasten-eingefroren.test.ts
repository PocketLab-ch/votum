/**
 * Schritt 8, Kriterium 2: Der Kasten «Reglement» jeder Fassung vor `KASTEN_GEGLIEDERT_AB` bleibt wortgleich.
 *
 * Die Prüfsummen in `kasten-eingefroren.fixture.json` sind am Stand `22487376` erzeugt, vor dem Umbau, mit
 * `scripts/kasten-eingefroren.ts` (aus dem Archiv dieses Stands, mit dem Skript und der Rechnung von heute). Je Fassung
 * über alle Knoten und die Lagen, die `kasten-eingefroren.rechnen.ts` nennt: ohne Regel, mit strengerer und milderer
 * Regel, mit Enthaltungsklausel, im Miteigentum und unter den Lesarten (Codeprüfung Block 2, M2). Ändert sich eine Summe, hat jemand eine ausgelieferte Fassung verändert: nicht die Summe
 * nachführen, sondern die Änderung zurücknehmen (AD-4, Entscheid 0079).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { alleFassungen } from '#lib/rules/index.js';
import { KASTEN_GEGLIEDERT_AB, ergebniskarte } from '#lib/domain/entscheidbaum.js';
import { kastenpruefsummen } from './kasten-eingefroren.rechnen';

const FEST: Record<string, string> = JSON.parse(
	readFileSync(new URL('./kasten-eingefroren.fixture.json', import.meta.url), 'utf8')
);

describe('Kasten «Reglement» der älteren Fassungen (Schritt 8, Kriterium 2)', () => {
	const aeltere = alleFassungen().filter((rw) => rw.fassung < KASTEN_GEGLIEDERT_AB);

	it('hält für jede ältere Fassung eine Prüfsumme fest, und keine für eine gegliederte', () => {
		expect(Object.keys(FEST).sort()).toEqual(aeltere.map((rw) => rw.fassung).sort());
	});

	// Je Fassung eine Probe: Über alle 86 zusammen lief die Rechnung über die 5 Sekunden des Kerns (zweiter Durchgang Block 2).
	for (const rw of aeltere) {
		it(`liefert in der Fassung ${rw.fassung} denselben Kasten wie vor dem Umbau`, () => {
			expect(kastenpruefsummen([rw])).toEqual({ [rw.fassung]: FEST[rw.fassung] });
		});
	}

	it('trägt in keiner älteren Fassung den gegliederten Kasten', () => {
		for (const rw of aeltere) {
			for (const k of rw.knoten) expect(ergebniskarte(rw, k).reglementskasten, `${rw.fassung} ${k.id}`).toBeUndefined();
		}
	});
});
