# 0098: Am eigenen Gerät lässt sich eine Angabe zwanzigmal ändern

- **Status:** gilt
- **Datum:** 2026-12-30
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Wie oft darf jemand am Telefon seine Stimme im selben Durchgang ändern? Gleiches gilt für Weisungen und die
Zustimmung als Betroffene. Gewählt:

> «20-mal (Empfohlen)»

## Anlass

Jede Änderung bleibt als eigene Zeile stehen, damit später belegbar ist, was wann galt. Zu klären war, ob es dafür eine
Obergrenze braucht. Auf Dev waren es höchstens vier Stimmen je Einheit und Durchgang.

## Was gilt

- Wer dasselbe nochmals absendet, ändert nichts: Es entsteht keine Zeile, und es zählt nicht. Das gilt auch für die
  Sitzungsleitung und für die Weisung einer Mitgliedsgemeinschaft.
- Dieselbe Wahl gilt als neu, wenn sich seither die Anwesenheit oder Vertretung der Partei geändert hat: Bei nicht
  Angekündigtem zählt, wer im Augenblick der Stimme da war.
- Die erste Angabe ist keine Änderung. Gezählt wird je ausübende Partei: Was eine andere Partei als Vertretung
  ändert, nimmt der vertretenen nichts. Eine dritte Person stimmt am Gerät der vertretenen Partei und zählt mit ihr. Bei Stimme und Zustimmung je Durchgang, bei der Vollmacht über den persönlichen Zugang je
  Versammlung, bei den Weisungen je Vollmacht.
- Danach gilt die letzte Angabe. Die Absage nennt den Weg, der bleibt: bei Stimme und Zustimmung die Sitzungsleitung,
  bei der Vollmacht die Bewirtschaftung; für beide gilt keine Zahl. Weisungen gibt nur, wer die Vollmacht erteilt: Vor
  der Versammlung lässt sie sich zurücknehmen und neu erteilen, während der Versammlung kommt man selbst.
- Bestätigt jemand am eigenen Gerät, was die Sitzungsleitung erfasst hat, ist das eine neue Angabe.

## Alternativen

- **10-mal:** Wer unsicher hin und her wechselt, stösst eher an.
- **50-mal:** kaum spürbar, aber mehr Zeilen je Gerät.

## Folgen

`src/lib/domain/aenderungsgrenze.ts`. Der Verlauf wird beim Versiegeln bis zum Ende gelesen, gleich wie lang er ist.
