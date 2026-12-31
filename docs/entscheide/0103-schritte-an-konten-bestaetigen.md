# 0103: Schritte, die Zugang geben, verlangen eine Bestätigung

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Vor welchen Schritten der Verwaltung soll Votum die eigene Anmeldung nochmals bestätigen lassen? Gewählt:

> «Alles, was Zugang gibt (Empfohlen)»

Frage: Wie bestätigen Verwaltungskonten ohne eigenes Kennwort? Gewählt:

> «Neu bei [der zentralen Anmeldung] anmelden (Empfohlen)»

Dazu, statt der vorgeschlagenen zehn Minuten:

> «Stelle anstelle von 10 Minuten 15 Minuten ein. Oder 15 Minuten ohne Interaktion mit dem Tool.»

## Was gilt

- Bestätigt wird vor: Konto anlegen, Kennwort setzen, Rolle ändern, Adresse ändern, erste Anmeldung öffnen, wieder in
  Dienst stellen. Frei bleibt, was Zugang nimmt, vor allem «Ausser Dienst stellen».
- Die Bestätigung gilt 15 Minuten ab der Eingabe, fest. Mit jeder Handlung verlängert, liesse sie sich an einem offen
  stehenden Gerät beliebig lange erhalten.
- Sie gilt für die Sitzung, in der sie geschah, nicht für das Konto.
- Über die zentrale Anmeldung zählt nur eine, die nach dem Beginn der Bestätigung geschah; 60 Sekunden davor
  sind erlaubt, weil Uhren abweichen. Massgebend ist die Zeit, die
  der Dienst selbst nennt (`auth_time`); nennt er keine, gilt sie nicht.

## Alternativen

- **Nur bei Verwaltungskonten:** weniger Rückfragen, Konten der Sitzungsleitung blieben ohne.
- **Nirgends.**
- Ohne Kennwort: **zuerst eines setzen lassen** (ein Verwaltungskonto ohne Kennwort käme so nicht weiter) oder **ohne
  Bestätigung**.

## Folgen

`src/lib/server/bestaetigung.ts`, `user_session.confirmed_at` (Migration 212), `/betreiber/benutzer`. Ist der zentrale
Dienst nicht erreichbar, kann ein Konto ohne Kennwort gerade nicht bestätigen.
