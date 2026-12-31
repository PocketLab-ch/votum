---
title: Dienste einbinden
description: Authentik, Dateiablage, Zeitquelle, Zeitstempel, KI und Mailausgang
date: 2026-07-31
---

# Dienste einbinden

Die Anwendung läuft vollständig ohne äussere Dienste. Jeder Dienst ist ein
Zusatz, keiner eine Voraussetzung — im Versammlungsraum ohne Internet muss alles
Wesentliche weiter gehen.

## Der Betriebszustand wird gefragt, nicht gesetzt

Es gibt keinen Schalter «offline». Der Zustand ergibt sich daraus, ob die
eingerichteten Dienste antworten. Ein Schalter sagte, was jemand gemeint hat,
als er ihn setzte — nicht, was gerade gilt.

| Zustand | Bedeutung | Anzeige |
|---|---|---|
| **eigenständig** | Kein äusserer Dienst eingerichtet | keine, alles läuft bestimmungsgemäss |
| **verbunden** | Alle eingerichteten Dienste antworten | keine |
| **getrennt** | Ein eingerichteter Dienst antwortet nicht | Band über jeder Seite |

Nur die Störung wird angezeigt, und der Text nennt, was **ohne** den Dienst
trotzdem geht. Sonst legte jemand mitten in der Versammlung los, das Netz zu
reparieren. Der Alleinbetrieb bekommt keine Meldung: Eine, die jeden Tag
dasteht, wird nicht mehr gelesen.

Gefragt werden Authentik, Mailausgang, eine angebundene Verwaltungssoftware, falls
eingerichtet, und **KI-Kette und Zeitstempeldienst**. Bei diesen beiden wird
geprüft, **ob das Haus antwortet, nicht ob der Schlüssel gilt**: Ein echter
Modellaufruf bei jedem Seitenaufbau kostete Geld und Sekunden, ein echter
Zeitstempel belastete eine fremde Stelle für nichts. Ob Schlüssel und Modellname
stimmen, sagt der Prüfknopf unter «Äussere Dienste» — und der ist die richtige
Stelle dafür: Man drückt ihn, wenn man etwas geändert hat.

Bei der KI genügt **eine** antwortende Stufe. Fällt die erste aus, weicht die
Kette aus; das als Störung zu melden hiesse, die Ausweichung als Fehler zu
lesen.

## Authentik als zusätzlicher Anmeldeweg

Authentik ist ein **zweiter** Weg herein, nie der einzige. Die lokale Anmeldung
bleibt offen, auch wenn Authentik erreichbar ist. Fiele der Dienst mitten in der
Versammlung aus, käme sonst niemand mehr herein.

### In Authentik einrichten

1. Legen Sie einen **Provider** vom Typ *OAuth2/OpenID* an.
2. Client-Typ: **Confidential**.
3. Redirect-URI: `https://<ihr-host>/anmelden/authentik/zurueck`
4. **`sub_mode` auf die unveränderliche Benutzer-UUID stellen** (in Authentik
   *User UUID*), nicht auf die E-Mail-Adresse. Adressen ändern sich und werden
   neu vergeben; daran geknüpft öffnet eine Anmeldung irgendwann die falsche
   Tür. Der Eigentümerzugang vergleicht später gegen genau diese UUID.
5. **`grant_types` auf das Nötige beschränken:** `authorization_code` und
   `refresh_token`. Ein Fluss, den niemand benutzt, ist eine Tür, die niemand
   bewacht.
6. Notieren Sie Issuer-URL, Client-ID und Client-Secret.
7. Verbinden Sie den Provider mit einer **Application** und geben Sie sie den
   Personen frei, die eine Versammlung führen dürfen.

> **Wer einen bestehenden Provider als Vorlage klont, erbt seine Einstellungen** —
> und die passen nicht unbedingt. Mitkommen können etwa `sub_mode = user_email`,
> zusätzliche `grant_types` und ein fremder Anmeldefluss. Nichts davon fällt
> auf: Die Anmeldung funktioniert, nur die spätere Zuordnung passt nie.

### In der Anwendung eintragen

```bash
AUTHENTIK_ISSUER=https://auth.example.ch/application/o/versammlung/
AUTHENTIK_CLIENT_ID=…
AUTHENTIK_CLIENT_SECRET=…
```

Bleibt eines der drei Felder leer, erscheint der Knopf gar nicht.

**`AUTHENTIK_ISSUER` ist die Adresse, unter der auch der Browser Authentik
erreicht**, mit demselben Host und Port wie die Anmeldeadresse, die Authentik
in seiner Konfiguration nennt. Votum leitet nur zu diesem Ursprung weiter;
weicht die Anmeldeadresse ab (etwa ein interner Name wie
`http://authentik-server:9000/…`), bietet die Anmeldeseite stattdessen die
lokale Anmeldung an.

**Im Container kommt nur an, was Compose durchreicht.** Fehlen die drei Zeilen
in der Compose-Datei, mit der der Stapel läuft, erscheint der Knopf nie, auch
wenn sie in der `.env` stehen; der Fehler liegt dann nicht bei Authentik.

### Hinter einem Reverse-Proxy

Zwei Dinge, die dort nötig sind und beide wie ein Proxy-Fehler aussehen:

- **`ORIGIN` setzen** (im Betrieb Pflicht, ohne sie startet Votum nicht). Der
  Proxy spricht die Anwendung intern über `http` an; am Entwicklungsserver
  ohne `ORIGIN` baut sie den Rückweg daraus — und Authentik weist
  `http://…/zurueck` ab, weil dort `https://…/zurueck` eingetragen ist. Im
  Entwicklungsserver wirkt `ORIGIN` nur auf die Adressbildung (Rückweg,
  QR-Codes, Zugangskarten); im Betrieb prüft `adapter-node` zusätzlich die
  Herkunft jeder Anfrage.
- **Den Namen in `VITE_ERLAUBTE_NAMEN` eintragen** (in der `.env`, durch
  Kommas getrennt; `vite.config.ts` liest daraus `server.allowedHosts`). Vite weist seit Fassung 6 jeden unbekannten `Host`
  mit `403` und `text/plain` ab — die Antwort sieht aus, als käme sie vom
  Proxy. Nur der Entwicklungsserver; im Betrieb gibt es diese Prüfung nicht.

### Wie ein Konto zugeordnet wird

**Ein Konto entsteht dabei nicht von selbst.** Wer eine Versammlung führen darf,
entscheidet die Bewirtschaftung: unter **Betreiber → Konten** oder über
`scripts/benutzer-anlegen.mjs`.

Beim Anmelden sucht die Anwendung in dieser Reihenfolge:

1. Ein Konto, das bereits mit dieser Authentik-Kennung (`sub`) verknüpft ist.
2. Sonst ein Konto mit **derselben E-Mail-Adresse**, das noch keine Kennung
   trägt und für das die Verknüpfung gerade offensteht. Dann fragt Votum nach
   dem **Einmalcode**, den die Verwaltung der Person gegeben hat. Stimmt er,
   entsteht die Verknüpfung.

Danach zählt allein die Kennung. Ein umbenanntes Konto in Authentik findet
seinen Weg weiterhin, und eine später geänderte Adresse führt niemanden mehr
irgendwohin.

### Das Fenster für die erste Anmeldung

**Warum die Adresse nicht allein und nicht dauerhaft gilt.** Sie ist bequem,
aber in Authentik darf jeder Angemeldete sie selbst ändern, solange
`default_user_change_email` am Tenant das erlaubt. Sie weist die Person deshalb
nicht aus.

Die Adresse gilt nur in einem Fenster von **14 Tagen**, und nur
zusammen mit einem **Einmalcode**. Votum zeigt ihn der Verwaltung genau einmal:
beim Anlegen des Kontos und bei jedem «Erste Anmeldung öffnen». Geben Sie ihn der
Person am Telefon oder von Hand weiter, nicht an die Adresse des Kontos. Geht er
verloren, schliessen und öffnen Sie die erste Anmeldung neu; der alte Code gilt
dann nicht mehr.

**So läuft die erste Anmeldung ab:** Die Person wählt «Mit Authentik anmelden»,
meldet sich dort an und gibt danach in Votum den Code ein. Das ist nur dieses eine
Mal nötig. Zehn falsche Codes sperren die Eingabe für höchstens zehn Minuten.

| Handlung | Was mit dem Fenster geschieht |
|---|---|
| Konto **mit** Adresse anlegen | geht auf |
| Konto **ohne** Adresse anlegen | bleibt zu, es gibt keinen Anker |
| Adresse später eintragen | öffnet **nicht**, die Verwaltung öffnet bewusst |
| Adresse ändern oder entfernen | geht zu — es stand für die alte Adresse offen, nicht für das Konto |
| «Erste Anmeldung öffnen» in der Kontenliste | geht auf, wieder 14 Tage |
| Erste Anmeldung gelingt | geht zu, ab jetzt zählt die Kennung |

Den Stand zeigt die Kontenliste je Zeile: «erste Anmeldung offen bis …», «mit
Authentik verknüpft», «Anmeldefenster abgelaufen» oder «ohne Adresse». Ein
abgelaufenes Fenster ist kein Schaden, sondern ein Knopfdruck.

**Ein Konto ausser Dienst kommt auf keinem Weg herein**, auch bei offenem
Fenster. Das Ausserdienststellen ist der stärkere Griff.

### Die Verknüpfung wieder lösen

**Zwei Wege, je nachdem wer löst:**

| Wer | Wo | Was mit den Sitzungen geschieht |
|---|---|---|
| Die Verwaltung, für jedes Konto | Betreiber → Konten, Kasten «Anmeldung über Authentik» | **alle** enden |
| Jeder für sein eigenes Konto | Mein Konto | die übrigen enden, die eigene bleibt |

Der Unterschied ist Absicht und folgt derselben Abwägung wie beim Kennwort: Wer
eine fremde Verknüpfung löst, tut das im Zweifel, weil die Identität dahinter
nicht mehr stimmt — dann muss auch die laufende Sitzung weg. Wer sein eigenes
Konto aufräumt, soll sich dabei nicht selbst hinauswerfen.

