import { TAU } from '../../kit/canvas';
import { BODY, blob, dot, face, line, poly, star, zig, type Mood } from './art';
import type { Palette, Tint } from './palette';

/**
 * The twelve big clouds (D-200): the same great body, each with a hat, beard or crown of its own. They are a file
 * apart, fetched when a stage that has one begins (renderer.ts) and with the camp's map: a sky's first seven stages
 * never draw one.
 */

type Ctx = CanvasRenderingContext2D;

/** The tints of the twelve big clouds, in the journey's order. */
const BOSS_TINT: readonly Tint[] = ['grey', 'ice', 'plum', 'slate', 'dusk', 'teal', 'ice', 'storm', 'plum', 'slate', 'sand', 'storm'];

/** Four builds of a big cloud, and which of them each has: broad, tall, squat and round. The top is where a hat sits on all of them. */
const TALL = [-0.5, 0.26, 0.5, 0.5, 0.26, 0.5, -0.34, -0.26, 0.5, 0.36, -0.26, 0.48, 0, -0.44, 0.5, 0, 0.42, 0.56, -0.6, 0.6, 0.3, 0.6, 0.6, 0.3];
const SQUAT = [-0.86, 0.2, 0.42, -0.46, -0.16, 0.5, 0, -0.34, 0.6, 0.5, -0.16, 0.5, 0.88, 0.2, 0.42, -0.4, 0.34, 0.48, 0.1, 0.38, 0.5, 0.52, 0.34, 0.46];
const ROUND = [0, 0, 0.92, -0.72, -0.2, 0.32, 0.72, -0.2, 0.32, -0.78, 0.3, 0.34, 0.78, 0.3, 0.34, -0.4, -0.66, 0.32, 0.4, -0.66, 0.32, -0.36, 0.72, 0.36, 0.36, 0.72, 0.36];
const BUILD: readonly (readonly number[])[] = [BODY.boss, SQUAT, TALL, BODY.boss, SQUAT, ROUND, TALL, BODY.boss, ROUND, BODY.boss, ROUND, TALL];

/** One of a big cloud's two soft hands, about (0, 0): the renderer lifts them before a move and holds its belly with them while it laughs. */
export function drawHand(ctx: Ctx, id: number, r: number, mood: Mood, pal: Palette): void {
  const t = mood === 1 ? pal.happy : pal.sulk[BOSS_TINT[id % 12]!];
  const lobes = [0, 0, 0.23, -0.16, -0.12, 0.13, 0.02, -0.2, 0.13, 0.18, -0.08, 0.12];
  // (a darker line right round it, so it is seen as a hand over the body too)
  for (let i = 0; i < lobes.length; i += 3) dot(ctx, lobes[i]! * r, lobes[i + 1]! * r + r * 0.02, lobes[i + 2]! * r + r * 0.055, t.edge);
  blob(ctx, lobes, r, 0, t.face);
  dot(ctx, -r * 0.03, -r * 0.06, r * 0.08, t.light);
}

