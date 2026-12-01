# 0079: Die Ausnahmen der Satzlänge für eingefrorene Fassungen bleiben; der Textwächter misst alle Fassungen gleich

- **Status:** gilt
- **Datum:** 2026-11-20
- **Rolle:** Auftraggeber

## Wortlaut

Frage aus K5 Gruppe 2 der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md`: Die Fassung 2026-11-29
kürzt die langen Sätze aus `quorum-2026-11-13.ts`, `-11-14.ts` und `-11-21.ts`. Die eingefrorenen Dateien
tragen sie aber weiter als exportierte Konstanten, und `scripts/check-texte.mjs` misst jede Datei unter `src/`;
die 15 Zeilen in `scripts/texte-ausnahmen.tsv` bleiben deshalb nötig. Sollen sie bleiben, oder soll der Wächter
Fassungen, die nicht mehr `AKTUELLE_FASSUNG` sind, anders behandeln? Gewählte Antwort, wie empfohlen:

> So lassen. Eingefrorene Fassungen zeigen für ihre Traktanden, was damals galt; die Ausnahmeliste ist
> Buchhaltung, die niemand sieht, und ein Umbau des Wächters bringt den Nutzern nichts.

## Was daraus folgt

- Kein Bau. Eine neue Fassung kürzt lange Sätze für neue Traktanden; die Zeilen der Vorfassungen bleiben in
  der tsv, mit Grund in der Zeile.
- Gegenprobe (20.11.2026, Prüfschritt K5 Gruppe 2): Ohne die Zeile zur Vorher-Konstante aus
  `quorum-2026-11-21.ts` meldet `check:texte` den Satz mit 196 Zeichen.

## Alternativen

- **Wächter misst nur die aktuelle Fassung:** eigener Wächterauftrag, die tsv würde kürzer; nicht gewählt.
