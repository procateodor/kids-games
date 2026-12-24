import { TAU, clamp, slab } from '../../kit/canvas';
import { linesOf } from '../engine/game';
import type { G } from './brush';
import { CHOICE, drawWholeThing } from './scene';
import { drawChip } from './signs';

/** Several things to choose from: each on its own card with its signs, and in a small cloud what the friend who asks would like first. */
CHOICE.card = (g, o, mark, bob, p) => {
  const r = o.half; const high = Math.max(56, r * 1.3); const wide = Math.max(26, r * 1.18); const round = Math.min(22, r * 0.3);
  g.save();
  g.translate(o.x, o.y);
  slab(g, -wide, -high, wide * 2, high * 2, round, mark ? p.burstHot : p.chip, mark ? p.chipLip : p.ringTrack, 5);
  if (mark) { g.strokeStyle = p.chipLip; g.lineWidth = 4; g.beginPath(); g.roundRect(-wide, -high, wide * 2, high * 2, round); g.stroke(); }
  drawWholeThing(g, o.spec, o.lines, 0, high * 0.26 + bob, r);
  // its signs, in the order they will come
  const asks = linesOf(o.spec).sort((m, n) => m.order - n.order); const cr = clamp(r * 0.28, 15, 26);
  asks.forEach((q, k) => { const x = (k - (asks.length - 1) / 2) * cr * 2.2; g.fillStyle = p.ringTrack; g.beginPath(); g.arc(x, -high * 0.54, cr * 1.12, 0, TAU); g.fill(); drawChip(g, q.rule, x, -high * 0.54, cr, -1, 0, p); });
  g.restore();
};
CHOICE.wish = (g, l, who, o, p) => {
  const f = l.friends[who]!; const side = who ? -1 : 1; const r = Math.max(26, f.u * 0.86);
  // (upright beside its head; on a low, wide screen over it, clear of the things)
  const x = l.upright ? f.x + side * (f.u * 0.95 + r * 0.8) : f.x - side * f.u * 0.2; const y = Math.max(r + 6, f.y - (l.upright ? f.u * 1.05 : f.u * 2.3 + r * 0.5));
  g.fillStyle = p.chipLip; g.globalAlpha = 0.35; cloud(g, x, y + 3, r); g.globalAlpha = 1; g.fillStyle = p.chip; cloud(g, x, y, r);
  const d = l.upright ? [0.95, 0.72, 1.22, 0.95] : [0.1, 1, 0, 1.3];
  g.beginPath(); g.arc(x - side * r * d[0]!, y + r * d[1]!, r * 0.17, 0, TAU); g.arc(x - side * r * d[2]!, y + r * d[3]!, r * 0.1, 0, TAU); g.fill();
  drawWholeThing(g, o.spec, o.lines, x, y, r * 0.8, -0.3);
};
/** A thought's cloud about (x, y). */
function cloud(g: G, x: number, y: number, r: number): void {
  g.beginPath();
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; const q = r * (0.52 + 0.06 * (i % 2)); const px = x + Math.cos(a) * r * 0.66; const py = y + Math.sin(a) * r * 0.42; g.moveTo(px + q, py); g.arc(px, py, q, 0, TAU); }
  g.fill();
}
