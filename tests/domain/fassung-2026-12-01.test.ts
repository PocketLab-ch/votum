/**
 * Fassung 2026-12-01 (K5, Gruppe 6): der Schritt für die eingetragene Partnerin an der Prozessführung (Nr 47)
 * und die Ermächtigung im Voraus (F-1). Hier die Proben, dass jeder bisherige Satz verschwunden und der neue
 * an genau denselben Stellen steht, die Zahl der Stellen stimmt, `nachDieserFassung` abbildet, der
 * Website-Absatz in `VOR_K` mitzieht, kein neuer Satz länger als 180 Zeichen ist und sonst nichts sich ändert.
 */
import { describe, expect, it } from 'vitest';
import { AKTUELLE_FASSUNG, holeRegelwerk } from '#lib/rules/index.js';
import { pruefeRegelwerk, type Regelwerk } from '#lib/domain/regelwerk.js';
import { pruefeLesartenImRegelwerk } from '#lib/domain/lesarten.js';
import { HOECHSTE_SATZLAENGE, saetze } from '../../scripts/lib/textform.mjs';
import {
	ERSETZUNGEN,
	IM_VORAUS,
	IM_VORAUS_VORHER,
	NUR_ANWENDUNG,
	NUR_ANWENDUNG_VORHER,
	NUR_VOR_K,
	PARTNER,
	PARTNER_ANWENDUNG,
	PARTNER_IN_VOTUM,
	PARTNER_SAETZE,
	PARTNER_VOLLMACHT,
	PARTNER_WEBSITE,
	PARTNER_ZUSAMMEN,
	PFANDRECHT,
	PFANDRECHT_VORHER,
	TRAKTANDUM,
	TRAKTANDUM_VORHER,
	VOR_K,
	WARTEN_DANACH,
	WARTEN_DANACH_WAHL,
	nachDieserFassung
} from '#lib/rules/quorum-2026-12-01.js';
import {
	WARTEN_DANACH as WARTEN_VORHER,
	WARTEN_DANACH_WAHL as WARTEN_WAHL_VORHER
} from '#lib/rules/quorum-2026-11-17.js';
import { WARTEZEIT_KURZ, WARTEZEIT_KURZ_WAHL } from '#lib/domain/wartezeit.js';
import { nachDieserFassung as nachDerVorfassung } from '#lib/rules/quorum-2026-11-30.js';
import { VOR_K as VOR_K_VORHER, PROZESS_ID } from '#lib/rules/quorum-2026-11-26.js';
import { VOLLMACHT_AN_IHN } from '#lib/rules/quorum-2026-11-15.js';

const NEU = holeRegelwerk('2026-12-01');
const VOR = holeRegelwerk('2026-11-30');

/** Jede Zeichenkette des Regelwerks mit ihrem Pfad; Knoten und Fragen mit Kennung statt Stelle. */
function texte(rw: Regelwerk): [string, string][] {
	const aus: [string, string][] = [];
	const lauf = (w: unknown, pfad: string): void => {
		if (typeof w === 'string') aus.push([pfad, w]);
		else if (Array.isArray(w)) w.forEach((x, i) => lauf(x, `${pfad}[${(x as { id?: string })?.id ?? i}]`));
		else if (w && typeof w === 'object') for (const [k, v] of Object.entries(w)) lauf(v, `${pfad}.${k}`);
	};
	lauf(rw, '');
	return aus;
}

/** Die Pfade, an denen ein Satz steht, je Vorkommen einmal. */
const stellen = (rw: Regelwerk, satz: string) =>
	texte(rw).flatMap(([pfad, t]) => Array<string>(t.split(satz).length - 1).fill(pfad));

/** Die Vorfassung mit den Ersetzungen dieser Fassung. */
const ersetzt = (): Regelwerk =>
	JSON.parse(ERSETZUNGEN.reduce((t, [alt, neu]) => t.split(alt).join(neu), JSON.stringify(VOR)));

