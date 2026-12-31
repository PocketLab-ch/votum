# Entwicklung: Prüflauf, Durchstiche, Sperrfolge

Kapitel zum Kern `AGENTS.md`. Hier steht ausführlich, was der Kern als Falle
mit einem Satz nennt. Messungen mit Datum stehen in `../proben.md`, Störungen
am Dev-Stapel im Runbook des Betriebs.

## Pakete ändern

Nach einem `npm install` gehört `docker compose restart app` dazu. Der laufende Vite-Prozess hält die alte Fassung im Speicher und liefert
den Client von der neuen Platte; das Symbol `__BUNDLED_DEV__` wird nicht mehr
ersetzt, die Hydration bricht ab (`ReferenceError: __BUNDLED_DEV__ is not
defined`), und ohne Hydration setzt keine Seite `data-bereit`. Die Störung
vom 22.09.2026 steht im Runbook.

**Kein Lauf wird davon rot.** `npm run pruefen` fasst keinen Browser an, und
er läuft im Container mit frisch aufgelösten Modulen, während der Browser den
laufenden Prozess trifft. Genau dazwischen liegt der Fehler.

**Und ein `npm install` ist ein Eingriff an einer laufenden geteilten
Ressource, nicht nur an Dateien.** Wer ihn fährt, meldet ihn den anderen
Sitzungen, und die Meldung nennt den Prozess, nicht bloss `package.json` und
`node_modules`. Die Arbeitskopie ist hier geteilt: `.` ist als `/app`
gemountet, der Lauf schreibt also für alle.

## Prüflauf und Pre-Commit-Hook

Im Notfall übergeht `OHNE_PRUEFLAUF=1` den Hook; begründet wird es im Commit-Text.

`pruefen` umfasst 44 Stufen `check:*` (Wächter, Handbuch und seit dem 11.12.2026
als letzte `check:baustart`: Bau, Start von `node build`, Anmeldewege), Typprüfung,
Kerntests und Datenbanktests, zusammen 47 Schritte. Er braucht rund sechs
Minuten (gemessen 14.10.2026), dazu seit dem 11.12.2026 rund 25 Sekunden für Bau
und Start; mit einem gleichzeitigen CI-Lauf waren es am 11.12.2026 15 Minuten
(die sechs Minuten sind seither nicht neu gemessen).
`check:baustart` baut nach `build-baustart/` und räumt ihn danach weg, damit ein
Hook-Lauf im Hauptverzeichnis nicht die Dateien eines laufenden `node build` auf
3101 austauscht. **`scripts/pruefen.sh` fährt ihn
in einem Einmalcontainer** (`node:24-alpine`) mit dem Baum, in dem das Skript
liegt, am Netz des Dev-Stapels und mit dessen Datenbankzugängen; nicht per
`compose exec` im Dev-Container, der das Hauptverzeichnis eingehängt hat.
Ein voller Lauf zur Zeit auf dem Rechner (Sperre unter /tmp, Begründung im
Kopf des Skripts). **Derselbe Lauf hängt am Pre-Commit-Hook**
(`scripts/git-hooks/pre-commit`, je Arbeitskopie einmal
`./scripts/hooks-einrichten.sh`); ein Commit dauert also ebenso lange. Der Hook
prüft den Arbeitsstand, nicht die Staging-Fläche: Wer nur einen Teil einträgt,
prüft trotzdem alles. Ob er überhaupt läuft, entscheidet dagegen die
Staging-Fläche: Reine `.md`-Änderungen überspringt er; liegen sie unter
`docs/`, läuft vorher der Handbuchbau, weil dort ein Kapitelverweis ins Leere
zeigen kann und dieser Fall sonst der einzige ungeprüfte wäre.

## Umgebungsvariablen (seit SvelteKit 3)

Der Server liest Umgebungsvariablen als benannte Importe aus `$app/env/private`,
und Kit liefert nur, was in `src/env.ts` deklariert ist; alles andere ist
`undefined`. Eine neue Variable gehört deshalb an drei Stellen: in `src/env.ts`
(frei oder Pflicht, mit Grund), als Import im lesenden Servermodul und als
`let` samt Setzer in `tests/db/env-ersatz.ts`, dem Ersatz der Datenbanktests.
Fehlt eine Stelle, wird `tests/waechter/umgebungsvariablen.test.ts` rot.
Pflicht sind `DATABASE_URL` und, ausser am Entwicklungsserver, `ORIGIN`; ohne
sie bricht `node build` mit `env_invalid` ab (geprüft in `check:baustart`). Im
Ersatz steht `DATABASE_URL` fest auf der Prüfdatenbank und ist nicht stellbar;
dass die Verbindung der Anwendung dort landet, belegt `tests/db/umlenkung.test.ts`. Tests stellen Werte mit
`stelleUmgebung()`, nicht über `process.env`. Was an Kit vorbei über
`process.env` gelesen wird (KI-Anbieter, Tresor, Zeitstempeldienst), steht nicht
in `src/env.ts`.

