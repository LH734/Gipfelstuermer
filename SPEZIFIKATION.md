# Gipfelstürmer: Spezifikation für die Umsetzung mit Claude Code

Stand 07.12.2026 · Physik Klasse 7 · Gymnasium Walter Gropius Dessau

## 1. Ziel und Einsatz

Ein Lernspiel zu Gewichtskraft, Arbeit, Energie, Wirkungsgrad und Leistung. Die Schülerinnen
und Schüler verwechseln Größen, Formelzeichen und Einheiten, rechnen mit der Masse statt der
Gewichtskraft, rechnen Einheiten nicht um und erkennen gegebene und gesuchte Größen nicht im
Aufgabentext. Das Spiel trainiert genau diese Fehler und gibt zu jedem typischen Fehler eine
gezielte Rückmeldung.

- **Einsatz:** im Unterricht auf den Tablets der Schule, gut 30 Minuten. Wer früher fertig ist,
  spielt die Zusatzroute (etwa 8 Minuten).
- **Klasse 7**, keine Anmeldung, keine personenbezogenen Daten.
- **Vorbild:** die digitale Lerntheke GK 12 (Technik, Zahlenprüfung, Datenformat), aber ohne
  Diagnose, ohne Probetest, ohne BE und Notenpunkte. Es gibt nur Aufgabenpakete als Spiel.
- **Rahmen Bergtour:** Basislager Gewichtskraft, Lager 1 Arbeit, Lager 2 Energie, Lager 3
  Wirkungsgrad, Lager 4 Leistung, Gipfel (gemischt), Zusatzroute.
- **Rechnungen:** mit Taschenrechner, Nebenrechnungen im Hefter. Die App fragt Zwischen- und
  Endergebnisse ab.

## 2. Technik

- Statische Web-App aus HTML, CSS und JavaScript, ohne Server und ohne Datenbank. Kein
  Framework, sofern nichts dagegen spricht.
- Hosting auf **GitHub Pages**. Das Repo legt Lukas an, zum Beispiel `lh734/Gipfelstuermer`.
- **Offline-fähig:** Ein Service Worker cacht alle Dateien, denn das Schul-WLAN ist
  unzuverlässig. Eigener Cache-Name `gipfelstuermer-<version>`, der Service Worker löscht nur
  eigene alte Caches (auf `lh734.github.io` liegen auch Hausduell und Lerntheken).
- **Formeln:** KaTeX lokal im Repo, nicht über ein CDN. In `spiel.json` stehen Formeln in
  `$…$` und werden mit dem Auto-Render von KaTeX gesetzt. Auch Karten, Bausteine,
  Antwortoptionen und Fehlerhinweise können LaTeX enthalten.
- **Fortschritt:** nur im `localStorage` unter dem Schlüssel `gipfelstuermer-k7`, jeder Zugriff
  in try/catch. Fällt der Speicher aus, läuft das Spiel trotzdem (dann ohne Fortschritt).
  Kein Fortschritts-Code nötig.
- Kein Tracking, keine externe Analyse, keine Cookies, keine Schriftarten aus dem Netz.

## 3. Datenquelle `spiel.json`

Die Datei erzeugt `spiel_inhalt.py`: 7 Welten, 21 Level, 63 Teilaufgaben. **Inhalte nur über
das Python-Skript ändern.** Es rechnet alle Zahlen nach und prüft die Schreibregeln.

```text
meta          { titel, untertitel, klasse, stand, ortsfaktor: 9.81, toleranz_rel: 0.01,
                hinweis_rechnen, regeln { sterne, freischalten, rueckmeldung, serie } }
welten[]      { id: "G"|"A"|"E"|"N"|"L"|"X"|"Z", name, lager, thema, merke[] }
              Reihenfolge im Array = Reihenfolge auf dem Berg. "X" ist der Gipfel,
              "Z" die Zusatzroute.
level[]       { id: "G1"…, welt, art, titel, minuten, kontext, abbildung: null | {typ, …},
                teile[], fehlerbilder[] }
teile[]       { id: "a"…, text, pruefung {typ, …}, hilfen[] (1 oder 2), loesung[] }
fehlerkatalog[] { id: "F1"…, kurz, beispiel, wo }   (nur für die Lehreransicht)
```

`art` ist die Spielform für die Anzeige: Memory, Blitzrunde, Mission, Konfusius, Kette, Bild,
Gipfel.

## 4. Prüfungsarten (`pruefung.typ`)

