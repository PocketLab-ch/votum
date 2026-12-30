-- 208: Der Ringschutz der Gemeinschaften gilt auch für gleichzeitige Änderungen
--
-- `stweg_ringschutz` (Migration 004) liest die Kette der übergeordneten Gemeinschaften,
-- bevor eine neue Unterstellung geschrieben wird. Zwei Unterstellungen zugleich sehen
-- einander unter READ COMMITTED erst nach dem Festschreiben. Sie laufen deshalb je
-- Betreiber nacheinander: Die zweite wartet hier und liest danach das Ergebnis der ersten.
--
-- `UNION` statt `UNION ALL`: Die Abfrage endet auch dann, wenn eine Kette in sich
-- zurückläuft.
CREATE OR REPLACE FUNCTION stweg_ringschutz() RETURNS trigger
LANGUAGE plpgsql
-- Fester Suchpfad wie seit Migration 164; `CREATE OR REPLACE` nähme ihn sonst weg.
SET search_path = public, pg_temp
AS $$
DECLARE
    ring boolean;
BEGIN
    IF NEW.parent_stweg_id IS NULL THEN
        RETURN NEW;
    END IF;

    PERFORM pg_advisory_xact_lock(hashtextextended('stweg-baum:' || NEW.operator_id::text, 0));

    WITH RECURSIVE aufwaerts AS (
        SELECT id, parent_stweg_id FROM stweg WHERE id = NEW.parent_stweg_id
        UNION
        SELECT s.id, s.parent_stweg_id
        FROM stweg s JOIN aufwaerts a ON s.id = a.parent_stweg_id
    )
    SELECT EXISTS (SELECT 1 FROM aufwaerts WHERE id = NEW.id) INTO ring;

    IF ring THEN
        RAISE EXCEPTION
            'Gemeinschaft % kann nicht unter % hängen: es entstünde ein Ring',
            NEW.id, NEW.parent_stweg_id
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$;
