import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENES } from '../src/config.js';
import { Random } from '../src/random.js';
import { crossover, geneticDistance, mutateGenome, randomGenome } from '../src/genome.js';
import { attachPrey, createBody, mutateBody, placeBody, updateMass } from '../src/body.js';
import { SpatialGrid } from '../src/spatial-grid.js';
import { World } from '../src/world.js';

/** Jede Zelle außer dem Kopf hat einen gültigen Elternteil, und jeder Pfad endet beim Kopf (keine Zyklen). */
function assertValidTree(body) {
  assert.equal(body[0].parent, -1, 'Kopf hat keinen Elternteil');
  body.forEach((cell, i) => {
    if (i === 0) return;
    let current = i, steps = 0;
    while (current !== 0) {
      current = body[current].parent;
      assert.ok(current >= 0 && current < body.length, `Zelle ${i}: ungültiger Elternteil`);
      assert.ok(++steps <= body.length, `Zelle ${i}: Zyklus`);
    }
  });
}

function organismAt(x, y, heading, genome, body = createBody(genome)) {
  const o = { x, y, heading, genome, body };
  updateMass(o);
  placeBody(o);
  return o;
}

test('Zufallsgenerator mit Seed ist reproduzierbar', () => {
  const a = new Random(7), b = new Random(7);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test('Mutation hält jedes Gen im Wertebereich', () => {
  const rng = new Random(1);
  let genome = randomGenome(rng);
  for (let i = 0; i < 2000; i++) {
    genome = mutateGenome(genome, rng, 0.3);
    for (const [gene, [min, max]] of Object.entries(GENES)) assert.ok(genome[gene] >= min && genome[gene] <= max, gene);
  }
});

test('Ohne Mutation stammt jedes Gen des Kindes von Mutter oder Vater', () => {
  const rng = new Random(2), mother = randomGenome(rng), father = randomGenome(rng);
  for (let i = 0; i < 50; i++) {
    const child = crossover(mother, father, rng, 0);
    for (const gene in GENES) assert.ok(child[gene] === mother[gene] || child[gene] === father[gene], gene);
  }
});

test('Genetische Distanz: 0 bei Gleichheit, symmetrisch, höchstens 1', () => {
  const rng = new Random(3), a = randomGenome(rng), b = randomGenome(rng);
  assert.equal(geneticDistance(a, a), 0);
  assert.equal(geneticDistance(a, b), geneticDistance(b, a));
  const low = {}, high = {};
  for (const [gene, [min, max]] of Object.entries(GENES)) { low[gene] = min; high[gene] = max; }
  assert.ok(Math.abs(geneticDistance(low, high) - 1) < 1e-12);
});

test('Anbinden: Zellbaum bleibt gültig, Kontaktzellen berühren sich genau', () => {
  const rng = new Random(4);
  const genome = { ...randomGenome(rng), size: 5 };
  const predator = organismAt(0, 0, 0.7, genome);
  // Beute mit drei Zellen in einer Kette, berührt den Jäger mit ihrer letzten Zelle
  const preyBody = [
    { localX: 0, localY: 0, radius: 3, hue: 0, diet: 0, parent: -1 },
    { localX: 6, localY: 0, radius: 3, hue: 0, diet: 0, parent: 0 },
    { localX: 12, localY: 0, radius: 3, hue: 0, diet: 0, parent: 1 },
  ];
  const prey = organismAt(-19, 0, 0, genome, preyBody);
  attachPrey(predator, 0, prey, 2);
  placeBody(predator);

  assert.equal(predator.cellCount, 4);
  assertValidTree(predator.body);
  assert.equal(predator.body[1 + 2].parent, 0, 'Kontaktzelle der Beute hängt am Jäger');
  const [head, contact] = [predator.body[0], predator.body[3]];
  assert.ok(Math.abs(Math.hypot(contact.worldX - head.worldX, contact.worldY - head.worldY) - 8) < 1e-9);
});

test('Körpermutation erzeugt immer einen gültigen Baum', () => {
  const rng = new Random(5);
  let genome = randomGenome(rng), body = createBody(genome);
  for (let i = 0; i < 3000; i++) {
    genome = mutateGenome(genome, rng, 0.08);
    body = mutateBody(body, genome, rng, 0.8); // zehnfache Stärke, damit oft gewachsen und geschrumpft wird
    assertValidTree(body);
    assert.equal(body[0].radius, genome.size);
  }
});

test('Raster findet alle Objekte im Suchquadrat und keine weit entfernten', () => {
  const grid = new SpatialGrid(480, 40), rng = new Random(6), items = [];
  for (let i = 0; i < 500; i++) { const p = rng.pointInDisc(470); items.push(p); grid.insert(p.x, p.y, p); }
  const found = new Set();
  grid.forEachNear(100, -50, 60, (p) => { found.add(p); });
  for (const p of items) {
    if (Math.abs(p.x - 100) <= 60 && Math.abs(p.y + 50) <= 60) assert.ok(found.has(p), 'Objekt im Quadrat fehlt');
    if (Math.hypot(p.x - 100, p.y + 50) > 60 + 2 * 40 * Math.SQRT2) assert.ok(!found.has(p), 'weit entferntes Objekt gefunden');
  }
});

test('Lange Simulation bleibt numerisch gesund', () => {
  const world = new World({ seed: 9 });
  for (let i = 0; i < 4000; i++) world.step();
  for (const o of world.organisms) {
    assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y) && Number.isFinite(o.energy), `Organismus ${o.id}`);
    assert.ok(Math.hypot(o.x, o.y) <= 480, `Organismus ${o.id} außerhalb der Schale`);
    assertValidTree(o.body);
  }
});
