# 0105: Abmelden gilt für Votum, danach verlangt es das Kennwort neu

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Was soll das Abmelden bewirken? Gewählt:

> «Nur Votum (Empfohlen)»

Die gewählte Möglichkeit lautete: «Nach dem Abmelden verlangt Votum an diesem Gerät bei der nächsten Anmeldung über
Authentik wieder das Kennwort. Andere Programme an derselben Anmeldung bleiben offen, auch am gemeinsamen Notebook.»

## Was gilt

Nach dem Abmelden, bei der Bewirtschaftung wie am Zugang der Eigentümer, trägt das Gerät einen Keks, bis sich dort jemand über Authentik angemeldet hat, höchstens 90 Tage, je einen
für die Anmeldung der Bewirtschaftung und den Zugang der Eigentümer. So
lange verlangt jeder Anlauf die Anmeldemaske (`prompt=login` und `max_age`), und eine Anmeldung von vor dem Abmelden gilt nicht, sofern
der Dienst ihren Zeitpunkt nennt.

## Alternativen

- **Überall abmelden:** beendet auch die übrigen Programme und verlangt eine Einrichtung beim Dienst.

## Folgen

`src/lib/server/abmeldekekse.ts`. Wer das gemeinsame Notebook weitergibt, meldet sich beim zentralen
Dienst zusätzlich selbst ab, wenn dort weitere Programme offen sind.
