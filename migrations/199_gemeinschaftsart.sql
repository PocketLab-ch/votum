-- 199: Die Art der Gemeinschaft, Stockwerkeigentum oder Miteigentum
--
-- **Der Anlass** ist Entscheid 0066 (Auftraggeber, 19.11.2026, «Art und eigene
-- Regel»): Am gemeinsamen Abend tagt neben einem Stockwerkeigentum oft eine
-- Miteigentümergemeinschaft, etwa eine Einstellhalle auf eigenem Grundstück.
-- Für sie gilt Art. 712p ZGB nicht; massgebend ist ihre Nutzungs- und
-- Verwaltungsordnung (Art. 647 ZGB; Rz. 26 bis 27a ad Art. 712b; Fachprüfung
-- 17.11.2026, F4). Bis hierher stellte Votum jede Gemeinschaft nach Art. 712p
-- fest und meldete bei einer Halle mit zu wenigen Anwesenden «nicht
-- beschlussfähig», wo ihre Ordnung milder ist.
--
-- **Vorgabe Stockwerkeigentum**, auch für den Bestand: So hat Votum bisher jede
-- Gemeinschaft behandelt, und ein Wechsel ist eine bewusste Angabe mit Folgen
-- für die Feststellung, keine Vermutung aus den Daten.
--
-- Was die Art bewirkt, steht im Kern (`domain/beschlussfaehigkeit.ts`) und beim
-- Laden der Regel (`leseAnwesenheitsregeln` in `server/reglement.ts`), nicht
-- hier.

ALTER TABLE stweg ADD COLUMN gemeinschaftsart text NOT NULL DEFAULT 'stockwerkeigentum';

ALTER TABLE stweg ADD CONSTRAINT stweg_gemeinschaftsart_wert
    CHECK (gemeinschaftsart IN ('stockwerkeigentum', 'miteigentum'));

COMMENT ON COLUMN stweg.gemeinschaftsart IS
    'Stockwerkeigentum (Art. 712a ff. ZGB) oder gewöhnliches Miteigentum (Art. 646 ff. ZGB, Entscheid 0066). Bei Miteigentum gilt Art. 712p nicht; die Beschlussfähigkeit folgt der hinterlegten Regel der Ordnung, die auch milder sein darf (Migration 199).';

-- **Die Untergrenze «mindestens aber zwei» gilt nur im Stockwerkeigentum**
-- (Art. 712p Abs. 1 und 3). Eine Ordnung im Miteigentum kann sie weglassen;
-- mit der Schranke aus Migration 010 wäre deren Regel nicht speicherbar. Die
-- Datenbank hält deshalb nur noch, dass jemand da sein muss. Die Zwei beim
-- Stockwerkeigentum hält der Kern (`pruefeErschwerung`); eine Schranke der
-- Datenbank darüber müsste die Art aus `stweg` lesen, und das kann ein CHECK
-- nicht.
ALTER TABLE bylaw_attendance_rule DROP CONSTRAINT bylaw_attendance_untergrenze;
ALTER TABLE bylaw_attendance_rule ADD CONSTRAINT bylaw_attendance_untergrenze CHECK (min_heads >= 1);

-- **Die Feststellung hält fest, dass sie eine Miteigentümergemeinschaft
-- betraf**: `ordnung` nach der eingetragenen Regel ihrer Ordnung,
-- `miteigentum` ohne eine solche. Ohne die Werte stünde sie als «gesetz» oder
-- «reglement» da, und Protokoll und Leitung nennten Art. 712p und
-- «Stockwerkeigentümer»; die Art der Gemeinschaft von heute zu lesen, hiesse,
-- eine festgehaltene Feststellung mit einer späteren Einstellung umzuschreiben
-- (`Feststellungsgrundlage` in `domain/beschlussfaehigkeit.ts`).
ALTER TABLE quorum_finding DROP CONSTRAINT IF EXISTS quorum_finding_basis_check;
ALTER TABLE quorum_finding ADD CONSTRAINT quorum_finding_basis_check
    CHECK (basis IN ('gesetz', 'reglement', 'ordnung', 'miteigentum'));
ALTER TABLE quorum_finding DROP CONSTRAINT quorum_finding_fundstelle;
ALTER TABLE quorum_finding ADD CONSTRAINT quorum_finding_fundstelle CHECK (
    (basis IN ('gesetz', 'miteigentum'))
    OR (basis IN ('reglement', 'ordnung') AND reference IS NOT NULL AND length(btrim(reference)) >= 1)
);
