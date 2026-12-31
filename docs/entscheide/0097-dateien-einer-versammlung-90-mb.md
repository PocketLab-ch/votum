# 0097: Alle Dateien einer Versammlung zusammen bis 90 MB, ein Blatt liegt einmal im Paket

- **Status:** gilt; ersetzt die Paketgrenze von 50 MB (Produktentscheid 15.10.2026)
- **Datum:** 2026-12-30
- **Rolle:** Produktentscheid

## Wortlaut

Zur ersten Frage, 40 MB für alle Dateien:

> «wenn Anträge noch mit beigelegt werden oder werden Anträge der Eigentümer mit in Votum abgelegt, dann könnten
> 40 Megabyte unter Umständen etwas knapp sein. Was empfiehlst du?»

Danach gewählt: «90 MB, davon 75 für Unterlagen (Empfohlen)». Und zu einem Blatt, das für mehrere Vollmachten gilt:
«Einmal, mit allen Namen (Empfohlen)».

## Anlass

Das Abschlusspaket enthält jede Unterlage und jeden Nachweis im Original. Zu klären war, wie gross das zusammen werden
darf, damit die eigene Prüfseite das Paket immer lesen kann.

## Was gilt

- Unterlagen (Anträge, Offerten, Pläne) zusammen höchstens 75 MB, mit den Nachweisen zu Vollmachten zusammen 90 MB,
  höchstens 500 Dateien. Eine einzelne Datei bleibt bei 10 MB.
- Die Prüfseite und das Einspielen lesen Pakete bis 100 MB. Die 10 MB dazwischen sind für das, was Votum selbst
  dazulegt.
- Die Absage kommt beim Anhängen und nennt den Ausweg: eine kleinere Datei, am Einlass «Das Original liegt mir vor».
  Versiegeln lässt sich eine geschlossene Versammlung immer.
- Ein Blatt für mehrere Vollmachten liegt einmal im Paket; das Inhaltsverzeichnis nennt alle Vollmachten, für die es
  gilt. Es zählt auch einmal. Versiegelte Pakete bleiben, wie sie sind.

## Alternativen

- **40 MB, davon 30 für Unterlagen:** am Betrieb wäre nichts zu ändern gewesen, bei vielen gescannten Beilagen aber zu
  knapp.
- **Eine gemeinsame Zahl ohne Vorbehalt:** Unterlagen lassen sich nach der Freigabe nicht mehr entfernen; am Einlass
  liesse sich kein Platz mehr schaffen.

## Folgen

`src/lib/paketgrenze.ts` trägt die Zahlen, `src/lib/server/anhangsplatz.ts` die Prüfung. `BODY_SIZE_LIMIT` steht auf
102M, ein Proxy davor muss ebenso viel durchlassen. Mehr als 52 MB nehmen nur Prüfseite und Einspielen an, höchstens
zwei zugleich, die übrigen warten (`src/lib/server/reihe.ts`); heruntergeladen wird als Strom. So genügt dem Container
weiterhin 1 GB: Zwölf gleichzeitige Prüfungen zu je 89 MB brauchten rund 700 MB (gemessen am 30.12.2026).
