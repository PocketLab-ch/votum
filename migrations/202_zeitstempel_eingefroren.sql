-- 202: Ein vorhandener Zeitstempel bleibt, wie er ist (K4, Bündel Z, 20.11.2026).
--
-- **Der Anlass** (Pendenz «Der Auslöser `seal_nur_zeitstempel`», Codeprüfung
-- Ersatzdienst 13.11.2026): Seit Migration 039 sperrt der Auslöser bei einem
-- vorhandenen Stempel nur den Rückfall des Zustands. Stelle, Zeitpunkt,
-- Prüfsumme der Antwort, Bemerkung und seit Migration 190 das Kennzeichen des
-- Ersatzdienstes blieben danach überschreibbar. Die Anwendung schreibt sie an
-- genau einer Stelle (`vermerke` in `src/lib/server/zeitstempel.ts`), liest
-- vorher den Zustand, aber in einer eigenen Transaktion: Zwei gleichzeitige
-- Nachholversuche hätten beide einen Stempel geholt, und der zweite hätte den
-- ersten überschrieben, mit anderem Zeitpunkt und vielleicht anderer Stelle,
-- während die Datei des ersten in der Ablage liegen bleibt. Gemessen am Code
-- am 20.11.2026; ein Weg, der es heute tut, ist nicht bekannt.
--
-- **Nach «vorhanden» ändert sich keine Spalte des Zeitstempels mehr.** Der
-- Nachweis besteht aus der Antwort unter ihrer Prüfsumme; was das Siegel über
-- sie sagt, muss zu ihr passen. Eine Berichtigung ginge nur über ein neues
-- Siegel, und das gibt es nicht (Migration 039, «Genau ein Siegel je
-- Versammlung»).
CREATE OR REPLACE FUNCTION seal_nur_zeitstempel() RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'Ein Siegel wird nicht gelöscht.';
    END IF;
    IF NEW.manifest IS DISTINCT FROM OLD.manifest
       OR NEW.manifest_hash IS DISTINCT FROM OLD.manifest_hash
       OR NEW.package_hash  IS DISTINCT FROM OLD.package_hash
       OR NEW.meeting_id    IS DISTINCT FROM OLD.meeting_id
       OR NEW.sealed_at     IS DISTINCT FROM OLD.sealed_at THEN
        RAISE EXCEPTION 'Ein gesetztes Siegel wird nicht geändert; einzig der Zeitstempel darf nachkommen.';
    END IF;
    IF OLD.timestamp_state = 'vorhanden' AND NEW.timestamp_state <> 'vorhanden' THEN
        RAISE EXCEPTION 'Ein vorhandener Zeitstempel wird nicht zurückgenommen.';
    END IF;
    IF OLD.timestamp_state = 'vorhanden' AND (
           NEW.timestamp_at          IS DISTINCT FROM OLD.timestamp_at
        OR NEW.timestamp_hash        IS DISTINCT FROM OLD.timestamp_hash
        OR NEW.timestamp_authority   IS DISTINCT FROM OLD.timestamp_authority
        OR NEW.timestamp_note        IS DISTINCT FROM OLD.timestamp_note
        OR NEW.timestamp_by_fallback IS DISTINCT FROM OLD.timestamp_by_fallback) THEN
        RAISE EXCEPTION 'Ein vorhandener Zeitstempel wird nicht geändert.';
    END IF;
    RETURN NEW;
END;
$$;
