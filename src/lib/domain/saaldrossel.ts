/**
 * Die Bremse für Saalmeldungen je Absender (V2 des Pentests vor E5;
 * Produktentscheid 01.12.2026: zusätzlich zur Obergrenze je Versammlung eine
 * grosszügige Bremse je Absender).
 *
 * **Warum so hoch.** Im Saal sitzen alle hinter einer Adresse. Eine Meldung
 * schickt nur, wer seine Karte nicht dabeihat, und meist einmal; sechzig in zehn
 * Minuten erreicht ein voller Saal nicht, ein Skript in einer Sekunde. Ohne sie
 * füllt ein einziger Absender die Obergrenze von 500 (Migration 162), und danach
 * kommt niemand mehr durch.
 *
 * Rein gerechnet: Die Zeiten hält die Datenhaltung (`server/saaleinstieg.ts`).
 */
export const SAALMELDUNGEN_JE_ABSENDER = 60;
export const SAALFENSTER_MS = 10 * 60 * 1000;

/** Die Meldungen, die noch zählen: innerhalb des Fensters, die Uhr kann auch zurückspringen. */
export function imSaalfenster(zeiten: readonly number[], jetzt: number): number[] {
	return zeiten.filter((z) => Math.abs(jetzt - z) < SAALFENSTER_MS);
}

/** Ob von diesem Absender noch eine Meldung angenommen wird. */
export function saalmeldungFrei(zeiten: readonly number[], jetzt: number): boolean {
	return imSaalfenster(zeiten, jetzt).length < SAALMELDUNGEN_JE_ABSENDER;
}

/**
 * Wonach die Bremse einen Absender zählt (S6-2, 02.12.2026).
 *
 * **Warum nicht die volle Adresse.** Über IPv6 bekommt ein Anschluss ein ganzes
 * Netz (/64), und wer will, wechselt darin die Adresse je Meldung; die Bremse
 * griffe dann nie, und es bliebe nur die Obergrenze der Versammlung. Gezählt
 * wird deshalb nach den ersten 64 Bit. IPv4 bleibt die volle Adresse, auch in
 * der Form `::ffff:a.b.c.d`, die Node für IPv4 über einen IPv6-Sockel meldet.
 * Eine Zone (`%eth0`) zählt nicht mit. Was sich nicht als Adresse lesen lässt,
 * zählt so, wie es kommt: Die Bremse soll an einer fremden Schreibweise nicht
 * aussetzen, sie bremst dann eben nach dem ganzen Text.
 */
export function saalabsender(adresse: string): string {
	const a = adresse.trim().toLowerCase().replace(/%.*$/, '');
	if (!a.includes(':')) return a;
	const g = ipv6Gruppen(a);
	if (!g) return a;
	if (g.slice(0, 5).every((x) => x === '0') && g[5] === 'ffff') {
		const [h, l] = [parseInt(g[6], 16), parseInt(g[7], 16)];
		return [h >> 8, h & 255, l >> 8, l & 255].join('.');
	}
	return `${g.slice(0, 4).join(':')}::/64`;
}

/** Die acht Gruppen einer IPv6-Adresse, ohne führende Nullen; `null`, wenn es keine ist. */
function ipv6Gruppen(a: string): string[] | null {
	let text = a;
	const v4 = /(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text);
	if (v4) {
		const b = v4.slice(1).map(Number);
		if (b.some((x) => x > 255)) return null;
		text = `${text.slice(0, v4.index)}${((b[0] << 8) | b[1]).toString(16)}:${((b[2] << 8) | b[3]).toString(16)}`;
	}
	const teile = text.split('::');
	if (teile.length > 2) return null;
	const vorn = teile[0] === '' ? [] : teile[0].split(':');
	const hinten = teile.length === 2 && teile[1] !== '' ? teile[1].split(':') : [];
	const fehlt = 8 - vorn.length - hinten.length;
	if (teile.length === 2 ? fehlt < 1 : fehlt !== 0) return null;
	const alle = [...vorn, ...Array(teile.length === 2 ? fehlt : 0).fill('0'), ...hinten];
	if (!alle.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
	return alle.map((g) => parseInt(g, 16).toString(16));
}
