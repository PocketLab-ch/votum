-- 206: Ein eigener Grund, wenn ein Gerät mit der Vollmacht endet
--
-- Endet die Vollmacht einer Person, die selbst nicht stimmberechtigt ist, meldet
-- die Anwendung das Gerät ab, das sie mit einem Ausgabecode angemeldet hat
-- (Produktentscheid 29.12.2026, `docs/entscheide/0089-vollmacht-und-eigenes-geraet.md`). «freigegeben» wäre
-- falsch: Der Satz dazu fordert zur neuen Anmeldung mit der Karte auf, und die
-- Karte gehört der vertretenen Partei.
ALTER TABLE access_session DROP CONSTRAINT IF EXISTS access_session_grund;
ALTER TABLE access_session
	ADD CONSTRAINT access_session_grund
	CHECK (
		(revoked_reason IS NULL)
		OR (revoked_reason = ANY (ARRAY[
			'abgelaufen'::text,
			'abgemeldet'::text,
			'freigegeben'::text,
			'ersetzt'::text,
			'geschlossen'::text,
			'uebernommen'::text,
			'vollmacht_beendet'::text
		]))
	);
