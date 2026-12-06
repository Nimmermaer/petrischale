import { RULES } from './config.js';
import { dietHue } from './genome.js';

/**
 * Ein Körper ist ein Baum aus Zellen. Zelle 0 ist der Kopf (parent = -1).
 * Jede Zelle hat eine feste Position relativ zum Kopf (localX/localY, im Körper-Koordinatensystem).
 * Ihre Weltposition (worldX/worldY) ergibt sich aus Kopfposition und Blickrichtung des Organismus.
 *
 * @typedef {{localX:number, localY:number, radius:number, hue:number, diet:number, parent:number,
 *            worldX?:number, worldY?:number}} Cell
 */

/** Einzelliger Körper aus dem Genom. @returns {Cell[]} */
export function createBody(genome) {
  return [{ localX: 0, localY: 0, radius: genome.size, hue: dietHue(genome.diet), diet: genome.diet, parent: -1 }];
}

/** Masse (Summe der quadrierten Radien) und Zellzahl neu berechnen. */
export function updateMass(organism) {
  let mass = 0;
  for (const cell of organism.body) mass += cell.radius * cell.radius;
  organism.mass = mass;
  organism.cellCount = organism.body.length;
}

/** Weltpositionen aller Zellen und den Schwerpunkt aus Position und Blickrichtung berechnen (Rotationsmatrix). */
export function placeBody(organism) {
  const cos = Math.cos(organism.heading), sin = Math.sin(organism.heading);
  let sumX = 0, sumY = 0;
  for (const cell of organism.body) {
    cell.worldX = organism.x + cell.localX * cos - cell.localY * sin;
    cell.worldY = organism.y + cell.localX * sin + cell.localY * cos;
    sumX += cell.worldX;
    sumY += cell.worldY;
  }
  organism.centerX = sumX / organism.cellCount;
  organism.centerY = sumY / organism.cellCount;
}

/**
 * Beute als starren Teil an den Jäger anbauen.
 * Die Beute wird so verschoben, dass sich die beiden berührenden Zellen genau berühren,
 * und ihr Zellbaum wird an der berührenden Zelle neu verwurzelt, die dann am Jäger hängt.
 */
export function attachPrey(predator, contactIndex, prey, preyContactIndex) {
  const cos = Math.cos(-predator.heading), sin = Math.sin(-predator.heading);
  const offset = predator.body.length;
  const own = predator.body[contactIndex], foreign = prey.body[preyContactIndex];

  // Abstand so korrigieren, dass sich die Zellen genau berühren
  const dx = foreign.worldX - own.worldX, dy = foreign.worldY - own.worldY;
  const distance = Math.hypot(dx, dy) || 1;
  const touching = own.radius + foreign.radius;
  const shiftX = dx / distance * (touching - distance), shiftY = dy / distance * (touching - distance);

  // Neu verwurzeln: Elternkanten auf dem Pfad von der Kontaktzelle zur alten Wurzel umdrehen
  const parents = prey.body.map((cell) => cell.parent);
  let current = preyContactIndex, previous = -1;
  while (current !== -1) {
    const next = prey.body[current].parent;
    parents[current] = previous;
    previous = current;
    current = next;
  }

  // In das Körper-Koordinatensystem des Jägers übertragen
  prey.body.forEach((cell, i) => {
    const relX = cell.worldX + shiftX - predator.x, relY = cell.worldY + shiftY - predator.y;
    predator.body.push({
      localX: relX * cos - relY * sin,
      localY: relX * sin + relY * cos,
      radius: cell.radius,
      hue: cell.hue,
      diet: cell.diet,
      parent: parents[i] === -1 ? contactIndex : parents[i] + offset,
    });
  });
  updateMass(predator);
}

/**
 * Körperbau für ein Kind kopieren und verändern: mit kleiner Wahrscheinlichkeit fällt eine Randzelle weg
 * oder eine neue wächst an. Die Kopfzelle übernimmt Größe und Ernährung aus dem Genom des Kindes.
 * @param {Cell[]} body @param {import('./genome.js').Genome} genome
 * @param {import('./random.js').Random} rng @param {number} mutation
 */
export function mutateBody(body, genome, rng, mutation) {
  const factor = mutation / RULES.referenceMutation;
  const result = body.map((cell) => ({ ...cell }));

  if (result.length > 1 && rng.chance(RULES.bodyShedChance * factor)) {
    const hasChildren = new Set(result.map((cell) => cell.parent));
    const leaves = [];
    for (let i = 1; i < result.length; i++) if (!hasChildren.has(i)) leaves.push(i);
    if (leaves.length) {
      const removed = leaves[rng.index(leaves.length)];
      result.splice(removed, 1);
      for (const cell of result) if (cell.parent > removed) cell.parent--;
    }
  }

  if (result.length < RULES.maxBodyCells && rng.chance(RULES.bodyGrowChance * factor)) {
    const anchorIndex = rng.index(result.length), angle = rng.angle();
    const anchor = result[anchorIndex], distance = anchor.radius + genome.size;
    result.push({
      localX: anchor.localX + Math.cos(angle) * distance,
      localY: anchor.localY + Math.sin(angle) * distance,
      radius: genome.size, hue: dietHue(genome.diet), diet: genome.diet, parent: anchorIndex,
    });
  }

  const head = result[0];
  head.radius = genome.size;
  head.hue = dietHue(genome.diet);
  head.diet = genome.diet;
  return result;
}
