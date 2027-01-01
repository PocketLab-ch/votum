# 0112: Ein langer Antrag steht im Beamer-PDF ganz

- **Status:** gilt
- **Datum:** 2027-01-01
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Was soll die PDF-Fassung der Traktandenliste für den Beamer bei einem langen Antrag zeigen? Gewählt:

> «Ganz, auf mehreren Seiten (Recommended)»

## Was gilt

Der Antrag läuft auf der nächsten Seite weiter, bei 5000 Zeichen über vier bis fünf Seiten. Im Saal steht derselbe Wortlaut
wie in der Einladung. Der Inhalt bleibt wie bisher der Liste vorbehalten.

## Alternativen

- **Nur die Kurzfassung, wo es eine gibt:** Ruhiger im Saal, aber abgestimmt wird über den Wortlaut.
- **Kurzfassung nur bei langem Antrag:** Zwei gleichartige Traktanden sähen verschieden aus, je nach Länge.

## Folgen

`fliesse` in `src/lib/server/pdf/basis.ts`, Prüfung in `tests/domain/pdf-vollstaendig.test.ts`.
