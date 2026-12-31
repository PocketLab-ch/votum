/**
 * Wie gross die Dateien einer Versammlung und ihr Abschlusspaket sein dürfen.
 *
 * Produktentscheid 30.12.2026 (Entscheid 0097): 90 MB für alle Dateien, davon
 * höchstens 75 für Unterlagen; die Prüfseite liest Pakete bis 100 MB.
 *
 * **Die drei Zahlen gehören zusammen.** Zwischen 90 und 100 MB liegt, was Votum
 * selbst dazulegt: Verlauf, Auswertung, Stimmnachweise. Und zwischen 75 und 90 MB
 * liegt, was am Einlass noch Platz hat: Unterlagen lassen sich nach der Freigabe
 * nicht mehr entfernen. Wer eine Zahl ändert, prüft `BODY_SIZE_LIMIT` in
 * `compose.prod.yml` mit (`tests/domain/anfragegrenze.test.ts`).
 */
const MB = 1024 * 1024;

export const UNTERLAGEN_HOECHSTENS = 75 * MB;
export const DATEIEN_ZUSAMMEN_HOECHSTENS = 90 * MB;
export const PAKET_HOECHSTGROESSE = 100 * MB;

/** Ein Paket führt höchstens 1000 Bestandteile (`archivaufbau.ts`); die Hälfte ist für Dateien. */
export const DATEIZAHL_HOECHSTENS = 500;
