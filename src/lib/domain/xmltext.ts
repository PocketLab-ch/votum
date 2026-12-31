/**
 * Text für die XML-Teile der Dokumente (Word, OpenDocument, Excel).
 *
 * XML 1.0 kennt ausser Tabulator, Zeilenvorschub und Wagenrücklauf kein
 * Steuerzeichen, auch nicht maskiert; ebenso wenig einzelne Ersatzzeichen und
 * U+FFFE/U+FFFF. Eine Datei damit öffnet kein Leseprogramm, deshalb fallen sie
 * weg. Eingefügter Text kann sie tragen.
 */
// eslint-disable-next-line no-control-regex
const NICHT_IN_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|\p{Surrogate}/gu;

export function xml(text: string): string {
	return text
		.replace(NICHT_IN_XML, '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}
