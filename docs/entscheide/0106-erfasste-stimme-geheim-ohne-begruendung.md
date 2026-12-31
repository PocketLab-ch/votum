# 0106: Bei geheimer Abstimmung steht die erfasste Stimme ohne Begründung im Protokoll

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Was soll bei geheimer Abstimmung im Protokoll stehen, wenn die Sitzungsleitung eine Stimme erfasst? Gewählt:

> «Zeile ohne Begründung (Empfohlen)»

## Was gilt

«Für [Name] erfasste die Sitzungsleitung die Stimme.» Dass sie es tat, steht im Protokoll; warum, im Verlauf für Leitung
und Verwaltung. Bei offener Abstimmung bleibt die Begründung im Protokoll.

## Alternativen

- **Zeile ganz weglassen:** Wer das Protokoll liest, erführe nicht, dass die Leitung eine Stimme erfasst hat.
- **Name und Begründung**, dazu nur der Hinweis am Feld.

## Folgen

`src/lib/domain/protokoll.ts`. Der Hinweis am Feld bleibt, denn die Begründung steht weiter im Verlauf.