## Kollisionshinweis

**Der Hook sagt vorher, wenn schon einer läuft.** Er ruft
`scripts/kollisionshinweis.mjs`, bevor er den Lauf startet, und meldet
laufende Prüfläufe, den Browserdurchlauf `durchspielen.mjs`, `npm install` und
den Lastdurchschnitt; die übrigen Drehbücher unter `e2e/` erkennt er nicht.
Er **hält nichts auf**, er nennt nur, was er sieht.

Der Anlass ist gemessen (22.09.2026, `../proben.md`): Zweimal wies der Hook
einen Commit an einer Zeitüberschreitung ab, bei Lastdurchschnitt über 10.
Rot war nicht der Block, sondern die Uhr. Bei der letzten Kollision hatten
**beide** Sitzungen vorher angesagt; es half nichts, weil zwischen Ansage und
Start keine Antwort lag. Eine Regel, an die man sich erinnern muss, fällt aus,
sobald es eilig wird.

Der Hinweis läuft auf dem **Wirt**, nicht im Container: Ein Browserdurchlauf,
ein Prüflauf in einem Nachbarrepo und ein `compose build` treiben dieselbe Last
und wären von innen unsichtbar. Und er läuft **vor** dem Lauf, nicht in ihm;
in der Ausgabe eines Laufs von mehreren Minuten erreicht er niemanden.

## Gitea-CI

**Die Gitea-CI fährt dieselbe Liste** (`.gitea/workflows/ci.yml`): `npm run
pruefen` auf dem Runner, gegen ein eigenes Postgres, `ORIGIN` als
Wegwerfwert. Vorher führte sie eine eigene Auswahl, rief zwei Skripte, die es
nicht mehr gab, und war wochenlang rot, ohne dass es jemand sah
(`../proben.md`). `check:ci` prüft seither, dass jedes dort aufgerufene Skript
existiert. Die Umgebung ist nicht dieselbe: Die CI hat keine Werte aus dem
Dev-Container, läuft auf glibc statt Alpine und prüft auch reine
`.md`-Commits, die der Hook überspringt.

**Die CI läuft ausserhalb der Sperre.** Ein
CI-Lauf nach dem Push fällt leicht auf den Hook des nächsten Commits, und
`scripts/pruefen.sh` sieht ihn nicht (er wartet nur auf seine Sperrdatei und
auf `versammlung-pruef-*`). Der Kollisionshinweis nennt ihn, hält ihn aber
nicht auf. Wird ein Kerntest wegen seiner 5 Sekunden rot, zuerst nach einem
laufenden CI-Job sehen (`docker ps`), bevor man im Code sucht.

## Das Fenster des langen Laufs

**Der lange Lauf öffnet ein Fenster, und darin liegt eine fremde
Staging-Fläche.** Zwischen dem Absetzen des Commits und dem fertigen Commit
liegen hier Minuten. Wer in dieser Spanne selbst committet, trifft auf einen
Index, den jemand anders gefüllt hat.

**Gezielt zu stagen schützt dabei nur den, der zuerst committet.** `git add`
fügt hinzu, `git commit` nimmt die **ganze** Staging-Fläche. Am 16.09.2026
hätte ein `git add AGENTS.md && git commit` dreizehn fremde Dateien unter der
falschen Nachricht committet (`../proben.md`).

Der Ausweg ist `git commit --only <pfad>` (kurz `git commit <pfad>`): Er
committet nur die genannten Dateien und lässt die übrigen Einträge der
Staging-Fläche stehen (`git commit -h`: «-o, --only  commit only specified
files»); den genannten Pfad trägt er dort ebenfalls ein. Solange der Hook
läuft, hält er aber die Sperre der Staging-Fläche (`.git/index.lock`), und
ein fremdes `git add` scheitert mit «File exists» (`../proben.md`). Sicherer
ist deshalb, den fremden Commit abzuwarten.

Die allgemeinen Regeln zu gleichzeitigen Sitzungen stehen in
`CLAUDE.md` des Arbeitsverzeichnisses. Hier zählt der repo-eigene Grund: Das Fenster ist
Minuten statt Sekunden breit, weil der Hook den vollen Prüflauf fährt.

