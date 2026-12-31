# 0099: Antrag, Inhalt, Protokoll und Bemerkung haben eine Höchstlänge

- **Status:** gilt
- **Datum:** 2026-12-30
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Wie lang dürfen die Texte höchstens sein? Gewählt:

> «Mittel (Empfohlen)»

Die gewählte Möglichkeit lautete: «Antrag 5000 Zeichen, Inhalt 20 000, Protokoll 500 000 (rund 160 Seiten), Bemerkung
500. Lässt Raum für einen Reglementsartikel als Antrag; Längeres gehört als Unterlage angehängt.»

## Anlass

Diese Texte stehen auf der Einladung, an der Wand, im Protokoll und im Abschlusspaket. Ohne Grenze
macht ein einziger übergrosser Text jedes davon unlesbar oder langsam. Die Zahlen liegen weit über dem, was ein
gewöhnlicher Antrag und ein gewöhnliches Protokoll brauchen.

## Was gilt

Dieselben Zahlen in Maske, Server und Datenbank (Migration 210), auch am gemeinsamen Abend. Die Maske schneidet nichts
ab: Zu langer Text bleibt stehen, das Feld sagt es, und abgeschickt wird erst, wenn er passt. Die Kurzfassung bleibt bei
600. Am Protokoll steht in der Datenbank das Vierfache; dort gilt die Zahl für den bearbeiteten Text; den Entwurf setzt Votum selbst zusammen, und er scheitert nicht
an ihr. Ein längerer Entwurf lässt sich in Schritten kürzen.

## Alternativen

- **Knapp** (Antrag 2000, Inhalt 10 000, Protokoll 200 000): Eine Reglementsänderung passt nicht als Antrag.
- **Weit** (Antrag 20 000, Inhalt 50 000, Protokoll 1 000 000): Die PDF brauchen entsprechend länger.

## Folgen

`src/lib/domain/textgrenzen.ts` trägt die Zahlen.
