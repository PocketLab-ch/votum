/**
 * Exportiert die aktuelle Regelwerksfassung als JSON für den Quorenfinder der
 * Website (15.08.2026).
 *
 * **Eine Umwandlung, nicht zwei Abschriften:** Die Website führt keinen
 * eigenen Baum, sondern einen erzeugten Abzug dieser Fassung — mit
 * Fassungskennung im Abzug, damit Drift sichtbar ist. Nach jeder neuen
 * Fassung: Skript laufen lassen und die JSON-Datei im Website-Repo ersetzen.
 *
 * **Seit dem 16.08.2026 (Servervariante):** Der Abzug wird nicht mehr an den
 * Browser ausgeliefert, sondern liegt im callback-api-Abbild und wird je
 * Schritt abgefragt. Nach dem Ersetzen der JSON-Datei deshalb BEIDE
 * Website-Abbilder neu bauen (stockwerkweb UND callback-api), sonst zeigt
 * das Werkzeug die alte Fassung weiter.
 *
 * **Aufruf, im App-Container:**
 *
 *   docker compose exec -T app ./node_modules/.bin/vite-node scripts/quorumsbaum-export.mjs > /tmp/abzug-neu.json
 *
 * Den bestehenden Abzug im Website-Repo nie direkt überschreiben: erst
 * erzeugen, dann vergleichen, dann ersetzen.
 *
 * **`vite-node`, nicht `node`, und das ist der ganze Punkt** (gemessen am
 * 22.09.2026). Hier stand bis dahin ein Aufruf mit
 * `node --experimental-strip-types`, und der scheitert:
 *
 *   Error [ERR_MODULE_NOT_FOUND]: Cannot find module
 *   '/app/src/lib/rules/quorum-2026-09-21'
 *
 * Zwei Dinge muss der Lauf können, und nacktes Node kann nur das erste:
 * TypeScript lesen (das leistet die Typ-Streifung) **und** endungslose
 * Importe auflösen. Die Fassungskette importiert durchgehend endungslos
 * (`from './quorum-2026-08-16'`), weil sie sonst überall anders aussähe als
 * der übrige Quellbaum. Vite löst beides, und damit läuft der Export durch.
 *
 * **`vite-node` ist eine Entwicklungsabhängigkeit, seit dem 22.09.2026.**
 * Hier stand zuerst, es «liege im Container bereit». Das war aus dem
 * funktionierenden Aufruf geschlossen, nicht gemessen. Die Sicherheitsprüfung
 * fand am 22.09.2026 das Gegenteil: null Treffer in `package.json` und
 * `package-lock.json`, kein `node_modules/.bin/vite-node`, `require.resolve`
 * scheiterte. `npx` holte das Paket also **zur Laufzeit aus der Registry**,
 * ungepinnt und ohne Integritätsprüfung.
 *
 * Das wog schwer, weil ein Wächter (`scripts/check-abzug.mjs`) den Export in
 * `npm run pruefen` hängen sollte und derselbe Lauf am Pre-Commit-Hook
 * hängt: Ein ungepinnter Netzabruf wäre damit an jeden Commit geraten, in
 * einem Container, der `.env` und das Repo gemountet hat.
 *
 * **Entschieden vom Auftraggeber am 22.09.2026, und umgesetzt:** `vite-node` steht
 * als Entwicklungsabhängigkeit in `package.json` und mit Fassung und
 * Integritätsprüfsumme im Lockfile. Der Wächter ruft `node_modules/.bin/vite-node`
 * unmittelbar auf, nicht über `npx`; damit hängt der Prüflauf an keiner
 * Registry mehr.
 *
 * **Der Aufruf oben nennt deshalb kein `npx` mehr, sondern den Pfad im Baum.**
 * `npx` sah harmloser aus, als es ist: Es bevorzugt zwar eine lokale Fassung,
 * greift aber sonst wortlos auf seinen eigenen Zwischenspeicher oder auf die
 * Registry zurück. Am 22.09.2026 nachgemessen, und die Messung selbst zeigte
 * die Falle: `npx --no-install vite-node --version` gelang auch aus einem
 * Verzeichnis ohne `node_modules`, weil der Zwischenspeicher vom Vormittag
 * noch lag. Wer so prüft, misst den Zwischenspeicher und nicht den Baum.
 * `./node_modules/.bin/vite-node` ist da oder ist es nicht.
 *
 * **Und dieser Aufruf gilt für den Entwicklungsstapel, nicht für den
 * Betriebsstapel.** `Dockerfile` Zeile 21 baut die Laufzeitschicht mit
 * `npm ci --omit=dev`; `vite-node` ist Entwicklungsabhängigkeit und liegt dort
 * also nicht. Im Betriebsabbild scheitert der Aufruf, und das ist gewollt: Er
 * scheitert sichtbar, statt still aus dem Netz nachzuladen. Der Abzug wird auf
 * dem Entwicklungsstapel erzeugt, nicht im Betrieb.
 *
 * **Die schärfere Gegenprobe steht aus** (Vorschlag website-5e): den Export in
 * einem frisch gebauten Entwicklungsabbild **ohne Netz** fahren. Gelingt er,
 * kommt das Paket sicher aus dem Lockfile.
 *
 * **Was daraus folgt, und es ist mehr als eine Zeile Doku:** Der Export galt
 * seit dem 21.09.2026 als defekt, und daraus entstand der Plan, die ganze
 * Fassungskette auf `.ts`-Endungen umzustellen — acht Dateien samt Tests,
 * ein Entwurf dazu liegt unter `.patches/` im Arbeitsverzeichnis. Dieser Umbau ist
 * nicht nötig. Wer ihn dennoch erwägt, wäge ihn als Konventionsfrage ab,
 * nicht als Reparatur.
 *
 * **Drei Anpassungen an den Website-Ton**, alle mechanisch:
 *   - Gedankenstriche sind auf der Website nicht zugelassen (Stilregel);
 *     « — » wird zu «, ». Wo das holpert, gehört der Satz im Regelwerk
 *     umgestellt, nicht hier von Hand nachgebessert. Der Ersatz in
 *     `UMFORMULIERUNGEN` und die Kurztexte laufen nicht durch diesen Schritt;
 *     dort steht das Komma von Hand, und der Wächter `KEIN_GEDANKENSTRICH`
 *     am Ende bricht ab, wenn ein Strich durchgeht (Website-Abzug E4).
 *   - **Fett** aus den Hilfetexten wird zu <strong>, weil die Insel HTML
 *     rendert.
 *   - «anwesenden oder vertretenen» wird zu «anwesenden und vertretenen»,
 *     auch gross geschrieben (Produktentscheid 15.08.2026): Als
 *     Beschreibung der Gruppe ist «und» für Laien eindeutig; das juristische «oder» meint den Einzelnen (anwesend oder
 *     vertreten) und liest sich auf der Website wie eine Wahl zwischen zwei
 *     Mehrheiten. Die Anwendung selbst bleibt beim Wortlaut von Gesetz und
 *     Kommentar. Das prädikative «anwesend oder vertreten» (etwa bei der
 *     Beschlussfähigkeit) bleibt unangetastet, dort stimmt das «oder» auch
 *     für Laien.
 */
/*
 * **Die Fassung steht hier ausgeschrieben, und das ist eine Falle** (21.09.2026,
 * aus der Sicherheitsprüfung zur Fassung 2026-09-21). Hier stand bis dahin
 * `REGELWERK_2026_08_16`, während die Anwendung längst eine neuere Fassung
 * fuhr. Der Export hätte den alten Stand samt alter Kennung geschrieben und
 * eine Korrektur auf der Website beim nächsten Lauf still überschrieben.
 *
 * **Warum die Fassung hier ausgeschrieben steht und nicht aus
 * `holeRegelwerk()` kommt.** Der Grund von damals («Node löst endungslose
 * Importe nicht auf») ist seit dem 22.09.2026 überholt: Unter `vite-node`
 * liefe auch `holeRegelwerk()`. Geblieben ist ein schwächerer, aber echter
 * Grund: Die ausgeschriebene Fassung macht im Diff sichtbar, welchen Stand
 * ein Abzug trägt, und der Wächter unten hält sie an `AKTUELLE_FASSUNG`.
 * Wer auf `holeRegelwerk()` umstellt, verliert diese Sichtbarkeit und
 * gewinnt, dass die Zeile nie mehr vergessen werden kann. Beides ist
 * vertretbar; der Wächter trägt ausdrücklich beide Wege.
 *
 * **Deshalb ein Wächter statt einer Bitte.** `tests/domain/regelwerksfassungen.test.ts`
 * liest diese Datei und vergleicht die hier importierte Fassung mit
 * `AKTUELLE_FASSUNG`. Wer eine neue Fassung aufnimmt und diese Zeile vergisst,
 * bekommt einen roten Prüflauf statt eines veralteten Abzugs.
 *
 * **Diesen Wächter gab es bis zum 22.09.2026 nicht.** Der Absatz darüber stand
 * seit dem 21.09.2026 hier und beschrieb einen Test, der nie geschrieben
 * wurde; `grep` über `tests/` fand keine Stelle, die diese Datei liest. Der
 * Schutz war also eine Behauptung, und genau der Fall trat beim Aufnehmen der
 * Fassung 2026-09-22 ein.
 *
 * **Was der Wächter misst und was nicht** (Code-Review vom 22.09.2026, damit
 * hier nicht die nächste zu weite Zusage steht): Er prüft, dass in der
 * Importzeile die Kennung aus `AKTUELLE_FASSUNG` steht. Er prüft **nicht**,
 * dass dieses Skript läuft. Es läuft derzeit nicht: Die Fassungskette
 * importiert endungslos, Vite löst das auf, Node nicht, und der Lauf endet
 * mit `ERR_MODULE_NOT_FOUND` — am 22.09.2026 im Container nachgemessen. Ein
 * grüner Wächter bedeutet also «die richtige Fassung ist eingetragen», nicht
 * «der Abzug lässt sich erzeugen».
 */
import { fremdeAuszeichnung } from './lib/abzugzeichen.mjs';
import {
	ANGEHOERIGE_BERATUNG,
	ENTHALTUNG_SATZ,
	ENTHALTUNG_SATZ_647D,
	ENTHALTUNG_SATZ_WEBSITE,
	KLAUSEL_AUSSCHLUSS
} from '../src/lib/rules/quorum-2026-11-15.ts';
import { LEHRE_UND_GERICHT } from '../src/lib/rules/quorum-2026-11-14.ts';
// Die Fassung 2026-11-30 (Hilfen, eine Frage und Hinweise an fünf Karten aus 2026-11-28 wie jede Karte, der Hinweis aus 2026-11-27 steht in `NUR_ANWENDUNG`): Die Wortlaute der Website hängen an den Ersetzungen
// der Fassungen 2026-11-14, 2026-11-15, 2026-11-17, 2026-11-19, 2026-11-21, 2026-11-22, 2026-11-25, 2026-11-26, 2026-11-28, 2026-11-29 und 2026-11-30 (`nachDieserFassung`;
// 2026-11-19 hängt den Widerruf an den Satz zur Erweiterung, 2026-11-21 fasst ihn neu und
// trägt ihn auf der Website ohne die Sätze zu Votum, `WIDERRUF_WEBSITE`; 2026-11-22 stellt
// ihn um, trägt die Rücknahme vor der Wahl auf der Website ohne die Bedienung von Votum,
// `RUECKNAHME_WEBSITE`, gibt die Sätze nach dem Kernsatz K, `NACH_K`, und den Eilweg der
// Prozessführung mit Dringlichkeit und Nein wie in der Anwendung, `EILWEG`; 2026-11-23 stellt den Fallteil
// als eigenen Absatz vor K, `VOR_K`, und lässt nach K nur, was bei einem Gesuch zählt, `NACH_K`;
// 2026-11-24 fasst an der Prozessführung die Ermächtigung im Voraus enger, `IM_VORAUS`; 2026-11-25 ergänzt
// Hilfe und Hinweise nach den niedrigen Befunden, den Fallteil an der Wahl um die Wiederwahl, den Teil nach K
// am Fonds und den Hinweis zur Offerte auf der Website, `OFFERTE_WEBSITE`; 2026-11-26 ergänzt den Widerruf auf
// beiden Seiten, `WIDERRUF_WEBSITE`, die Begründung der Prozessführung, `mitErstreckung`, und Sätze nach K, `NACH_K`; `VOR_K` bleibt).
// Die Fassung 2026-11-20 führt
// die Bezahlung aus dem Fonds als eigenen Fall und ersetzt den Satz zur Entnahme und die
// Hilfe an `f4-1-verwendung` selbst; der Abzug übernimmt sie wie jede Karte. Die Fassung
// 2026-11-18 teilt den Erneuerungsfonds und ersetzt den Satz zur Verwendung und die Hilfe
// an `f4-1-verwendung` selbst, nicht über `ERSETZUNGEN`; der Abzug übernimmt sie wie jede Karte.
// Zwei Importzeilen mit Absicht: Der Wächter in `regelwerksfassungen.test.ts` sucht die Zeile, die mit `REGELWERK_` beginnt.
// Ab der Fassung 2026-11-27 der Hinweis zu ausstehenden Beiträgen, nur in der Anwendung (VK-L-3): Auf der
// Website sagt es der Absatz «Bei ausstehenden Beiträgen» im Kasten (`VOR_K`), aus dem er stammt.
// Ab der Fassung 2026-11-28 tragen die Antworten nur Wahlhilfe (Auftrag D); der Abzug übernimmt Fragen, Antworten
// und Hinweise wie jede Karte. Der Absatz zum Hauswart steht danach nur noch an `k-uebertragung-beschluss`.
// Ab der Fassung 2026-11-29 lange Sätze an den Karten geteilt (K5, Gruppe 2, Teil A); der Abzug übernimmt sie
// wie jede Karte, die Schlüssel laufen über `nachDieserFassung`. Ab der Fassung 2026-11-30 die Karten zur
// Einstimmigkeitsklausel (K5, Gruppe 3, Teil B); die Schlüssel laufen weiter über `nachDieserFassung`.
// Ab der Fassung 2026-12-01 der Schritt zur eingetragenen Partnerin (K5, Gruppe 6) und die Ermächtigung im
// Voraus; den Absatz «Bei ausstehenden Beiträgen» trägt dort `VOR_K` der neuen Fassung. Ab der Fassung 2026-12-02
// trägt die Anwendung Pfandrecht, eigenen Beschluss und Traktandum in der Begründung (F-1) und die Probe zur
// Partnerin an jedem Ergebnis (Nr 47); die Website nicht, die Schlüssel laufen über `nachDieserFassung` dort. Ab der
// Fassung 2026-12-03 die sechs Rechtssätze der Karten mit vereinbarter Ordnung (Nr 133; die Kurztexte unten sind neu
// gebunden), die Vollmacht für einen geänderten Antrag und der Absatz «Bei ausstehenden Beiträgen» mit dem Traktandum,
// das Klage und Pfandrecht nennt (`VOR_K` dort). Ab der Fassung 2026-12-04 (b2a) die Kurzform der Wartezeit mit ihrem
// Ende, der Wechsel an der Wahl und die zwei Website-Absätze (`VOR_K`, `NACH_K` dort). Ab der Fassung 2026-12-05 (b2b)
// die Familienwohnung an der Ausschlussklage und zwei Rechtssätze (Rz. 40 an der Erweiterung, Rz. 38 an der
// Zweckbestimmung; die Kurztexte sind neu gebunden). Ab der Fassung 2026-12-06 (c1) an `k-prozessfuehrung` die Sätze
// zur eingetragenen Partnerin neu (`PARTNER_WEBSITE` dort). Ab der Fassung 2026-12-07 (c2) bei mehreren Säumigen auch
// Angehörige und Vertreter (`MEHRERE_SAEUMIGE`, `VOR_K` dort). Ab der Fassung 2026-12-09 (c3b) der Hinweis zur
// Vollmacht mit E. 3.8 und 3.9 (`VOLLMACHT_AN_IHN` dort). Ab der Fassung 2026-12-10 (c3b2) die drei Karten mit der
// älteren Form der Wartezeit, die mehreren Säumigen und die eigene Wartezeit der Website (`WARTEZEIT_K`, `NACH_K` dort).
// Ab der Fassung 2026-12-11 (c3b3) das Blatt und der Weg an den sechs Karten mit Frist. Ab der Fassung 2026-12-12
// (c3b4) die mehreren Säumigen, die Vollmacht an den Säumigen und das Blatt mit Ort und Datum. Ab der Fassung
// 2026-12-13 (c3c) die Kopfstimme je Einheit am sicheren Weg, die Proben und der Rat zur eingetragenen Partnerin und das
// Blatt statt der weiteren Versammlung. Ab der Fassung 2026-12-14 (c3e) an der Prozessführung das Blatt, der Rat und
// die Erstreckung; die Bestätigung bei laufender Frist steht nur in der Anwendung. Ab der Fassung 2026-12-15 (c3h) an
// der Prozessführung der Fall ohne Bewirtschaftung, die Frist für die Äusserung und die Einladung ins Ausland. Ab der
// Fassung 2026-12-16 (Block B K6, Entscheid 0087) die Kopfstimme je Einheit am qualifizierten Mehr nur, wenn das
// Reglement sie klar auch dafür vorsieht. Ab der Fassung 2026-12-17 (Block C K6, Entscheid 0085) an der Prozessführung
// ohne Bewirtschaftung der vorsichtigere Satz zur Wahl. Ab der Fassung 2026-12-18 (K6 vor Prod) der sichere Weg zur
// Kopfstimme je Einheit auch an Art. 647d Abs. 1 und den Karten zu Art. 712g Abs. 3. Ab der Fassung 2026-12-19
// (Schritt 7) an der Prozessführung Vertreter, Blatt und Partnerin, am sicheren Weg zur Kopfstimme je Einheit, was nach
// der Frist gilt, die Wochen nach der Frist und der Abbruch. Ab der Fassung 2026-12-20 (Schritt 8) der Kasten
// «Reglement» in Votum gegliedert; die Website behält bis Schritt 9b ihre Kurztexte. Sie ist die aktuelle.
import { JE_EINHEIT, JE_EINHEIT_WEBSITE } from '../src/lib/rules/quorum-2026-12-13.ts';
import { REGELWERK_2026_12_20 } from '../src/lib/rules/quorum-2026-12-20.ts';
import { ABBRUCH, EINSTELLUNG_647D_NEU, JE_EINHEIT_OHNE_WEG, JE_EINHEIT_OHNE_WEG_WEBSITE } from '../src/lib/rules/quorum-2026-12-19.ts';
import {
	JE_EINHEIT_ALLGEMEIN,
	JE_EINHEIT_ALLGEMEIN_WEBSITE,
	JE_EINHEIT_QUALIFIZIERT,
	JE_EINHEIT_QUALIFIZIERT_WEBSITE
} from '../src/lib/rules/quorum-2026-12-16.ts';
// Die Website-Bausteine von 2026-12-15 gelten unverändert weiter; die Fassung 2026-12-16 reicht sie nur durch. Die
// Begründung ab 2026-12-17 (Block C K6) von dort, mit dem Satz zur Wahl ohne Bewirtschaftung; ab 2026-12-19 (Schritt 7,
// Liste D) von dort, mit «das Bundesgericht», der Anwältin und «was die Vertreterin darf».
import { begruendungAufDerWebsite } from '../src/lib/rules/quorum-2026-12-19.ts';
import { AUSSTEHENDE_BEITRAEGE } from '../src/lib/rules/quorum-2026-11-27.ts';
import {
	ENTNAHME_ID as FONDS_ENTNAHME_ID,
	VEREINBART_ID as FONDS_VEREINBART_ID,
	AUSSERHALB_ID as FONDS_AUSSERHALB_ID
} from '../src/lib/rules/quorum-2026-11-20.ts';
// Ab 2026-12-05 mit der bisherigen Bewirtschaftung nach einem Wechsel (b2b, B2B-R1-L-11, R1-F-4). Ab 2026-12-10 (c3b2)
// mit der Schlichtungsbehörde, dem Gericht und der Vertretung in der Schlichtung bei der zweiten Nachfrage.
import { WARTEZEIT_K, WARTEZEIT_KK } from '../src/lib/rules/quorum-2026-12-10.ts';
import {
	EILWEG as EILWEG_NEU,
	RUECKNAHME_VOR_DER_WAHL,
	RUECKNAHME_WEBSITE
} from '../src/lib/rules/quorum-2026-11-22.ts';
import { IM_VORAUS, IM_VORAUS_NUR_ANWENDUNG, IM_VORAUS_VORHER } from '../src/lib/rules/quorum-2026-11-24.ts';
import { OFFERTE_WEBSITE } from '../src/lib/rules/quorum-2026-11-25.ts';
// Ab der Fassung 2026-11-26 der Widerruf mit den Einfügungen L4-1 und L5-2 auf der Seite der Website.
// Ab der Fassung 2026-12-01 der Absatz «Bei ausstehenden Beiträgen» aus der neuen Fassung (`VOR_K` dort).
import {
	WIDERRUF_WEBSITE as WIDERRUF,
	mitErstreckung
} from '../src/lib/rules/quorum-2026-11-26.ts';
import { PFANDRECHT } from '../src/lib/rules/quorum-2026-12-01.ts';
import { TRAKTANDUM_WEBSITE as TRAKTANDUM_VORHER, MEHRERE_SAEUMIGE as MEHRERE_SAEUMIGE_VORHER } from '../src/lib/rules/quorum-2026-12-03.ts';
// Ab der Fassung 2026-12-04 `VOR_K` und `NACH_K` von dort: die Bewirtschaftung, die jeweils im Amt ist, die Frist des
// Gerichts nach dem Schlusssatz (NR133-R3-F-2) und die Mitteilung nach dem Wechsel (B2A-F-3).
// Ab 2026-12-10 (c3b2) von dort, an der Wahl mit der Klausel im Vertrag (Fachfrage C3B2-F-9-2).
import { NACH_K } from '../src/lib/rules/quorum-2026-12-10.ts';
// Ab der Fassung 2026-12-07 (c2) `VOR_K` und die mehreren Säumigen; ab 2026-12-09 (c3b) von dort, mit der Beanstandung,
// die nur bindet, wer da ist, und dem Rat an die Vollmachtgeberin; ab 2026-12-10 (c3b2) von dort, mit dem Zeitpunkt der
// Klage (Fachfrage C3B2-F-6-1).
// Ab 2026-12-12 (c3b4) von dort: was «wie ein Abwesender» bewirkt, die Einladung und der dringende Fall. Ab 2026-12-13
// (c3c) von dort, mit dem Blatt statt der weiteren Versammlung. Ab 2026-12-14 (c3e) von dort, mit der Folge auf dem
// Blatt, der Einladungsfrist und dem dringenden Fall. Ab 2026-12-15 (c3h) von dort, mit der Frist für die Äusserung,
// der Einladung ins Ausland und der vorläufigen Eintragung ohne Bewirtschaftung. Ab 2026-12-19 (Schritt 7) von dort,
// mit dem Vertreter, der nicht Eigentümer ist, und der Unterschrift nach einem Nein.
import { MEHRERE_SAEUMIGE, VOR_K } from '../src/lib/rules/quorum-2026-12-19.ts';
const TRAKTANDUM = TRAKTANDUM_VORHER.replace(MEHRERE_SAEUMIGE_VORHER, MEHRERE_SAEUMIGE);
if (TRAKTANDUM === TRAKTANDUM_VORHER) throw new Error('Das Traktandum der Website trägt die mehreren Säumigen nicht.');
// Ab der Fassung 2026-11-28 die Schlüssel im Wortlaut dieser Fassung: Der Hinweis zur Rücknahme an den Wahlkarten
// zeigt in der Anwendung auf die neue Antwort (`RUECKNAHME_IN_VOTUM`); die Website trägt ihn ohne die Sätze zu Votum.
// Ab der Fassung 2026-11-29 dazu die geteilten Sätze (`ERSETZUNGEN` dort), ab 2026-11-30 die Sätze der K5-Gruppe 3.
// Ab der Fassung 2026-12-02 die zwei Ersetzungen dort (F-1 in der Begründung, Nr 47 am Hinweis), ab 2026-12-03 die
// Vollmacht für einen geänderten Antrag.
// Ab 2026-12-04 die Kurzform der Wartezeit mit ihrem Ende, ab 2026-12-05 die Familienwohnung.
// Ab 2026-12-06 (c1) die Sätze zur eingetragenen Partnerin neu (`PARTNER_WEBSITE` von dort) und Nr 47 der Anwendung neu.
// Ab 2026-12-13 (c3c) die Sätze zur eingetragenen Partnerin von dort (`PARTNER_WEBSITE`, Proben und Rat), ab 2026-12-14
// (c3e) von dort, mit Auftrag des Rats, Erstreckung, Reglement und «einem solchen Prozess»; ab 2026-12-15 (c3h) von
// dort, mit Rat und Erstreckung ohne Bewirtschaftung; ab 2026-12-19 (Schritt 7) von dort, mit dem Reglement, das nur
// Familienmitglieder zulässt, und dem Vertreter, der nicht Eigentümer ist.
import { NR47_ANWENDUNG } from '../src/lib/rules/quorum-2026-12-06.ts';
import { PARTNER_WEBSITE, VOLLMACHT_AN_IHN_WEBSITE } from '../src/lib/rules/quorum-2026-12-19.ts';
// Ab 2026-12-07 (c2) die mehreren Säumigen in der Begründung. Ab 2026-12-09 (c3b) der Hinweis zur Vollmacht: Der
// Schlüssel folgt ihm über `nachDieserFassung`, der Wert unten setzt die Konstante selbst ein und braucht deshalb die
// dieser Fassung, sonst bliebe die Website still bei E. 3.8.
// Ab 2026-12-13 (c3c) von dort, mit dem Rat zur eingetragenen Partnerin in der Einladung; ab 2026-12-14 (c3e) von dort,
// «beim Traktandum zu einem solchen Prozess»; ab 2026-12-19 (Schritt 7) von dort.
import { VOLLMACHT_AN_IHN } from '../src/lib/rules/quorum-2026-12-19.ts';
// Ab 2026-12-10 (c3b2) die Schlüssel im Wortlaut dieser Fassung (die Karten mit der älteren Form der Wartezeit), ab
// 2026-12-11 (c3b3) mit dem Blatt an den sechs Karten mit Frist, ab 2026-12-12 (c3b4) mit den Säumigen, der Vollmacht
// an den Säumigen (seit c3b4 auch der Wert oben) und dem Blatt mit Ort und Datum, ab 2026-12-13 (c3c) mit der
// Kopfstimme je Einheit und den Sätzen zur eingetragenen Partnerin, ab 2026-12-14 (c3e) mit der Prozessführung, ab
// 2026-12-15 (c3h) mit dem Fall ohne Bewirtschaftung, ab 2026-12-16 (Block B K6) mit dem qualifizierten Mehr je
// Einheit, ab 2026-12-17 (Block C K6) mit dem Satz zur Wahl, ab 2026-12-18 mit der Erklärung zu Art. 647d, ab
// 2026-12-19 (Schritt 7) mit den Sätzen dieser Fassung.
// Seit Schritt 8 aus 2026-12-20: Der Hinweis zur Partnerin sagt dort «an den Stimmen der Partnerin» (S8L-3).
import { nachDieserFassung } from '../src/lib/rules/quorum-2026-12-20.ts';
import { F1_ANWENDUNG } from '../src/lib/rules/quorum-2026-12-02.ts';
import { ERRICHTEN_ID as FONDS_ERRICHTEN_ID } from '../src/lib/rules/quorum-2026-11-18.ts';
import {
	ANFECHTUNG_VERWEIS,
	GERICHT_647C,
	GRENZFALL,
	SICHER_JE_ARTIKEL,
	STUETZE_RZ112,
	VORSITZ_WAHL,
	WAHL_REST,
	WAHL_STUECKE
} from '../src/lib/rules/quorum-2026-11-17.ts';
import { KOPFZAEHLWEISE_ARTIKEL } from '../src/lib/domain/lesarten.ts';
import { HINWEIS as WAHL_HINWEIS_NACH_GESETZ, KLEINE_GEMEINSCHAFTEN } from '../src/lib/rules/quorum-2026-11-13.ts';
import {
	AUSSCHLUSS_REGLEMENTSHINWEIS,
	DELEGATION_RZ_115,
	EINFUEHRUNG_MIT_ZUSTIMMUNG_ALLER,
	EINSPRACHE_BETROFFENE_ANWENDUNG,
	EINSPRACHE_BETROFFENE_WEBSITE,
	REGLEMENT_DARF_AENDERN_WEBSITE,
	WARUM_EINSTIMMIG
} from '../src/lib/rules/quorum-2026-11-04.ts';
import { BEGRUENDUNG as SCHRANKE_BEGRUENDUNG, ZUM_STREIT_VORHER as SCHRANKE_ZUM_STREIT_VORHER, BEGRUENDUNG_VORHER as SCHRANKE_BEGRUENDUNG_VORHER, SELBST_HILFE as SCHRANKE_SELBST_HILFE } from '../src/lib/rules/quorum-2026-11-05.ts';
import { NEBENPUNKTE as SCHRANKE_NEBENPUNKTE, ZUM_STREIT as SCHRANKE_ZUM_STREIT } from '../src/lib/rules/quorum-2026-11-30.ts';
import {
	BEGRUENDUNG as PROZESS_BEGRUENDUNG,
	BEGRUENDUNG_VORHER as PROZESS_BEGRUENDUNG_VORHER,
	HINWEIS as PROZESS_HINWEIS,
	HINWEIS_VORHER as PROZESS_HINWEIS_VORHER,
	NACH_EINFACHEM_MEHR,
	HINWEIS_LUXURIOES,
	HINWEIS_LUXURIOES_VORHER,
	NACH_ANWESENDEN,
	AUSSCHLUSS_BEGRUENDUNG,
	AUSSCHLUSS_BEGRUENDUNG_VORHER,
	HINWEIS_ZAEHLBASIS_VORHER,
	HINWEIS_ZAHLEN,
	EILWEG_VORHER as EILWEG_GESETZ,
	W10,
	ANGEHOERIGE,
	GEGEN_EIGENTUEMER
} from '../src/lib/rules/quorum-2026-11-10.ts';
import { NUR_ANWENDUNG as IM_VORAUS_NUR_ANWENDUNG_2026_12_01 } from '../src/lib/rules/quorum-2026-12-01.ts';
import { GRENZE_NUTZNIESSUNG } from '../src/lib/rules/quorum-2026-11-03.ts';
import { ANFECHTUNG_ZUSTAENDIGKEIT, HAUSWART_KARTE, WEG_MEHRERE } from '../src/lib/rules/quorum-2026-10-30.ts';
import {
	BEWIRTSCHAFTUNG_STATT_ID,
	UEBERTRAGUNG_STATT_ID,
	WEBSITE_REGLEMENT_STATT
} from '../src/lib/rules/quorum-2026-10-27.ts';
import { BEGRUENDUNG, BEGRUENDUNG_VORHER, HINWEIS_LESART } from '../src/lib/rules/quorum-2026-10-26.ts';
import { AUSWEG_HINWEISE } from '../src/lib/rules/quorum-2026-10-17.ts';
import { HINWEIS_GEWOEHNLICH as WAHL_ERWEITERUNG } from '../src/lib/rules/quorum-2026-10-24.ts';
import { GEMEINSAME_WOHNUNG, GEMEINSAME_WOHNUNG_WEBSITE } from '../src/lib/rules/quorum-2026-10-11.ts';
import { ANGEHOERIGE_WEBSITE } from '../src/lib/rules/quorum-2026-10-12.ts';
import {
	NUTZLICH_BETROFFEN_ANWENDUNG,
	NUTZLICH_BETROFFEN_WEBSITE,
	NUTZLICH_KOSTEN_ANWENDUNG,
	NUTZLICH_KOSTEN_WEBSITE
} from '../src/lib/rules/quorum-2026-10-13.ts';
import { teileHilfe } from '../src/lib/domain/hilfetext.ts';
// Ab (c2) der Absatz, wo man Begründungsakt und alte Protokolle bekommt (`HERKUNFT_WEBSITE` unten).
// Ab 2026-12-09 (c3b) mit der abweichenden Fassung (Laien C2-L-16, Fachfrage C3B-F-7).
import { HERKUNFT_FINDEN_ABWEICHUNG as HERKUNFT_FINDEN } from '../src/lib/domain/entscheidbaum.ts';
import { saetze as saetzeVon } from './lib/textform.mjs';
import { createHash } from 'node:crypto';

