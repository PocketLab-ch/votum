# 0110: Bei zu langem Antrag steht der Ausweg schon am Feld

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Soll der Rat «Kürzen Sie ihn, und legen Sie den vollen Text als Unterlage bei.» auch direkt am Feld stehen, nicht
nur beim Speichern? Gewählt:

> «Ja, auch am Feld (Empfohlen)»

## Was gilt

Bei Antragswortlaut und Inhalt sagen Feld und Server denselben Satz, samt Ausweg. Bei den übrigen Texten nennt die Meldung
nur die Länge: Dort gibt es keine Unterlage, die den vollen Text aufnähme.

## Alternativen

- **Nur beim Speichern:** Wer zu viel einfügt, erfährt am Feld, dass es zu viel ist, aber nicht, wohin damit.

## Folgen

`ALS_UNTERLAGE` in `src/lib/domain/textgrenzen.ts`, dritter Wert von `laengengrenze`.
