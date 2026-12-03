/**
 * Ob jeder Zweig eines Wächtermusters eine eigene Probe hat (S6-10, 02.12.2026).
 *
 * **Der Anlass.** Die Featureprüfung von Schritt 6 fand Muster, deren Zweige
 * («sobald», «frühestens», `volltexte`, «Einstellhalle») keine Probe trafen: Fiel
 * ein solcher Zweig weg, blieb jeder Test grün. Eine Liste von Beispielen allein
 * sagt das nicht, denn ein Beispiel kann über einen anderen Zweig treffen.
 *
 * **Wie.** Ein Zweig ist jede Alternative einer Gruppe mit mindestens zwei, auf
 * jeder Tiefe, auch in Vor- und Rückschau. Er gilt als geprüft, wenn mindestens
 * eine Probe ohne ihn anders ausfällt als mit ihm. Zusammen mit der Prüfung, dass
 * jede Probe ausfällt wie erwartet, wird damit ein Test rot, sobald ein Zweig
 * fehlt, und einer, sobald ein neuer Zweig ohne Probe dazukommt.
 *
 * Mehrere Muster werden als eines gelesen («trifft eines davon»), wie die Wächter
 * sie anwenden: Ein Zweig, den ein anderes Muster ohnehin abdeckt, gilt dann als
 * ungeprüft, weil sein Wegfall nichts änderte.
 */

/** Eine Alternative: ihr Text im Quelltext des Musters und was ohne sie bleibt. */
export type Zweig = { text: string; ohne: string };

/** Alle Zweige eines Musters, nach ihrem Quelltext. */
export function zweige(quelle: string): Zweig[] {
	type Gruppe = { anfang: number; striche: number[] };
	const stapel: Gruppe[] = [{ anfang: 0, striche: [] }];
	const funde: Zweig[] = [];
	const abschliessen = (g: Gruppe, ende: number) => {
		if (g.striche.length === 0) return;
		const grenzen = [g.anfang - 1, ...g.striche, ende];
		for (let k = 0; k + 1 < grenzen.length; k += 1) {
			const von = grenzen[k] + 1;
			const bis = grenzen[k + 1];
			// Mit dem Strich davor, beim ersten mit dem danach.
			const ohne = k === 0 ? quelle.slice(0, von) + quelle.slice(bis + 1) : quelle.slice(0, grenzen[k]) + quelle.slice(bis);
			funde.push({ text: quelle.slice(von, bis), ohne });
		}
	};
	for (let i = 0; i < quelle.length; i += 1) {
		const z = quelle[i];
		if (z === '\\') {
			i += 1;
		} else if (z === '[') {
			for (i += 1; i < quelle.length && quelle[i] !== ']'; i += 1) if (quelle[i] === '\\') i += 1;
		} else if (z === '(') {
			const kopf = /^\(\?(?::|=|!|<=|<!|<[A-Za-z_]\w*>)/.exec(quelle.slice(i));
			stapel.push({ anfang: i + (kopf ? kopf[0].length : 1), striche: [] });
		} else if (z === ')') {
			const g = stapel.pop();
			if (!g || stapel.length === 0) throw new Error(`zweige: Klammer ohne Gegenstück an ${i} in ${quelle}`);
			abschliessen(g, i);
		} else if (z === '|') {
			stapel[stapel.length - 1].striche.push(i);
		}
	}
	if (stapel.length !== 1) throw new Error(`zweige: offene Klammer in ${quelle}`);
	abschliessen(stapel[0], quelle.length);
	return funde;
}

const ohneG = (flags: string) => flags.replace('g', '');

/**
 * Die Zweige, deren Wegfall an keiner Probe etwas ändert, als «Muster k: Zweig».
 * `umformen` wendet an, was der Wächter vor dem Suchen mit dem Muster tut.
 */
export function ungepruefteZweige(
	muster: readonly RegExp[],
	proben: readonly string[],
	umformen: (r: RegExp) => RegExp = (r) => r
): string[] {
	const fertig = (r: RegExp) => {
		const u = umformen(r);
		return new RegExp(u.source, ohneG(u.flags));
	};
	const alle = muster.map(fertig);
	const trifft = (liste: RegExp[], probe: string) => liste.some((r) => r.test(probe));
	const offen: string[] = [];
	muster.forEach((m, k) => {
		for (const z of zweige(m.source)) {
			const ersatz = [...alle];
			ersatz[k] = fertig(new RegExp(z.ohne, m.flags));
			if (!proben.some((p) => trifft(alle, p) !== trifft(ersatz, p))) offen.push(`Muster ${k}: ${z.text}`);
		}
	});
	return offen;
}
