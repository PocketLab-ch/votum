-- 212: Geräte in der Anmeldesperre, bestätigte Sitzungen, immotool je Betreiber,
--      Höchstlängen der Begründungen, Zeichen in frei getippten Namen
--
-- **Gerät am Fehlversuch** (Produktentscheid 30.12.2026,
-- `docs/entscheide/0102-anmeldesperre-je-geraet.md`). An einem Gerät, an dem sich ein
-- Konto schon angemeldet hat, zählen für die Sperre die Fehlversuche von dort, dazu mit
-- höherer Schwelle die aller bekannten Geräte zusammen, nie die von unbekannten. Die
-- Spalte trägt den Prüfwert des Gerätemerkmals oder, unter «Mein Konto» und beim
-- Bestätigen, den der Sitzung. NULL: Das Gerät ist für dieses Konto nicht bekannt.
ALTER TABLE login_attempt ADD COLUMN device_hash text;

COMMENT ON COLUMN login_attempt.device_hash IS
    'Prüfwert des bekannten Geräts oder der Sitzung, von der der Versuch kam; NULL, wenn das Gerät für dieses Konto nicht bekannt ist.';
COMMENT ON COLUMN login_attempt.username IS
    'Der Benutzername eines bestehenden Kontos. Gibt es keines, ein Prüfwert mit einem Schlüssel, der nur im laufenden Prozess besteht; die Eingabe selbst steht seit Migration 212 nirgends.';

-- **Unbekannte Namen werden gezählt**, wie die Codeeingaben (Migration 056): je Stunde
-- eine Zeile, ohne die Eingabe.
ALTER TABLE code_attempt DROP CONSTRAINT code_attempt_art;
ALTER TABLE code_attempt ADD CONSTRAINT code_attempt_art
    CHECK (kind IN ('zugangscode', 'anzeigecode', 'benutzername'));

COMMENT ON TABLE code_attempt IS
    'Zähler je Art, Stunde und Ausgang: Codeeingaben auf /z und /p, Anmeldungen mit unbekanntem Benutzernamen. Ohne Mandant, ohne Eingabe, ohne Person.';

-- **Bestätigte Sitzung** (Produktentscheid 31.12.2026,
-- `docs/entscheide/0103-schritte-an-konten-bestaetigen.md`). Schritte, die Zugang zu
-- einem Konto geben, verlangen eine Bestätigung aus den letzten 15 Minuten.
ALTER TABLE user_session ADD COLUMN confirmed_at timestamptz;

COMMENT ON COLUMN user_session.confirmed_at IS
    'Wann die angemeldete Person sich in dieser Sitzung zuletzt mit Kennwort oder neuer Anmeldung bestätigt hat.';

-- **immotool gehört einem Betreiber** (Produktentscheid 31.12.2026). Der Zugang gilt für
-- die ganze Installation. Gibt es nur einen Betreiber, ist es seiner; bei mehreren nennt
-- ihn VERSAMMLUNG_IMMOTOOL_BETREIBER. Zählen kann die Anwendung die Betreiber wegen des
-- Zeilenschutzes nicht, deshalb diese eine Frage mit Ja oder Nein.
CREATE FUNCTION ist_einziger_betreiber(p_operator_id uuid) RETURNS boolean
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (SELECT 1 FROM operator WHERE id = p_operator_id)
       AND NOT EXISTS (SELECT 1 FROM operator WHERE id <> p_operator_id);
$$;

REVOKE ALL ON FUNCTION ist_einziger_betreiber(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ist_einziger_betreiber(uuid) TO versammlung_app;

-- **Höchstlängen der Begründungen** (Produktentscheid 31.12.2026,
-- `docs/entscheide/0104-begruendungen-zur-abstimmung-500-zeichen.md`): 500 Zeichen, dieselbe Zahl wie in
-- `src/lib/domain/textgrenzen.ts`. **Leserichtung in frei getippten Namen:** Zeichen, die
-- die Reihenfolge der Schrift umstellen, gehören in keinen Namen (`einzeilig.ts`).
--
-- **Bestand:** Beides ändert niemand nachträglich. Gibt es einen zu langen Text oder
-- einen Namen mit solchen Zeichen, bricht die Migration ab und nennt die Zahlen.
DO $$
DECLARE
    begruendungen integer;
    namen integer;
BEGIN
    SELECT (SELECT count(*) FROM voting_round
             WHERE length(supersede_reason) > 500 OR length(tie_break_reason) > 500)
         + (SELECT count(*) FROM vote WHERE length(chair_reason) > 500)
      INTO begruendungen;
    SELECT (SELECT count(*) FROM proxy WHERE holder_name ~ E'[\u202a-\u202e\u2066-\u2069]')
         + (SELECT count(*) FROM room_entry_request WHERE claimed_name ~ E'[\u202a-\u202e\u2066-\u2069]')
      INTO namen;
    IF begruendungen > 0 OR namen > 0 THEN
        RAISE EXCEPTION 'Bestand passt nicht: % zu lange Begründungen, % Namen mit Richtungszeichen.',
            begruendungen, namen;
    END IF;
END;
$$;

ALTER TABLE voting_round
    ADD CONSTRAINT voting_round_ueberholt_hoechstens
        CHECK (supersede_reason IS NULL OR length(supersede_reason) <= 500),
    ADD CONSTRAINT voting_round_stichentscheid_hoechstens
        CHECK (tie_break_reason IS NULL OR length(tie_break_reason) <= 500);
ALTER TABLE vote ADD CONSTRAINT vote_begruendung_hoechstens
    CHECK (chair_reason IS NULL OR length(chair_reason) <= 500);
ALTER TABLE proxy ADD CONSTRAINT proxy_name_leserichtung
    CHECK (holder_name IS NULL OR holder_name !~ E'[\u202a-\u202e\u2066-\u2069]');
ALTER TABLE room_entry_request ADD CONSTRAINT saalmeldung_name_leserichtung
    CHECK (claimed_name !~ E'[\u202a-\u202e\u2066-\u2069]');
