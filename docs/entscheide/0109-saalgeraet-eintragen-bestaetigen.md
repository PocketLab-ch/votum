# 0109: Ein Saalgerät eintragen verlangt eine Bestätigung

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Soll das Eintragen eines Saalgeräts dieselbe Bestätigung verlangen wie ein neues Konto oder ein neues Kennwort?
Gewählt:

> «Ja, beim Eintragen (Empfohlen)»

## Was gilt

- An ein eingetragenes Gerät lässt sich eine ganze Versammlung samt Eigentümerliste abgeben. Der Eintrag verlangt deshalb
  die Bestätigung aus Entscheid 0103: eigenes Kennwort oder neue zentrale Anmeldung, 15 Minuten, je Sitzung.
- Wer sich bei den Konten bestätigt hat, ist es auch hier, und umgekehrt.
- Ohne Rückfrage bleiben das Widerrufen und das Einrichten des eigenen Geräts.

## Alternativen

- **Nein, wie bisher:** Es bliebe beim Vergleich der Fingerabdrücke und beim Eintrag im Verlauf.

## Folgen

`/betreiber/saalgeraete`, `src/lib/components/Bestaetigung.svelte`, `BESTAETIGUNGSSEITEN` in
`src/lib/domain/bestaetigung.ts`.