### `zahl`
Felder: `wert`, `einheit`, `toleranz_rel`, `fehler[] { wert, hinweis }`.

- Die Einheit steht fest neben dem Eingabefeld. Ist `einheit` leer, steht dort „(ohne
  Einheit)“. Tippt jemand die Einheit mit ein („90 %“, „58,86 N“), wird sie ignoriert.
- Gelesen werden Komma und Punkt als Dezimalzeichen, Leerzeichen als Tausendertrennung
  („19 620“) und negative Zahlen.
- **Mehrdeutiger Punkt:** Steht ein Punkt vor genau drei Ziffern und gibt es kein Komma
  („19.620“, „2.207,25“), gelten beide Lesarten (Tausenderpunkt und Dezimalpunkt). Richtig ist
  die Eingabe, wenn eine der beiden Lesarten richtig ist.
- **Richtig**, wenn |Eingabe − wert| ≤ toleranz_rel · |wert|.
- **Typischer Fehler:** Liegt die Eingabe innerhalb derselben Toleranz bei einem Wert aus
  `fehler[]`, erscheint dessen `hinweis`. Das ist der wichtigste Teil des Spiels.
- **Einheitenfehler:** Sonst, wenn die Eingabe um den Faktor 10, 60, 100, 1 000 oder 3 600
  (oder den Kehrwert) daneben liegt: „Prüfe die Einheiten: Minuten in Sekunden, Kilo in die
  Grundeinheit, Gramm in Kilogramm.“
- Sonst: „Noch nicht richtig.“

### `auswahl`
Felder: `optionen[]`, `richtig[]`, `mehrfach`.
- **Optionen bei jeder Anzeige mischen.** In der JSON steht die richtige Antwort meist an
  erster Stelle. Ausnahme: Bei der Achterbahn (E2) sind die Optionen Buchstaben, sie werden
  alphabetisch sortiert angezeigt (A, B, C).
- Bei `mehrfach` Checkboxen und ein Knopf „Prüfen“. Richtig ist nur die exakt richtige Menge.
- Ohne `mehrfach` wird direkt beim Antippen geprüft.

### `zuordnen` (Memory)
Felder: `spalten[]` (2 oder 3 Überschriften), `zeilen[][]` (die richtigen Zeilen).
- Darstellung: je Spalte ein Stapel Karten, jede Spalte für sich gemischt.
- Die Schülerin tippt in jeder Spalte eine Karte an. Ist die Kombination eine richtige Zeile,
  rasten die Karten zu einer grünen Zeile zusammen. Sonst wackeln sie kurz und lösen sich
  wieder, das zählt als Fehlversuch.
- **Karten mit gleichem Text sind austauschbar** (zum Beispiel zweimal „J“ in N1).
- Achtung, gewollte Falle: Der Buchstabe W kommt als Formelzeichen $W$ (kursiv, Arbeit) und als
  Einheit W (aufrecht, Watt) vor. Formelzeichen stehen in der JSON immer in `$…$`, Einheiten nie.
  KaTeX setzt Formelzeichen kursiv, Einheiten bleiben aufrecht. Das muss so bleiben.
- Fertig, wenn alle Zeilen gefunden sind.

### `geg_ges` (Größen-Detektiv)
Felder: `angaben[] { text, groesse }`, `symbole[]`, `gesucht`.
- Jeder `text` kommt im `kontext` des Levels genau einmal vor. Diese Stellen werden im Kontext
  als antippbare Markierung hervorgehoben.
- Antippen öffnet eine Auswahl der `symbole` (als KaTeX). Kommt in `angaben` die Größe
  „wird nicht gebraucht“ vor, steht diese Option zusätzlich in der Auswahl.
- Darunter: „Gesucht ist:“ mit derselben Symbolauswahl.
- Unter dem Kontext entsteht dabei live die Zeile „geg.: m = 250 kg, … ges.: W“, so wie im
  Hefter.
- „Prüfen“ wertet alles zusammen aus. Falsche Zuordnungen werden rot markiert und können
  geändert werden. Jeder Prüfversuch mit Fehler zählt als ein Fehlversuch.

### `formel` (Formel legen)
Felder: `bausteine[]`, `loesungen[][]`.
- Bausteine als Kacheln unten. Antippen legt die Kachel in die Formelzeile, Antippen in der
  Zeile nimmt sie wieder heraus. Jede Kachel ist mehrfach verwendbar.