## Durchstiche gegen den gebauten Stand (vor jeder Auslieferung)

**Fünf Läufe gehören in den Lauf vor einer Auslieferung, und zwar gegen den
gebauten Stand** (vier nach Entscheid `../entscheide/0001-vier-durchstiche-vor-jeder-auslieferung.md`,
dazu seit dem 11.12.2026 `anmeldewege.mjs`).
Der Entwicklungsserver zeigt sie nicht: SvelteKit schaltet dort den Schutz
gegen fremde Formulare ab, und `adapter-node` ist dort nicht der Server.
Aufsetzen, die Adresse kommt aus dem Container:

```bash
IP=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' \
     $(docker compose ps -q app))
docker compose exec -T app npm run build
docker compose exec -T -d app sh -c "PORT=3101 ORIGIN=http://$IP:3101 BODY_SIZE_LIMIT=102M node build > /tmp/build.log 2>&1"

ZIEL=http://$IP:3101 node e2e/herkunft.mjs        # V4: Herkunftssperre, mit Gegenhälfte
ZIEL=http://$IP:3101 node e2e/rollenumgehung.mjs  # V5: Rollentrennung über kodierte Pfade
ZIEL=http://$IP:3101 node e2e/fremdbetreiber.mjs  # Fremdbetreiber über rund 350 Wege, 27 Kennungsfelder und die offenen Pfade, gegen die Datenbank geprüft
ZIEL=http://$IP:3101 node e2e/last.mjs            # Last: 14 Geräte, und die Rennen S1 bis S7
ZIEL=http://$IP:3101 ANBIETER=$(docker compose exec -T app printenv AUTHENTIK_ISSUER) \
  node e2e/anmeldewege.mjs                        # beide Anmeldewege: 303 zum echten Anbieter
```

**Dazu seit dem 11.12.2026 `anmeldewege.mjs`.** Nach dem Umstieg auf
SvelteKit 3 endete `/anmelden/authentik` am Betrieb mit 500, während die vier
Läufe und `durchspielen.mjs` grün waren: Keiner meldet sich über den Anbieter an (Infra-Runbook
Votum, Störung 2026-12-11). Der Lauf folgt der Umleitung nicht und braucht kein
Konto. Dieselbe Fehlerklasse fängt schon der Prüflauf mit einem Ersatz für den
Anbieter (`check:baustart`, `scripts/baustart-pruefen.mjs`: Bau, Start von
`node build`, `/anmelden`, eine statische Datei, beide Anmeldewege); der
Durchstich prüft den echten Anbieter samt Discovery.

**`BODY_SIZE_LIMIT=102M` wie im Betrieb** (`compose.prod.yml`). Ohne die Angabe
weist adapter-node jeden Rumpf über 512 KB mit 413 ab; `durchspielen.mjs`
brach am 12.11.2026 deshalb bei Schritt 136 ab (Abschlusspaket von 579 kB an
das Prüfwerkzeug), ohne dass am Code etwas fehlte.

**`build/index.js` ist seit dem 12.11.2026 ein Aufsatz, kein Adapter-Einstieg**
(GP-V-3). `scripts/nachbau-einstieg.mjs` verschiebt den adapter-eigenen Einstieg
nach `build/adapter.js` und legt `scripts/server-einstieg.mjs` als
`build/index.js` ab. Der Aufsatz setzt die drei Sicherheitsköpfe
`x-frame-options`, `x-content-type-options` und `referrer-policy` auf jeder
Antwort aus dem Adapter, auch auf statischen Dateien, die der Adapter vor dem
`handle`-Haken ausliefert, und beantwortet an Dateien alles ausser GET und HEAD
mit 405. `node build` bleibt der Startbefehl; wer den
Adapter-Code sucht, findet ihn in `build/adapter.js`.

**Ein Neustart des Dev-Containers nimmt `node build` mit**: Wer
`docker compose restart app` fährt, muss den gebauten Stand danach neu starten.
Keiner der Läufe sagt das mit einer Anleitung; sie scheitern an der
Verbindung («fetch failed», `ERR_CONNECTION_REFUSED`). **Und das `ZIEL` gehört
immer dazu:** `rollenumgehung.mjs` und `last.mjs` laufen ohne es still gegen
den Entwicklungsserver und wären dort grün, ohne den gebauten Stand gesehen zu
haben; `herkunft.mjs`, `fremdbetreiber.mjs`, `netzunterbruch.mjs` und
`anmeldewege.mjs` brechen ohne es ab (seit 27.10.2026; vorher fielen sie auf eine fest eingetragene
Adresse des Containers zurück).

