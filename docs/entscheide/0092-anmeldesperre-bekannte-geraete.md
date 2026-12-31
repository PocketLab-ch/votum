# 0092: Die Anmeldesperre nach Anschluss nimmt bekannte Geräte aus

- **Status:** gilt, ergänzt durch 0102 (Fehlversuche von unbekannten Geräten zählen an einem bekannten nicht)
- **Datum:** 2026-12-29
- **Rolle:** Produktentscheid

## Wortlaut

Gewählt wurde im Fragedialog «Bekannte Geräte ausnehmen»: Ein Gerät, auf dem sich jemand schon einmal erfolgreich
angemeldet hat, wird für dieses Konto wiedererkannt und von der Adresssperre nicht getroffen. Die Sperre je Konto gilt
auch dort weiter. Auf einem ganz neuen Gerät wartet die Leitung im Störfall weiterhin. Dazu warnt Votum beim Start, wenn
es hinter einem Proxy ohne die nötige Adresseinstellung läuft.

## Anlass

Die Sperre nach Anschluss trifft alle hinter derselben Adresse. Im Saal sind das auch Gäste und Sitzungsleitung.

## Alternativen

- **Nur bremsen, nie sperren:** niemand wird ausgesperrt, aber wer viele Konten mit Geduld durchprobiert, kommt weiter.
- **So lassen:** Die Leitung weicht im Störfall auf Authentik oder mobile Daten aus.

## Folgen

Das Gerät trägt einen Keks ohne weitere Wirkung; er gilt 180 Tage ab der letzten Anmeldung und übersteht Abmelden und
Kennwortwechsel. Über IPv6 zählt das Netz (/64) als ein Anschluss.
