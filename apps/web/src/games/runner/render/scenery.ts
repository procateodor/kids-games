import { noise, TAU } from '../../kit/canvas';
import type { Watchers } from '../../kit/watchers';
import type { Palette } from './palette';

/**
 * The places beside the path (D-205), one per unit: the glade's meadow stays in the renderer; here are the grove and
 * the forest. Each plant stands where its place along the path says (`noise`). The grove and the
 * forest are thick, so each kind of plant is drawn once, in a few sizes, and copied from then on (`Plants`). Nothing
 * stands on the path, and the trees keep their crowns off it.
 */


/** What is on screen, and where the path lies in it: `run` is the height the runner's feet are at, `m` pixels to a metre. */
export interface View { x0: number; x1: number; y0: number; y1: number; left: number; right: number; run: number; cam: number; m: number; cell: number }

type Ctx = CanvasRenderingContext2D;
const dot = (ctx: Ctx, x: number, y: number, r: number) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); };
const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number) => { ctx.moveTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); };

/** Draws one plant with its foot (a crown: its middle) at the origin, `r` its size; `kind` is which of its looks. */
type Paint = (ctx: Ctx, pal: Palette, r: number, kind: number) => void;

/** The plants as small pictures, drawn once for a palette, a lane's width and a pixel ratio, and copied every frame. */
export class Plants {
  private readonly made = new Map<number, HTMLCanvasElement>();
  private pal: Palette | null = null;
  private cell = 0;
  private dpr = 0;

  private fans?: Watchers;

  fit(pal: Palette, cell: number, dpr: number, fans?: Watchers) {
    this.fans = fans;
    if (pal === this.pal && cell === this.cell && dpr === this.dpr) return;
    this.pal = pal; this.cell = cell; this.dpr = dpr;
    this.made.clear();
  }

  /** One plant at (x, y), its size one of four between `lo` and `hi` lanes (`share` from 0 to 1 says which); `wide`: its half width in `r`. */
  draw(ctx: Ctx, what: number, paint: Paint, kind: number, x: number, y: number, lo: number, hi: number, share: number, wide = 1.28) {
    const size = Math.floor(share * 4);
    const r = this.cell * (lo + ((hi - lo) * size) / 3);
    // (nothing tall behind a friend who watches: a green one could not be seen there)
    if (what < 5 && this.fans && !this.fans.free(x, paint === fir ? y - r : y, paint === fir ? r * 1.5 : r)) return;
    const key = (what * 8 + kind) * 4 + size;
    // room for the widest (a mushroom's neighbours, a fern) and the tallest (a fir)
    const up = r * (paint === fir ? 2.75 : 1.25);
    const half = r * (paint === mushrooms ? 2.3 : paint === stump ? 1.7 : wide);
    const w = Math.ceil(half * 2 * this.dpr);
    const h = Math.ceil((up + r * 1.4) * this.dpr);
    let c = this.made.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      // (no small canvas to be had: the plant is drawn straight on the board)
      if (!g) { ctx.save(); ctx.translate(x, y); paint(ctx, this.pal!, r, kind); ctx.restore(); return; }
      g.setTransform(this.dpr, 0, 0, this.dpr, half * this.dpr, up * this.dpr);
      paint(g, this.pal!, r, kind);
      this.made.set(key, c);
    }
    ctx.drawImage(c, x - half, y - up, w / this.dpr, h / this.dpr);
  }
}

/**
 * Calls `plant` for every place on both sides of the path, `step` metres apart along it and about `wide` lanes apart
 * across, the farthest first, so a nearer tree stands before the one behind it.
 */
function scatter(ctx: Ctx, pal: Palette, v: View, plants: Plants, step: number, wide: number, plant: (ctx: Ctx, pal: Palette, plants: Plants, x: number, y: number, s: number, cell: number, key: number) => void) {
  const { cell } = v;
  const first = Math.floor((v.cam - (v.y1 - v.run) / v.m) / step) - 2;
  const last = Math.ceil((v.cam + (v.run - v.y0) / v.m) / step) + 1;
  for (let k = last; k >= first; k--) for (let side = 0; side < 2; side++) {
    const room = side ? v.x1 - v.right : v.left - v.x0;
    const rows = Math.max(1, Math.round(room / (cell * wide)));
    for (let row = 0; row < rows; row++) {
      const key = k * 7 + side * 3 + row * 101;
      const y = v.run - ((k + noise(key) * 0.8) * step - v.cam) * v.m;
      if (y < v.y0 - cell * 0.7 || y > v.y1 + cell * 1.4) continue;
      const depth = (row + 0.15 + noise(key + 2) * 0.6) / rows;
      const s = side ? 1 : -1;
      plant(ctx, pal, plants, (side ? v.right : v.left) + s * (cell * 0.1 + room * depth), y, s, cell, key);
    }
  }
}