**Das Anmeldefenster geht dabei nicht wieder auf.** Sonst wäre das Lösen
unbemerkt zugleich eine Freigabe für die nächste Person, die diese Adresse
trägt. Wer neu verknüpfen will, öffnet die erste Anmeldung eigens.

**Eine gelöste Kennung kehrt nur zu ihrem eigenen Konto zurück.** Wer an einem
Konto **im Dienst** löst, hinterlässt eine Spur (`app_user.oidc_subject_zuletzt`);
diese Kennung kommt danach über den Adressweg an kein anderes Konto mehr. Der
Grund: Solange eine Kennung
gesetzt ist, trägt sie ihren Besitzer zwingend ins eigene Konto — erst das Lösen
macht aus dieser stillen Schranke einen Knopf, den der Betroffene selbst drückt.
Ohne die Spur könnte sich eine Sitzungsleitung entkoppeln, in Authentik die
Adresse eines frisch angelegten Verwaltungskontos eintragen und dessen Rolle
übernehmen.

Wer versehentlich gelöst hat, kommt trotzdem zurück: An **dasselbe** Konto darf
die Kennung wieder, sobald die Verwaltung das Fenster öffnet.

**Beim Lösen an einem Konto ausser Dienst unterbleibt die Spur**, und das ist
kein Widerspruch. Ausser Dienst stellen kann nur die Verwaltung, und niemand
sich selbst; ein Lösen dort ist also immer eine bewusste Handlung an einem toten
Konto. Die Kennung muss dann weiterziehen dürfen, sonst bekäme ein Mensch nach
dem Weggang nie wieder ein verknüpftes Konto — der Index über `oidc_subject` ist
über alle Betreiber eindeutig.

> **Ein Konto ohne Kennwort lässt sich nicht lösen.** Es kennt dann keinen
> zweiten Weg herein, und ohne Kennung wäre es nicht gesperrt, sondern
> unerreichbar — niemand sähe warum. Solche Konten gibt es absichtlich (siehe
> «Ein reines Authentik-Konto braucht kein Kennwort» weiter oben); sie tragen in
> der Liste die Marke «nur zentrale Anmeldung». Wer sie loswerden will, stellt
> sie ausser Dienst: Das ist umkehrbar und sagt, was es tut — **und danach lässt
> sich die Verknüpfung auch ohne Kennwort lösen**, damit die Kennung nicht für
> immer an einer stillgelegten Zeile hängt.

**Vergebliche Versuche stehen im Verlauf des Kontos**, sichtbar für die
Verwaltung. Wer sich unter der hinterlegten Adresse anzumelden versucht, während
das Fenster zu ist, oder einen falschen Code eingibt, erscheint dort als
«Erstverknüpfung abgewiesen» samt Grund. Das ist kein Buchhaltungseifer:
Ohne diesen Eintrag kostet ein Fehlversuch nichts, und aus «jemand müsste das
Fenster treffen» würde «jemand muss nur warten».

> **Was der Code nicht ersetzt.** Er schützt die erste Anmeldung auch dann, wenn
> in Authentik jeder seine Adresse selbst ändern darf. Trotzdem lohnt es,
> `default_user_change_email` am Tenant auf `False` zu stellen: Andere
> Anwendungen am selben Tenant verlassen sich womöglich auf die Adresse.

### Wenn jemand heiratet

Name und Adresse ändert die Verwaltung in der Kontenliste, und beim Anmelden
über Authentik zieht die Anwendung beides von dort nach. **Bereits geschriebene
Protokolle und Verläufe bleiben unberührt:** `audit_entry.actor_label` und
`minutes.created_by_label` halten den Namen als Text fest, wie er zur Zeit der
Handlung galt. Wer im März gehandelt hat, heisst dort weiterhin, wie er damals
hiess — das ist bei einem Protokoll der Zweck und keine Nachlässigkeit.

**Einen Namen, den schon ein anderes Konto trägt, übernimmt Votum nicht von dort.** Der
bisherige bleibt. Folgt ein Name nicht nach, trägt ihn vielleicht schon ein anderes Konto,
auch eines ausser Dienst, oder die neue Adresse gehört einem anderen Konto. Heissen zwei Personen wirklich gleich, trägt die Verwaltung den
Namen in der Kontenliste ein.

**Ein reines Authentik-Konto braucht kein Kennwort.** `benutzer-anlegen.mjs`
verlangt zwar eines, aber es lässt sich danach entfernen
(`UPDATE app_user SET password_hash = NULL WHERE username = …`). Die lokale
Anmeldung weist ein solches Konto ab; hinein kommt es nur über Authentik. Das
ist die sauberere Lage als ein Kennwort, das niemand kennt und niemand ändert.

### Abmelden

«Abmelden» gilt für Votum. Beim zentralen Dienst bleibt die Person für die übrigen
Programme angemeldet, an diesem Gerät verlangt Votum bei «Mit Authentik anmelden»
aber wieder das Kennwort. **Geben Sie ein gemeinsames Notebook weiter, melden Sie sich
zusätzlich beim zentralen Dienst ab**, wenn dort andere Programme offen sind.

### Bestätigen vor Änderungen an Konten und Saalgeräten

Bevor die Verwaltung ein Konto anlegt, ein Kennwort setzt, Rolle oder Adresse ändert,
eine erste Anmeldung öffnet oder ein Konto wieder in Dienst stellt, bestätigt sie sich
in der Kontenliste: mit dem eigenen Kennwort oder mit einer neuen Anmeldung über
Authentik. Das gilt 15 Minuten an diesem Gerät. «Ausser Dienst stellen» geht jederzeit.
Dieselbe Bestätigung verlangt das Eintragen eines Saalgeräts, nicht das Widerrufen.

Für die Bestätigung über Authentik muss der Dienst den Zeitpunkt der Anmeldung nennen
(`auth_time` im Ausweis). Authentik führt die Angabe in seiner Beschreibung auf; probieren
Sie die Bestätigung nach dem Einrichten einmal aus.

### Wenn Authentik nicht antwortet

Die Anmeldeseite prüft die Erreichbarkeit beim Öffnen, mit Zeitlimit. Antwortet
Authentik nicht, weicht sie mit Hinweis auf die lokale Anmeldung aus, und die
Nutzung dieser Rückfallebene steht im Verlauf. Im Versammlungsraum ohne Netz
steht die Antwort in zwei Sekunden fest.

### Eigentümerzugang über Authentik

