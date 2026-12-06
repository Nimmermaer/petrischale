/** Hilfen für scharfe Canvas-Grafik auf Displays mit hoher Pixeldichte. */

export const pixelRatio = () => window.devicePixelRatio || 1;

/** Zeichenfläche auf die angezeigte Größe × Pixeldichte setzen. */
export function fitToDisplay(canvas) {
  const rect = canvas.getBoundingClientRect(), ratio = pixelRatio();
  canvas.width = Math.max(1, Math.round(rect.width * ratio));
  canvas.height = Math.max(1, Math.round(rect.height * ratio));
}

/** Wert einer CSS-Variable, damit Diagramme dem hellen und dunklen Design folgen. */
export function cssVar(name, fallback) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}
