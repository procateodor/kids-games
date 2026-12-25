import { TAU, clamp01, easeOutBack, easeOutCubic, noise } from '../../kit/canvas';
import { BODY, blob, dot, face, line, poly, star, zig, type Mood } from './art';
import type { Box } from './backdrop';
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

/* ---------------- how a big cloud comes, and how the sky takes it (D-220) ---------------- */

/** A big cloud on its way or here: how dark it has made the sky (0 to 1), since when it is announced and since when it is glad (ms; below 0: not yet), and where it is glad. */
export interface Omen { dusk: number; since: number; glad: number; x: number; y: number; time: number }
const NAME_MS = 1900;

/**
 * Over the backdrop, under all that is played with: dusk comes with a big cloud and lifts as it is cheered up; its
 * shadow goes ahead of it and blows the small clouds aside; and when it is glad, light breaks out behind it.
 */
export function drawOmen(ctx: Ctx, box: Box, u: number, o: Readonly<Omen>, pal: Palette, still: boolean): void {
  const w = box.r - box.l;
  const h = box.b - box.t;
  if (o.dusk > 0.01) {
    // two banks of heavy air come down from the top, their lower edge in lobes as the sky's own is; the rocket's lane stays light
    ctx.fillStyle = '#16224f';
    const lobe = Math.max(u * 1.9, w / 8);
    const n = Math.ceil(w / lobe) + 2;
    for (let i = 0; i < 2; i++) {
      const y = box.t + h * (i ? 0.3 : 0.52) * (0.35 + 0.65 * o.dusk);
      const x = box.l - lobe + (((o.time * u * (i ? 0.16 : -0.1)) % lobe) + lobe) % lobe;
      ctx.globalAlpha = (pal.dark ? 0.15 : 0.2) * Math.min(1, o.dusk * 1.4);
      ctx.beginPath(); ctx.rect(box.l, box.t, w, y - box.t);
      for (let k = 0; k < n; k++) { ctx.moveTo(x + k * lobe + lobe * 0.62, y); ctx.arc(x + k * lobe, y, lobe * 0.62, 0, Math.PI); }
      ctx.fill();
    }
    ctx.globalAlpha = 0.07 * o.dusk; ctx.fillRect(box.l, box.t, w, h);
  }
  if (o.since >= 0 && o.since < 1500 && !still) {
    const k = o.since / 1500;
    ctx.fillStyle = '#16224f'; ctx.globalAlpha = 0.16 * Math.sin(k * Math.PI);
    const x = (box.l + box.r) / 2; const y = box.t - u * 3 + k * (h * 0.75 + u * 3);
    ctx.beginPath();
    for (const [dx, dy, r] of [[-3.1, 0.5, 1.9], [-1.1, -0.5, 2.5], [1.4, -0.3, 2.3], [3.2, 0.6, 1.8], [0, 0.9, 2.4]] as const) { ctx.moveTo(x + dx * u + r * u, y + dy * u); ctx.arc(x + dx * u, y + dy * u, r * u, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = pal.white;
    for (let i = 0; i < 8; i++) {
      const q = clamp01((o.since - 150 - noise(i) * 350) / 850);
      if (q <= 0 || q >= 1) continue;
      const d = i % 2 ? 1 : -1; const px = x + d * (u * 0.8 + easeOutCubic(q) * (w * 0.5 + u)); const py = box.t + h * (0.14 + noise(i + 9) * 0.4) + q * u;
      ctx.globalAlpha = 0.6 * (1 - q * q); const r = u * (0.2 + noise(i + 20) * 0.22);
      ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.arc(px - d * r * 1.1, py + r * 0.2, r * 0.72, 0, TAU); ctx.arc(px - d * r * 2, py + r * 0.36, r * 0.42, 0, TAU); ctx.fill();
    }
  }
  if (o.glad >= 0) {
    const open = still ? 1 : easeOutCubic(clamp01(o.glad / 520));
    const turn = still ? 0 : o.glad / 5200;
    ctx.fillStyle = pal.beam.sun.light;
    ctx.globalAlpha = 0.34 * open;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a = turn + (i / 12) * TAU; const r = u * (i % 2 ? 6.4 : 8) * open; ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + Math.cos(a - 0.11) * r, o.y + Math.sin(a - 0.11) * r); ctx.lineTo(o.x + Math.cos(a + 0.11) * r, o.y + Math.sin(a + 0.11) * r); ctx.closePath(); }
    ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.2 * open; ctx.beginPath(); ctx.arc(o.x, o.y, u * (3.4 - i * 0.7) * open, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

/** A big cloud's name, large over the field for a moment as it comes: letter by letter it drops in, and goes up again. False once it has gone. */
export function drawName(ctx: Ctx, name: string, x: number, y: number, room: number, u: number, since: number, font: string, still: boolean): boolean {
  if (since < 0 || since >= NAME_MS) return false;
  let size = Math.min(64, u * 1.25);
  ctx.font = `900 ${size}px ${font}`;
  const wide = ctx.measureText(name).width;
  if (wide > room) { size *= room / wide; ctx.font = `900 ${size}px ${font}`; }
  const left = x - Math.min(room, wide) / 2;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const out = clamp01((since - (NAME_MS - 260)) / 260);
  // (all the outlines first, so no letter's lies over its neighbour)
  for (const pass of [0, 1]) for (let i = 0; i < name.length; i++) {
    const k = still ? 1 : clamp01((since - 250 - i * 26) / 280);
    if (k <= 0 || name[i] === ' ') continue;
    const px = left + ctx.measureText(name.slice(0, i)).width;
    const py = y - (still ? 0 : (1 - easeOutBack(k)) * u * 1.6 + out * out * u * 1.4);
    ctx.globalAlpha = (still ? clamp01(since / 200) : Math.min(1, k * 2)) * (1 - out);
    if (pass) { ctx.fillStyle = '#ffffff'; ctx.fillText(name[i]!, px, py); } else { ctx.strokeStyle = '#16224f'; ctx.lineWidth = size * 0.24; ctx.strokeText(name[i]!, px, py + size * 0.03); }
  }
  ctx.globalAlpha = 1;
  return true;
}
