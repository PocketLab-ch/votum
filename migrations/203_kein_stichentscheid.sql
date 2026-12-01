-- 203: Kein Stichentscheid der Verwaltung in eigener Sache (Block c3f, 27.11.2026).
--
-- **Der Anlass** (Fachfrage C3D-F-2-2; Codeprüfung c3d, H1; Entscheid des
-- Auftraggebers 27.11.2026): Bei ihrer Entschädigung, einem Vertrag mit ihr
-- oder ihrer Entlastung ist die Verwaltung als Eigentümerin vom Stimmrecht
-- ausgeschlossen (BGE 134 III 481 E. 3.6; SVIT-Kommentar 2023, Rz. 145 ad
-- Art. 712q), und den Stichentscheid kann sie dann nach der Folgerung der
-- Fachprüfung nicht geben. Bisher kannte der Durchgang nur «Annahme» und
-- «Ablehnung» durch die Person; wer die Ablehnung wählte, schrieb «entschied
-- nach dem Reglement der Verwalter» ins Protokoll, einen Entscheid, den sie
-- nicht geben konnte.
--
-- **Der dritte Wert `excluded`** hält fest, dass es keinen Stichentscheid gab.
-- Die Folge ist die des Gesetzes: Bei Stimmengleichheit ist der Beschluss
-- nicht gefasst, der Antrag abgelehnt. `tie_break_by` nennt dann, wer das
-- festgestellt hat, nicht wer entschieden hat; der Zeitpunkt belegt wie
-- sonst, dass es nach dem Schliessen geschah.
--
-- Nur bei der Regel «der Verwalter entscheidet» (auch als zweite Stufe nach
-- den Wertquoten). Beim Vorsitz bleibt der Wechsel des Vorsitzes für das
-- Traktandum der Weg (Hauslinie, Nachtrag 07.10.2026); die Schranke steht in
-- der Anwendung (`haltStichentscheidFest`), weil die Regel an der
-- Momentaufnahme hängt und nicht an der Zeile.

ALTER TABLE voting_round DROP CONSTRAINT voting_round_stichentscheid_wahl;
ALTER TABLE voting_round ADD CONSTRAINT voting_round_stichentscheid_wahl
    CHECK (tie_break_choice IS NULL OR tie_break_choice IN ('yes', 'no', 'excluded'));

-- Ohne Stichentscheid gibt es keine Person im Vorsitz, die ihn mit eigenem
-- Eigentum gegeben hätte (Migration 150).
ALTER TABLE voting_round ADD CONSTRAINT voting_round_kein_stichentscheid_ohne_eigentuemer
    CHECK (NOT (tie_break_by_owner AND tie_break_choice = 'excluded'));

COMMENT ON COLUMN voting_round.tie_break_choice IS
    'Entscheid bei Stimmengleichheit, wo das Reglement ihn einer Person zuweist: yes, no, oder excluded, wenn die Verwaltung in eigener Sache keinen Stichentscheid gibt (Migration 203).';
COMMENT ON COLUMN voting_round.tie_break_by IS
    'Wer entschieden hat, bei excluded wer festgestellt hat, dass es keinen Stichentscheid gibt; im Protokoll der Nachweis.';
