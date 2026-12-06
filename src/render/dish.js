import { WORLD, FULL_TURN } from '../config.js';
import { pixelRatio } from './canvas.js';

const COLORS = {
  dishCenter: '#0a1311',
  dishEdge: '#030606',
  rim: 'rgba(140,170,160,.45)',
  food: '#74d65e',
  link: 'rgba(230,240,235,.55)',
  ready: 'rgba(255,214,90,.8)',
  male: '#fff',
  eye: 'rgba(0,0,0,.65)',
  selection: 'rgba(255,255,255,.9)',
  senseRange: 'rgba(255,255,255,.35)',
};

/** Zeichnet die Schale mit Nahrung und Organismen und rechnet Bildschirm- in Weltkoordinaten um. */
export class DishRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  /** Mittelpunkt und Maßstab (Pixel pro Welt-Einheit). */
  geometry() {
    const { width, height } = this.canvas;
    return { centerX: width / 2, centerY: height / 2, scale: (Math.min(width, height) / 2 - 4 * pixelRatio()) / WORLD.radius };
  }

  /** Klickposition relativ zum Canvas (CSS-Pixel) in Weltkoordinaten. */
  toWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect(), ratio = pixelRatio();
    const { centerX, centerY, scale } = this.geometry();
    return { x: ((clientX - rect.left) * ratio - centerX) / scale, y: ((clientY - rect.top) * ratio - centerY) / scale };
  }

  /** Suchradius für Klicks: 22 CSS-Pixel, in Welt-Einheiten. */
  pickRadius() {
    return 22 * pixelRatio() / this.geometry().scale;
  }

  draw(world, selected) {
    const { ctx } = this, ratio = pixelRatio();
    const { centerX, centerY, scale } = this.geometry();
    const sx = (x) => centerX + x * scale, sy = (y) => centerY + y * scale;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Schale, alles Weitere wird auf sie zugeschnitten
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, WORLD.radius * scale, 0, FULL_TURN);
    const gradient = ctx.createRadialGradient(centerX, centerY, WORLD.radius * scale * 0.2, centerX, centerY, WORLD.radius * scale);
    gradient.addColorStop(0, COLORS.dishCenter);
    gradient.addColorStop(1, COLORS.dishEdge);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.clip();

    // Nahrung
    ctx.fillStyle = COLORS.food;
    const foodSize = Math.max(1.5 * ratio, 2.4 * scale);
    for (const f of world.food) ctx.fillRect(sx(f.x) - foodSize / 2, sy(f.y) - foodSize / 2, foodSize, foodSize);

    // Verbindungen zwischen Zellen, in einem Pfad für alle Organismen
    ctx.strokeStyle = COLORS.link;
    ctx.lineWidth = Math.max(1, 1.6 * scale);
    ctx.beginPath();
    for (const o of world.organisms) {
      if (o.cellCount < 2) continue;
      for (const cell of o.body) {
        if (cell.parent < 0) continue;
        const parent = o.body[cell.parent];
        ctx.moveTo(sx(cell.worldX), sy(cell.worldY));
        ctx.lineTo(sx(parent.worldX), sy(parent.worldY));
      }
    }
    ctx.stroke();

    for (const o of world.organisms) this.drawOrganism(o, sx, sy, scale, ratio);
    if (selected && !selected.dead) this.drawSelection(selected, sx, sy, scale, ratio);
    ctx.restore();

    // Rand der Schale
    ctx.strokeStyle = COLORS.rim;
    ctx.lineWidth = 3 * ratio;
    ctx.beginPath();
    ctx.arc(centerX, centerY, WORLD.radius * scale + ratio, 0, FULL_TURN);
    ctx.stroke();
  }

  drawOrganism(o, sx, sy, scale, ratio) {
    const { ctx } = this;
    for (const cell of o.body) {
      ctx.fillStyle = `hsl(${cell.hue},88%,${cell.parent < 0 ? 62 : 50}%)`;
      ctx.beginPath();
      ctx.arc(sx(cell.worldX), sy(cell.worldY), Math.max(1.6 * ratio, cell.radius * scale), 0, FULL_TURN);
      ctx.fill();
    }
    const head = o.body[0], x = sx(head.worldX), y = sy(head.worldY), r = Math.max(1.6 * ratio, head.radius * scale);
    if (o.readyTicksLeft) {
      ctx.strokeStyle = COLORS.ready;
      ctx.lineWidth = 1.2 * ratio;
      ctx.beginPath();
      ctx.arc(x, y, r + 3.5 * ratio, 0, FULL_TURN);
      ctx.stroke();
    }
    if (o.male) {
      ctx.strokeStyle = COLORS.male;
      ctx.lineWidth = Math.max(1, r * 0.3);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.85, 0, FULL_TURN);
      ctx.stroke();
    }
    // Strich in Blickrichtung
    ctx.strokeStyle = COLORS.eye;
    ctx.lineWidth = Math.max(1, r * 0.28);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(o.heading) * r, y + Math.sin(o.heading) * r);
    ctx.stroke();
  }

  drawSelection(o, sx, sy, scale, ratio) {
    const { ctx } = this;
    ctx.strokeStyle = COLORS.selection;
    ctx.lineWidth = 1.5 * ratio;
    for (const cell of o.body) {
      ctx.beginPath();
      ctx.arc(sx(cell.worldX), sy(cell.worldY), cell.radius * scale + 3 * ratio, 0, FULL_TURN);
      ctx.stroke();
    }
    ctx.setLineDash([4 * ratio, 4 * ratio]);
    ctx.strokeStyle = COLORS.senseRange;
    ctx.beginPath();
    ctx.arc(sx(o.x), sy(o.y), o.genome.sense * scale, 0, FULL_TURN);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
