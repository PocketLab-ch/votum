# 0094: Was angekündigt ist, bleibt fest; was dazukommt, trägt einen Hinweis

- **Status:** gilt
- **Datum:** 2026-12-30
- **Rolle:** Produktentscheid

## Wortlaut

Zwei Antworten aus einem Fragedialog zur gemeinsamen Traktandenliste:

1. **Neue Traktanden nach der Freigabe:** «Das sollte nur möglich sein, wenn es eine Universalversammlung ist. Ich
   würde die Möglichkeit offen lassen, aber einen Hinweis bei der Sitzungsleitung anzeigen. Votum soll ja nicht
   entscheiden, sondern der Sitzungsleiter höchstens auch hinweisen.»
2. **Falsche oder überholte Traktanden:** «Traktanden, die falsch sind, kann man nicht einfach zurückziehen, sondern
   das wird dann abgearbeitet und wenn das Traktandum drankommt, gibt es dann eine Entscheidung dazu, dass
   festgehalten und protokolliert wurde.»

## Anlass

Zu klären war, was die gemeinsame Traktandenliste eines Abends an einer Versammlung noch ändern darf, deren Einladung
schon freigegeben ist.

## Was gilt

- **Angekündigtes** behält Titel, Wortlaut, Art und Nummer und bleibt auf der Liste. Der Abend ändert es nur in Häusern im Entwurf.
  Ist es falsch oder überholt, ruft die Sitzungsleitung es auf und hält fest, was damit geschieht. Die Reihenfolge
  bleibt bis zum Schluss der Versammlung ein Ordnungsentscheid.
- **Dazugekommenes** nimmt Votum an und sperrt die Abstimmung nicht. Die Sitzungsleitung sieht vor der Abstimmung einen
  Hinweis: ob rechtzeitig angekündigt wurde, sonst die beiden Ausnahmen (Reglement, Universalversammlung). Verlauf und Abschlusspaket nennen, dass es erst
  nach der Freigabe dazukam.
- Nicht berührt ist, was erst **in der laufenden Versammlung** aufgenommen wird: Dafür gelten die Regeln aus den
  Migrationen 127 und 128 weiter, auch die Absage am gemeinsamen Abend.

## Alternativen

- **Nach der Freigabe nichts mehr hinzufügen:** strenger und wie beim einzelnen Traktandum, aber Votum entschiede
  anstelle der Sitzungsleitung. Nicht gewählt.
- **Einen Antrag schon vor dem Eröffnen zurückziehen:** Die Eigentümer sähen es früher. Nicht gewählt; entschieden wird
  an der Versammlung.

## Folgen

`src/lib/domain/angekuendigt.ts` trägt Absage und Hinweis. Als angekündigt gilt, was bei der Freigabe eine feste Nummer
bekam (`released_number`).