/* ---------------- the glade ---------------- */

/** The glade's meadow: trees and bushes, some with yellow apples, flowers in patches, tufts and stones. */
export function drawMeadow(ctx: Ctx, pal: Palette, v: View, plants: Plants) {
  scatter(ctx, pal, v, plants, 3.9, 1.15, meadowPlant);
}

function meadowPlant(ctx: Ctx, pal: Palette, plants: Plants, x: number, y: number, s: number, cell: number, key: number) {
  const kind = noise(key + 1);
  const size = noise(key + 3);
  if (kind < 0.26) plants.draw(ctx, 0, crown, noise(key + 6) < 0.3 ? 4 : 3, x + s * cell * (0.24 + size * 0.2), y, 0.3, 0.52, size);
  else if (kind < 0.42) plants.draw(ctx, 0, crown, 3, x + s * cell * 0.12, y, 0.17, 0.27, size);
  else if (kind < 0.76) plants.draw(ctx, 5, blossoms, Math.floor(noise(key + 4) * 4), x + s * cell * 0.12, y, 0.2, 0.27, size);
  else if (kind < 0.84) plants.draw(ctx, 6, stones, 0, x + s * cell * 0.12, y, 0.12, 0.18, size);
  else plants.draw(ctx, 7, tuft, 0, x + s * cell * 0.1, y, 0.14, 0.22, size);
}

/** A patch of five small flowers in one of the meadow's four colours, each of five petals. */
function blossoms(ctx: Ctx, pal: Palette, r: number, kind: number) {
  const q = r * 0.15;
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + kind; const d = i ? r * 0.72 : 0; const x = Math.cos(a) * d; const y = Math.sin(a) * d * 0.8;
    ctx.fillStyle = pal.flowers[kind]!;
    ctx.beginPath(); for (let k = 0; k < 5; k++) dot(ctx, x + Math.cos((k / 5) * TAU + i) * q * 1.25, y + Math.sin((k / 5) * TAU + i) * q * 1.25, q); ctx.fill();
    ctx.fillStyle = kind === 1 ? pal.goldShade : pal.gold;
    ctx.beginPath(); dot(ctx, x, y, q * 0.8); ctx.fill();
  }
}

/** Two stones in the grass. */
function stones(ctx: Ctx, pal: Palette, r: number) {
  ctx.fillStyle = pal.shadow; ctx.beginPath(); oval(ctx, r * 0.1, r * 0.2, r * 0.95, r * 0.68); ctx.fill();
  ctx.fillStyle = pal.rock; ctx.beginPath(); oval(ctx, -r * 0.1, 0, r * 0.8, r * 0.58); oval(ctx, r * 0.72, r * 0.36, r * 0.34, r * 0.26); ctx.fill();
  ctx.fillStyle = pal.rockLight; ctx.beginPath(); oval(ctx, -r * 0.24, -r * 0.16, r * 0.46, r * 0.26); ctx.fill();
}

/** A tuft of grass: five blades that arch out. */
function tuft(ctx: Ctx, pal: Palette, r: number) {
  ctx.strokeStyle = pal.bush; ctx.lineCap = 'round'; ctx.lineWidth = r * 0.2;
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) { ctx.moveTo(i * r * 0.12, r * 0.3); ctx.quadraticCurveTo(i * r * 0.18, -r * 0.3, i * r * 0.42, -r * (0.85 - Math.abs(i) * 0.14)); }
  ctx.stroke();
}

/* ---------------- the grove ---------------- */

/** The grove: patches of sun on the ground, then round leafy trees close together, with mushrooms and flowers between. */
export function drawGrove(ctx: Ctx, pal: Palette, v: View, plants: Plants) {
  scatter(ctx, pal, v, plants, 5.5, 1.5, sunPatch);
  scatter(ctx, pal, v, plants, 3.4, 0.95, grovePlant);
}

function sunPatch(ctx: Ctx, pal: Palette, _: Plants, x: number, y: number, s: number, cell: number, key: number) {
  ctx.fillStyle = pal.grove.sun;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) { const r = cell * (0.1 + noise(key + 30 + i) * 0.2); oval(ctx, x + s * cell * (0.35 + i * 0.32), y + (noise(key + 33 + i) - 0.5) * cell * 0.7, r * 1.2, r); }
  ctx.fill();
}