/** A big cloud about (0, 0), `r` its radius: each with its own build, and its own hat, beard or crown. */
export function drawBoss(ctx: Ctx, id: number, r: number, mood: Mood, pal: Palette): void {
  const t = mood === 1 ? pal.happy : pal.sulk[BOSS_TINT[id % 12]!];
  const lip = r * 0.08;
  const gold = pal.gold;
  // behind the body
  if (id === 9) for (const [x, w] of [[-0.5, 0.9], [0, 1.2], [0.5, 0.8]] as const) line(ctx, pal.hazard.hail.face, r * 0.14, x * r, -r * 0.5, x * r * 1.3, -r * (0.7 + w * 0.5));
  if (id === 10) { ctx.strokeStyle = gold.edge; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(0, r * 0.06, r * 1.34, r * 0.4, -0.22, Math.PI, TAU); ctx.stroke(); }
  if (id === 11) poly(ctx, pal.warn, -r * 0.9, r * 0.2, -r * 1.12, r * 0.84, r * 1.12, r * 0.84, r * 0.9, r * 0.2);
  blob(ctx, BUILD[id % 12]!, r, lip * 1.3, t.edge);
  blob(ctx, BUILD[id % 12]!, r, 0, t.face);
  dot(ctx, -r * 0.3, -r * 0.5, r * 0.16, t.light);
  face(ctx, pal, mood, -r * 0.02, r * 0.26, r * 0.25, 1.5);
  const hatY = -r * 0.78;
  switch (id % 12) {
    case 0:
      // a flat cap and a bushy moustache
      ctx.fillStyle = pal.hazard.pebble.edge; ctx.beginPath(); ctx.ellipse(r * 0.04, hatY + lip, r * 0.56, r * 0.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.hazard.pebble.face; ctx.beginPath(); ctx.ellipse(r * 0.04, hatY, r * 0.56, r * 0.2, 0, 0, TAU); ctx.fill();
      for (const d of [-1, 1]) { const y = mood === 1 || mood === 3 ? 0.07 : 0.2; dot(ctx, d * r * 0.15, (y + 0.02) * r, r * 0.13, pal.happy.edge); const c = mood === 1 ? pal.sulk.grey.face : pal.white; dot(ctx, d * r * 0.15, y * r, r * 0.13, c); dot(ctx, d * r * 0.33, (y - 0.03) * r, r * 0.09, c); dot(ctx, d * r * 0.44, (y - 0.1) * r, r * 0.05, c); }
      break;
    case 1:
      // a veil of mist, and a pearl
      ctx.globalAlpha = mood === 1 ? 1 : 0.6;
      for (const y of [0.42, 0.62]) { ctx.fillStyle = mood === 1 ? pal.happy.edge : pal.white; ctx.beginPath(); ctx.roundRect(-r * 0.98, y * r, r * 1.96, r * 0.12, r * 0.06); ctx.fill(); }
      ctx.globalAlpha = 1;
      line(ctx, gold.face, r * 0.08, -r * 0.42, hatY + r * 0.14, 0, hatY + r * 0.04, r * 0.42, hatY + r * 0.14);
      dot(ctx, 0, hatY + r * 0.02, r * 0.16, gold.edge); dot(ctx, 0, hatY, r * 0.15, pal.white); dot(ctx, r * 0.04, hatY + r * 0.05, r * 0.05, pal.happy.edge);
      break;
    case 2:
      // a top hat and a monocle
      ctx.fillStyle = pal.eye; ctx.beginPath(); ctx.roundRect(-r * 0.3, hatY - r * 0.5, r * 0.6, r * 0.56, r * 0.05); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-r * 0.5, hatY, r * 1.0, r * 0.12, r * 0.06); ctx.fill();
      ctx.fillStyle = pal.warn; ctx.fillRect(-r * 0.3, hatY - r * 0.16, r * 0.6, r * 0.1);
      ctx.strokeStyle = gold.face; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.arc(r * 0.26, -r * 0.02, r * 0.16, 0, TAU); ctx.stroke();
      line(ctx, gold.face, r * 0.035, r * 0.4, r * 0.08, r * 0.5, r * 0.5);
      break;
    case 3:
      // a great striped umbrella over it
      line(ctx, pal.hazard.pebble.edge, r * 0.07, 0, hatY - r * 0.06, 0, hatY + r * 0.3);
      ctx.fillStyle = pal.hazard.meteor.edge; ctx.beginPath(); ctx.ellipse(0, hatY - r * 0.02 + lip, r * 0.98, r * 0.52, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.ellipse(0, hatY - r * 0.02, r * 0.98, r * 0.52, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = pal.white;
      for (const x of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.ellipse(x * r, hatY - r * 0.02, r * 0.16, r * 0.5 * Math.sqrt(1 - x * x * 0.9), 0, Math.PI, TAU); ctx.fill(); }
      break;
    case 4:
      // a nightcap with a bobble
      poly(ctx, pal.beam.bubble.edge, -r * 0.44, hatY + r * 0.1, r * 0.44, hatY + r * 0.1, r * 0.7, hatY - r * 0.5);
      poly(ctx, pal.beam.bubble.face, -r * 0.44, hatY + r * 0.04, r * 0.4, hatY + r * 0.04, r * 0.68, hatY - r * 0.54);
      dot(ctx, r * 0.7, hatY - r * 0.5, r * 0.12, pal.white);
      ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(-r * 0.5, hatY, r * 0.96, r * 0.14, r * 0.07); ctx.fill();
      break;
    case 5:
      // big round glasses that glint
      if (mood === 1 || mood === 3) for (const d of [-1, 1]) { ctx.strokeStyle = gold.face; ctx.lineWidth = r * 0.055; ctx.beginPath(); ctx.arc(d * r * 0.27, -r * 0.02, r * 0.21, 0, TAU); ctx.stroke(); }
      else for (const d of [-1, 1]) {
        dot(ctx, d * r * 0.27, -r * 0.02, r * 0.23, gold.face);
        dot(ctx, d * r * 0.27, -r * 0.02, r * 0.18, pal.glass);
        dot(ctx, d * r * 0.25, r * 0.01, r * 0.09, pal.eye);
        line(ctx, pal.white, r * 0.05, d * r * 0.27 - r * 0.08, -r * 0.1, d * r * 0.27 + r * 0.02, -r * 0.14);
        if (mood === 0) line(ctx, pal.eye, r * 0.06, d * r * 0.42, -r * 0.3, d * r * 0.14, -r * 0.22);
      }
      line(ctx, gold.face, r * 0.05, -r * 0.06, -r * 0.04, r * 0.06, -r * 0.04);
      star(ctx, r * 0.02, hatY, r * 0.16, pal.white);
      break;
    case 6:
      // a woolly hat and a beard of icicles
      for (let i = 0; i < 5; i++) poly(ctx, pal.hazard.flake.face, (-0.5 + i * 0.25 - 0.1) * r, r * 0.6, (-0.5 + i * 0.25 + 0.1) * r, r * 0.6, (-0.5 + i * 0.25) * r, r * (0.92 + (i % 2) * 0.16));
      ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.ellipse(0, hatY + r * 0.06, r * 0.46, r * 0.36, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(-r * 0.52, hatY, r * 1.04, r * 0.15, r * 0.07); ctx.fill();
      dot(ctx, 0, hatY - r * 0.34, r * 0.12, pal.white);
      break;
    case 7:
      // a crown of little lightnings
      for (const [x, h] of [[-0.44, 0.44], [-0.14, 0.6], [0.2, 0.62], [0.5, 0.42]] as const) zig(ctx, x * r, hatY - h * r * 0.3, h * r, pal.hazard.bolt.face);
      break;
    case 8:
      // a crescent moon and two stars
      for (const [d, color] of [[lip * 0.8, gold.edge], [0, gold.face]] as const) { const y = hatY - r * 0.2 + d; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(r * 0.02, y, r * 0.32, 0.5, TAU - 1.1); ctx.quadraticCurveTo(-r * 0.02, y + r * 0.02, r * 0.02 + Math.cos(0.5) * r * 0.32, y + Math.sin(0.5) * r * 0.32); ctx.fill(); }
      star(ctx, -r * 0.5, hatY - r * 0.04, r * 0.11, gold.face); star(ctx, r * 0.62, hatY + r * 0.2, r * 0.09, gold.face);
      break;
    case 9:
      star(ctx, 0, hatY - r * 0.04, r * 0.24, gold.face);
      break;
    case 10:
      // its ring passes in front of it too
      ctx.strokeStyle = gold.face; ctx.lineWidth = r * 0.16; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.ellipse(0, r * 0.06, r * 1.34, r * 0.4, -0.22, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = gold.light; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.ellipse(0, r * 0.06, r * 1.34, r * 0.4, -0.22, 0, Math.PI); ctx.stroke();
      break;
    default:
      // a golden crown
      poly(ctx, gold.edge, -r * 0.46, hatY + r * 0.14, -r * 0.5, hatY - r * 0.3, -r * 0.24, hatY - r * 0.08, 0, hatY - r * 0.42, r * 0.24, hatY - r * 0.08, r * 0.5, hatY - r * 0.3, r * 0.46, hatY + r * 0.14);
      poly(ctx, gold.face, -r * 0.46, hatY + r * 0.08, -r * 0.5, hatY - r * 0.36, -r * 0.24, hatY - r * 0.14, 0, hatY - r * 0.48, r * 0.24, hatY - r * 0.14, r * 0.5, hatY - r * 0.36, r * 0.46, hatY + r * 0.08);
      dot(ctx, 0, hatY - r * 0.1, r * 0.07, pal.warn); dot(ctx, -r * 0.3, hatY - r * 0.04, r * 0.05, pal.beam.bubble.face); dot(ctx, r * 0.3, hatY - r * 0.04, r * 0.05, pal.beam.bubble.face);
  }
}
