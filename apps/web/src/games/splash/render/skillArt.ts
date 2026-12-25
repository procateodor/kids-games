import { TAU, clamp01, easeOutBack, easeOutCubic, starPath } from '../../kit/canvas';
import type { SkillId } from '../engine/types';
import { bar, bubbleShape, canShape, dot, dropShape, heartShape, oval } from './art';
import type { Palette } from './palette';

/** The skills' small pictures, on the cards (D-198). A file apart from the others: the first cards come well after a run has begun. */
type Ctx = CanvasRenderingContext2D;

const arrow = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void => {
  bar(ctx, x0, y0, x1, y1, w, color);
  const a = Math.atan2(y1 - y0, x1 - x0);
  bar(ctx, x1, y1, x1 - Math.cos(a - 0.6) * w * 2.4, y1 - Math.sin(a - 0.6) * w * 2.4, w, color);
  bar(ctx, x1, y1, x1 - Math.cos(a + 0.6) * w * 2.4, y1 - Math.sin(a + 0.6) * w * 2.4, w, color);
};

/** A skill's picture in a square of `size` pixels about the origin: drops, and what the skill does to them. */
export function drawSkill(ctx: Ctx, id: SkillId, size: number, pal: Palette): void {
  const s = size / 2;
  const { water, mud, gold, stone } = pal;
  const w = Math.max(1.5, s * 0.1);
  switch (id) {
    case 'twin': dropShape(ctx, -s * 0.32, 0, s * 0.36, water); dropShape(ctx, s * 0.32, 0, s * 0.36, water); break;
    case 'side': dropShape(ctx, 0, s * 0.05, s * 0.3, water); arrow(ctx, -s * 0.4, 0, -s * 0.85, 0, w, water.edge); arrow(ctx, s * 0.4, 0, s * 0.85, 0, w, water.edge); break;
    case 'back': dropShape(ctx, 0, -s * 0.3, s * 0.28, water); arrow(ctx, 0, s * 0.25, 0, s * 0.82, w, water.edge); break;
    case 'diag': dropShape(ctx, 0, s * 0.3, s * 0.3, water); arrow(ctx, -s * 0.25, -s * 0.2, -s * 0.7, -s * 0.72, w, water.edge); arrow(ctx, s * 0.25, -s * 0.2, s * 0.7, -s * 0.72, w, water.edge); break;
    case 'bounce':
      ctx.fillStyle = stone.face;
      ctx.fillRect(-s * 0.85, -s * 0.85, s * 1.7, s * 0.26);
      bar(ctx, -s * 0.7, s * 0.6, -s * 0.05, -s * 0.5, w, water.edge);
      arrow(ctx, -s * 0.05, -s * 0.5, s * 0.6, s * 0.5, w, water.edge);
      dropShape(ctx, -s * 0.7, s * 0.55, s * 0.2, water);
      break;
    case 'pierce': dot(ctx, 0, 0, s * 0.42, mud.face); arrow(ctx, -s * 0.85, 0, s * 0.85, 0, w * 1.2, water.face); break;
    case 'big': dropShape(ctx, 0, s * 0.1, s * 0.62, water); break;
    case 'pump': dropShape(ctx, s * 0.25, 0, s * 0.4, water); for (const dy of [-0.35, 0, 0.35]) bar(ctx, -s * 0.8, dy * s + s * 0.1, -s * 0.35, dy * s + s * 0.1, w, water.edge); break;
    case 'reach': dropShape(ctx, 0, -s * 0.4, s * 0.3, water); bar(ctx, 0, s * 0.1, 0, s * 0.85, w * 1.3, water.light); bar(ctx, -s * 0.3, s * 0.3, -s * 0.3, s * 0.8, w, water.light); bar(ctx, s * 0.3, s * 0.3, s * 0.3, s * 0.8, w, water.light); break;
    case 'bubble': bubbleShape(ctx, 0, 0, s * 0.68, pal); break;
    case 'rainbow':
      pal.rainbow.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = s * 0.12; ctx.beginPath(); ctx.arc(0, 0, s * (0.82 - i * 0.11), 0, TAU); ctx.stroke(); });
      break;
    case 'puddle': oval(ctx, 0, s * 0.25, s * 0.85, s * 0.4, water.edge); oval(ctx, 0, s * 0.18, s * 0.82, s * 0.38, water.face); oval(ctx, -s * 0.3, s * 0.1, s * 0.22, s * 0.08, water.light); break;
    case 'magnet':
      ctx.strokeStyle = pal.heart.face;
      ctx.lineWidth = s * 0.3;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(0, -s * 0.1, s * 0.45, Math.PI, 0);
      ctx.lineTo(s * 0.45, s * 0.4);
      ctx.moveTo(-s * 0.45, -s * 0.1);
      ctx.lineTo(-s * 0.45, s * 0.4);
      ctx.stroke();
      ctx.fillStyle = stone.light;
      ctx.fillRect(-s * 0.6, s * 0.4, s * 0.3, s * 0.2);
      ctx.fillRect(s * 0.3, s * 0.4, s * 0.3, s * 0.2);
      dropShape(ctx, 0, s * 0.45, s * 0.16, water);
      break;
    case 'heart': heartShape(ctx, 0, 0, s * 0.62, pal.heart); break;
    case 'shine': ctx.fillStyle = gold.edge; ctx.beginPath(); starPath(ctx, 0, s * 0.08, s * 0.8); ctx.fill(); ctx.fillStyle = gold.face; ctx.beginPath(); starPath(ctx, 0, 0, s * 0.8); ctx.fill(); break;
    case 'sprinkler':
      ctx.fillStyle = stone.face;
      ctx.fillRect(-s * 0.12, s * 0.2, s * 0.24, s * 0.65);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; dropShape(ctx, Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6 + s * 0.15, s * 0.14, water); }
      break;
    case 'cold': for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; bar(ctx, -Math.cos(a) * s * 0.75, -Math.sin(a) * s * 0.75, Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.75, w * 1.2, water.face); } dot(ctx, 0, 0, s * 0.16, water.light); break;
    case 'foam': for (const [x, y, r] of [[-0.3, 0.2, 0.42], [0.35, 0.25, 0.34], [0.05, -0.35, 0.36]] as const) { dot(ctx, x * s, y * s, r * s, pal.white); bubbleShape(ctx, x * s, y * s, r * s, pal); } break;
    case 'chain':
      dropShape(ctx, -s * 0.55, s * 0.3, s * 0.24, water);
      dropShape(ctx, s * 0.55, s * 0.3, s * 0.24, water);
      ctx.strokeStyle = water.edge;
      ctx.lineWidth = w;
      ctx.setLineDash([w * 1.5, w * 1.5]);
      ctx.beginPath();
      ctx.arc(0, s * 0.2, s * 0.55, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    case 'step': oval(ctx, -s * 0.3, s * 0.25, s * 0.22, s * 0.4, pal.wood.face, -0.2); oval(ctx, s * 0.3, -s * 0.25, s * 0.22, s * 0.4, pal.wood.face, 0.2); dot(ctx, -s * 0.36, -s * 0.3, s * 0.12, pal.wood.face); dot(ctx, s * 0.36, -s * 0.8, s * 0.12, pal.wood.face); break;
    case 'calm':
      dot(ctx, 0, 0, s * 0.75, stone.face);
      dot(ctx, 0, 0, s * 0.6, pal.white);
      bar(ctx, 0, 0, 0, -s * 0.42, w, pal.inkText);
      bar(ctx, 0, 0, s * 0.3, s * 0.1, w, pal.inkText);
      break;
    case 'tank': canShape(ctx, 0, s * 0.05, s * 0.5, pal); break;
    case 'geyser':
      oval(ctx, 0, s * 0.7, s * 0.6, s * 0.18, water.edge);
      ctx.fillStyle = water.face;
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, s * 0.7);
      ctx.quadraticCurveTo(-s * 0.3, -s * 0.3, -s * 0.55, -s * 0.5);
      ctx.quadraticCurveTo(0, -s * 1.1, s * 0.55, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.3, -s * 0.3, s * 0.22, s * 0.7);
      ctx.fill();
      bar(ctx, 0, s * 0.5, 0, -s * 0.4, w, water.light);
      break;
    case 'cloud':
      for (const [x, y, r] of [[-0.4, -0.25, 0.3], [0, -0.4, 0.4], [0.42, -0.25, 0.3]] as const) dot(ctx, x * s, y * s, r * s, stone.light);
      for (const dx of [-0.35, 0.05, 0.4]) dropShape(ctx, dx * s, s * 0.5, s * 0.14, water);
      break;
    case 'lucky': dropShape(ctx, -s * 0.1, s * 0.15, s * 0.5, water); ctx.fillStyle = gold.face; ctx.beginPath(); starPath(ctx, s * 0.5, -s * 0.45, s * 0.36); ctx.fill(); break;
    case 'towel':
      ctx.fillStyle = pal.white;
      ctx.beginPath();
      ctx.roundRect(-s * 0.6, -s * 0.7, s * 1.2, s * 1.4, s * 0.12);
      ctx.fill();
      ctx.fillStyle = water.face;
      ctx.fillRect(-s * 0.6, -s * 0.4, s * 1.2, s * 0.2);
      ctx.fillRect(-s * 0.6, s * 0.25, s * 1.2, s * 0.2);
      // (white on a white card: its edge says where it ends)
      ctx.strokeStyle = water.edge;
      ctx.lineWidth = s * 0.09;
      ctx.beginPath();
      ctx.roundRect(-s * 0.6, -s * 0.7, s * 1.2, s * 1.4, s * 0.12);
      ctx.stroke();
      break;
    case 'burst': dropShape(ctx, 0, -s * 0.38, s * 0.3, water); dropShape(ctx, 0, s * 0.42, s * 0.3, water); break;
    case 'focus':
      for (const [r, c] of [[0.8, pal.heart.face], [0.56, pal.white], [0.32, pal.heart.face]] as const) dot(ctx, 0, 0, r * s, c);
      dropShape(ctx, 0, 0, s * 0.14, water);
      break;
  }
}

