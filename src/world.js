import { WORLD, RULES, DEFAULT_SETTINGS } from './config.js';
import { Random, clamp } from './random.js';
import { SpatialGrid } from './spatial-grid.js';
import { randomGenome, crossover, geneticDistance, isPredator } from './genome.js';
import { createBody, updateMass, placeBody, attachPrey, mutateBody } from './body.js';

/**
 * @typedef {object} Organism
 * @property {number} id
 * @property {number} x            Position der Kopfzelle
 * @property {number} y
 * @property {number} heading      Blickrichtung in Radiant
 * @property {import('./genome.js').Genome} genome
 * @property {number} energy
 * @property {number} age
 * @property {number} generation
 * @property {number} offspring
 * @property {boolean} dead
 * @property {string} [deathCause]
 * @property {number} digestPause      Takte bis zur nächsten Jagd
 * @property {import('./body.js').Cell[]} body
 * @property {boolean} male
 * @property {number} readyTicksLeft   >0 = paarungsbereit
 * @property {number} restTicksLeft    >0 = Ruhephase nach verpasstem Fenster
 * @property {number} mass
 * @property {number} cellCount
 * @property {number} centerX          Schwerpunkt aller Zellen
 * @property {number} centerY
 */

/** Grundschwelle für Fortpflanzung und Hunger, abhängig von der Masse. */
export const baseThreshold = (organism) => RULES.thresholdBase + RULES.thresholdPerMass * organism.mass;

/** Schwelle, ab der ein Organismus paarungsbereit wird. */
export const reproductionThreshold = (organism) => baseThreshold(organism) * organism.genome.threshold;

/** Tempo: größere Köpfe sind schneller, jede weitere Zelle bremst (Zellzahl^−drag). */
export const cruisingSpeed = (genome, cellCount, drag, effort = 1) =>
  genome.speed * effort * (0.45 + genome.size / 10) * Math.pow(cellCount, -drag);

export class World {
  /** @param {{seed?: number|null, settings?: Partial<typeof DEFAULT_SETTINGS>}} [options] */
  constructor({ seed = null, settings = {} } = {}) {
    this.rng = new Random(seed);
    this.settings = { ...DEFAULT_SETTINGS, ...settings };
    this.organismGrid = new SpatialGrid(WORLD.radius, WORLD.gridCellSize);
    this.foodGrid = new SpatialGrid(WORLD.radius, WORLD.gridCellSize);
    this.cellGrid = new SpatialGrid(WORLD.radius, WORLD.gridCellSize);
    this.nextId = 1;
    this.foodAccumulator = 0;
    this.reset();
  }

  /** Neue Startpopulation: viele kleine Pflanzenfresser, einige größere Jäger. */
  reset() {
    /** @type {Organism[]} */
    this.organisms = [];
    this.food = [];
    this.history = [];
    this.tick = 0;
    this.kills = 0;
    this.bonds = 0;
    this.maxGeneration = 0;
    this.matings = 0;
    this.missedWindows = 0;
    const rng = this.rng;

    for (let i = 0; i < WORLD.initialFood; i++) this.food.push(this.randomPoint());
    for (let i = 0; i < 110; i++) {
      const p = this.randomPoint();
      this.organisms.push(this.createOrganism({
        size: rng.range(3.2, 4.8), speed: rng.range(0.9, 1.5), sense: rng.range(35, 60), diet: rng.range(0, 0.12),
        bond: rng.range(0, 0.2), sons: rng.next(), threshold: rng.range(0.6, 1.6),
      }, p.x, p.y, 35, 0));
    }
    for (let i = 0; i < 24; i++) {
      const p = this.randomPoint();
      this.organisms.push(this.createOrganism({
        size: rng.range(5.5, 6.5), speed: rng.range(1.5, 1.9), sense: rng.range(60, 80), diet: rng.range(0.85, 1),
        bond: rng.range(0.3, 0.7), sons: rng.next(), threshold: rng.range(0.6, 1.6),
      }, p.x, p.y, 90, 0));
    }
  }

  randomPoint() {
    return this.rng.pointInDisc(WORLD.radius * WORLD.spawnRadiusFactor);
  }

  /** @returns {Organism} */
  createOrganism(genome, x, y, energy, generation, body = null) {
    if (generation > this.maxGeneration) this.maxGeneration = generation;
    const organism = {
      id: this.nextId++, x, y, heading: this.rng.angle(), genome, energy, age: 0, generation, offspring: 0,
      dead: false, digestPause: 0, body: body || createBody(genome), male: this.rng.chance(0.5),
      readyTicksLeft: 0, restTicksLeft: 0,
    };
    updateMass(organism);
    placeBody(organism);
    return organism;
  }

  // ---------------------------------------------------------------- ein Takt

