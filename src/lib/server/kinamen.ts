/**
 * Wer in einer Gemeinschaft namentlich vorkommt (FR-58 bis FR-63).
 *
 * **Die Liste ist der Schutz.** Ohne sie müsste geraten werden, welche
 * Wortfolge ein Name ist; mit ihr wird gesucht, was bekannt ist. Deshalb wird
 * sie breit zusammengetragen: Eigentümer und ihre Vertretungen, Nutzniesser,
 * Bevollmächtigte, Antragsteller, Vertreter im Ausstand sowie Vorsitz und
 * Protokollführung. Ein Name, der hier fehlt, geht später ungeschützt hinaus.
 *
 * **Aus den Stammdaten, nicht aus der Momentaufnahme.** Geprüft wird in der
 * Vorbereitung, oft lange vor der Freigabe — dann gibt es noch keine
 * Momentaufnahme. Und für diesen Zweck ist der aktuelle Stand ohnehin der
 * richtige: Geschützt werden soll, wer heute im Text steht, nicht wer bei
 * einer Freigabe stimmberechtigt war.
 */
import { alsBetreiber } from './db';
import { genannterAntragsteller, genanntePerson, schild, type Namenstraeger, type Schild } from '#lib/domain/namensschutz.js';
import type { Id } from '#lib/domain/types.js';

/**
 * Alle Namen einer Gemeinschaft **und aller, die mit ihr verbunden sind**.
 *
 * Mutter, Schwestern und Untergemeinschaften gehören dazu: Ein Traktandum der
 * Muttergemeinschaft nennt regelmässig jemanden aus einem der Häuser, ein Haus
 * jemanden aus dem Nachbarhaus, und ein Verbund führt an einem Abend sieben
 * Gemeinschaften.
 *
 * **Je Name ein Träger, über alle Häuser.** Wer in zwei Häusern Eigentum hat oder in
 * drei Versammlungen bevollmächtigt war, ist im Text eine Person. Zwei Träger mit
 * demselben Namen liessen sich nicht mehr zuordnen, und ein Modell läse zwei Leute.
 *
 * Als Antragsteller steht manchmal ein Gremium da und keine Person; was davon
 * geschützt wird, entscheidet `genannterAntragsteller`.
 */
export async function namenDerGemeinschaft(operatorId: Id, stwegId: Id): Promise<Schild> {
	const traeger = await alsBetreiber(operatorId, async (tx) => {
		const zeilen = await tx<{ id: string; name: string; art: 'eigen' | 'person' | 'antragsteller' }[]>`
			WITH RECURSIVE verbunden AS (
				SELECT id, parent_stweg_id FROM stweg WHERE id = ${stwegId}
				UNION
				SELECT s.id, s.parent_stweg_id
				FROM stweg s JOIN verbunden v ON s.parent_stweg_id = v.id OR s.id = v.parent_stweg_id
			),
			eigene AS (
				SELECT p.id::text AS id, p.display_name AS name
				FROM party p JOIN verbunden a ON p.stweg_id = a.id

				UNION ALL

				-- Die Vertretung einer juristischen Person oder einer Erbengemeinschaft
				-- ist eine natürliche Person und steht so auch im Text.
				SELECT p.id::text || ':v', p.representative_name
				FROM party p JOIN verbunden a ON p.stweg_id = a.id
				WHERE p.representative_name IS NOT NULL

				UNION ALL

				SELECT n.id::text, n.holder_name
				FROM usufruct n JOIN verbunden a ON n.stweg_id = a.id
			),
			-- Wer nur mit Namen dasteht. Jede Versammlung zählt, auch eine vergangene.
			genannte AS (
				SELECT r.person_name AS name, 'person' AS art FROM representation r JOIN verbunden a ON r.stweg_id = a.id
				UNION
				SELECT x.holder_name, 'person' FROM proxy x JOIN meeting m ON m.id = x.meeting_id JOIN verbunden a ON a.id = m.stweg_id
				UNION
				SELECT x.holder_name, 'person' FROM recusal x JOIN agenda_item t ON t.id = x.agenda_item_id JOIN meeting m ON m.id = t.meeting_id JOIN verbunden a ON a.id = m.stweg_id
				UNION
				-- Am gemeinsamen Abend stehen Vorsitz und Protokollführung am Abend.
				SELECT coalesce(m.chair_label, d.chair_label), 'person'
				FROM meeting m JOIN verbunden a ON a.id = m.stweg_id LEFT JOIN meeting_day d ON d.id = m.meeting_day_id
				UNION
				SELECT coalesce(m.minutes_keeper_label, d.minutes_keeper_label), 'person'
				FROM meeting m JOIN verbunden a ON a.id = m.stweg_id LEFT JOIN meeting_day d ON d.id = m.meeting_day_id
				UNION
				SELECT t.proposer_name, 'antragsteller' FROM agenda_item t JOIN meeting m ON m.id = t.meeting_id JOIN verbunden a ON a.id = m.stweg_id
			)
			SELECT min(id) AS id, min(name) AS name, 'eigen' AS art
			FROM eigene GROUP BY lower(btrim(name))
			UNION ALL
			-- Steht derselbe Name in beiden Arten von Feldern, gilt die Person.
			SELECT 'name:' || lower(btrim(g.name)), min(btrim(g.name)), max(g.art)
			FROM genannte g
			WHERE btrim(coalesce(g.name, '')) <> ''
			  AND NOT EXISTS (SELECT 1 FROM eigene e WHERE lower(btrim(e.name)) = lower(btrim(g.name)))
			GROUP BY lower(btrim(g.name))
		`;
		// Die Stammdaten zuerst: Steht «Anna Meier, Verwaltung» im Vorsitz und Anna Meier
		// unter den Eigentümern, bleibt es eine Person.
		const rang = { eigen: 0, person: 1, antragsteller: 2 };
		const jeName = new Map<string, Namenstraeger>();
		for (const z of [...zeilen].sort((a, b) => rang[a.art] - rang[b.art])) {
			const dazu =
				z.art === 'eigen'
					? [{ id: z.id, name: z.name }]
					: z.art === 'person'
						? genanntePerson(z.id, z.name)
						: genannterAntragsteller(z.id, z.name);
			for (const t of dazu) {
				const schluessel = t.name.trim().toLowerCase();
				if (!jeName.has(schluessel)) jeName.set(schluessel, t);
			}
		}
		return [...jeName.values()];
	});

	// Die Reihenfolge bestimmt die Nummerierung. Nach Kennung sortiert, damit
	// dieselbe Gemeinschaft zwischen zwei Prüfungen dieselben Nummern bekommt —
	// sonst wäre «[Person 3]» in zwei Befunden zufällig dieselbe Person.
	traeger.sort((a, b) => a.id.localeCompare(b.id));
	return schild(traeger);
}