**Die Kennung kommt von selbst an.** Von Hand gepflegt, würde sie genau dann
veralten, wenn sie zählt: beim Eigentümerwechsel. Deshalb kommt die Authentik-User-UUID je
Eigentümer mit der Übernahme der Stammdaten, aus einer angebundenen
Verwaltungssoftware oder aus einer Datei in der wahlfreien Spalte
`person_authentik`, und wird an der Partei abgelegt (siehe [Die
Authentik-Kennung bei der
Übernahme](#die-authentik-kennung-bei-der-ubernahme-seit-20082026)).

**Der Anmeldeweg:** Auf `/z` erscheint neben dem
Eingabefeld für den Code der Knopf «Mit meinem Konto anmelden» — sofern
Authentik eingerichtet ist. Was dann geschieht:

| Lage | Was passiert |
|---|---|
| Kennung steht im festgehaltenen Stand einer offenen Versammlung | Zugang und Gerätesitzung entstehen, die Person landet in der **Warteliste** |
| Kennung ist dort nicht eingetragen | Meldung, kein Zugang — eine Kennung erzeugt keine Berechtigung |
| Zwei offene Versammlungen zu derselben Kennung | Rückfrage statt Zuteilung |
| Für diese Partei ist bereits ein Gerät angemeldet | Abgewiesen, nicht verdrängt — wie beim Kartencode |

Die Freigabe bleibt bei der Sitzungsleitung. Der Weg erscheint überall als
**«über eigenes Konto»** (`access_session.origin` und `attendance_event.channel`
tragen `authentik`), damit im Protokoll unterscheidbar bleibt, was verschieden
ist.

Was noch fehlt:

1. Die **Klammer zur Person** — sie setzt bis heute ein Mensch
   («Vorschlagen, nicht setzen»), weil ein falscher Treffer jemandem Zutritt zu
   einer fremden Versammlung gäbe. Mit einer Kennung statt eines Namens ist der
   Vorschlag hart genug, um ihn anzubieten. Bis dahin führt der Weg über
   `party.authentik_subject` aus der Übernahme.
2. Der **QR auf dem Telefon**, den die Sitzungsleitung scannt — dann entfällt
   auch das Abtippen am Eingang.

Im Saal führt der Weg bis dahin über die persönliche Zugangskarte. Und auch
danach gilt: **Das Stimmrecht folgt aus dem festgehaltenen Stand, nie aus
einer Kennung oder einer Gruppe.** Ein Konto kann den Verkauf einer Wohnung
überdauern, ein festgehaltener Stand nicht.

## Die Dateiablage

```bash
VERSAMMLUNG_DATEIEN=/daten/dateien
```

Hier liegen Nutzniessungsverträge, Anträge und später das Abschlusspaket. Der
Dateiname ist die Prüfsumme des Inhalts; unter einem Namen steht immer genau
dieser Inhalt und nie eine zweite Fassung.

Geschrieben wird atomar: erst eine Teildatei im selben Verzeichnis (Endung
`.teil`), dann umbenennen auf den Endnamen. Ein Abbruch mitten im Schreiben
lässt deshalb nie eine halbe Datei unter dem Prüfsummennamen stehen, sondern
höchstens eine liegengelassene Teildatei. Sie stört weder die Ablage noch die
Sicherung und wird nicht automatisch aufgeräumt. Abgelegt wird jedes Mal neu,
auch wenn unter dem Endnamen schon eine Datei liegt; eine beschädigte Datei wird
so ersetzt, sobald derselbe Inhalt wieder abgelegt wird. Von selbst erkannt wird
sie nicht.

**Zusammen mit der Datenbank zu sichern, nie getrennt.** Die Datenbank verweist
über die Prüfsumme auf die Datei. Wer nur eines von beidem sichert, hat später
einen Beschluss ohne seine Beilage oder eine Beilage, zu der kein Beschluss mehr
gehört.

## Die Zeitquelle

```bash
VERSAMMLUNG_OFFLINE=true
```

Das schaltet nichts ab und bestimmt den Betriebszustand nicht. Es kennzeichnet
im Verlauf, dass die Uhr ohne Netzabgleich lief. Eine Uhr ohne Abgleich kann
falsch gehen, und im Streitfall muss das erkennbar sein.

Setzen Sie es auf dem Notebook im Versammlungsraum, nicht auf dem Server.

## Zwei Wege, etwas einzurichten

**KI-Kette und Zeitstempeldienst lassen sich in der Anwendung** einrichten:
«Betreiber → Äussere Dienste», der Verwaltung vorbehalten. Der Weg über
Umgebungsvariablen hat zwei Folgen, die im Betrieb weh tun:

- Ein Modellwechsel verlangt Zugriff auf den Server und einen **Neustart** des
  Containers — der trifft alle, auch eine laufende Versammlung.
- Der **Zustand ist nirgends zu sehen.** Ein abgelaufener Zugangsschlüssel fällt
  niemandem auf, bis im Saal jemand auf «Vorschlag holen» drückt.

| | in der Anwendung | in der Umgebung |
|---|---|---|
| Wirkt | sofort | nach Neustart |
| Zugangsschlüssel | verschlüsselt in der Datenbank | im Klartext in einer Datei |
| Zustand sichtbar | ja, mit Prüfknopf | nein |
| Braucht | `VERSAMMLUNG_GEHEIMNIS` (nur für Schlüssel) | Serverzugriff |

**Die Anwendung hat Vorrang, gemischt wird nie.** Steht dort etwas, gilt es;
steht dort nichts, gilt die Umgebung. Beides zusammenzuhängen ergäbe eine Kette,
deren Reihenfolge niemand angeordnet hat — und beim Ausfall der ersten Stufe
fragte die Anwendung ein Haus, von dem der Betreiber nicht mehr weiss, dass es
eingetragen ist.

Solange die Umgebung gilt, lässt sich in der Anwendung **nichts anlegen**: Eine
einzelne neue Stufe würde die geltende Kette schlagartig ersetzen. Der Weg führt
über «In die Anwendung übernehmen» — danach stehen dieselben Stufen dort und
lassen sich einzeln ändern. Die Einträge in der Umgebung können stehen bleiben.

### Das Geheimnis für Zugangsschlüssel

```bash
openssl rand -hex 32     # → VERSAMMLUNG_GEHEIMNIS
```

Zugangsschlüssel liegen mit AES-256-GCM verschlüsselt in der Datenbank. Ohne
`VERSAMMLUNG_GEHEIMNIS` lässt sich alles Übrige eintragen, **Schlüssel aber
nicht** — sie kämen sonst im Klartext in jede Sicherungskopie. Die Oberfläche
sagt das vor dem Ausfüllen.

Was das leistet und was nicht: Geschützt ist der Weg über einen
**Datenbankauszug** — und das ist der Weg, über den solche Schlüssel tatsächlich
abhandenkommen. Wer den laufenden Server hat, hat beides; das ist die Grenze des
Verfahrens, kein Mangel der Umsetzung. Deshalb: **getrennt sichern.** Liegen
Auszug und Geheimnis am selben Ort, ist die Verschlüsselung eine Verzierung.

Geht das Geheimnis verloren, sind die abgelegten Schlüssel nicht mehr lesbar.
Das hält nichts auf: Die Stufe kommt ohne Schlüssel zurück, scheitert beim
Anruf und sagt dort, was fehlt.

## Der Zeitstempeldienst

In der Anwendung unter «Betreiber → Äussere Dienste», oder über die Umgebung:

```bash
VERSAMMLUNG_ZEITSTEMPEL_URL=https://freetsa.org/tsr
VERSAMMLUNG_ZEITSTEMPEL_NAME=freetsa.org
VERSAMMLUNG_ZEITSTEMPEL_FINGERABDRUECKE=32:E8:41:…:FC
```

Ein Zeitstempel nach RFC 3161 bezeugt, dass das **Siegel** eines
Abschlusspakets zu einem bestimmten Zeitpunkt bereits vorlag. Er sagt nichts
darüber, ob der Inhalt richtig ist — nur, dass er damals schon so aussah. Genau
das lässt sich später nicht mehr nachstellen.

Ohne Eintrag wird versiegelt, aber nicht bezeugt. Das Siegel gilt trotzdem; die
Lücke steht am Paket und als offener Punkt auf der Übersicht.

**Heften Sie das Zertifikat an.** Ohne die Fingerabdrücke prüft die Anwendung
zwar die Signatur, aber nicht, wer sie geleistet hat — sie nähme dann jede
Antwort an, die unter der eingestellten Adresse ausgeliefert wird.

**Der einfache Weg: «Prüfzeitstempel holen».** Die Anwendung stempelt einen
Zufallswert, zeigt den Fingerabdruck des Unterzeichners und bietet einen Knopf
zum Anheften. Genau deshalb gibt es ihn: Den Abdruck von Hand zu beschaffen —
eine Antwort besorgen, drei `openssl`-Aufrufe durch eine Pipe — macht in der
Praxis niemand, und ohne ihn fehlt die Sicherung still. Gestempelt wird auf
einen Zufallswert und nicht auf ein Siegel, damit die Probe nichts bezeugt, was
später als Beleg gelesen werden könnte.

Von Hand, wenn Sie eine Antwort schon haben:

```bash
openssl ts -reply -in zeitstempel.tsr -token_out \
  | openssl pkcs7 -inform der -print_certs \
  | openssl x509 -noout -fingerprint -sha256
```

Beide Schreibweisen werden angenommen — mit Doppelpunkten und ohne. Abgelegt
wird immer die Doppelpunktform in Grossbuchstaben, denn dagegen wird später
verglichen. Ein Abdruck in der anderen Schreibweise sähe richtig aus und passte
nie; der Zeitstempel gälte als «nicht angeheftet», und niemand fände den Grund.

**Welcher Dienst.** freetsa.org ist frei und für Entwicklung und Abnahme gut
genug. Wer vor Gericht damit argumentieren will, nimmt einen **nach ZertES
anerkannten** Anbieter. Anerkannt sind (Stand 08/2026, Liste beim BAKOM):
**DigiCert Switzerland AG, SIGN8 AG, SwissSign AG, Swisscom (Schweiz) AG**
sowie das BIT für die Bundesverwaltung. **Sectigo ist nicht darunter.**
Ausländische Anbieter helfen nicht weiter: Qualifizierte Zertifikate aus der EU
werden in der Schweiz nicht automatisch anerkannt; ein Verhandlungsmandat dazu
ist seit dem 29.01.2025 in Arbeit, ohne Zeitplan.

Im Betrieb ist DigiCert der Hauptdienst und freetsa der Ersatz
(Abschnitt «Der Ersatzdienst» unten).

**Was der Wechsel bringt — und was nicht.** Keine gesetzliche Vermutung: Die
Gleichstellung mit der eigenhändigen Unterschrift (OR Art. 14 Abs. 2bis) setzt
eine **qualifizierte Signatur** voraus und greift nur dort, wo das Gesetz
Schriftlichkeit verlangt. Für das Versammlungsprotokoll verlangt ZGB Art. 712n
Abs. 2 **keine Form**. Was der anerkannte Anbieter bringt, ist Aufsicht,
Haftung (ZertES Art. 17), Prüfbarkeit durch Dritte und eine Ausstellungspflicht
(Art. 13) — alles Gewicht bei der freien Beweiswürdigung (ZPO Art. 157), keine
Beweisregel.

**Wohin die Anfrage geht.** freetsa.org trägt im Zertifikat Würzburg, der Name
löst aber auf `2607:9d00::/32` auf — ARIN führt den Bereich auf **RackNerd LLC,
Kalifornien**. Die Anfrage geht also in die **Vereinigten Staaten**, nicht nach
Deutschland. Übermittelt wird allein der SHA-256 über das Manifest; nach
hiesiger Einschätzung ist das kein Personendatum, weil der Eingaberaum eine
Umkehrung ausschliesst. **Die Einschätzung hält nur unter dieser Bedingung:**
Wer je den Abdruck über ein einzelnes, inhaltsarmes Dokument stempelt — «Vollmacht
von A für B» —, macht daraus ein rekonstruierbares und damit personenbezogenes
Datum. Gestempelt wird deshalb ausschliesslich der Siegel-Abdruck.

Der Wechsel
kostet nichts: Alte Pakete behalten ihren alten Stempel, und das Prüfwerkzeug
sagt bei einem fremden Aussteller «Unterschrift stimmt, Aussteller nicht bestätigt»,
statt das Paket zu verwerfen.

**Ein Fall verdient trotzdem Aufmerksamkeit: der nachgeholte Stempel über einen
Wechsel hinweg.** Seit dem 22.09.2026 schreibt das Versiegeln die Stelle ins
Paket — sofern ihr Zertifikat angeheftet ist; ohne Anheftung gibt es keine
Erwartung, die mitreisen könnte. Wechseln Sie den Dienst, während für eine Versammlung noch ein
Zeitstempel aussteht, nennt das Paket die **alte** Stelle und der nachgeholte
Stempel kommt von der neuen. Das Prüfwerkzeug erkennt den Fall an der Herkunft
des Stempels — nachgeholte werden getrennt eingereicht — und meldet ihn als
gewöhnlichen Hinweis statt als Widerspruch. Sauberer ist es dennoch, offene
Zeitstempel **vor** dem Wechsel nachzuholen; die Übersicht führt sie als offene
Punkte.

**Jeder Anlauf wird vollständig geprüft** — Abdruck, Zufallswert, Signatur,
Gültigkeit des Zertifikats zum bezeugten Zeitpunkt, Anheftung. Besteht er die
Prüfung nicht, wird **wiederholt**: bis zu drei Anläufe mit einer und zwei
Sekunden Pause, jeder mit frischem Zufallswert. Ein Lastverteiler, der einen
schlechten Knoten erwischt, kostet damit nichts weiter; ohne Wiederholung bliebe
das Siegel unbezeugt, und bemerkt würde es erst, wenn jemand die Übersicht
liest. Brauchte es mehr als einen Anlauf, steht das am Siegel — ein wackelnder
Dienst soll sich nicht wie ein reibungsloser lesen.

Weist der Dienst die **Anfrage** ab, wird nicht wiederholt: Das ändert sich
durch Klopfen nicht und verzögerte bloss das Versiegeln.

**Klappt es endgültig nicht**, steht der Grund am Siegel. Die Anwendung
unterscheidet dabei zwei Fälle, und der Unterschied ist der Punkt:

| Zustand | Was er heisst |
|---|---|
| **ausstehend** | Der Dienst war nicht erreichbar. Nachholen, sobald wieder Verbindung besteht. |
| **gescheitert** | Der Dienst hat abgelehnt, oder die Antwort hielt der Prüfung nicht stand. Das geht nicht von selbst weg — hinschauen. |

Nachgeholt wird von Hand, auf der Siegelseite. Kein Auftrag, der nachts läuft:
Wer abschliesst, soll sehen, ob die Bezeugung geklappt hat.

### Der Ersatzdienst (13.11.2026)

Neben dem Hauptdienst lässt sich ein **Ersatzdienst** eintragen: dieselbe
Maske, ein zweiter Kasten darunter. Er springt ein, wenn der Hauptdienst keinen
**geprüften** Stempel liefert: unerreichbar, abgewiesen, oder sein Zertifikat
ist nicht angeheftet. Dann bezeugt der Ersatz das Siegel.

| | Hauptdienst | Ersatzdienst |
|---|---|---|
| Einstellbar in | Anwendung und Umgebung | **nur Anwendung** |
| Gefragt | immer zuerst | erst nach dem Hauptdienst |
| Anläufe | bis zu drei | genau einer |
| Anheftung | eigene Liste | eigene Liste |

**Warum es ihn gibt.** Der Anlass ist eine Eigenschaft der Anheftung: Sie ist
streng, und das ist ihr Zweck. DigiCert wechselt sein Unterzeichnerzertifikat
von Zeit zu Zeit; der Name trägt die Jahreszahl, derzeit «DigiCert SHA256
RSA4096 Timestamp Responder 2026 1». Nach einem Wechsel weist die Anwendung
**jeden** DigiCert-Stempel ab, bis jemand den neuen Abdruck anheftet; im
Zweifel merkt es niemand, bis ein Siegel ohne Bezeugung dasteht. Der Ersatz
schliesst genau dieses Fenster, ohne die Prüfung irgendwo weicher zu machen:
Es kommt eine zweite, ebenso geprüfte Stelle dazu.

**Jeder Dienst prüft gegen seine eigene Liste.** Ein Abdruck, der beim
Hauptdienst hinterlegt ist, deckt den Ersatz nicht, und umgekehrt. Wer den
einen anheftet, ändert am anderen nichts.

**Ohne angeheftetes Zertifikat wird der Ersatz nicht gefragt.** Sonst nähme
die Anwendung jede Antwort an, die unter seiner Adresse ausgeliefert wird.
Weil DigiCert über `http` läuft, könnte jemand im Netzweg den Hauptdienst
gezielt scheitern lassen; die Ausweichung darf dann nicht die schwächere
Prüfung sein. Am Siegel steht der Grund, wenn der Ersatz deshalb ausblieb.

**Ohne Hauptdienst kein Ersatz.** Steht nur der Ersatz da, meldet die
Anwendung weiter «kein Zeitstempeldienst hinterlegt» und fragt niemanden. Der
Ersatz ist eine Ausweichung und keine zweite erste Stelle.

**Was am Siegel steht.** Springt der Ersatz ein, nennt die Bemerkung beide:
«Bezeugt durch Free TSA (Ersatz); der Hauptdienst DigiCert scheiterte: …».
Scheitern beide, stehen beide Gründe da. Der Zustand folgt dem Ersatzanlauf.

**Was das Paket nennt.** Das Manifest führt seit dem 13.11.2026 neben der
Stelle des Hauptdienstes auch die des Ersatzes, mit beiden Zertifikaten. Der
Ersatz steht dort, sobald für ihn ein Zertifikat angeheftet ist, auch wenn der
eingetragene Hauptdienst selbst keinen Abdruck hat. Sonst meldete die Seite
«Prüfen» einen Stempel des Ersatzes als Widerspruch im Paket, «dafür gibt es
keine harmlose Erklärung», und das wäre im Fall des Einspringens schlicht
falsch. Zwei Grenzen: Ein Ersatz ohne angeheftetes Zertifikat steht nicht im
Paket, weil er nie gefragt wird. Und ohne eingetragenen Hauptdienst steht auch
der Ersatz nicht da, weil dann niemand gefragt wird.

Nach einem Zertifikatswechsel bei DigiCert bleibt der **alte** Abdruck
angeheftet. Das Manifest nennt dann diesen alten Abdruck und den Ersatz; der
beigelegte Stempel stammt vom Ersatz, wenn er eingesprungen ist; scheiterte
auch er, liegt keiner bei.

Umgekehrt: Ist der Hauptdienst eingetragen, aber ohne Abdruck, und nur der
Ersatz angeheftet, stempelt im Regelfall der Hauptdienst. Sein Aussteller
steht dann in keiner Liste des Pakets; die Seite «Prüfen» wertet das nicht als
Widerspruch, weil das Paket für den Hauptdienst keinen bestimmten Aussteller
erwartet.

**Die Umgebung kennt keinen Ersatz.** `VERSAMMLUNG_ZEITSTEMPEL_*` beschreibt
den Hauptdienst; ein Ersatz dort wäre eine Ausweichung, deren Zustand niemand
sieht. Er wird ausschliesslich in der Anwendung eingetragen und steht mit
Setzen und Entfernen im Verlauf.

**Was einzutragen ist:**

| | Hauptdienst | Ersatzdienst |
|---|---|---|
| Adresse | `http://timestamp.digicert.com` | `https://freetsa.org/tsr` |
| Bezeichnung | DigiCert | Free TSA |
| Zertifikat | anheften über «Prüfzeitstempel holen» | ebenso, mit eigener Liste |

Beide Abdrücke entstehen aus der Probe des jeweiligen Dienstes; der Knopf
steht in jedem Kasten und heftet nur an den Dienst an, der gefragt wurde.

## Die KI-Anbindung

**Vorgabe: aus.** Ohne Eintrag bleibt die Anwendung vollständig benutzbar — es
gibt keinen Ablaufschritt, der eine KI voraussetzt.

**Welches Modell Sie befragen, entscheiden Sie.** Die Anwendung schreibt keinen
Anbieter vor. Gesprochen wird OpenAI-kompatibel (`/chat/completions`), und das
bieten praktisch alle: Infomaniak, Mistral, OpenAI — oder ein Modell auf Ihrem
eigenen Rechner, dann verlässt kein Wort das Haus.

### Die Kette

Eingerichtet werden **Stufen**. Stufe 1 wird zuerst gefragt; antwortet sie nicht,
kommt Stufe 2 dran. Wer keine Ausweichung braucht, richtet nur eine ein.

In der Anwendung unter «Betreiber → Äussere Dienste», mit einem **Prüfknopf je
Stufe**: Er ruft genau die an, auf deren Knopf gedrückt wurde — nicht über die
Kette, denn die wiche bei Ausfall aus, und dann meldete die Prüfung «geht» und
gemeint wäre die Nachbarstufe.

**Die Reihenfolge stellen die Pfeile um.** Eine neue Stufe
kommt ans Ende — eine, die stillschweigend zur ersten würde, wechselte das
Modell, das im Saal antwortet. Wer sie nach vorn holen will, schiebt sie mit
«↑» dorthin; getauscht wird immer mit dem Nachbarn, und die Nummern werden
lückenlos neu vergeben.

Das Änderungsformular fasst Bezeichnung, Adresse, Modell, Geduld und Schlüssel
an, die Nummer nicht. Entfernen Sie eine Stufe zum Tauschen nicht: Dabei geht
ihr Zugangsschlüssel verloren, denn angezeigt wird er nie wieder. Der Tausch
selbst braucht eine **aufschiebbare** Eindeutigkeit: Er
durchläuft zwangsläufig einen Zwischenstand mit zwei gleichen Nummern, und ein
Hilfswert ist nicht zu haben — `position` reicht nur von 1 bis 9, bei neun
Stufen ist keine Nummer frei. Jeder Tausch steht als eigene Art im Verlauf
(`ai.stage.moved`): Wer später fragt, warum ein anderes Haus im Protokollvermerk
steht, sucht genau diesen Eintrag.

Über die Umgebung geht es weiterhin:

```bash
VERSAMMLUNG_KI_1_NAME=Infomaniak (CH)
VERSAMMLUNG_KI_1_URL=https://api.infomaniak.com/2/ai/<produkt>/openai/v1/chat/completions
VERSAMMLUNG_KI_1_MODELL=mistralai/Mistral-Small-4-119B-2603
VERSAMMLUNG_KI_1_SCHLUESSEL=…

VERSAMMLUNG_KI_2_NAME=Mistral (EU/FR)
VERSAMMLUNG_KI_2_URL=https://api.mistral.ai/v1/chat/completions
VERSAMMLUNG_KI_2_MODELL=mistral-small-latest
VERSAMMLUNG_KI_2_SCHLUESSEL=…
```

Andere Möglichkeiten, gleichwertig eingerichtet:

| Wohin | URL | Bemerkung |
|---|---|---|
| OpenAI | `https://api.openai.com/v1/chat/completions` | Inhalte verlassen die Schweiz |
| Lokal (Ollama) | `http://127.0.0.1:11434/v1/chat/completions` | Schlüssel bleibt leer, nichts verlässt das Haus |
| Lokal (llama.cpp, vLLM) | `http://…/v1/chat/completions` | dito |

> **Der NAME steht später im Nachweis** und im Protokollvermerk. Schreiben Sie
> hinein, was ein Leser wissen muss — insbesondere den Standort. Die Anwendung
> kann nicht wissen, wo Ihr Modell steht; sie gibt weiter, was Sie eintragen.

**Ausgewichen wird nur bei Ausfall:** Zeitüberschreitung, nicht erreichbar, 429,
5xx. Nie, weil eine Antwort nicht gefällt — eine Prüfung so lange zu wiederholen,
bis sie passt, wäre das Gegenteil einer Prüfung. Je Stufe ein Versuch; die Kette
ist die Wiederholung. Wer nur eine Stufe einrichtet, bekommt dort zwei Versuche.

**Fällt alles aus**, gibt es einen Hinweis und keinen Abbruch. Kein Ablauf hängt
an der KI.

### Was gemessen wurde

Zeiten sind nicht nebensächlich: Eine Prüfung, die im Saal zwanzig Sekunden
braucht, benutzt niemand. Gegen dieselbe Traktandenprüfung (Stand 05.08.2026,
über Infomaniak):

| Modell | Zeit | Ergebnis |
|---|---|---|
| `mistralai/Mistral-Small-4-119B-2603` | 1,4 s | sauberes JSON, brauchbare Befunde |
| `swiss-ai/Apertus-v1.5-70B` | 1,1 s | sauberes JSON, knapper |
| `mistralai/Ministral-3-14B-Instruct-2512` | 5,2 s | JSON in Zäunen (wird abgeräumt) |
| `google/gemma-4-31B-it` | 26,7 s | brauchbar, aber im Saal unbrauchbar |
| `Qwen/Qwen3.5-122B-A10B-FP8` | — | leerer Inhalt (Reasoning-Modell) |

Messen Sie nach, bevor Sie ein Modell in den Saal lassen. Ein Reasoning-Modell,
das seinen Text in ein anderes Feld legt, gilt der Anwendung als Ausfall der
Stufe — nicht falsch, aber unnötig, wenn ein passendes danebensteht.

### Was hinausgeht — und was vorher unkenntlich gemacht wird

Übermittelt wird **nur, was die jeweilige Prüfung braucht**: bei der
Traktandenprüfung Titel, Inhalt und Antragswortlaut, für den Abgleich auf
Widersprüche zusätzlich die Titel der übrigen Traktanden. Keine Einheiten, keine
Wertquoten, keine Zuordnung zu Personen.

**Jeder Eigentümer hat eine Bezeichnung**, durchnummeriert je Versammlung:
«[Person 1]», «[Person 2]». Wo der Name als **Feld** vorliegt — Antragsteller,
Vertretung, Nutzniesser —, wird gar nicht gesucht, sondern von vornherein diese
Bezeichnung gesetzt. Das ist der verlässliche Teil.

**Im Fliesstext wird zusätzlich gesucht.** «Sanierung Balkon Familie Meier» ist
ein getippter Satz, und dort hilft keine Feldzuordnung. Gesucht wird gegen die
Namen, die Votum zu dieser Gemeinschaft und den mit ihr verbundenen kennt:
Eigentümer und ihre Vertretungen, Nutzniesser, Bevollmächtigte, Antragsteller,
Vorsitz und Protokollführung. Steht als Antragsteller eine Firma, wird sie nur als Ganzes
ersetzt, ein Gremium wie «Bauausschuss» gar nicht. Gesucht wird in den Formen, in denen sie wirklich getippt
werden: «Meier», «Familie Meier», «A. Meier», «Meiers Antrag», «Mueller» ohne
Umlaut. Was zurückkommt, ist wieder der Satz von vorher.

Drei Eigenheiten sind Absicht:

- **Eine Person, ein Platzhalter.** «Anna Meier», «Meier», «Frau Meier» und
  «A. Meier» werden alle zu «[Person 4712]». Ein Modell muss erkennen können,
  dass dieselbe Person gemeint ist — Nummern mit Buchstaben dahinter machten das
  schwerer, und ein Modell las «[Person 2b] [Person 2c]» prompt als zwei Leute.
- **Die Nummer wird gerechnet, nicht gezählt.** Sie hängt allein an der Kennung
  der Person. Wird jemand entfernt, nimmt er seine Nummer mit und niemand erbt
  sie — bei fortlaufender Zählung wäre aus einem Meier nach dem Löschen ein Kunz
  geworden. Deshalb sind die Nummern vierstellig und nicht 1, 2, 3.
- **Zurück kommt der erfasste Name.** Es gibt keine Schreibweise mehr, auf die
  man zurückfallen könnte. Im Protokoll ist das die richtigere Angabe — aus
  «Familie Meier» wird «Anna Meier». Die Anrede wandert mit in den Platzhalter,
  sonst stünde dort «Familie Anna Meier»; nebenbei verrät so auch kein «Frau
  [Person 7]» mehr das Geschlecht.
- **Bei Gleichnamigen keine Nummer.** Gibt es zwei Meier, ist «Meier» allein
  «[Name 1]» und keine bestimmte Person; dort kommt die Zeichenfolge zurück,
  die dastand.

> **Der Preis, offen benannt:** Weil der erfasste Name zurückkommt, wäre ein zu
> viel geschütztes Wort nicht mehr harmlos — aus «im winter» würde «im Beat
> Winter». **Einwortige** Formen greifen deshalb nur, wo das Wort gross
> geschrieben steht. Das heisst umgekehrt: «meier hat widersprochen» aus einer
> hastigen Notiz bleibt ungeschützt. Von zwei schlechten Möglichkeiten die, die
> keinen Text beschädigt.

**Die Suche im Fliesstext ist die schwächere Hälfte**, und das wird hier nicht
schöngeredet. Sie übersieht einen Vertippten («Meyer» statt «Meier»), einen
Übernamen und jeden, der in keiner Liste steht — den Nachbarn, den Handwerker,
den Anwalt der Gegenseite. Und sie kann nichts gegen den Satz ausrichten, der
**ohne Namen** eine Person bezeichnet: «der Eigentümer der Attikawohnung» ist in
einer Gemeinschaft mit einer Attikawohnung so eindeutig wie ein Name.

Deshalb die drei Riegel zusammen und nicht die Maskierung allein:

1. Es geht nur hinaus, was die Prüfung **braucht** — keine Einheiten, keine
   Quoten, keine Zuordnung zu Personen.
2. **Nach dem Senden lässt sich ansehen, was übermittelt wurde.** Wörtlich,
   aufklappbar, jedes Mal, mit der Zahl der ersetzten Namen daneben. Vorher zeigt
   Votum es nicht: Steht im Text ein Name, den es nicht kennt, gehört er vor dem
   Klick heraus.
3. Die Gemeinschaft entscheidet, ob überhaupt (Vorgabe: aus) — und der
   Betreiber, wohin. Bei einem Modell auf dem eigenen Rechner verlässt nichts
   davon das Haus.

### Der Weg zurück: was hereinkommt

Die drei Riegel oben regeln, was **hinausgeht**. Der Rückweg hat eine eigene
Frage: Der geprüfte Text ist nicht immer der eigene. Ein Traktandum darf von
einem Eigentümer stammen, und wer einen Antrag einreicht, kann darin die
Maschine ansprechen.

Der übliche Schaden fällt aus — Svelte setzt Text als Text, an keiner Stelle wird
eine Modellantwort als Auszeichnung eingesetzt, und keine der vier Funktionen
darf etwas ändern.

Beim **Erfordernisvorschlag** kann kein Erfordernis erfunden werden: Das Modell
wählt je Frage aus zwei bis vier vorgegebenen Antworten, den Fall rechnet
danach `laufe()` aus dem Regelwerk. Es kann aber sehr wohl **falsch abbiegen**,
und es gibt zu jedem Schritt eine **Begründung** in freiem Text zurück. Deshalb
steht auch dieser Weg gekennzeichnet da — und deshalb steht über dem Vorschlag
der Satz «Lesen Sie die Antworten, nicht das Ergebnis».

Beim **Protokollentwurf** fällt jeder Absatz durch, der eine Zahl, einen
Platzhalter oder einen Lückentext enthält, die nicht in der Notiz standen. Ein
frei erfundener Name, den das Namensverzeichnis nicht kennt und der deshalb nie
maskiert wurde, fällt dabei **nicht** auf — dagegen hilft nur, den Vorschlag
neben der Notiz zu lesen, und genau so steht er da.

Was bleibt, ist der **Befundtext selbst**: freier Text vor den Augen der
Sitzungsleitung. Dagegen hilft kein Filter — wer weiss, dass gefiltert wird,
formuliert um. Es hilft die Herkunftsangabe: Alles, was ein Modell formuliert
oder gewählt hat, steht in einem Kasten mit Balken und der Beschriftung
**Antwort von …**. Alles ausserhalb hat die Anwendung gerechnet.

### Wo eingerichtet wird

«Betreiber → Äussere Dienste» — Stufe hinzufügen, ändern, aus der Kette nehmen,
Verbindung prüfen. Der Verwaltung vorbehalten, **auch das Lesen**: Hier steht,
wohin Inhalte der Versammlung hinausgehen; das ist eine Auskunft über die
Aussenwege, keine Stammdatenliste.

**Solange die Kette aus der Umgebung gilt, steht dort nur «Verbindung prüfen».**
Ändern, Entfernen und Hinzufügen erscheinen erst, nachdem «In die Anwendung
übernehmen» gedrückt wurde — der Grund steht oben in diesem Kapitel. Wer die
Knöpfe sucht und den Satz daneben nicht liest, hält die Stufen für unveränderlich.

**Der Prüfknopf antwortet an der Stufe**, auf deren Knopf gedrückt wurde: «…
antwortete in 262 ms («Bereit»)» in grün, die Absage in Warnfarbe, beides
unmittelbar unter der Zeile. Während des Anrufs heisst der Knopf «fragt an …»
und ist gesperrt.

### Die KI abschalten — an welcher Stelle?

Es gibt zwei verschiedene Schalter, und der häufigere ist nicht dieser hier:

| Was Sie wollen | Wo |
|---|---|
| Eine Gemeinschaft soll keine KI nutzen | bei der **Gemeinschaft**, Angaben — Vorgabe ist ohnehin **aus** |
| Eine einzelne Funktion ausnehmen | ebenda, je Funktion |
| Kein Modell mehr hinterlegen (ganze Anlage) | «Äussere Dienste» — alle Stufen aus der Kette nehmen |

**Die letzte Stufe ist die heikle.** Wird sie entfernt, gilt wieder die Kette aus
der Umgebung, falls dort `VERSAMMLUNG_KI_…` gesetzt ist — die Anwendung fällt auf
den Rückfall zurück, und abgeschaltet ist damit nichts. Wer die KI auf dieser
Ebene wirklich stilllegen will, nimmt die Stufen **hier** weg *und* die Einträge
aus der Umgebung (danach Neustart). Die Seite sagt das an der Stelle, an der
entfernt wird, und nennt die Zahl der wartenden Umgebungsstufen.

Der Zugangsschlüssel wird nie angezeigt — auch nicht als Punktereihe mit dem
echten Wert dahinter, denn ein `<input value="sk-…">` steht im ausgelieferten
HTML. Zu sehen ist eine Andeutung (`sk-…890`), gerade genug, um zwei
auseinanderzuhalten. Ein **leeres** Schlüsselfeld heisst «unverändert», nicht
«löschen»: Sonst verlöre ein blosser Namenswechsel den Zugang, und bemerkt würde
es erst im Saal. Zum Entfernen gibt es ein eigenes Häkchen.

**Der Schlüssel gilt nur für den Anbieter, für den er eingetragen wurde.** Führt die
neue Adresse zu einem anderen Server, verlangt Votum den Schlüssel dazu neu; ein anderer
Pfad beim selben Anbieter behält ihn.

### Zwei Schalter beim Betreiber

Unter **Betreiber** stehen zwei Angaben, die für die ganze Anlage gelten:

- **Hinweise ausblenden.** Die KI-Abschnitte stehen an vier Stellen; ist die KI
  nicht zugelassen, zeigen sie sonst dauerhaft den Grund. Reine Anzeige — was
  zugelassen ist, bleibt sichtbar und benutzbar.
- **Maschinenvermerk im Protokoll.** Vorgabe an. Er steht in einem Dokument, das
  an alle Eigentümer geht; über dessen Inhalt entscheidet die Sitzungsleitung.
  **Der Nachweis bleibt in jedem Fall** — abschaltbar ist die Zeile im
  Protokoll, nicht die Nachvollziehbarkeit. Sonst wäre es kein Schalter, sondern
  ein Radiergummi.

### Je Gemeinschaft und je Funktion

Zugelassen wird die KI **je Gemeinschaft** (Vorgabe: aus), und einzelne
Funktionen lassen sich ausnehmen — eine Gemeinschaft kann die Traktandenprüfung
wollen und den Protokollentwurf nicht.

### Was festgehalten wird

Jede Nutzung mit Zeitpunkt, Funktion, Gegenstand, **Stufe** und dem, was die
Sitzungsleitung damit gemacht hat: angenommen, abgelehnt, verändert übernommen.
Beim Protokollentwurf gilt schon das Übernehmen eines Absatzes als Entscheid.
**Nicht** die Anfrage und nicht die Antwort — der Nachweis ist eine Auskunft
darüber, wer was entschieden hat, kein zweiter Speicher für Personenbezogenes an
einer Stelle, die nie gelöscht wird.

<!-- nur-intern: Produktentscheid 16.11.2026, das Werkzeug des Hauses steht nicht im öffentlichen Handbuch; scripts/handbuch-bauen.mjs lässt den Abschnitt weg. -->

## Die Übernahme aus immotool

**Vorgabe: aus.** Ohne Eintrag erscheint die Wahl auf der Übernahmeseite gar
nicht — dort steht dann wie bisher der Dateiwähler. Und wer immotool gar nicht
einsetzt, merkt von diesem Abschnitt nichts.

```bash
VERSAMMLUNG_IMMOTOOL_URL=https://immotool.example.ch
VERSAMMLUNG_IMMOTOOL_TOKEN=…
# nur bei mehreren Betreibern in einer Installation:
VERSAMMLUNG_IMMOTOOL_BETREIBER=<Kennung aus operator.id>
```

**Die Anbindung gehört einem Betreiber.** Der Zugang gilt für die ganze Installation.
Gibt es nur einen Betreiber, ist es seiner. Bei mehreren sieht sie nur der genannte;
fehlt die Angabe, sieht sie keiner. Die Kennung nennt
`SELECT id, name FROM operator` in der Datenbank. Die Liste der Liegenschaften sieht nur
die Verwaltung, nicht die Sitzungsleitung.

Der Schlüssel ist derselbe Wert, der in immotool als
`IMMOTOOL_VERSAMMLUNG_EXPORT_TOKEN` steht. Erzeugen mit `openssl rand -hex 32`;
kürzer als 32 Zeichen weist immotool ab.

### Was übernommen wird

Eigentümer, Einheiten, Wertquoten — und die weiteren Verteiler, **sofern es sie
hier auch gibt**. Ein Verteiler heisst in immotool nur «Aufzug»; hier trägt er
zusätzlich einen Schlüssel. Kennt die Gemeinschaft den nicht, bleibt die Spalte
weg und der Hinweis nennt den Schlüssel, unter dem Sie ihn anlegen. Dass die
Spalte mitkäme und dann jede Einheit daran scheiterte, wäre der schlechtere
Weg — und der wäre schwer zu deuten.

### Offen: die Einheiten eines Unterobjekts

**Status am 09.09.2026: nicht entschieden, und das ist Absicht.**

Eine Liegenschaft kann im immotool Unterobjekte haben, etwa «Haus A» unter
«MEG Einstellhalle». Dass die Einheiten eines Unterobjekts zur Wurzel gehören,
ist dort inzwischen entschieden (Auftraggeber, 07.09.2026) und in mehreren Lesern
umgesetzt. **Für die Übernahme hierher gilt das ausdrücklich nicht.**

Die Frage ist enger und gehört uns, nicht dem immotool: **Zählt eine Einheit
unter «Haus A» beim Quorum der Gemeinschaft mit, und wessen Stimmrecht ist
sie?** Solange das offen ist, liefert `versammlung_stammdaten` die Einheiten
eines Unterobjekts **nicht** mit. Das ist die Fassung, die niemanden falsch
abstimmen lässt: Eine Einheit, die fehlt, fällt beim Erfassen auf. Eine, die zu
viel da ist, verschiebt still ein Quorum.

**Und sie ist hier nicht nur unentschieden, sondern nicht abbildbar**
(nachgemessen am 09.09.2026). Diese Anwendung kennt unterhalb der Gemeinschaft
gar keine Zwischenebene: `unit` hängt mit `stweg_id` direkt an der Gemeinschaft
(Migration 005), und eine Hierarchie gibt es nur eine Ebene höher, zwischen
Gemeinschaften (`uebergeordnete_mit_eltern` in `domain/gemeinschaft.ts`).
Quorum und Stimmrecht rechnen auf den Einheiten dieser einen Gemeinschaft.

Eine übernommene Einheit unter «Haus A» hätte hier also keinen Ort, an dem ihre
Zugehörigkeit stünde. Die zurückhaltende Fassung drüben ist damit nicht bloss
vorsichtig, sondern die einzige, die zu widerspruchsfreien Daten führt. Wollte
man es ändern, wäre das ein **Modellentscheid hier** (eine eigene Gemeinschaft
je Haus, oder ein Merkmal an der Einheit) und keine Frage der Schnittstelle.

Im immotool steht die Frage in
`immotool/docs/pendenzen/2026-09-09-einheiten-unter-unterobjekten.md` unter
«Offen», Punkt 6, und der Wächtereintrag dort trägt bewusst **keine**
Begründung, sondern die Kennzeichnung «ungeprüft» — er sagt damit «hier ist
eine Entscheidung offen» statt «hier ist alles in Ordnung».

**Warum das hier steht.** Die Antwort liegt bei uns, dokumentiert war die Frage
aber nur beim Absender. Eine Frage, die nur dort steht, wo sie nicht
beantwortet wird, findet niemand. Wer hier an Quorum oder Stimmrecht arbeitet,
soll sie finden, bevor er die Übernahme für vollständig hält.

### Was nicht übernommen wird

Vier Dinge weiss immotool nicht, und die Anwendung erfindet sie nicht:

| Angabe | Was stattdessen gilt |
|---|---|
| Nutzniessung | bleibt leer; hier erfassen |
| Juristische Person | alles gilt als natürliche Person |
| Wer die Stimme einer Gemeinschaft ausübt | die erstgenannte Person |
| Kopfstimme | aus der Nutzungsart abgeleitet: Nebenobjekt ohne, alles andere mit |

Alle vier stehen vor der Übernahme als Hinweis auf dem Bildschirm, und jede
Abweichung erscheint in der Vorschau als Änderung. Sie sind danach bei den
Eigentümern und Einheiten zu berichtigen.

### Der Stichtag

immotool führt Eigentum mit Gültigkeitszeitraum. Übernommen wird, wer **am
Stichtag** eingetragen ist — und ab demselben Tag gilt die Zuordnung auch hier.
Wer eine Versammlung zum 1. Januar vorbereitet, trägt den 1. Januar ein, nicht
heute.

### Was Widersprüche in immotool auslösen

Sie werden gemeldet, nicht geglättet. Stehen an einer Einheit zwei Eigentümer,
ist sie aber als Alleineigentum erfasst, übernimmt die Anwendung Miteigentum —
eine Einheit, eine Stimme (ZGB Art. 712o Abs. 1) — und sagt, dass das in
immotool zu berichtigen ist. Zwei Menschen können an derselben Einheit kein
Alleineigentum haben; das ist kein Grenzfall, sondern ein Widerspruch.

### Wenn immotool nicht antwortet

Dann steht das im Band über der Seite, und dort steht auch, was ohne den Dienst
weiterhin geht: die Übernahme aus einer CSV-Datei und die Erfassung von Hand.
**Eine laufende Versammlung ist nie betroffen** — übernommen wird bei der
Vorbereitung, nicht im Saal. Auf dem Notebook im Versammlungsraum bleiben beide
Einträge deshalb leer.

<!-- /nur-intern -->

## Die Authentik-Kennung bei der Übernahme (seit 20.08.2026)

Bringt die Übernahme der Stammdaten zu einem Eigentümer eine Authentik-Identität
mit, aus einer angebundenen Verwaltungssoftware oder aus der Spalte
`person_authentik` einer Datei, kommt deren Kennung mit: die UUID aus dem
`sub`-Anspruch, nie die E-Mail-Adresse. Sie ist
die Grundlage des Eigentümerzugangs (siehe oben) und steht danach bei den
Eigentümern als «Authentik-Kennung hinterlegt».

Das Stimmrecht folgt unverändert aus dem festgehaltenen Stand, nie aus einer
Kennung. Und die Kennung muss **vor der Freigabe** stehen: Eingelöst wird gegen
`snapshot_party`, und die Freigabe friert ein.

Die Regeln:

- **Nur, wo eine Person allein besitzt** (bei der Übernahme aus einer
  angebundenen Verwaltungssoftware). Gehört eine Einheit zweien, gehört
  ihnen auch die Stimme gemeinsam; welche der beiden sich dafür anmelden darf,
  entscheidet die Bewirtschaftung. Die Übernahme lässt die Kennung dann weg und
  sagt es im Hinweis, statt eine der beiden auszuwählen. Beim Dateiweg prüft
  Votum das nicht; tragen Sie die Kennung dort nur an einer Einheit mit einer
  Person ein.
- **Sie folgt der Quelle.** Führt die Datei die Spalte `person_authentik`, gilt
  auch ein leeres Feld: Die hinterlegte Kennung fällt weg, und die Vorschau zeigt
  es vorher an. Eine Datei **ohne** die Spalte lässt sie stehen, solange die Zeile
  sonst gleich bleibt.
- **Sie fällt weg, wenn jemand anderes dahinterstehen könnte:** bei einem anderen
  Namen, einer anderen Vertretung oder einer verknüpften Person, die anders heisst;
  an einer gemeinschaftlichen Zeile auch, wenn eine mitberechtigte Person wegfällt
  oder jemand anderes hinter ihr steht. Von Hand gilt das wie bei der Übernahme. Eine Heirat
  sieht für Votum gleich aus wie ein Eigentümerwechsel. Die Person kommt dann mit
  der Zugangskarte herein, und die nächste Übernahme mit der Spalte setzt die
  Kennung wieder. Der Verlauf nennt den Grund. Eine schon freigegebene Versammlung
  behält ihren festgehaltenen Stand.
- **Nur eine je Zeile, und nur in UUID-Form.** Zwei Kennungen an einer Stimme
  wären zwei Menschen, die sich beide dafür anmelden dürften; eine
  E-Mail-Adresse an dieser Stelle wäre eine Kennung, die neu vergeben werden
  kann. Beides weist die Vorschau ab.
- **Eine Kennung gehört einer Partei.** Steht dieselbe zweimal in der Datei
  oder gehört sie hier schon einer anderen Partei, fällt die betroffene Zeile
  durch — mit Nennung der Zeile beziehungsweise der Partei, der sie gehört. Die
  übrigen Zeilen laufen normal durch. Der Grund für die Prüfung an dieser
  Stelle: In der Datenbank wacht ein eindeutiger Index darüber, aber der
  schlägt erst beim Schreiben zu, und die Übernahme läuft in **einer**
  Transaktion — eine doppelte Kennung nähme sonst allen anderen Zeilen ihren
  Lauf.

> **Wenn eine Kennung wirklich wandern soll**, etwa weil dieselbe Person in der
> Quelle doppelt erfasst war: Sie ist dort zu bereinigen. Die Anwendung löst
> das nicht von selbst auf — sie sagt, was sie vorfindet.

## Der Mailausgang

**Vorgabe: aus.** Ohne Eintrag erscheint der Versandknopf gar nicht, und die
Anwendung bleibt genau so benutzbar wie bisher: Sie erzeugt die Dateien —
Traktandenliste, Zugangskarten, Versandpaket —, verschickt werden sie über Ihr
Mailprogramm oder Ihre Dokumentenablage.

```bash
VERSAMMLUNG_SMTP_HOST=mail.example.ch
VERSAMMLUNG_SMTP_PORT=587
VERSAMMLUNG_SMTP_BENUTZER=versammlung@example.ch
VERSAMMLUNG_SMTP_KENNWORT=…
VERSAMMLUNG_SMTP_ABSENDER=versammlung@example.ch
VERSAMMLUNG_SMTP_ABSENDERNAME=Ihre Bewirtschaftung
```

Ohne `HOST` oder ohne `ABSENDER` gilt der Ausgang als nicht eingerichtet.

### Verschlüsselt oder gar nicht

Auf Port 465 ist die Verbindung von Beginn an verschlüsselt; auf jedem anderen
Port verlangt die Anwendung **STARTTLS** und bricht ab, wenn der Server es nicht
anbietet. Es gibt keinen Rückfall auf unverschlüsselt: Sonst gingen das Kennwort
und mit ihm die Anhänge im Klartext über die Leitung — und die Anhänge tragen
persönliche Zugangscodes.

### Je Person eine Nachricht

**Nie eine Sammelmail.** Jeder Eigentümer bekommt eine eigene Nachricht mit
**seiner** Karte. Wer einen fremden Zugangscode hat, kann in fremdem Namen
abstimmen; ein Verteiler oder ein Kopie-Feld verschenkte ihn an alle.

Verschickt wird nacheinander, nicht gleichzeitig: Mailserver drosseln, und eine
Drosselung bei zwölf gleichzeitigen Verbindungen träfe mitten in den Versand.
Ein Fehler bricht nicht ab — wer dreizehn von vierzehn Karten verschicken kann,
soll das tun. Danach steht **namentlich** da, welche offen blieb.

### Was im Verlauf steht

Je Empfänger ein Eintrag mit Adresse und Ergebnis — nicht der Text und nicht der
Anhang. Die Adresse gehört dazu: «Ich habe keine Einladung erhalten» lässt sich
ohne sie nicht beantworten.

### Wenn der Mailserver nicht antwortet

Dann steht das im Band über der Seite, und dort steht auch, was ohne ihn geht:
Das Versandpaket und die einzelnen Karten entstehen unverändert. Auf dem
Notebook im Versammlungsraum bleibt der Eintrag leer.

### Der Weg ohne Mailausgang

Die `Versandliste.csv` im Versandpaket trägt die E-Mail-Adressen, aber
**keinen** Zugangscode: Sie geht durch mehr Hände als die Karten selbst, in eine
Ablage, in eine Tabellenkalkulation, in einen Serienbrief.

## Die Erinnerung an den Einladungsversand

**Vorgabe: aus.** Sie geht erst hinaus, wenn drei Dinge zusammenkommen — ein
eingerichteter Mailausgang, eine Adresse unter «Betreiber → Erinnerungen» und
eine Einberufungsfrist unter «Gemeinschaft → Reglement und Quoren». Fehlt eines
davon, geschieht nichts, und der Dienst schreibt jedes Mal ins Protokoll, was
fehlt.

### Wann sie kommt

Einen **Werktag** vor dem letzten Tag, an dem die Einladung nach der erfassten
Frist bei allen sein soll (im Code `versandfrist`). Die Anwendung rechnet
dabei bis zum Empfang, wie der SVIT-Kommentar (Rz. 24a, 30 ad Art. 712n). Ob
eine Regel des Reglements «ab Versand» vorgeht, ist nicht geklärt; geplant wird
mit dem Empfang. Fällt dieser Tag auf ein Wochenende oder einen allgemeinen Feiertag,
wird auf den letzten Werktag davor vorgezogen. Als Feiertag zählen Neujahr,
Karfreitag, Ostermontag, Auffahrt, Pfingstmontag, der 1. August, Weihnachten und
der Stephanstag (rechtlich ist nur der 1. August ein Bundesfeiertag, Art. 110
Abs. 3 BV; die übrigen sind kantonal, gelten aber fast überall; `feiertage.ts`).
Die beweglichen rechnet die Anwendung aus dem Ostersonntag, eine Liste mit
Jahreszahlen gibt es nicht. Kantonale Feiertage kennt sie nicht, weil sie nicht
weiss, in welchem Kanton die Bewirtschaftung arbeitet: Fällt der errechnete Tag
auf einen kantonalen Feiertag, kommt die Erinnerung an diesem Tag statt am
Werktag davor.

Wurde der Tag verpasst — weil der Dienst stand oder die Versammlung erst danach
erfasst wurde —, geht die Erinnerung beim nächsten Lauf trotzdem, mit einem
anderen Wortlaut: dann ist die Frist bereits abgelaufen. Nach dem
Versammlungstag selbst kommt keine mehr.

### Wann sie ausbleibt

Sobald die Anwendung die **erzeugte Einladung** sieht, also den Abruf von
`einladung.pdf`, und zwar seit der letzten Rücknahme der Freigabe (siehe
unten). Das ist bewusst das einzige Merkmal: Der Mailversand der
Anwendung schickt die Zugangskarten, und der Begleittext sagt ausdrücklich, dass
die Einladung mit Traktandenliste daneben hinausgeht. Ihn mitzuzählen hiesse,
die Erinnerung abzuschalten, obwohl die Einladung selbst noch nirgends steht.

Oder sobald jemand **von Hand vermerkt**, dass die Einladung verschickt ist
(Haken «Die Einladung ist verschickt» auf der Seite Vorbereitung). Das
ist der Weg für alle, die sie ausserhalb der Anwendung schreiben und über ihr
eigenes Mailprogramm verschicken; ohne den Vermerk kommt die Erinnerung
trotzdem.

**Ausser nach einer Milderung des Mehrs.** Wird das Mehr eines Traktandums nach
der Freigabe milder, muss die berichtigte Einladung neu hinaus, und die erste
ist meist schon erzeugt. Solange die berichtigte aussteht, zählt das Ereignis
«Einladung erzeugt» deshalb nicht. Ein Vermerk zählt, wenn er nach der
Milderung gesetzt wurde, auch nach dem letzten Fristtag (`neuversandVermerkt`,
dieselbe Bedingung wie beim Hinweis). Wird das Mehr vorher zurückgestellt,
entfällt die Erinnerung ebenfalls.

Die Mail hat dann einen eigenen Wortlaut und nennt die gemilderten Traktanden.
Sie macht aufmerksam und stellt keine Bedingung: Das mildere Mehr nimmt die
Anwendung auch ohne Vermerk, und für Versandweg und Zeitpunkt sorgt, wer einlädt;
die Anwendung prüft das nicht. Nach Fristablauf sagt sie bedingt, was folgt
(«Ist sie noch nicht verschickt …»), weil sie auch kommt, wenn die berichtigte
Einladung rechtzeitig hinausging und nur der Haken fehlt, etwa wenn der
Zeitgeber am Erinnerungstag nicht lief. Den Link zum Vermerk trägt sie vor
und nach Fristablauf.

### Der Vermerk «Die Einladung ist verschickt»

Ein Hilfsmittel, kein Zwangsinstrument. Er schaltet die Fristwarnung und die
Erinnerung ab, sonst nichts: keine Rechte, keine Schranke, und der Schritt
«Einladung erzeugen» gilt dadurch **nicht** als erledigt — dort entsteht ein
PDF, und das entsteht so nicht.

**Nach einer Milderung** (`domain/einladungsmehr.ts`): Wurde das Mehr eines
Traktandums nach der Freigabe gemildert, nimmt die Anwendung den Vermerk zurück,
falls er stand. Ein neuer Vermerk danach nimmt den Hinweis auf der Seite
Vorbereitung und die Erinnerung weg; am Mehr ändert er nichts. Das mildere Mehr
nimmt die Anwendung auch ohne Vermerk, auch beim Eröffnen. Einzelheiten im
Handbuch, Schritt 8.

Er ist eine Aussage eines Menschen, kein Nachweis der Anwendung. Deshalb steht
im Verlauf, wer ihn gesetzt hat und auf welchem Weg, und deshalb lässt er sich
jederzeit wieder entfernen. Eine weitere Erinnerung bringt das Entfernen allein
nicht, denn der Merker bleibt gesetzt. Erinnert wird erneut nur, wenn der
Merker leer ist (vor der ersten Erinnerung, nach einem Fehlschlag oder nach
einer Rücknahme der Freigabe) oder älter als eine noch ausstehende Milderung.

Auch die Rücknahme der Freigabe nimmt den Vermerk zurück
(`loescheEinladungsmehrBeiRuecknahme`). Die Marke einer früheren Erinnerungsmail
fällt dabei immer, auch ohne gesetzten Vermerk.

**Die Rücknahme setzt auch den Merker der Erinnerung zurück.** Die Versammlung
steht danach wie vor der ersten Freigabe, auch wenn vor der Rücknahme schon eine
Erinnerung kam: Wie dort kann die Erinnerung schon im Entwurf kommen, wenn die
Frist naht, und dann kommt nach der neuen Freigabe keine weitere; ihr Link
vermerkt den Versand auch nach der neuen Freigabe. Dazu zählt «Einladung
erzeugt» nur, wenn es nach der letzten Rücknahme vermerkt wurde; dieselbe
Bedingung (`vermerkt_seit_ruecknahme`) gilt für die Kandidatensuche, den Dienst,
den Vorbereitungsschritt «Einladung erzeugen» und das Vermerken selbst. Ein
neues Erzeugen nach der Rücknahme wird deshalb wieder vermerkt, ebenso eine neu
erzeugte Traktandenliste. Läuft bei der Rücknahme gerade eine Erinnerungsmail,
legt der Dienst ihre Marke nicht ab (`legeMarkeAb` vergleicht den Merker, und
der ist dann leer): Der Link in dieser Mail gilt nicht.

**Zwei Wege führen hin:**

| Weg | Wo |
|---|---|
| Kästchen | Versammlung → Vorbereitung, unter der Schrittliste |
| Link | in der Erinnerungsmail selbst, ohne Anmeldung |

**Der Link ist eine Einmalmarke**: 32 Zufallsbytes, in der Datenbank nur als
Prüfwert (`meeting.invitation_reminder_token_hash`), im Klartext einzig in der
Mail. Je Versammlung gilt nur die Marke aus der zuletzt verschickten Erinnerung.
Sie wird erst abgelegt, **nachdem** die Mail angenommen wurde — sonst entwertete
ein misslungener Versand den Link der zuletzt zugestellten Erinnerung.

**Das Öffnen des Links tut nichts, erst der Knopf auf der Seite.** Mailserver
rufen Links vor der Zustellung ab (Outlook Safe Links, Viren- und
Vorschauprüfer); täte schon der Abruf den Vermerk, verstummte die Erinnerung,
bevor sie jemand gelesen hat. Der Weg dahinter (`/b/<marke>`) kann genau eines:
diesen Vermerk setzen.

**Nach einer Milderung fragt die Seite nach der berichtigten Einladung** und
nennt den letzten Fristtag. Nach diesem Tag sagt sie bedingt: Ist die
berichtigte Einladung noch nicht verschickt, kommt sie nicht mehr rechtzeitig
an; war sie am letzten Tag nicht bei allen, kann ein Beschluss mit dem milderen
Mehr angefochten werden. Den Knopf zeigt sie trotzdem: Jeder
Vermerk nach der Milderung zählt. Jede Milderung verbraucht
die Marke, auch ohne Vermerk; ein Link aus einer Erinnerung davor gilt dann
nicht mehr. Fällt eine Milderung zwischen den Versand einer Erinnerung und das
Ablegen ihrer Marke, verwirft der Dienst die Marke (`legeMarkeAb` mit dem
Merker). Der Link in dieser Mail gilt dann nicht. Die Seite schickt mit, welche Frage sie gezeigt hat. Hat sich die
Lage bis zum Absenden geändert, löst sie nicht ein und fragt neu. Ob eine berichtigte
Einladung aussteht, liest sie über `einladung_marke_neuversand`
und rechnet nach `neuversandVermerkt`, wie Erinnerung und Hinweis.

**Ohne `ORIGIN` gibt es keinen Link** (nur am Entwicklungsserver möglich, im
Betrieb ist sie Pflicht). Die Anwendung kennt ihre eigene Adresse
nur aus dieser Variablen — der Zeitgeber läuft ohne Anfrage, aus der sie sich
ablesen liesse. Die Erinnerung geht dann trotzdem hinaus, nur ohne den Absatz
mit dem Link.

### Einmal je Versammlung, und einmal nach jeder Milderung

Genauer: einmal je Freigabe, denn die Rücknahme der Freigabe leert den Merker
(siehe oben). Der Merker steht in der Datenbank, nicht im Speicher des Dienstes: Ein Neustart
ist der Regelfall, und aus einem Merker im Speicher würde bei jedem Aufspielen
eine zweite Nachricht. Er wird **vor** dem Versand gesetzt und nur bei einem
Fehlschlag wieder freigegeben — lieber eine Erinnerung zu wenig als ein
Postfach voll derselben.

**Nach einer Milderung wird der Merker nicht zurückgesetzt**.
«Nach der Milderung erinnert» heisst: `invitation_reminder_sent_at` liegt nicht
vor `released_requirement_relaxed_at`. Ist er älter, gilt er als frei, und der
Dienst beansprucht ihn mit derselben Bedingung im selben `UPDATE`, nachdem er
die Versammlung gesperrt hat. So geht nach einer Milderung höchstens eine
Erinnerung, auch bei zwei gleichzeitigen Läufen. Fallen zwei Milderungen vor
den Erinnerungstag, geht eine Mail, die beide nennt; eine Milderung nach einer
schon verschickten Erinnerung bringt eine weitere. Der Zeitpunkt der ersten
Erinnerung bleibt im Verlauf, dessen Eintrag dann den Grund «Mehr seit der
Freigabe gemildert» trägt.

**Zeitpunkte nach der Sperre.** Milderung und Merker schreiben
`clock_timestamp()`, nicht `now()`, also den Zeitpunkt nach dem Warten auf die
Sperre. Sonst läge der Zeitpunkt einer Milderung, die auf einen Erinnerungslauf
gewartet hat, vor dessen Merker, und die Erinnerung zu ihr bliebe aus.

Offen bleibt dabei ein Fall: Nimmt der Mailserver die Nachricht an und bricht
die Verbindung erst danach ab, gilt das als Fehlschlag, der Merker wird
freigegeben, und die nächste Stunde bringt dieselbe Erinnerung ein zweites Mal.
Der Vermerk oben entschärft das, hebt es aber nicht auf.

### Der Zeitgeber

Nachgesehen wird stündlich, das erste Mal eine Minute nach dem Start. Das ist
der einzige Vorgang der Anwendung, den niemand auslöst; er löscht und verdichtet
nichts, sondern liest und verschickt höchstens eine Nachricht je Versammlung und
eine weitere nach jeder Milderung des Mehrs.

```bash
VERSAMMLUNG_ERINNERUNG=aus   # schaltet ihn ganz ab, ohne Neubau
```

## Gotify oder andere Meldewege

Nicht angebunden und nicht vorgesehen. Eine Versammlung wird geführt, nicht
überwacht; was schiefgeht, sieht die Sitzungsleitung auf dem Bildschirm vor sich.
Für den Serverbetrieb nutzen Sie die Prüfung des Containers
(`HEALTHCHECK` im Abbild) und Ihre bestehende Überwachung.
