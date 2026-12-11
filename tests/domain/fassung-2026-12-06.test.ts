/**
 * Fassung 2026-12-06 (Block c1 der Kaskade `2026-11-19-votum-pendenzen-kaskade.md`): der sichere Weg ohne Zahlen neu,
 * «seine» eingetragene Partnerin, die Probe für eine Ablehnung und die Eile des Rats an `k-prozessfuehrung`, in
 * Anwendung, Handbuch und Website. Die Zahlen zu jedem weiteren Ergebnis prüft `zahlen-auch-gleich.test.ts`.
 * Fachfrage `quellen` `pruefung/berichte/2026-11-25-votum-c1-fachfrage-fach.md`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ABLEHNUNG,
	EILE,
	ERSETZUNGEN,
	OHNE_ZAHLEN,
	PARTNER_ANFANG,
	PARTNER_ANFANG_VORHER,
	PARTNER_ANWENDUNG,
	PARTNER_WEBSITE,
	WEITERES_ANDERS
} from '#lib/rules/quorum-2026-12-06.js';
import { OHNE_ZAHLEN as OHNE_ZAHLEN_VORHER, PARTNER_ANWENDUNG as PARTNER_ANWENDUNG_VORHER } from '#lib/rules/quorum-2026-12-02.js';
import { nachDieserFassung as nachDieserFassung_2026_12_16 } from '#lib/rules/quorum-2026-12-16.js';
import { PARTNER_WEBSITE as PARTNER_WEBSITE_VORHER } from '#lib/rules/quorum-2026-12-01.js';
import { ZETTEL_GEHEIM } from '#lib/server/pdf/stimmzettel.js';
import { ERSETZUNGEN as ERSETZUNGEN_2026_12_20 } from '#lib/rules/quorum-2026-12-20.js';

// Seit Schritt 8 (Fassung 2026-12-20, S8L-3) nennt der Hinweis zur Partnerin zweimal «an den Stimmen der Partnerin»;
// das Handbuch folgt der aktuellen Karte.
const nachSchritt8 = (t: string) => ERSETZUNGEN_2026_12_20.reduce((x, [alt, neu]) => x.split(alt).join(neu), t);

const NEU = holeRegelwerk('2026-12-06');
const VOR = holeRegelwerk('2026-12-05');
const ohneLeerraum = (t: string) => t.replace(/\n>[ \t]?/g, '\n').replace(/\s+/g, ' ');

function hinweiseVon(rw: Regelwerk, id: string): string {
	return (rw.knoten.find((k) => k.id === id)?.hinweise ?? []).join(' ');
}

describe('Fassung 2026-12-06', () => {
	it('ist in sich stimmig (aktuell ist seit c2 die Fassung 2026-12-07)', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toEqual([]);
	});

	it('ändert gegenüber der Vorfassung nur den Hinweis zur Partnerin und den Freigabevermerk', () => {
		const ersetzt: Regelwerk = JSON.parse(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(VOR)));
		const ohne = (rw: Regelwerk) => ({ ...rw, fassung: '', freigabevermerk: '' });
		expect(ohne(NEU)).toEqual(ohne(ersetzt));
		expect(ERSETZUNGEN).toHaveLength(1);
		expect(JSON.stringify(VOR).split(JSON.stringify(PARTNER_ANWENDUNG_VORHER).slice(1, -1)).length - 1).toBe(1);
		expect(NEU.freigabevermerk.startsWith(VOR.freigabevermerk)).toBe(true);
	});

	it('an k-prozessfuehrung die neuen Sätze, in der Vorfassung die alten', () => {
		const neu = hinweiseVon(NEU, 'k-prozessfuehrung');
		const vor = hinweiseVon(VOR, 'k-prozessfuehrung');
		for (const s of [OHNE_ZAHLEN, PARTNER_ANFANG, ABLEHNUNG, EILE]) {
			expect(neu).toContain(s);
			expect(vor).not.toContain(s);
		}
		expect(neu).not.toContain(OHNE_ZAHLEN_VORHER);
		expect(neu).not.toContain(PARTNER_ANFANG_VORHER);
		expect(vor).toContain(OHNE_ZAHLEN_VORHER);
		// Die Ablehnung vor dem Rat, die Eile dahinter (Fachfrage C1-F-5-1, C1-F-5-2).
		expect(PARTNER_ANWENDUNG).toMatch(/Eine Ablehnung hängt an diesen Stimmen.*Hängt ein Ergebnis an diesen Stimmen, holen Sie Rat ein.*Läuft schon die Frist/);
		expect(PARTNER_WEBSITE).toMatch(/Eine Ablehnung hängt an diesen Stimmen.*Hängt das Ergebnis an diesen Stimmen, holen Sie Rat ein.*Läuft schon die Frist/);
	});

	it('der sichere Weg mit den Köpfen je Einheit, der Handzählung und der strengeren Bestimmung', () => {
		expect(OHNE_ZAHLEN).toContain('Zählt Ihre Gemeinschaft die Köpfe je Einheit, zählen Sie auch hier je Einheit.');
		expect(OHNE_ZAHLEN).toContain('halten Sie noch im Saal fest, wer zugestimmt hat');
		expect(OHNE_ZAHLEN).toContain('rechnen Sie auch nach ihr, so wie sie das Mehr misst.');
		expect(OHNE_ZAHLEN).not.toContain('dasselbe Ergebnis');
	});

	it('Website: die neuen Sätze, ohne den sicheren Weg der Anwendung', () => {
		const vorher = PARTNER_WEBSITE_VORHER;
		expect(vorher).not.toContain(ABLEHNUNG);
		for (const s of [PARTNER_ANFANG, ABLEHNUNG, EILE.replace(WEITERES_ANDERS, '.')]) expect(PARTNER_WEBSITE).toContain(s);
		// Die Website nennt keine weiteren Ergebnisse (Codeprüfung c1, 7); die Anwendung schon.
		expect(PARTNER_WEBSITE).not.toContain('weiteres Ergebnis');
		expect(PARTNER_ANWENDUNG).toContain(EILE);
		expect(PARTNER_WEBSITE).not.toContain(OHNE_ZAHLEN);
		expect(readFileSync('scripts/quorumsbaum-export.mjs', 'utf8')).toContain(
			// Ab 2026-12-07 (c2) `nachDieserFassung` von dort, die Sätze zur Partnerin weiter von hier.
			// Seit 2026-12-13 (c3c) kommt `PARTNER_WEBSITE` aus der Folgefassung, die ihn weiterführt.
			"import { NR47_ANWENDUNG } from '../src/lib/rules/quorum-2026-12-06.ts';"
		);
	});

	it('Handbuch mit denselben Sätzen wie die Karte', () => {
		const handbuch = ohneLeerraum(readFileSync('docs/versammlung-fuehren.md', 'utf8'));
		// Seit 2026-12-13 (c3c) trägt das Handbuch den Wortlaut der aktuellen Fassung, seit c3e den von 2026-12-14, seit c3h den
		// von 2026-12-15, seit Block B K6 den von 2026-12-16; 2026-12-17 (Block C K6) lässt diese Sätze, wie sie sind.
		expect(handbuch).toContain(nachSchritt8(nachDieserFassung_2026_12_16(PARTNER_ANWENDUNG)));
		expect(handbuch).not.toContain(OHNE_ZAHLEN_VORHER);
	});

	it('neue Sätze nicht länger als die Hausgrenze', () => {
		for (const t of [OHNE_ZAHLEN, PARTNER_ANFANG, ABLEHNUNG, EILE, ZETTEL_GEHEIM]) {
			for (const s of saetze(t)) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		}
	});
});

describe('Neutrale Zettel im Ausfall (K5G6-R3-H-2; Fachfrage C1, Frage 4)', () => {
	it('Zählblatt und Handbuch sagen dasselbe, die Auszählmappe nennt die Zettel mit der Wertquote', () => {
		const handbuch = ohneLeerraum(readFileSync('docs/versammlung-fuehren.md', 'utf8'));
		// Ab dem zweiten Satz wörtlich; der erste heisst im Handbuch anders, weil es den Grund davor nennt.
		const ab = ZETTEL_GEHEIM.slice(
			ZETTEL_GEHEIM.indexOf('Bei geheimer Abstimmung zählen Sie') + 'Bei geheimer Abstimmung zählen Sie'.length
		);
		expect(handbuch).toContain(`Wo geheim abgestimmt wird, zählen Sie${ab}`);
		expect(ZETTEL_GEHEIM).toContain('Dann muss jeder Zettel die Wertquote tragen');
		expect(ZETTEL_GEHEIM).toContain('Schreibt Ihr Reglement die geheime Abstimmung hier nicht vor');
		// Seit c3d mit den Zahlen statt «nur das Ergebnis» (Laien C1-R3-L-6, Fachfrage C3D-F-3).
		expect(readFileSync('src/lib/domain/auszaehlmappe.ts', 'utf8')).toContain("Schreiben Sie Ja, Nein und Enthaltungen auf ein eigenes ' +");
	});
});
