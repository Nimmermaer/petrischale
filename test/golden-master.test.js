/**
 * Golden-Master-Test (Characterization Test): Die modulare Simulation muss exakt dasselbe tun wie der
 * kompakte Code von v4. Beide laufen mit demselben Seed; nach jedem Abschnitt werden alle Organismen verglichen.
 * Weicht auch nur eine Nachkommastelle ab, ist beim Umbau eine Regel oder die Reihenfolge der Zufallszahlen verändert worden.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { World } from '../src/world.js';
import { Random } from '../src/random.js';

function loadLegacy(seed) {
  const source = readFileSync(new URL('./legacy/v4-core.js', import.meta.url), 'utf8');
  const fakeMath = Object.create(Math);
  fakeMath.random = new Random(seed).next;
  return new Function('Math', `${source}
    return { seed, step, get agents() { return agents }, get stats() { return { tick, kills, bonds, births, missed, maxGen } } };`)(fakeMath);
}

const snapshotLegacy = (a) => ({
  id: a.id, x: a.x, y: a.y, heading: a.h, energy: a.e, age: a.age, male: a.male, cells: a.n, mass: a.M,
  ready: a.ready, rest: a.rest, genome: Object.values(a.g),
});
const snapshotNew = (o) => ({
  id: o.id, x: o.x, y: o.y, heading: o.heading, energy: o.energy, age: o.age, male: o.male, cells: o.cellCount, mass: o.mass,
  ready: o.readyTicksLeft, rest: o.restTicksLeft, genome: Object.values(o.genome),
});

for (const seed of [1, 42, 2026]) {
  test(`modulare Simulation entspricht v4 exakt (Seed ${seed})`, () => {
    const legacy = loadLegacy(seed);
    legacy.seed();
    const world = new World({ seed });
    assert.deepEqual(world.organisms.map(snapshotNew), legacy.agents.map(snapshotLegacy), 'Startpopulation');

    for (let checkpoint = 1; checkpoint <= 8; checkpoint++) {
      for (let i = 0; i < 500; i++) { legacy.step(); world.step(); }
      const s = legacy.stats;
      assert.deepEqual(
        { tick: world.tick, kills: world.kills, bonds: world.bonds, matings: world.matings, missed: world.missedWindows, maxGen: world.maxGeneration },
        { tick: s.tick, kills: s.kills, bonds: s.bonds, matings: s.births, missed: s.missed, maxGen: s.maxGen },
        `Zähler nach Takt ${world.tick}`);
      assert.deepEqual(world.organisms.map(snapshotNew), legacy.agents.map(snapshotLegacy), `Organismen nach Takt ${world.tick}`);
    }
  });
}