- „Prüfen“: richtig, wenn die gelegte Folge genau einer Folge aus `loesungen` entspricht.
- Die Rechenzeichen „·“ und „:“ sowie „=“ sind eigene Kacheln.

### `reihenfolge` (Kette)
Felder: `elemente[]` (in der richtigen Reihenfolge).
- Gemischt anzeigen. Die Schüler tippen die Elemente in der richtigen Reihenfolge an, sie
  wandern in eine Kette mit Pfeilen. Zurücknehmen durch Antippen in der Kette.
- „Prüfen“: richtig nur bei exakt der Reihenfolge aus der JSON.

### `fehlersuche` (Konfusius)
Felder: `zeilen[]`, `falsch` (Index der fehlerhaften Zeile).
- Die Rechnung von Konfusius steht Zeile für Zeile da. Antippen einer Zeile prüft sofort.
- Falsche Zeile getroffen: grün. Sonst: „Diese Zeile stimmt. Suche weiter.“ (Fehlversuch).

## 5. Ablauf und Oberfläche

1. **Start:** Titel „Gipfelstürmer“, Untertitel, ein Satz zur Bedienung und
   `meta.hinweis_rechnen`. Knopf „Aufbruch“ (beim ersten Mal) bzw. „Weiter“.
2. **Karte:** ein Bergpfad als SVG von unten nach oben mit sieben Stationen (Basislager bis
   Gipfel, die Zusatzroute als Abzweig). Jede Station zeigt Name, Sterne (erreicht / möglich)
   und den Zustand: gesperrt, offen, geschafft.
3. **Freischalten:** Ein Lager öffnet sich, wenn alle Level des vorigen Lagers geschafft sind.
   Die Zusatzroute öffnet sich nach dem Gipfel. Innerhalb eines Lagers sind alle Level offen.
   Unter `?lehrer=1` lässt sich alles freischalten.
4. **Lager:** oben die Merkkarte der Welt (`merke[]`, einklappbar), darunter die Level als
   Kacheln mit Spielform, Titel und Sternen.
5. **Level:**
   - Oben Titel und Spielform, darunter `kontext` und gegebenenfalls die Abbildung.
   - Die Teile kommen nacheinander. Ein erledigter Teil bleibt kurz sichtbar und klappt dann zu
     einer Zeile mit Haken zusammen.
   - Knopf „Hilfe“: zeigt die nächste Hilfe aus `hilfen[]`.
   - Rückmeldung: Der erste und zweite Fehlversuch zeigen den passenden Hinweis (Abschnitt 4).
     Nach dem zweiten Fehlversuch erscheint zusätzlich die nächste Hilfe. Nach dem dritten
     Fehlversuch wird die Lösung (`loesung[]`) gezeigt und der Teil gilt als erledigt.
   - Nach jedem richtig gelösten Teil wird kurz die Lösung eingeblendet, damit der Rechenweg
     sichtbar ist.
6. **Sterne je Level:** gezählt werden Fehlversuche und genutzte Hilfen über alle Teile.
   0: drei Sterne · 1 oder 2: zwei Sterne · mehr: ein Stern. Wird ein Level wiederholt, zählt
   das beste Ergebnis.
7. **Serie:** Fünf Teile in Folge im ersten Versuch und ohne Hilfe geben einen Bonusstern
   (angezeigt auf der Karte, getrennt von den Levelsternen). Danach beginnt die Zählung neu.
8. **Gipfel erreicht:** Abschlussbildschirm mit allen Sternen, je Lager einzeln. Darunter der
   Hinweis auf die Zusatzroute. Dieser Bildschirm eignet sich zum Vorzeigen.
9. **Neu starten:** auf der Startseite, mit Sicherheitsabfrage. Löscht nur den eigenen
   Speicherschlüssel.
10. **Lehreransicht `?lehrer=1`:** alle Level mit Lösungen, Fehlerhinweisen und dem
    Fehlerkatalog, Schalter „alles freischalten“. Keine Auswertung über Geräte hinweg, weil
    kein Server da ist.

## 6. Gestaltung

- **Tablet zuerst** (quer und hoch), funktioniert auch bei 360 px Breite ohne waagerechtes
  Scrollen. Touch-Ziele mindestens 44 px.
- **Spielerisch, aber ruhig:** Bergkarte, Sterne, dezente Animationen beim Freischalten und bei
  richtigen Antworten (höchstens 400 ms). Keine Figuren, keine Emojis, keine Töne.
