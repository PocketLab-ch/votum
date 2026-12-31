# 0108: Die Anbindung an die Verwaltungssoftware gehört einem Betreiber

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Votum fragt mit einem einzigen Zugang für die ganze Installation. Wie wird das bei mehreren Verwaltungen geregelt?
Gewählt:

> «Einer Verwaltung zuordnen (Empfohlen)»

## Was gilt

- Gibt es nur einen Betreiber, gehört die Anbindung ihm; einzurichten ist nichts.
- Bei mehreren nennt `VERSAMMLUNG_IMMOTOOL_BETREIBER` die Kennung. Fehlt sie, benutzt die Anbindung niemand.
- Die Liste der Liegenschaften sieht nur die Verwaltung, die auch übernehmen darf.

## Alternativen

- **Bei mehreren abschalten**, für alle.
- **Später**, erst die Liste für die Sitzungsleitung schliessen.

## Folgen

`gehoertBetreiber` in `src/lib/server/immotool.ts`, Migration 212.
