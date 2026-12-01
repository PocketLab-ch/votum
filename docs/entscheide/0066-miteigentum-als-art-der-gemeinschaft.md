# 0066: Eine Gemeinschaft kann als Miteigentum geführt werden; dann gilt ihre eigene Regel zur Beschlussfähigkeit, auch wenn sie milder ist als Art. 712p ZGB

- **Status:** gilt; der Satz «Die Mehrheitsrechnung bleibt» ist berichtigt durch
  [0067](0067-miteigentum-zaehlt-nach-allen.md)
- **Datum:** 2026-11-19
- **Rolle:** Auftraggeber

## Wortlaut

Frage aus K3, Block A, der Kaskade `.auftraege/2026-11-19-votum-pendenzen-kaskade.md` (Erhebung
N6, Pendenz «Miteigentümergemeinschaft am Abend nach den Regeln des Stockwerkeigentums»,
Fachprüfung 17.11.2026, F4). An einem gemeinsamen Abend (Entscheid 0058) kann neben dem
Stockwerkeigentum eine Einstellhalle im Miteigentum tagen. Wie weit soll der Umbau zuerst
gehen? Gewählte Antwort:

> «Art und eigene Regel (Empfohlen): Bei der Gemeinschaft wird ‹Miteigentum› angekreuzt. Dann
> zählt Votum die Beschlussfähigkeit nach der Regel aus ihrer Ordnung, die man in der
> bestehenden Maske einträgt, auch wenn sie milder ist; ohne Eintrag nennt es nur die
> Anwesenden und verweist auf die Ordnung. Überall steht ‹Miteigentümer›. Die
> Mehrheitsrechnung bleibt, eine Fachprüfung sagt, wo Regeln des Stockwerkeigentums bei der
> Halle nicht passen, und dort erscheint ein Hinweis. Mittlerer Bau mit Migration.»

## Was daraus folgt

- **Was eine Ordnung des Miteigentums regeln kann:** etwa eine Beschlussfähigkeit nur nach
  Köpfen, milder als Art. 712p; eine zweite Versammlung, die «in jedem Fall» beschlussfähig ist;
  eine Stimme je Miteigentümer; einen Stichentscheid des Vorsitzes; eigene Fristen.
- **Was Votum heute schon abbildet:** Einberufungsfrist und Frist zur zweiten
  (`einberufungsfristTage`, `zweitversammlungsfristTage`), Kopfstimme je Eigentümer
  (`per_owner`), Stichentscheid. **Was nicht:** Die Beschlussfähigkeit rechnet nach Art. 712p
  (`GESETZLICH` in `domain/beschlussfaehigkeit.ts`), und `pruefeErschwerung` weist eine
  mildere Regel ab. Feststellung, Hausprotokoll und Leitung sagen «Stockwerkeigentümer».
- Gebaut wird ein Merkmal «Art der Gemeinschaft» (Stockwerkeigentum als Vorgabe, Miteigentum)
  mit Migration. Bei Miteigentum gilt `GESETZLICH` nicht; eine hinterlegte Regel darf milder
  sein; ohne Regel stellt Votum keine Schwelle fest, nennt die Anwesenden und verweist auf
  die Ordnung (Vorschlag der Fachprüfung F4). Die Annahme, die Mehrheitsrechnung könne
  bleiben, hat die Fachprüfung vom 19.11.2026 widerlegt; was stattdessen gilt, steht in 0067.
- Neue Sätze gehen durch Laien- und Fachprüfung, eigener Commit.

## Anlass

Votum stellte bei einer Miteigentümergemeinschaft die Beschlussfähigkeit nach Art. 712p fest.
Für sie gilt die Miteigentumsordnung (Rz. 26 bis 27a ad Art. 712b); mit zu wenigen
Anwesenden meldete Votum «nicht beschlussfähig» und schlug eine zweite Versammlung vor, die
weder Gesetz noch Ordnung verlangen.

## Alternativen

- **Leitung stellt fest:** Votum rechnet bei Miteigentum keine Beschlussfähigkeit, die Leitung
  hält sie von Hand fest. Kleiner, aber ohne Nachrechnung. Nicht gewählt.
- **Nur die Wörter:** Der Fehler in der Rechnung bliebe. Nicht gewählt.
