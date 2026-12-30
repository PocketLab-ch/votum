import type { Nachzug } from '#lib/nachziehen.js';

/** Im Takt des Browsers: Sofort nachgezogen, liefe eine Störung als Schleife ohne Pause. */
const WARTE_MS = 3_000;

/** So lange darf ein Nachzug dauern, bevor er als gescheitert gilt; wie `ZUGFRIST_MS` in `neuladen.ts`. */
const FRIST_MS = 15_000;

/**
 * Zieht nach, wenn der Server den Strom endgültig abweist.
 *
 * **Der Anlass** (29.12.2026). Seit der Herzschlag die Anmeldung nachprüft,
 * schliesst der Server den Strom, sobald sie endet. Der Browser verbindet neu,
 * landet bei der Anmeldeseite statt bei einem Strom, und `EventSource` gibt
 * auf. Ohne diesen Baustein stand die Seite dann mit den letzten Zahlen still,
 * auch wenn sich im Nachbarreiter längst jemand neu angemeldet hat. Der Nachzug
 * holt den Load: Der führt zur Anmeldung, oder er bringt frische Daten, und mit
 * ihnen baut die Seite den Strom neu auf.
 *
 * Bei einem Netzunterbruch bleibt die Quelle in `CONNECTING` und versucht es
 * selbst weiter; dann geschieht hier nichts. `CLOSED` heisst aber auch jede
 * andere Antwort als 200, etwa ein 502 beim Neustart. Deshalb wird wiederholt,
 * bis ein Nachzug geglückt ist: Er kann auch übersprungen werden, solange
 * gerade ein Formular offen ist (`nichtWaehrend`).
 *
 * **`nach` braucht den Vorflug** (`nachziehen({ vorflug: true })`). Ohne ihn
 * ersetzte ein Nachzug beim Neustart die Seite durch die Fehlerseite des Proxys,
 * samt ungesicherter Eingabe.
 *
 * `/p` hat denselben Weg in eigener Fassung, mit Marke, weil dort der Code
 * abläuft und die Seite selbst zur Eingabe wechselt.
 *
 * @returns Räumt ab; gehört in die Aufräumfunktion des Effekts.
 */
export function beiAbweisung(quelle: EventSource, nach: Pick<Nachzug, 'jetzt'>): () => void {
	let uhr: ReturnType<typeof setTimeout> | undefined;
	let zu = false;
	const stelle = () => {
		if (zu || uhr !== undefined) return;
		uhr = setTimeout(async () => {
			let frist: ReturnType<typeof setTimeout> | undefined;
			const zuLange = new Promise<'gescheitert'>((r) => (frist = setTimeout(() => r('gescheitert'), FRIST_MS)));
			const ausgang = await Promise.race([nach.jetzt(), zuLange]).catch(() => 'gescheitert' as const);
			clearTimeout(frist);
			uhr = undefined;
			if (ausgang !== 'geglueckt') stelle();
		}, WARTE_MS);
	};
	const abgewiesen = () => {
		// `2` ist `EventSource.CLOSED`; die Konstante gibt es nur im Browser.
		if (quelle.readyState === 2) stelle();
	};
	quelle.addEventListener('error', abgewiesen);
	return () => {
		zu = true;
		clearTimeout(uhr);
		quelle.removeEventListener('error', abgewiesen);
	};
}
