# Petrischale

Eine Artificial-Life-Simulation in einer einzigen HTML-Datei, ohne Abhängigkeiten außer Google Fonts. `index.html` im Browser öffnen, fertig. Die Simulation läuft vollständig im Browser und speichert nichts.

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

`versions/` enthält jeden Stand als eigene Datei, die Git-Historie bildet dieselben Schritte als Commits ab.
