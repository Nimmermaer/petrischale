import { RULES } from './config.js';
import { isPredator } from './genome.js';
import { baseThreshold, reproductionThreshold, cruisingSpeed } from './world.js';

const $ = (id) => document.getElementById(id);
const decimal = (value, digits) => value.toFixed(digits).replace('.', ',');
const count = (value) => value.toLocaleString('de-DE');

/** Text nur setzen, wenn er sich ändert (spart Layout-Arbeit des Browsers). */
function setText(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}

/** Schalter in einer Knopfgruppe: genau einer ist aktiv. */
function bindToggleGroup(attribute, onSelect) {
  const buttons = document.querySelectorAll(`[${attribute}]`);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      onSelect(button.getAttribute(attribute));
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
    });
  }
}

/** Verbindet alle Bedienelemente mit Welt und Laufzustand. */
export function bindControls(world, run, { onReset }) {
  const settings = world.settings;

  $('play').addEventListener('click', () => {
    run.running = !run.running;
    $('play').textContent = run.running ? 'Pause' : 'Weiter';
  });
  bindToggleGroup('data-speed', (value) => { run.stepsPerFrame = Number(value); });
  $('reset').addEventListener('click', () => { world.reset(); onReset(); });

  const slider = (id, key, format) => $(id).addEventListener('input', (e) => {
    settings[key] = Number(e.target.value);
    $(`${id}-value`).textContent = format(settings[key]);
  });
  slider('food-rate', 'foodPerTick', (v) => String(v).replace('.', ','));
  slider('mutation', 'mutation', (v) => decimal(v, 2));
  slider('drag', 'drag', (v) => decimal(v, 2));

  $('immigration').addEventListener('change', (e) => { settings.immigration = e.target.checked; });
  $('bonding').addEventListener('change', (e) => { settings.bonding = e.target.checked; });
  bindToggleGroup('data-sex-mode', (value) => { settings.sexMode = value; });
  for (const button of document.querySelectorAll('[data-sons]')) {
    button.addEventListener('click', () => world.setSonsGene(Number(button.dataset.sons)));
  }
  $('catastrophe').addEventListener('click', () => world.catastrophe(0.7));
}

export function updateStats(world) {
  let grazers = 0, predators = 0, cells = 0, males = 0;
  for (const o of world.organisms) {
    if (isPredator(o.genome)) predators++; else grazers++;
    cells += o.cellCount;
    if (o.male) males++;
  }
  const total = world.organisms.length;
  setText('stat-grazers', String(grazers));
  setText('stat-predators', String(predators));
  setText('stat-cells', total ? decimal(cells / total, 1) : '0');
  setText('stat-males', total ? `${Math.round(males / total * 100)} %` : '–');
  setText('stat-generation', String(world.maxGeneration));
  setText('stat-counters', `${count(world.tick)} Takte · ${count(world.kills)} gefressen, davon ${count(world.bonds)} angebunden · `
    + `${count(world.matings)} Paarungen, ${count(world.missedWindows)} Fenster verpasst`);
  $('extinct-overlay').style.display = total ? 'none' : 'grid';
}

/** Lebensphase in Worten. */
function describePhase(o) {
  if (o.readyTicksLeft) return `paarungsbereit, noch ${o.readyTicksLeft} Takte`;
  if (o.age < RULES.matureAge) return 'noch nicht geschlechtsreif';
  if (o.age >= RULES.infertileAge) return 'nicht mehr fruchtbar';
  if (o.restTicksLeft > 0) return `Ruhephase nach verpasstem Fenster, noch ${o.restTicksLeft} Takte`;
  return `frisst, Reserve ${Math.round(o.energy)} / ${Math.round(reproductionThreshold(o))}`;
}

/** Steckbrief des ausgewählten Organismus. */
export function showOrganism(organism, drag) {
  const panel = $('organism-info');
  panel.replaceChildren();
  const title = document.createElement('b');

  if (!organism) {
    const note = document.createElement('span');
    note.className = 'note';
    note.textContent = 'Kein Organismus ausgewählt.';
    panel.append(note);
    return;
  }
  title.textContent = `Organismus #${organism.id}`;
  if (organism.dead) {
    const note = document.createElement('span');
    note.className = 'note';
    note.textContent = ' Tippe einen anderen an.';
    panel.append(title, ` ist ${organism.deathCause || 'gestorben'}.`, note);
    return;
  }

  const g = organism.genome;
  const speed = cruisingSpeed(g, organism.cellCount, drag), singleCellSpeed = cruisingSpeed(g, 1, 0);
  const rows = [
    ['Generation', organism.generation],
    ['Geschlecht', `${organism.male ? 'männlich' : 'weiblich'} · ${describePhase(organism)}`],
    ['Schwellen-Gen', `× ${decimal(g.threshold, 2)} (paart sich ab ${Math.round(baseThreshold(organism) * g.threshold)} Energie)`],
    ['Söhne-Gen', `${Math.round(g.sons * 100)} % Söhne${organism.male ? ' (wirkt erst bei Töchtern)' : ''}`],
    ['Zellen', `${organism.cellCount} (Masse ${Math.round(organism.mass)})`],
    ['Höchsttempo', decimal(speed, 2) + (organism.cellCount > 1 ? ` (einzellig wären es ${decimal(singleCellSpeed, 2)})` : '')],
    ['Ernährung Kopf', `${decimal(g.diet, 2)} (${isPredator(g) ? 'Jäger' : 'Pflanzenfresser'})`],
    ['Bindungsneigung', `${Math.round(g.bond * 100)} %`],
    ['Kopfgröße', decimal(g.size, 2)],
    ['Sichtweite', Math.round(g.sense)],
    ['Energie', decimal(Math.max(0, organism.energy), 1)],
    ['Alter · Nachkommen', `${organism.age} Takte · ${organism.offspring}`],
  ];
  const list = document.createElement('dl');
  for (const [label, value] of rows) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = String(value);
    list.append(dt, dd);
  }
  panel.append(title, list);
}

/** Organismus, dessen Zelle dem Punkt am nächsten liegt, innerhalb des Suchradius. */
export function pickOrganism(world, point, radius) {
  let best = null, bestDistance = radius * radius;
  for (const o of world.organisms) {
    for (const cell of o.body) {
      const d = (cell.worldX - point.x) ** 2 + (cell.worldY - point.y) ** 2;
      if (d < bestDistance) { bestDistance = d; best = o; }
    }
  }
  return best;
}
