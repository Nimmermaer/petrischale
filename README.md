# Petrischale

Eine Artificial-Life-Simulation: Organismen fressen, jagen, binden Beute als Körperzellen an, paaren sich und vererben ihr Genom mit Mutationen. Reines JavaScript (ES-Module) und Canvas 2D, ohne Abhängigkeiten und ohne Build-Schritt. Die Simulation läuft vollständig im Browser und speichert nichts.

## Starten

ES-Module laden nicht über `file://`, daher braucht es einen lokalen Webserver:

```bash
python3 -m http.server 8000   # oder: npm start
# dann http://localhost:8000 öffnen
```

In der Browser-Konsole ist die laufende Welt als `petrischale.world` erreichbar, zum Beispiel `petrischale.world.settings.drag = 0.4`.

## Tests

```bash
npm test   # oder: node --test test/*.test.js   (Node ≥ 20)
```

- `test/golden-master.test.js` beweist, dass der modulare Code exakt dasselbe tut wie v4: Beide Fassungen laufen mit demselben Seed 4000 Takte, und alle Organismen werden nach jeweils 500 Takten verglichen. `test/legacy/v4-core.js` ist dafür eine unveränderte Kopie des alten Codes.
- `test/units.test.js` prüft einzelne Bausteine: Wertebereiche der Gene, Crossover, genetische Distanz, gültige Zellbäume nach Anbinden und Körpermutation, das Raster und einen langen Lauf auf NaN-Werte.

## Aufbau

```
index.html            Markup
styles.css            Gestaltung (helles und dunkles Design)
src/
  config.js           alle Konstanten: Welt, Gen-Bereiche, Regeln, Standard-Einstellungen
  random.js           Zufallsgenerator mit optionalem Seed (Mulberry32), clamp
  genome.js           Mutation, Crossover, genetische Distanz
  body.js             Körper als Zellbaum: Masse, Platzierung (Rotation), Anbinden, Körpermutation
  spatial-grid.js     Raster für die Nachbarschaftssuche
  world.js            Simulation: ein Takt = Regeln pro Organismus in fester Reihenfolge
  render/canvas.js    Pixeldichte, CSS-Variablen
  render/dish.js      Zeichnen der Schale
  render/charts.js    Verlaufsdiagramme und Genraum
  ui.js               Bedienelemente, Statistik, Steckbrief
  main.js             Zusammenbau und Animationsschleife
```

Die Simulation (`config`, `random`, `genome`, `body`, `spatial-grid`, `world`) kennt weder DOM noch Canvas und läuft deshalb auch in Node.

### Ablauf eines Takts (`World.step`)

1. Nahrung nachwachsen lassen, ggf. ein Zuwanderer-Pärchen einsetzen
2. Raster für Organismen, Zellen und Nahrung neu aufbauen
3. Für jeden lebenden Organismus (`World.update`):
   Bereitschaft prüfen → wahrnehmen → steuern → bewegen → am Rand halten → grasen → jagen → Kosten zahlen → paaren → Fenster und Tod prüfen
4. Tote entfernen, Neugeborene aufnehmen, alle 10 Takte den Verlauf aufzeichnen

Die Reihenfolge ist Teil des Modells: Wer früher in der Liste steht, frisst zuerst.

## Modell

- **Genom:** Kopfgröße, Tempo, Sichtweite, Ernährung (Pflanze ↔ Fleisch), Bindungsneigung, Söhne-Gen, Schwellen-Gen.
- **Fressen und Anbinden:** Jäger fressen Organismen mit höchstens 77 % ihrer Masse oder binden sie als Körperzellen an. Angebundene Zellen behalten ihre Ernährungsweise.
- **Kosten:** Tempo ~ Zellzahl^−Trägheit, Grundumsatz und Bewegung ~ Masse.
- **Fortpflanzung:** zweigeschlechtlich. Paarungsbereit, sobald die Netto-Energiereserve (20 + 1,6 × Masse) × Schwellen-Gen erreicht. Das Fenster dauert 400 Takte, danach folgen 200 Takte Ruhephase. Geschlechtsreif ab 150 Takten, unfruchtbar ab 2600, Tod mit 3200.
- **Vererbung:** Jedes Gen stammt zufällig von einem der Eltern und wird danach mutiert. Den Körperbau erbt das Kind von der Mutter (lamarckistisch).
- **Geschlecht der Kinder:** Söhne-Gen der Mutter (Fishers Prinzip testbar) oder fest 50 : 50.

## Versionen

| Version | Inhalt |
|---|---|
| v1 | Einzeller mit vier Genen, Räuber-Beute-Dynamik, Zuwanderung |
| v2 | Zellverbände durch Anbinden von Beute, Trägheit pro Zelle, vererbter Körperbau |
| v3 | Zwei Geschlechter, Söhne-Gen, Fortpflanzungspflicht mit Zeitfenster |
| v4 | Schwellen-Gen, Netto-Energiereserve statt Bruttozähler, Ruhephase |
| v5 | Umbau in lesbare Module mit Tests, Verhalten identisch zu v4 |

`versions/` enthält v1 bis v4 als einzelne HTML-Dateien, die direkt im Browser laufen.
