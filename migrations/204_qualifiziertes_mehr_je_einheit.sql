-- 204: «Je Einheit» gilt beim Kopfmehr des qualifizierten Mehrs nur mit eigenem Häkchen
--
-- **Der Anlass** sind Entscheid 0084 und 0087 (Block B des Auftrags
-- `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`). Eine Abweichung vom
-- Gesetz im Reglement muss genügend klar sein, sonst gilt das Gesetz (BGE 144 III
-- 510 E. 2.2.4; SVIT-Kommentar Rz. 105 ad Art. 712g). Ob eine allgemeine Klausel
-- «eine Stimme je Einheit» auch das Kopfmehr des qualifizierten Mehrs erfasst, ist
-- nicht entschieden (`quellen` Frage 25, Nachträge 26. und 27.11.2026); ohne
-- Häkchen zählt Votum dort nach Köpfen.
--
--   qualified_per_unit  true   die Zählung je Einheit gilt auch für das
--                              Kopfmehr des gesetzlichen qualifizierten Mehrs
--                       false  dort zählt je Eigentümer (Vorgabe)
--
-- **Bestand leer** (Entscheid 0087, «Leer»): nach der Rechtslage, wie die
-- Vorgabe für neue Gemeinschaften. Wessen Reglement die Stimme je Einheit klar
-- auch dafür vorsieht, setzt das Häkchen selbst.
--
-- **Gerechnet wird ab der Fassung 2026-12-16** (`QUALIFIZIERT_JE_EINHEIT_AB` in
-- `src/lib/domain/entscheidbaum.ts`). Traktanden älterer Fassungen rechnen
-- weiter wie hergeleitet, je Einheit; für sie wirkt das Häkchen in keine
-- Richtung. Darum bekommen auch bestehende Momentaufnahmen die Vorgabe: Kein
-- Traktandum unter ihnen trägt eine Fassung, an der es wirkt.
--
-- **Eingefroren wie die Zählweise** in `snapshot`; die Zählung liest es von dort
-- (`zaehlweiseFuer`). Am Erfordernis steht es nicht: Typ und Fassung, die darüber
-- entscheiden, stehen dort schon.
ALTER TABLE stweg ADD COLUMN qualified_per_unit boolean NOT NULL DEFAULT false;
-- Wie der Zusatz zu den Nebenobjekten nur bei der Zählung je Einheit
-- (`stweg_nebenobjekte_nur_je_einheit`, Migration 004): Bei einer Kopfstimme je
-- Eigentümer gibt es nichts zu erstrecken.
ALTER TABLE stweg ADD CONSTRAINT stweg_qualifiziert_nur_je_einheit
    CHECK (NOT qualified_per_unit OR head_count_mode = 'per_unit');

ALTER TABLE snapshot ADD COLUMN qualified_per_unit boolean NOT NULL DEFAULT false;
ALTER TABLE snapshot ADD CONSTRAINT snapshot_qualifiziert_nur_je_einheit
    CHECK (NOT qualified_per_unit OR head_count_mode = 'per_unit');
