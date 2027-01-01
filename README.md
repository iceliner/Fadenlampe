# Rippen-Generator V22

Konfigurator für Fadenlampen aus dem 3D-Drucker: Form wählen oder zeichnen, Maße einstellen, STL exportieren.
Lampenarten: Tischlampe, kleine Tischlampe, Hängelampe, Standleuchte.

**Starten:** `index.html` doppelklicken. Alles ist eingebettet, kein Server und kein Internet nötig.

## Als Webseite

Im Repository unter **Settings > Pages** bei „Deploy from a branch“ `main` und `/ (root)` wählen.
Danach läuft er unter https://iceliner.github.io/Fadenlampe/

## Ändern und erweitern

Die `index.html` im Hauptordner wird erzeugt, Änderungen gehören nach `src/`. Einmalig `npm install`, danach:

```
npm run build
```

| Datei | Inhalt |
|---|---|
| `src/lampen/` | je Lampenart eine Datei |
| `src/lampen/_vorlage.js` | kommentierte Vorlage für eine neue Art |
| `src/lampen/index.js` | Liste der aktiven Arten |
| `src/geo.js` | Rippe, Faden, Ringe, Lüftung, Export, Baukasten `bauen()` |
| `src/statik.js` | Statik: Verformung, Spannung, Ausknicken (FEM) |
| `src/werte.js` | alle Regler, Startwerte, Grenzen, Druckbetten, Birnen |
| `src/assistent.js`, `src/bild.js` | Maske „Neues Projekt“ und Seitenansicht |
| `src/plan.js` | Technische Zeichnung (SVG, A3) |
| `src/wolle.js` | echte Garne mit Farbverlauf, Preis und Link |
| `src/export.js` | Druckplatten, 3MF, Gewicht |
| `src/app.js`, `src/index.html` | Oberfläche und 3D-Ansicht |

Neue Lampenart: Vorlage kopieren, anpassen, in `src/lampen/index.js` eintragen, bauen. Knopf, Regler, 3D-Ansicht, Gewicht und Export kommen dann von selbst.

## Gespeicherte Projekte

Hier liegen Projekte nur im jeweiligen Browser. Zum Umziehen „Projekte > Als Datei sichern“ und „Aus Datei laden“ verwenden.

## Sicherheit

Alle Prüfungen sind Schätzungen, gedruckt wurde noch nichts. Nur LED, nur fertig verdrahtete Fassungen. Vor dem Betrieb von einer Elektrofachkraft prüfen lassen, erst recht vor einem Verkauf.
