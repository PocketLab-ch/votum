/**
 * Wo in einem Text geklammerte Stücke stehen: von jeder öffnenden Klammer bis zur
 * nächsten schliessenden, ohne Schachtelung.
 *
 * Mit `indexOf` statt mit einem Ausdruck wie `/\[[^\]]*\]/g`: Der beginnt bei
 * jeder Klammer von vorn, wenn die schliessende fehlt, und braucht bei langen
 * Texten im Quadrat der Länge Zeit.
 */
export function klammerstuecke(text: string, auf: string, zu: string): { von: number; bis: number }[] {
	const stuecke: { von: number; bis: number }[] = [];
	let ab = 0;
	for (;;) {
		const von = text.indexOf(auf, ab);
		if (von < 0) return stuecke;
		const ende = text.indexOf(zu, von + 1);
		if (ende < 0) return stuecke;
		stuecke.push({ von, bis: ende + 1 });
		ab = ende + 1;
	}
}