const rw = REGELWERK_2026_12_20;

/** Die Karten mit Einstimmigkeit, weil statt der Versammlung entschieden wird (ab 2026-10-27). */
const STATT_VERSAMMLUNG = new Set([BEWIRTSCHAFTUNG_STATT_ID, UEBERTRAGUNG_STATT_ID]);

/**
 * Karten, deren Ergebnis oder Zählweise auf einem ausgewiesenen Lehrstreit
 * beruht (L-1 bis L-6 des Befundberichts, nach dem Strengstprinzip
 * vorentschieden). Die Website zeigt dort ein Signet «Streitfrage, streng
 * ausgelegt» — als ausdrückliche Liste statt einer Texterkennung, damit ein
 * umformulierter Hinweis das Signet nicht still verliert.
 *
 * **Seit der Fassung 2026-10-18 führt das Regelwerk dieselbe Aussage als
 * Merkmal `gegenmeinung`** (H7, Ä-01). Die Liste bleibt, weil ihre Wächter an
 * ihr hängen; die Probe «nennt die Gegenmeinung an genau den Streitfragen des
 * Website-Exports» in `regelwerksfassungen.test.ts` hält beide gleich. Wer hier
 * einträgt oder austrägt, zieht das Merkmal in einer neuen Fassung nach.
 */
const STREITFRAGEN = new Set([
	/*
	 * **`k-ausschlussklage` steht seit der Fassung 2026-11-10 in
	 * `STREITFRAGEN_LESART_STRENG`** (unten, Lesart L9): Die Liste hier ist an
	 * `gegenmeinung` gebunden, und die trägt die Karte nicht mehr. Das Signet
	 * «streng ausgelegt» bleibt, denn die Website geht weiter von der Mehrheit
	 * aller Eigentümer ohne den Beklagten aus.
	 */
	/*
	 * **`k-prozessfuehrung` steht seit der Fassung 2026-11-10 in
	 * `STREITFRAGEN_LESART_STRENG`** (unten, Lesart L11): Die Liste hier ist an
	 * `gegenmeinung` gebunden, und die trägt die Karte nicht mehr. Das Signet
	 * «streng ausgelegt» bleibt, denn die Website geht weiter vom qualifizierten
	 * Mehr aus.
	 */
	/*
	 * **`k-zustaendigkeit-gewoehnlich` ist hier am 23.09.2026 ausgetragen
	 * worden.** Er stand seit dem 16.08.2026 als L-5 darin, weil das Werkzeug
	 * das qualifizierte Mehr nach dem Strengstprinzip vorentschieden hatte.
	 * Mit der Fassung 2026-09-23 folgt es dort bewusst dem einfachen Mehr
	 * (Befund B-08: Gesetzeswortlaut, Rz. 34 ad Art. 712g und Rz. 166 ad
	 * Art. 712m sagen es, nur Rz. 109 ad Art. 712a stützt die strenge
	 * Lesart). Das Signet behauptet «streng ausgelegt»; auf dieser Karte
	 * wäre das ab jetzt die entgegengesetzte Aussage.
	 *
	 * Der Streit **bleibt** auf der Karte ausgewiesen, im Hinweis mit beiden
	 * Randziffern. Was wegfällt, ist allein die Behauptung, er sei streng
	 * aufgelöst. Seit Lesarten Block 8 trägt die Karte das Signet «mild
	 * ausgelegt» über `STREITFRAGEN_MILD` (unten).
	 */
	/*
	 * **`k-reglement-eigene-schranke` steht seit der Fassung 2026-11-05 in
	 * `STREITFRAGEN_LESART_STRENG`** (unten, Lesart L6): Die Liste hier ist an
	 * `gegenmeinung` gebunden, und die trägt die Karte nicht mehr. Das Signet
	 * «streng ausgelegt» bleibt, denn die Website geht weiter von der
	 * Einstimmigkeit aus.
	 */
	// Seit der Fassung 2026-10-19 (Ä-12): Einstimmigkeit für Inhalte ausserhalb
	// der Nutzungs- und Verwaltungsordnung nur «möglicherweise» (Rz. 126 ad 712g).
	'k-reglement-sonderinhalt',
	/*
	 * **`k-baulich-luxurioes` steht seit der Fassung 2026-11-10 in
	 * `STREITFRAGEN_LESART_STRENG`** (unten, Lesart L12): Die Liste hier ist an
	 * `gegenmeinung` gebunden, und die trägt die Karte nicht mehr. Das Signet
	 * «streng ausgelegt» bleibt, denn die Website geht weiter von der Zustimmung
	 * aller eingetragenen Eigentümer aus.
	 */
	/*
	 * Seit der Fassung 2026-09-22 (Befunde B2 und B5). Beide Knoten weisen
	 * ihren Streit neu im Hinweis aus; ohne den Eintrag hier fehlte auf der
	 * Website das Signet, und der Dateikopf der Fassung behauptete etwas
	 * anderes als der Abzug zeigte. Genau die Falle, vor der der Absatz über
	 * dieser Liste warnt: Das Signet hängt an der Liste, nicht am Text.
	 */
	/*
	 * **`k-reglement-normal` und `k-zirkularbeschluss` sind hier am 08.10.2026
	 * ausgetragen worden** (Fachprüfung der Kurztexte, Runde 3, Frage 4). Die
	 * gezeigten Quoren stehen im Gesetz (Art. 712g Abs. 3, Art. 66 Abs. 2);
	 * gestritten wird nur, ob ein Reglement abweichen darf, und das sagt der
	 * Kasten. `k-reglement-eigene-schranke` blieb bis zur Fassung 2026-11-05:
	 * Dort setzte das Werkzeug die Einstimmigkeit nach der strengen Lesart an;
	 * mit der Lesart L6 stellt die Gemeinschaft es ein (Austrag oben).
	 */
	/*
	 * **`k-baulich-luxurioes-ausweg` ist hier am 07.10.2026 ausgetragen
	 * worden** (Fassung 2026-10-15). Das Signet sagte «streng ausgelegt»:
	 * Votum wandte eine mildere Reglementsregel nicht an; seit 2026-10-15 wendet
	 * es eine an. Die Begründung, die hier zuerst stand («Rz. 136 betrifft die
	 * Erleichterung von Abs. 1, nicht das Quorum von Abs. 2»), trug nicht:
	 * Rz. 136 hält das System von Abs. 1 und 2 für zwingend, und ob ein
	 * Reglement senken darf, ist umstritten (Fachprüfung des Abzugs 07.10.2026,
	 * Befund 2; Rechtssatz ab 2026-10-16). Ohne Signet bleibt die Karte trotzdem
	 * zu Recht: Die Website zeigt das gesetzliche Quorum, und das beruht auf
	 * keiner strengen Lesart; der Streit über das Senken steht im Kasten.
	 */
	/*
	 * **Vorgefunden, nicht aus dieser Fassung** (22.09.2026). Der Knoten trägt
	 * seit Längerem einen Hinweis auf einen echten Streit (SVIT hält die
	 * reglementarische Urabstimmung für unzulässig, das Bundesgericht hat die
	 * Frage offengelassen) und steht deswegen auf `gesperrt_zwingend`, also
	 * auf der strengeren Lesart — nur das Signet fehlte. Aufgefallen ist es,
	 * weil der Wächter in `tests/domain/regelwerksfassungen.test.ts` die Liste
	 * nicht mehr gegen zwei feste Namen prüft, sondern gegen den Massstab:
	 * Wessen Sperre auf einem ausgewiesenen Streit beruht, trägt das Signet.
	 */
	/*
	 * **`k-grundstueck-verkauf` und `k-wertquoten-aendern` stehen nicht mehr
	 * hier** (Fachprüfung des Abzugs 07.10.2026, Befund 4; Produktentscheid
	 * 08.10.2026 «Eigene Kurztexte»). Das Signet steht am gezeigten Quorum, und
	 * eine Leserin versteht es als «dieses Quorum ist die strenge Seite eines
	 * Streits». Beim Verkauf ist die Einstimmigkeit ohne andere Ordnung
	 * unbestritten, bei den Wertquoten wäre «einfaches Mehr, streng ausgelegt»
	 * widersinnig. Gestritten wird dort nur, ob ein Reglement abweichen darf,
	 * und das sagt der Kasten «Und Ihr Reglement?». Auf der Website trägt das
	 * Signet deshalb nur, wessen gezeigtes Quorum selbst auf der strengen
	 * Lesart beruht.
	 */
]);

/**
 * **Streitfragen, an denen die Karte die mildere Lesart rechnet** (Lesarten
 * Block 8, 22.10.2026). Hier stehen die Lesarten der Gemeinschaft, deren Vorgabe
 * die mildere Seite ist: L2 an der Zuständigkeitsordnung. Bis zur Fassung
 * 2026-11-11 stand hier auch L4 an der Wahl einer Bewirtschaftung, die schon
 * erweiterte Kompetenzen hat; seit der Fassung 2026-11-13 rechnet sie nach der
 * Vorgabe das qualifizierte Mehr nach dem Gesetz und steht in
 * `STREITFRAGEN_LESART_STRENG` (Entscheid 0048, Block B). Beide waren
 * Lehrstreite, und bis zu diesem Block trugen sie kein Signet, weil es «streng
 * ausgelegt» behauptete. Die Website zeigt hier «mild ausgelegt» und nennt auf der Karte
 * den Weg, der nach beiden Seiten trägt.
 *
 * **Eine eigene Liste, nicht ein Eintrag oben:** `STREITFRAGEN` ist über
 * `gegenmeinung` an das Regelwerk gebunden, und die Gegenmeinung nennt die
 * Anwendung nur, wo sie die strengere Lesart rechnet (Probe «nennt keine
 * Gegenmeinung, wo der Knoten die mildere Lesart rechnet»). An diesen Karten
 * nennt die Anwendung die andere Lesart über den Katalog (`domain/lesarten.ts`).
 *
 * **Ab der Fassung 2026-11-18 das Errichten des Erneuerungsfonds**, ohne
 * Lesart: Die Karte rechnet nach überwiegender Meinung das einfache Mehr und
 * nennt Liver mit dem qualifizierten Mehr und den Weg, der beiden Auffassungen
 * genügt, im Hinweis (Produktentscheid 15.11.2026 «Einfaches Mehr, mit
 * Hinweis»; Rz. 123 ad Art. 712l).
 */
const STREITFRAGEN_MILD = new Set(['k-zustaendigkeit-gewoehnlich', FONDS_ERRICHTEN_ID]);

for (const id of STREITFRAGEN_MILD) {
	if (STREITFRAGEN.has(id)) throw new Error(`«${id}» steht in beiden Streitfragenlisten.`);
	if (!rw.knoten.some((k) => k.id === id)) throw new Error(`STREITFRAGEN_MILD nennt «${id}», die Fassung kennt den Knoten nicht.`);
}

/**
 * **Streitfragen mit einer Lesart, deren Vorgabe die strengere Seite ist**
 * (Fassung 2026-11-05, Lesart L6; Fassung 2026-11-10, Lesarten L9, L11 und L12;
 * Fassung 2026-11-13, Lesart L4).
 * Das Gegenstück zu `STREITFRAGEN_MILD`: An der eigenen Schranke des Reglements
 * und an der luxuriösen baulichen Massnahme rechnet die Vorgabe die Zustimmung
 * aller eingetragenen Eigentümer, an der Ermächtigung zur Prozessführung und
 * an der Wahl einer Bewirtschaftung mit erweiterten Kompetenzen das
 * qualifizierte Mehr, und die Website geht jeweils davon aus. Die Karten tragen keine `gegenmeinung` mehr, weil die Anwendung die
 * andere Lesart über den Katalog nennt; ohne diese Liste verlöre die Website
 * das Signet «streng ausgelegt», obwohl ihr Text unverändert streng rechnet.
 */
const STREITFRAGEN_LESART_STRENG = new Set([
	'k-reglement-eigene-schranke',
	'k-prozessfuehrung',
	'k-baulich-luxurioes',
	'k-ausschlussklage',
	// Seit der Fassung 2026-11-13 (L4 nach dem Gesetz, Entscheid 0048, Block B);
	// bis dahin in `STREITFRAGEN_MILD`.
	'k-bewirtschaftung-waehlen-erweitert',
	// Seit der Fassung 2026-11-20 (L17): Die Website geht vom qualifizierten Mehr und an der
	// vereinbarten Verwendung von der Zustimmung aller aus; der SVIT-Kommentar ist milder
	// (Rz. 138, 139 ad Art. 712l).
	FONDS_ENTNAHME_ID,
	FONDS_VEREINBART_ID
]);

for (const id of STREITFRAGEN_LESART_STRENG) {
	if (STREITFRAGEN.has(id) || STREITFRAGEN_MILD.has(id)) throw new Error(`«${id}» steht in zwei Streitfragenlisten.`);
	const k = rw.knoten.find((x) => x.id === id);
	if (!k) throw new Error(`STREITFRAGEN_LESART_STRENG nennt «${id}», die Fassung kennt den Knoten nicht.`);
	if (!k.lesart) throw new Error(`STREITFRAGEN_LESART_STRENG nennt «${id}», die Karte trägt keine Lesart.`);
}
/*
 * **Und umgekehrt** (Featureprüfung E1, Prüfer B, Befund 1): Jede Karte mit
 * einer Lesart steht in einer der beiden Listen. Seit die Lesart die
 * `gegenmeinung` ersetzt, deckte sonst nichts das Signet; fehlte eine Karte,
 * verlöre die Website es still.
 */
for (const k of rw.knoten.filter((x) => x.lesart)) {
	if (!STREITFRAGEN_MILD.has(k.id) && !STREITFRAGEN_LESART_STRENG.has(k.id)) {
		throw new Error(
			`«${k.id}» trägt die Lesart ${k.lesart.kennung}, steht aber weder in STREITFRAGEN_MILD noch in STREITFRAGEN_LESART_STRENG.`
		);
	}
}

/**
 * **Die Karten des Lesarten-Katalogs** (Lesarten Block 8). L2, L4, L6, L9, L11, L12 und L17 hängen als
 * `lesart` am Knoten; L3 rechnet an der Zählung der Einsprache und steht nicht
 * am Knoten (Fassung 2026-10-28). L1 und L5 haben keine eigene Karte. Der
 * Abzug trägt die Kennung, damit `check-abzug.mjs` an diesen Karten jeden
 * Werkzeugsatz abfangen kann (Konzept Lesarten, Kriterium 15).
 */
const LESARTKARTEN = new Map([
	...rw.knoten.filter((k) => k.lesart).map((k) => [k.id, k.lesart.kennung]),
	['k-einsprache', 'L3']
]);
if (!rw.knoten.some((k) => k.id === 'k-einsprache')) throw new Error('Die Fassung kennt «k-einsprache» nicht.');

/** Die Richtung des Signets: «streng», «mild» oder keine Streitfrage. */
function streitfrageRichtung(id) {
	if (STREITFRAGEN.has(id) || STREITFRAGEN_LESART_STRENG.has(id)) return 'streng';
	if (STREITFRAGEN_MILD.has(id)) return 'mild';
	return null;
}

/** Ab wann die Anfechtungsfrist läuft (Rz. 230 ad Art. 712m), wie in Votum. */
const FRISTBEGINN =
	'für Abwesende ohne Vertretung beginnt sie in der Regel erst, wenn sie das Protokoll erhalten ' +
	'haben';

/**
 * **Ein Fristbeginn auf der ganzen Website** (Laienprüfung Block 8, R2-L8-1):
 * «nachdem Sie davon erfahren haben» (Art. 75 ZGB), was das heisst, in einem
 * Nebensatz (Rz. 230 ad Art. 712m).
 */
const KENNTNIS =
	'wer an der Versammlung da oder vertreten war, rechnet ab der Versammlung, wer weder da noch ' +
	'vertreten war, in der Regel ab Erhalt des Protokolls';

/** Der Verweis auf den Ratgeber, mit den Klassen der übrigen Links im Finder (Codeprüfung Block 8, Befund 1). */
const LINK_ANFECHTUNG =
	'<a href="/ratgeber/#faq-anfechtung" class="underline decoration-black/20 hover:decoration-black/40">' +
	'Wie und bis wann Sie anfechten</a>';

/**
 * **Wie man anficht, in einem Zug** (Lesarten Block 8; Laienprüfung L8-7, L8-8;
 * Fachprüfung F8-4): Beginn, Stelle und Frist. Wer der Verwaltung schreibt,
 * statt ein Gesuch einzureichen, verpasst die Monatsfrist (Rz. 223, 230, 233a
 * ad Art. 712m; bis A4 stand hier Rz. 213, die den Rat nicht trägt).
 */
const ANFECHTEN =
	'beim Gericht anfechten, in der Regel zuerst mit einem Gesuch an die Schlichtungsbehörde, innert ' +
	`eines Monats, nachdem Sie davon erfahren haben; ${KENNTNIS}`;

/**
 * Der zweite Hinweis zur Zuständigkeitsordnung (L2) auf der Website. Das doppelte «anfechten» (Nr 134) bleibt
 * Pendenz: Ohne den Doppelpunkt stand «nachdem Sie davon erfahren haben» im Satz mit «wer nicht zugestimmt
 * hat» (Codeprüfung K5 G6, M3); `ANFECHTEN` spricht die Leserin an.
 */
const ZUSTAENDIGKEIT_WEBSITE =
	'Erreicht Ihr Beschluss nur das einfache Mehr, ist er nach dieser Karte zustande gekommen. Weil ein ' +
	'Gericht der strengeren Lesart folgen könnte, kann ihn aber anfechten, wer nicht zugestimmt hat: ' +
	`${ANFECHTEN}. ` +
	'Wenden Sie ihn deshalb, wo es nicht eilt, erst nach Ablauf dieser Frist an. Halten die Zustimmenden ' +
	'zusammen mehr als die Hälfte aller Wertquoten, auch der Wohnungen, die nicht vertreten waren, halten ' +
	'Sie das im Protokoll fest; dann trägt der Beschluss nach beiden Lesarten.';

/**
 * **Hauswart beim Ausschuss** (Fachprüfung Block 8, F8-6): «am sichersten mit
 * qualifiziertem Mehr» widersprach der eigenen Einordnung der Anstellung als
 * wichtigere Verwaltungshandlung, die sich einem Ausschuss nach Rz. 115 ad
 * Art. 712m nicht übertragen lässt. Seit der Fassung 2026-10-30 (Fachprüfung
 * A4, F-11) sagen Anwendung und Website dieselbe offene Lage
 * (`HAUSWART_KARTE` in `quorum-2026-10-30.ts`); der Abzug nimmt hier nur noch
 * die Fundstellen heraus.
 */
const HAUSWART_WEBSITE =
	'Ob ein Ausschuss den Hauswart selbst anstellen darf, ist nicht geklärt. Wichtigere ' +
	'Verwaltungshandlungen lassen sich nicht abtreten. Ohne Verwalter kann ein Ausschuss aber dessen ' +
	'Aufgaben übernehmen. Sicher ist die Anstellung durch die Versammlung; ist eine Eigentümerin selbst ' +
	'Kandidatin, stimmt sie dabei nicht mit. Die Anstellung kann auch im Vertrag mit der Bewirtschaftung ' +
	'stehen. Das geht über ihr ordentliches Pflichtenheft hinaus; beschliessen Sie es über die Karte ' +
	'«Bewirtschaftung mit erweiterten Kompetenzen». Dem Ausschuss können Sie die Vorbereitung übertragen, ' +
	'etwa Bewerbungen sichten und einen Vorschlag machen.';
const HAUSWART_TEXTE = [
	...rw.knoten.flatMap((k) => k.hinweise ?? []),
	...rw.fragen.flatMap((f) => f.antworten.map((a) => a.hilfe ?? ''))
].filter((t) => t.includes(HAUSWART_KARTE));
// Ab der Fassung 2026-11-28 einmal: an der Karte, nicht mehr an der Antwort «Andere Aufgaben übernehmen».
if (HAUSWART_TEXTE.length !== 1) {
	throw new Error(`Der Satz zum Hauswart beim Ausschuss steht ${HAUSWART_TEXTE.length}-mal statt einmal im Regelwerk.`);
}

/**
 * **Hinweise, die nur die Anwendung betreffen, gehen nicht auf die Website**
 * (Fassung 2026-11-03, F1). Die Grenze bei der Klage gegen Nutzniesser sagt,
 * was Votum noch nicht kann (Pendenz Ä-23); auf der Website rechnet nichts,
 * und der Abzugswächter lässt «Votum» dort nicht zu. Steht der Satz nicht
 * genau einmal im Regelwerk, bricht der Export ab, statt still nichts
 * herauszunehmen.
 */
/*
 * Dazu die Hinweise zum Vorgehen nach einer Annahme unter der milden Wahl einer
 * Lesart (Fassung 2026-11-10, L11 und L12; Codeprüfung E1 Block B, Befund 1):
 * Die Website rechnet streng, und dort gibt es keine milde Wahl.
 */
// Im Wortlaut der Fassung 2026-11-14 (Laienprüfung Nachtrag Runde 2, N2-L-10).
const NUR_ANWENDUNG = new Set([
	GRENZE_NUTZNIESSUNG,
	nachDieserFassung(NACH_EINFACHEM_MEHR),
	// Ab 2026-12-10 (c3b2) mit der Nachfrage nach Post statt «keine Vorladung»; deshalb im Wortlaut dieser Fassung.
	nachDieserFassung(NACH_ANWESENDEN),
	HINWEIS_ZAHLEN,
	// Ab 2026-12-15 (c3h) mit der vorläufigen Eintragung ohne Bewirtschaftung; deshalb im Wortlaut dieser Fassung.
	nachDieserFassung(AUSSTEHENDE_BEITRAEGE)
]);
for (const satz of NUR_ANWENDUNG) {
	const treffer = rw.knoten.flatMap((k) => k.hinweise ?? []).filter((h) => h === satz).length;
	if (treffer !== 1) throw new Error(`Ein Hinweis nur für die Anwendung steht ${treffer}-mal statt einmal im Regelwerk.`);
}

/**
 * T6, F4a (zu S3; Prüfdatei `quellen/pruefung/zu-pruefen-2026-11-04-votum-f4a-saetze-runde3.md`):
 * der Kasten «Reglement» an der Karte zur Ausschlussklage (Feld
 * `reglementshinweis`). Vorher nannte er die Frage umstritten; nach Art. 649b
 * Abs. 2 ZGB darf das Reglement es, eingeführt nach Art. 712g Abs. 2.
 */
// Runde 3: Fachprüfung R3-1 (umstritten zuerst, beide Stellen des Kommentars
// selbst umstritten), Laienprüfung L3-1 (Übergang zur Bestimmung, die mit
// weniger eingeführt wurde, wie im Hinweis S3; «nur» im Schlusssatz).
const AUSSCHLUSSKLAGE_REGLEMENT_KASTEN =
	'Ob Ihr Reglement dieses Mehr anders regeln darf, ist umstritten. Das Gesetz lässt eine andere Regel zu ' +
	'(ZGB Art. 649b Abs. 2). Sie muss aber bei der Gründung des Stockwerkeigentums festgelegt oder später mit ' +
	// Textrunde zu den Pendenzen nach Regel 43 (Endfassung 14.11.2026, T5): der Beleg zur Einführung.
	'Zustimmung aller Eigentümer eingeführt worden sein (ZGB Art. 712g Abs. 2; SVIT-Kommentar Rz. 27 und 78a ad ' +
	'Art. 712g). ' +
	// Fassung 2026-11-15 («Texte nach 0047», Punkt 10; Featureprüfung M1): nicht geklärt statt «in der Regel».
	// Wortlaut der Fachprüfung zu Nachtrag 2: der Inhalt des Urteils im Satz, ohne Übergang «Ob das …».
	'Ob sie trotzdem gilt, wenn sie mit weniger ins Reglement kam und nicht rechtzeitig angefochten wurde, ist ' +
	'nicht geklärt. Dafür spricht BGE 143 III 537 E. 4.2.4: Dort hielt das Bundesgericht einen Wechsel von ' +
	'Köpfen zu Anteilen ohne Einstimmigkeit nur für anfechtbar. Für dieses Mehr hat kein Gericht entschieden. ' +
	'Der SVIT-Kommentar hält die ' +
	'Regel des Gesetzes für zwingend und eine Verschärfung für unzulässig, nennt beides aber selbst umstritten ' +
	'(Art. 712g Rz. 55; Art. 712a Rz. 206). Prüfen Sie, was bei Ihnen steht. Sicher ist die Ermächtigung nur, ' +
	'wenn sie das Mehr nach Gesetz und nach Ihrem Reglement erreicht.';

/** Ersetzt einen Teilstring, der genau einmal vorkommen muss; sonst bricht der Export ab. */
function ersetzeGenau(text, alt, neu) {
	if (text.split(alt).length !== 2) {
		throw new Error(`Umformulierung: «${alt}» kommt nicht genau einmal vor in «${text.slice(0, 60)}…».`);
	}
	return text.replace(alt, neu);
}

