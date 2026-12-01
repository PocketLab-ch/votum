/**
 * Ein Wert aus dem Namen eines Zertifikats, ohne die Maskierung des Formats.
 *
 * **Der Anlass** (Durchstich Ersatzdienst 13.11.2026): `X509Certificate.subject` liefert die
 * Werte maskiert wie RFC 4514, ein Komma als `\,`. DigiCert stand deshalb als «DigiCert\, Inc.»
 * auf der Siegelseite, in der Bemerkung und im Verlauf. Aufgelöst werden `\` vor einem Zeichen
 * und vor zwei Hexziffern (RFC 4514, Abschnitt 2.4); ein einzelner Rückstrich am Ende bleibt.
 */
export function dnWertLesbar(wert: string): string {
	const bytes: number[] = [];
	const aus = new TextEncoder();
	for (let i = 0; i < wert.length; i++) {
		if (wert[i] === '\\' && i + 1 < wert.length) {
			const hex = wert.slice(i + 1, i + 3);
			if (/^[0-9a-fA-F]{2}$/.test(hex)) {
				bytes.push(parseInt(hex, 16));
				i += 2;
			} else {
				bytes.push(...aus.encode(wert[i + 1]));
				i += 1;
			}
		} else {
			bytes.push(...aus.encode(wert[i]));
		}
	}
	return new TextDecoder().decode(new Uint8Array(bytes));
}
