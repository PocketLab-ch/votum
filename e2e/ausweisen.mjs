/**
 * Bestätigt die angemeldete Verwaltung mit ihrem Kennwort (Entscheid 0103).
 *
 * Was Zugang zu einem Konto gibt, verlangt eine Bestätigung aus den letzten 15
 * Minuten. Ein Durchstich, der Konten anlegt oder ändert, ruft das nach der
 * Anmeldung einmal auf. Den Weg durch die Maske geht `konten.mjs`.
 *
 * `kontext` ist alles mit einem `request`, der die Kekse der Seite trägt.
 */
export async function ausweisen(kontext, ziel, kennwort) {
	const antwort = await kontext.request.post(`${ziel}/betreiber/benutzer?/ausweisen`, {
		form: { eigenes: kennwort },
		headers: { origin: ziel },
		failOnStatusCode: false
	});
	if (!/Sie können Konten jetzt/.test(await antwort.text())) {
		throw new Error(`Die Bestätigung mit dem Kennwort gelang nicht (HTTP ${antwort.status()})`);
	}
}
