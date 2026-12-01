-- 200: «In jedem Fall beschlussfähig» als Regel der Ordnung im Miteigentum
--
-- Eigene Migration und nicht in 199, weil 199 auf Dev schon ausgeführt war
-- (AD-14, `migrate.ts` prüft die Prüfsumme). Aus demselben Grund steht dort
-- weiter `DROP CONSTRAINT IF EXISTS quorum_finding_basis_check` (Codeprüfung zu
-- N6, C-13): Die Schranke heisst so, auf Dev nachgemessen am 19.11.2026; das
-- `IF EXISTS` verdeckt dort also nichts.
--
-- **«In jedem Fall beschlussfähig» ist eine eigene Regel, kein leeres Feld**
-- (Fachprüfung 19.11.2026, MF-6; Laienprüfung L-5). Viele Ordnungen erklären
-- die zweite Versammlung «in jedem Fall» für beschlussfähig. Ohne eigenen
-- Eintrag blieb das Feld leer, und Einladung und Protokoll sagten dann, aus der
-- Ordnung sei nichts erfasst, wo sie gerade etwas Ausdrückliches sagt. Votum
-- rechnet dann keine Schwelle und nennt die Fundstelle. Die Zahlen der Zeile
-- tragen dann nichts; damit keine Schwelle darin steht, die jemand liest, sind
-- sie auf die kleinsten Werte festgelegt. Nur im Miteigentum zulässig; das
-- hält der Kern (`pruefeErschwerung`), weil ein CHECK die Art nicht lesen kann.
ALTER TABLE bylaw_attendance_rule ADD COLUMN always_quorate boolean NOT NULL DEFAULT false;
ALTER TABLE bylaw_attendance_rule ADD CONSTRAINT bylaw_attendance_in_jedem_fall CHECK (
    NOT always_quorate
    OR (head_numerator = 1 AND head_denominator = 100 AND quota_numerator IS NULL AND min_heads = 1)
);

-- Die Feststellung nimmt es mit, aus demselben Grund wie die Grundlage in 199:
-- Das Protokoll sagt «in jedem Fall», auch wenn die Regel später geändert wird.
ALTER TABLE quorum_finding ADD COLUMN always_quorate boolean NOT NULL DEFAULT false;
ALTER TABLE quorum_finding ADD CONSTRAINT quorum_finding_in_jedem_fall CHECK (
    NOT always_quorate OR basis = 'ordnung'
);