/*
 * **Nach den Befunden vom 15.11.2026** (Meldung der Website-Sitzung,
 * `.auftraege/2026-11-15-meldung-votum-website-abzug-verweise.md`, mit Laien-
 * und Fachprüfung `quellen/pruefung/berichte/2026-11-15-website-regel43-faq-*`):
 * Die Sätze unten gelten nur auf der Website. Massstab ist die FAQ der
 * Website, die die Lage zwischen beiden Zählweisen schon so sagt.
 *
 * **Seit der Fassung 2026-11-17** trägt die Anwendung den sicheren Weg (L7,
 * L5), den Satz zum Bundesgericht an Art. 647c (F4) und die Sätze zur Wahl
 * mit erweiterten Befugnissen selbst, wegen `check:texte` aber mit Punkt, wo
 * die Website einen Strichpunkt hat. Die Ersetzungen unten hängen deshalb an
 * den Konstanten der Fassung und setzen den geprüften Website-Wortlaut ein
 * (gemessen: `docs/proben.md`, «Fassung 2026-11-17»). Was gilt, wenn die Ja
 * zwischen beiden Zählweisen liegen (L2), sagt die Anwendung im Kasten nur
 * kurz mit Verweis auf den Rat nach der Auszählung, die Website hier
 * ausführlich (Grund in `quorum-2026-11-17.ts`).
 */

/** «anfechten» als Link, mit Ziel und Klassen von `LINK_ANFECHTUNG`. */
const LINK_ANFECHTEN = ersetzeGenau(LINK_ANFECHTUNG, '>Wie und bis wann Sie anfechten</a>', '>anfechten</a>');

/** Der Verweis auf den Kasten der Karte, an Formel, Kurztext und Hinweisen. */
const VERWEIS_ZAEHLWEISE = 'Wie die Köpfe gezählt werden, steht unter «Wortlaut und Rechtsprechung».';

/** L2: Wer nur die Mehrheit der Anwesenden hat, ist angenommen und anfechtbar. */
const ANGENOMMEN_NACH_LEHRE =
	'Erreicht der Antrag nur die Mehrheit der Anwesenden und Vertretenen, ist er nach der herrschenden Lehre angenommen.';
const ANFECHTBAR_4B =
	`Wer nicht zugestimmt hat, kann ihn aber innert eines Monats ${LINK_ANFECHTEN}: für Anwesende und Vertretene ` +
	'ab der Versammlung, für Abwesende, die nicht vertreten waren, in der Regel ab Zustellung des Protokolls.';
/** Der Vollmachten-Halbsatz hinter dem sicheren Weg, in 4b und am Grenzfall der Nutzung. */
const VOLLMACHTEN_4B = 'holen Sie dafür vor der Versammlung Vollmachten ein.';
/** L2 beim qualifizierten Mehr: die Wertquoten erreicht, die Köpfe nur unter den Anwesenden. */
const ANGENOMMEN_QUALIFIZIERT =
	'Erreicht der Antrag die Wertquoten, bei den Köpfen aber nur die Mehrheit der Anwesenden und Vertretenen, ist ' +
	'er nach der herrschenden Lehre angenommen.';
// Runde 2, R4 (Laien 5): «rasch und nachweisbar zu, etwa eingeschrieben», wie an den übrigen Karten.
const ZUSTELLEN_4B = 'Stellen Sie das Protokoll deshalb rasch und nachweisbar zu, etwa eingeschrieben';
const AUSFUEHREN_4B =
	`${ZUSTELLEN_4B}, und führen Sie den Beschluss, wenn die Sache nicht dringlich ist, ` +
	'erst einige Tage nach Ablauf dieser Frist aus.';

/**
 * L7 («Weil die Zählweise umstritten ist» statt «Im Streit um»), L2 (die Lage
 * dazwischen) und an den Karten mit qualifiziertem Mehr L5 (die Wertquoten
 * neben den Köpfen). An Art. 647c beginnt der Satz mit «Am sichersten», neben
 * dem neuen Satz zur Begründung des Bundesgerichts (F4, unten); Wortlaut nach
 * der Textvorgabe der auftraggebenden Sitzung vom 15.11.2026.
 */
const SICHER_4B_QUALIFIZIERT =
	'Weil die Zählweise umstritten ist, ist bei den Köpfen nur ein Beschluss ganz sicher, dem mehr als die Hälfte ' +
	'aller Eigentümer zustimmt; daneben braucht es mehr als die Hälfte aller Wertquoten. Holen Sie dafür vor der ' +
	// Ab 2026-12-13 (c3c, Fachfrage C1-F-N-1, C3C-F-1-3): die Kopfstimme je Einheit, wie in der Anwendung.
	// Ab 2026-12-16 (Block B K6, Entscheid 0087): am qualifizierten Mehr nur mit klarer Erstreckung im Reglement.
	`Versammlung Vollmachten ein. ${JE_EINHEIT_QUALIFIZIERT_WEBSITE} ${ANGENOMMEN_QUALIFIZIERT} ${ANFECHTBAR_4B} ${AUSFUEHREN_4B}`;
const SICHER_4B_WEBSITE = {
	// Runde 2, R3 (Laien 2, Fach A1): «bei den Köpfen», und die Wertquoten nach dem Hinweis der Karte (L2).
	'ZGB Art. 647a Abs. 2':
		'Weil die Zählweise umstritten ist, ist bei den Köpfen nur ein Beschluss ganz sicher, dem mehr als die ' +
		`Hälfte aller Eigentümer zustimmt; ${VOLLMACHTEN_4B} ${JE_EINHEIT_WEBSITE} Ob daneben auch die ` +
		'Wertquoten nötig sind, steht unter «Gut zu wissen». ' +
		`${ANGENOMMEN_NACH_LEHRE} ${ANFECHTBAR_4B} ${AUSFUEHREN_4B}`,
	'ZGB Art. 647b Abs. 1': SICHER_4B_QUALIFIZIERT,
	'ZGB Art. 647c':
		`Am sichersten ist ein Beschluss, dem mehr als die Hälfte aller Eigentümer zustimmt; ${VOLLMACHTEN_4B} ${JE_EINHEIT_WEBSITE} ` +
		`${ANGENOMMEN_NACH_LEHRE} ${ANFECHTBAR_4B} ${ZUSTELLEN_4B}; ` +
		'ist die Arbeit nicht dringlich, vergeben Sie sie erst einige Tage nach Ablauf dieser Frist.',
	'ZGB Art. 647e Abs. 2': SICHER_4B_QUALIFIZIERT
};

/**
 * {Gericht} auf der Website, wo der Satz der Fassung nicht trägt. An Art. 647a
 * Abs. 2 verwies er auf «Zu beachten», einen Titel, den der Quorum-Finder nicht
 * hat, und auf einen Hinweis, der nicht im Abzug steht (Meldung, Befund; jetzt
 * mit dem Inhalt von `WORTLAUT_ALLER` der Fassung 2026-10-26). An Art. 647c sagte
 * er «erwähnt, aber nicht beurteilt», und das unterschätzt die tragende
 * Begründung von BGE 144 III 510 E. 2.2.4 (F4); seit der Fassung 2026-11-17
 * sagt die Anwendung dasselbe in drei Sätzen (`GERICHT_647C`), hier steht der
 * geprüfte Satz der Website. Art. 647b Abs. 1 und 647e Abs. 2 behalten den
 * Satz der Fassung.
 */
const GERICHT_4B_WEBSITE = {
	'ZGB Art. 647a Abs. 2':
		'Das Bundesgericht hat über die Zählweise hier nicht entschieden. Es nennt Art. 647a Abs. 2 zwar bei den ' +
		'Beschlüssen mit einfachem Mehr nach Köpfen (BGE 131 III 459 E. 5.2), aber nur in einer allgemeinen ' +
		'Aufzählung; der Fall selbst betraf eine andere Frage.',
	'ZGB Art. 647c':
		'Das Bundesgericht hat diese Zählung nur für die nützlichen Massnahmen entschieden (BGE 144 III 510 E. 2.2.4, ' +
		'zu Art. 647d). In seiner Begründung hält es aber fest, dass eine Zweitversammlung, an der nicht die Hälfte ' +
		'aller Eigentümer teilnimmt, nach dem Wortlaut auch notwendige Arbeiten nicht beschliessen könnte, was der ' +
		'Gesetzgeber nicht gewollt haben könne.'
};

/** {Gericht} der Anwendung, an dessen Stelle `GERICHT_4B_WEBSITE` tritt. */
const GERICHT_4B_ANWENDUNG = {
	'ZGB Art. 647a Abs. 2': LEHRE_UND_GERICHT['ZGB Art. 647a Abs. 2'].gericht,
	'ZGB Art. 647c': GERICHT_647C
};

// Je Artikel der Kopfzählweise genau ein Satz zum sicheren Weg, und kein Satz zu einem anderen Artikel.
for (const [name, satz] of [
	['SICHER_4B_WEBSITE', SICHER_4B_WEBSITE],
	['SICHER_JE_ARTIKEL', SICHER_JE_ARTIKEL]
]) {
	if (Object.keys(satz).sort().join('|') !== [...KOPFZAEHLWEISE_ARTIKEL].sort().join('|')) {
		throw new Error(`${name} trägt nicht genau die Artikel von KOPFZAEHLWEISE_ARTIKEL.`);
	}
}
if (Object.keys(GERICHT_4B_ANWENDUNG).sort().join('|') !== Object.keys(GERICHT_4B_WEBSITE).sort().join('|')) {
	throw new Error('GERICHT_4B_ANWENDUNG und GERICHT_4B_WEBSITE nennen nicht dieselben Artikel.');
}
// Codeprüfung N6: ein Satz zum Bundesgericht für einen Artikel ohne 4b griffe nie.
for (const artikel of Object.keys(GERICHT_4B_WEBSITE)) {
	if (!KOPFZAEHLWEISE_ARTIKEL.includes(artikel)) {
		throw new Error(`GERICHT_4B_WEBSITE nennt ${artikel}, der nicht in KOPFZAEHLWEISE_ARTIKEL steht.`);
	}
}

/** Der Artikel, nach dem eine Karte 4b trägt, oder `undefined`. */
function artikel4b(k) {
	if (k.wortlautAbweichung !== true) return undefined;
	return KOPFZAEHLWEISE_ARTIKEL.find((a) => k.rechtsgrundlage.startsWith(a));
}

/**
 * 4b auf der Website: 4b der aktuellen Fassung (`rw`) ohne «so rechnet Votum»,
 * mit den Sätzen oben, je genau einmal ersetzt (`ersetzeGenau`), damit eine
 * neue Fassung mit anderem Wortlaut den Export abbricht, statt still den alten
 * Satz zu zeigen. **Aus `rw`, nicht aus einer Hilfsfunktion einer festen
 * Fassung** (Codeprüfung der Fassung 2026-11-17, M2): Sonst bliebe der Text
 * nach dem Nachziehen der Importzeile der alte, und nichts bräche ab.
 */
function wortlautErklaerungWebsite(artikel) {
	const anwendung = rw.wortlautErklaerungJeArtikel?.[artikel];
	if (!anwendung) throw new Error(`Die Fassung ${rw.fassung} trägt 4b an ${artikel} nicht.`);
	let wortlaut = ersetzeGenau(ersetzeGenau(anwendung, ENTHALTUNG_SATZ, ENTHALTUNG_SATZ_WEBSITE), nachDieserFassung(SICHER_JE_ARTIKEL[artikel]), SICHER_4B_WEBSITE[artikel]);
	if (GERICHT_4B_WEBSITE[artikel]) {
		wortlaut = ersetzeGenau(wortlaut, GERICHT_4B_ANWENDUNG[artikel], GERICHT_4B_WEBSITE[artikel]);
	}
	return wortlaut;
}

/**
 * **Die Erklärung zu Art. 647d** (F9, L3, H-2): 4a der Fassung, ohne den Satz
 * zur Einstellung der Gemeinschaft, die es auf der Website nicht gibt, und ohne
 * «so rechnet Votum». Sie steht als allgemeine Erklärung im Abzug (Grund am Feld
 * unten). Bis hier war das die allgemeine Erklärung der Fassung, die einen
 * «sicheren» Weg empfahl, wo das Bundesgericht entschieden hat, und die zweite
 * Gegenmeinung ohne «das Bundesgericht ist beiden nicht gefolgt» nannte.
 * Abgeleitet, damit kein zweiter Wortlaut entsteht.
 */
const ART_647D = 'ZGB Art. 647d Abs. 1';
const WORTLAUT_647D_WEBSITE = ersetzeGenau(
	ersetzeGenau(
		rw.wortlautErklaerungJeArtikel?.[ART_647D] ?? '',
		// Ab 2026-12-18 der Satz mit den Namen der beiden Wahlen (Kriterium 3); auf der Website gibt es sie nicht.
		`${EINSTELLUNG_647D_NEU} `,
		''
	),
	ENTHALTUNG_SATZ_647D,
	ersetzeGenau(ENTHALTUNG_SATZ_647D, '; so rechnet Votum.', '.')
);
/**
 * Die Karten nach Art. 647d; heute nur die nützliche bauliche Massnahme. Sie
 * tragen keine eigene Erklärung, die Website zeigt dort die allgemeine des
 * Abzugs, und die ist dieser Text (Grund am Feld `wortlautErklaerung` unten).
 */
const KARTEN_647D = new Set(
	rw.knoten.filter((k) => k.wortlautAbweichung === true && k.rechtsgrundlage.startsWith(ART_647D)).map((k) => k.id)
);
if ([...KARTEN_647D].join('|') !== 'k-baulich-nuetzlich') {
	throw new Error(`Die Erklärung zu Art. 647d gilt für «k-baulich-nuetzlich», die Fassung hat dort: ${[...KARTEN_647D].join(', ')}.`);
}
/*
 * **Jede andere Karte mit Abweichung vom Wortlaut trägt 4b.** Sonst fiele sie auf
 * der Website auf die allgemeine Erklärung zurück und bekäme still den Text zu
 * Art. 647d (`callback-api/server.js` Z. 1409).
 */
for (const k of rw.knoten.filter((x) => x.wortlautAbweichung === true && !KARTEN_647D.has(x.id))) {
	if (!artikel4b(k)) {
		throw new Error(
			`«${k.id}» weicht vom Wortlaut ab, trägt aber keine eigene Erklärung (4b); auf der Website bekäme sie den Text zu Art. 647d.`
		);
	}
}

/**
 * **Die Formel unter «Erforderliches Quorum»** (F2): An den Karten mit
 * qualifiziertem Mehr und 4b nannte die Typformel «Mehrheit der anwesenden und
 * vertretenen Köpfe» ohne Vorbehalt, neben einem Kasten, der genau das
 * umstritten nennt. Die Typformel bleibt für Art. 647d und das Reglement. Die
 * Liste ist die der Textvorgabe; kommt eine Karte dazu oder fällt eine weg,
 * bricht der Export ab, damit der Satz dort erst geprüft wird.
 */
const FORMEL_KOEPFE_KARTEN = new Set(rw.knoten.filter((k) => k.typ === 'qualifiziertes_mehr' && artikel4b(k)).map((k) => k.id));
const FORMEL_KOEPFE_ERWARTET = [
	'k-bewirtschaftung-waehlen-erweitert',
	'k-bewirtschaftung-erweitert',
	'k-prozessfuehrung',
	'k-benutzungsweise',
	'k-verwaltung-wichtig',
	'k-baulich-luxurioes-ausweg',
	// Fassung 2026-11-20: Die Bezahlung aus dem Fonds stützt das qualifizierte Mehr auf
	// Art. 647b Abs. 1 wie die wichtigere Verwaltungshandlung, mit derselben Formel.
	'k-erneuerungsfonds-entnahme'
];
if ([...FORMEL_KOEPFE_KARTEN].sort().join('|') !== [...FORMEL_KOEPFE_ERWARTET].sort().join('|')) {
	throw new Error(`Die Karten mit qualifiziertem Mehr und 4b sind andere als erwartet: ${[...FORMEL_KOEPFE_KARTEN].join(', ')}.`);
}
/*
 * **Dasselbe beim einfachen Mehr** (F2, Nacharbeit 15.11.2026): An Art. 647a
 * Abs. 2 und 647c nannte die Typformel «der anwesenden und vertretenen
 * Eigentümer» neben dem Kasten, der das umstritten nennt. Feste Menge wie oben.
 *
 * **Vorgegeben, nicht abgeleitet** (Textvorgabe, Nachtrag Runde 3; Codeprüfung
 * N5): Die Formel lässt den Beleg der Typformel (ZGB Art. 67 Abs. 2 i.V.m.
 * Art. 712m Abs. 2) mit Absicht weg, denn er trägt die Zählung unter den
 * Anwesenden, die die Karte gerade offenlässt. Damit eine geänderte Typformel
 * die Vorgabe neu ansehen lässt, hält der Export an ihrem heutigen Wortlaut fest.
 */
const FORMEL_KOEPFE_EINFACH = 'Mehrheit der Köpfe. ' + VERWEIS_ZAEHLWEISE;
const TYPFORMEL_EINFACH_GEPRUEFT =
	'Mehrheit der Stimmen der anwesenden oder vertretenen Eigentümer (ZGB Art. 67 Abs. 2 i.V.m. Art. 712m Abs. 2).';
if (rw.ergebnistypen.find((t) => t.typ === 'einfaches_mehr')?.formel !== TYPFORMEL_EINFACH_GEPRUEFT) {
	throw new Error(
		'Die Typformel einfaches_mehr hat sich geändert; die Formel an den Karten mit 4b (FORMEL_KOEPFE_EINFACH) ' +
			'ist gegen den alten Wortlaut vorgegeben und gehört neu angesehen.'
	);
}
const FORMEL_EINFACH_KARTEN = new Set(rw.knoten.filter((k) => k.typ === 'einfaches_mehr' && artikel4b(k)).map((k) => k.id));
const FORMEL_EINFACH_ERWARTET = ['k-zustaendigkeit-gewoehnlich', 'k-baulich-notwendig'];
if ([...FORMEL_EINFACH_KARTEN].sort().join('|') !== [...FORMEL_EINFACH_ERWARTET].sort().join('|')) {
	throw new Error(`Die Karten mit einfachem Mehr und 4b sind andere als erwartet: ${[...FORMEL_EINFACH_KARTEN].join(', ')}.`);
}
for (const k of rw.knoten.filter((x) => FORMEL_KOEPFE_KARTEN.has(x.id) || FORMEL_EINFACH_KARTEN.has(x.id))) {
	if (k.formel) throw new Error(`«${k.id}» trägt schon eine eigene Formel; der Export überschreibt sie nicht.`);
}

/**
 * Die Formel der Karten mit qualifiziertem Mehr und 4b, aus der Typformel der
 * Website abgeleitet (sie läuft dafür durch `text()` und deren Umformulierung,
 * unten). Die Formel beim einfachen Mehr ist dagegen vorgegeben
 * (`FORMEL_KOEPFE_EINFACH`, oben).
 */
function formelKoepfeOffen() {
	const typ = rw.ergebnistypen.find((t) => t.typ === 'qualifiziertes_mehr');
	const formel = ersetzeGenau(text(typ.formel), 'Mehrheit der anwesenden und vertretenen Köpfe', 'Mehrheit der Köpfe');
	return `${formel} ${VERWEIS_ZAEHLWEISE}`;
}

/**
 * **Der erste Satz der Wahl der Bewirtschaftung auf der Website** (Fassungen
 * 2026-10-21 und 2026-10-23; Laien- und Fachprüfung des Abzugs 20.10.2026), an
 * der gewöhnlichen Wahl allein und an der Wahl mit erweiterten Kompetenzen vor
 * dem Satz nach dem Gesetz. Die Anwendung sagt dasselbe mit «Kompetenzen über
 * die gewöhnliche Verwaltung hinaus erhalten» (`ERWEITERUNG`).
 */
const WAHL_ERSTER_SATZ_WEBSITE =
	'Soll die Bewirtschaftung mehr als die gewöhnliche Verwaltung übernehmen, etwa ' +
	'gemeinschaftliche Teile vermieten, braucht das einen eigenen Beschluss mit qualifiziertem ' +
	'Mehr; um statt der Versammlung zu entscheiden, etwa Budget oder Fondseinlagen festlegen ' +
	'statt nur vorschlagen, Einstimmigkeit (ZGB Art. 647b Abs. 1, 712g Abs. 3; ' +
	'SVIT-Kommentar Rz. 46 ad Art. 712q, Rz. 91 ad Art. 712g, Rz. 45 ad Art. 712m). ' +
	// Ab der Fassung 2026-11-19 der Widerruf, ab 2026-11-21 nach dem Wortlaut der Website-Karte
	// `#faq-pflichtenheft` (Meldung der Website vom 16.11.2026), ohne die Sätze zu Votum; ab
	// 2026-11-22 in der Reihenfolge des FAQ-Kastens «Befugnisse zurücknehmen» (Meldung vom 18.11.2026).
	// Ab 2026-11-26 mit dem sicheren Weg beim anderen Mehr des Reglements (L5-2) und der später erweiterten
	// Übertragung (L4-1), dieselben Sätze wie in der Anwendung.
	WIDERRUF;

/**
 * Gezielte Umformulierungen für die Website, je mit Grund (Durchgang über
 * alle «oder»-Stellen, Auftraggeber 15.08.2026). Greifen NACH den mechanischen
 * Ersetzungen, deshalb stehen die Schlüssel in der bereits umgeformten
 * Fassung (Komma statt Gedankenstrich).
 */
/**
 * Der fünfte Hinweis der Karte zur strengeren Beschlussfähigkeit (Fassung
 * 2026-10-30), gesucht am Anfang, weil die Fassung ihn nicht einzeln
 * exportiert. Fehlt er, bricht der Export ab.
 */
const BESCHLUSSFAEHIGKEIT_NICHT_GEKLAERT = rw.knoten
	.find((k) => k.id === 'k-reglement-beschlussfaehigkeit')
	?.hinweise?.find((h) => h.startsWith('Ob eine Klausel, die mit weniger beschlossen wurde,'));
if (!BESCHLUSSFAEHIGKEIT_NICHT_GEKLAERT) {
	throw new Error('Der Hinweis «Ob eine Klausel, die mit weniger beschlossen wurde, …» fehlt an k-reglement-beschlussfaehigkeit.');
}

/**
 * Der dritte Hinweis an `k-grenzfall-nutzung` (Fassung 2026-09-24), gesucht wie
 * oben, weil die Fassung ihn nicht einzeln exportiert. Fehlt er oder steht er
 * mehr als einmal, bricht der Export ab.
 */
const GRENZFALL_NUTZUNG_KOEPFE = (() => {
	const treffer = (rw.knoten.find((k) => k.id === 'k-grenzfall-nutzung')?.hinweise ?? []).filter((h) =>
		h.startsWith('Beim qualifizierten Mehr zählen')
	);
	if (treffer.length !== 1) {
		throw new Error(`Der Hinweis «Beim qualifizierten Mehr zählen …» steht ${treffer.length}-mal statt einmal an k-grenzfall-nutzung.`);
	}
	return treffer[0];
})();

/**
 * Der Hinweis «Zum Streit» der eigenen Schranke im Wortlaut der Website (Fassung 2026-11-04, geprüft),
 * mit den zwei Änderungen der K5-Gruppe 3 (B1: Kreis und Frist der Anfechtung; B5: «unbedeutende
 * Änderungen»). `ersetzeGenau` bricht ab, wenn ein alter Satz nicht genau einmal steht.
 */
const SCHRANKE_ZUM_STREIT_WEBSITE = ersetzeGenau(
	ersetzeGenau(
		SCHRANKE_ZUM_STREIT_VORHER,
		'Wird der Beschluss trotzdem als angenommen festgehalten, ist er anfechtbar, falls die Klausel gilt.',
		'Wird der Beschluss trotzdem als angenommen festgehalten, kann ihn anfechten, wer Nein gestimmt, ' +
			'sich enthalten hat oder weder da noch vertreten war. Die Frist beträgt einen Monat, seit er ' +
			'davon weiss. Gilt die Klausel, hebt das Gericht ihn auf.'
	),
	'Einstimmigkeit für die Änderung beliebiger Nebenpunkte vertrage sich dagegen nicht mit dem Gesetz. ' +
		'Ob Ihre Klausel deshalb bei einem Nebenpunkt nicht gilt, hat kein Gericht entschieden.',
	SCHRANKE_NEBENPUNKTE
);

/** Die Hilfe zu `f1-1` nach dem mechanischen Schritt von `text()`, und wie die Website sie sagt (Eintrag unten). */
const HILFE_F1_1_SCHLUESSEL =
	'Reparatur, Ersatz von Defektem durch Gleichwertiges, behördliche Auflage. ' +
	'Massgebend ist, ob ohne die Massnahme Wert oder Gebrauchsfähigkeit leiden. ' +
	'<strong>Erhalten lässt sich nur, was schon da ist:</strong> Was neu geschaffen wird, ein Lift, ' +
	'wo es keinen gab, eine Photovoltaikanlage, ein zusätzlicher Balkon, ist keine ' +
	'Erhaltung, auch wenn es das Haus aufwertet und alle es vernünftig finden. ' +
	'Fragen Sie sich zuerst: Bestand die Sache bisher, und wird sie wiederhergestellt?';
const HILFE_F1_1_WEBSITE =
	'Reparatur, Ersatz von Defektem durch Gleichwertiges, behördliche Auflage. ' +
	'Massgebend ist, ob ohne die Massnahme Wert oder Gebrauchsfähigkeit leiden. ' +
	'<strong>Erhalten lässt sich nur, was schon da ist:</strong> Ein Lift, wo es keinen gab, ' +
	'eine Photovoltaik-Anlage oder ein zusätzlicher Balkon ist keine Erhaltung, ' +
	'auch wenn es das Haus aufwertet und alle es vernünftig finden. ' +
	'Fragen Sie sich zuerst: Bestand die Sache bisher, und wird sie wiederhergestellt?';

