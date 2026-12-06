/**
 * Alle festen Größen des Modells an einer Stelle.
 * Einheiten: Längen in Welt-Einheiten (Schalenradius = 480), Zeit in Takten.
 */

/** Ein voller Kreis. Bewusst auf 6.2832 gerundet, damit die Ergebnisse mit v1–v4 übereinstimmen. */
export const FULL_TURN = 6.2832;

export const WORLD = {
  radius: 480,
  /** Kantenlänge einer Rasterzelle für die Nachbarschaftssuche. */
  gridCellSize: 40,
  initialFood: 700,
  maxFood: 2500,
  /** Anteil des Radius, innerhalb dessen Nahrung und Neuankömmlinge erscheinen. */
  spawnRadiusFactor: 0.97,
  maxOrganisms: 900,
  maxCells: 6000,
  historyEvery: 10,
  historyLength: 500,
};

/** Wertebereich jedes Gens: [min, max]. */
export const GENES = {
  size: [2.5, 11],     // Radius der Kopfzelle
  speed: [0.3, 3.2],   // Tempo-Faktor
  sense: [15, 130],    // Sichtweite
  diet: [0, 1],        // 0 = Pflanze, 1 = Fleisch
  bond: [0, 1],        // Wahrscheinlichkeit, Beute anzubinden statt zu verdauen
  sons: [0, 1],        // Anteil Söhne unter den Kindern (wirkt bei der Mutter)
  threshold: [0.3, 2.5], // Faktor auf die Fortpflanzungsschwelle
};

/** Gene, die über Artgrenze und Verwandtschaft entscheiden. Söhne- und Schwellen-Gen zählen nicht dazu. */
export const SPECIES_GENES = ['size', 'speed', 'sense', 'diet', 'bond'];

export const RULES = {
  // Ernährung
  foodEnergy: 10,
  /** Ab dieser Ernährung gilt ein Organismus als Jäger. */
  predatorDiet: 0.4,
  /** Ab dieser Ernährung sucht der Kopf keine Pflanzennahrung mehr. */
  stopsSeekingFoodDiet: 0.85,
  /** Ab dieser Ernährung frisst eine Zelle bei Berührung keine Pflanzen mehr. */
  cellStopsGrazingDiet: 0.95,
  /** Reichweite, in der eine Zelle Nahrung aufnimmt, über ihren Radius hinaus. */
  grazeReach: 1.5,
  /** Ein Jäger frisst nur Organismen, deren Masse er um diesen Faktor übertrifft. */
  preyMassRatio: 1.3,
  /** Energie pro Masseeinheit der verdauten Beute. */
  preyEnergyPerMass: 5,
  /** Anteil der gespeicherten Energie der Beute beim Verdauen. */
  preyStoredEnergyShare: 0.6,
  /** Anteil der gespeicherten Energie der Beute beim Anbinden. */
  bondedStoredEnergyShare: 0.5,
  /** Verdauungspause nach einem Fang. */
  digestPause: 30,
  /** Jäger jagen nur, wenn ihre Energie unter diesem Anteil der Grundschwelle liegt. */
  hungerFraction: 0.6,
  /** Suchradius um eine Zelle für Kontakte mit fremden Zellen. */
  contactSearchReach: 11,

  // Verwandtschaft und Art
  /** Unter dieser genetischen Distanz greift man einander nicht an. */
  kinDistance: 0.12,
  /** Unter dieser genetischen Distanz kann man sich paaren. */
  speciesDistance: 0.2,

  // Körper
  maxBodyCells: 60,
  bodyGrowChance: 0.04,
  bodyShedChance: 0.06,

  // Kosten pro Takt
  basalCostPerMass: 0.002,
  moveCostPerMass: 0.0012,
  senseCost: 0.0005,
  cellCost: 0.01,

  // Bewegung
  /** Sieht ein Organismus Beute und Nahrung, wählt er ab dieser Ernährung die Beute. */
  prefersPreyDiet: 0.5,
  wanderSpeed: 0.5,
  readyWanderSpeed: 0.8,
  maxTurn: 0.5,
  wanderJitter: 0.25,
  wallBounceJitter: 0.6,

  // Fortpflanzung
  thresholdBase: 20,
  thresholdPerMass: 1.6,
  matureAge: 150,
  infertileAge: 2600,
  maxAge: 3200,
  readyWindow: 400,
  restAfterMissed: 200,
  /** Abstand, ab dem sich zwei Partner berühren, über die Zellradien hinaus. */
  matingReach: 3,
  childrenPerMating: 2,
  /** Anteil der gemeinsamen Hälfte, den jedes Kind als Startenergie bekommt. */
  childEnergyShare: 0.45,
  /** Obergrenze der Energie: Grundschwelle × max(capMinFactor, Schwellen-Gen × capGeneFactor). */
  energyCapMinFactor: 1.3,
  energyCapGeneFactor: 1.1,

  // Zuwanderung
  immigrationEvery: 150,
  immigrantEnergy: 60,
  immigrantScatter: 15,

  /** Wahrscheinlichkeit, dass ein einzelnes Gen bei der Vererbung mutiert. */
  geneMutationChance: 0.7,
  /** Referenzwert der Mutationsstärke, auf den sich Körpermutationen beziehen. */
  referenceMutation: 0.08,
};

/** Einstellungen, die die Oberfläche zur Laufzeit ändert. */
export const DEFAULT_SETTINGS = {
  foodPerTick: 2.5,
  mutation: 0.08,
  drag: 0.2,
  immigration: true,
  bonding: true,
  /** 'gene' = Söhne-Gen der Mutter, 'coin' = fest 50 : 50 */
  sexMode: 'gene',
};
