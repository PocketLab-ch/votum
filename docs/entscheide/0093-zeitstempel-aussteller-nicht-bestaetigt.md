# 0093: Ein Zeitstempel ohne hinterlegtes Zertifikat gilt als «Aussteller nicht bestätigt»

- **Status:** gilt
- **Datum:** 2026-12-29
- **Rolle:** Produktentscheid

## Wortlaut

Gewählt wurde im Fragedialog «‹Nicht bestätigt› anzeigen»: Votum schreibt «Unterschrift stimmt, Aussteller nicht
bestätigt», auch in der Hauptaussage und beim Einspielen. Dazu steht, dass Name und Datum aus der Datei selbst stammen.
Das Paket wird nicht abgewiesen. Auch echte alte Stempel eines früheren Dienstes zeigen das, solange sein Zertifikat
nicht hinterlegt ist.

## Anlass

Die Prüfung stellt fest, dass die Unterschrift zum Zertifikat im Stempel passt. Wer das Zertifikat ausgestellt hat,
ist damit nicht gesagt. Die Aussage soll genau so weit gehen wie die Prüfung.

## Alternativen

- **Eine Liste anerkannter Stellen mitliefern:** weniger Hinweise bei alten Paketen, dafür eine Liste, die jemand auf
  Dauer pflegen muss.
- **Als ungültig melden:** bei echten alten Paketen falsch; dort stimmt der Stempel, nur der Dienst ist hier nicht
  hinterlegt.

## Folgen

Bestätigt ist ein Aussteller nur über den Fingerabdruck unter «Äussere Dienste» (`ausstellerBestaetigt`). Beim Holen
eines Stempels ändert sich nichts: Dort bleibt ein nicht hinterlegter Aussteller eine Absage, sobald ein Zertifikat
hinterlegt ist.
