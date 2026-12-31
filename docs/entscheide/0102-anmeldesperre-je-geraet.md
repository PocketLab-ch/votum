# 0102: Fehlversuche von fremden Geräten halten ein bekanntes nicht auf

- **Status:** gilt
- **Datum:** 2026-12-30
- **Rolle:** Produktentscheid

## Wortlaut

Gewählt im Fragedialog: «Beheben». Vorgelegt war: An einem Gerät, an dem sich das Konto schon angemeldet hat, zählen
für die Sperre nur noch die Fehlversuche von diesem Gerät.

## Was gilt

- Die Sperre nach Benutzername (5 Fehlversuche in 15 Minuten, 30 Sekunden bis 5 Minuten) rechnet an einem bekannten
  Gerät mit den Versuchen von dort. An jedem anderen Gerät zählen alle.
- Dazu gilt eine Obergrenze über alle bekannten Geräte und Sitzungen des Kontos zusammen: ab 15 Fehlversuchen in 15
  Minuten dieselbe Staffelung. Versuche von unbekannten Geräten zählen dort nicht.
- Unter «Mein Konto» und beim Bestätigen (0103) steht die laufende Sitzung für das Gerät.
- Welche Geräte bekannt sind, sagt 0092; dessen Satz «Die Sperre je Konto gilt auch dort weiter» gilt mit dieser Zählung.

## Alternativen

- **Überall dieselben Versuche zählen**, ohne Rücksicht auf das Gerät.

## Folgen

`login_attempt.device_hash` (Migration 212), `src/lib/server/anmeldeversuche.ts`. Auf einem neuen Gerät wartet die Person
weiterhin; deshalb bleibt der Rat, sich vor der Versammlung einmal dort anzumelden.