**`fremdbetreiber.mjs` vergleicht auch Gesamtzahlen** über zwölf geteilte
Tabellen und zählt Verlaufseinträge anderer Betreiber, die B nennen. Schreibt während des Laufs eine andere Sitzung auf die
Dev-Datenbank (ein anderer Durchstich, ein Prüflauf), wird der Schritt rot,
ohne dass die Anwendung etwas falsch gemacht hat. Rot dort heisst also: erst
nach fremden Läufen sehen, dann im Code. Die Meldung nennt je Zeile den Teil
(Feld- oder Pfadteil). Die Verlaufseinträge stehen in einem eigenen Schritt,
«Kein Verlaufseintrag eines anderen Betreibers nennt B», damit ein Fund im
einen Schritt keinen im anderen verdeckt.

Was wo gilt:

| Lauf | wann | was er belegt |
|---|---|---|
| `herkunft.mjs` | vor jeder Auslieferung | Fremde und fehlende Herkunft → 403; eigene Herkunft → die fachliche Antwort (die Gegenhälfte) |
| `rollenumgehung.mjs` | vor jeder Auslieferung | Die Rollentrennung hält kodierten Pfaden stand, und die Verwaltung kommt weiterhin durch |
| `fremdbetreiber.mjs` | vor jeder Auslieferung | Kein Weg auf Daten eines fremden Betreibers, mit Kennung in der Adresse (Pfadteil) und in Abfrage, Formularfeld oder Paket (Feldteil, `fremdbetreiber-felder.mjs`) und unter den offenen Pfaden mit gültigem Code von A (offener Teil, samt `/z/strom` und `/p/strom`); an B ändert sich in der Datenbank nichts, ein angekündigter Zuwachs unter A ist einzeln eingeordnet. |
| `last.mjs` | vor einer Auslieferung **und** nach Laständerungen | 14 Geräte, Story-5.6-Zusage, und die Rennen S1 bis S7 ohne 500-Seite |
| `anmeldewege.mjs` | vor jeder Auslieferung, und nach jedem Wechsel der Fassung von SvelteKit oder adapter-node | `/anmelden/authentik` und `/z/authentik` leiten mit 303 zum eingerichteten Anbieter, mit Code, PKCE, Zustand und dem eigenen Rückweg; ein Rückfall auf die eigene Anmeldeseite ist rot |
| `erstanmeldung.mjs` | nach Änderungen an Anmeldung, Konten oder Einmalcode | Der ganze Weg der ersten Anmeldung über Authentik: Rückweg, Einmalcode, Sitzung, zweite Anmeldung ohne Code. Spielt den Anbieter selbst und läuft deshalb im Container eines gebauten Stands mit `AUTHENTIK_ISSUER=http://127.0.0.1:9099` |

**`e2e/herkunft.mjs` läuft gegen den Entwicklungsserver absichtlich rot**:
dort ist die Herkunftssperre abgeschaltet, und Schritt 01 sagt das. Wer ihn
dort grün sehen will, hat den Zweck verwechselt.

**Die Wächter zu diesen Fragen laufen im gewöhnlichen Prüflauf weiter**:
`tests/domain/zeitgeber.test.ts` (V7: Doppelstart und Ausschalter des
Zeitgebers), `tests/waechter/rollenanker.test.ts` (Bauart der Rollenprüfung).
Der gebaute Stand ist dort nicht nötig, und dort auch nicht möglich.

## Sperrfolge in der Datenbank

**Gesperrt wird in der Folge Traktandum, Versammlung, Durchgang, und eine
Sperre steht nicht immer im Code.** Eröffnen, Beschluss von Hand und
Versammlungsschluss halten sich daran. Ein Schreibweg, der einen Durchgang
zuerst sperrt, nimmt das Traktandum trotzdem, und zwar unsichtbar über die
Fremdschlüsselprüfung (`FOR KEY SHARE`): bei jedem `INSERT` einer Zeile, die
aufs Traktandum zeigt, und bei einem zweiten `UPDATE` derselben Zeile in
derselben Transaktion, auch ohne geänderten Schlüssel. Mit einem Beschluss von
Hand am selben Traktandum endet das mit 40P01. Die Prüfung nimmt alle
Fremdschlüssel der Zeile, also auch die Versammlung (`FOR KEY SHARE` verträgt
sich mit deren `FOR NO KEY UPDATE`) und bei einem Rückkommen das Traktandum des
Rückkommensantrags. Abhilfe: das Traktandum vorweg sperren, wie
`sperreOffenenDurchgang` in `src/lib/server/abstimmung.ts` und
`haltStichentscheidFest`; Nachweis gesteuert mit `tests/db/rennen.ts`
(Auftrag Abschluss C2, 16.10.2026).

