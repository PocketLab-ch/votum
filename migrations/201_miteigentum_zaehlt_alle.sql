-- 201: Bei Miteigentum zählt die «Mehrheit aller Miteigentümer» nach allen
--
-- **Der Anlass** ist Entscheid 0067 (Auftraggeber, 19.11.2026, «Sicher
-- zählen»): Im gewöhnlichen Miteigentum gilt der Wortlaut «aller» (Art. 647a
-- Abs. 2, 647b Abs. 1, 647c, 647d Abs. 1, 647e Abs. 2 ZGB). Die Zählung nach
-- den Anwesenden, die Votum im Stockwerkeigentum als Vorgabe rechnet, stützt
-- sich auf Art. 712m Abs. 2 und 712p (BGE 144 III 510 E. 2.2.4; Rz. 124 ad
-- Art. 712a), die dort nicht gelten (Rz. 166b ad Art. 712m; Fachprüfung
-- 19.11.2026, M1). Bis hierher zählte Votum eine Halle mit sechs
-- Miteigentümern, vier da, drei Ja, als angenommen.
--
-- **L13 und L9 stehen bei Miteigentum fest auf «alle»**, nicht nur als
-- Vorgabe. Eine Ordnung, die ausdrücklich nach den Anwesenden zählt, hinterlegt
-- das als Regel (Art. 647 Abs. 1 ZGB; Entscheid 0067); eine Wahl auf der Seite
-- «Lesarten» ohne Fundstelle wäre der Weg zurück zu M1 (Fachprüfung, M1:
-- «Lesarten L9 und L13 ‹Anwesende› nur, wenn die Ordnung es ausdrücklich so
-- regelt und als Regel hinterlegt ist»). Beide Spalten stehen in derselben
-- Zeile wie die Art, ein CHECK kann sie also halten. Die Momentaufnahme kopiert
-- die Zeile bei der Freigabe und braucht keinen eigenen.
--
-- **L13 nachgezogen mit Eintrag im Verlauf**, wie Migration 191 (gleiche
-- Ereignisart und Angaben wie ein Umstellen auf der Seite «Lesarten»). L9 steht
-- schon in der Vorgabe auf «alle»; wer sie umgestellt hatte, wird ohne Eintrag
-- zurückgestellt (auf Dev nachgemessen: keine solche Gemeinschaft). Auf Prod gibt es vor
-- dieser Migration keine Miteigentümergemeinschaft (Migration 199 ist dort
-- nicht ausgerollt), der Befehl trifft dort nichts.
WITH nachgezogen AS (
    UPDATE stweg s
       SET reading_l13 = 'alle'
     WHERE s.gemeinschaftsart = 'miteigentum' AND s.reading_l13 <> 'alle'
    RETURNING s.id, s.operator_id
)
INSERT INTO audit_entry (operator_id, actor_user_id, actor_label, event_type, subject_type, subject_id, detail)
SELECT n.operator_id,
       NULL,
       'Votum, Miteigentum',
       'bylaw.reading.set',
       'stweg',
       n.id::text,
       jsonb_build_object(
           'lesart', 'L13',
           'frage', 'Zählen bei Beschlüssen, für die das Gesetz die «Mehrheit aller Miteigentümer» verlangt, nur die Köpfe der Anwesenden und Vertretenen oder die aller Eigentümer?',
           'vorher', 'Anwesende und Vertretene (Vorgabe)',
           'nachher', 'Alle Eigentümer',
           'grund', 'Ihre Gemeinschaft ist als Miteigentum erfasst. Dort verlangt das Gesetz die Zustimmung der Mehrheit aller Miteigentümer, auch der abwesenden; Votum zählt deshalb fest nach allen.'
       )
  FROM nachgezogen n;
UPDATE stweg SET reading_l9 = 'alle' WHERE gemeinschaftsart = 'miteigentum' AND reading_l9 <> 'alle';

ALTER TABLE stweg ADD CONSTRAINT stweg_miteigentum_zaehlt_alle CHECK (
    gemeinschaftsart <> 'miteigentum' OR (reading_l13 = 'alle' AND reading_l9 = 'alle')
);

-- **Das Traktandum hält fest, dass sein Mehr für eine Miteigentümergemeinschaft
-- hergeleitet wurde**, aus demselben Grund wie die Grundlage der Feststellung
-- (Migration 199): Die Kopfbasis steht schon in `requirement_head_base`, aber
-- die Sätze dazu (keine Zählweise des Stockwerkeigentums, kein zweites Ergebnis
-- nach den Anwesenden, Art. 647d unter allen) hängen an der Art. Sie von heute
-- zu lesen, hiesse, ein gespeichertes Mehr mit einer späteren Angabe zu
-- erklären.
--
-- Gesetzt vom Auslöser, wie `requirement_reading_l13` (Migration 192): Die
-- Herleitung liest die Art aus derselben Zeile in derselben Transaktion
-- (`holeLesartenIn`), Kopfbasis und Merkmal stimmen beim Schreiben also überein.
-- Weicht das Merkmal später von der Art ab, sagt die Freigabe ab
-- (`zaehlweiseVeraltet`). Der Name `agenda_ab_…` läuft nach `agenda_aa_…` und
-- vor den Wächtern an `agenda_item`.
ALTER TABLE agenda_item ADD COLUMN requirement_co_ownership boolean;

CREATE OR REPLACE FUNCTION agenda_miteigentum_setzen() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE
    art text;
BEGIN
    IF NEW.requirement_type IS NULL THEN
        NEW.requirement_co_ownership := NULL;
        RETURN NEW;
    END IF;
    SELECT g.gemeinschaftsart INTO art
      FROM meeting m JOIN stweg g ON g.id = m.stweg_id
     WHERE m.id = NEW.meeting_id;
    IF art IS NULL THEN
        RAISE EXCEPTION 'Die Art der Gemeinschaft ist für dieses Traktandum nicht zu finden.'
            USING ERRCODE = 'check_violation', CONSTRAINT = 'agenda_item_miteigentum_quelle';
    END IF;
    NEW.requirement_co_ownership := (art = 'miteigentum');
    RETURN NEW;
END;
$$;

CREATE TRIGGER agenda_ab_miteigentum_setzen
    BEFORE INSERT OR UPDATE OF requirement_type, requirement_version, requirement_head_base, requirement_co_ownership
    ON agenda_item
    FOR EACH ROW EXECUTE FUNCTION agenda_miteigentum_setzen();

COMMENT ON COLUMN agenda_item.requirement_co_ownership IS
    'Ob das Mehr für eine Miteigentümergemeinschaft hergeleitet wurde (Entscheid 0067, Migration 201): Dann zählen Art. 647a Abs. 2 bis 647e Abs. 2 die Köpfe aller Miteigentümer. Gesetzt vom Auslöser; NULL ohne Erfordernis oder vor Migration 201 (dann Stockwerkeigentum).';

-- Der Bestand bleibt NULL und gilt als Stockwerkeigentum: Vor dieser Migration
-- war keine Miteigentümergemeinschaft auf Prod (Migration 199 ist nicht
-- ausgerollt). Auf Dev zeigt die Freigabe ein Traktandum einer
-- Miteigentümergemeinschaft dann als veraltet, bis es nachgezogen ist.
