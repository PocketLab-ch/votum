-- 210: Antrag, Inhalt, Kurzfassung, Protokolltext und Bemerkung zur Weisung
--      haben eine Obergrenze
--
-- Produktentscheid 30.12.2026: Antrag 5000 Zeichen, Inhalt 20 000, Protokoll
-- 500 000, Bemerkung 500. Die Kurzfassung hat in der Maske seit je 600.
--
-- Die Anwendung weist vorher mit einem eigenen Satz ab
-- (`src/lib/domain/textgrenzen.ts`, dieselben Zahlen). Am Protokoll steht hier
-- das Vierfache: Den Entwurf setzt Votum selbst zusammen, und er darf an keiner
-- Schranke scheitern; die 500 000 gelten für den bearbeiteten Text.
--
-- **Bestand:** Eine festgehaltene Fassung und eine Weisung ändert niemand
-- nachträglich, und ein Antrag kann auf einer Einladung stehen. Gibt es einen zu
-- langen Text, bricht die Migration ab und nennt die Zahlen; dann ist es ein
-- Entscheid von Hand. Auf Dev am 30.12.2026 gezählt, je der längste: Antrag 539
-- von 3096, Inhalt 28, Kurzfassung 132, Protokoll 22 502 von 133, Fassung 21 457
-- von 105, Bemerkung 91 von 15.
DO $$
DECLARE
    antraege integer;
    protokolle integer;
    weisungen integer;
BEGIN
    SELECT (SELECT count(*) FROM agenda_item
             WHERE length(motion_text) > 5000 OR length(body) > 20000 OR length(summary) > 600)
         + (SELECT count(*) FROM business WHERE length(motion_text) > 5000 OR length(body) > 20000)
      INTO antraege;
    SELECT (SELECT count(*) FROM minutes WHERE length(body) > 2000000)
         + (SELECT count(*) FROM minutes_version WHERE length(body) > 2000000)
      INTO protokolle;
    SELECT count(*) INTO weisungen FROM instruction WHERE length(note) > 500;
    IF antraege > 0 OR protokolle > 0 OR weisungen > 0 THEN
        RAISE EXCEPTION 'Zu lange Texte: % Traktanden oder Geschäfte, % Protokolle oder Fassungen, % Weisungen.',
            antraege, protokolle, weisungen;
    END IF;
END;
$$;

ALTER TABLE agenda_item
    ADD CONSTRAINT agenda_wortlaut_hoechstens    CHECK (motion_text IS NULL OR length(motion_text) <= 5000),
    ADD CONSTRAINT agenda_inhalt_hoechstens      CHECK (body IS NULL OR length(body) <= 20000),
    ADD CONSTRAINT agenda_kurzfassung_hoechstens CHECK (summary IS NULL OR length(summary) <= 600);
ALTER TABLE business
    ADD CONSTRAINT business_wortlaut_hoechstens  CHECK (motion_text IS NULL OR length(motion_text) <= 5000),
    ADD CONSTRAINT business_inhalt_hoechstens    CHECK (body IS NULL OR length(body) <= 20000);
ALTER TABLE minutes
    ADD CONSTRAINT minutes_text_hoechstens         CHECK (length(body) <= 2000000);
ALTER TABLE minutes_version
    ADD CONSTRAINT minutes_version_text_hoechstens CHECK (length(body) <= 2000000);
ALTER TABLE instruction
    ADD CONSTRAINT instruction_bemerkung_hoechstens CHECK (note IS NULL OR length(note) <= 500);
