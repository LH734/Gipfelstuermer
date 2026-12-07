# Gipfelstürmer

Lernspiel Physik Klasse 7 zu Gewichtskraft, Arbeit, Energie, Wirkungsgrad und Leistung.
Statische Web-App (HTML, CSS, JavaScript) ohne Server, offline-fähig, für GitHub Pages.

- Spiel: `index.html`
- Lehreransicht: `index.html?lehrer=1`
- Testseite je Prüfungsart: `tests/seiten/pruefungsarten.html?typ=zahl`

## Inhalte ändern

Inhalte nur in `spiel_inhalt.py` ändern, dann die JSON neu erzeugen:

```bash
python3 spiel_inhalt.py spiel.json
```

Das Skript rechnet alle Zahlen nach, prüft die Schreibregeln und setzt Einheiten in Formeln
aufrecht (`\mathrm{…}`), damit KaTeX sie nicht kursiv wie Formelzeichen setzt.

**Danach in `sw.js` die `VERSION` erhöhen** (zum Beispiel `1.0.0` auf `1.0.1`). Sonst zeigen
Tablets, die das Spiel schon einmal geladen haben, weiter die alte Fassung aus dem Cache.

## Aufbau

| Datei | Inhalt |
|---|---|
| `js/zahl.js` | Zahleneingabe lesen und prüfen (Komma, Punkt, Leerzeichen, Einheit, Fehlerwerte, Faktoren) |
| `js/regeln.js` | Sterne, Serie, Freischalten, Ablauf eines Teils |
| `js/daten.js` | `spiel.json` laden und prüfen |
| `js/teile.js` | die sieben Prüfungsarten |
| `js/abbildungen.js` | Achterbahn und Energieflussdiagramm als SVG |
| `js/app.js` | Start, Karte, Lager, Level, Gipfel |
| `js/lehrer.js` | Lehreransicht |
| `js/speicher.js` | Fortschritt im `localStorage` unter `gipfelstuermer-k7` |
| `sw.js` | Service Worker, Cache `gipfelstuermer-<VERSION>` |
| `lib/katex/` | KaTeX 0.19 lokal (nur woff2-Schriften) |

## Tests

Einmalig: `npm install` (lädt KaTeX und Playwright, nur für die Entwicklung).

```bash
npm test
```

```bash
npx playwright test
```

Die Playwright-Tests nutzen das installierte Google Chrome und laufen in drei Größen
(1024 × 768, 768 × 1024, 360 × 740). Die Screenshots landen in `abnahme/screenshots/`
(nicht im Repo).

## Entscheidungen über die Spezifikation hinaus

- Memory: Ab dem dritten Fehlversuch rastet bei jedem weiteren Fehlversuch eine richtige Zeile
  ein. Die ganze Lösung wird dort nicht auf einmal gezeigt.
- Nur Hilfen über den Knopf zählen für die Sterne. Die Hilfe nach dem zweiten Fehlversuch
  erscheint von selbst und zählt nicht zusätzlich.
- Ein erledigter Teil zeigt die Lösung und klappt über den Knopf „Weiter“ zu einer Zeile mit
  Haken zusammen. Antippen der Zeile zeigt die Lösung wieder.
- Die Serie läuft über Levelgrenzen hinweg weiter.
- „0.980“ gilt nur als 0,98 (führende Null), nicht als Tausenderpunkt.