  step() {
    this.tick++;
    this.spawnFood();
    if (this.settings.immigration && this.tick % RULES.immigrationEvery === 0) this.immigratePair();
    this.rebuildGrids();

    this.cellCount = 0;
    for (const organism of this.organisms) this.cellCount += organism.cellCount;

    const born = [];
    for (const organism of this.organisms) if (!organism.dead) this.update(organism, born);

    this.organisms = this.organisms.filter((o) => !o.dead).concat(born);
    this.food = this.food.filter((f) => !f.dead);
    if (this.tick % WORLD.historyEvery === 0) this.recordHistory();
  }

  spawnFood() {
    this.foodAccumulator += this.settings.foodPerTick;
    while (this.foodAccumulator >= 1) {
      this.foodAccumulator--;
      if (this.food.length < WORLD.maxFood) this.food.push(this.randomPoint());
    }
  }

  /** Ein Pärchen mit identischem Zufallsgenom, damit Zuwanderer sich überhaupt paaren können. */
  immigratePair() {
    const p = this.randomPoint(), genome = randomGenome(this.rng);
    for (const male of [true, false]) {
      const s = RULES.immigrantScatter;
      const organism = this.createOrganism({ ...genome }, p.x + this.rng.range(-s, s), p.y + this.rng.range(-s, s), RULES.immigrantEnergy, 0);
      organism.male = male;
      this.organisms.push(organism);
    }
  }

  rebuildGrids() {
    this.organismGrid.clear();
    this.foodGrid.clear();
    this.cellGrid.clear();
    for (const organism of this.organisms) {
      this.organismGrid.insert(organism.centerX, organism.centerY, organism);
      for (const cell of organism.body) this.cellGrid.insert(cell.worldX, cell.worldY, { cell, organism });
    }
    for (const f of this.food) this.foodGrid.insert(f.x, f.y, f);
  }

  /** Alle Regeln für einen Organismus in einem Takt, in fester Reihenfolge. */
  update(organism, born) {
    const genome = organism.genome, massBefore = organism.mass;

    this.updateReadiness(organism);
    const hungry = !organism.readyTicksLeft && organism.energy < RULES.hungerFraction * baseThreshold(organism);
    const canHunt = isPredator(genome) && hungry && !(organism.digestPause > 0);

    const seen = this.perceive(organism, massBefore, canHunt);
    const effort = this.steer(organism, seen);
    const speed = this.move(organism, effort);
    this.keepInsideDish(organism);
    this.graze(organism);
    if (canHunt) this.hunt(organism, massBefore);
    if (organism.digestPause > 0) organism.digestPause--;

    organism.energy -= RULES.basalCostPerMass * organism.mass + RULES.moveCostPerMass * organism.mass * speed * speed
      + RULES.senseCost * genome.sense + RULES.cellCost * organism.cellCount;
    organism.age++;

    const energyCap = baseThreshold(organism) * Math.max(RULES.energyCapMinFactor, genome.threshold * RULES.energyCapGeneFactor);
    this.tryMating(organism, seen.mate, born);
    if (organism.readyTicksLeft > 0 && --organism.readyTicksLeft === 0) {
      organism.restTicksLeft = RULES.restAfterMissed;
      this.missedWindows++;
    }
    if (organism.energy > energyCap) organism.energy = energyCap;

    if (organism.energy <= 0) this.kill(organism, 'verhungert');
    else if (organism.age > RULES.maxAge) this.kill(organism, 'an Altersschwäche gestorben');
  }

  /** Paarungsbereit wird, wer geschlechtsreif, noch fruchtbar, nicht in Ruhephase ist und genug Reserve hat. */
  updateReadiness(organism) {
    if (organism.restTicksLeft > 0) {
      organism.restTicksLeft--;
    } else if (!organism.readyTicksLeft && organism.age >= RULES.matureAge && organism.age < RULES.infertileAge
      && organism.energy >= reproductionThreshold(organism)) {
      organism.readyTicksLeft = RULES.readyWindow;
    }
  }

