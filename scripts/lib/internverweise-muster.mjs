/**
 * Die festen Muster von `scripts/check-internverweise.mjs`, ohne Lauf über einen Baum.
 *
 * **Warum eine eigene Datei** (S6-10, 02.12.2026): Der Wächter läuft beim Laden. Damit der Test jeden Zweig der Muster
 * mit einer eigenen Probe belegen kann (`tests/waechter/zweige.ts`), muss er sie lesen können, ohne den Wächter zu fahren.
 * Die interne Doku bleibt im Wächter: Sie folgt aus der `.gitattributes` der geprüften Wurzel.
 */

/** Verweise auf Papiere, die ausserhalb des Hauses niemand öffnen kann. */
export const MUSTER_FEST = {
	auftraege: /\.auftraege\b/g,
	pruefberichte: /pruefung\/(?:berichte|zu-pruefen)/g,
	quellen: /`quellen(?=[`/])|\bquellen,? Frage\b|(?<!\w)quellen\/(?:themen|pruefung|volltexte|_tools)|\b[Qq]uellen-Repo\b|\bRepo(?:s|sitory)? quellen\b|«quellen»|\bserver-infrastruktur\b/g
};

/** Wendungen, mit denen ein Entscheid eine Gemeinschaft oder den Betrieb beschreibt. */
export const ENTSCHEID = [
	{
		// Nicht die Frist des Gesetzes: «am Tag nach der ersten Versammlung», «… (Art. 712p)».
		was: 'eine bestimmte Versammlung',
		muster: /(?<!\b(?:Tag|Frist|Ablauf) )\b(?:(?:vor|nach) (?:der|dem)|bis zu[rm]|vor (?:die|den)) erste[n]? (?:echten )?(?:Versammlung|Gemeinschaft|Abend|Sitzung)\b(?! \((?:Art|Rz)\.)/i
	},
	{ was: 'eine bestimmte Gemeinschaft', muster: /voraussichtlich ersten? Gemeinschaft|(?:Reglement|Beschluss|Halle) der (?:ersten Gemeinschaft|(?:Einstell)?Halle)\b|\bHalle aus dem Anlass\b|\bersten? echten? (?:Versammlung|Gemeinschaft)\b/i },
	{ was: 'eine Zählung oder ein Zustand am Betrieb', muster: /\b(?:auf|am|im) (?:dem )?Prod\b(?!-Ausrollen)|\bProd-(?:Host|Datenbank|Bestand|System)|\b(?:gemessen|gezählt|abgefragt) am Betrieb\b|\bam Betrieb (?:gemessen|gezählt|abgefragt)\b/i }
];

/**
 * Wie der Wächter eine Wendung sucht: über Zeilenumbrüche hinweg und ohne Gross- und Kleinschreibung.
 * @param {RegExp} muster
 */
export const breit = (muster) => new RegExp(muster.source.replaceAll(' ', '\\s+'), 'gi');