const UMFORMULIERUNGEN = new Map([
	// **Der Grenzfall der Nutzung: die Köpfe nicht als gesichert** (Runde 3, S2; Codeprüfung
	// M1). Der Hinweis nannte die Zählung unter den Anwesenden ohne Vorbehalt, wo die Karten
	// mit 4b sie umstritten nennen. Die Karte hat keinen Kasten «Wortlaut und Rechtsprechung»,
	// deshalb ohne Verweis. Seit der Fassung 2026-11-17 sagt die Anwendung dasselbe (`GRENZFALL`),
	// mit Punkt statt Strichpunkt, «anfechten» ohne Link und am Schluss der Wartezeit nach L13
	// statt «einige Tage nach Ablauf» (Grund dort); hier bleibt der geprüfte Website-Wortlaut.
	[
		GRENZFALL_NUTZUNG_KOEPFE,
		ersetzeGenau(
			GRENZFALL_NUTZUNG_KOEPFE,
			// Seit der Fassung 2026-12-01 trägt die Karte am Schluss zwei Sätze mehr zur Kurzform der Wartezeit
			// (Nr 132). Die Website sagt dasselbe ausführlicher in K (`WARTEZEIT_K`); ersetzt wird deshalb der
			// ganze Hinweis der neuen Fassung, sonst stünden die zwei Sätze hinter K.
			nachDieserFassung(GRENZFALL),
			// Runde 4, U2 (Fach R3 F1, Laien R3 2): was das Bundesgericht entschieden hat, und die Lage dazwischen;
			// Runde 5, V1 (Laien R4 1, Fach R4 F2): der Schluss aus den Bausteinen von 4b, kein zweiter Wortlaut.
			'Beim qualifizierten Mehr zählen bei den Wertquoten alle Eigentümer, auch die abwesenden. Bei den Köpfen ' +
				'sagt das Gesetz «Mehrheit aller Miteigentümer»; die herrschende Lehre, die Auffassung der meisten ' +
				'Fachleute, zählt trotzdem nur die anwesenden und vertretenen Eigentümer (Art. 712m Rz. 181, 190 f.). ' +
				'Das Bundesgericht ist ihr für nützliche bauliche Massnahmen gefolgt (BGE 144 III 510 E. 2.2.4), für ' +
				'wichtigere Verwaltungshandlungen hat es nicht entschieden. Ganz sicher ist bei den Köpfen deshalb nur ' +
				// Ab 2026-12-16 (Block B K6): das qualifizierte Mehr, wie in der Anwendung.
				`ein Beschluss, dem mehr als die Hälfte aller Eigentümer zustimmt; ${VOLLMACHTEN_4B} ${JE_EINHEIT_QUALIFIZIERT_WEBSITE} ` +
				`${ANGENOMMEN_QUALIFIZIERT} ${ANFECHTBAR_4B} ${AUSFUEHREN_4B}`
		)
	],
	// **«eine gemeinsame Fläche, die die anderen benutzen dürfen»** (08.10.2026):
	// grammatisch richtig, aber der Inhaltswächter der Website meldet «die die»
	// als halb angewandte Ersetzung, und mit «welche» liest es sich leichter. Die
	// Fassung 2026-10-17 ist ausgeliefert und bleibt nach AD-4; geändert wird
	// nur der Wortlaut auf der Website.
	// Abgeleitet statt als Wortlaut geschrieben; damit der Wächter auf ungenutzte
	// Schlüssel nicht blind ist, bricht ein Ersatz ab, der nichts ersetzt.
	[AUSWEG_HINWEISE[1], ersetzeGenau(AUSWEG_HINWEISE[1], 'Fläche, die die anderen', 'Fläche, welche die anderen')],
	// **Die gemeinsame Wohnung des Beklagten** (Fassung 2026-10-11, Laien- und
	// Fachprüfung 30.09.2026, Runde 2 B4, Runde 3 Befund 5). Die Karte der
	// Anwendung sagt, was Votum zählt und wo die Leitung festhält, gegen wen
	// sich der Antrag richtet. Die Website rechnet nichts und fragt nichts;
	// dort steht die Handlung für die Zählung von Hand. Beide Fassungen stehen
	// in der Fassungsdatei, damit der Schlüssel nicht still veraltet.
	// Ab 2026-12-05 mit dem Satz zur Familienwohnung (b2b, B2B-F-4-3) in beiden; die Schlüssel über `nachDieserFassung`.
	[nachDieserFassung(GEMEINSAME_WOHNUNG), nachDieserFassung(GEMEINSAME_WOHNUNG_WEBSITE)],
	// **Der Hinweis zu den Angehörigen ohne Werkzeugsätze** (Fassung 2026-10-12,
	// Laien- und Fachprüfung 30.09.2026, A3): Auf der Website rechnet nichts.
	// Seit Fassung 2026-11-10 sagt die Anwendung, dass die Gemeinschaft die Zahl
	// der Angehörigen im Ausstand einstellt (L10, W12); die Website behält ihren
	// geprüften Wortlaut zur Zählung von Hand. Er sagt dasselbe ohne
	// Werkzeugsatz, und auf der Website zählt niemand nach einer Lesart (Lesarten
	// Block 8, 22.10.2026; E1, Block D).
	[ANGEHOERIGE, ANGEHOERIGE_WEBSITE],
	// **Die nützliche Massnahme: die Werkzeugsätze bleiben in der Anwendung**
	// (Fassung 2026-10-13, Codeprüfung 04.10.2026, N6). «Sind Sie unsicher,
	// erfassen Sie die Person …» und «halten Sie sie im Antragstext fest»
	// richten sich an die Sitzungsleitung; die Website rechnet und erfasst
	// nichts. Dort bleibt die Rechtslage. Beide Fassungen stehen in der
	// Fassungsdatei, damit der Schlüssel nicht still veraltet.
	[NUTZLICH_BETROFFEN_ANWENDUNG, NUTZLICH_BETROFFEN_WEBSITE],
	[NUTZLICH_KOSTEN_ANWENDUNG, NUTZLICH_KOSTEN_WEBSITE],
	// **Die Einsprache: ohne Werkzeugsätze** (Fassung 2026-10-20). Wie oben: Die
	// Website zählt und erfasst nichts, es bleibt, wer nicht mitstimmt. Seit der
	// Fassung 2026-11-04 (F4a, S5) aus jener Fassung, beide Wortlaute dort.
	[EINSPRACHE_BETROFFENE_ANWENDUNG, EINSPRACHE_BETROFFENE_WEBSITE],
	// **Die Abgrenzung des Sonderrechts: der Weg zum Notar in der Begründung**
	// (Laienprüfung des Abzugs 20.10.2026, Runde 6). Wer kein Reglement dazu hat,
	// überspringt den Kasten und las nur «eine Vereinbarung aller»; das las sich
	// wie ein einstimmiger Beschluss ins Protokoll.
	[
		'Die Abgrenzung von Sonderrecht und gemeinschaftlichen Teilen ist Teil der Grundordnung; ' +
			'eine nachträgliche Änderung ist eine Vereinbarung aller.',
		'Die Abgrenzung von Sonderrecht und gemeinschaftlichen Teilen ist Teil der Grundordnung; ' +
			'eine nachträgliche Änderung braucht einen Vertrag aller, öffentlich beurkundet.'
	],
	// **Die Wahl der Bewirtschaftung: eine eigene Website-Fassung** (Fassungen
	// 2026-10-21 und 2026-10-23; Laien- und Fachprüfung des Abzugs 20.10.2026). Auf der Website
	// rechnet nichts, also kein «so rechnet dieses Werkzeug»; der Lehrstreit steht
	// kürzer da, und die Erweiterung nennt den Vorbehalt der Einstimmigkeit
	// (Rz. 46 ad Art. 712q, Rz. 91 ad Art. 712g, Rz. 45 ad Art. 712m); die
	// Anwendung trägt ihn seit Fassung 2026-10-23. Der Ratgeber der Website
	// sagt dasselbe (`faq.md`, «Qualifiziertes Mehr»).
	//
	// **Seit Fassung 2026-10-24** hängt der Hinweis mit dem Lehrstreit an der
	// Wahl mit erweiterten Kompetenzen und sagt, dass die Gemeinschaft die
	// Lesart wählt. Auf der Website wählt niemand; sie nennt, von welcher Seite
	// die Karte ausgeht, die andere mit Fundstelle und den sicheren Weg, und
	// schweigt zur Umstellung (Produktentscheid 22.10.2026, Lesarten Block 8).
	// Das leistet ihr geprüfter Wortlaut schon. Die gewöhnliche Wahl trägt den ersten Satz
	// und den Verweis auf die Karte mit Lesart; die Website setzt dafür den
	// ersten Satz ihrer Fassung.
	[nachDieserFassung(WAHL_ERWEITERUNG), WAHL_ERSTER_SATZ_WEBSITE],
	// **Die Wahl mit erweiterten Kompetenzen nach dem Gesetz** (Fassung
	// 2026-11-13, Entscheid 0048, Block B): Die Karte rechnet nach der Vorgabe
	// das qualifizierte Mehr, und ihr Hinweis folgt dem Gesetz. Er sagt nichts
	// über Votum und nichts über die Seite «Lesarten»; die Website nimmt ihn
	// deshalb, wie er ist, nur mit ihrem eigenen ersten Satz. Bis zur Fassung
	// 2026-11-11 stand hier der geprüfte Website-Wortlaut «diese Karte geht vom
	// einfachen Mehr aus» mit der Anfechtung.
	// Seit der Fassung 2026-11-14 mit dem Satz zur Zählweise der Köpfe (L13,
	// Endfassung Block C, Abschnitt 7): Die Website zeigt «Wortlaut und
	// Rechtsprechung» nach der Vorgabe (`wortlautErklaerung` an der Karte).
	[
		// Seit der Fassung 2026-11-17 steht die Erweiterung in der Anwendung am Schluss; der Wert
		// ist nur der Schlüssel der Aufteilung unten, die die Reihenfolge der Website setzt.
		nachDieserFassung(WAHL_HINWEIS_NACH_GESETZ),
		`${WAHL_ERSTER_SATZ_WEBSITE} ${WAHL_REST}`
	],
	// **Die Rücknahme vor der Wahl ohne die Bedienung von Votum** (Fassung 2026-11-22; Website-
	// Prüfung am Abzug 2026-11-21, Fach F-5, Laien L-5): Auf der Website legt niemand ein
	// Traktandum auf eine Karte, und den Verweis der gewöhnlichen Wahlkarte trägt sie nicht.
	[RUECKNAHME_VOR_DER_WAHL, RUECKNAHME_WEBSITE],
	// **Kleine Gemeinschaften an der Ausschlussklage: der geteilte Wortlaut** (Fassung
	// 2026-11-13, Entscheid 0048, Block B; A9 der K5-Gruppe 2, übernommen mit K5-Gruppe 3). Die Website
	// nennt Votum nirgends (`check-abzug.mjs`); sie sagt wie an den übrigen Karten «diese Karte». Der
	// eigene, lange Wortlaut der Website entfällt: Der Abzug trägt den geteilten Wortlaut der Anwendung
	// (Fassung 2026-11-29, fünf Sätze), mit der einen Umstellung «Votum» zu «diese Karte».
	[
		nachDieserFassung(KLEINE_GEMEINSCHAFTEN),
		ersetzeGenau(nachDieserFassung(KLEINE_GEMEINSCHAFTEN), '; Votum folgt dem Gesetz.', '; diese Karte folgt dem Gesetz.')
	],
	// **Die Zuständigkeitsordnung: der Wortlaut vor der Lesart, ohne
	// Werkzeugsatz** (Fassung 2026-10-26, Lesart L2; Lesarten Block 8). Die
	// Anwendung sagt seither, dass die Gemeinschaft die Lesart wählt; auf der
	// Website wählt niemand. Sie nennt wie bei der Wahl der Bewirtschaftung
	// oben, von welcher Seite die Karte ausgeht (Produktentscheid 22.10.2026),
	// und sagt nicht mehr «dieses Werkzeug» (Konzept Lesarten, Kriterium 15).
	[
		BEGRUENDUNG,
		ersetzeGenau(
			BEGRUENDUNG_VORHER,
			'dieses Werkzeug setzt deshalb das einfache Mehr an.',
			'diese Karte geht deshalb vom einfachen Mehr aus.'
		)
	],
	// Laienprüfung Block 8, L8-4 und L8-5: Frist und Rat zum Zuwarten, «mehr als
	// die Hälfte aller Wertquoten» statt «die Mehrheit der Wertquoten». Die
	// Anfechtung steht seit der Fassung 2026-10-30 an der Karte
	// (`ANFECHTUNG_ZUSTAENDIGKEIT` in `quorum-2026-10-30.ts`); der Schlüssel
	// ist der neue Hinweis, der Wert bleibt der geprüfte der Website.
	// Der Schlüssel nach der Fassung 2026-11-14 (L13); der Wert bleibt der geprüfte der Website.
	// Runde 2, R3 (Laien 2): «nach beiden Lesarten» meint die Wahl zum Mehr, nicht die Zählweise der Köpfe,
	// wie in der Anwendung seit der Fassung 2026-11-14 («beiden Wahlen zum Mehr»); nur auf der Website.
	[
		nachDieserFassung(`${HINWEIS_LESART} ${ANFECHTUNG_ZUSTAENDIGKEIT}`),
		ersetzeGenau(
			// Runde 3, S3 (Laien R2 3, Codeprüfung N4): «einige Tage nach», wie in 4b derselben Karte.
			ersetzeGenau(
				ZUSTAENDIGKEIT_WEBSITE,
				'Wenden Sie ihn deshalb, wo es nicht eilt, erst nach Ablauf dieser Frist an.',
				'Wenden Sie ihn deshalb, wo es nicht eilt, erst einige Tage nach Ablauf dieser Frist an.'
			),
			'dann trägt der Beschluss nach beiden Lesarten.',
			`dann trägt der Beschluss nach beiden Lesarten zum Mehr, einfach oder qualifiziert. ${VERWEIS_ZAEHLWEISE}`
		)
	],
	// **Entscheiden statt der Versammlung: ohne «Votum»** (Fassung 2026-10-27,
	// C1 und C2; Lesarten Block 8). Die Website nennt Votum nirgends; dass die
	// Karte Einstimmigkeit verlangt, sagt schon das Erfordernis. Seit der
	// Fassung 2026-11-04 (F4a, S6) deren Wortlaut, derselbe Schnitt.
	[
		WARUM_EINSTIMMIG,
		ersetzeGenau(WARUM_EINSTIMMIG, 'kein tieferes Mehr; deshalb rechnet Votum mit Einstimmigkeit.', 'kein tieferes Mehr.')
	],
	// **Die erweiterten Befugnisse der Bewirtschaftung: ohne «Votum»** (Fassung
	// 2026-11-04, F4a, S8). Derselbe Grund wie oben; nur der Satz «Danach
	// rechnet Votum.» fällt weg, der Rest ist der geprüfte Wortlaut.
	[DELEGATION_RZ_115, ersetzeGenau(DELEGATION_RZ_115, ' Danach rechnet Votum.', '')],
	// Die Enthaltungen: Seit der Fassung 2026-10-30 zählen die Karten wie die
	// herrschende Lehre (Punkt 6, `quorum-2026-10-30.ts`); der Abzug setzt hier
	// nichts mehr um.
	...HAUSWART_TEXTE.map((t) => [t, ersetzeGenau(t, HAUSWART_KARTE, HAUSWART_WEBSITE)]),
	// **Die eigene Schranke: der Wortlaut vor der Lesart** (Fassung
	// 2026-11-05, Lesart L6). Die Anwendung sagt seither, dass die Gemeinschaft
	// einstellt; auf der Website wählt niemand. Sie behält ihren geprüften
	// Wortlaut bis Block 8, wie bei der Zuständigkeitsordnung oben, nur ohne
	// den Werkzeugsatz (Konzept Lesarten, Kriterium 15): An einer Karte mit
	// Lesart sagt sie, von welcher Seite die Karte ausgeht.
	[
		SCHRANKE_BEGRUENDUNG,
		ersetzeGenau(
			SCHRANKE_BEGRUENDUNG_VORHER,
			' — deshalb setzt dieses Werkzeug die Einstimmigkeit an.',
			', deshalb geht diese Karte von der Einstimmigkeit aus.'
		)
	],
	// Derselbe Grund im Hinweis «Zum Streit»: Die zwei neuen Sätze nennen die
	// Einstellung der Gemeinschaft und das Verkünden nach ihr; die Website
	// behält die Sätze der Fassung 2026-11-04, bis ihre eigene Fassung der
	// Lesarten geprüft ist. Ab der Fassung 2026-11-30 trägt die Website die
	// zwei geänderten Sätze der K5-Gruppe 3 im eigenen Wortlaut: den Kreis und
	// die Frist der Anfechtung (B1) und «unbedeutende Änderungen» (B5).
	[SCHRANKE_ZUM_STREIT, SCHRANKE_ZUM_STREIT_WEBSITE],
	// **Die Ermächtigung zur Prozessführung: der Wortlaut vor der Lesart**
	// (Fassung 2026-11-10, Lesart L11). Wie bei der eigenen Schranke oben: Die
	// Anwendung sagt seither, dass die Gemeinschaft das Mehr einstellt; auf der
	// Website wählt niemand, und sie geht weiter vom qualifizierten Mehr aus.
	// Sie behält ihren geprüften Wortlaut bis Block 8, nur ohne den
	// Werkzeugsatz (Konzept Lesarten, Kriterium 15).
	// Ab der Fassung 2026-11-22 mit dem Satz, was dringlich ist (Laien VK-L-1), und dem Satz zum
	// Nein, den bis dahin nur die Anwendung trug (Fach F3-1, Laien VK2-L-2): der Eilweg wie dort.
	// Ab der Fassung 2026-11-24 die Ermächtigung im Voraus nur für einen säumigen Eigentümer (Fach VA-1),
	// auf beiden Seiten des Paars, sonst behielte die Website den alten Halbsatz. Die Website ohne die
	// zwei Sätze zu Streit und Erneuerung (`IM_VORAUS_NUR_ANWENDUNG`): Die sagt dort der Kasten darunter.
	[
		nachDieserFassung(PROZESS_BEGRUENDUNG),
		// Ab der Fassung 2026-11-26 die Erstreckung einer Frist des Gerichts (Fach F4-1 der Korrektur am Abzug
		// 2026-11-21), auf beiden Seiten.
		// Ab der Fassung 2026-12-15 (c3h) der Absatz ohne Bewirtschaftung hinter dem ersten Satz, wie in der Anwendung.
		begruendungAufDerWebsite(
			mitErstreckung(ersetzeGenau(ersetzeGenau(PROZESS_BEGRUENDUNG_VORHER, EILWEG_GESETZ, EILWEG_NEU), IM_VORAUS_VORHER, IM_VORAUS))
		)
	],
	// **Die luxuriöse Massnahme: der Wortlaut vor der Lesart** (Fassung
	// 2026-11-10, L12; Codeprüfung E1 Block B, Befund 1), wie bei L11: ohne die
	// Seite «Lesarten» und ohne den Werkzeugsatz. Die Sätze dieses Abschnitts bis
	// zur Ausschlussklage sind im Website-Abzug E4 geprüft (`quellen`,
	// `pruefung/berichte/2026-11-11-website-e4-*`); «auch der abwesenden» nach L-10.
	[
		HINWEIS_LUXURIOES,
		ersetzeGenau(
			HINWEIS_LUXURIOES_VORHER,
			'Dieses Werkzeug rechnet über alle Eigentümer, wer das erreicht, genügt beiden Lesarten.',
			'Diese Karte geht von der Zustimmung aller im Grundbuch eingetragenen Eigentümer aus, auch der ' +
				'abwesenden; wer sie hat, genügt beiden Lesarten.'
		)
	],
	// Der Hinweis zur Prozessführung (L11) ohne den Werkzeugsatz (Featureprüfung E1, B1).
	[
		// Der Schlüssel nach der Fassung 2026-11-14 (R5-F-3, «beiden Wahlen zum Mehr»).
		nachDieserFassung(PROZESS_HINWEIS),
		ersetzeGenau(
			PROZESS_HINWEIS_VORHER,
			'Dieses Werkzeug setzt das strengere Erfordernis an — wer es erreicht, genügt beiden Lesarten.',
			'Diese Karte geht vom strengeren Erfordernis aus; wer es erreicht, genügt beiden Lesarten.'
		)
	],
	// **Die Ermächtigung zur Ausschlussklage: der Wortlaut vor der Lesart**
	// (Fassung 2026-11-10, Lesart L9). Wie bei L11 und L12: Die Anwendung sagt
	// seither, dass die Gemeinschaft die Zählbasis einstellt; auf der Website
	// wählt niemand, und sie geht weiter von der Mehrheit aller Eigentümer ohne
	// den Beklagten aus. Die Vorfassung kommt hier nicht ohne den Werkzeugsatz
	// aus, deshalb nur «dieses Werkzeug» durch «diese Karte». Der Ersatz läuft
	// nicht durch die mechanischen Ersetzungen von `text()`; das Komma statt des
	// Gedankenstrichs steht deshalb hier, wie im Abzug der Fassung 2026-11-04
	// (Website-Abzug E4, 11.11.2026; Wächter `KEIN_GEDANKENSTRICH` unten).
	[
		AUSSCHLUSS_BEGRUENDUNG,
		ersetzeGenau(
			AUSSCHLUSS_BEGRUENDUNG_VORHER,
			'dieses Werkzeug folgt der strengeren Wortlaut-Lesart — ein',
			'diese Karte folgt der strengeren Wortlaut-Lesart, ein'
		)
	],
	// Derselbe Grund im Hinweis zur Zählbasis: Die Vorfassung sagt «Dieses
	// Werkzeug rechnet über alle»; die Website rechnet nichts, sie geht von der
	// strengeren Zahl aus (E4: «Diese Karte rechnet» stimmte so nicht).
	[
		W10,
		ersetzeGenau(
			HINWEIS_ZAEHLBASIS_VORHER,
			'Dieses Werkzeug rechnet über alle — wer',
			'Diese Karte geht von allen Eigentümern ohne den Beklagten aus; wer'
		)
	],
	// **Strengere Beschlussfähigkeit, «Gut zu wissen»** (Codeprüfung E4, M1): Der
	// Kasten der Website sagt seit E4 «ist es sicherer, sie einzuhalten» und
	// trennt die gültig eingeführte Klausel ab; der Hinweis darunter sagte
	// unbedingt «Halten Sie eine solche Klausel ein». Auf der Website derselbe Rat.
	[
		BESCHLUSSFAEHIGKEIT_NICHT_GEKLAERT,
		ersetzeGenau(
			BESCHLUSSFAEHIGKEIT_NICHT_GEKLAERT,
			'Halten Sie eine solche Klausel ein, solange sie nicht aufgehoben ist.',
			'Sicherer ist, eine solche Klausel einzuhalten, solange sie nicht aufgehoben ist.'
		)
	],
	// **Prozess gegen einen Eigentümer: auf der Website zählt die Leserin selbst**
	// (Website-Abzug E4, Laienprüfung L-11 bis L-13, Fachprüfung F-6, F-7). In der
	// Anwendung setzt die Leitung den Ausstand, und Votum zählt; hier muss der Satz
	// sagen, wer bleibt, was mit Vollmachten geschieht und dass über alle gezählt
	// wird (BGer 5A_721/2021 E. 3.3; BGE 134 III 481 E. 3.8; Rz. 150 ad Art. 712m).
	// Der Schlüssel nach der Fassung 2026-11-15, die den Schluss wie die Website
	// fasst (Entscheid 0047, 4). Der Wert ist der geprüfte der Website, seit
	// «Texte nach 0047» mit den Sätzen der Anwendung (`ANGEHOERIGE_BERATUNG`,
	// `VOLLMACHT_AN_IHN`: zwei Sätze, ohne Rz. 150 ad Art. 712m). Seit der Fassung 2026-12-01
	// trägt die Karte den Schritt zur eingetragenen Partnerin (Nr 47); die Website setzt ihn mit
	// den Sätzen der Anwendung (`PARTNER_WEBSITE`, ohne den Satz zu Votum, mit dem zu beiden Proben; seit 2026-12-13 gilt der Satz zum Eigentümer nur der ersten) hinter die
	// Probe zum Ausstand, und der
	// alte Rat «holen Sie in diesem Fall Rat ein» fällt.
	[
		nachDieserFassung(GEGEN_EIGENTUEMER),
		ersetzeGenau(
			GEGEN_EIGENTUEMER,
			'Setzen Sie sie für dieses ' +
				'Traktandum in den Ausstand. Einladen und vor der Abstimmung anhören müssen Sie den Eigentümer ' +
				'trotzdem; an der Beratung danach und an der Abstimmung nimmt er nicht teil (BGer 5A_198/2014 ' +
				'E. 5.3.4 und 5.4). Seine Angehörigen stimmen nur nicht mit.',
			'Einladen und vor der Abstimmung anhören müssen Sie den Eigentümer trotzdem; an der Beratung ' +
				'danach und an der Abstimmung nimmt er nicht teil (BGer 5A_198/2014 E. 5.3.4 und 5.4). ' +
				// Runde 2: ob die Angehörigen mitberaten, ist offen (R2-F-3); seit der Fassung
				// 2026-11-15 derselbe Satz in der Anwendung (`ANGEHOERIGE_BERATUNG`). Vollmacht
				// auch an ihn, Geschwister (R2-L-1 zu L-12); Zählung wie Nein (R2-L-4).
				`${ANGEHOERIGE_BERATUNG} ` +
				// Runde 3 (R3-F-2): Art. 68 nennt eingetragene Partner nicht, anders als Art. 21; seit der
				// Fassung 2026-12-01 sagen das die Sätze der Karte weiter unten (`PARTNER_WEBSITE`, Nr 47).
				'Geschwister und Lebenspartner ohne Ehe stimmen normal mit. ' +
				// Seit der Fassung 2026-11-15 derselbe Satz in der Anwendung, ohne Rz. 150 ad Art. 712m
				// (Fachprüfung «Texte nach 0047», Runde 2, R2-F-2); seit 2026-12-09 mit E. 3.8 und 3.9 (C2-F-1-2).
				// Codeprüfung c3b4, D-4: «trotzdem … auch ihre» hing hinter dem Rat der Einladung an nichts mehr.
				// Seit 2026-12-13 (c3c, Codeprüfung N4) ohne den Rat zur Partnerin; er steht in `PARTNER_WEBSITE`.
				`${VOLLMACHT_AN_IHN_WEBSITE} Bei den Wertquoten zählt trotz des Ausstands das Ganze, auch die Wertquoten des ` +
				'Eigentümers und seiner Angehörigen. Nötig ist mehr als die Hälfte aller Wertquoten (so beiläufig BGer 5A_721/2021 E. 3.3). ' +
				// L6 (Meldung vom 15.11.2026): «sicher» galt nur für den Ausstand und stand neben dem «sicher»
				// des Kastens, das die Hälfte aller verlangt; jetzt eingegrenzt und an den Kasten gebunden.
				'Was den Ausstand angeht, ist die Ermächtigung sicher, wenn die Ja-Stimmen auch dann reichen, wenn ' +
				'Sie den Eigentümer und seine Angehörigen wie Nein-Stimmen zählen: bei den Köpfen, soweit sie ' +
				'anwesend oder vertreten sind, bei den Wertquoten immer. ' +
				// Seit der Fassung 2026-12-01 dahinter der Block zur eingetragenen Partnerin, ihre Probe nach der zum
				// Ausstand; mitten in den Sätzen davor verlor «trotzdem … auch ihre» den Bezug (Codeprüfung K5 G6, R4 M1).
				`${PARTNER_WEBSITE} ` +
				'Wie die Köpfe sonst gezählt werden und was ' +
				'nach jeder Zählweise trägt, steht unter «Wortlaut und Rechtsprechung».'
		)
	],
	// **Was Votum mit einer hinterlegten Klausel tut, gehört nicht auf die
	// Website** (Fassung 2026-10-07, 29.09.2026). Die Leserin hat nichts
	// hinterlegt, und die Website wendet nichts an; derselbe Grund wie beim
	// Reglementshinweis weiter unten. Es bleibt, was für sie gilt.
	// Seit der Fassung 2026-11-04 (F4a, S3, Endfassung) ist der Schlüssel der
	// Hinweis jener Fassung (`AUSSCHLUSS_REGLEMENTSHINWEIS`). Die Website trägt
	// den Satz zum Gesetz ohne den Werkzeugsatz, den Übergang vor «Steht in
	// Ihrem Reglement …» und den sicheren Weg am Ende (alle drei in
	// `quorum-2026-11-04.ts`); der Rest bleibt der geprüfte Wortlaut der Website.
	// Schlüssel und Wert nach der Fassung 2026-11-15 (Punkt 10 an der Ausschlussklage, `KLAUSEL_AUSSCHLUSS`,
	// der den Übergang vor «Steht in Ihrem Reglement …» mit ersetzt).
	[
		nachDieserFassung(AUSSCHLUSS_REGLEMENTSHINWEIS),
		`${REGLEMENT_DARF_AENDERN_WEBSITE} Eine Abweichung von der ` +
			`gesetzlichen Zählweise muss zudem einstimmig beschlossen werden ${KLAUSEL_AUSSCHLUSS} ` +
			'Steht in Ihrem Reglement eine abweichende Bestimmung, klären Sie ihre ' +
			'Geltung vor der Versammlung. Sicher ist die Ermächtigung nur, wenn sie das Mehr nach ' +
			`Gesetz und nach dem Wortlaut des Reglements erreicht. ${EINFUEHRUNG_MIT_ZUSTIMMUNG_ALLER}`
	],
	[
		'Der Beklagte zählt bei den Köpfen nicht mit (ZGB Art. 649b Abs. 2). Verlangt eine ' +
			'hinterlegte Regel zusätzlich eine Mehrheit aller Wertquoten, lässt dieses Werkzeug seine ' +
			'Quote im Nenner, weil sich das Mehr nach Wertquoten am gesamten Stockwerkeigentum bemisst ' +
			'(Rz. 191 ad Art. 712m); ob die Quote des Beklagten dort mitzählt, sagt keine Stelle ' +
			'ausdrücklich. Ein Beschluss, der so angenommen ist, hat die Mehrheit auch ohne seine ' +
			'Quote. Verlangt sie die Mehrheit der anwesenden und vertretenen Wertquoten, rechnet dieses ' +
			'Werkzeug ohne seine Quote, weil er nicht mitstimmt.',
		'Der Beklagte zählt bei den Köpfen nicht mit (ZGB Art. 649b Abs. 2). Verlangt Ihr ' +
			'Reglement zusätzlich eine Mehrheit aller Wertquoten, bleibt seine Quote nach der ' +
			'allgemeinen Regel im Nenner: Das Mehr nach Wertquoten bemisst sich am gesamten ' +
			'Stockwerkeigentum (Rz. 191 ad Art. 712m). Ausdrücklich zum Beklagten sagen das weder das ' +
			'Gesetz noch der SVIT-Kommentar. Ein Beschluss, der die Mehrheit so erreicht, hat sie auch ' +
			'ohne seine Quote.'
	],
	// Der Gedankenstrich der App-Fassung wurde hier zum falschen Komma vor
	// «oder»; als Frage mit zwei Verben liest sie sich sauber.
	[
		'Ändert sich nur die Art der Benutzung, oder der Charakter der Liegenschaft?',
		'Ändert sich nur die Art der Benutzung oder kippt der Charakter der Liegenschaft?'
	],
	// Dieselbe Klasse wie «anwesend oder vertreten»: Die Vertretenen fehlten
	// im Gegensatzpaar, obwohl ihre Stimme über die Vollmacht mitzählt.
	[
		'Zustimmung sämtlicher im Grundbuch eingetragener Eigentümer, nicht nur der Anwesenden.',
		'Zustimmung sämtlicher im Grundbuch eingetragener Eigentümer, nicht nur der Anwesenden und Vertretenen.'
	],
	// Der Nachklapp «— im Unterschied zur blossen Erhaltung eine Stufe darüber»
	// holpert als Komma-Anschluss; als Doppelpunkt-Schluss trägt er.
	[
		'Massgebend ist der Nutzen der <strong>Gemeinschaft</strong>, nicht der einzelner Eigentümer. ' +
			'Fassadenisolation, Heizungsersatz mit Systemwechsel, Photovoltaik, der nachträgliche ' +
			'Einbau eines Lifts. Hierher gehört auch, was das Haus erst gebrauchstauglicher macht, ' +
			'als es je war, im Unterschied zur blossen Erhaltung eine Stufe darüber.',
		'Massgebend ist der Nutzen der <strong>Gemeinschaft</strong>, nicht der einzelner Eigentümer. ' +
			'Fassadenisolation, Heizungsersatz mit Systemwechsel, Photovoltaik, der nachträgliche ' +
			'Einbau eines Lifts. Hierher gehört auch, was das Haus erst gebrauchstauglicher macht, ' +
			'als es je war: eine Stufe über der blossen Erhaltung.'
	],
	// Der Einschub «— ein Lift, … Balkon —» wird ohne Gedankenstriche zum
	// Kommasalat (fünf Kommas in einem Satz). Die Beispiele werden zum Subjekt,
	// der Satz kommt ohne Einschub aus.
	[HILFE_F1_1_SCHLUESSEL, HILFE_F1_1_WEBSITE],
	// Ab der Fassung 2026-12-19 (Schritt 7, C) mit dem Abbruch dahinter. Die Hilfe wird dann geteilt
	// (`geteilteHilfe`): Der Anfang ist die bisherige Hilfe und trifft den Eintrag davor, der Rest ist der
	// Abbruch; das Ganze trifft diesen Eintrag, und beide Teile ergeben zusammen das Ganze.
	[`${HILFE_F1_1_SCHLUESSEL} ${ABBRUCH}`, `${HILFE_F1_1_WEBSITE} ${ABBRUCH}`],
	// Laiensicht (Auftraggeber, 15.08.2026): Auf der Website steckt die Zählanweisung
	// im Zahlenbeispiel und im Wortlaut-Kasten der Karte; der zweite Satz der
	// E2-Formel doppelte sie und überlud den Einstieg. Die App behält die
	// volle Formel, dort gibt es die beiden Bausteine nicht.
	[
		'Mehrheit der anwesenden und vertretenen Köpfe und zugleich mehr als die Hälfte aller ' +
			'Wertquoten (bei einem Nenner von 1000 also mindestens 501). Die Köpfe zählen nach den ' +
			'Anwesenden und Vertretenen, die Wertquoten nach dem gesamten Bestand, auch die Quoten ' +
			'der Abwesenden zählen mit.',
		'Mehrheit der anwesenden und vertretenen Köpfe und zugleich mehr als die Hälfte aller ' +
			'Wertquoten (bei einem Nenner von 1000 also mindestens 501).'
	]
]);

