/**
 * Dateien entfernen, auf die nichts mehr zeigt.
 *
 * **Nach der Transaktion, nie darin**: Eine Datei kommt nicht zurück, wenn die
 * Transaktion scheitert. Und **über die Verwendungsprüfung**, wie beim Löschen
 * nach Frist (`aufbewahrung.ts`): Derselbe Inhalt liegt nur einmal in der Ablage,
 * und erst `pruefsumme_verwendet` sieht über alle Betreiber, ob ihn noch jemand
 * braucht.
 *
 * Hingenommen, wie dort: Legt jemand genau zwischen Prüfung und Entfernen denselben
 * Inhalt neu ab, fehlt ihm die Datei. Das setzt byteweise gleiche Dateien in
 * denselben Millisekunden voraus.
 *
 * Ein Fehler wird gemeldet und nicht geworfen. Die Handlung ist schon
 * festgeschrieben; zurück bleibt im schlimmsten Fall eine Datei ohne Verweis, die
 * über die Anwendung niemand mehr abrufen kann.
 */
import { sql } from './db';
import { entferneDatei } from './dateien';

export async function entferneWaisen(pruefsummen: readonly string[]): Promise<void> {
	for (const pruefsumme of new Set(pruefsummen)) {
		try {
			const [v] = await sql<{ verwendet: boolean }[]>`
				SELECT pruefsumme_verwendet(${pruefsumme}) AS verwendet
			`;
			if (!v.verwendet) await entferneDatei(pruefsumme);
		} catch (fehler) {
			console.error(
				`[ablage] Datei ohne Verweis nicht entfernt (${pruefsumme}):`,
				fehler instanceof Error ? fehler.message : String(fehler)
			);
		}
	}
}