**Auch im Entwurf gilt Traktandum vor Versammlung.** Freigabe und Rücknahme
sperren alle Traktanden nach Kennung und dann die Versammlung
(`sperreMitTraktanden`); wer ein einzelnes Traktandum schreibt, sperrt es und
danach die Versammlung mit `FOR SHARE` (`sperreTraktandum`, `nurImEntwurf`). Der
gemeinsame Abend ruft vor jedem Schreiben `sperreOffeneHaeuser`
(`src/lib/server/geschaeft.ts`): alle Traktanden seiner offenen Versammlungen in
einem Befehl, dann diese Versammlungen. Wer den Zustand prüft und danach
schreibt, liest ihn unter dieser Sperre. Nachweis: `tests/db/angekuendigtes.test.ts`
(30.12.2026).

**Vor allen Zeilensperren steht die Reihe der Anwesenheit**
(`reiheAnwesenheitEin`, `src/lib/server/anwesenheitsereignisse.ts`): Wer
Eintreffen, Weggang oder Vollmacht schreibt oder die Versammlung schliesst, ruft
sie als Erstes in der Transaktion. Beide Seiten lesen, was die andere schreibt;
ohne sie ist eine Partei zugleich selbst da und vertreten (29.12.2026).

**Eine Verklemmung, die sich nicht wegsperren lässt, wird wiederholt.**
Eröffnen und Beschluss von Hand laufen in `nochmalsBeiVerklemmung`
(`src/lib/server/db.ts`): Ein Durchgang am Ziel nimmt über
`reconsideration_item_id` `FOR KEY SHARE` auf den Rückkommensantrag, ein
Eröffnen oder Beschluss von Hand am Antrag hält ihn mit `FOR UPDATE`, und das
endete mit 40P01 (`tests/db/abschluss-rennen.test.ts`, «Rückkommensantrag und
Ziel zugleich»). Drei Fassungen, die stattdessen die Sperrfolge änderten (den
Antrag vorweg sperren, in zwei Befehlen oder in einem; das Traktandum mit
`FOR NO KEY UPDATE`), bauten je eine neue Verklemmung ein oder liessen C2 und
die Universalversammlung vom Takt abhängen (Codeprüfungen vom 27.10.2026).
**Wiederholen nur, was ganz in einer Transaktion liegt** und ausserhalb nichts
bewirkt. Mehrere Traktandenzeilen nur in einem Befehl und aufsteigend nach
Kennung, wie `schliesseVersammlung`.

**In einer offenen Transaktion holt niemand eine zweite Verbindung.** Der
Vorrat hat zehn (`postgres.js`, Vorgabe); warten zehn offene Transaktionen auf
die elfte, steht die Anwendung für alle, und PostgreSQL sieht die Verklemmung
nicht, weil sie im Treiber liegt. Im Code sieht die Stelle harmlos aus: ein
`holeX(operatorId, …)` in einem Rückruf von `alsBetreiber`. Richtig ist die
Fassung mit `tx` (`holeXIn(tx, …)`, `leseX(tx, …)`); fehlt sie, wird die
Funktion geteilt, und die alte ist die Hülle darum. Achtung beim Umhängen: Ein
Fehler einer Abfrage bricht dann die ganze Transaktion ab. Wer ihn fängt und
weitermacht, braucht `tx.savepoint` (`vorlagen.ts`,
`abdruckDerLetztenVersammlung`). Darüber wachen `check-verbindungen`,
`tests/db/verbindungsnetz.ts` und `tests/db/verbindungsvorrat.test.ts`
(29.12.2026).

**Zeitgrenzen der Anwendungsrolle** setzt jeder Migrationslauf je Datenbank
(`src/lib/server/migrate.ts`, `ZEITGRENZEN`): 10 Sekunden Warten auf eine
Sperre, danach die Absage `gerade_belegt` (aus `alsBetreiber` und
`ohneBindung`; `inTransaktion` und `sql` unmittelbar bekommen 55P03 roh), und 60
Sekunden für eine untätige Transaktion. Nach dem Ende einer Transaktion wirft
ihr `tx` (`inTransaktion` in `db.ts`): Sonst beendete eine Abfrage auf der
getrennten Verbindung den ganzen Prozess. Deshalb unter `src/`
nie `sql.begin` unmittelbar; ausgenommen ist `migrate.ts`, das für sich läuft. Nicht als nummerierte Migration, weil eine Rücksicherung den
Vermerk mitbringt, die Einstellung an der Rolle aber nicht.
