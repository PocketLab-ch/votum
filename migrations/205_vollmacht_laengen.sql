-- 205: Name und Bemerkung einer Vollmacht haben eine Obergrenze
--
-- Bisher hatte `holder_name` nur eine Untergrenze (036) und `note` keine. Der
-- Name steht im Verlauf, im Protokoll und im Verlauf-PDF des Abschlusspakets;
-- er kann auch über den persönlichen Zugang kommen. 200 Zeichen wie bei der
-- Saalmeldung (162) und beim Namen eines Eigentümers, 500 für die Bemerkung.
--
-- Die Anwendung weist vorher mit einem eigenen Satz ab (`pruefeEingabe`,
-- `src/lib/domain/vollmacht.ts`, dieselben Zahlen).
--
-- **Bestand:** Den Namen einer Vollmacht ändert niemand nachträglich (036, 121),
-- ein zu langer liesse sich also nicht still kürzen. Gibt es einen, oder eine zu
-- lange Bemerkung, bricht die Migration ab und nennt beide Zahlen; dann ist es
-- ein Entscheid von Hand. Auf Dev am 29.12.2026 gezählt: 123 Vollmachten, 40 mit
-- Namen, längster 43 Zeichen; eine Bemerkung mit 57.
DO $$
DECLARE
    namen integer;
    bemerkungen integer;
BEGIN
    SELECT count(*) FILTER (WHERE length(holder_name) > 200),
           count(*) FILTER (WHERE length(note) > 500)
    INTO namen, bemerkungen FROM proxy;
    IF namen > 0 OR bemerkungen > 0 THEN
        RAISE EXCEPTION 'Vollmachten: % Namen über 200 Zeichen, % Bemerkungen über 500 Zeichen.', namen, bemerkungen;
    END IF;
END;
$$;

ALTER TABLE proxy ADD CONSTRAINT proxy_name_hoechstens
    CHECK (holder_name IS NULL OR length(holder_name) <= 200);
ALTER TABLE proxy ADD CONSTRAINT proxy_bemerkung_hoechstens
    CHECK (note IS NULL OR length(note) <= 500);
