# 0100: Leinwand und Telefone nennen beim Ergebnis keine Namen

- **Status:** gilt
- **Datum:** 2026-12-30
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Verlangt ein Antrag die Zustimmung einer betroffenen Person und fehlt sie, soll die Leinwand die Person nennen?
Gewählt:

> «Nie Namen an der Wand»

## Anlass

Der Plan zur Zustimmung Betroffener vom 25.09.2026 (Abschnitt 7) und die Regel AD-11 («nie ein Name, nie ein
Stimmverhalten») sagten dazu Verschiedenes. Es gilt AD-11.

## Was gilt

- Leinwand, Präsentationssicht, die Wand des gemeinsamen Abends, die Ströme und die Telefone sagen nur, dass eine
  Zustimmung oder Unterschrift fehlt. Wie sich jemand geäussert hat, steht dort auch ohne Namen nicht: Bei einer
  einzigen Betroffenen wüsste jeder, wer gemeint ist.
- Leitung, Auswertung und Protokoll nennen Namen und Grund.

## Alternativen

- **Namen im eigenen Haus, am gemeinsamen Abend nicht:** zwei Regeln für dieselbe Anzeige.

## Folgen

`versammlungsstand.ts` bildet den Satz mit `namentlich: false`. `tests/db/zugang-saal.test.ts` liest den Inhalt der
Nachrichten für jede Form der Zustimmung.
