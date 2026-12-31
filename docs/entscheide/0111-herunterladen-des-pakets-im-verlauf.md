# 0111: Das Herunterladen des Abschlusspakets steht im Verlauf

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Soll auch das Herunterladen des Pakets festgehalten werden? Gewählt:

> «Ja, festhalten (Empfohlen)»

## Anlass

Ein einzelnes Stimmblatt ging nur mit Eintrag hinaus, das ganze Paket mit allen Blättern ohne.

## Was gilt

- Jedes Herunterladen steht mit Zeitpunkt, Konto und Prüfsumme des Pakets im Verlauf, ohne Namen aus dem Paket.
- Kein Paket ohne Eintrag: Lässt er sich nicht schreiben, kommt das Paket nicht. Umgekehrt steht der Eintrag auch dann
  da, wenn die Übertragung abbricht.
- Das Herunterladen ist ein Knopf und kein Verweis. Ein blosser Aufruf der Adresse liefert nichts und schreibt nichts.
- Paket und Siegel bleiben unverändert: Der Verlauf im Paket endet beim Versiegeln.

## Alternativen

- **Nein, wie bisher:** Wer alle Blätter auf einmal holt, hinterliesse weniger Spur als wer eines holt.

## Folgen

`abschlusspaket.zip/+server.ts`, die Knöpfe auf der Siegelseite und auf der Löschseite,
`abschlusspaketHeruntergeladen` in `src/lib/domain/verlauf.ts`. Der Verlauf als einzelnes PDF, der Zeitstempel und die
Protokollfassung mit Nachtragssiegel bleiben Verweise ohne Eintrag.

Nicht entschieden ist der zweite Weg zu einem solchen Paket: Ein an der Gemeinschaft eingespieltes Abschlusspaket
(`eingespielt/[eintrag]/paket.zip`) kommt weiterhin über einen Verweis und ohne Eintrag.
