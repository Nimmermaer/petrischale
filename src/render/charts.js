import { RULES, FULL_TURN } from '../config.js';
import { dietHue } from '../genome.js';
import { pixelRatio, cssVar } from './canvas.js';

export const SERIES_COLORS = { grazers: '#33c3e0', predators: '#ff4f7b', food: '#74d65e', sons: '#ffd65a', males: '#e8eeea' };

/** Mindestbreite der x-Achse in Messpunkten, damit kurze Verläufe nicht über die ganze Breite gestreckt werden. */
const MIN_POINTS = 120;

/**
 * Liniendiagramm über den Verlauf.
 * @param {HTMLCanvasElement} canvas
 * @param {object[]} history
 * @param {{key:string, color:string, divisor?:number, alpha?:number}[]} series
 * @param {number} [fixedMax] feste Obergrenze der y-Achse, sonst aus den Daten
 */
export function drawLineChart(canvas, history, series, fixedMax) {
  const ctx = canvas.getContext('2d'), { width, height } = canvas, ratio = pixelRatio();
  ctx.clearRect(0, 0, width, height);
  if (history.length < 2) return;

  let max = fixedMax || 10;
  if (!fixedMax) for (const h of history) for (const s of series) max = Math.max(max, h[s.key] / (s.divisor || 1));

  const points = Math.max(history.length, MIN_POINTS);
  const toY = (value) => height - 2 * ratio - value / max * (height - 6 * ratio);
  for (const { key, color, divisor = 1, alpha = 1 } of series) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * ratio;
    ctx.beginPath();
    history.forEach((h, i) => {
      const x = i / (points - 1) * width, y = toY(h[key] / divisor);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = cssVar('--mute', '#888');
  ctx.font = `${12 * ratio}px Inter,sans-serif`;
  ctx.fillText(String(Math.round(max)), 4 * ratio, 13 * ratio);
}

/** Gestrichelte waagerechte Linie bei einem Anteil der Höhe, passend zu drawLineChart. */
export function drawReferenceLine(canvas, fraction) {
  const ctx = canvas.getContext('2d'), { width, height } = canvas, ratio = pixelRatio();
  const y = height - 2 * ratio - fraction * (height - 6 * ratio);
  ctx.strokeStyle = cssVar('--mute', '#888');
  ctx.setLineDash([3 * ratio, 3 * ratio]);
  ctx.lineWidth = ratio;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(width, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Genraum: waagerecht Ernährung, senkrecht Zellzahl (Wurzelskala), ein Punkt pro Organismus. */
export function drawGenomeScatter(canvas, organisms) {
  const ctx = canvas.getContext('2d'), { width, height } = canvas, ratio = pixelRatio(), pad = 6 * ratio;
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = cssVar('--line', '#444');
  ctx.lineWidth = ratio;
  ctx.strokeRect(pad / 2, pad / 2, width - pad, height - pad);

  // Grenze zwischen Pflanzenfressern und Jägern
  const borderX = RULES.predatorDiet * (width - 2 * pad) + pad;
  ctx.beginPath();
  ctx.moveTo(borderX, pad / 2);
  ctx.lineTo(borderX, height - pad / 2);
  ctx.setLineDash([3 * ratio, 3 * ratio]);
  ctx.stroke();
  ctx.setLineDash([]);

  const top = Math.sqrt(RULES.maxBodyCells - 1);
  for (const o of organisms) {
    const x = pad + o.genome.diet * (width - 2 * pad);
    const jitter = (Math.random() - 0.5) * 3 * ratio; // nur Darstellung, beeinflusst die Simulation nicht
    const y = height - pad - Math.sqrt(o.cellCount - 1) / top * (height - 2 * pad) + jitter;
    ctx.fillStyle = `hsla(${dietHue(o.genome.diet)},88%,58%,.6)`;
    ctx.beginPath();
    ctx.arc(x, y, 2.6 * ratio, 0, FULL_TURN);
    ctx.fill();
  }
}