/**
 * Welche Schlüssel aus `UMFORMULIERUNGEN` tatsächlich gegriffen haben.
 *
 * **Warum das nachgehalten wird** (Code-Review 23.09.2026): Die Schlüssel sind
 * Wortlaute, nicht Kennungen. Wer den Text im Regelwerk umformuliert, verliert
 * die Umformulierung still: Der Export läuft fehlerfrei durch, und auf der
 * Website steht wieder die Fassung, die der Eintrag seit dem 15.08.2026
 * behebt. Der Kommentar bei `VERWEISE` nennt genau diese Falle, seit dem
 * 23.09.2026; bis zu diesem Wächter hatte sie niemand geschlossen.
 *
 * Der nächste Block ändert den Text der Weiche `f5-1`, und das ist der erste
 * Schlüssel dieser Tabelle. Der Wächter gehört deshalb jetzt hierher und nicht
 * dann.
 */
const GEGRIFFEN = new Set();

/**
 * **Die Hilfe an «f3-1-selbst» bleibt der Website fern** (Fassung 2026-11-05,
 * Lesart L6; Fachprüfung Runde 2, R2-E-1). Sie sagt, welche Antwort je nach
 * Einstellung der Gemeinschaft zu wählen ist, und auf der Website stellt
 * niemand ein. Wie Begründung und «Zum Streit» oben behält die Website den
 * Stand der Vorfassung, und dort trug die Antwort keine Hilfe. Eine eigene
 * Fassung für die Website wäre ein neuer Aussentext mit eigener Prüfung.
 */
function websiteHilfe(a) {
	if (a.id === 'f3-1-selbst' && a.hilfe === SCHRANKE_SELBST_HILFE) return undefined;
	return text(a.hilfe);
}

/** Website-Ton: keine Gedankenstriche, Markdown-Fett als HTML. */
function text(s) {
	if (s === undefined || s === null) return s;
	const mechanisch = s
		// Schliessender Gedankenstrich mit folgendem Komma («… Balkon —, ist …»):
		// Das Komma gehört zum Satz, der Strich fällt weg. Ohne diese Regel
		// entstünde «,,».
		.replaceAll(' —, ', ', ')
		.replaceAll(' — ', ', ')
		.replaceAll('—', ',')
		// Auch am Satzanfang und als Hauptwort («der Anwesenden oder
		// Vertretenen», Einsprache 2026-10-20); die Grundform «anwesend oder
		// vertreten» bleibt, sie beschreibt eine einzelne Person.
		.replace(/\b([Aa]nwesenden?) oder ([Vv]ertretenen?)\b/g, '$1 und $2')
		// Dieselbe Klasse in der Erklärung der Kopfzählung: Auch dort zählen
		// die Vertretenen mit, nicht nur die Anwesenden.
		.replaceAll('Köpfe zählen nach den Anwesenden,', 'Köpfe zählen nach den Anwesenden und Vertretenen,')
		.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
	const ersatz = UMFORMULIERUNGEN.get(mechanisch);
	if (ersatz !== undefined) GEGRIFFEN.add(mechanisch);
	// **«das das», «die die» als Relativsatz** (Lesarten Block 8): grammatisch
	// richtig, aber der Inhaltswächter der Website meldet die Dopplung als halb
	// angewandte Ersetzung, und mit «welches» liest es sich leichter; wie oben
	// bei «Fläche, welche die anderen». Nach der Umformulierung, damit ihre
	// Schlüssel den Wortlaut des Regelwerks behalten.
	// Ab 2026-12-13 (c3c): der Satz zur Kopfstimme je Einheit nennt in der Anwendung die Einstellung der Gemeinschaft,
	// auf der Website das Reglement (Fachfrage C3C-F-1-3). Nach der Umformulierung, damit ihre Schlüssel den Wortlaut des
	// Regelwerks behalten.
	return (ersatz ?? mechanisch)
		.replaceAll(', das das ', ', welches das ')
		.replaceAll(', die die ', ', welche die ')
		.replaceAll(JE_EINHEIT, JE_EINHEIT_WEBSITE)
		// Ab 2026-12-16 (Block B K6, Entscheid 0087): am qualifizierten Mehr und in der allgemeinen Erklärung.
		.replaceAll(JE_EINHEIT_QUALIFIZIERT, JE_EINHEIT_QUALIFIZIERT_WEBSITE)
		// Ab 2026-12-18: an Art. 647d Abs. 1 und den Karten zu Art. 712g Abs. 3.
		.replaceAll(JE_EINHEIT_OHNE_WEG, JE_EINHEIT_OHNE_WEG_WEBSITE)
		.replaceAll(JE_EINHEIT_ALLGEMEIN, JE_EINHEIT_ALLGEMEIN_WEBSITE);
}


/**
 * Anfang und Rest einer langen Frage-Hilfe für die Website (26.09.2026).
 *
 * **Die Teile müssen zusammen genau das Ganze ergeben**, nach `text()`. Sonst
 * griffe eine Umwandlung über die Naht hinweg, und das bekannteste Beispiel
 * steht oben: `UMFORMULIERUNGEN` ist auf den ganzen Wortlaut geschlüsselt und
 * trifft einen Teil nie. `hilfe` bekäme dann die Umformulierung, Anfang und
 * Rest nicht, und die Website zeigte still die alte Fassung (Codeprüfung
 * 26.09.2026). Also abbrechen statt ausliefern.
 */
function geteilteHilfe(f) {
	if (!f.hilfe) return { hilfeAnfang: null, hilfeMehr: null };
	const teile = teileHilfe(f.hilfe);
	if (teile.mehr === null) return { hilfeAnfang: text(f.hilfe), hilfeMehr: null };
	const anfang = text(teile.anfang);
	const mehr = text(teile.mehr);
	if (`${anfang} ${mehr}` !== text(f.hilfe)) {
		throw new Error(
			`Die geteilte Hilfe zu ${f.id} ergibt nach der Umwandlung nicht das Ganze. ` +
				'Greift eine Umformulierung auf diese Hilfe, gehört sie in die Fassung selbst.'
		);
	}
	return { hilfeAnfang: anfang, hilfeMehr: mehr };
}

/** Wirft, wenn ein Schlüssel im ganzen Abzug nicht ein einziges Mal passte. */
function pruefeUmformulierungen() {
	const blind = [...UMFORMULIERUNGEN.keys()].filter((k) => !GEGRIFFEN.has(k));
	if (blind.length === 0) return;
	throw new Error(
		`${blind.length} Umformulierung(en) haben im ganzen Abzug nicht gegriffen:\n` +
			blind.map((k) => `  «${k}»`).join('\n') +
			'\nDer Schlüssel ist ein Wortlaut. Entweder ist der Text im Regelwerk ' +
			'umformuliert worden, dann gehört der Schlüssel nachgezogen, oder der ' +
			'Eintrag ist überholt und gehört entfernt.'
	);
}

/**
 * Verweise, die **nur** auf der Website stehen.
 *
 * **Warum nicht im Regelwerk** (23.09.2026): Dieselben Felder haben zwei
 * Verbraucher. Die Website setzt die Karten per `innerHTML` zusammen und
 * rendert HTML; Votum gibt denselben Text als gewöhnliche Svelte-Interpolation
 * aus (`Ergebniskarte.svelte`, `{karte.empfehlung}`) und zeigt ein `<a>`-Tag
 * deshalb wörtlich. Eine Sitzungsleitung läse den Tag mitten im Satz, in dem
 * Moment, in dem sie am wenigsten Zeit hat, ihn zu deuten.
 *
 * **Und an der Kennung statt am Wortlaut**, anders als `UMFORMULIERUNGEN`: Ein
 * Eintrag, der auf den ganzen Empfehlungstext passen muss, fällt bei der
 * nächsten Umformulierung still aus, ohne dass jemand etwas merkt. Fehlt die
 * Karte dagegen, bleibt der Text einfach ohne Verweis.
 */
const VERWEISE = new Map([
	[
		'k-grenzfall-nutzung',
		{
			// Der Verweis gehört an den Satz, der von Anfechtung handelt. Das ist
			// seit der Fassung 2026-09-24 der erste Hinweis, nicht mehr die
			// Empfehlung: Sie endet mit «Im Zweifel als Zweckänderung behandeln».
			anker: 'Monatsfrist',
			html: ' <a href="/ratgeber/#faq-anfechtung">Wie und bis wann Sie anfechten</a>'
		}
	]
]);

/**
 * Hängt den Verweis an den Hinweis, der seinen Anker trägt.
 *
 * **Und bricht ab, wenn er ihn nicht findet.** Ein stilles Weglassen wäre
 * dieselbe Falle wie ein Wortlautschlüssel in `UMFORMULIERUNGEN`: Wer den Text
 * umformuliert, verlöre den Verweis, ohne dass jemand etwas merkt. Der Export
 * läuft im Bauweg, ein Abbruch fällt also sofort auf.
 */
function mitVerweisen(id, hinweise) {
	const verweis = VERWEISE.get(id);
	if (!verweis) return hinweise;
	const treffer = hinweise.findIndex((h) => h.includes(verweis.anker));
	if (treffer < 0) {
		throw new Error(
			`Der Verweis für «${id}» sucht einen Hinweis mit «${verweis.anker}» und findet keinen. ` +
				'Entweder ist der Text umformuliert worden, dann gehört der Anker nachgezogen, ' +
				'oder der Verweis gehört entfernt.'
		);
	}
	return hinweise.map((h, i) => (i === treffer ? h + verweis.html : h));
}

/**
 * **Ein Hinweis wird auf der Website zu mehreren** (Meldung vom 15.11.2026,
 * F5 und L10; Produktentscheid 15.11.2026, Entscheid 0048, Antwort 11). Der
 * Hinweis an der Wahl mit erweiterten Kompetenzen war ein Absatz von gut 300
 * Wörtern, die Handlung stand in der Mitte. Auf der Website steht sie zuerst,
 * der Weg ohne Bewirtschaftung und der Lehrstreit je für sich, die Erweiterung
 * selbst am Schluss. Die Karte nennt eine Wahl mit nur einfachem Mehr weiter
 * abgelehnt; der Lehrstreit nennt die Gesetzesstütze des Kommentars (F5).
 *
 * **Warum ein eigener Schritt und nicht `UMFORMULIERUNGEN`:** `text()` läuft
 * über jedes Feld und gibt je Wortlaut einen Wortlaut zurück; Begründung,
 * Formel und Hilfe tragen nur einen. Einzig die Hinweise sind eine Liste, also
 * gehört das Aufteilen dorthin, neben `mitVerweisen`, und wie dort an der
 * Kennung der Karte. Geschlüsselt ist der Website-Wortlaut, den die
 * Umformulierung davor erzeugt; steht er nicht genau einmal unter den Hinweisen
 * der Karte, bricht der Export ab.
 *
 * **Aus `REST` der Fassung 2026-11-13 geschnitten, nicht abgeschrieben**
 * (bis zur Fassung 2026-11-16 hier, seither in der Fassung, `WAHL_STUECKE`),
 * und die Stücke müssen `REST` lückenlos ergeben, bis auf den Satz «Diese
 * Karte verlangt deshalb das qualifizierte Mehr.», den auf der Website der neue
 * erste Satz trägt. Neu sind nur «verlangt diese Karte für die Wahl», der Satz
 * zum Wortlaut von Art. 647b Abs. 1 und der Halbsatz zu Rz. 112 ad Art. 712a,
 * seit Runde 2 der Prüfung (R1, R2) dazu der Satz zum einfachen Mehr, der zum
 * Vorsitz und der Hinweis zur Offerte; die Karte trägt damit fünf Hinweise.
 *
 * **Seit der Fassung 2026-11-17** schneidet die Fassung die Stücke selbst
 * (`WAHL_STUECKE`) und stellt sie in der Anwendung schon in die Reihenfolge der
 * Website, in einem Hinweis (L10: `hinweisErsatz` tauscht unter «einfach» einen
 * Hinweis gegen genau einen). Die Stütze (Rz. 112), der Vorsitz und die Offerte
 * stehen darin mit Punkt statt Strichpunkt (`check:texte`), Vorsitz und Offerte
 * nach der Laienprüfung der Fassung mit mehr als auf der Website (M3, M4), die
 * Anfechtung mit einem Verweis auf den Lehrstreit (R2-M1). An diesen Stellen
 * und an «Diese Karte folgt …» setzt der Export den geprüften Website-Wortlaut
 * ein.
 */
const {
	was: WAHL_WAS,
	vollmachten: WAHL_VOLLMACHTEN,
	anfechtung: WAHL_ANFECHTUNG,
	nur712s: WAHL_NUR_712S,
	ohne: WAHL_OHNE_BEWIRTSCHAFTUNG,
	kommentar: WAHL_KOMMENTAR
} = WAHL_STUECKE;
// Lückenlos geprüft wird in der Fassung, gegen `REST` der Vorfassung; hängt der Hinweis an `rw`
// nicht mehr an diesen Stücken, greift der Schlüssel der Umformulierung oben nicht und
// `pruefeUmformulierungen` bricht ab.

const AUFTEILUNGEN = new Map([
	[
		'k-bewirtschaftung-waehlen-erweitert',
		{
			// Der Wert der Umformulierung zu `WAHL_HINWEIS_NACH_GESETZ` oben.
			alt: `${WAHL_ERSTER_SATZ_WEBSITE} ${WAHL_REST}`,
			neu: [
				// Was gilt und was Sie tun.
				[
					ersetzeGenau(
						WAHL_WAS,
						'verlangt Art. 647b Abs. 1 ZGB nach seinem Wortlaut auch für die Wahl',
						'verlangt diese Karte für die Wahl'
					),
					ersetzeGenau(
						// Runde 2, R1 (Laien 1): was «nur das einfache Mehr» hier heisst.
						ersetzeGenau(
							WAHL_VOLLMACHTEN,
							'Erreicht die Wahl nur das einfache Mehr, ist der Antrag nach dieser Karte abgelehnt;',
							'Stimmt zwar die Mehrheit der Eigentümer zu, halten die Zustimmenden aber nicht mehr als die ' +
								'Hälfte aller Wertquoten (nur das einfache Mehr), ist der Antrag nach dieser Karte abgelehnt;'
						),
						// Runde 2, R1 (Fach A3), Stelle und Wortlaut nach Runde 3, S1: der Vorsitz, wenn die
						// bisherige Verwaltung leitet, direkt nach den Vollmachten, auch ohne Ankündigung in der
						// Einladung (Runde 4, U1: «der Vorsitzwechsel»). Die Anwendung trägt ihn seit der Fassung
						// 2026-11-17 an derselben Stelle in drei Sätzen (`VORSITZ_WAHL`).
						VORSITZ_WAHL,
						'Leitet die bisherige Verwaltung die ' +
							'Versammlung, lassen Sie für diese Wahl eine Eigentümerin oder einen Eigentümer den Vorsitz ' +
							'übernehmen; das beschliesst die Versammlung mit einfachem Mehr, sofern Ihr Reglement nichts ' +
							// Runde 4, U1: «der Vorsitzwechsel» statt «der Antrag», damit der Bezug klar ist.
							'anderes vorsieht, auch wenn der Vorsitzwechsel nicht in der Einladung stand; sicherer ist, ihn ' +
							'anzukündigen (ZGB Art. 712n Abs. 1; SVIT-Kommentar Rz. 75 und 76a ad Art. 712n).'
					),
					// Der Verweis auf den Lehrstreit weiter unten gilt nur in der Anwendung: Auf der Website
					// steht der Lehrstreit in einem eigenen Punkt (Laienprüfung der Fassung, Runde 2, R2-M1).
					ersetzeGenau(WAHL_ANFECHTUNG, ANFECHTUNG_VERWEIS, '')
				].join(' '),
				// Runde 2, R2 (Laien 3): Befugnisse nur in der Offerte. Der geprüfte Website-Wortlaut; die
				// Anwendung sagt seit der Fassung 2026-11-17 dazu, was «Offerte» heisst und was gilt, wenn
				// die Befugnisse später dazukommen (`WAHL_STUECKE.streichen`, Laienprüfung M3). Ab der Fassung
				// 2026-11-25 ohne den laufenden Vertrag (`OFFERTE_WEBSITE`, Laien L4-3).
				OFFERTE_WEBSITE,
				// Wenn die Gemeinschaft ohne Bewirtschaftung ist.
				WAHL_OHNE_BEWIRTSCHAFTUNG,
				// Warum, und die Gegenmeinung (F5: Rz. 112 ad Art. 712a).
				[
					'Die Karte folgt dem Wortlaut von Art. 647b Abs. 1 ZGB, der die Wahl einer solchen Bewirtschaftung ' +
						'ausdrücklich nennt.',
					// Seit der Fassung 2026-11-17 trägt die Anwendung die Stütze als eigenen Satz (`STUETZE_RZ112`).
					ersetzeGenau(
						WAHL_KOMMENTAR,
						`(Rz. 46 ad Art. 712q). ${STUETZE_RZ112}`,
						'(Rz. 46 ad Art. 712q); er hält die Bestimmungen über den Verwalter für massgebend, die kein ' +
							'qualifiziertes Mehr nennen (Rz. 112 ad Art. 712a).'
					),
					WAHL_NUR_712S
				].join(' '),
				// Die Erweiterung selbst, unverändert.
				WAHL_ERSTER_SATZ_WEBSITE
			]
		}
	]
]);

/** Setzt an die Stelle des einen Hinweises die Teile; bricht ab, wenn er nicht genau einmal dasteht. */
function mitAufteilung(id, hinweise) {
	const aufteilung = AUFTEILUNGEN.get(id);
	if (!aufteilung) return hinweise;
	const treffer = hinweise.filter((h) => h === aufteilung.alt).length;
	if (treffer !== 1) {
		throw new Error(
			`Die Aufteilung für «${id}» sucht ihren Hinweis und findet ihn ${treffer}-mal statt einmal. Entweder ist ` +
				'der Text umformuliert worden, dann gehört der Schlüssel nachgezogen, oder die Aufteilung gehört entfernt.'
		);
	}
	return hinweise.flatMap((h) => (h === aufteilung.alt ? aufteilung.neu : [h]));
}

/**
 * Wo Website-Leser Begründungsakt und alte Protokolle bekommen (Block c2, NR133-L-10): der Absatz der Anwendung
 * (`HERKUNFT_FINDEN`), hinter dem ersten Satz das Einsichtsrecht (Fachfrage C2-F-8-1). Nie «ohne Interessennachweis»:
 * Für die Belege braucht es nach ZGB Art. 970 Abs. 1 ein glaubhaftes Interesse.
 */
const HERKUNFT_ERSTER = 'Begründungsakt, Reglement und alte Protokolle hat oft die Bewirtschaftung, nach einem Wechsel auch die frühere.';
if (!HERKUNFT_FINDEN.startsWith(`${HERKUNFT_ERSTER} `)) throw new Error('HERKUNFT_FINDEN beginnt anders.');
const HERKUNFT_WEBSITE =
	// Ab 2026-12-11 (c3b3; Fach C3B3-R1-F-5): «bei der Bewirtschaftung», ein Einsichtsrecht bei der früheren ist nicht im
	// Bestand; derselbe Satz wie in der Anwendung (`HERKUNFT_FINDEN_EINSICHT`).
	`${HERKUNFT_ERSTER} Als Eigentümer dürfen Sie die Protokolle bei der Bewirtschaftung einsehen (SVIT-Kommentar ` +
	`Rz. 126b ad Art. 712n). Ohne Bewirtschaftung bewahrt sie auf, wer den Vorsitz führte (ZGB Art. 712n Abs. 2).` +
	HERKUNFT_FINDEN.slice(HERKUNFT_ERSTER.length);
/**
 * Wo eine abweichende Regel eingeführt sein muss, wie man es prüft, was offen
 * ist und wie anficht, wer nicht zugestimmt hat. `zwischen` steht direkt hinter
 * «ist offen, ob sie trotzdem gilt», wo eine Karte dazu einen eigenen Satz hat
 * (Prüfrunde 7, R7-F-6: hinter der Anfechtung zeigte «in diesem Fall» auf sie).
 */
const EINFUEHRUNG = (zwischen = '', nachFrist = '') =>
	'Eine abweichende Regel muss von allen Eigentümern beschlossen worden sein, auch von den ' +
	'abwesenden, oder schon im Begründungsakt stehen, der Urkunde, mit der das Stockwerkeigentum ' +
	'errichtet wurde. Prüfen Sie vor der Versammlung, wie Ihre Regel zustande kam, etwa im ' +
	'Begründungsakt oder im Protokoll von damals. ' +
	// Ab (c2), wie `HERKUNFT_FINDEN` der Anwendung (NR133-L-10; Fachfrage C2-F-8-1: das Einsichtsrecht ins Protokoll,
	// Rz. 126b ad Art. 712n, und wer es ohne Bewirtschaftung aufbewahrt, Art. 712n Abs. 2).
	`${HERKUNFT_WEBSITE} ` +
	// Laien C2-L-9: Hinter dem Einschub verlor «mit weniger Stimmen» den Bezug auf «von allen Eigentümern».
	'Wurde die Regel nicht von allen Eigentümern beschlossen und steht sie nicht im Begründungsakt, ist offen, ob sie ' +
	'trotzdem gilt. ' +
	(zwischen ? `${zwischen} ` : '') +
	EINFUEHRUNG_ANFECHTEN(nachFrist);
/**
 * Wie die Einführung angefochten wird, der Schluss von `EINFUEHRUNG`; eigens, seit die Zweckbestimmung ihn ohne
 * den Satz davor trägt (Nr 133, Fachprüfung NR133-F-1: Dort fehlte er).
 */
const EINFUEHRUNG_ANFECHTEN = (nachFrist = '') =>
	// Prüfrunde 6 (R6-F-3, R6-L-9): «offen» lädt sonst zum Abwarten ein, und die
	// Monatsfrist ist eine Verwirkungsfrist (Rz. 207, 230 ad Art. 712m). Prüfrunde 7
	// (R7-L-1, R7-F-7): Sie läuft ab Kenntnis des Beschlusses, nicht des Mangels.
	'Haben Sie der Einführung nicht zugestimmt und wollen Sie die Regel nicht gelten lassen, fechten Sie ' +
	'den Beschluss an, mit dem sie eingeführt wurde: beim Gericht, in der Regel zuerst mit einem Gesuch ' +
	// Prüfrunde 8: Fristbeginn auch für Vertretene (R8-F-4), «Mangel» nicht als
	// Baumangel lesbar (R8-L-5), Erwerb nach der Einführung (R8-F-3, R8-L-2, Rz. 223b
	// ad Art. 712m), und nach Ablauf bleibt die Geltung offen (R8-F-2).
	'an die Schlichtungsbehörde. Ein Schreiben an die Verwaltung genügt nicht. Die Frist beträgt einen ' +
	'Monat: als Anwesender oder Vertretener ab der Versammlung, als Abwesender ohne Vertretung in der ' +
	'Regel ab Erhalt des Protokolls. Wann Sie bemerken, dass die Regel mit zu wenigen Stimmen eingeführt ' +
	'wurde, zählt nicht. Haben Sie erst nach der Einführung erworben, etwa gekauft oder geerbt, können Sie ' +
	'nur anfechten, wenn Ihre Vorgängerin nicht zugestimmt hat und die Monatsfrist noch eingehalten werden ' +
	'kann; das ist selten möglich. Liegt die Einführung länger zurück, ist die Frist deshalb in der Regel ' +
	`abgelaufen; ob die Regel dann gilt, ist nicht geklärt${nachFrist ? `, ${nachFrist}` : ''} (${LINK_ANFECHTUNG}).`;
/**
 * Der Weg, der nach jeder Lesart trägt, und was zu tun ist, wenn nur ein Mehr
 * erreicht ist.
 *
 * **Zwei Fälle, nicht einer** (Fachprüfung Runde 3, B1): Verfehlt der
 * Beschluss eine wirksam eingeführte strengere Regel, ist der Antrag
 * abgelehnt, wie Votum es sagt; nur bei einer milderen Regel wird nach der
 * Frist ausgeführt. Am Ausweg darf ein Reglement nicht erhöhen, dort steht nur
 * der zweite Fall.
 */
