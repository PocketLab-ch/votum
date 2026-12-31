import { describe, expect, it } from 'vitest';
import { formularInFrist, paketAnnehmen, reihe } from '#lib/server/reihe.js';
import { RUMPF_HOECHSTENS, ueberDerRumpfgrenze } from '#lib/server/rumpfgrenze.js';

describe('Eine Reihe', () => {
	it('lässt höchstens zwei zugleich laufen, alle der Reihe nach, auch nach einem Fehler', async () => {
		const anstellen = reihe(2);
		let laufend = 0;
		let spitze = 0;
		const folge: number[] = [];
		const ergebnisse = await Promise.allSettled(
			Array.from({ length: 9 }, (_, i) =>
				anstellen(async () => {
					spitze = Math.max(spitze, ++laufend);
					folge.push(i);
					await new Promise((weiter) => setTimeout(weiter, 2));
					laufend--;
					if (i % 3 === 0) throw new Error('eine Absage');
					return i;
				})
			)
		);
		expect(spitze).toBe(2);
		expect(folge).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
		expect(ergebnisse.filter((e) => e.status === 'rejected')).toHaveLength(3);
		expect(await anstellen(async () => 'frei')).toBe('frei');
	});
});

describe('Wer zu lange wartet', () => {
	it('bekommt eine Absage und verliert den Platz in der Reihe, die übrigen nicht', async () => {
		const anstellen = reihe(1, 15);
		let fertig = () => {};
		const erster = anstellen(() => new Promise<void>((weiter) => (fertig = weiter)));
		await expect(anstellen(async () => 'nie')).rejects.toThrow();
		const dritter = anstellen(async () => 'dran');
		fertig();
		await erster;
		expect(await dritter).toBe('dran');
	});
});

describe('Ein Paket annehmen', () => {
	it('lässt einem Konto einen Platz, dem nächsten den anderen', async () => {
		const folge: string[] = [];
		const vorgang = (konto: string, name: string) =>
			paketAnnehmen(konto, async () => {
				folge.push(`${name} an`);
				await new Promise((weiter) => setTimeout(weiter, 5));
				folge.push(`${name} ab`);
			});
		await Promise.all([vorgang('a', 'a1'), vorgang('a', 'a2'), vorgang('b', 'b1')]);
		expect(folge.slice(0, 2)).toEqual(['a1 an', 'b1 an']);
		expect(folge.indexOf('a2 an')).toBeGreaterThan(folge.indexOf('a1 ab'));
	});

	it('gibt den Platz frei, wenn das Hochladen nicht vorankommt', async () => {
		const haengt = new Request('http://votum.test/pruefen', {
			method: 'POST',
			headers: { 'content-type': 'multipart/form-data; boundary=x' },
			body: new ReadableStream({}),
			duplex: 'half'
		} as RequestInit);
		await expect(formularInFrist(haengt, 20)).rejects.toMatchObject({ status: 503 });
	});
});

describe('Der Rumpf einer angemeldeten Anfrage', () => {
	const anfrage = (laenge?: number) =>
		new Request('http://votum.test/', {
			method: 'POST',
			body: 'x',
			headers: laenge === undefined ? {} : { 'content-length': String(laenge) }
		});

	it('ist auf 52 MB begrenzt, nur die Paketseiten nehmen mehr', () => {
		expect(ueberDerRumpfgrenze(anfrage(RUMPF_HOECHSTENS), '/betreiber')).toBe(false);
		expect(ueberDerRumpfgrenze(anfrage(RUMPF_HOECHSTENS + 1), '/betreiber')).toBe(true);
		expect(ueberDerRumpfgrenze(anfrage(RUMPF_HOECHSTENS + 1), null)).toBe(true);
		expect(ueberDerRumpfgrenze(anfrage(RUMPF_HOECHSTENS + 1), '/pruefen')).toBe(false);
		expect(ueberDerRumpfgrenze(anfrage(), '/betreiber')).toBe(true);
		expect(ueberDerRumpfgrenze(new Request('http://votum.test/'), '/betreiber')).toBe(false);
	});
});
