-- 214: Der Name beim Stichentscheid steht auf einer Zeile und hat höchstens 120 Zeichen
--
-- Dieselbe Regel wie für Vorsitz und Protokollführung: eine Zeile, höchstens 120 Zeichen,
-- keine Zeichen, die die Leserichtung umstellen. Die Anwendung weist vorher mit einem
-- eigenen Satz ab (`haltStichentscheidFest`, `src/lib/server/abstimmung.ts`).
--
-- **Bestand:** Einen eingetragenen Entscheid ändert niemand nachträglich. Passt ein Name
-- nicht, bricht die Migration ab und nennt die Zahl.
DO $$
DECLARE
    unpassend integer;
BEGIN
    SELECT count(*) INTO unpassend FROM voting_round
     WHERE length(tie_break_by) > 120
        OR tie_break_by ~ E'[\u0001-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]';
    IF unpassend > 0 THEN
        RAISE EXCEPTION 'Bestand passt nicht: % Namen beim Stichentscheid.', unpassend;
    END IF;
END;
$$;

ALTER TABLE voting_round
    ADD CONSTRAINT voting_round_stichentscheid_name_hoechstens
        CHECK (tie_break_by IS NULL OR length(tie_break_by) <= 120),
    ADD CONSTRAINT voting_round_stichentscheid_name_einzeilig
        CHECK (tie_break_by IS NULL
               OR tie_break_by !~ E'[\u0001-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]');
