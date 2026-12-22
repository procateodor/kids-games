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

/** A big cloud about (0, 0), `r` its radius: the same big body, each with its own hat, beard or crown. */
export function drawBoss(ctx: Ctx, id: number, r: number, mood: Mood, pal: Palette): void {
  const t = mood === 1 ? pal.happy : pal.sulk[BOSS_TINT[id % 12]!];
  const lip = r * 0.08;
  const gold = pal.gold;
  // behind the body
  if (id === 9) for (const [x, w] of [[-0.5, 0.9], [0, 1.2], [0.5, 0.8]] as const) line(ctx, pal.hazard.hail.face, r * 0.14, x * r, -r * 0.5, x * r * 1.3, -r * (0.7 + w * 0.5));
  if (id === 10) { ctx.strokeStyle = gold.edge; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(0, r * 0.06, r * 1.34, r * 0.4, -0.22, Math.PI, TAU); ctx.stroke(); }
  if (id === 11) poly(ctx, pal.warn, -r * 0.9, r * 0.2, -r * 1.12, r * 0.84, r * 1.12, r * 0.84, r * 0.9, r * 0.2);
  blob(ctx, BODY.boss, r, lip * 1.3, t.edge);
  blob(ctx, BODY.boss, r, 0, t.face);
  dot(ctx, -r * 0.3, -r * 0.5, r * 0.16, t.light);
  face(ctx, pal, mood, -r * 0.02, r * 0.26, r * 0.25, 1.5);
  const hatY = -r * 0.78;
  switch (id % 12) {
    case 0:
      // a flat cap and a bushy moustache
      ctx.fillStyle = pal.hazard.pebble.edge; ctx.beginPath(); ctx.ellipse(r * 0.04, hatY + lip, r * 0.56, r * 0.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.hazard.pebble.face; ctx.beginPath(); ctx.ellipse(r * 0.04, hatY, r * 0.56, r * 0.2, 0, 0, TAU); ctx.fill();
      if (mood !== 1 && mood !== 3) { dot(ctx, -r * 0.17, r * 0.22, r * 0.15, pal.white); dot(ctx, r * 0.17, r * 0.22, r * 0.15, pal.white); dot(ctx, -r * 0.36, r * 0.2, r * 0.1, pal.white); dot(ctx, r * 0.36, r * 0.2, r * 0.1, pal.white); }
      break;
    case 1:
      // a veil of mist, and a pearl
      ctx.globalAlpha = 0.6;
      for (const y of [0.42, 0.62]) { ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(-r * 0.98, y * r, r * 1.96, r * 0.12, r * 0.06); ctx.fill(); }
      ctx.globalAlpha = 1;
      dot(ctx, 0, hatY + r * 0.06, r * 0.12, pal.white);
      line(ctx, pal.white, r * 0.05, -r * 0.4, hatY + r * 0.12, 0, hatY + r * 0.06, r * 0.4, hatY + r * 0.12);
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
      if (mood !== 1 && mood !== 3) for (const d of [-1, 1]) {
        dot(ctx, d * r * 0.27, -r * 0.02, r * 0.23, gold.face);
        dot(ctx, d * r * 0.27, -r * 0.02, r * 0.18, pal.glass);
        line(ctx, pal.white, r * 0.05, d * r * 0.27 - r * 0.08, -r * 0.1, d * r * 0.27 + r * 0.02, -r * 0.14);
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
      dot(ctx, r * 0.06, hatY - r * 0.14, r * 0.3, gold.face);
      dot(ctx, r * 0.2, hatY - r * 0.22, r * 0.25, t.face);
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
