-- 211: Frei getippte Namen stehen auf einer Zeile
--
-- Der Name einer bevollmächtigten Person und der einer Saalmeldung stehen im
-- Verlauf, im Protokoll und im Abschlusspaket mitten in einer Zeile. Sie tragen
-- deshalb keine Steuerzeichen und keine Zeilentrenner. Die Anwendung weist
-- vorher mit einem eigenen Satz ab (`verlangeEinzeiligenNamen`,
-- `src/lib/domain/einzeilig.ts`, dieselben Zeichen).
--
-- **Bestand:** Diese Namen ändert niemand nachträglich. Gibt es einen mit
-- solchen Zeichen, bricht die Migration ab und nennt die Zahlen; dann ist es
-- ein Entscheid von Hand. Auf Dev am 30.12.2026 gezählt: 0 von 48 Vollmachten mit
-- Namen, 0 von 6 Saalmeldungen.
DO $$
DECLARE
    vollmachten integer;
    meldungen integer;
BEGIN
    SELECT count(*) INTO vollmachten FROM proxy
     WHERE holder_name ~ E'[\u0001-\u001f\u007f-\u009f\u2028\u2029]';
    SELECT count(*) INTO meldungen FROM room_entry_request
     WHERE claimed_name ~ E'[\u0001-\u001f\u007f-\u009f\u2028\u2029]';
    IF vollmachten > 0 OR meldungen > 0 THEN
        RAISE EXCEPTION 'Namen mit Steuerzeichen oder Umbruch: % Vollmachten, % Saalmeldungen.', vollmachten, meldungen;
    END IF;
END;
$$;

ALTER TABLE proxy ADD CONSTRAINT proxy_name_einzeilig
    CHECK (holder_name IS NULL OR holder_name !~ E'[\u0001-\u001f\u007f-\u009f\u2028\u2029]');
ALTER TABLE room_entry_request ADD CONSTRAINT saalmeldung_name_einzeilig
    CHECK (claimed_name !~ E'[\u0001-\u001f\u007f-\u009f\u2028\u2029]');
