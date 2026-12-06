import { RULES } from './config.js';
import { World } from './world.js';
import { DishRenderer } from './render/dish.js';
import { fitToDisplay } from './render/canvas.js';
import { drawLineChart, drawReferenceLine, drawGenomeScatter, SERIES_COLORS as C } from './render/charts.js';
import { bindControls, updateStats, showOrganism, pickOrganism } from './ui.js';

/** Statistik und Diagramme nur jedes n-te Bild aktualisieren; die Schale wird jedes Bild gezeichnet. */
const PANEL_EVERY_FRAMES = 6;

const world = new World(); // ohne Seed: jeder Start verläuft anders
const run = { running: true, stepsPerFrame: 1 };
let selected = null;

const $ = (id) => document.getElementById(id);
const dishCanvas = $('dish-canvas');
const dish = new DishRenderer(dishCanvas);
const charts = {
  population: $('chart-population'),
  cells: $('chart-cells'),
  sex: $('chart-sex'),
  threshold: $('chart-threshold'),
  genome: $('chart-genome'),
};
const allCanvases = [dishCanvas, ...Object.values(charts)];

function drawCharts() {
  const h = world.history;
  drawLineChart(charts.population, h, [
    { key: 'food', color: C.food, divisor: 10, alpha: 0.55 },
    { key: 'grazers', color: C.grazers },
    { key: 'predators', color: C.predators },
  ]);

  let maxCells = 4;
  for (const entry of h) maxCells = Math.max(maxCells, entry.predatorCells, entry.grazerCells);
  drawLineChart(charts.cells, h, [
    { key: 'grazerCells', color: C.grazers },
    { key: 'predatorCells', color: C.predators },
  ], Math.ceil(maxCells));

  drawLineChart(charts.sex, h, [{ key: 'sonsGene', color: C.sons }, { key: 'maleShare', color: C.males }], 1);
  drawReferenceLine(charts.sex, 0.5);

  drawLineChart(charts.threshold, h, [
    { key: 'grazerThreshold', color: C.grazers },
    { key: 'predatorThreshold', color: C.predators },
  ], 2.5);

  drawGenomeScatter(charts.genome, world.organisms);
}

function select(organism) {
  selected = organism;
  showOrganism(selected, world.settings.drag);
}

let frame = 0;
function loop() {
  if (run.running) for (let i = 0; i < run.stepsPerFrame; i++) world.step();
  dish.draw(world, selected);
  if (++frame % PANEL_EVERY_FRAMES === 0) {
    updateStats(world);
    drawCharts();
    if (selected) showOrganism(selected, world.settings.drag);
  }
  requestAnimationFrame(loop);
}

bindControls(world, run, { onReset: () => select(null) });
dishCanvas.addEventListener('pointerdown', (e) => {
  select(pickOrganism(world, dish.toWorld(e.clientX, e.clientY), dish.pickRadius()));
});

const resizeObserver = new ResizeObserver(() => {
  allCanvases.forEach(fitToDisplay);
  dish.draw(world, selected);
  drawCharts();
});
allCanvases.forEach((canvas) => resizeObserver.observe(canvas));
allCanvases.forEach(fitToDisplay);
loop();

// Für Experimente in der Browser-Konsole: petrischale.world.settings.drag = 0.4 usw.
window.petrischale = { world, run, RULES };