  /** Nächste Bedrohung, Beute, Partner und Nahrung im Sichtkreis des Kopfes. */
  perceive(organism, mass, canHunt) {
    const range = organism.genome.sense, rangeSq = range * range;
    const seen = { threat: null, prey: null, mate: null, food: null };
    let threatDist = 1e9, preyDist = 1e9, mateDist = 1e9, foodDist = 1e9;

    this.organismGrid.forEachNear(organism.x, organism.y, range, (other) => {
      if (other === organism || other.dead) return;
      const dx = other.centerX - organism.x, dy = other.centerY - organism.y, d = dx * dx + dy * dy;
      if (d > rangeSq) return;
      if (isPredator(other.genome) && other.mass > RULES.preyMassRatio * mass && d < threatDist
        && geneticDistance(organism.genome, other.genome) > RULES.kinDistance) { seen.threat = other; threatDist = d; }
      if (canHunt && mass > RULES.preyMassRatio * other.mass && d < preyDist
        && geneticDistance(organism.genome, other.genome) > RULES.kinDistance) { seen.prey = other; preyDist = d; }
      if (organism.readyTicksLeft && other.readyTicksLeft && other.male !== organism.male && d < mateDist
        && geneticDistance(organism.genome, other.genome) < RULES.speciesDistance) { seen.mate = other; mateDist = d; }
    });

    if (!organism.readyTicksLeft && organism.genome.diet < RULES.stopsSeekingFoodDiet) {
      this.foodGrid.forEachNear(organism.x, organism.y, range, (f) => {
        if (f.dead) return;
        const dx = f.x - organism.x, dy = f.y - organism.y, d = dx * dx + dy * dy;
        if (d < foodDist && d < rangeSq) { seen.food = f; foodDist = d; }
      });
    }
    return seen;
  }

