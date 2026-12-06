import { GENES, SPECIES_GENES, RULES } from './config.js';
import { clamp } from './random.js';

/** @typedef {{size:number, speed:number, sense:number, diet:number, bond:number, sons:number, threshold:number}} Genome */

/**
 * Jedes Gen mutiert mit RULES.geneMutationChance um einen normalverteilten Betrag.
 * Die Stärke ist relativ zum Wertebereich des Gens, das Ergebnis bleibt im Bereich.
 * @param {Genome} genome @param {import('./random.js').Random} rng @param {number} strength
 * @returns {Genome}
 */
export function mutateGenome(genome, rng, strength) {
  const result = {};
  for (const gene in GENES) {
    const [min, max] = GENES[gene];
    let value = genome[gene];
    if (rng.chance(RULES.geneMutationChance)) value += rng.approxGauss() * strength * (max - min);
    result[gene] = clamp(value, min, max);
  }
  return result;
}

/** Zufälliges Genom über den ganzen Wertebereich, Bindungsneigung nur bis zur Hälfte (für Zuwanderer). */
export function randomGenome(rng) {
  const genome = {};
  for (const gene in GENES) {
    const [min, max] = GENES[gene];
    genome[gene] = rng.range(min, max);
  }
  genome.bond *= 0.5;
  return genome;
}

/** Uniform Crossover: jedes Gen stammt zufällig von Mutter oder Vater, danach Mutation. */
export function crossover(mother, father, rng, strength) {
  const child = {};
  for (const gene in GENES) child[gene] = rng.chance(0.5) ? mother[gene] : father[gene];
  return mutateGenome(child, rng, strength);
}

/** Normierte euklidische Distanz über die Art-Gene: 0 = identisch, 1 = maximal verschieden. */
export function geneticDistance(a, b) {
  let sum = 0;
  for (const gene of SPECIES_GENES) {
    const [min, max] = GENES[gene];
    const d = (a[gene] - b[gene]) / (max - min);
    sum += d * d;
  }
  return Math.sqrt(sum / SPECIES_GENES.length);
}

export const isPredator = (genome) => genome.diet > RULES.predatorDiet;

/** Farbton für eine Ernährung: Cyan (Pflanze) bis Pink (Fleisch). */
export const dietHue = (diet) => 190 + diet * 155;