function grovePlant(ctx: Ctx, pal: Palette, plants: Plants, x: number, y: number, s: number, cell: number, key: number) {
  const kind = noise(key + 1);
  const size = noise(key + 3);
  if (kind < 0.62) plants.draw(ctx, 0, crown, Math.floor(noise(key + 5) * 3), x + s * cell * (0.32 + size * 0.24), y, 0.3, 0.54, size);
  else if (kind < 0.8) plants.draw(ctx, 1, mushrooms, key & 1, x + s * cell * 0.12, y, 0.13, 0.16, size);
  else {
    // flowers of the shade, white and violet, in a knot
    ctx.fillStyle = pal.flowers[2 + (key & 1)]!;
    const d = Math.max(1.5, cell * 0.045);
    ctx.beginPath(); dot(ctx, x, y, d); dot(ctx, x + d * 3, y + d * 1.4, d); dot(ctx, x + d * 1.2, y - d * 2.6, d); dot(ctx, x - d * 2, y - d * 1.6, d); ctx.fill();
  }
}

/** A round leafy tree from above: a crown of overlapping rounds in one of the grove's three greens or the meadow's (`kind` 3; 4 has apples), light on its upper left. */
function crown(ctx: Ctx, pal: Palette, r: number, kind: number) {
  const dark = kind > 2 ? pal.bush : pal.grove.trees[kind]![0]; const light = kind > 2 ? pal.bushLight : pal.grove.trees[kind]![1];
  ctx.fillStyle = pal.shadow;
  ctx.beginPath(); ctx.arc(r * 0.2, r * 0.24, r, 0, TAU); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  dot(ctx, 0, 0, r * 0.72);
  for (let i = 0; i < 7; i++) dot(ctx, Math.cos(kind + (i / 7) * TAU) * r * 0.62, Math.sin(kind + (i / 7) * TAU) * r * 0.62, r * 0.38);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath(); dot(ctx, -r * 0.3, -r * 0.32, r * 0.3); dot(ctx, r * 0.1, -r * 0.42, r * 0.2); dot(ctx, -r * 0.46, r * 0.06, r * 0.17); dot(ctx, r * 0.34, r * 0.24, r * 0.12); ctx.fill();
  if (kind !== 4) return;
  ctx.fillStyle = pal.goldShade;
  ctx.beginPath(); for (let i = 0; i < 5; i++) dot(ctx, Math.cos(i * 1.7) * r * 0.58, Math.sin(i * 1.7) * r * 0.58, r * 0.085); ctx.fill();
}

/** Two or three mushrooms with brown caps (never red: a strawberry is), or pale ones in the forest (`kind` 2 and 3). */
function mushrooms(ctx: Ctx, pal: Palette, r: number, kind: number) {
  const cap = kind > 1 ? pal.forest.cap : pal.grove.cap;
  for (let i = 0; i < 2 + (kind & 1); i++) {
    const k = i ? 0.68 : 1;
    const mx = i === 1 ? r * 1.5 : i ? -r * 1.35 : 0;
    const my = i ? r * 0.35 : 0;
    ctx.fillStyle = pal.grove.stem;
    ctx.beginPath(); ctx.roundRect(mx - r * 0.34 * k, my - r * 0.5 * k, r * 0.68 * k, r * 1.3 * k, r * 0.3 * k); ctx.fill();
    ctx.fillStyle = cap[0];
    ctx.beginPath(); ctx.moveTo(mx - r * k, my - r * 0.15 * k); ctx.bezierCurveTo(mx - r * k, my - r * 1.5 * k, mx + r * k, my - r * 1.5 * k, mx + r * k, my - r * 0.15 * k); ctx.quadraticCurveTo(mx, my + r * 0.15 * k, mx - r * k, my - r * 0.15 * k); ctx.fill();
    ctx.fillStyle = cap[1];
    ctx.beginPath(); ctx.ellipse(mx - r * 0.32 * k, my - r * 0.72 * k, r * 0.28 * k, r * 0.16 * k, -0.5, 0, TAU); ctx.fill();
  }
}

/** The grove's path: the shade of the crowns over its two sides, and spots of sun that came through the leaves. */
export function drawDapples(ctx: Ctx, pal: Palette, v: View) {
  const { cell } = v;
  const step = 1.9;
  const first = Math.floor((v.cam - (v.y1 - v.run) / v.m) / step) - 2;
  const last = Math.ceil((v.cam + (v.run - v.y0) / v.m) / step) + 1;
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = pass ? pal.grove.pathSun : pal.grove.pathShade;
    ctx.beginPath();
    for (let k = first; k <= last; k++) for (let side = 0; side < 2; side++) {
      const key = k * 5 + side * 2 + pass * 57;
      const y = v.run - ((k + noise(key) * 0.5) * step - v.cam) * v.m;
      const s = side ? -1 : 1;
      const x = side ? v.right : v.left;
      if (pass) { if (noise(key + 1) < 0.5) oval(ctx, x + s * cell * (0.1 + noise(key + 2) * 1.3), y, cell * (0.05 + noise(key + 3) * 0.07), cell * (0.04 + noise(key + 3) * 0.05)); }
      else { const r = cell * (0.2 + noise(key + 1) * 0.16); ctx.moveTo(x, y - r); ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, side === 1); }
    }
    ctx.fill();
  }
}

