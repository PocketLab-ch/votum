import type postgres from 'postgres';

/**
 * Nacheinander statt zugleich: wer in dieser Transaktion etwas an den Konten
 * eines Betreibers ändert, das von den **übrigen** Konten abhängt.
 *
 * Zwei solche Zusagen gibt es: Ein Verwaltungskonto bleibt immer in Dienst, und
 * ein Name aus Authentik gehört noch keinem anderen Konto. Beide zählen fremde
 * Zeilen, und eine Zeilensperre hält nur die eigene. Die Sperre kommt deshalb
 * vor dem ersten Lesen und gilt bis zum Ende der Transaktion.
 */
export async function sperreKonten(tx: postgres.TransactionSql, operatorId: string): Promise<void> {
	await tx`SELECT pg_advisory_xact_lock(hashtext('konten.betreiber'), hashtext(${operatorId}))`;
}
