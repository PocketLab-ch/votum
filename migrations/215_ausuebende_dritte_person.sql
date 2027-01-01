-- 215: Stimme und Entscheid nennen die dritte Person, die sie mit einer Vollmacht abgab
--
-- `cast_by_party_id` (Migrationen 038 und 125) nennt eine bevollmächtigte Partei. Eine
-- dritte Person ist keine Partei; ihr Name steht in der Vollmacht (`proxy.holder_name`)
-- und wird hier festgehalten, wie er beim Abgeben lautete. Leer heisst: Die Partei
-- handelte selbst, eine andere Partei für sie, oder die Sitzungsleitung erfasste.
--
-- Dieselbe Form wie der Name in der Vollmacht: eine Zeile, nicht leer.
ALTER TABLE vote ADD COLUMN cast_by_name text;
ALTER TABLE vote
    ADD CONSTRAINT vote_dritte_person_name
        CHECK (cast_by_name IS NULL
               OR (btrim(cast_by_name) <> '' AND cast_by_name !~ E'[\u0001-\u001f\u007f-\u009f\u2028\u2029]')),
    ADD CONSTRAINT vote_eine_ausuebende
        CHECK (cast_by_name IS NULL OR (cast_by_party_id IS NULL AND NOT recorded_by_chair));

ALTER TABLE veto ADD COLUMN cast_by_name text;
ALTER TABLE veto
    ADD CONSTRAINT veto_dritte_person_name
        CHECK (cast_by_name IS NULL
               OR (btrim(cast_by_name) <> '' AND cast_by_name !~ E'[\u0001-\u001f\u007f-\u009f\u2028\u2029]')),
    ADD CONSTRAINT veto_eine_ausuebende
        CHECK (cast_by_name IS NULL OR (cast_by_party_id IS NULL AND weg = 'telefon'));

COMMENT ON COLUMN vote.cast_by_name IS
    'Die dritte Person, die diese Stimme mit einer Vollmacht abgab. NULL: keine dritte Person.';
COMMENT ON COLUMN veto.cast_by_name IS
    'Die dritte Person, die diesen Entscheid mit einer Vollmacht abgab. NULL: keine dritte Person.';
