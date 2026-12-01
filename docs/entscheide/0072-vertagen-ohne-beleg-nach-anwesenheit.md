# 0072: Vertagt eine erste Versammlung ohne festgehaltene Beschlussfähigkeit, entscheidet die Anwesenheit beim Vertagen über die Folgestufe

- **Status:** gilt
- **Datum:** 2026-11-19
- **Rolle:** Auftraggeber

## Wortlaut

Frage aus K3, Block C, der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md` (Erhebung
N17; Fachprüfung zu L16, Runde 2, R2-F-1): Hält die Leitung an einer ersten weder die
Beschlussfähigkeit fest noch stimmt sie verbindlich ab und vertagt dann, legte Votum immer eine
zweite an, auch wenn alle da waren. Gewählte Antwort:

> «Ändern (Empfohlen): Votum rechnet die Beteiligung beim Vertagen selbst; war die erste
> beschlussfähig, wird wieder eine erste angelegt. Bau mit Tests; die Vorgabe verhält sich dann in
> diesem Fall anders als heute.»

## Anlass

Art. 712p Abs. 2 ZGB knüpft die zweite an die ungenügende Beteiligung. Mit L16 war das Verhalten
bewusst nicht geändert worden (Akzeptanzkriterium 3 jenes Auftrags).

## Was gilt

`warBeschlussfaehigBeimVertagen` (`domain/beschlussfaehigkeit.ts`): belegt beschlussfähig oder beim
Vertagen nach der Anwesenheit beschlussfähig. Ist sie es beim Vertagen, folgt eine neue erste; sonst
eine zweite. Der Rat beim Schliessen, eine zweite anzusetzen, steht nur noch, wenn auch beim
Schliessen zu wenige da sind. War die Beschlussfähigkeit nur zwischendurch gegeben und nirgends
festgehalten, merkt Votum das weiterhin nicht.
