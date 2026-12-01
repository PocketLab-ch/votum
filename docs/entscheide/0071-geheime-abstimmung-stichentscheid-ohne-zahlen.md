# 0071: Bei geheimer Abstimmung nennt auch der Hinweis zum Stichentscheid keine Zahlen

- **Status:** gilt
- **Datum:** 2026-11-19
- **Rolle:** Auftraggeber

## Wortlaut

Frage aus K3, Block B, der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md` (Erhebung
N13): Entscheidet bei Gleichstand eine Person, zeigt der Hinweis an die Leitung den Gleichstand mit
Zahlen, und das Auswertungs-PDF druckt ihn; bei Wertquoten liesse sich daraus auf einzelne Stimmen
schliessen. Gewählte Antwort:

> «Zahlen weglassen (Empfohlen): Bei geheimer Abstimmung steht nur ‹Gleichstand›, bei Köpfen und
> Wertquoten, im Hinweis und im PDF. Kleiner Bau, kein neuer Rechtssatz.»

## Anlass

Das Protokoll liess die Zahlen bei geheimer Abstimmung schon weg (Ä-38, Produktentscheid
28.09.2026: «nur erreicht / nicht erreicht»), der Hinweis an die Leitung nicht, und das PDF druckt
die Hinweise ungefiltert (`src/lib/server/pdf/auswertung.ts`).

## Was gilt

Bei geheimer Abstimmung nennen alle Hinweise zum Gleichstand (Stichentscheid einer Person, offen
und entschieden, nach Köpfen und nach Wertquoten; Stichentscheid nach Wertquoten; Handzählung)
keine Zahlen. Der Entscheidweg bleibt im Satz.
