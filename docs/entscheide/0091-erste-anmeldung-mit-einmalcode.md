# 0091: Die erste Anmeldung über Authentik verlangt einen Einmalcode der Verwaltung

- **Status:** gilt
- **Datum:** 2026-12-29
- **Rolle:** Produktentscheid
- **Ersetzt:** den Entscheid vom 15.09.2026, statt eines Einmalgeheimnisses nur ein Zeitfenster zu führen

## Wortlaut

Gewählt wurde im Fragedialog «Einmalcode verlangen»: Beim Anlegen des Kontos zeigt Votum der Verwaltung einmal einen
Code. Sie gibt ihn der neuen Person auf einem zweiten Weg. Diese tippt ihn bei der ersten Anmeldung ein, danach nie
wieder. Adresse und Frist gelten zusätzlich.

## Anlass

Welche Angaben jemand in Authentik selbst ändern darf, entscheidet der Betreiber von Authentik; Votum erfährt es nicht.
Votum wird auch von anderen betrieben. Die erste Anmeldung soll deshalb nicht allein von diesen Angaben abhängen.

## Alternativen

- **Die Verwaltung bestätigt jede erste Anmeldung:** kein Code nötig, aber die Person wartet, bis jemand reagiert.
- **Sich auf die Einstellung in Authentik verlassen:** kein Handgriff mehr, aber ein fremdes Verzeichnis entscheidet
  über Konten in Votum.

## Folgen

Der Code hat zwölf Zeichen, gespeichert wird nur sein Prüfwert. Jedes Öffnen des Fensters ergibt einen neuen. Fenster,
die vor Migration 207 offenstanden, sind zu und werden bei Bedarf neu geöffnet. Nach zehn falschen Codes nimmt Votum von
dieser Person bis zum Ende der Frist von zehn Minuten keinen mehr an.