/** How long a new skill takes to go into the hero, and the ring of water that answers it (ms). */
export const GAIN_MS = 1150;
const DIVE = 480;
/**
 * A skill just taken (D-216): its picture stands over the hero's head in a wheel of light, dives into it, and a ring of
 * water runs out over the ground. `(x, y)` is the hero's middle, `r` half its height, `u` a tile. Without motion the
 * picture fades in and out where it stands.
 */
export function drawGain(ctx: Ctx, id: SkillId, x: number, y: number, r: number, u: number, since: number, pal: Palette, still: boolean): void {
  if (since < 0 || since >= GAIN_MS) return;
  const dive = still ? 0 : clamp01((since - DIVE) / 190);
  if (!still && since > DIVE + 150) {
    const q = (since - DIVE - 150) / (GAIN_MS - DIVE - 150);
    for (const [k, w] of [[1, 0.2], [0.72, 0.1]] as const) {
      ctx.globalAlpha = (1 - q) * 0.75; ctx.strokeStyle = k === 1 ? pal.water.face : pal.white; ctx.lineWidth = u * w * (1 - q * 0.5);
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.8, u * 2.5 * k * easeOutCubic(q), u * 1.9 * k * easeOutCubic(q), 0, 0, TAU); ctx.stroke();
    }
  }
  if (dive < 1) {
    const grow = still ? 1 : easeOutBack(clamp01(since / 230));
    const size = u * 0.62 * grow * (1 - dive * 0.7);
    const cy = y - r * 2.1 - u * 0.35 + dive * dive * (r * 2.1 + u * 0.35);
    ctx.save(); ctx.translate(x, cy);
    ctx.globalAlpha = still ? Math.min(1, since / 150, (GAIN_MS - since) / 300) : 1;
    ctx.fillStyle = pal.gold.light;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) { const a = (still ? 0 : since / 700) + (i / 9) * TAU; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.17) * size * 1.75, Math.sin(a - 0.17) * size * 1.75); ctx.lineTo(Math.cos(a + 0.17) * size * 1.75, Math.sin(a + 0.17) * size * 1.75); ctx.closePath(); }
    ctx.fill();
    ctx.fillStyle = pal.gold.face; ctx.beginPath(); ctx.arc(0, 0, size * 1.14, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.white; ctx.beginPath(); ctx.arc(0, 0, size, 0, TAU); ctx.fill();
    drawSkill(ctx, id, size * 1.45, pal);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
