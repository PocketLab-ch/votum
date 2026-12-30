# 0089: Solange eine Vollmacht gilt, stimmt nur die bevollmächtigte Person

- **Status:** gilt
- **Datum:** 2026-12-29
- **Rolle:** Produktentscheid

## Wortlaut

Gewählt wurden drei Vorschläge aus einem Fragedialog:

1. **Zu Hause, Vollmacht erteilt:** «Nein, gesperrt». Solange die Vollmacht gilt, stimmt nur die bevollmächtigte
   Person; dasselbe gilt für die Zustimmung als Betroffene. Eine dritte Person stimmt weiter mit dem Code, den die
   Sitzungsleitung ihr im Saal gibt.
2. **Abhaken in der Häkchenliste:** «Ja, bei neuem Häkchen». Die eigene Vollmacht endet, wenn die Partei bisher als
   abwesend galt. Wer schon als vertreten gilt, ist vorangekreuzt; dort ändert das Speichern nichts.
3. **Gerät einer dritten Person:** «Ja, mit Hinweis». Endet die Vollmacht, wird das Gerät sofort abgemeldet, ein
   offener Code verfällt, und die Sitzungsleitung liest es.

## Anlass

Zu klären war, wer eine Stimme ausübt, wenn die Partei eine Vollmacht erteilt hat und selbst ein Gerät besitzt.

## Recht

Der Widerruf bleibt jederzeit möglich (OR Art. 34 Abs. 1). Damit er gegenüber der Gemeinschaft wirkt, muss die
Sitzungsleitung davon wissen (Art. 34 Abs. 3, Art. 37 Abs. 2). Votum nimmt eine Stimme am Gerät der vertretenen Partei
nicht an und wertet den Versuch nicht als Widerruf, sondern verweist an die Sitzungsleitung. Das ist eine Regel des
Werkzeugs; ob in einem solchen Versuch rechtlich ein Widerruf läge, ist nicht belegt. Wer nicht im Saal ist, könnte
auch nach einem Widerruf nicht am Gerät stimmen (ZGB Art. 712p Abs. 1: «anwesend oder vertreten»). Das eigene
Erscheinen behandelt Votum als Widerruf; das ist naheliegend, aber nicht belegt.

## Alternativen

- **Die letzte Stimme zählt, egal von wem:** Es bliebe offen, wer für die Partei stimmt.
- **Vertretene in der Häkchenliste weglassen:** kein Versehen möglich, aber ein Schritt mehr am Eingang.
- **Nur ein Hinweis an die Sitzungsleitung:** Bis sie das Gerät freigibt, stimmt die dritte Person weiter.

## Folgen

`src/lib/server/ausuebung.ts` prüft Stimme, Veto und Anzeige. Ein Gerät gilt nur dann als das der dritten Person, wenn
es über einen Ausgabecode kam, der nach dem Bestätigen der Vollmacht ausgegeben und eingelöst wurde. Ein vorher
ausgegebener, noch offener Code verfällt mit dem Bestätigen.
