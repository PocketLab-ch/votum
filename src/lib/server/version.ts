import { VOTUM_VERSION } from '$app/env/private';
import { versionAusUmgebung } from '#lib/domain/version.js';

/**
 * Die Version des laufenden Abbilds (Entscheid 0053): `VOTUM_VERSION`, beim
 * Bau aus dem Abbild-Tag gesetzt (`Dockerfile`, `scripts/abbild-bauen.sh`).
 * Im Entwicklungsstapel fehlt sie, dann `null`.
 */
export function anwendungsversion(): string | null {
	return versionAusUmgebung(VOTUM_VERSION);
}