  /**
   * Vorrang: fliehen > Partner > (bereit: suchen) > Beute oder Nahrung > umherstreifen.
   * Dreht den Kopf begrenzt in Zielrichtung; große Körper wenden langsamer.
   * @returns {number} Anstrengung (Faktor auf das Tempo)
   */
  steer(organism, seen) {
    let targetX = 0, targetY = 0, effort = RULES.wanderSpeed;
    if (seen.threat) {
      targetX = organism.x - seen.threat.centerX; targetY = organism.y - seen.threat.centerY; effort = 1;
    } else if (seen.mate) {
      targetX = seen.mate.centerX - organism.x; targetY = seen.mate.centerY - organism.y; effort = 1;
    } else if (organism.readyTicksLeft) {
      effort = RULES.readyWanderSpeed;
    } else {
      const { prey, food } = seen;
      const target = prey && food ? (organism.genome.diet >= RULES.prefersPreyDiet ? prey : food) : (prey || food);
      if (target) {
        targetX = (target === prey ? prey.centerX : food.x) - organism.x;
        targetY = (target === prey ? prey.centerY : food.y) - organism.y;
        effort = 1;
      }
    }

    const maxTurn = RULES.maxTurn / Math.sqrt(organism.cellCount);
    if (targetX || targetY) {
      let delta = Math.atan2(targetY, targetX) - organism.heading;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta)); // auf [-π, π] normieren
      organism.heading += clamp(delta, -maxTurn, maxTurn);
    } else {
      organism.heading += this.rng.approxGauss() * RULES.wanderJitter;
    }
    return effort;
  }

  /** @returns {number} tatsächliches Tempo in diesem Takt */
  move(organism, effort) {
    const speed = cruisingSpeed(organism.genome, organism.cellCount, this.settings.drag, effort);
    organism.x += Math.cos(organism.heading) * speed;
    organism.y += Math.sin(organism.heading) * speed;
    placeBody(organism);
    return speed;
  }

  /** Ragt eine Zelle über den Rand, wird der ganze Körper zurückgeschoben und zur Mitte gedreht. */
  keepInsideDish(organism) {
    let pushX = 0, pushY = 0;
    for (const cell of organism.body) {
      const r = Math.hypot(cell.worldX, cell.worldY), limit = WORLD.radius - cell.radius;
      if (r > limit) {
        const overshoot = (r - limit) / r;
        if (Math.abs(cell.worldX * overshoot) > Math.abs(pushX)) pushX = cell.worldX * overshoot;
        if (Math.abs(cell.worldY * overshoot) > Math.abs(pushY)) pushY = cell.worldY * overshoot;
      }
    }
    if (pushX || pushY) {
      organism.x -= pushX;
      organism.y -= pushY;
      organism.heading = Math.atan2(-organism.centerY, -organism.centerX) + this.rng.approxGauss() * RULES.wallBounceJitter;
      placeBody(organism);
    }
  }

  /** Jede Zelle frisst berührte Nahrung, je nach ihrer eigenen Ernährung. */
  graze(organism) {
    for (const cell of organism.body) {
      if (cell.diet >= RULES.cellStopsGrazingDiet) continue;
      const reach = cell.radius + RULES.grazeReach;
      this.foodGrid.forEachNear(cell.worldX, cell.worldY, reach, (f) => {
        if (!f.dead && (f.x - cell.worldX) ** 2 + (f.y - cell.worldY) ** 2 < reach ** 2) {
          f.dead = true;
          organism.energy += RULES.foodEnergy * (1 - cell.diet);
        }
      });
    }
  }

  /** Erste fremde, leichte genug Zelle, die eine eigene Zelle berührt, wird verdaut oder angebunden. */
  hunt(organism, mass) {
    let hit = null;
    for (let i = 0; i < organism.body.length && !hit; i++) {
      const cell = organism.body[i];
      this.cellGrid.forEachNear(cell.worldX, cell.worldY, cell.radius + RULES.contactSearchReach, ({ cell: other, organism: victim }) => {
        if (victim === organism || victim.dead || !(mass > RULES.preyMassRatio * victim.mass)) return;
        if ((other.worldX - cell.worldX) ** 2 + (other.worldY - cell.worldY) ** 2 < (cell.radius + other.radius) ** 2
          && geneticDistance(organism.genome, victim.genome) > RULES.kinDistance) {
          hit = { cellIndex: i, victim, victimCellIndex: victim.body.indexOf(other) };
          return true;
        }
      });
    }
    if (!hit) return;

    const { victim } = hit;
    this.kill(victim, 'gefressen');
    this.kills++;
    organism.digestPause = RULES.digestPause;
    if (this.settings.bonding && this.rng.chance(organism.genome.bond)
      && organism.cellCount + victim.cellCount <= RULES.maxBodyCells && this.cellCount < WORLD.maxCells) {
      attachPrey(organism, hit.cellIndex, victim, hit.victimCellIndex);
      this.bonds++;
      organism.energy += victim.energy * RULES.bondedStoredEnergyShare;
      victim.deathCause = 'angebunden';
    } else {
      organism.energy += (victim.energy * RULES.preyStoredEnergyShare + victim.mass * RULES.preyEnergyPerMass) * organism.genome.diet;
    }
  }

  /** Das Weibchen löst die Paarung aus, sobald es einen bereiten Partner berührt. */
  tryMating(mother, father, born) {
    if (!mother.readyTicksLeft || !father || father.dead || mother.male
      || this.organisms.length + born.length >= WORLD.maxOrganisms || this.cellCount >= WORLD.maxCells) return;
    if (!this.touches(mother, father)) return;

    const pool = (mother.energy + father.energy) * 0.5;
    mother.energy *= 0.5;
    father.energy *= 0.5;
    mother.readyTicksLeft = father.readyTicksLeft = 0;
    mother.offspring++;
    father.offspring++;
    this.matings++;

    const mutation = this.settings.mutation;
    for (let j = 0; j < RULES.childrenPerMating; j++) {
      const genome = crossover(mother.genome, father.genome, this.rng, mutation);
      const body = mutateBody(mother.body, genome, this.rng, mutation);
      const angle = this.rng.angle(), distance = Math.sqrt(mother.mass) * 1.5 + 4;
      const child = this.createOrganism(genome, mother.x + Math.cos(angle) * distance, mother.y + Math.sin(angle) * distance,
        pool * RULES.childEnergyShare, Math.max(mother.generation, father.generation) + 1, body);
      child.male = this.settings.sexMode === 'gene' ? this.rng.chance(mother.genome.sons) : this.rng.chance(0.5);
      child.heading = mother.heading;
      placeBody(child);
      born.push(child);
      this.cellCount += child.cellCount;
    }
  }

  touches(a, b) {
    for (const p of a.body) for (const q of b.body) {
      if ((q.worldX - p.worldX) ** 2 + (q.worldY - p.worldY) ** 2 < (p.radius + q.radius + RULES.matingReach) ** 2) return true;
    }
    return false;
  }

  kill(organism, cause) {
    organism.dead = true;
    organism.deathCause = cause;
  }

  recordHistory() {
    let grazers = 0, predators = 0, grazerCells = 0, predatorCells = 0, males = 0, sons = 0, grazerThreshold = 0, predatorThreshold = 0;
    for (const o of this.organisms) {
      if (isPredator(o.genome)) { predators++; predatorCells += o.cellCount; predatorThreshold += o.genome.threshold; }
      else { grazers++; grazerCells += o.cellCount; grazerThreshold += o.genome.threshold; }
      if (o.male) males++;
      sons += o.genome.sons;
    }
    const total = this.organisms.length || 1;
    this.history.push({
      grazers, predators, food: this.food.length,
      grazerCells: grazers ? grazerCells / grazers : 0, predatorCells: predators ? predatorCells / predators : 0,
      maleShare: males / total, sonsGene: sons / total,
      grazerThreshold: grazers ? grazerThreshold / grazers : 0, predatorThreshold: predators ? predatorThreshold / predators : 0,
    });
    if (this.history.length > WORLD.historyLength) this.history.shift();
  }

  // ---------------------------------------------------------------- Eingriffe von außen

  /** Ein Anteil der Organismen stirbt zufällig. */
  catastrophe(share = 0.7) {
    for (const o of this.organisms) if (this.rng.chance(share)) this.kill(o, 'bei der Katastrophe umgekommen');
    this.organisms = this.organisms.filter((o) => !o.dead);
  }

  /** Söhne-Gen aller Organismen auf einen Wert setzen, um Fishers Prinzip zu testen. */
  setSonsGene(value) {
    for (const o of this.organisms) o.genome.sons = value;
  }
}

