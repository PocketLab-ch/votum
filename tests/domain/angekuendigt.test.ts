import { describe, expect, it } from 'vitest';
import {
	angekuendigtBleibt,
	dazugekommenInWorten,
	NACH_FREIGABE_HINWEIS,
	nachFreigabeDazugekommen
} from '../../src/lib/domain/angekuendigt';

describe('Was nach der Freigabe dazukam', () => {
	const liste = [
		{ id: 'a', nummerFest: '1' },
		{ id: 'b', nummerFest: null },
		{ id: 'c', nummerFest: null, spontan: true }
	];

	it('ist, was keine Nummer aus der Einladung trägt und nicht im Saal entstand', () => {
		expect([...nachFreigabeDazugekommen('laufend', liste)]).toEqual(['b']);
		expect([...nachFreigabeDazugekommen('freigegeben', liste)]).toEqual(['b']);
	});

	it('gibt es im Entwurf nicht, und nicht ohne jede feste Nummer', () => {
		expect(nachFreigabeDazugekommen('entwurf', liste).size).toBe(0);
		expect(nachFreigabeDazugekommen('laufend', [{ id: 'x' }, { id: 'y' }]).size).toBe(0);
	});
});

describe('Der Hinweis an die Sitzungsleitung', () => {
	it('nennt beide Ausnahmen und lässt den Entscheid bei ihr', () => {
		expect(NACH_FREIGABE_HINWEIS).toMatch(/Reglement/);
		expect(NACH_FREIGABE_HINWEIS).toMatch(/Universalversammlung/);
		expect(NACH_FREIGABE_HINWEIS).toMatch(/der Entscheid liegt bei Ihnen/);
	});
});

describe('Die Absage am gemeinsamen Abend', () => {
	it('nennt die Häuser und den Weg am Abend', () => {
		const f = angekuendigtBleibt('entfernen', ['Haus 1', 'Haus 2', 'Haus 3']);
		expect(f.kennung).toBe('schon_angekuendigt');
		expect(f.message).toContain('«Haus 1», «Haus 2» und «Haus 3»');
		expect(f.message).toMatch(/entscheidet die Versammlung/);
		expect(f.message).toMatch(/Einladungsfrist noch reicht/);
	});
});

describe('Der Zusatz zur Meldung', () => {
	it('steht nur, wenn ein Haus schon eingeladen ist', () => {
		expect(dazugekommenInWorten([])).toBe('');
		expect(dazugekommenInWorten(['Haus 1'])).toMatch(/^ Die Einladung von «Haus 1» ist/);
		expect(dazugekommenInWorten(['Haus 1', 'Haus 2'])).toMatch(/^ Die Einladungen von «Haus 1» und «Haus 2» sind/);
	});
});
