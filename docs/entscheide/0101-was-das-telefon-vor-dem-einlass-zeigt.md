# 0101: Vor dem Einlass zeigt das Telefon Ablauf und Beschlüsse, nicht die offene Frage

- **Status:** gilt
- **Datum:** 2026-12-30
- **Rolle:** Produktentscheid

## Wortlaut

Frage: Jemand meldet sich mit der Zugangskarte an, ist aber noch nicht eingelassen oder wurde abgelehnt. Soll das Telefon
zeigen, wo die Versammlung steht und was schon beschlossen ist? Gewählt:

> «Ja, wie heute (Empfohlen)»

## Anlass

Dreischritt und Verlauf der Beschlüsse sind Produktentscheide vom 04.09.2026. Offen war, ob sie schon vor dem Einlass
gelten.

## Was gilt

- Wer eine gültige Karte dieser Versammlung hat, sieht das vorherige, das aufgerufene und das nächste Traktandum und die
  verkündeten Beschlüsse, auch wartend oder abgelehnt.
- Die Frage einer offenen Abstimmung, die bisherige Stimme und eine Weisung bekommt nur ein Gerät, dessen Partei als
  anwesend gilt, weder über die Seite noch über den Strom.
- Wer über den Zugang bevollmächtigt, liest die Anträge für seine Weisungen, ausser dem, über den gerade abgestimmt
  wird. Die Weisung dazu bleibt so lange unverändert.

## Alternativen

- **Wartende ja, Abgelehnte nein** und **erst nach dem Einlass:** Wer am Eingang wartet, wüsste nicht, wo die
  Versammlung steht; gezeigt wird nur, was im Saal laut gesagt wurde.

## Folgen

`src/routes/z/+page.server.ts` und `src/routes/z/strom/+server.ts`.
