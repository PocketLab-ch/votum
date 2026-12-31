# 0104: Vier Begründungen zu einer Abstimmung haben höchstens 500 Zeichen

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Wie lang darf eine Begründung höchstens sein, die Votum ins Protokoll setzt? Gewählt:

> «500 Zeichen (Empfohlen)»

## Was gilt

Neuabstimmung, Abbruch, Stichentscheid und erfasste Stimme: 500 Zeichen in Maske, Server und Datenbank (Migration 212),
gleich wie die Bemerkung zu einer Weisung (0099). Die Maske schneidet nichts ab, sie sagt es.

## Alternativen

- **1000** oder **2000 Zeichen:** Die Begründung steht in Klammern mitten im Satz; so lang liest ihn niemand mehr.

## Folgen

`BEGRUENDUNG_HOECHSTENS` in `src/lib/domain/textgrenzen.ts`. Die übrigen getippten Gründe einer Versammlung, etwa zum Ausstand, haben dieselbe Grenze (`pruefeGrund`, Migration 213).