const SICHER = (mitStrengerer, notwendig = false) =>
	'Was das Mehr angeht, ist ein Beschluss sicher, der es nach Gesetz und nach Ihrem Reglement ' +
	'erreicht. ' +
	(mitStrengerer
		? 'Verfehlt er eine wirksam eingeführte strengere Regel Ihres Reglements, ist der Antrag ' +
			'abgelehnt; halten Sie im Protokoll fest, ob er das Gesetz erreicht hätte. '
		: '') +
	// Block b2b (Fachprüfung B2A-R1-F-2): An der notwendigen Massnahme ist das Eilige meist nur ein Teil (Rz. 104 ad
	// Art. 712a); wie der Zwischenteil seit 2026-12-04 nur, was den drohenden Schaden abwendet, nicht den ganzen
	// Beschluss. An den übrigen Karten geht es um keine Bauarbeit, dort genügt «wenn die Sache nicht dringlich ist».
	(notwendig
		? // Endet wie `STRENGER_UNKLAR_NOTWENDIG` auf die Form, hinter die `mitWartezeit` die Wartezeit setzt.
			'Erreicht er nur das mildere Mehr Ihres Reglements, lassen Sie bis zum Ablauf der Anfechtungsfrist nur ' +
			'ausführen, was einen drohenden Schaden abwendet. Den Rest führen Sie erst nach Ablauf der ' +
			'Anfechtungsfrist von einem Monat aus; '
		: 'Erreicht er nur das mildere Mehr Ihres Reglements, führen Sie ihn, wenn die Sache nicht ' +
			'dringlich ist, erst nach Ablauf der Anfechtungsfrist von einem Monat aus; ') +
	`${FRISTBEGINN}. ` +
	// Prüfrunde 6 (R6-F-4): Hat ein Abwesender das Protokoll der Einführung nie
	// erhalten, läuft deren Frist noch (Rz. 230 ad Art. 712m). Prüfrunde 7 (R7-L-8):
	// ohne «kürzlich», das niemand messen kann.
	// Prüfrunde 8 (R8-F-1, R8-L-1): Die Frist beträgt einen Monat; «eine der letzten
	// Versammlungen» lag meist ein Jahr zurück (Rz. 230, 231 ad Art. 712m).
	// Prüfrunde 9 (R9-F-3, R9-L-4): Wortlaut der Fachprüfung.
	'Läuft die Frist für die Anfechtung der Regel selbst noch, etwa weil sie an derselben Versammlung ' +
	'eingeführt wurde oder ein Abwesender ohne Vertretung das Protokoll der Einführung vor weniger als ' +
	'einem Monat oder nachweislich nie erhalten hat, warten Sie auch diese ab. Lässt sich die Zustellung ' +
	'nicht belegen, stellen Sie das Protokoll rasch und nachweisbar zu, etwa eingeschrieben. ' +
	// b2b (Laienprüfung B2B-R1-L-4, Fachprüfung R1-F-3): an wen, wie die Anwendung, und die Frist je Person
	// (Rz. 223a, 230a ad Art. 712m; Rz. 45 ad Art. 712o).
	'Es geht an den heutigen Eigentümer der Einheit, an jeden, wenn sie mehreren gehört, und an einen Nutzniesser ' +
	// Runde 2 (Laien B2B-R2-L-4, Fach R2-F-5, F-4): wie die Anwendung auch, wenn unbekannt ist, wer fehlte, und das
	// nicht abgeholte Einschreiben mit belegtem Tag (ZPO Art. 138 Abs. 3 Bst. a greift beim unangekündigten nicht).
	'oder Wohnberechtigten. Wissen Sie nicht, wer damals fehlte, stellen Sie es allen heutigen Eigentümern, ' +
	// Runde 3 (Laien B2B-R3-L-2): ausgeschrieben, sonst las man «allen Eigentümern».
	'Nutzniessern und Wohnberechtigten zu. Holt jemand ein ' +
	'Einschreiben nicht ab, stellen Sie es noch einmal so zu, dass der Tag belegt ist, etwa gegen Quittung. Diese ' +
	'Frist endet einen Monat nach dem letzten Erhalt.';
/** Wo das Gesetz die Zustimmung aller verlangt. */
const ALLE = 'Sicher ist ein Beschluss, dem alle Eigentümer zustimmen, auch die abwesenden.';
/** Erhebliche Einschränkung des Sonderrechts (Rz. 79 ad Art. 712a; BGer 5A_352/2012 E. 4.3.2). */
const SONDERRECHT =
	'Wird jemandem die Nutzung seiner Wohnung erheblich eingeschränkt, braucht es seine Zustimmung, ' +
	'nach dem führenden Kommentar und neuerer Rechtsprechung die aller; sicher ist dann nur ein ' +
	'Beschluss, dem alle Eigentümer zustimmen, auch die abwesenden.';
/**
 * Der häufige Fall alter Reglemente (Fachprüfung A4, R4-F-4).
 *
 * **Seit dem Website-Abzug E4 (11.11.2026) wie die Karte** (Fachprüfung E2,
 * F-7): Bis dahin stand hier «halten Sie sie ein, solange sie nicht aufgehoben
 * ist», als gälte die Regel sicher; ob sie gilt, ist offen (BGE 143 III 537
 * E. 4.2.4 gegen Rz. 130 ad Art. 712a). Vor der Versammlung der sicherere Weg
 * wie die Wahl beim Hinterlegen (`FOLGE_DER_WAHL_UNKLAR`), im Saal das Gesetz
 * mit Einwand im Protokoll und Vollzug nach der Frist wie `einwandImSaal`.
 *
 * Steht als `zwischen` in `EINFUEHRUNG`, direkt hinter «ist offen, ob sie
 * trotzdem gilt»; weiter hinten hörte die Leitung vorher auf zu lesen
 * (Laienprüfung E4, L-4). «Zusätzlich zum Gesetz» (L-5), der Grund für die
 * Saalregel (L-6), ein Vollzugssatz für beide Wege (Fachprüfung E4, F-3), die
 * Ablehnung hebt das Gericht nur auf (F-4; Rz. 234, 235 ad Art. 712m).
 * `ohneEinstimmigkeit`: Die Karte hat oben schon gesagt, dass dort bei einer
 * Regel mit der Zustimmung aller in der Regel das Gesetz gilt; der Aufschub
 * des Vollzugs gilt auch dann, wie in Votum (`einstimmigkeitImSaalSatz` mit
 * `EINWAND_VOLLZUG`; Fachprüfung E4 Runde 2, R2-F-2).
 */
const strengerUnklar = (ohneEinstimmigkeit, alsAbsatz = true) =>
	`Ist offen, ob eine strengere Regel gilt${ohneEinstimmigkeit ? ', die nicht die Zustimmung aller verlangt' : ''}, ` +
	'ist es sicherer, sie zusätzlich zum Gesetz einzuhalten. ' +
	'Angenommen ist ein Antrag dann nur, wenn er beides erreicht. Verfehlt er die Regel, wird nichts ' +
	'ausgeführt, was sich später als ungültig erweisen könnte. Wer meint, die Regel gelte nicht, kann ' +
	'die Ablehnung innert eines Monats anfechten; das Gericht hebt sie dann nur auf, angenommen ist der ' +
	'Antrag erst mit einem neuen Beschluss. Entscheiden Sie vor der Versammlung, nach welchem Mehr Sie ' +
	'zählen, sagen Sie es am besten schon in der Einladung an, spätestens vor der Abstimmung, und halten ' +
	'Sie im Protokoll fest, ob der Antrag das Gesetz erreicht hätte. Wird eine solche Regel erst an der ' +
	'Versammlung eingewendet und steht dort nicht fest, dass sie wirksam eingeführt wurde, zählen Sie ' +
	'nach dem Gesetz, denn im Saal lässt sich das meist nicht mehr prüfen. Halten Sie den Einwand im ' +
	'Protokoll fest. Verfehlt ein nach dem Gesetz angenommener Antrag eine solche Regel, ob im Saal ' +
	'eingewendet oder von Ihnen vorher so entschieden, führen Sie ihn, wenn die Sache nicht dringlich ist, ' +
	'erst nach Ablauf der Anfechtungsfrist aus.' +
	(ohneEinstimmigkeit
		? ' Das gilt auch, wenn Sie bei einer Regel, welche die Zustimmung aller verlangt, nach dem Gesetz ' +
			'zählen und nicht alle zugestimmt haben.'
		: '') +
	// Eigener Absatz mit fettem Anfang (Laienprüfung K5 G6, R2-L-3): Mitten im Kasten fand man den Weg nur, wer
	// weiterlas. Die Website setzt den Kasten als HTML (`QuorumFinder.astro`), wie die Links darin.
	// An `k-bewirtschaftung-erweitert` ohne Absätze, nur mit dem fetten Anfang: Dort grenzt «Das Folgende gilt
	// nur für eine Regel, die diese Erweiterung eigens nennt …» den ganzen Kasten ein, und Absätze liessen den
	// Rest als allgemein lesen (Laienprüfung K5 G6, R4-L-3).
	(alsAbsatz ? `<br><br>${UNKLAR_BEENDEN()}<br><br>` : ` ${UNKLAR_BEENDEN()}`);
/** `EINFUEHRUNG` setzt nach dem Zwischenteil ein Leerzeichen; hinter einem Absatz entfällt es (Hausbrauch, `mitWartezeit`). */
const ohneLeerNachAbsatz = (t) => t.split('<br><br> ').join('<br><br>');
/**
 * **Wie die Gemeinschaft die Frage beendet** (K5 Gruppe 6, Nr 46; Pendenz «Aus E4», Laienprüfung L-9):
 * Wortlaut der Fachfrage A, Frage 2 (`quellen` `pruefung/berichte/2026-11-23-votum-k5-g6-fachfrage-a-fach.md`),
 * ohne den freigestellten Satz zur Bestätigung mit weniger Stimmen. Am letzten Satz der Fristbeginn für
 * Abwesende wie `QUOREN_FRIST` und die Wartezeit (Einpassung der Fachfrage). Nicht `WARTEZEIT_KK`
 * selbst: Die steht zwei Sätze davor schon (`mitWartezeit` setzt sie hinter «nicht vor Ablauf der
 * Anfechtungsfrist aus»), zweimal derselbe Satz las sich als Versehen.
 */
const UNKLAR_BEENDEN = (notwendig = false) =>
	// Der erste Satz zeigt auf die Regel, nicht auf das Warten davor (K5G6-L-3).
	// Ab 2026-12-12 (c3b4; Laien C3B4-L-6, Fach C3B4-R1-F-8): nur die Unsicherheit über die Einführung, wie der erste
	// Satz in der Anwendung; die Zustellung und ihre Abstufung kennt die Website nicht (Codeprüfung c3b4, C-12).
	'<strong>Ganz beenden lässt sich die Unsicherheit über die Einführung Ihrer Regel</strong> nur mit der Zustimmung ' +
	'aller Eigentümer, auch der abwesenden. Stimmen alle der ' +
	// b2b (Fachprüfung B2B-R1-F-5): Die Zustimmung aller heilt die Einführung, nicht die Frage, ob die Regel zulässig ist.
	// Ab 2026-12-12 (c3b4; Laien C3B-L-7): der Verweis nach oben zeigte im Kasten auf Sätze, die erst danach kommen.
	// Runde 2 (Laien C3B4-R2-L-3): wonach dann gezählt wird, wie in der Anwendung.
	'Regel zu, kommt es nicht mehr darauf an, wie sie damals eingeführt wurde, und Sie zählen nach ihr. Ob eine solche ' +
	'Regel hier überhaupt zulässig ist, klärt das nicht. Heben alle sie auf, gilt das Gesetz. Sicher ist ' +
	// Ab 2026-12-09 (c3b; Fachfrage C2-F-4-2, C3B-F-5 (h)): der Vorbehalt des Reglements beim schriftlichen Weg. Die
	// Zustimmung aller ist hier ein Beschluss nach Art. 712g Abs. 2, keine Vereinbarung (Rz. 8, 127 ad Art. 712m).
	// Codeprüfung c3b, N6: geteilt (180 Zeichen).
	'das, wenn an einer Versammlung alle anwesend oder vertreten sind und zustimmen. Sicher ist es auch, wenn alle denselben ' +
	// Ab 2026-12-05 (b2b, Fachfrage B2B-F-6-1): Nutzniesser und Wohnberechtigte stimmen bei einstimmigen Beschlüssen
	// nach Art. 712g Abs. 2 mit (Rz. 45 und 31 ad Art. 712o) und können anfechten (Rz. 223a ad Art. 712m).
	'schriftlichen Antrag unterschreiben und Ihr Reglement das nicht ausschliesst. ' +
	// Ab 2026-12-12 (c3b4; Laien C3B-R2-L-7, Fachfrage C3B4-F-3-1): die Einheit mehrerer am Blatt (Rz. 22 ad Art. 712o).
	'Gehört eine Einheit mehreren, unterschreiben alle oder einer mit schriftlicher Vollmacht der übrigen, die diesen ' +
	'Antrag nennt. Hat jemand an einer Einheit eine ' +
	'Nutzniessung oder ein Wohnrecht, braucht es auch ' +
	'seine Zustimmung. Nennen Sie im Antrag den Wortlaut der Regel. Ob für die Aufhebung auch das ' +
	// K5G6-L-11 (Nr 133): das Mehr genannt, mit Verweis auf die Karte dazu; ohne die Zählweise (NR133-F-7).
	'qualifizierte Mehr genügt, mit dem ein Reglement sonst geändert wird (Karte «Reglement ändern, gewöhnliche ' +
	'Bestimmung»), ist nicht geklärt. Heben Sie die Regel so auf, kann anfechten, ' +
	// Ab 2026-12-04 (NR133-R2-L-5, Fachfrage B2A-F-7): wonach bis zum Ablauf gezählt wird; bei einer milderen Regel
	// ist «Gesetz und Regel» das Gesetz.
	'wer nicht zugestimmt hat; bis zum Ablauf der Anfechtungsfrist gilt deshalb weiter, was oben ' +
	// An der notwendigen Massnahme ein eigener Schluss (B2B-F-6-2): «Sicher ist bis dahin nur ein Beschluss, der Gesetz
	// und Regel erreicht» kippte dort gegen den Rat der Karte, nach dem Gesetz zu zählen.
	(notwendig
		? 'steht: Zählen Sie nach dem Gesetz, und verfehlt ein angenommener Antrag die Regel, lassen Sie bis dahin nur ' +
			'ausführen, was einen drohenden Schaden abwendet. '
		: 'zu Ihrer Regel steht: Sicher ist bis dahin nur ein Beschluss, der Gesetz und Regel erreicht. ') +
	'Für Abwesende ohne Vertretung beginnt sie in der Regel erst, wenn sie das Protokoll erhalten haben. ' +
	'Warten Sie auch dann nach Ablauf der Frist noch einige Wochen, wie oben beschrieben. ' +
	// b2b (Laienprüfung B2B-R1-L-13): auch nach der Frist ist die Aufhebung mit weniger als allen nicht sicher.
	'Ob eine so beschlossene Aufhebung danach trägt, bleibt offen; sicher ist nur die Zustimmung aller.';
/**
 * An der notwendigen Massnahme, wenn offen ist, ob eine strengere Regel gilt (Laienprüfung NR133-R2-L-1): nach dem
 * Gesetz zählen, wie die Anwendung rät (`HINTERLEGEN_NOTWENDIG` in `entscheidbaum.ts`: eine strengere nur
 * hinterlegen, wenn ihre Einführung feststeht), weil eine Ablehnung den Unterhalt aufhält. Ab 2026-12-04 vor der Frist
 * nur, was den drohenden Schaden abwendet, den Rest danach (B2A-F-6), anders als `strengerUnklar` («wenn die Sache
 * nicht dringlich ist»; Pendenz R1-F-2). Steht als `zwischen` in `EINFUEHRUNG`, hinter «ist offen, ob sie trotzdem gilt».
 */
const STRENGER_UNKLAR_NOTWENDIG =
	'Ist offen, ob eine strengere Regel gilt, zählen Sie hier besser nach dem Gesetz, denn eine Ablehnung hielte ' +
	// Ab 2026-12-04 (b2a): die Ansage (NR133-R3-F-4), der Massstab für «dringlich» (R3-L-2) nach der Fachfrage
	// B2A-F-6 nur für das, was den Schaden abwendet (Rz. 104 ad Art. 712a, Art. 647 Abs. 2 Ziff. 2), Dauer und Beginn
	// der Frist an dieser Stelle (R3-L-4, R3-F-3). Die Wartezeit setzt `mitWartezeit` hinter den letzten Satz.
	'notwendige Arbeiten auf. Sagen Sie vor der Abstimmung an, dass Sie nach dem Gesetz zählen und warum. Halten Sie ' +
	'Einwände dagegen im Protokoll fest, ebenso, ob der Antrag die Regel erreicht hätte, und stellen Sie das ' +
	'Protokoll rasch und nachweisbar zu. Verfehlt ein angenommener Antrag die Regel, lassen Sie bis zum Ablauf der ' +
	'Anfechtungsfrist nur ausführen, was einen drohenden Schaden abwendet, etwa eine Notabdeckung. Den Rest führen ' +
	`Sie erst nach Ablauf der Anfechtungsfrist von einem Monat aus; ${FRISTBEGINN}.`;
/** Wenn ein Reglement dort die Zustimmung aller verlangt, wo es das nicht darf. */
const EINSTIMMIG_GILT_GESETZ = (wer) =>
	`Verlangt Ihr Reglement hier die Zustimmung aller, gilt ${wer} das Gesetz; halten Sie im ` +
	'Protokoll fest, ob auch alle zugestimmt hätten.';

/** Der Kasten an der Bezahlung aus dem Fonds (Fassung 2026-11-20); die vereinbarte Verwendung hat einen eigenen. */
const KURZ_ENTNAHME =
	'Sagen Ihr Reglement oder der Errichtungsbeschluss, mit welchem Mehr über die Bezahlung aus dem Fonds ' +
	'entschieden wird, gilt dieses, wenn es strenger ist. Ist es milder, genügt das nach dem SVIT-Kommentar. Sicher ' +
	'ist es nur, wenn die Regel im Begründungsakt steht oder alle Eigentümer ihr zugestimmt haben. Den ' +
	'Errichtungsbeschluss finden Sie meist im Reglement oder im Protokoll der Versammlung, die den Fonds ' +
	'geschaffen hat. (Wermelinger, SVIT-Kommentar 2023, Art. 712l Rz. 139; Art. 712g Rz. 27, 78a)';

/**
 * **Eigene Kurztexte für die Website** (Produktentscheid 08.10.2026 «Eigene
 * Kurztexte», nach der Laien- und Fachprüfung des Abzugs vom 07.10.2026 und
 * einer zweiten Runde über diese Texte am 08.10.2026). Die Rechtssätze der
 * Fassung sind für die Sitzungsleitung in Votum geschrieben, mit acht bis
 * zwölf Randziffern je Karte; Website-Leserinnen hörten dort auf zu lesen.
 * Hier je Karte die Rechtslage in Klartext, der Weg, der nach jeder Lesart
 * trägt, und die Fundstellen am Schluss.
 *
 * **Jeder Eintrag ist an seinen Rechtssatz gebunden** (Codeprüfung
 * 08.10.2026, M4): `zu` ist die Prüfsumme des Rechtssatzes, gegen den der
 * Kurztext geschrieben und geprüft wurde. Ändert eine neue Fassung den
 * Rechtssatz, bricht der Export ab, bis jemand den Kurztext ansieht und die
 * Prüfsumme nachzieht. Ein Knoten mit Rechtssatz ohne Eintrag bricht ebenso
 * ab, und ein Eintrag ohne Knoten mit Rechtssatz auch.
 */