describe('Fassung 2026-12-01', () => {
	it('ist die aktuelle und besteht die Prüfungen', () => {
		expect(AKTUELLE_FASSUNG).toBe('2026-12-20');
		expect(pruefeRegelwerk(NEU)).toStrictEqual([]);
		expect(pruefeLesartenImRegelwerk(NEU, AKTUELLE_FASSUNG)).toStrictEqual([]);
	});

	it('führt die vier Ersetzungen des Regelwerks aus', () => {
		expect(ERSETZUNGEN.map(([, , n]) => n)).toEqual([1, 1, 1, 1]);
	});

	/** Die Ersetzungen, deren neuer Satz mit dem alten beginnt (Nr 47, Nr 132): Der alte steckt im neuen. */
	const angehaengt = (alt: string, neu: string) => neu.startsWith(alt);

	it.each(ERSETZUNGEN.map(([alt, neu, n]) => [alt.slice(0, 60), alt, neu, n] as const))(
		'«%s…» steht nicht mehr, der neue Satz an denselben Stellen',
		(_kurz, alt, neu, n) => {
			const vorher = stellen(VOR, alt);
			expect(vorher).toHaveLength(n);
			// Der Anker ist der Anfang seines Ersatzes (Nr 47): Er steckt deshalb im neuen Satz weiter, aber
			// nirgends allein; gezählt wird der neue.
			expect(stellen(NEU, neu)).toEqual(vorher);
			expect(stellen(VOR, neu)).toEqual([]);
		}
	);

	it('bildet mit `nachDieserFassung` jeden bisherigen Satz auf den neuen ab', () => {
		for (const [alt, neu] of ERSETZUNGEN) {
			expect(nachDerVorfassung(alt)).toContain(alt);
			expect(nachDieserFassung(alt)).toBe(nachDerVorfassung(alt).split(alt).join(neu));
			// Nr 47 hängt am Anker; dort zeigt die Probe den angehängten Teil.
			if (!angehaengt(alt, neu)) expect(nachDieserFassung(alt)).not.toContain(alt);
			expect(nachDieserFassung(alt)).toContain(neu);
		}
		// Die drei Sätze aus `VOR_K` gehen ebenfalls mit, auch wenn sie kein Schlüssel eines Abzugeintrags sind.
		for (const [alt, neu] of NUR_VOR_K) {
			expect(nachDieserFassung(alt)).toBe(nachDerVorfassung(alt).split(alt).join(neu));
		}
	});

	it('zieht den Website-Absatz «Bei ausstehenden Beiträgen» in `VOR_K` mit, und nur diesen', () => {
		const alt = VOR_K_VORHER[PROZESS_ID]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!;
		const neu = VOR_K[PROZESS_ID]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!;
		expect(alt.text).toContain(IM_VORAUS_VORHER);
		expect(alt.text).toContain(PFANDRECHT_VORHER);
		expect(alt.text).toContain(TRAKTANDUM_VORHER);
		expect(neu.text).toBe(NUR_VOR_K.reduce((t, [a, n]) => t.split(a).join(n), alt.text));
		expect(neu.text).toContain(TRAKTANDUM);
		expect(neu.text).not.toContain(IM_VORAUS_VORHER);
		// Die übrigen Absätze der Karte und der übrigen Karten bleiben zeichengleich.
		for (const [id, absaetze] of Object.entries(VOR_K_VORHER))
			for (const a of absaetze)
				if (id !== PROZESS_ID || a.vorspann !== 'Bei ausstehenden Beiträgen') {
					expect(VOR_K[id]!.find((x) => x.vorspann === a.vorspann), `${id} / ${a.vorspann}`).toEqual(a);
				}
	});

	it('hält jeden neuen Satz bei höchstens 180 Zeichen', () => {
		for (const [, neu] of ERSETZUNGEN) {
			for (const s of saetze(neu) as string[]) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
		}
		for (const [, text] of NUR_VOR_K)
			for (const s of saetze(text) as string[]) expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});

	it('ändert sonst nichts: Mehr, Typen, Fragen und Lesarten wie in der Vorfassung', () => {
		const { fassung: _f1, freigabevermerk: v1, ...neu } = NEU;
		const { fassung: _f2, freigabevermerk: v2, ...vor } = ersetzt();
		expect(neu).toEqual(vor);
		expect(v1.startsWith(v2)).toBe(true);
		expect(NEU.fragen).toEqual(VOR.fragen);
		// Gegen die ersetzte Vorfassung: Die Lesart an `k-bewirtschaftung-waehlen-erweitert` trägt die Kurzform
		// der Wartezeit im Text ihres Hinweises (Nr 132); ihr Mehr bleibt.
		const vorErsetzt = ersetzt();
		for (const k of NEU.knoten) {
			const v = vorErsetzt.knoten.find((x) => x.id === k.id)!;
			expect([k.typ, k.kopfbasis, k.quotenbasis, k.rechtsgrundlage, k.lesart], k.id).toEqual([
				v.typ,
				v.kopfbasis,
				v.quotenbasis,
				v.rechtsgrundlage,
				v.lesart
			]);
		}
	});

	it('lässt die Vorfassung unangetastet', () => {
		for (const [alt] of ERSETZUNGEN) expect(JSON.stringify(VOR)).toContain(JSON.stringify(alt).slice(1, -1));
	});

	it('trägt den Schritt zur eingetragenen Partnerin und die Ermächtigung im Voraus (Nr 47, F-1)', () => {
		const karte = NEU.knoten.find((k) => k.id === PROZESS_ID)!;
		const app = JSON.stringify(karte);
		expect(app).toContain(PARTNER);
		expect(app).toContain(NUR_ANWENDUNG);
		expect(app).not.toContain(NUR_ANWENDUNG_VORHER);
		expect(app).not.toContain('Ob auch sie nicht mitstimmen, ist nicht geklärt.');
		// Der Website-Absatz trägt die zwei Sätze von F-1 und das Pfandrecht; die Anwendung nennt es nicht.
		const site = VOR_K[PROZESS_ID]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!.text;
		expect(site).toContain(IM_VORAUS);
		expect(site).toContain('definitive Eintragung des Pfandrechts');
		expect(app).not.toContain('definitive Eintragung des Pfandrechts');
	});

	it('sagt Nr 47 in Anwendung und Website als Probe, bis auf je einen Satz gleich (K5 G6, sechs Runden)', () => {
		expect(PARTNER).toBe(`${VOLLMACHT_AN_IHN} ${PARTNER_ANWENDUNG} ${PARTNER_VOLLMACHT}`);
		expect(PARTNER_WEBSITE).toBe(`${PARTNER_SAETZE} ${PARTNER_VOLLMACHT}`);
		// Die Anwendung trägt den Satz zu Votum (K5G6-R4-L-1), die Website den zu beiden Proben zusammen (R5-F-1).
		expect(PARTNER_ANWENDUNG.replace(` ${PARTNER_IN_VOTUM}`, '')).toBe(PARTNER_SAETZE.replace(` ${PARTNER_ZUSAMMEN}`, ''));
		expect(PARTNER_SAETZE).toContain(`wie ein Nein zählen. ${PARTNER_ZUSAMMEN} Stimmt die Versammlung geheim ab`);
		expect(PARTNER_ANWENDUNG).not.toContain(PARTNER_ZUSAMMEN);
		expect(PARTNER_SAETZE).not.toContain('Votum');
		expect(PARTNER_SAETZE).toContain('stimmt die Versammlung offen ab, halten Sie im Protokoll fest, wie sie gestimmt hat, auch als Vertreterin');
		expect(PARTNER_SAETZE).toContain('bewahren Sie die Stimmzettel oder die Aufzeichnung der Stimmen auf');
		expect(PARTNER_SAETZE).toContain('bei einer Ablehnung gleich nach der Versammlung');
		expect(PARTNER_SAETZE).not.toMatch(/zählen Sie ihre Stimme/);
		expect(PARTNER_VOLLMACHT).toContain('Hat jemand, der mitstimmen darf, der eingetragenen Partnerin eine Vollmacht gegeben');
		// Ein eigener Block am Schluss des Hinweises: «Wer ihm …» folgt weiter direkt auf die Angehörigen
		// (Codeprüfung K5 G6, Runden 3 und 4, M1).
		const karte = JSON.stringify(NEU.knoten.find((k) => k.id === PROZESS_ID));
		expect(karte).toContain(JSON.stringify(`zu lassen. ${PARTNER}`).slice(1, -1));
		for (const s of [...saetze(PARTNER_ANWENDUNG), ...saetze(PARTNER_VOLLMACHT)] as string[])
			expect(s.length, s).toBeLessThanOrEqual(HOECHSTE_SATZLAENGE);
	});

	it('stellt Pfandrecht und eigenen Beschluss hinter den Satz zum Bundesgericht, wie die FAQ (K5G6-F-5)', () => {
		const site = VOR_K[PROZESS_ID]!.find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')!.text;
		expect(site).toContain(PFANDRECHT);
		const i = (t: string) => site.indexOf(t);
		expect(i('eigens für seine fälligen und künftigen Beiträge')).toBeLessThan(i(PFANDRECHT_VORHER));
		expect(i(PFANDRECHT_VORHER)).toBeLessThan(i('definitive Eintragung des Pfandrechts'));
		expect(i('Sicher ist auch dann der eigene Beschluss')).toBeLessThan(i('Erneuern Sie die Ermächtigung'));
		expect(site).not.toContain('Ermächtigen Sie sie im selben Beschluss');
	});

	it('trägt die Kurzform der Wartezeit an beiden Karten, zeichengleich mit dem Kern (Nr 132)', () => {
		expect(WARTEN_DANACH.startsWith(WARTEN_VORHER)).toBe(true);
		expect(WARTEN_DANACH_WAHL.startsWith(WARTEN_WAHL_VORHER)).toBe(true);
		// Seit der Fassung 2026-12-04 trägt der Kern deren Wortlaut (b2a, K5G6-L-8); diese Fassung behält ihren.
		expect(WARTEZEIT_KURZ).not.toBe(WARTEN_DANACH);
		expect(WARTEZEIT_KURZ_WAHL).not.toBe(WARTEN_DANACH_WAHL);
		const karte = (id: string) => JSON.stringify(NEU.knoten.find((k) => k.id === id));
		expect(karte('k-grenzfall-nutzung')).toContain(JSON.stringify(WARTEN_DANACH).slice(1, -1));
		expect(karte('k-bewirtschaftung-waehlen-erweitert')).toContain(JSON.stringify(WARTEN_DANACH_WAHL).slice(1, -1));
		expect(JSON.stringify(NEU)).toContain('Ist eine solche Mitteilung eingegangen');
		expect(JSON.stringify(VOR)).not.toContain('Ist eine solche Mitteilung eingegangen');
	});

	it('nennt im Freigabevermerk nur, was die Anwendung trägt', () => {
		const zusatz = NEU.freigabevermerk.slice(VOR.freigabevermerk.length);
		expect(zusatz).toContain('für alle Verfahren');
		expect(zusatz).not.toMatch(/Pfandrecht/);
	});
});