/* ---------------- the forest ---------------- */

/** The forest: darker moss on the ground, tall firs, stumps, ferns and a few pale mushrooms. */
export function drawForest(ctx: Ctx, pal: Palette, v: View, plants: Plants) {
  scatter(ctx, pal, v, plants, 6, 1.6, moss);
  scatter(ctx, pal, v, plants, 3.6, 0.9, forestPlant);
}

function moss(ctx: Ctx, pal: Palette, _: Plants, x: number, y: number, s: number, cell: number, key: number) {
  ctx.fillStyle = pal.forest.moss;
  ctx.beginPath(); oval(ctx, x + s * cell * 0.5, y, cell * (0.4 + noise(key + 30) * 0.3), cell * 0.26); oval(ctx, x + s * cell * 0.9, y + cell * 0.16, cell * 0.34, cell * 0.2); ctx.fill();
}

function forestPlant(ctx: Ctx, pal: Palette, plants: Plants, x: number, y: number, s: number, cell: number, key: number) {
  const kind = noise(key + 1);
  const size = noise(key + 3);
  if (kind < 0.58) plants.draw(ctx, 2, fir, noise(key + 5) < 0.5 ? 0 : 1, x + s * cell * (0.32 + size * 0.17), y, 0.3, 0.46, size);
  else if (kind < 0.78) plants.draw(ctx, 3, fern, key & 1, x + s * cell * 0.22, y, 0.26, 0.36, size);
  else if (kind < 0.9) plants.draw(ctx, 4, stump, 0, x + s * cell * 0.22, y, 0.16, 0.22, size);
  else plants.draw(ctx, 1, mushrooms, 2 + (key & 1), x + s * cell * 0.12, y, 0.11, 0.13, size);
}

/** A fir, `w` half its width: a short trunk and three skirts of branches, the light on their left. */
function fir(ctx: Ctx, pal: Palette, w: number, kind: number) {
  const tone = pal.forest.firs[kind]!;
  ctx.fillStyle = pal.shadow;
  ctx.beginPath(); ctx.ellipse(w * 0.15, w * 0.05, w * 1.05, w * 0.36, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.forest.bark;
  ctx.beginPath(); ctx.roundRect(-w * 0.14, -w * 0.5, w * 0.28, w * 0.6, w * 0.08); ctx.fill();
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = tone[pass]!;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const hw = w * (1 - i * 0.22);
      const by = -w * (0.28 + i * 0.68);
      const ty = by - w * (1.15 - i * 0.08);
      if (pass) { ctx.moveTo(0, ty); ctx.quadraticCurveTo(-hw * 0.3, by - w * 0.4, -hw, by); ctx.quadraticCurveTo(-hw * 0.62, by + w * 0.06, -hw * 0.4, by + w * 0.12); ctx.closePath(); }
      else { ctx.moveTo(0, ty); ctx.quadraticCurveTo(-hw * 0.3, by - w * 0.4, -hw, by); ctx.quadraticCurveTo(0, by + w * 0.3, hw, by); ctx.quadraticCurveTo(hw * 0.3, by - w * 0.4, 0, ty); }
    }
    ctx.fill();
  }
}

/** A fern: seven fronds that arch out from one root. */
function fern(ctx: Ctx, pal: Palette, r: number, kind: number) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = pal.forest.fern[kind]!;
  ctx.lineWidth = r * 0.17;
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.5;
    const ex = Math.sin(a) * r * 1.15;
    const ey = -Math.cos(a) * r * 0.95 + Math.abs(i) * r * 0.06;
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a * 0.6) * r * 0.7, -Math.cos(a * 0.6) * r * 0.8, ex, ey);
  }
  ctx.stroke();
}

/** A stump: its bark, the cut on top with a ring in it, and two roots. */
function stump(ctx: Ctx, pal: Palette, r: number) {
  ctx.fillStyle = pal.shadow;
  ctx.beginPath(); ctx.ellipse(r * 0.15, r * 0.62, r * 1.5, r * 0.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.forest.bark;
  ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.quadraticCurveTo(-r, r * 0.5, -r * 1.4, r * 0.72); ctx.quadraticCurveTo(0, r * 1.05, r * 1.4, r * 0.72); ctx.quadraticCurveTo(r, r * 0.5, r, -r * 0.3); ctx.fill();
  ctx.fillStyle = pal.forest.cut;
  ctx.beginPath(); ctx.ellipse(0, -r * 0.3, r, r * 0.56, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = pal.forest.bark;
  ctx.lineWidth = Math.max(1, r * 0.09);
  ctx.beginPath(); ctx.ellipse(0, -r * 0.3, r * 0.55, r * 0.3, 0, 0, TAU); ctx.stroke();
}
