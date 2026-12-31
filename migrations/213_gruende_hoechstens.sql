-- 213: Höchstlänge der übrigen Gründe und Vermerke einer Versammlung
--
-- 500 Zeichen, dieselbe Zahl wie bei den Begründungen zur Abstimmung (Migration 212) und
-- in `src/lib/domain/textgrenzen.ts`: Ausstand, Rückzug eines Antrags, Ende einer
-- Vollmacht, Vermerk zur Handzählung, Vorab-Zustimmung, Bemerkung zu einer
-- Protokollfassung, Widerruf eines Saalgeräts, Rücknahme einer Abgabe, abweichend gesetztes
-- Mehr und Verlassen der Versammlung.
--
-- **Bestand:** Geändert wird keiner dieser Texte. Ist einer länger, bricht die Migration ab
-- und nennt die Zahl.
DO $$
DECLARE
    zu_lang integer;
BEGIN
    SELECT (SELECT count(*) FROM recusal WHERE length(grund) > 500)
         + (SELECT count(*) FROM agenda_item WHERE length(withdrawn_reason) > 500)
         + (SELECT count(*) FROM proxy WHERE length(ended_reason) > 500)
         + (SELECT count(*) FROM voting_round WHERE length(tally_note) > 500)
         + (SELECT count(*) FROM agenda_item_affected WHERE length(vorab_vermerk) > 500)
         + (SELECT count(*) FROM minutes_version WHERE length(note) > 500)
         + (SELECT count(*) FROM handover_device WHERE length(revoked_reason) > 500)
         + (SELECT count(*) FROM meeting_handover WHERE length(revoked_reason) > 500)
         + (SELECT count(*) FROM agenda_item WHERE length(requirement_reason) > 500)
         + (SELECT count(*) FROM attendance_event WHERE length(note) > 500)
      INTO zu_lang;
    IF zu_lang > 0 THEN
        RAISE EXCEPTION 'Bestand passt nicht: % Gründe oder Vermerke über 500 Zeichen.', zu_lang;
    END IF;
END;
$$;

ALTER TABLE recusal ADD CONSTRAINT recusal_grund_hoechstens CHECK (length(grund) <= 500);
ALTER TABLE agenda_item ADD CONSTRAINT agenda_rueckzug_hoechstens
    CHECK (withdrawn_reason IS NULL OR length(withdrawn_reason) <= 500);
ALTER TABLE proxy ADD CONSTRAINT proxy_ende_hoechstens
    CHECK (ended_reason IS NULL OR length(ended_reason) <= 500);
ALTER TABLE voting_round ADD CONSTRAINT voting_round_zaehlvermerk_hoechstens
    CHECK (tally_note IS NULL OR length(tally_note) <= 500);
ALTER TABLE agenda_item_affected ADD CONSTRAINT betroffene_vorab_hoechstens
    CHECK (vorab_vermerk IS NULL OR length(vorab_vermerk) <= 500);
ALTER TABLE minutes_version ADD CONSTRAINT minutes_version_bemerkung_hoechstens
    CHECK (note IS NULL OR length(note) <= 500);
ALTER TABLE handover_device ADD CONSTRAINT device_widerruf_hoechstens
    CHECK (revoked_reason IS NULL OR length(revoked_reason) <= 500);
ALTER TABLE meeting_handover ADD CONSTRAINT handover_ruecknahme_hoechstens
    CHECK (revoked_reason IS NULL OR length(revoked_reason) <= 500);
ALTER TABLE agenda_item ADD CONSTRAINT agenda_erfordernisgrund_hoechstens
    CHECK (requirement_reason IS NULL OR length(requirement_reason) <= 500);
ALTER TABLE attendance_event ADD CONSTRAINT attendance_bemerkung_hoechstens
    CHECK (note IS NULL OR length(note) <= 500);
