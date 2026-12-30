/**
 * Wechselt die Person hinter einer Eigentümerzeile, gilt ihre Anmeldung nicht weiter.
 *
 * `party.authentik_subject` sagt, wer sich für die Zeile anmelden darf. Die Zeile
 * selbst lässt sich ändern: von Hand, über die Personenklammer, an einer
 * gemeinschaftlichen Zeile und durch die Übernahme. Auf jedem dieser Wege fällt
 * die Kennung mit, und der Verlauf nennt den Grund.
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { erstelleGemeinschaft } from '#lib/server/gemeinschaften.js';
import {
	bearbeiteEigentuemer,
	erstelleEigentuemer,
	erstelleGemeinschaftlicheZeile
} from '#lib/server/eigentuemer.js';
import {
	entferneMitberechtigten,
	holeMitberechtigte,
	nimmMitberechtigtenAuf,
	setzeVertretung
} from '#lib/server/mitberechtigte.js';
import { aenderePerson, erstellePerson, verknuepfePartei } from '#lib/server/personen.js';
import { fuehreUebernahmeAus, vorschau } from '#lib/server/uebernahme.js';
import { admin, pruefbenutzer, pruefbetreiber, verbindungenSchliessen } from './helfer';

let betreiber: string;
let benutzer: string;
let stweg: string;

const wer = () => ({ operatorId: betreiber, userId: benutzer, label: 'Prüflauf' });

async function gemeinschaft(name: string): Promise<string> {
	const g = await erstelleGemeinschaft(wer(), {
		name,
		quotaDenominator: 1000,
		headCountMode: 'per_owner',
		parkingCountsAsHead: false,
		parentStwegId: null
	});
	return g.id;
}

async function mitKennung(parteiId: string): Promise<string> {
	const kennung = randomUUID();
	await admin`UPDATE party SET authentik_subject = ${kennung} WHERE id = ${parteiId}`;
	return kennung;
}

async function kennungVon(parteiId: string): Promise<string | null> {
	const [z] = await admin<{ authentik_subject: string | null }[]>`
		SELECT authentik_subject FROM party WHERE id = ${parteiId}
	`;
	return z.authentik_subject;
}

async function gruende(parteiId: string): Promise<string[]> {
	const zeilen = await admin<{ grund: string }[]>`
		SELECT detail->>'grund' AS grund FROM audit_entry
		WHERE subject_id = ${parteiId} AND event_type = 'party.login.removed' ORDER BY id
	`;
	return zeilen.map((z) => z.grund);
}

const einzeln = (displayName: string) => ({
	stwegId: stweg,
	kind: 'natural' as const,
	displayName,
	isCommunity: false,
	representativeName: null
});

beforeAll(async () => {
	betreiber = await pruefbetreiber('Kennung der Partei');
	benutzer = await pruefbenutzer(betreiber, 'kennungsleitung');
	stweg = await gemeinschaft('Kennungsweg 1');
});

afterAll(verbindungenSchliessen);

describe('Die Eigentümerzeile von Hand', () => {
	it('verliert die Kennung mit einem anderen Namen', async () => {
		const p = await erstelleEigentuemer(wer(), einzeln('Mira Beispiel'));
		await mitKennung(p.id);
		await bearbeiteEigentuemer(wer(), p.id, einzeln('Nils Muster'));
		expect(await kennungVon(p.id)).toBeNull();
		expect(await gruende(p.id)).toEqual(['name']);
	});

	it('behält sie, wenn nur Adresse oder Telefon ändern', async () => {
		const p = await erstelleEigentuemer(wer(), einzeln('Olga Beispiel'));
		const kennung = await mitKennung(p.id);
		await bearbeiteEigentuemer(wer(), p.id, {
			...einzeln('Olga Beispiel'),
			email: 'olga.e2e@example.ch',
			address: 'Nirgendweg 3'
		});
		expect(await kennungVon(p.id)).toBe(kennung);
		expect(await gruende(p.id)).toEqual([]);
	});

	it('verliert sie, wenn eine andere Person dahintersteht oder die Person anders heisst', async () => {
		const p = await erstelleEigentuemer(wer(), einzeln('Pia Beispiel'));
		const kennung = await mitKennung(p.id);
		const pia = await erstellePerson(wer(), { name: 'Pia Beispiel' });
		const quirin = await erstellePerson(wer(), { name: 'Quirin Muster' });
		const fremd = await erstelleEigentuemer(wer(), einzeln('Xenia Beispiel'));
		await mitKennung(fremd.id);
		const xenia = await erstellePerson(wer(), { name: 'xenia  beispiel' });
		const gleich = await erstelleEigentuemer(wer(), { ...einzeln('Xenia Beispiel'), stwegId: await gemeinschaft('Kennungsweg 2') });
		const bleibt = await mitKennung(gleich.id);
		await verknuepfePartei(wer(), gleich.id, xenia.id);
		expect(await kennungVon(gleich.id)).toBe(bleibt); // dieselbe Person, anders geschrieben
		const yann = await erstellePerson(wer(), { name: 'Yann Muster' });
		await verknuepfePartei(wer(), fremd.id, yann.id);
		expect(await kennungVon(fremd.id)).toBeNull(); // ein anderer Name ist schon beim ersten Mal jemand anderes
		await verknuepfePartei(wer(), p.id, pia.id);
		expect(await kennungVon(p.id)).toBe(kennung); // die erste Zuordnung wechselt niemanden
		await verknuepfePartei(wer(), p.id, quirin.id);
		expect(await kennungVon(p.id)).toBeNull();

		await verknuepfePartei(wer(), p.id, pia.id);
		await mitKennung(p.id);
		await aenderePerson(wer(), pia.id, { name: 'Rosa Muster' });
		expect(await kennungVon(p.id)).toBeNull();
	});
});

describe('Die gemeinschaftliche Zeile', () => {
	async function huelle(name: string) {
		const h = await erstelleGemeinschaftlicheZeile(wer(), {
			stwegId: stweg,
			kind: 'natural',
			bezeichnung: name,
			personen: ['Sara', 'Tim', 'Uma'].map((v) => ({ name: `${v} ${name}`, email: null, adresse: null })),
			vertreterIndex: 0
		});
		const mitglieder = await holeMitberechtigte(betreiber, h.huelle);
		const id = (vorname: string) =>
			mitglieder.find((m) => m.displayName.startsWith(vorname))!.partyId;
		return { id: h.huelle, sara: id('Sara'), tim: id('Tim'), uma: id('Uma') };
	}

	it('verliert die Kennung, wenn eine andere Person die Stimme ausübt oder niemand mehr', async () => {
		const h = await huelle('Vertretung');
		await mitKennung(h.id);
		await setzeVertretung(wer(), h.id, h.tim);
		expect(await kennungVon(h.id)).toBeNull();
		await mitKennung(h.id);
		await setzeVertretung(wer(), h.id, null);
		expect(await kennungVon(h.id)).toBeNull();
		expect(await gruende(h.id)).toEqual(['vertretung', 'vertretung']);
	});

	it('verliert sie, wenn eine mitberechtigte Person wegfällt', async () => {
		const h = await huelle('Weggang');
		await mitKennung(h.id);
		await entferneMitberechtigten(wer(), h.id, h.uma);
		expect(await kennungVon(h.id)).toBeNull();
		expect(await gruende(h.id)).toEqual(['mitberechtigung']);
	});

	it('verliert sie, wenn hinter der Zeile einer mitberechtigten Person jemand anderes steht', async () => {
		const h = await huelle('Mitglied');
		await mitKennung(h.id);
		await bearbeiteEigentuemer(wer(), h.sara, einzeln('Zoe Muster'));
		expect(await kennungVon(h.id)).toBeNull();
		expect(await gruende(h.id)).toEqual(['mitberechtigung']);
	});
});

describe('Die Übernahme', () => {
	const KOPF = 'voter_ref;display_name;person_authentik';

	async function eingespielt(name: string) {
		const g = await gemeinschaft(name);
		const kennung = randomUUID();
		await fuehreUebernahmeAus(wer(), g, `${KOPF}\nK1;Vera Beispiel;${kennung}\n`, '2026-01-01');
		const [{ id }] = await admin<{ id: string }[]>`SELECT id FROM party WHERE stweg_id = ${g}`;
		return { g, id, kennung };
	}

	it('entfernt die Kennung, wenn die Quelle die Spalte führt und leer lässt', async () => {
		const { g, id, kennung } = await eingespielt('Quelle leer');
		const datei = `${KOPF}\nK1;Vera Beispiel;\n`;
		const plan = await vorschau(betreiber, g, datei, '2026-01-01');
		expect(plan.eigentuemer[0].vorgang).toBe('geaendert');
		expect(plan.eigentuemer[0].aenderungen?.authentikSubject).toEqual({ vorher: kennung, nachher: null });
		await fuehreUebernahmeAus(wer(), g, datei, '2026-01-01');
		expect(await kennungVon(id)).toBeNull();
		expect(await gruende(id)).toEqual(['uebernahme']);
	});

	it('lässt sie stehen, wenn die Datei die Spalte nicht führt und dieselbe Person nennt', async () => {
		const { g, id, kennung } = await eingespielt('Quelle ohne Spalte');
		const datei = 'voter_ref;display_name;ownership_type\nK1;Vera Beispiel;alleineigentum\n';
		expect((await vorschau(betreiber, g, datei, '2026-01-01')).eigentuemer[0].vorgang).toBe('unveraendert');
		await fuehreUebernahmeAus(wer(), g, datei, '2026-01-01');
		expect(await kennungVon(id)).toBe(kennung);
	});

	it('entfernt sie auch an der gemeinschaftlichen Zeile, an der die Person mitberechtigt ist', async () => {
		const { g, id } = await eingespielt('Quelle Mitglied');
		const h = await erstelleEigentuemer(wer(), {
			...einzeln('Vera und Will Beispiel'),
			stwegId: g,
			isCommunity: true,
			representativeName: 'Vera Beispiel'
		});
		await nimmMitberechtigtenAuf(wer(), h.id, id);
		await mitKennung(h.id);
		const neue = randomUUID();
		await fuehreUebernahmeAus(wer(), g, `${KOPF}\nK1;Walter Muster;${neue}\n`, '2026-01-01');
		expect(await kennungVon(id)).toBe(neue);
		expect(await kennungVon(h.id)).toBeNull();

		// Nennt die Datei die gemeinschaftliche Zeile samt Kennung, gilt die Datei.
		await admin`UPDATE party SET import_ref = 'H1' WHERE id = ${h.id}`;
		const derHuelle = await mitKennung(h.id);
		const kopf = 'voter_ref;display_name;person_names;ownership_type;legal_representatives;person_authentik';
		await fuehreUebernahmeAus(
			wer(),
			g,
			`${kopf}\nH1;Vera und Will Beispiel;;miteigentum;Vera Beispiel;${derHuelle}\n` +
				'K1;Zita Muster;;alleineigentum;;\n',
			'2026-01-01'
		);
		expect(await kennungVon(id)).toBeNull();
		expect(await kennungVon(h.id)).toBe(derHuelle);
	});

	it('entfernt sie auch ohne die Spalte, wenn die Zeile jemand anderen nennt', async () => {
		const { g, id, kennung } = await eingespielt('Quelle anderer Name');
		const datei = 'voter_ref;display_name;ownership_type\nK1;Walter Muster;alleineigentum\n';
		const plan = await vorschau(betreiber, g, datei, '2026-01-01');
		expect(plan.eigentuemer[0].aenderungen?.authentikSubject).toEqual({ vorher: kennung, nachher: null });
		await fuehreUebernahmeAus(wer(), g, datei, '2026-01-01');
		expect(await kennungVon(id)).toBeNull();
	});
});
