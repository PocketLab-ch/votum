# 0080: War eine erste Versammlung zwischendurch beschlussfähig, zählt Votum die erfasste Anwesenheit selbst mit

- **Status:** gilt (nicht gebaut)
- **Datum:** 2026-11-21
- **Rolle:** Auftraggeber

## Wortlaut

Frage vor K5 Gruppe 3 der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md` (Pendenz «L15 und L16»,
Reste aus K3 Block C, K3C-F-3): Eine erste Versammlung war zwischendurch beschlussfähig, die Leitung hat das
aber nicht festgehalten, danach gingen Leute. Beim Vertagen legt Votum dann eine gewöhnliche zweite
Versammlung an. Zur Wahl standen: vor dem Vertagen warnen (empfohlen, nur ein neuer Satz), die Anwesenheit
selbst mitzählen (Umbau), später. Gewählte Antwort, gegen die Empfehlung:

> Anwesenheit selbst mitzählen.

## Was daraus folgt

- Votum rechnet aus der erfassten Anwesenheit über den ganzen Abend, ob die erste zu einem Zeitpunkt
  beschlussfähig war, und nimmt das für die Folgestufe wie eine Feststellung (`warZeitweiseBeschlussfaehig`
  in `src/lib/domain/beschlussfaehigkeit.ts` kennt heute nur festgehaltene Feststellungen und verbindliche
  Durchgänge; Entscheid 0072 rechnet nur die Anwesenheit beim Vertagen).
- Das ist ein Umbau: Die Anwesenheit muss als Verlauf mit Zeitpunkten auswertbar sein, und die Sätze zu L16
  in Einladung, Saal und Protokoll müssen den Fall tragen. Eigener Auftrag nach K5 Gruppe 3, mit Messung, ob
  der Verlauf heute vollständig gespeichert ist, und mit Laien- und Fachprüfung der Sätze (Rz. 20 ad
  Art. 712p «bzw. deren Erreichung»).
- Bis dahin bleibt die Lücke: Votum legt in diesem Fall eine gewöhnliche zweite an, ohne Hinweis. Gruppe 3
  baut dazu keinen Warnsatz.

## Alternativen

- **Vor dem Vertagen warnen:** ein Satz an die Leitung, dass Votum keine Beschlussfähigkeit belegt hat;
  schnell gebaut, die Prüfung bliebe bei der Leitung. Nicht gewählt.
- **Später:** nicht gewählt.