const REGLEMENT_WEBSITE = new Map([
	[
		// Fassung 2026-10-22: Der Satz stand bis dahin als Sonderfall unten in
		// `reglementshinweis` (geprüft 08.10.2026) und gilt unverändert weiter.
		'k-zirkularbeschluss',
		{
			zu: '9119e07799fb',
			text:
				'Ob ein Reglement eine schriftliche Abstimmung mit Mehrheit (Urabstimmung) vorsehen ' +
				'darf, ist umstritten: Die herrschende Lehre lässt es unter Vorbehalt zu, der führende ' +
				'Kommentar lehnt es ab, das Bundesgericht hat die Frage offengelassen. Sicher ist ein ' +
				'schriftlicher Beschluss, dem alle Eigentümer zustimmen, auch die abwesenden. ' +
				'(Wermelinger, SVIT-Kommentar 2023, Art. 712m Rz. 131, 135)'
		}
	],
	[
		// Fassung 2026-10-22: Der Rechtssatz kommt ohne Werkzeugbezug aus, ist aber
		// für die Sitzungsleitung geschrieben. Für Eigentümer: der Notar zu
		// «öffentlich beurkundet», «Mehrheitsbeschluss» statt «Beschluss» (ein
		// einstimmiger, beurkundeter Beschluss genügt, Rz. 58 ad 712g), das
		// Nutzungsrecht mit Verweis auf die eigenen Karten (Laien- und Fachprüfung
		// des Abzugs 20.10.2026). Die zwingend gemeinschaftlichen Teile nennt der
		// Hinweis derselben Karte; im Kasten standen sie doppelt (Codeprüfung).
		'k-sonderrecht-abgrenzen',
		{
			zu: 'ac3d3d3932ce',
			text:
				'Ob ein Teil gemeinschaftlich ist oder zum Sonderrecht gehört, ändert nur ein Vertrag aller ' +
				'Eigentümer, öffentlich beurkundet, in der Regel beim Notar (Art. 648 Abs. 2, 712e Abs. 1 ' +
				'ZGB; SVIT-Kommentar 2023, Art. 712b Rz. 12, 12a). Ein Mehrheitsbeschluss genügt nicht, ' +
				'auch nicht nach einer Regel in Reglement oder Begründungsakt (SVIT-Kommentar, Art. 712g ' +
				'Rz. 56, 58). Ein alleiniges Nutzungsrecht oder ein Umbau ändert das Eigentum nicht; ' +
				'dafür gelten eigene Karten.'
		}
	],
	[
		// Einsprache nach Art. 712c Abs. 2, Fassung 2026-10-20: derselbe Satz wie der
		// Rechtssatz, der ohne Werkzeugbezug auskommt (Laien- und Fachprüfung Runden 1
		// und 2, 19.10.2026).
		// Lesart L3 seit Lesarten Block 8 (Produktentscheid 22.10.2026): beide
		// Seiten und der sichere Weg, ohne die Umstellung, die es nur in Votum gibt.
		'k-einsprache',
		{
			zu: 'a48635080213',
			text:
				'Ein strengeres Mehr gilt nur, wenn es mit dem Einspracherecht oder später von allen ' +
				'Eigentümern schriftlich vereinbart wurde. Ein milderes gilt nie (Wermelinger, ' +
				'SVIT-Kommentar 2023, Art. 712c Rz. 183, 186; Art. 712g Rz. 83). Zählt Ihr Reglement ' +
				'die Stimmen je Wohnung oder Einheit, ist nicht geklärt, ob das auch für die Einsprache ' +
				'gilt. Diese Karte geht vom Gesetz aus: Jeder Eigentümer hat eine Stimme, gleich wie ' +
				'viele Einheiten er hat (Art. 712m Rz. 181). Für die Zählung je Einheit lässt sich ' +
				'anführen, dass der Kommentar zur Einsprache auf die allgemeinen Regeln verweist ' +
				'(Art. 712c Rz. 185; Art. 712m Rz. 186). Sicher ist die Einsprache, wenn sie nach ' +
				'beiden Zählungen beschlossen ist. Reicht es nur nach einer, halten Sie beide Ergebnisse im ' +
				'Protokoll fest und überbringen die Einsprache trotzdem innert der 14 Tage; sonst ist sie ' +
				'nach keiner Zählung mehr möglich.'
		}
	],
	[
		// Ä-12, Fassung 2026-10-19 (Laien- und Fachprüfung, Runde 5 und 6).
		'k-reglement-andere-ordnung',
		{
			zu: '111959c6e2ad',
			text:
				'Die Zustimmung aller verlangt hier das Gesetz. Eine Bestimmung, die weniger verlangt, ' +
				'gilt nur, wenn alle Eigentümer ihr zugestimmt haben. Sicher ist ein Beschluss, dem ' +
				'alle Eigentümer zustimmen, auch die abwesenden. (Art. 648 Abs. 2 ZGB; Wermelinger, ' +
				'SVIT-Kommentar 2023, Art. 712g Rz. 38, 40b)'
		}
	],
	[
		'k-baulich-notwendig',
		{
			// Fassung 2026-10-30 (A4, Punkt 3): Der Rechtssatz der Karte nennt seither,
			// wie anficht, wer bei der Einführung nicht zugestimmt hat. Der Kurztext
			// bleibt bewusst ohne diesen Satz, hier wie an `k-baulich-nuetzlich`,
			// `k-benutzungsweise` und `k-baulich-luxurioes-ausweg` (Prüfschritt A4,
			// Prüfrunde 6); Prüfsumme nachgezogen.
			// Nr 133 (Fassung 2026-12-03, R2-F-9): die Verschärfung als Auffassung des Kommentars, wie der Rechtssatz.
			zu: '8eecdd482238',
			text:
				// Runde 2 (NR133-F-3, L-6) und 3 (NR133-R2-F-1, R2-L-1): der Kommentar und weitere Autoren, die
				// herrschende Lehre nur für die Grenze, die Gegenmeinung mit Namen; was bei unklarer Herkunft gilt,
				// unten im Zwischenteil.
				'Ihr Reglement darf das Mehr nach dem führenden Kommentar und weiteren Autoren strenger fassen, nach ' +
				'herrschender Lehre aber nicht bis zur Zustimmung aller. Handschin und Wyttenbach halten jede ' +
				'Verschärfung für unzulässig. Ob es das Mehr erleichtern darf, ist umstritten. ' +
				// Ab (c2) womit und mit welcher Frist (Fach B2B-R3-F-4; Fachfrage C2-F-5-3): ohne «zusammen mit ihrer
				// Anfechtung», denn die zwei Verfahren lassen sich nicht verbinden (C2-F-5-1).
				'Jeder Eigentümer kann ' +
				// Ab 2026-12-09 (c3b; Laien C3B-L-8): wohin und womit.
				// Runde 2 (Laien C3B-R2-L-8): geteilt (180 Zeichen); (Laien R2-L-4, Fach R2-F-4) der Beginn für Abwesende.
				'notwendige Arbeiten weiter beim Gericht am Ort der Liegenschaft verlangen, mit einem Gesuch ohne Schlichtung. ' +
				'Es nennt die Arbeiten genau, am besten mit einer Offerte. Nach einer Ablehnung ist es am sichersten innert ' +
				'eines Monats ab der Versammlung einzureichen, auch wenn Sie dort fehlten. ' +
				// Runde 3 (Laien C3B-R3-L-2): wie man den Monat schafft, wenn man fehlte.
				'Fehlten Sie, fragen Sie gleich nach der Versammlung nach dem Ergebnis; das Protokoll kommt oft später. ' +
				// Ab 2026-12-09 (c3b; Laien C2-R5-L-2, Fachfrage C3B-F-1-1, Runde 1 C3B-R1-F-3): dass es genügt, hinter der Frist.
				'Geht es nur um die Arbeiten, genügt dieses Gesuch; eine eigene Anfechtung der Ablehnung braucht es dafür nicht. ' +
				// Laien C2-L-8: die Grenze und wer zahlt, nach dem Wortlaut von Art. 647 Abs. 2 Ziff. 2; Fach C2-R2-F-1:
				// das Recht des Einzelnen greift erst, wenn die Bewirtschaftung nicht handelt (Rz. 99, 104 ad Art. 712a).
				'Was sofort geschehen muss, um einen drohenden Schaden abzuwenden, etwa eine Notabdeckung, veranlasst die ' +
				// Ab 2026-12-11 (c3b3; Laien C3B-L-9): «jeder Eigentümer» statt «er», drei Sätze nach dem Bezugswort; Laien
				// C2-R3-L-7, Fachfrage C3B3-F-6-1: was festzuhalten ist, und die Rechnung an die Bewirtschaftung.
				// Codeprüfung c3b3, N1: mit «jeder Eigentümer» 194 Zeichen; Durchgang 2: nicht geteilt (sonst stand «auf
				// Kosten aller» schärfer als geprüft), dafür der Beleg ohne «SVIT-Kommentar», wie die Sätze danach.
				'Bewirtschaftung. Ist sie nicht erreichbar oder handelt sie nicht rechtzeitig, kann jeder Eigentümer es ' +
				'selbst veranlassen, auf Kosten aller (ZGB Art. 647 Abs. 2 Ziff. 2; Rz. 99, 104 ad Art. 712a). ' +
				// Ab 2026-12-12 (c3b4; Laien C3B3-L-11, Fachfrage C3B4-F-7-1): auch was sie geantwortet hat und was
				// veranlasst wurde (Rz. 99, 104 ad Art. 712a); geteilt (180 Zeichen).
				'Halten Sie fest, wann und wie Sie die Bewirtschaftung zu erreichen versucht haben und was sie geantwortet ' +
				'hat. Halten Sie auch fest, was Sie veranlasst haben und warum es nicht warten ' +
				// Runde 2 (Fach C3B3-R2-F-6): ohne Bewirtschaftung an alle Eigentümer; Fach R1-F-4, R2-F-4 und Laien R2-L-4:
				// nur der eigene Teil einer Wohnung, nicht gemeinsame Leitungen.
				// Runde 3 (Laien C3B3-R3-L-5): eigener Satz ohne Bewirtschaftung; Fach R3-F-2: das Sonderrecht, Abdichtung
				// und Terrasse gemeinschaftlich.
				// Codeprüfung c3b3, Durchgang 2: «Davon» direkt hinter dem Festhalten.
				'konnte, etwa mit Fotos, und geben Sie ihr danach die Rechnung. Davon hängt ab, ob die Gemeinschaft die Kosten ' +
				'trägt. Hat Ihre Gemeinschaft keine Bewirtschaftung, geben Sie die Rechnung allen Eigentümern. Liegt die Ursache im ' +
				'Sonderrecht einer Wohnung, trägt die Kosten in der Regel deren Eigentümer (Rz. 100 ad Art. 712a). Gemeinsame ' +
				'Leitungen, die Abdichtung und die Terrasse sind gemeinschaftlich, auch wenn nur eine Wohnung sie nutzt ' +
				'(Rz. 159, 178 ad Art. 712b). ' +
				`${EINSTIMMIG_GILT_GESETZ('nach herrschender Lehre')} ` +
				// Ab 2026-12-05 (b2b) der Weg aus der Unsicherheit als eigener Absatz, wie an der Erweiterung und den
				// wichtigeren Verwaltungshandlungen (Laienprüfung B2A-R1 zu C4, R1-L-7; Fachfrage B2B-F-6-2).
				`${ohneLeerNachAbsatz(EINFUEHRUNG(`${STRENGER_UNKLAR_NOTWENDIG}<br><br>${UNKLAR_BEENDEN(true)}<br><br>`))} ` +
				`${SICHER(true, true)} (Wermelinger, SVIT-Kommentar 2023, Art. 712g Rz. 36; Art. 712a Rz. 125; ` +
				'Art. 712m Rz. 223b, 230; Handschin/Wyttenbach, S. 73)'
		}
	],
	[
		'k-baulich-nuetzlich',
		{
			// Nr 133, Fassung 2026-12-03: Rechtssatz umgestellt (Bedingung einmal, ohne Vollzug), Prüfsumme nachgezogen.
			zu: 'e5649ea54adb',
			text:
				'Ihr Reglement darf das Mehr strenger fassen und nach dem führenden Kommentar bis zum ' +
				'einfachen Mehr erleichtern, was andere bestreiten. Wem die Massnahme die Nutzung ' +
				'erheblich und dauernd erschwert, der muss in jedem Fall zustimmen. Sind jemandem die ' +
				'Kosten nicht zuzumuten, geht es ohne seine Zustimmung nur, wenn die anderen den Teil ' +
				'übernehmen, der ihm nicht zuzumuten ist. ' +
				`${EINSTIMMIG_GILT_GESETZ('nach dem führenden Kommentar')} ` +
				`${EINFUEHRUNG('Für diese Massnahme wendet der führende Kommentar dann das Gesetz an.', 'nach dem führenden Kommentar gilt dann das Gesetz, das Bundesgericht hat eine ähnlich eingeführte Regel dagegen gelten lassen')} ${SICHER(true)} (Wermelinger, ` +
				'SVIT-Kommentar 2023, Art. 712g Rz. 37, 53; Art. 712a Rz. 129, 130; Art. 712m Rz. 223b, 230)'
		}
	],
	[
		'k-benutzungsweise',
		{
			// Nr 133 (Fassung 2026-12-03): der Streit um Art. 647b Abs. 1 wie an `k-verwaltung-wichtig`.
			zu: '50e8e8fcc247',
			text:
				'Nach dem führenden Kommentar darf Ihr Reglement das Mehr strenger oder milder fassen, solange ' +
				// Runde 2 (NR133-L-12): worauf sich der Streit bezieht.
				'es nicht missbräuchlich ist; andere bestreiten, dass sich das Mehr hier überhaupt ändern lässt. Für ' +
				'jede Änderung die Zustimmung aller zu ' +
				'verlangen, hält der führende Kommentar in ' +
				`der Regel für missbräuchlich. ${EINSTIMMIG_GILT_GESETZ('in der Regel')} Für die ` +
				'Zweckbestimmung, also wozu das Haus dient, gilt nicht diese Karte, sondern ihre eigene. ' +
				`${EINFUEHRUNG()} ${SICHER(true)} ${SONDERRECHT} (Wermelinger, SVIT-Kommentar 2023, ` +
				'Art. 712g Rz. 35; Art. 712m Rz. 196, 223b, 230; Art. 712a Rz. 79; BGer 5A_352/2012 E. 4.3.2; ' +
				'Handschin/Wyttenbach, S. 73)'
		}
	],
	[
		'k-verwaltung-wichtig',
		{
			// Prüfsumme nachgezogen mit der Fassung 2026-11-14 (Block C, R5-F-1 und
			// R5-F-2 am Rechtssatz der Anwendung): Der Kurztext bleibt, denn die Website
			// zeigt die Vorgabe, die Köpfe unter den Anwesenden und Vertretenen. Die
			// Prüfung des Abzugs vor dem Ausliefern steht aus (Auftrag Website Regel 43).
			// Nachgezogen mit der Fassung 2026-11-15 (Beleg ohne Rz. 84 am Rechtssatz der
			// Anwendung); der Kurztext nennt Rz. 84 nicht und bleibt.
			// Nr 133, Fassung 2026-12-03: Rechtssatz umgestellt (Bedingung einmal, ohne Vollzug), Prüfsumme nachgezogen.
			zu: 'c90dcdffdf18',
			text:
				'Nach dem führenden Kommentar darf Ihr Reglement das Mehr strenger oder milder fassen, solange ' +
				'es nicht missbräuchlich ist; andere bestreiten das. Für jede solche Handlung die Zustimmung aller zu verlangen, hält der führende ' +
				`Kommentar in der Regel für missbräuchlich. ${EINSTIMMIG_GILT_GESETZ('in der Regel')} Für ` +
				'notwendige bauliche Massnahmen gilt nicht diese Karte, sondern ihre eigene. ' +
				// Fundstellen ergänzt nach der Fachprüfung E4 (F-5).
				`${ohneLeerNachAbsatz(EINFUEHRUNG(strengerUnklar(true)))} ${SICHER(true)} (Wermelinger, SVIT-Kommentar 2023, Art. 712g Rz. 35, 78, ` +
				'78a; Art. 712a Rz. 130, dort zu nützlichen baulichen Massnahmen; Art. 712m Rz. 196, 223b, 230, ' +
				'234, 235; Art. 712n Rz. 99, 100; BGE 143 III 537 E. 4.2.4, dort zur Berechnungsweise; ' +
				'Handschin/Wyttenbach, S. 73)'
		}
	],
	[
		'k-zweckbestimmung',
		{
			// Nr 133, Fassung 2026-12-03: Rechtssatz umgestellt (Bedingung einmal, ohne Vollzug), Prüfsumme nachgezogen.
			// b2b, Fassung 2026-12-05: im Rechtssatz nur der Beleg (Rz. 38 neben 40b, Nebenbefund N-2); der Kurztext
			// nennt die Stelle nicht, Prüfsumme nachgezogen.
			zu: '700732f6dcfb',
			text:
				// Runde 2 (NR133-F-8): das Protokoll im Wortlaut von Rz. 8a; (NR133-F-1): wie die Einführung
				// angefochten wird, wie an den anderen Karten.
				'Ihr Reglement darf hier ein anderes Mehr vorsehen, aber nur, wenn alle Eigentümer dieser ' +
				'Regel zugestimmt haben, in der Regel mit ihrer Unterschrift; ein Protokoll, das nur die ' +
				'Verwaltung unterschreibt, genügt in der Regel nicht. Oder sie steht schon im Begründungsakt, der ' +
				'Urkunde, mit der das Stockwerkeigentum errichtet wurde. Ob eine mit weniger Stimmen eingeführte ' +
				`Regel trotzdem gilt, ist offen. ${EINFUEHRUNG_ANFECHTEN()} ${ALLE} ` +
				`${SONDERRECHT.replace(/; sicher ist dann .*$/, '.')} ` +
				'(ZGB Art. 648 Abs. 2; Wermelinger, SVIT-Kommentar 2023, Art. 712m Rz. 8a, 223b, 230; Art. 712a ' +
				'Rz. 79; BGer 5A_352/2012 E. 4.3.2)'
		}
	],
	[
		'k-baulich-luxurioes-ausweg',
		{
			// Ab der Fassung 2026-12-19 (Schritt 7, B) nennt der Rechtssatz der Anwendung die Wochen nach der Frist; die
			// Website setzt ihre Wartezeit an diesem Kurztext schon selbst (`WARTEN_FORMEN`, `WARTEN_ERWARTET`). Prüfsumme
			// deshalb ohne neuen Kurztext nachgezogen (bis dahin e431c5af586d).
			zu: '6998f790d2f7',
			text:
				'Erhöhen darf Ihr Reglement dieses Mehr nach dem führenden Kommentar nicht. Ob es das Mehr ' +
				'senken darf, ist umstritten. Die drei Bedingungen weiter unten gelten in jedem Fall. ' +
				`${EINFUEHRUNG()} ${SICHER(false)} (Wermelinger, SVIT-Kommentar 2023, Art. 712g Rz. 54; ` +
				'Art. 712a Rz. 136; Art. 712m Rz. 223b, 230)'
		}
	],
	[
		'k-baulich-luxurioes',
		{
			zu: 'e4111085c53c',
			text:
				'Strenger als die Zustimmung aller geht nicht. Ob Ihr Reglement weniger verlangen darf, ist ' +
				'umstritten. Nach dem führenden Kommentar darf es höchstens bis zu dem erleichtern, was der ' +
				'Weg mit Kostenübernahme durch die übrigen verlangt, samt dessen drei Bedingungen; dieser ' +
				'Weg hat im Finder eine eigene Karte. Eine solche Regel müsste zudem von allen Eigentümern ' +
				'beschlossen worden sein oder im Begründungsakt stehen, der Urkunde, mit der das ' +
				`Stockwerkeigentum errichtet wurde. ${ALLE} (Wermelinger, SVIT-Kommentar 2023, Art. 712a ` +
				'Rz. 136)'
		}
	],
	[
		'k-grundstueck-verkauf',
		{
			zu: 'b35b84b020cb',
			text:
				'Alle Eigentümer können gemeinsam eine andere Regel für Verkauf und Belastung vereinbaren, ' +
				'nicht aber für die Aufhebung des Stockwerkeigentums. Der führende Kommentar lässt das auch ' +
				'im Stockwerkeigentum zu; ob eine solche Regel spätere Käufer bindet, ist umstritten. Klären ' +
				`Sie das vor der Versammlung mit einer Fachperson. ${ALLE} (ZGB Art. 648 Abs. 2; ` +
				'Wermelinger, SVIT-Kommentar 2023, Art. 712g Rz. 18)'
		}
	],
	[
		'k-bewirtschaftung-abberufen',
		{
			zu: '07919ee9add6',
			text:
				'Es zählt das einfache Mehr, auch wenn Ihr Reglement etwas anderes sagt: Ein Reglement ' +
				'darf die Abberufung weder erschweren noch erleichtern. So sehen es der führende Kommentar ' +
				'und die herrschende Lehre; eine Einzelmeinung widerspricht. Verlangt Ihr Reglement mehr, ' +
				'halten Sie im Protokoll fest, ob auch das erreicht wäre. (Wermelinger, SVIT-Kommentar ' +
				'2023, Art. 712g Rz. 64)'
		}
	],
	[
		'k-wertquoten-aendern',
		{
			zu: '6275ca87c098',
			text:
				'Wer unmittelbar betroffen ist, muss einzeln zustimmen: jede Eigentümerin, deren Quote sich ' +
				'ändert, und in der Regel auch die Bank, die ein Pfandrecht an ihrer Wohnung hat. Ohne ' +
				'diese Zustimmungen kann die Änderung nicht im Grundbuch eingetragen werden und gilt nicht; ' +
				'kein Reglement ändert daran etwas. Wer übergangen wurde, ficht den Beschluss ' +
				'vorsichtshalber trotzdem innert eines Monats an, denn ob ein Gericht ihn als ungültig ' +
				`oder nur als anfechtbar ansieht, weiss man vorher nicht; ${FRISTBEGINN}. Sicher ist, ` +
				'wenn alle Betroffenen schriftlich zustimmen und die Versammlung die Änderung mit dem Mehr ' +
				'nach Gesetz und nach Ihrem Reglement genehmigt. (Wermelinger, SVIT-Kommentar 2023, ' +
				'Art. 712e Rz. 75 ff., 88 f.; Art. 712m Rz. 212 f., 230)'
		}
	],
	[
		// Fassung 2026-10-30 (A4, Punkt 1): Die Karte trägt erstmals einen
		// Rechtssatz, weil eine Regel nur noch fallgenau greift. Fachprüfung A4,
		// F-1: die Erweiterung selbst braucht nur das qualifizierte Mehr.
		'k-bewirtschaftung-erweitert',
		{
			// Prüfsumme nachgezogen mit der Fassung 2026-11-14 (Block C, R5-F-1 und
			// R5-F-2 am Rechtssatz der Anwendung): Der Kurztext bleibt, denn die Website
			// zeigt die Vorgabe, die Köpfe unter den Anwesenden und Vertretenen. Die
			// Prüfung des Abzugs vor dem Ausliefern steht aus (Auftrag Website Regel 43).
			// Nachgezogen mit der Fassung 2026-11-15 (Beleg ohne Rz. 84, Fachprüfung E2,
			// F-12); der Kurztext verliert dieselbe Randziffer.
			// Nr 133, Fassung 2026-12-03: Rechtssatz umgestellt (Bedingung einmal, ohne Vollzug), Prüfsumme nachgezogen.
			// b2b, Fassung 2026-12-05: Rechtssatz mit Rz. 40 und 125 ad Art. 712g am Weg über das Reglement (NR133-F-9,
			// B2B-F-2-1). Der Kurztext sagt schon «Ob sich das Mehr überhaupt ändern lässt, ist umstritten»; nur die
			// Randziffern in den Belegen, Prüfsumme nachgezogen.
			zu: 'e0c2cc1620c4',
			text:
				// F3, L6 (Meldung vom 15.11.2026): «der anwesenden und vertretenen Eigentümer» widersprach dem
				// Kasten derselben Karte, der nur die Hälfte aller sicher nennt; jetzt mit Verweis auf ihn.
				'Für die erweiterten Kompetenzen genügt das qualifizierte Mehr: mehr als die Hälfte der ' +
				`Eigentümer, die zusammen mehr als die Hälfte aller Wertquoten halten. ${VERWEIS_ZAEHLWEISE} ` +
				// Prüfrunde 6 (R6-L-1, R6-L-2): der Grund wie an der Karte, und ausgeführt
				// wird nur ein angenommener Antrag.
				'Eine Regel für die Organe oder für Wahlen sagt, wie gewählt wird, nicht, welche Befugnisse ein ' +
				'Organ erhält; für diese Erweiterung gilt sie im Zweifel nicht. Dann zählt dieses Mehr, und Sie ' +
				'brauchen nicht nachzuforschen, wie die Regel eingeführt wurde. ' +
				// Codeprüfung Prüfschritt A4, Durchgang 2, N1: dieselbe Ansage wie die Anwendung.
				// Prüfrunde 9 (R9-L-5): Zeitpunkt, Grund und Protokoll wie in der Anwendung.
				'Wurde bei Ihnen bisher auch hier nach dieser Regel gezählt, oder wissen Sie es nicht, sagen Sie an, ' +
				'dass diesmal nach dem Gesetz gezählt wird, weil die Regel diese Erweiterung nicht klar nennt: schon in ' +
				'der Einladung, spätestens vor der Abstimmung, und halten Sie es im Protokoll fest. Wendet jemand die Regel im Saal ' +
				// Prüfrunde 7 (R7-L-5): Erreicht er auch die Regel, ist er sicher.
				'ein, halten Sie den Einwand im Protokoll fest. Wird der Antrag angenommen und erreicht er die Regel ' +
				'nicht, führen Sie den Beschluss, wenn die Sache nicht dringlich ist, erst nach Ablauf der ' +
				// Fett wie der Weg aus der Unsicherheit weiter unten, damit wer dorthin springt, die Eingrenzung sieht
				// (Laienprüfung K5 G6, R5-L-3).
				'Anfechtungsfrist aus. <strong>Das Folgende gilt nur für ' +
				// Website-Abzug E4: der Satz zur strengeren Regel unklarer Herkunft hinter
				// «ist offen, ob sie trotzdem gilt» (L-4), deshalb der Streit davor.
				'eine Regel, die diese Erweiterung eigens nennt oder klar mitmeint.</strong> Ob sich das Mehr überhaupt ' +
				`ändern lässt, ist umstritten. ${EINFUEHRUNG(strengerUnklar(false, false))} ${SICHER(true)} ` +
				// Fassung 2026-11-15 (Fachprüfung E2, F-12): ohne Rz. 84, die die Erleichterung nach Art. 712g
				// Abs. 3 betrifft.
				'(Wermelinger, SVIT-Kommentar 2023, Art. 712g Rz. 35, 40, 76, 78, 78a, 91, 125; Art. 712a Rz. 130, dort zu ' +
				'nützlichen baulichen Massnahmen; Art. 712m Rz. 190, 191, 194, 223b, 230, 234, 235; Art. 712n Rz. 99, ' +
				'100; Art. 712q Rz. 46; BGE 143 III 537 E. 4.2.4, dort zur Berechnungsweise; BGer 5A_865/2011 E. 3.2; ' +
				'Handschin/Wyttenbach, S. 73)'
		}
	],
	[
		// Fassung 2026-11-20: Die Bezahlung aus dem Fonds, nach der Fachprüfung Runde 1 (F-1):
		// strenger gilt, milder nach dem SVIT-Kommentar, nach der strengeren Auffassung nur aus
		// Begründungsakt oder mit Zustimmung aller. Wo der Errichtungsbeschluss liegt (Laien L-6).
		FONDS_ENTNAHME_ID,
		{
			zu: '4a71c8047430',
			text: KURZ_ENTNAHME
		}
	],
	[
		// Fassung 2026-11-20: die vereinbarte Verwendung, mit dem Beleg und der späteren Erweiterung.
		FONDS_VEREINBART_ID,
		{
			zu: '935a8a476fcc',
			text:
				// Fachprüfung Runde 2, R2-F-3: an dieser Karte nicht der Satz der ersten.
				'Die Vereinbarung bei der Schaffung des Fonds muss sich belegen lassen. Eine später beschlossene ' +
				'Erweiterung trägt ohne die Zustimmung aller nicht. Sagen Ihr Reglement oder der Errichtungsbeschluss, ' +
				'mit welchem Mehr über die Bezahlung entschieden wird, genügt das nach dem SVIT-Kommentar. Sicher ist ' +
				'es nicht, weil ein anderer Autor diese Verwendung auch dann nicht zulässt. Sicher ist nur ein ' +
				'Beschluss, dem alle zustimmen. (Wermelinger, SVIT-Kommentar 2023, Art. 712l Rz. 138, 139)'
		}
	],
	[
		// Fassung 2026-11-20: ausserhalb des Zwecks ohne Vereinbarung.
		FONDS_AUSSERHALB_ID,
		{
			zu: '57b65e40b64e',
			text:
				'Ihr Reglement kann die Zustimmung aller hier nicht senken. Haben die Eigentümer bei der Schaffung ' +
				'des Fonds ausdrücklich vereinbart, dass er auch dafür dient, gilt die Karte «Aus dem ' +
				'Erneuerungsfonds bezahlen, was bei seiner Schaffung vereinbart wurde». (Wermelinger, ' +
				'SVIT-Kommentar 2023, Art. 712l Rz. 138)'
		}
	]
]);

/** Die Prüfsumme eines Rechtssatzes, an die ein Kurztext gebunden ist. */
function pruefsumme(text) {
	return createHash('sha256').update(text).digest('hex').slice(0, 12);
}

// Ein Eintrag ohne Knoten mit Rechtssatz bliebe still ungenutzt.
for (const id of REGLEMENT_WEBSITE.keys()) {
	if (!rw.knoten.some((k) => k.id === id && k.reglementsrecht)) {
		throw new Error(`REGLEMENT_WEBSITE nennt «${id}», die Fassung hat dort keinen Rechtssatz.`);
	}
}

/**
 * Die strengere Beschlussfähigkeit (Fassung 2026-10-30, A4, Punkt 2): Sperre nach der Lehre, ohne Rechtssatz.
 * Ohne Rechtssatz hängt der Text an Begründung und Hinweisen der Karte (`BESCHLUSSFAEHIGKEIT_ZU`).
 */
const BESCHLUSSFAEHIGKEIT_ZU = 'c81e63304535';
const BESCHLUSSFAEHIGKEIT_WEBSITE =
	// Prüfrunde 6 (R6-L-11): Begründung und «Gut zu wissen» stehen auf derselben
	// Karte; der Hinweis sagt nur, was gilt und was zu tun ist, mit den vier
	// Aussagen, die nach der Fachprüfung bleiben müssen.
	'Diese Karte sagt, was es braucht, um eine solche Klausel einzuführen, nicht, wie die Versammlung danach ' +
	'beschliesst. Einführen lässt sie sich nach der Lehre nur, wenn alle Eigentümer zustimmen, auch die ' +
	'abwesenden, oder wenn sie im Begründungsakt steht; unter die Schwelle des Gesetzes geht es nie. Die zweite ' +
	'Versammlung darf nicht strenger sein als die erste, und eine Klausel, die sie nicht nennt, gilt im Zweifel ' +
	// Website-Abzug E4 (Fachprüfung E4, Antwort auf F4): dieselbe Klasse wie F-7
	// aus E2, «halten Sie sie ein, solange sie nicht aufgehoben ist» trat als
	// gesichert auf; die Karte sagt selbst «nicht geklärt».
	// Runde 2 (R2-L-5, R2-F-4): was gilt, wer nicht einhält; E. 4.2.4 mit Einschränkung.
	// Runde 3 (R3-F-1): Eine gültig eingeführte Klausel gilt (Rz. 9 ad Art. 712p);
	// die Wahl besteht nur bei unklarer Herkunft (Rz. 31, 33).
	'nur für die erste. Steht schon eine Klausel in Ihrem Reglement, der alle zugestimmt haben oder die im ' +
	'Begründungsakt steht, gilt sie. Wurde sie mit weniger Stimmen eingeführt oder lässt sich das nicht ' +
	'feststellen, ist es sicherer, sie einzuhalten. Tagen Sie dann trotzdem nach dem Gesetz, führen Sie die ' +
	'Beschlüsse, wenn die Sache nicht dringlich ist, erst nach Ablauf der Anfechtungsfrist aus. Blockiert die Klausel ' +
	'auch die zweite Versammlung, holen Sie Rat ein. Wollen Sie eine neue, nennen Sie die zweite Versammlung ausdrücklich: tiefer ' +
	'als an der ersten, nie unter dem gesetzlichen Drittel. Einzelheiten unter «Gut zu wissen». (ZGB Art. 712p; ' +
	'Wermelinger, SVIT-Kommentar 2023, Art. 712p Rz. 8, 9, 31, 33, 42, 43; Art. 712g Rz. 90; BGer 5A_865/2011 E. 4.2, ' +
	'5.2 und 6; BGE 143 III 537 E. 4.2.4, dort zur Berechnungsweise; Handschin/Wyttenbach, S. 76)';

/**
 * Der Reglements-Hinweis je Knoten — die Website kennt das Reglement des
 * Lesers nicht, sagt aber, was seines dürfte (Auftrag vom 15.08.2026).
 */
function reglementshinweis(knoten) {
	/*
	 * **Ab Fassung 2026-10-15 der Rechtssatz des Knotens, wo er einen hat**
	 * (Codeprüfung 07.10.2026, H1). Der Ausweg der luxuriösen Massnahme trägt
	 * `nur_mildern`, steht aber auf Art. 647e Abs. 2; der Satz zu Rz. 84 ad
	 * Art. 712g passt dort nicht, und der Export brach ab. An den Karten mit
	 * vereinbarter Ordnung sagte die Website weiter «dürfen Sie nach ihr
	 * auszählen», auch für eine Klausel, die dort nach dem Kommentar nicht
	 * zulässig ist.
	 *
	 * **Seit dem 08.10.2026 der Kurztext aus `REGLEMENT_WEBSITE`, nicht der
	 * Rechtssatz selbst** (Laien- und Fachprüfung des Abzugs 07.10.2026;
	 * Produktentscheid «Eigene Kurztexte»). Der Rechtssatz mit Einleitung und
	 * dem Schlusssatz «lassen Sie die Geltung klären» war für Website-Leser zu
	 * dicht, die Einleitung liess «aller» weg, und an der Abberufung schickte
	 * der Schlusssatz zur Klärung, wo nichts zu klären ist.
	 *
	 * **Ein neuer Abzug ist ein Aussentext** und braucht vor dem Ausliefern
	 * auf die Website die Laienprüfung für Website-Leser.
	 */
	if (knoten.reglementsrecht) {
		const kurz = REGLEMENT_WEBSITE.get(knoten.id);
		if (!kurz) {
			throw new Error(
				`${knoten.id} trägt einen Rechtssatz, aber keinen Kurztext für die Website ` +
					'(REGLEMENT_WEBSITE). Der Rechtssatz ist für die Sitzungsleitung geschrieben.'
			);
		}
		const summe = pruefsumme(knoten.reglementsrecht);
		if (kurz.zu !== summe) {
			throw new Error(
				`Der Rechtssatz von ${knoten.id} hat sich geändert (Prüfsumme ${summe}, der Kurztext ` +
					`ist gegen ${kurz.zu} geschrieben). Kurztext in REGLEMENT_WEBSITE prüfen, mit Laien- ` +
					'und Fachprüfung, dann die Prüfsumme nachziehen.'
			);
		}
		return kurz.text;
	}
	switch (knoten.reglementsverhalten) {
		case 'frei':
			return (
				'Ihr Reglement oder der Begründungsakt kann ein anderes Quorum vorsehen, das ' +
				'gesetzliche gilt nur, wenn dort nichts anderes steht. Prüfen Sie zuerst Ihr Reglement.'
			);
		// **`einordnen` sagt der Leserin dasselbe** (27.09.2026). Das Verhalten
		// ändert, was die Anwendung mit einer hinterlegten Regel tut, nicht die
		// Rechtslage; und die Website wendet nichts an. Der Satz bleibt wortgleich.
		case 'einordnen':
		case 'nur_mildern':
			// Derselbe Befund wie in `entscheidbaum.ts` (F-07/F-08): Der Kasten
			// behauptete an einer Streitfrage Geklärtes, und die Milderung stand
			// ohne ihre Bedingung da. Rz. 84 ad Art. 712g verlangt für die
			// Erleichterung selbst einen einstimmigen Beschluss.
			// **Und hier steht die Bedingung im Kasten, anders als in der
			// Anwendung** (Gegenprüfung 23.09.2026, G-1). Der Abzug trägt nur die
			// aktuelle Fassung, und dort ist `k-reglement-normal` der einzige
			// Knoten mit diesem Verhalten; die Randziffer passt also. Ein Satz
			// darüber, was das Werkzeug mit einer hinterlegten Regel tut, gehört
			// dagegen nicht hierher: Die Website kennt das Reglement der Leserin
			// nicht und wendet nichts an.
			//
			// **Die Annahme «einziger Knoten» brach mit der Fassung 2026-10-07**
			// (Codeprüfung 28.09.2026, H-1): Seither trägt auch
			// `k-ausschlussklage` `einordnen`, und deren Rechtsgrundlage ist
			// Art. 649b Abs. 2, nicht Art. 712g. Sie bekommt ihren eigenen Satz,
			// und jeder weitere Knoten ohne Art. 712g bricht den Export ab,
			// statt still die falsche Randziffer zu tragen.
			if (knoten.id === 'k-ausschlussklage') return AUSSCHLUSSKLAGE_REGLEMENT_KASTEN;
			if (!knoten.rechtsgrundlage.includes('Art. 712g')) {
				throw new Error(
					`${knoten.id} trägt ${knoten.reglementsverhalten}, steht aber nicht auf Art. 712g ` +
						`(«${knoten.rechtsgrundlage}»). Der Satz zu Rz. 84 ad Art. 712g passt dort ` +
						'nicht; der Knoten braucht einen eigenen Reglementshinweis.'
				);
			}
			return (
				'Ihr Reglement kann dieses Quorum mildern; ob eine solche Milderung gilt, ist ' +
				'aber umstritten: Der SVIT-Kommentar bejaht sie und verlangt für die Milderung ' +
				'selbst die Einstimmigkeit (Art. 712g Rz. 84), Rey/Maetzke halten eine Milderung ' +
				'des gesetzlichen Mehrs für unzulässig (Rz. 40). Ob es sich auch verschärfen ' +
				'lässt, ist ebenfalls umstritten; prüfen Sie, was bei Ihnen steht, und lassen Sie ' +
				'die Geltung vor der Versammlung klären.'
			);
		case 'gesperrt_zwingend':
			/*
			 * **Am Zirkularbeschluss nicht «zwingendes Recht»** (Fachprüfung der
			 * Kurztexte, Runde 3, B4). Seit Fassung 2026-10-22 trägt der Knoten
			 * einen Rechtssatz, und sein Kurztext steht oben in `REGLEMENT_WEBSITE`;
			 * dieser Zweig erreicht ihn nicht mehr.
			 */
			// Ä-12 (Fassung 2026-10-19): gesperrt nach der strengeren Lesart, nicht
			// als zwingendes Recht; der Kommentar sagt «möglicherweise» (Rz. 126).
			// Erkannt am Merkmal wie in der Anwendung (`sperreNachLehre`); ein
			// zweiter solcher Knoten bräche hier ab, statt still «zwingendes Recht»
			// zu zeigen (zweite Codeprüfung 3e).
			if (knoten.rang === 'lehre' && !knoten.reglementsrecht) {
				// Ab Fassung 2026-10-27: Entscheiden statt der Versammlung (C1, C2a);
				// der Satz steht in der Fassung und ist mit den Karten geprüft.
				// Laienprüfung Block 8, L8-11: so stark wie der Weg der Einstimmigkeit.
				if (STATT_VERSAMMLUNG.has(knoten.id)) {
					return ersetzeGenau(
						WEBSITE_REGLEMENT_STATT,
						'Die blosse nachträgliche Zustimmung der Abwesenden ist nicht gesichert.',
						'Unterschriften nur derer, die gefehlt haben, holen ihn nicht nach (unter «Wenn eine ' +
							'Zustimmung fehlt»).'
					);
				}
				if (knoten.id === 'k-reglement-beschlussfaehigkeit') {
					// Gebunden wie die Kurztexte: Ändern sich Begründung oder Hinweise der
					// Karte, bricht der Export ab (Codeprüfung Prüfschritt A4, N5).
					const summe = pruefsumme(JSON.stringify([knoten.begruendung, knoten.hinweise]));
					if (summe !== BESCHLUSSFAEHIGKEIT_ZU) {
						throw new Error(
							`Begründung oder Hinweise von ${knoten.id} haben sich geändert (Prüfsumme ${summe}, der ` +
								`Website-Text ist gegen ${BESCHLUSSFAEHIGKEIT_ZU} geschrieben). Text prüfen, mit Laien- und ` +
								'Fachprüfung, dann die Prüfsumme nachziehen.'
						);
					}
					return BESCHLUSSFAEHIGKEIT_WEBSITE;
				}
				if (knoten.id !== 'k-reglement-sonderinhalt') {
					throw new Error(`Export: Für «${knoten.id}» fehlt der Satz zur Sperre nach der strengeren Lesart.`);
				}
				return (
					'Ob ein Reglement für solche Inhalte ein anderes Mehr vorsehen darf, ist nicht ' +
					'geklärt; der führende Kommentar empfiehlt die Zustimmung aller. Beim Mehr sicher ist ' +
					'ein Beschluss, dem alle Eigentümer zustimmen, auch die abwesenden. (Wermelinger, ' +
					'SVIT-Kommentar 2023, Art. 712g Rz. 126)'
				);
			}
			return (
				'Dieses Quorum ist zwingendes Recht. Eine abweichende Bestimmung im Reglement oder ' +
				'Begründungsakt wäre unbeachtlich.'
			);
		// Ab Fassung 2026-10-15 (Produktentscheid 07.10.2026): Dieselbe
		// Rechtslage; dass Votum die Regel jetzt anwendet, betrifft die Website
		// nicht, die nichts auszählt.
		case 'vereinbart':
		case 'gesperrt_vereinbarung':
			// **F-03: der Kasten endete ohne Handlung** (Fachprüfung und
			// Laienprüfung, 23.09.2026). Der milde Kasten, den er ersetzt hat,
			// schloss mit «Prüfen Sie zuerst Ihr Reglement»; der neue schloss mit
			// einer Verneinung. Die Überschrift lautet «Und Ihr Reglement?», die
			// Antwort sinngemäss «zählt wahrscheinlich nicht», und was zu tun
			// wäre, stand nirgends. Dazu war «Begründungsakt» das Wort, das die
			// Laienprüfung nicht verstand, und es war die einzige Tür.
			return (
				'Das Gesetz lässt eine andere Ordnung zu, aber nur, wenn sie einstimmig beschlossen ' +
				'oder im Begründungsakt vereinbart wurde; eine gewöhnliche Reglementsänderung genügt ' +
				'nicht. Sehen Sie deshalb nicht nur im Reglement nach, sondern auch im ' +
				'Begründungsakt, also in der Urkunde, mit der das Stockwerkeigentum errichtet wurde. ' +
				'Kam Ihre Klausel dort oder durch einen einstimmigen Beschluss zustande, dürfen Sie ' +
				'nach ihr auszählen; klären Sie das vor der Versammlung, nicht im Saal.'
			);
		case 'nur_verschaerfen':
			// Ab Fassung 2026-10-20 (Einsprache). Der Satz hängt am Rechtsgrund des
			// Knotens, und dafür gibt es den Kurztext oben; ohne Rechtssatz bricht
			// der Export ab, statt einen allgemeinen Satz an die falsche Norm zu hängen.
			throw new Error(
				`${knoten.id} trägt nur_verschaerfen, aber keinen Rechtssatz. Der Knoten braucht einen ` +
					'Rechtssatz und einen Kurztext in REGLEMENT_WEBSITE.'
			);
		case 'gesperrt_reglement':
			return (
				'Ob eine solche Klausel überhaupt gilt, ist umstritten. Klären Sie das vor der ' +
				'Versammlung, nicht im Saal.'
			);
		default:
			// Grenzfall und Kenntnisnahme: Der Vorbehalt hängt an der offenen
			// Einordnung beziehungsweise es gibt nichts zu beschliessen.
			return null;
	}
}

