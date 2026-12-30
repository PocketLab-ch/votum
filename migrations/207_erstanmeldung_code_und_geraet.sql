-- 207: Einmalcode für die erste Anmeldung über Authentik, bekannte Geräte
--
-- **Der Einmalcode** (Produktentscheid 29.12.2026,
-- `docs/entscheide/0091-erste-anmeldung-mit-einmalcode.md`). Bisher genügte im offenen
-- Fenster die E-Mail-Adresse. Ob jemand seine Adresse im Verzeichnis selbst ändern darf,
-- weiss Votum nicht; neu gehört deshalb ein Code dazu, den die Verwaltung der Person
-- gibt. Gespeichert wird nur der Prüfwert (NFR-5).
ALTER TABLE app_user ADD COLUMN oidc_link_code_hash text;

COMMENT ON COLUMN app_user.oidc_link_code_hash IS
    'Prüfwert des Einmalcodes für die Erstverknüpfung mit Authentik. NULL, wenn kein Fenster offensteht.';

-- Offene Fenster von vorher haben keinen Code, und niemand hat einen bekommen. Sie gehen
-- zu; die Verwaltung öffnet sie neu und erhält dabei den Code.
UPDATE app_user SET oidc_link_until = NULL WHERE oidc_link_until IS NOT NULL;

-- Kein Fenster ohne Code: Wer es an der Anwendung vorbei öffnet, scheitert hier.
ALTER TABLE app_user ADD CONSTRAINT app_user_fenster_mit_code
    CHECK (oidc_link_until IS NULL OR oidc_link_code_hash IS NOT NULL);

-- **Bekannte Geräte** (Produktentscheid 29.12.2026,
-- `docs/entscheide/0092-anmeldesperre-bekannte-geraete.md`). Die Sperre nach Anschluss trifft
-- alle dahinter, auch wer nur im selben Saalnetz sitzt. Ein Gerät, an dem sich dieses
-- Konto schon angemeldet hat, nimmt sie aus. Die Sperre je Konto gilt dort weiter.
--
-- Gespeichert wird der Prüfwert des Merkmals im Keks, je Konto eine Zeile.
CREATE TABLE login_device (
    token_hash   text NOT NULL,
    user_id      uuid NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
    created_at   timestamptz NOT NULL DEFAULT now(),
    last_used_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (token_hash, user_id)
);

ALTER TABLE login_device ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_device FORCE  ROW LEVEL SECURITY;

CREATE POLICY login_device_mandant ON login_device
    USING (EXISTS (
        SELECT 1 FROM app_user u
        WHERE u.id = login_device.user_id
          AND u.operator_id::text = current_setting('versammlung.operator_id', true)
    ));

REVOKE DELETE ON login_device FROM versammlung_app;

-- Beim Anmelden ist der Betreiber noch unbekannt, wie bei `anmeldedaten` (Migration 003).
-- Zwei Antworten: ob das Gerät für diesen Namen gilt, und ob es das Merkmal überhaupt
-- gibt. Nur ein selbst ausgegebenes Merkmal wird für ein weiteres Konto weiterverwendet.
CREATE FUNCTION anmeldegeraet(p_token_hash text, p_username text)
RETURNS TABLE (gilt_fuer_namen boolean, vorhanden boolean)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
    SELECT coalesce(bool_or(u.username = p_username), false), count(*) > 0
    FROM login_device d
    JOIN app_user u ON u.id = d.user_id
    WHERE d.token_hash = p_token_hash
      AND d.last_used_at > now() - interval '180 days';
$$;

REVOKE ALL ON FUNCTION anmeldegeraet(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION anmeldegeraet(text, text) TO versammlung_app;

-- **Der Versuch steht vor der Prüfung in der Tabelle** (29.12.2026), sonst sehen
-- gleichzeitige Anmeldungen einander nicht. Stimmt das Kennwort, hebt eine zweite Zeile
-- ihn auf; geändert wird keine, die Tabelle bleibt für die Anwendung nur anfügbar.
ALTER TABLE login_attempt ADD COLUMN resolves_id bigint REFERENCES login_attempt(id);

CREATE UNIQUE INDEX login_attempt_aufgehoben_idx
    ON login_attempt (resolves_id) WHERE resolves_id IS NOT NULL;

COMMENT ON COLUMN login_attempt.resolves_id IS
    'Der vorweg eingetragene Versuch, der gelungen ist und deshalb nicht als Fehlversuch zählt.';
