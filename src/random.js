import { FULL_TURN } from './config.js';

/**
 * Zufallsgenerator mit Startwert (Mulberry32).
 * Gleicher Seed → gleicher Verlauf: Experimente lassen sich wiederholen und Tests vergleichen Läufe exakt.
 * Ohne Seed verhält er sich wie Math.random.
 */
export class Random {
  /** @param {number|null} seed  null = Math.random verwenden */
  constructor(seed = null) {
    if (seed === null) {
      this.next = Math.random;
    } else {
      let state = seed >>> 0;
      this.next = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
  }

  /** Gleichverteilt in [min, max). */
  range(min, max) {
    return min + this.next() * (max - min);
  }

  /** true mit Wahrscheinlichkeit p. */
  chance(p) {
    return this.next() < p;
  }

  /** Ganzzahl in [0, n). */
  index(n) {
    return (this.next() * n) | 0;
  }

  /** Winkel in [0, voller Kreis). */
  angle() {
    return this.next() * FULL_TURN;
  }

  /**
   * Näherungsweise normalverteilt um 0 mit Standardabweichung ≈ 1.
   * Summe dreier Gleichverteilungen (Irwin-Hall), skaliert: schnell und ohne Ausreißer jenseits ±1,7.
   */
  approxGauss() {
    return (this.next() + this.next() + this.next() - 1.5) * 1.15;
  }

  /** Gleichverteilter Punkt in einem Kreis um den Ursprung. */
  pointInDisc(radius) {
    const r = radius * Math.sqrt(this.next());
    const t = this.next() * FULL_TURN;
    return { x: Math.cos(t) * r, y: Math.sin(t) * r };
  }
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