/**
 * **Was die Website unter den Weg der Einstimmigkeit setzt** (Lesarten Block 8,
 * aus der Prüfung der nachträglichen Zustimmung vom 22.10.2026). Die Anwendung
 * hält einen Beschluss ohne alle Zustimmungen als nicht zustande gekommen fest;
 * die Leserin der Website kann aber vor einer Verwaltung stehen, die ihn mit
 * Unterschriften danach für angenommen erklärt. Ohne Anfechtung gilt er dann
 * eher (Fachprüfung N-4; BGE 143 III 537 E. 4.2.4).
 *
 * **Wer bei einer Wohnung mit mehreren Berechtigten unterschreibt, sagt seit
 * der Fassung 2026-10-30 der Weg der Karte selbst** (Rz. 22 ad Art. 712o,
 * `WEG_MEHRERE` in `quorum-2026-10-30.ts`). Die Website nimmt den Satz dort
 * heraus und stellt ihn wie bisher als eigenen Absatz dahinter (Laienprüfung
 * L8-10; Codeprüfung Prüfschritt A4, N6).
 */
const WEG_ANFECHTUNG =
	'<strong>Wenn Sie nicht zugestimmt haben</strong> und der Beschluss trotzdem als angenommen ' +
	'festgehalten wird: Fechten Sie ihn vorsichtshalber beim Gericht an, in der Regel zuerst mit einem ' +
	'Gesuch an die Schlichtungsbehörde, innert eines Monats, nachdem Sie davon erfahren haben. Ein ' +
	'Schreiben an die Verwaltung genügt nicht. Ob der Beschluss auch ohne Anfechtung unwirksam ist, hängt ' +
	'vom Einzelfall ab; in einem Fall, in dem die nötige Einstimmigkeit fehlte, hat das Bundesgericht ihn ' +
	'als anfechtbar, nicht nichtig behandelt (ZGB Art. 75 i.V.m. Art. 712m Abs. 2; BGE 143 III 537 ' +
	'E. 4.2.1 und 4.2.4; SVIT-Kommentar Rz. 211, 213, 223 und 233a ad Art. 712m). ' +
	LINK_ANFECHTUNG;

/** Der Weg der Einstimmigkeit für die Website, mit dem Zusatz oben. */
function einstimmigkeitswegWebsite(k) {
	if (!k.einstimmigkeitsweg) return null;
	// Drei Absätze (Laienprüfung L8-10): was gilt und wie, wer unterschreibt,
	// was tut, wer nicht zugestimmt hat. `ersetzeGenau` bricht ab, wenn der
	// Satz nicht genau einmal im Weg steht.
	return [ersetzeGenau(text(k.einstimmigkeitsweg), ` ${text(WEG_MEHRERE)}`, ''), text(WEG_MEHRERE), WEG_ANFECHTUNG].join('<br><br>');
}

const abzug = {
	fassung: rw.fassung,
	quelle: 'versammlung/src/lib/rules/quorum-' + rw.fassung + '.ts',
	erzeugtDurch: 'versammlung/scripts/quorumsbaum-export.mjs',
	juristischGegengelesen: rw.juristischGegengelesen,
	/*
	 * **Die allgemeine Erklärung ist die zu Art. 647d** (F9, L3, H-2; Nacharbeit
	 * 15.11.2026). Die Website liest sie nur als Rückfall für Karten ohne eigene
	 * (`callback-api/server.js` Z. 1409), und das ist allein noch
	 * `k-baulich-nuetzlich`. Eine eigene Erklärung an der Karte schaltete dort
	 * `zaehlweiseOffen` ein (Z. 1414: Abweichung und eigene Erklärung) und damit
	 * das Zahlenbeispiel «sicher nach jeder Zählweise», wo das Bundesgericht
	 * entschieden hat. `KARTEN_647D` oben hält fest, dass keine andere Karte auf
	 * diesen Rückfall fällt.
	 */
	wortlautErklaerung: text(WORTLAUT_647D_WEBSITE),
	gemischteGeschaefte: text(rw.gemischteGeschaefte),
	ergebnistypen: rw.ergebnistypen.map((t) => ({
		typ: t.typ,
		kurz: t.kurz,
		bezeichnung: t.bezeichnung,
		formel: text(t.formel),
		stimmwirkung: text(t.stimmwirkungen.art === 'festgelegt' ? t.stimmwirkungen.wirkung : t.stimmwirkungen.satz)
	})),
	aeste: rw.aeste.map((a) => ({
		id: a.id,
		titel: text(a.titel),
		beschreibung: text(a.beschreibung),
		einstieg: a.einstieg
	})),
	fragen: rw.fragen.map((f) => ({
		id: f.id,
		text: text(f.text),
		hilfe: text(f.hilfe),
		// Lange Hilfen teilt der Kern an einer Satzgrenze (`teileHilfe`, 26.09.2026);
		// die Website zeigt den Rest unter «Mehr dazu». Geteilt wird der Quelltext,
		// damit keine Hervorhebung zerschnitten wird; `hilfe` bleibt für ältere
		// Abbilder der callback-api vollständig.
		...geteilteHilfe(f),
		antworten: f.antworten.map((a) => ({ id: a.id, text: text(a.text), ziel: a.ziel, hilfe: websiteHilfe(a) }))
	})),
	knoten: rw.knoten.map((k) => ({
		id: k.id,
		titel: text(k.titel),
		typ: k.typ,
		// Knoteneigene Formel (B-2): Wo die Kopfbasis von der Typformel
		// abweicht, zeigt die Karte diese statt der Typformel. An den Karten mit
		// einfachem oder qualifiziertem Mehr und 4b die Formel ohne «anwesenden und vertretenen» (F2).
		formel: FORMEL_KOEPFE_KARTEN.has(k.id)
			? formelKoepfeOffen()
			: FORMEL_EINFACH_KARTEN.has(k.id)
				? FORMEL_KOEPFE_EINFACH
				: text(k.formel),
		streitfrage: streitfrageRichtung(k.id) !== null,
		// «streng» oder «mild» (Lesarten Block 8); das Signet der Website richtet
		// sich danach. Ohne Streitfrage `null`.
		streitfrageRichtung: streitfrageRichtung(k.id),
		// Kennung der Lesart der Gemeinschaft, die diese Karte trägt; die Website
		// zeigt sie nicht, der Abzugswächter prüft daran.
		lesart: LESARTKARTEN.get(k.id) ?? null,
		// Auch hier ohne Gedankenstrich: Artikelangaben enthalten keinen, nur der
		// Prosa-Fall der Kenntnisnahme («keine, es wird nicht abgestimmt»).
		rechtsgrundlage: text(k.rechtsgrundlage),
		zustimmungBetroffenerNoetig: k.zustimmungBetroffenerNoetig,
		betroffeneErlaeuterung: text(k.betroffeneErlaeuterung),
		begruendung: text(k.begruendung),
		// Was gilt, wenn an der Versammlung eine Zustimmung fehlt (ab Fassung
		// 2026-10-29, nur Einstimmigkeit). Die Website zeigt das Feld seit
		// Lesarten Block 8 unter der Wirkung des Typs.
		einstimmigkeitsweg: einstimmigkeitswegWebsite(k),
		beispiele: (k.beispiele ?? []).map(text),
		hinweise: mitVerweisen(k.id, mitAufteilung(k.id, (k.hinweise ?? []).filter((h) => !NUR_ANWENDUNG.has(h)).map(text))),
		empfehlung: text(k.empfehlung),
		wortlautAbweichung: k.wortlautAbweichung === true,
		/*
		 * «Wortlaut und Rechtsprechung» je Karte (Fassung 2026-11-14, Endfassung
		 * Block C, Abschnitt 4): an Art. 647a Abs. 2, 647b Abs. 1, 647c und 647e
		 * Abs. 2 die Fassung 4b, wie Votum unter der Vorgabe; die Website kennt
		 * keine Einstellung. Ab der Fassung 2026-11-15 ohne «so rechnet Votum» am
		 * Satz zu den Enthaltungen (`ENTHALTUNG_SATZ_WEBSITE`): Die Website nennt
		 * Votum nicht. Seit den Befunden vom 15.11.2026 mit den Sätzen der Website
		 * zum sicheren Weg und zum Bundesgericht (`wortlautErklaerungWebsite`).
		 * Art. 647d trägt keine eigene; dort gilt die allgemeine des Abzugs
		 * (`WORTLAUT_647D_WEBSITE`, Grund oben am Feld).
		 */
		wortlautErklaerung: artikel4b(k) ? text(wortlautErklaerungWebsite(artikel4b(k))) : null,
		reglementshinweis: reglementshinweis(k)
	}))
};

pruefeUmformulierungen();

/*
 * **Die Wartezeit nach Ablauf der Anfechtungsfrist** (Website-Prüfung
 * `quellen/pruefung/berichte/2026-11-17-website-wartezeit-nach-frist-*-runde3.md`,
 * Befund M1 der Fachprüfung zur Fassung 2026-11-17). Ein Schlichtungsgesuch vom
 * letzten Tag der Frist kommt erst mit der Vorladung an; «einige Tage» genügen
 * nicht. Der Satz davor heisst «nicht vor Ablauf», dahinter steht an der Stelle,
 * die auf der Karte zuoberst erscheint, der Kernsatz K, an jeder weiteren die
 * Kurzform KK. Zuoberst heisst in der Reihenfolge der Karte, nicht der Daten:
 * «Wortlaut und Rechtsprechung» vor «Und Ihr Reglement?» vor «Gut zu wissen».
 * Folgt ein Satz «Das gilt auch, wenn …», kommt der Zusatz hinter ihn (Fachprüfung
 * Runde 2). Die Karte `k-reglement-quoren` trägt K schon im Regelwerk, seit
 * der Fassung 2026-11-21 (`QUOREN_FRIST`), nachgezogen in 2026-12-05 und
 * 2026-12-10; nicht an `k-reglement-beschlussfaehigkeit`,
 * Hinweis 5 (Fachprüfung W-F-4), den keine der Formen trifft.
 *
 * **Nach dem Text, nicht an den Konstanten:** Dieselbe Konstante steht auf
 * mehreren Karten, und ob sie dort zuoberst steht, entscheidet die Karte. Die
 * Probe darunter hält fest, an welchen Karten wie oft ersetzt wird; ändert sich
 * eine Konstante oben, bricht der Export ab, statt still eine Stelle zu verlieren.
 */
const WARTEN_FORMEN = [
	['erst einige Tage nach Ablauf dieser Frist aus.', 'nicht vor Ablauf dieser Frist aus.'],
	['erst einige Tage nach Ablauf dieser Frist an.', 'nicht vor Ablauf dieser Frist an.'],
	['erst einige Tage nach Ablauf dieser Frist.', 'nicht vor Ablauf dieser Frist.'],
	[
		`erst nach Ablauf der Anfechtungsfrist von einem Monat aus; ${FRISTBEGINN}.`,
		`nicht vor Ablauf der Anfechtungsfrist von einem Monat aus; ${FRISTBEGINN}.`
	],
	['erst nach Ablauf der Anfechtungsfrist aus.', 'nicht vor Ablauf der Anfechtungsfrist aus.']
];
const DAS_GILT_AUCH = ' Das gilt auch, wenn ';
/** Die Felder einer Karte in der Reihenfolge, in der die Website sie zeigt. */
const SICHTBAR = ['wortlautErklaerung', 'reglementshinweis', 'hinweise'];
/** Je Karte, wie oft der Zusatz gesetzt wird (Probe; Website-Prüfung, Runde 2, Laien 6). */
const WARTEN_ERWARTET = {
	// 3 ab der Fassung 2026-12-03: der Vollzug bei unklarer strengerer Regel (`STRENGER_UNKLAR_NOTWENDIG`, Nr 133).
	'k-baulich-notwendig': 3,
	'k-baulich-nuetzlich': 1,
	'k-baulich-luxurioes-ausweg': 2,
	'k-bewirtschaftung-waehlen-erweitert': 1,
	'k-bewirtschaftung-erweitert': 4,
	'k-prozessfuehrung': 1,
	'k-benutzungsweise': 2,
	'k-grenzfall-nutzung': 1,
	'k-verwaltung-wichtig': 3,
	'k-zustaendigkeit-gewoehnlich': 2,
	'k-reglement-beschlussfaehigkeit': 1,
	'k-erneuerungsfonds-entnahme': 1
};

/** Ein Absatz mit fettem Anfang, wie «Wenn Sie nicht zugestimmt haben» (ab der Fassung 2026-11-23). */
const ABSATZ = '<br><br>';
const fett = ({ vorspann, text }) => `<strong>${vorspann}</strong>${text.slice(vorspann.length)}`;
/**
 * Was an einer Karte mit Fallteil an die Stelle von « K» tritt: die Absätze vor K, K als eigener
 * Absatz, der Absatz nach K und eine Leerzeile vor dem Rest des Kastens (Laien L2-1, L3-3).
 */
const mitFallteil = (id) =>
	`${ABSATZ}${VOR_K[id].map(fett).join(ABSATZ)}${ABSATZ}${WARTEZEIT_K}${ABSATZ}${fett(NACH_K[id])}${ABSATZ}`;

function mitWartezeit(knoten) {
	let gesetzt = (knoten.hinweise ?? []).some((h) => h.includes(WARTEZEIT_K)) ? 1 : 0;
	let neu = 0;
	const ersetze = (t) => {
		if (typeof t !== 'string') return t;
		let aus = t;
		let ab = 0;
		for (;;) {
			let treffer = null;
			for (const [alt, ersatz] of WARTEN_FORMEN) {
				const i = aus.indexOf(alt, ab);
				if (i !== -1 && (treffer === null || i < treffer.i)) treffer = { i, alt, ersatz };
			}
			if (!treffer) return aus;
			aus = aus.slice(0, treffer.i) + treffer.ersatz + aus.slice(treffer.i + treffer.alt.length);
			let stelle = treffer.i + treffer.ersatz.length;
			if (aus.startsWith(DAS_GILT_AUCH, stelle)) {
				const ende = aus.indexOf('.', stelle + DAS_GILT_AUCH.length);
				if (ende === -1) throw new Error(`Wartezeit an «${knoten.id}»: Der Satz «Das gilt auch, wenn …» endet nicht.`);
				stelle = ende + 1;
			}
			// An drei Karten der Fallteil als eigene Absätze vor K, die sagen, was dort nicht warten muss
			// (`VOR_K`, ab der Fassung 2026-11-23; Website-Prüfung am Abzug 2026-11-22, Laien L2-1, Fach
			// F2-2), und als Absatz direkt nach K, was bei einem Gesuch gilt (`NACH_K`, Laien L3-3).
			// K bleibt zeichengleich. Der Rest des Kastens beginnt dann ohne Leerzeichen.
			const fall = gesetzt === 0 && VOR_K[knoten.id];
			if (fall && !aus.startsWith(' ', stelle)) {
				throw new Error(`Wartezeit an «${knoten.id}»: Nach dem Fallteil folgt kein weiterer Satz.`);
			}
			const zusatz = fall ? mitFallteil(knoten.id) : ` ${gesetzt === 0 ? WARTEZEIT_K : WARTEZEIT_KK}`;
			gesetzt += 1;
			neu += 1;
			aus = `${aus.slice(0, stelle)}${zusatz}${aus.slice(fall ? stelle + 1 : stelle)}`;
			ab = stelle + zusatz.length;
		}
	};
	const ergebnis = { ...knoten };
	for (const feld of SICHTBAR) {
		ergebnis[feld] = Array.isArray(knoten[feld]) ? knoten[feld].map(ersetze) : ersetze(knoten[feld]);
	}
	if (neu !== (WARTEN_ERWARTET[knoten.id] ?? 0)) {
		throw new Error(`Wartezeit an «${knoten.id}»: ${neu}-mal gesetzt statt ${WARTEN_ERWARTET[knoten.id] ?? 0}-mal.`);
	}
	return ergebnis;
}
abzug.knoten = abzug.knoten.map(mitWartezeit);
for (const id of Object.keys(VOR_K)) {
	const kasten = abzug.knoten.find((k) => k.id === id)?.wortlautErklaerung ?? '';
	const folge = `nicht vor Ablauf dieser Frist aus.${mitFallteil(id)}Enthaltungen zählen`;
	const n = JSON.stringify(abzug).split(JSON.stringify(mitFallteil(id)).slice(1, -1)).length - 1;
	if (n !== 1 || !kasten.includes(folge)) {
		throw new Error(
			`Fallteil an «${id}»: ${n}-mal im Abzug, statt einmal im Kasten zwischen «… nicht vor Ablauf dieser Frist aus.» und «Enthaltungen zählen …».`
		);
	}
}
// **Die Ermächtigung im Voraus auf der Website ohne die Sätze nur für die Anwendung** (Fassung
// 2026-11-24, Codeprüfung): Die sagt dort der Kasten darunter; trüge sie die Begründung auch, stünde
// der Streit zweimal auf der Karte. `pruefeUmformulierungen` sieht das nicht, es prüft nur den Schlüssel.
{
	const begruendung = abzug.knoten.find((k) => k.id === 'k-prozessfuehrung')?.begruendung ?? '';
	// Auch der Satz der Anwendung ab 2026-12-01 (`NUR_ANWENDUNG`), sonst prüfte die Probe nur den alten (Codeprüfung K5 G6, N3).
	if (
		!begruendung.includes(IM_VORAUS) ||
		begruendung.includes(IM_VORAUS_NUR_ANWENDUNG.trim()) ||
		begruendung.includes(IM_VORAUS_NUR_ANWENDUNG_2026_12_01)
	) {
		throw new Error('Ermächtigung im Voraus: Die Begründung von «k-prozessfuehrung» trägt auf der Website nicht genau den Satz für die Website.');
	}
}
// **Pfandrecht, eigener Beschluss und Traktandum genau einmal auf der Website** (Fassung 2026-12-02, F-1): im
// Kasten (`VOR_K`), nicht dazu in der Begründung, die sie in der Anwendung trägt. Gezählt wird je Satz über den
// ganzen Abzug, im Wortlaut der Website und in dem der Anwendung; so wird die Probe auch rot, wenn jemand das Paar
// der Begründung oben entfernt und die Anwendung ihren Wortlaut auf die Website trägt. Passt nur sein Schlüssel
// nicht mehr, wirft schon `pruefeUmformulierungen` (Codeprüfung F-1, N1).
{
	const ganz = JSON.stringify(abzug);
	const zahl = (satz) => ganz.split(JSON.stringify(satz).slice(1, -1)).length - 1;
	const kasten = (VOR_K['k-prozessfuehrung'] ?? []).find((a) => a.vorspann === 'Bei ausstehenden Beiträgen')?.text ?? '';
	const website = [...saetzeVon(PFANDRECHT).slice(1), ...saetzeVon(TRAKTANDUM).slice(1)];
	const anwendung = saetzeVon(F1_ANWENDUNG);
	const falsch = [
		...website.filter((s) => zahl(s) !== 1 || !kasten.includes(s)).map((s) => `«${s}» ${zahl(s)}-mal statt einmal im Kasten`),
		...anwendung.filter((s) => !website.includes(s) && zahl(s) !== 0).map((s) => `«${s}» der Anwendung ${zahl(s)}-mal`),
		...saetzeVon(NR47_ANWENDUNG)
			.filter((s) => zahl(s) !== 0)
			.map((s) => `«${s}» steht im Abzug (nur Anwendung, Nr 47)`)
	];
	// Ab 2026-12-03 hinter dem Traktandum die mehreren Säumigen (F1-L-4), auf beiden Seiten derselbe Wortlaut.
	const mehrere = saetzeVon(MEHRERE_SAEUMIGE).length;
	if (website.length !== 3 + mehrere || anwendung.length !== 3)
		falsch.push(`Satzzahl ${website.length} und ${anwendung.length} statt ${3 + mehrere} und 3`);
	if (falsch.length) throw new Error(`F-1 auf der Website: ${falsch.join('; ')}.`);
}
// **Der Hinweis zur Offerte auf der Website** (Fassung 2026-11-25, Codeprüfung): genau einmal, an der Wahl
// mit erweiterten Kompetenzen; der Wortlaut der Anwendung (`OFFERTE`) gehört nicht auf die Website.
{
	const n = JSON.stringify(abzug).split(JSON.stringify(OFFERTE_WEBSITE).slice(1, -1)).length - 1;
	const an = abzug.knoten.find((k) => k.id === 'k-bewirtschaftung-waehlen-erweitert')?.hinweise ?? [];
	if (n !== 1 || !an.includes(OFFERTE_WEBSITE) || JSON.stringify(abzug).includes('also im Entwurf des Verwaltungsvertrags, können Sie')) {
		throw new Error(`Hinweis zur Offerte: ${n}-mal im Abzug, statt einmal als Hinweis an «k-bewirtschaftung-waehlen-erweitert».`);
	}
}
const nochEinigeTage = JSON.stringify(abzug).match(/.{0,80}einige Tage nach Ablauf.{0,40}/);
if (nochEinigeTage) throw new Error(`«einige Tage nach Ablauf» steht noch im Abzug: «${nochEinigeTage[0]}»`);

/*
 * **Kein Gedankenstrich im Abzug** (Website-Abzug E4, 11.11.2026). `text()`
 * entfernt «—» aus dem Wortlaut der Fassung, nicht aus dem Ersatz in
 * `UMFORMULIERUNGEN` und nicht aus den Kurztexten; mit E1 ging so erstmals ein
 * Strich in den erzeugten Abzug, und kein Lauf merkte es. Gesucht wird der
 * Geviertstrich und der Halbgeviertstrich mit Leerzeichen; der Bis-Strich ohne
 * Leerzeichen («Rz. 78–80») ist erlaubt, wie in `_tools/content-check.py` der
 * Website (Codeprüfung E4, G1).
 */
const KEIN_GEDANKENSTRICH = /—| – /;
const mitStrich = JSON.stringify(abzug).match(new RegExp(`.{0,60}${KEIN_GEDANKENSTRICH.source}.{0,30}`));
if (mitStrich) throw new Error(`Gedankenstrich im Website-Abzug: «${mitStrich[0]}»`);

/*
 * **Keine Wortdopplung im Abzug** (Fassung 2026-11-22, Meldung der Website vom 18.11.2026,
 * Punkt 3): «kann sie sie vor der Wahl zurücknehmen» brach den Prüflauf der Website, weil
 * ihr Inhaltswächter jede Dopplung als halb angewandte Ersetzung meldet. Dieselbe Regel wie
 * `pruefe_dopplungen` in `_tools/content-check.py` der Website: zwei gleiche Wörter
 * hintereinander, ohne Komma dazwischen, «Sie sie» (Anrede und Fürwort) ausgenommen.
 */
// Die Wortgrenzen ausgeschrieben: In JavaScript gehört «ü» nicht zu `\w` und `\b`, in Python
// schon; sonst wäre «zur Zurückhaltung» eine Dopplung.
const DOPPLUNG = /(?<![\p{L}\d_])([A-Za-zÄÖÜäöüß]{2,})\s+\1(?![\p{L}\d_/-])/giu;
const abzugText = JSON.stringify(abzug);
const dopplungen = [...abzugText.matchAll(DOPPLUNG)].filter((t) => {
	const [a, b] = t[0].split(/\s+/);
	return !(t[1].toLowerCase() === 'sie' && a !== b);
});
if (dopplungen.length > 0) {
	throw new Error(
		`Wortdopplung im Website-Abzug: ${dopplungen.map((t) => `«${abzugText.slice(Math.max(0, t.index - 60), t.index + t[0].length + 20)}»`).join(', ')}`
	);
}

const zeichen = fremdeAuszeichnung(abzug);
if (zeichen.length > 0) {
	throw new Error(`Fremde Auszeichnung im Website-Abzug, die Website setzt ihn per innerHTML: ${zeichen.join(', ')}`);
}

process.stdout.write(JSON.stringify(abzug, null, '\t') + '\n');
