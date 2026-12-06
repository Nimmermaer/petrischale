# Changelog

Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionsnummern nach [Semantic Versioning](https://semver.org/lang/de/).
Die Hauptversion steigt, wenn sich das Verhalten des Modells ändert, sodass alte Beobachtungen nicht mehr reproduzierbar sind.
Die Nebenversion steigt bei Umbauten und Ergänzungen, die das Modell nicht verändern.

## [4.1.0] – 2026-12-06

### Geändert
- Code in ES-Module zerlegt: Simulation (`src/world.js` u. a.), Darstellung (`src/render/`) und Oberfläche (`src/ui.js`) getrennt, sprechende Namen, alle Konstanten benannt in `src/config.js`.
- Die Seite braucht jetzt einen lokalen Webserver (ES-Module laden nicht über `file://`).

### Hinzugefügt
- Zufallsgenerator mit optionalem Seed: `new World({ seed: 42 })` wiederholt einen Lauf exakt.
- Golden-Master-Test: belegt, dass die Simulation bei gleichem Seed exakt wie 4.0.0 rechnet.
- Unit-Tests für Genom, Körper, Raster und Langzeitlauf (`npm test`).
- Laufende Welt in der Browser-Konsole als `petrischale.world`.

### Entfernt
- Ordner `versions/`: Ältere Stände sind über die Git-Tags erreichbar.

## [4.0.0] – 2026-12-03

### Geändert
- Fortpflanzungsschwelle ist ein Gen (Faktor 0,3 bis 2,5).
- Paarungsbereitschaft richtet sich nach der Netto-Energiereserve statt nach einem Bruttozähler.
- Nach verpasstem Paarungsfenster folgt eine Ruhephase von 200 Takten.

## [3.0.0] – 2026-12-03

### Geändert
- Zweigeschlechtliche Fortpflanzung statt Teilung: zwei Kinder pro Paarung, Uniform Crossover, Körperbau von der Mutter.
- Fortpflanzungspflicht ab einer Energieschwelle, Paarungsfenster von 400 Takten, Geschlechtsreife und Ende der Fruchtbarkeit.
- Zuwanderung als Pärchen.

### Hinzugefügt
- Söhne-Gen der Mutter oder fest 50 : 50 als Geschlechtsbestimmung; Knöpfe zum Stören des Verhältnisses.

## [2.0.0] – 2026-12-03

### Geändert
- Jäger können Beute als Körperzellen anbinden; Körper sind Zellbäume bis 60 Zellen.
- Tempo sinkt mit der Zellzahl (Regler „Trägheit“), angebundene Zellen behalten ihre Ernährung.
- Körperbau wird vererbt, mit Wachstums- und Verlustmutationen.

## [1.0.0] – 2026-12-02

### Hinzugefügt
- Einzeller mit vier Genen, Räuber-Beute-Dynamik, Zuwanderung, Katastrophe, Genraum-Diagramm.

[4.1.0]: https://github.com/Nimmermaer/petrischale/compare/v4.0.0...v4.1.0
[4.0.0]: https://github.com/Nimmermaer/petrischale/compare/v3.0.0...v4.0.0
[3.0.0]: https://github.com/Nimmermaer/petrischale/compare/v2.0.0...v3.0.0
[2.0.0]: https://github.com/Nimmermaer/petrischale/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/Nimmermaer/petrischale/releases/tag/v1.0.0
