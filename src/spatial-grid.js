import { clamp } from './random.js';

/**
 * Gleichmäßiges Raster über die Schale (Uniform Grid / Spatial Hashing).
 * Statt jedes Objekt mit jedem zu vergleichen (O(n²)), durchsucht eine Abfrage nur die Rasterzellen,
 * die den Suchkreis überdecken. Das Raster wird jeden Takt geleert und neu befüllt.
 */
export class SpatialGrid {
  constructor(worldRadius, cellSize) {
    this.worldRadius = worldRadius;
    this.cellSize = cellSize;
    this.columns = Math.ceil(2 * worldRadius / cellSize) + 1;
    this.buckets = Array.from({ length: this.columns * this.columns }, () => []);
  }

  clear() {
    for (const bucket of this.buckets) bucket.length = 0;
  }

  /** Spalte bzw. Zeile für eine Koordinate, an den Rand geklemmt. */
  columnOf(coordinate) {
    return clamp(((coordinate + this.worldRadius) / this.cellSize) | 0, 0, this.columns - 1);
  }

  insert(x, y, item) {
    this.buckets[this.columnOf(y) * this.columns + this.columnOf(x)].push(item);
  }

  /**
   * Ruft visit für jedes Objekt in den Rasterzellen auf, die das Quadrat um (x, y) mit Halbkante radius berühren.
   * Die genaue Abstandsprüfung macht der Aufrufer. Gibt visit true zurück, bricht die Suche ab.
   * @returns {boolean} true, wenn abgebrochen wurde
   */
  forEachNear(x, y, radius, visit) {
    const x0 = this.columnOf(x - radius), x1 = this.columnOf(x + radius);
    const y0 = this.columnOf(y - radius), y1 = this.columnOf(y + radius);
    for (let row = y0; row <= y1; row++) {
      for (let col = x0; col <= x1; col++) {
        const bucket = this.buckets[row * this.columns + col];
        for (let i = 0; i < bucket.length; i++) if (visit(bucket[i]) === true) return true;
      }
    }
    return false;
  }
}
