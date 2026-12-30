import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { beiAbweisung } from '#lib/stromabweisung.js';
import type { Zugausgang } from '#lib/nachziehen.js';

/** Eine Quelle, deren Zustand die Prüfung stellt; `0` verbindet, `2` hat aufgegeben. */
function quelle(readyState: number) {
	return Object.assign(new EventTarget(), { readyState }) as unknown as EventSource & { readyState: number };
}
const stoerung = (q: EventSource) => q.dispatchEvent(new Event('error'));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it('zieht drei Sekunden nach der Abweisung nach, einmal, wenn es glückt', async () => {
	const jetzt = vi.fn(async (): Promise<Zugausgang> => 'geglueckt');
	const q = quelle(2);
	beiAbweisung(q, { jetzt });
	stoerung(q);
	stoerung(q);
	await vi.advanceTimersByTimeAsync(2_900);
	expect(jetzt).not.toHaveBeenCalled();
	await vi.advanceTimersByTimeAsync(20_000);
	expect(jetzt).toHaveBeenCalledTimes(1);
});

it('lässt einen Netzunterbruch dem Browser', async () => {
	const jetzt = vi.fn(async (): Promise<Zugausgang> => 'geglueckt');
	const q = quelle(0);
	beiAbweisung(q, { jetzt });
	stoerung(q);
	await vi.advanceTimersByTimeAsync(20_000);
	expect(jetzt).not.toHaveBeenCalled();
});

it('wiederholt, solange der Nachzug übersprungen wird oder scheitert', async () => {
	const ausgaenge: Zugausgang[] = ['uebersprungen', 'gescheitert', 'geglueckt'];
	const jetzt = vi.fn(async () => ausgaenge.shift()!);
	const q = quelle(2);
	beiAbweisung(q, { jetzt });
	stoerung(q);
	await vi.advanceTimersByTimeAsync(30_000);
	expect(jetzt).toHaveBeenCalledTimes(3);
});

it('wiederholt, wenn ein Nachzug hängen bleibt', async () => {
	const jetzt = vi.fn((): Promise<Zugausgang> => new Promise(() => undefined));
	const q = quelle(2);
	beiAbweisung(q, { jetzt });
	stoerung(q);
	await vi.advanceTimersByTimeAsync(3_000 + 15_000 + 3_000);
	expect(jetzt).toHaveBeenCalledTimes(2);
});

it('ruht nach dem Aufräumen', async () => {
	const jetzt = vi.fn(async (): Promise<Zugausgang> => 'uebersprungen');
	const q = quelle(2);
	const weg = beiAbweisung(q, { jetzt });
	stoerung(q);
	weg();
	await vi.advanceTimersByTimeAsync(20_000);
	expect(jetzt).not.toHaveBeenCalled();
});
