# 0064: An der L7-Sperre bleiben konsultative Abstimmung und direkte Neuabstimmung nach einem Beschluss von Hand ungebaut, bis eine Gemeinschaft «zählt nicht mit» wählt

- **Status:** gilt
- **Datum:** 2026-11-19
- **Rolle:** Auftraggeber

## Wortlaut

Frage aus K0 der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md` (Erhebung
Nr 93 und 94, Abschnitt «Aus F4c, Block 4, Lesart L7» in `docs/pendenzen.md`), Teil (a) der
Frage. Gewählte Antwort:

> «(a) später, (b) zählen (Empfohlen): (a) wartet, bis eine Gemeinschaft ‹zählt nicht mit›
> wählt (wie Entscheid 0043).»

## Was daraus folgt

Beide Punkte bleiben als Pendenz mit diesem Auslöser stehen: Erst wenn eine Gemeinschaft die
Lesart L7 auf «zählt nicht mit» stellt, werden konsultativer Weg (Entscheid 0043, Alternative)
und direkte Neuabstimmung nach einem Beschluss von Hand (`istVonHandOhneQuorum`,
`direktNachQuorumLage` in `src/lib/server/abstimmung.ts`) gebaut. Am 19.11.2026 nachgesehen:
Der Code prüft weiter nur die allgemeine Beschlussfähigkeit; die Vorgabe ist «zählt mit».
Teil (b) steht in Entscheid 0065.
