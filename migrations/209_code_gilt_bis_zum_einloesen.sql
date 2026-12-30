-- 209: Ein Code muss beim Verbrauchen noch gelten
--
-- Zwischen dem Lesen des Codes und dem Verbrauchen kann ihn jemand zurücknehmen, etwa das
-- Bestätigen einer Vollmacht (`verwirfOffenenCode`), oder die Versammlung schliesst. Das
-- Verbrauchen prüft Code und Zugang deshalb nochmals; gelten sie nicht mehr, bleibt alles,
-- wie es war, und die Antwort ist «unbekannt». Lösen zwei Geräte denselben Zugang zugleich
-- ein, bekommt das zweite eine Antwort statt eines Fehlers.
--
-- **Die Sperrfolge bleibt Sitzung vor Zugang**, wie beim Schliessen, beim Abmelden von
-- Geräten und bei der Anmeldung mit Konto. Sonst unverändert gegenüber Migration 019;
-- Rechte und Eigentümer bleiben.
CREATE OR REPLACE FUNCTION zugang_einloesen(
	karten_pruefwert text,
	ausgabe_pruefwert text,
	sitzungs_pruefwert text,
	geraet text,
	gueltig_bis timestamptz
)
RETURNS TABLE (sitzung uuid, ausgang text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
	z record;
	herkunft text;
	offene uuid;
	neu uuid;
BEGIN
	SELECT a.id, a.operator_id, m.state AS versammlung
	INTO z
	FROM meeting_access a
	JOIN meeting m ON m.id = a.meeting_id
	WHERE a.state = 'gueltig'
	  AND (
		(karten_pruefwert IS NOT NULL AND a.code_hash = karten_pruefwert)
		OR (ausgabe_pruefwert IS NOT NULL AND a.handout_hash = ausgabe_pruefwert
		    AND a.handout_expires_at > now())
	  )
	LIMIT 1;

	IF NOT FOUND OR z.versammlung NOT IN ('freigegeben', 'laufend') THEN
		RETURN QUERY SELECT NULL::uuid, 'unbekannt'::text;
		RETURN;
	END IF;

	herkunft := CASE WHEN karten_pruefwert IS NOT NULL THEN 'karte' ELSE 'ausgabe' END;

	BEGIN
		-- Abgelaufene Sitzungen zuerst schliessen. Sonst blockierte ein Gerät, das
		-- seit gestern niemand mehr anfasst, den Zugang seines Eigentümers.
		UPDATE access_session
		SET revoked_at = now(), revoked_reason = 'abgelaufen'
		WHERE meeting_access_id = z.id AND revoked_at IS NULL AND expires_at <= now();

		SELECT id INTO offene FROM access_session
		WHERE meeting_access_id = z.id AND revoked_at IS NULL
		LIMIT 1;

		IF offene IS NOT NULL THEN
			IF herkunft = 'karte' THEN
				-- Abgewiesen, nicht verdrängt.
				RETURN QUERY SELECT NULL::uuid, 'belegt'::text;
				RETURN;
			END IF;
			-- Der ausgegebene Code darf ablösen: Ihn hat die Sitzungsleitung
			-- persönlich herausgegeben.
			UPDATE access_session
			SET revoked_at = now(), revoked_reason = 'ersetzt'
			WHERE id = offene;
		END IF;

		INSERT INTO access_session
			(operator_id, meeting_access_id, token_hash, origin, device_label, expires_at)
		VALUES (z.operator_id, z.id, sitzungs_pruefwert, herkunft, geraet, gueltig_bis)
		RETURNING id INTO neu;

		-- Der ausgegebene Code ist verbraucht. Der Kartencode bleibt stehen.
		IF herkunft = 'ausgabe' THEN
			UPDATE meeting_access
			SET last_used_at = now(), handout_hash = NULL, handout_expires_at = NULL
			WHERE id = z.id AND state = 'gueltig' AND handout_hash = ausgabe_pruefwert;
		ELSE
			UPDATE meeting_access SET last_used_at = now() WHERE id = z.id AND state = 'gueltig';
		END IF;
		IF NOT FOUND THEN
			RAISE EXCEPTION 'Der Code gilt nicht mehr.' USING ERRCODE = 'VO209';
		END IF;
	EXCEPTION
	WHEN unique_violation THEN
		-- Derselbe Zugang zweimal zugleich: Das andere Gerät war schneller.
		RETURN QUERY SELECT NULL::uuid, CASE WHEN herkunft = 'karte' THEN 'belegt' ELSE 'unbekannt' END;
		RETURN;
	WHEN SQLSTATE 'VO209' THEN
		-- Zurück auf den Stand vor dem BEGIN: keine neue Sitzung, keine abgelöste.
		RETURN QUERY SELECT NULL::uuid, 'unbekannt'::text;
		RETURN;
	END;

	RETURN QUERY SELECT neu, 'neu'::text;
END;
$$;