- Farben je Lager unterscheidbar. Richtig ist ein grüner, falsch ein roter Rand, immer
  zusätzlich mit Text (nicht nur Farbe).
- Formelzeichen und Einheiten groß genug für die Tablets: Formeln in KaTeX in Textgröße,
  in den Formelkacheln größer.
- **Sprache:** Deutsch, Du-Anrede. Schreibregeln für alle Texte der App: keine Gedankenstriche
  im Satz, kein Komma vor „und“, keine Semikolons, nichts Umgangssprachliches, keine
  Quellenangaben, nie das Wort „Hausaufgabe“.
- Schrift: System-Sans.

## 7. Abbildungen (SVG, im Code gezeichnet)

| `typ` | Felder | Darstellung |
|---|---|---|
| `achterbahn` | `punkte` {A, B, C: Beschreibung} | Bahn im Profil: Start A oben links auf dem höchsten Hügel mit Wagen, Senke B als tiefster Punkt, zweiter Hügel C niedriger als A. Punkte als Kreise mit Buchstaben. Keine Energiebeschriftung, die ist die Aufgabe. |
| `fluss` | `auf`, `nutz`, `rest` | Energieflussdiagramm wie im Hefter: Kasten „aufgewandte Energie“ mit dem Text aus `auf` („?“), Pfeil nach rechts „nutzbare Energie“ mit `nutz`, Pfeil nach unten abgezweigt „nicht nutzbare Energie“ mit `rest`. Pfeilbreiten im Verhältnis der Zahlen in `nutz` und `rest` (hier 30 zu 70). |

## 8. Fachliche Konventionen (nicht ändern)

- Ortsfaktor $g = 9{,}81\,\tfrac{N}{kg}$, Ergebnisse auf zwei Nachkommastellen (wie in der
  Leistungskontrolle). Ergebnisse mit $g = 10\,\tfrac{N}{kg}$ stehen in `fehler[]` und werden
  mit Hinweis zurückgegeben.
- Schreibweise nach Hefter: $F_G$, $m$, $g$, $W$, $F$, $s$, $E$, $E_{auf}$, $E_{nutz}$,
  $E_{therm}$, $\eta$, $P$, $t$. Einheiten N, kg, N/kg, J, kJ, W, kW, s, min, m.
- Lage- und Bewegungsenergie werden nur qualitativ behandelt. Keine Formel für die Lage- oder
  Bewegungsenergie in Texten oder Hilfen ergänzen.
- Energie wird umgewandelt, nicht verbraucht. „Energieverlust“ kommt nicht vor.

## 9. Abnahme und Tests

- **JSON-Prüfung beim Laden:** IDs eindeutig, jede `welt` vorhanden, `richtig`- und
  `falsch`-Indizes gültig, jede `geg_ges`-Angabe kommt im Kontext genau einmal vor. Bei einem
  Fehler erscheint eine sichtbare Fehlermeldung statt einer leeren Seite.
- **Unit-Tests Zahleneingabe:** Komma, Punkt, Leerzeichen, mehrdeutiger Punkt, mitgetippte
  Einheit, Toleranz, Erkennung der `fehler[]`-Werte, Faktor 10, 60, 100, 1 000, 3 600 und
  Kehrwerte. Für jede `zahl`-Teilaufgabe: der richtige Wert wird angenommen, jeder Wert aus
  `fehler[]` liefert genau seinen Hinweis.
- **Unit-Tests Spielregeln:** Sterne (0, 1, 2, 3 und mehr Fehlversuche), Serie, Freischalten
  der Lager, Zusatzroute erst nach dem Gipfel, bestes Ergebnis bei Wiederholung.
- **Playwright-Durchlauf** über alle 21 Level mit den Lösungen aus der JSON: jeder Teil wird
  richtig gewertet, KaTeX ohne Fehler, Abbildungen sichtbar, am Ende ist der Gipfel erreicht.
- **Offline-Test:** Seite laden, Netzwerk aus, neu laden, das Spiel läuft.
- **Bildschirmgrößen:** Tablet quer (1024 × 768), Tablet hoch (768 × 1024), Handy (360 × 740).
  Kein waagerechtes Scrollen, Karten und Kacheln vollständig sichtbar.
- **Screenshots** für Lukas: Start, Karte mit teilweise freigeschalteten Lagern, je eine
  Aufgabe jeder Spielform, eine Fehler-Rückmeldung, Gipfel-Bildschirm.
