import { TAU, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import type { Palette } from './palette';

/**
 * What stands behind the road and far away: trees, bushes, rocks, the windmill and the balloon. Each is drawn once into
 * a canvas of its own and copied from there (a tree is a dozen shapes, a copy is one), so the land can be full of them.
 * All of it is paler than what is played with.
 */

type G = CanvasRenderingContext2D;
type Paint = (g: G, u: number, pal: Palette) => void;

const fill = (g: G, color: string, path: () => void) => { g.fillStyle = color; g.beginPath(); path(); g.fill(); };
const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
const oval = (g: G, x: number, y: number, rx: number, ry: number, turn = 0) => { g.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn)); g.ellipse(x, y, rx, ry, turn, 0, TAU); };
const poly = (g: G, pts: readonly number[]) => { for (let i = 0; i < pts.length; i += 2) { if (i) g.lineTo(pts[i]!, pts[i + 1]!); else g.moveTo(pts[0]!, pts[1]!); } g.closePath(); };

/** A trunk from its foot at the origin up to `h`, wider at the foot. */
function trunk(g: G, u: number, pal: Palette, h: number, w: number) {
  fill(g, pal.trunk, () => { g.moveTo(-w * 1.5 * u, 0.1 * u); g.quadraticCurveTo(-w * 0.8 * u, -0.1 * u, -w * 0.75 * u, -h * u); g.lineTo(w * 0.75 * u, -h * u); g.quadraticCurveTo(w * 0.8 * u, -0.1 * u, w * 1.5 * u, 0.1 * u); g.closePath(); });
  fill(g, pal.trunkLight, () => g.roundRect(-w * 0.6 * u, -h * u, w * 0.4 * u, h * 0.86 * u, w * 0.2 * u));
}

/** A crown of rounds: its dark underside, its face, the light on its top left. `b` as x, y, r in cells. */
function crown(g: G, u: number, pal: Palette, b: readonly number[]) {
  const all = (dx: number, dy: number, k: number) => () => { for (let i = 0; i < b.length; i += 3) dot(g, (b[i]! + dx) * u, (b[i + 1]! + dy) * u, b[i + 2]! * k * u); };
  fill(g, pal.crownTones[1], all(0.03, 0.07, 1));
  fill(g, pal.crown, all(0, 0, 0.98));
  fill(g, pal.crownTones[0], () => { for (let i = 0; i < b.length; i += 3) dot(g, (b[i]! - b[i + 2]! * 0.3) * u, (b[i + 1]! - b[i + 2]! * 0.34) * u, b[i + 2]! * 0.42 * u); });
}

function fir(g: G, u: number, pal: Palette, tiers: number, snow: boolean) {
  trunk(g, u, pal, 0.5, 0.09);
  const h = 2.5; const each = (h - 0.42) / tiers;
  for (let t = 0; t < tiers; t++) {
    const base = -0.34 - t * each; const w = 0.74 * (1 - t / (tiers + 0.6)); const top = base - each * 1.55;
    // a skirt with a hanging edge of three points
    fill(g, pal.firTones[1], () => poly(g, [0, top * u, w * u, base * u, w * 0.52 * u, (base - 0.05) * u, w * 0.28 * u, (base + 0.07) * u, 0, (base - 0.04) * u, -w * 0.28 * u, (base + 0.07) * u, -w * 0.52 * u, (base - 0.05) * u, -w * u, base * u]));
    fill(g, pal.fir, () => poly(g, [0, top * u, w * 0.36 * u, (base - 0.1) * u, 0, (base - 0.04) * u, -w * 0.28 * u, (base + 0.07) * u, -w * 0.52 * u, (base - 0.05) * u, -w * u, base * u]));
    if (snow && t === tiers - 1) fill(g, pal.frost, () => poly(g, [0, (top - 0.02) * u, w * 0.46 * u, (top + each * 0.72) * u, w * 0.2 * u, (top + each * 0.62) * u, 0, (top + each * 0.84) * u, -w * 0.22 * u, (top + each * 0.62) * u, -w * 0.46 * u, (top + each * 0.74) * u]));
    else fill(g, pal.firTones[0], () => poly(g, [-0.02 * u, (top + 0.1) * u, -w * 0.3 * u, (base - each * 0.52) * u, -w * 0.72 * u, (base - 0.04) * u, -w * 0.46 * u, (base - 0.12) * u]));
  }
}

function birch(g: G, u: number, pal: Palette) {
  fill(g, pal.frost, () => { g.moveTo(-0.13 * u, 0.1 * u); g.lineTo(-0.07 * u, -1.6 * u); g.lineTo(0.06 * u, -1.6 * u); g.lineTo(0.12 * u, 0.1 * u); g.closePath(); });
  fill(g, pal.trunk, () => { for (let i = 0; i < 5; i++) g.roundRect((i % 2 ? -0.02 : -0.09) * u, (-0.2 - i * 0.25) * u, 0.1 * u, 0.04 * u, 0.02 * u); });
  crown(g, u, pal, [-0.02, -1.36, 0.34, 0.2, -1.66, 0.32, -0.22, -1.8, 0.33, 0.04, -2.12, 0.32]);
}

/** The pictures by name: how wide and tall each is, in cells about its foot, and its painter. */
const STAMPS = {
  oak: { w: 2.3, h: 2.7, paint: (g, u, pal) => { trunk(g, u, pal, 1.15, 0.12); crown(g, u, pal, [-0.46, -1.24, 0.4, 0.46, -1.2, 0.42, -0.3, -1.76, 0.44, 0.3, -1.78, 0.42, 0, -1.4, 0.44, 0, -2.06, 0.36]); } },
  round: { w: 1.9, h: 2.4, paint: (g, u, pal) => { trunk(g, u, pal, 0.95, 0.09); crown(g, u, pal, [0, -1.5, 0.66]); fill(g, pal.crownTones[1], () => { dot(g, 0.3 * u, -1.26 * u, 0.08 * u); dot(g, 0.12 * u, -1.05 * u, 0.06 * u); dot(g, 0.38 * u, -1.6 * u, 0.06 * u); }); } },
  poplar: { w: 1.2, h: 2.9, paint: (g, u, pal) => { trunk(g, u, pal, 0.7, 0.08); fill(g, pal.crownTones[1], () => oval(g, 0.03 * u, -1.55 * u, 0.38 * u, 1.12 * u)); fill(g, pal.crown, () => oval(g, 0, -1.6 * u, 0.36 * u, 1.1 * u)); fill(g, pal.crownTones[0], () => { oval(g, -0.12 * u, -2 * u, 0.13 * u, 0.42 * u, 0.12); oval(g, -0.14 * u, -1.2 * u, 0.1 * u, 0.24 * u, 0.12); }); } },
  birch: { w: 1.6, h: 2.6, paint: birch },
  fir: { w: 1.7, h: 2.9, paint: (g, u, pal) => fir(g, u, pal, 3, false) },
  tallFir: { w: 1.7, h: 2.9, paint: (g, u, pal) => fir(g, u, pal, 4, false) },
  snowFir: { w: 1.7, h: 2.9, paint: (g, u, pal) => fir(g, u, pal, 3, true) },
  bush: { w: 1.5, h: 0.9, paint: (g, u, pal) => { crown(g, u, pal, [-0.36, -0.16, 0.26, 0.36, -0.14, 0.25, 0, -0.32, 0.34]); fill(g, pal.frost, () => { dot(g, 0.12 * u, -0.3 * u, 0.045 * u); dot(g, -0.3 * u, -0.08 * u, 0.045 * u); dot(g, 0.42 * u, -0.1 * u, 0.045 * u); dot(g, -0.06 * u, -0.08 * u, 0.045 * u); }); } },
  fence: { w: 2.5, h: 0.9, paint: (g, u, pal) => {
    fill(g, pal.trunk, () => { g.roundRect(-1.15 * u, -0.5 * u, 2.3 * u, 0.09 * u, 0.04 * u); g.roundRect(-1.15 * u, -0.26 * u, 2.3 * u, 0.09 * u, 0.04 * u); });
    fill(g, pal.trunkLight, () => { for (let i = 0; i < 4; i++) { const x = (-0.98 + i * 0.6) * u; g.moveTo(x, 0.12 * u); g.lineTo(x, -0.62 * u); g.lineTo(x + 0.08 * u, -0.72 * u); g.lineTo(x + 0.16 * u, -0.62 * u); g.lineTo(x + 0.16 * u, 0.12 * u); g.closePath(); } });
  } },
  rock: { w: 1.6, h: 1, paint: (g, u, pal) => {
    fill(g, pal.rock[2], () => poly(g, [-0.62 * u, 0.12 * u, -0.56 * u, -0.26 * u, -0.2 * u, -0.6 * u, 0.24 * u, -0.52 * u, 0.6 * u, -0.14 * u, 0.62 * u, 0.12 * u]));
    fill(g, pal.rock[0], () => poly(g, [-0.62 * u, 0.12 * u, -0.56 * u, -0.26 * u, -0.2 * u, -0.6 * u, 0.24 * u, -0.52 * u, 0.1 * u, -0.2 * u, 0.2 * u, 0.12 * u]));
    fill(g, pal.rock[1], () => poly(g, [-0.56 * u, -0.26 * u, -0.2 * u, -0.6 * u, 0.24 * u, -0.52 * u, -0.1 * u, -0.34 * u]));
  } },
  stump: { w: 1.2, h: 0.7, paint: (g, u, pal) => {
    fill(g, pal.trunk, () => { g.moveTo(-0.42 * u, 0.12 * u); g.quadraticCurveTo(-0.26 * u, 0, -0.27 * u, -0.34 * u); g.lineTo(0.27 * u, -0.34 * u); g.quadraticCurveTo(0.26 * u, 0, 0.42 * u, 0.12 * u); g.closePath(); });
    fill(g, pal.trunkLight, () => oval(g, 0, -0.35 * u, 0.28 * u, 0.09 * u));
    fill(g, pal.trunk, () => oval(g, 0, -0.35 * u, 0.13 * u, 0.04 * u));
    fill(g, pal.crown, () => { oval(g, -0.2 * u, -0.02 * u, 0.16 * u, 0.1 * u); oval(g, 0.3 * u, 0.02 * u, 0.13 * u, 0.09 * u); });
  } },
  shrooms: { w: 1.2, h: 0.8, paint: (g, u, pal) => {
    for (const [x, h, r] of [[-0.2, 0.42, 0.24], [0.2, 0.26, 0.17]] as const) {
      fill(g, pal.frost, () => g.roundRect((x - r * 0.3) * u, -h * u, r * 0.6 * u, (h + 0.1) * u, r * 0.25 * u));
      fill(g, pal.farThing, () => { g.moveTo((x - r) * u, -h * u); g.bezierCurveTo((x - r) * u, (-h - r * 1.35) * u, (x + r) * u, (-h - r * 1.35) * u, (x + r) * u, -h * u); g.quadraticCurveTo(x * u, (-h + r * 0.35) * u, (x - r) * u, -h * u); });
      fill(g, pal.frost, () => { dot(g, (x - r * 0.35) * u, (-h - r * 0.45) * u, r * 0.16 * u); dot(g, (x + r * 0.35) * u, (-h - r * 0.35) * u, r * 0.13 * u); });
    }
  } },
  fern: { w: 1.4, h: 0.8, paint: (g, u, pal) => {
    for (const [k, c] of [[1, pal.firTones[1]], [0, pal.crown]] as const) {
      g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = 0.09 * u;
      g.beginPath();
      for (let i = 0; i < 4; i++) { const a = -0.95 + i * 0.52 + k * 0.26; g.moveTo(0, 0.1 * u); g.quadraticCurveTo(Math.sin(a) * 0.4 * u, -0.55 * Math.cos(a) * u, Math.sin(a) * 0.72 * u, (-0.42 * Math.cos(a) + 0.02) * u); }
      g.stroke();
    }
  } },
  cairn: { w: 1, h: 1, paint: (g, u, pal) => {
    for (const [y, w, h, c] of [[-0.02, 0.34, 0.15, 0], [-0.27, 0.26, 0.12, 2], [-0.47, 0.19, 0.1, 0], [-0.63, 0.12, 0.08, 1]] as const) fill(g, pal.rock[c], () => oval(g, 0, y * u, w * u, h * u));
  } },
  // far off
  mill: { w: 1.4, h: 2, paint: (g, u, pal) => {
    fill(g, pal.cloudShade, () => poly(g, [-0.34 * u, 0.2 * u, -0.22 * u, -0.95 * u, 0.22 * u, -0.95 * u, 0.34 * u, 0.2 * u]));
    fill(g, pal.near, () => poly(g, [0.06 * u, 0.2 * u, 0.04 * u, -0.95 * u, 0.22 * u, -0.95 * u, 0.34 * u, 0.2 * u]));
    fill(g, pal.farThing, () => poly(g, [-0.3 * u, -0.93 * u, 0, -1.32 * u, 0.3 * u, -0.93 * u]));
    fill(g, pal.farThingLight, () => { g.roundRect(-0.07 * u, -0.62 * u, 0.14 * u, 0.18 * u, 0.07 * u); g.roundRect(-0.08 * u, -0.14 * u, 0.16 * u, 0.32 * u, [0.08 * u, 0.08 * u, 0, 0]); });
  } },
  house: { w: 1.7, h: 1.2, paint: (g, u, pal) => {
    fill(g, pal.cloud, () => g.rect(-0.5 * u, -0.46 * u, 1 * u, 0.66 * u));
    fill(g, pal.farThing, () => { poly(g, [-0.64 * u, -0.42 * u, -0.34 * u, -0.86 * u, 0.34 * u, -0.86 * u, 0.64 * u, -0.42 * u]); g.rect(0.2 * u, -1.02 * u, 0.13 * u, 0.3 * u); });
    fill(g, pal.farThingLight, () => { g.roundRect(-0.34 * u, -0.28 * u, 0.19 * u, 0.19 * u, 0.04 * u); g.roundRect(0.14 * u, -0.28 * u, 0.19 * u, 0.19 * u, 0.04 * u); });
  } },
  balloon: { w: 1.9, h: 2.8, paint: (g, u, pal) => {
    const env = () => { g.moveTo(-0.17 * u, -0.72 * u); g.bezierCurveTo(-0.5 * u, -1.1 * u, -0.8 * u, -1.3 * u, -0.8 * u, -1.78 * u); g.bezierCurveTo(-0.8 * u, -2.3 * u, -0.42 * u, -2.62 * u, 0, -2.62 * u); g.bezierCurveTo(0.42 * u, -2.62 * u, 0.8 * u, -2.3 * u, 0.8 * u, -1.78 * u); g.bezierCurveTo(0.8 * u, -1.3 * u, 0.5 * u, -1.1 * u, 0.17 * u, -0.72 * u); g.closePath(); };
    fill(g, pal.farThing, env);
    fill(g, pal.cloud, () => { for (const [a, b] of [[0.86, 0.5], [0.16, -0.16], [-0.5, -0.86]] as const) { g.moveTo(0, -2.62 * u); g.bezierCurveTo(a * 0.9 * u, -2.4 * u, a * 0.95 * u, -1.3 * u, a * 0.18 * u, -0.72 * u); g.lineTo(b * 0.18 * u, -0.72 * u); g.bezierCurveTo(b * 0.95 * u, -1.3 * u, b * 0.9 * u, -2.4 * u, 0, -2.62 * u); } });
    g.strokeStyle = pal.trunk; g.lineWidth = 0.035 * u; g.beginPath(); g.moveTo(-0.15 * u, -0.72 * u); g.lineTo(-0.12 * u, -0.32 * u); g.moveTo(0.15 * u, -0.72 * u); g.lineTo(0.12 * u, -0.32 * u); g.stroke();
    fill(g, pal.trunk, () => g.roundRect(-0.16 * u, -0.34 * u, 0.32 * u, 0.27 * u, 0.07 * u));
  } },
  // a strip of a far wood, six cells wide, that joins its neighbour
  wood: { w: 6.02, h: 1.6, paint: (g, u, pal) => {
    fill(g, pal.near, () => {
      g.rect(-3.01 * u, -0.5 * u, 6.02 * u, 1 * u);
      for (let i = 0; i <= 12; i++) {
        const x = (-3 + i * 0.5) * u; const h = (0.7 + noise((i % 12) * 7 + 5) * 0.6) * u;
        if (noise((i % 12) * 3 + 1) < 0.62) poly(g, [x, -h - 0.16 * u, x + 0.2 * u, -h * 0.72, x + 0.1 * u, -h * 0.72, x + 0.36 * u, -0.38 * u, x - 0.36 * u, -0.38 * u, x - 0.1 * u, -h * 0.72, x - 0.2 * u, -h * 0.72]);
        else dot(g, x, -h * 0.62, 0.33 * u);
      }
    });
  } },
} satisfies Record<string, { w: number; h: number; paint: Paint }>;
export type StampName = keyof typeof STAMPS;

/** The scenery's pictures, each painted once for a cell's size, a pixel ratio and the place's colours. */
export class Stamps {
  private readonly made = new Map<StampName, HTMLCanvasElement | null>();
  private cell = 0;
  private dpr = 0;
  private pal: Palette | null = null;

  use(cell: number, dpr: number, pal: Palette) {
    if (cell === this.cell && dpr === this.dpr && pal === this.pal) return;
    this.cell = cell; this.dpr = dpr; this.pal = pal;
    this.made.clear();
  }

  private get(name: StampName): HTMLCanvasElement | null {
    const hit = this.made.get(name);
    if (hit !== undefined) return hit;
    const s: { w: number; h: number; paint: Paint } = STAMPS[name];
    const c = document.createElement('canvas');
    c.width = Math.ceil(s.w * this.cell * this.dpr);
    c.height = Math.ceil((s.h + 0.3) * this.cell * this.dpr);
    const g = c.getContext('2d');
    if (g) { g.setTransform(this.dpr, 0, 0, this.dpr, c.width / 2, s.h * this.cell * this.dpr); s.paint(g, this.cell, this.pal!); }
    this.made.set(name, g ? c : null);
    return g ? c : null;
  }

  /** Copies a picture with its foot at (x, y), `k` times its size, leaning by `turn` about its foot, looking the other way when `flip`. */
  draw(ctx: G, name: StampName, x: number, y: number, k = 1, turn = 0, flip = false) {
    const c = this.get(name);
    if (!c) return;
    const w = c.width / this.dpr; const h = c.height / this.dpr;
    const foot = STAMPS[name].h * this.cell;
    if (!turn && !flip && k === 1) { ctx.drawImage(c, x - w / 2, y - foot, w, h); return; }
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    ctx.scale(flip ? -k : k, k);
    ctx.drawImage(c, -w / 2, -foot, w, h);
    ctx.restore();
  }
}

/** What stands behind the road at a place along it: which picture, and how large. */
const BEHIND: Record<Place, { share: number; trees: readonly StampName[]; low: readonly StampName[]; lowShare: number }> = {
  1: { share: 0.34, trees: ['round', 'oak', 'round', 'poplar'], low: ['bush', 'fence', 'bush', 'bush'], lowShare: 0.4 },
  2: { share: 0.8, trees: ['fir', 'oak', 'birch', 'tallFir', 'oak'], low: ['fern', 'shrooms', 'stump', 'fern', 'bush'], lowShare: 0.55 },
  3: { share: 0.46, trees: ['snowFir', 'snowFir', 'tallFir'], low: ['rock', 'cairn', 'rock', 'bush'], lowShare: 0.55 },
};

/**
 * The trees, bushes and rocks behind the road between `from` and `to` (cells along the land), each where its place says
 * (no state). Their tops sway a little; `ground` gives the land's height.
 */
export function drawBehind(ctx: G, stamps: Stamps, place: Place, cell: number, from: number, to: number, sx: (x: number) => number, ground: (x: number) => number, now: number) {
  const { share, trees, low, lowShare } = BEHIND[place];
  const step = 2.1;
  for (let k = Math.max(3, Math.floor((from - 2) / step)); k <= Math.ceil((to + 2) / step); k++) {
    const key = k * 11;
    if (noise(key) >= share) continue;
    const wx = k * step + noise(key + 1) * step * 0.6;
    const n = noise(key + 3);
    if (Math.abs(ground(wx + 0.3) - ground(wx - 0.3)) > cell * 0.6) continue;
    stamps.draw(ctx, trees[Math.floor(n * trees.length)]!, sx(wx), ground(wx) + cell * 0.14, 0.72 + noise(key + 2) * 0.34, now ? Math.sin(now / 900 + k * 1.7) * 0.014 : 0, noise(key + 5) < 0.5);
  }
  for (let k = Math.max(2, Math.floor((from - 2) / 2.7)); k <= Math.ceil((to + 2) / 2.7); k++) {
    const key = k * 17 + 5;
    if (noise(key) >= lowShare) continue;
    const wx = k * 2.7 + noise(key + 1) * 1.6;
    // it stands on the lie of the land there
    const name = low[Math.floor(noise(key + 3) * low.length)]!;
    const wide = name === 'fence' ? 1 : 0.5;
    // not on the edge of a jump, where it would hang in the air
    if (Math.abs(ground(wx + 0.6) - ground(wx - 0.6)) > cell * 0.8) continue;
    stamps.draw(ctx, name, sx(wx), ground(wx) + cell * 0.12, 0.78 + noise(key + 2) * 0.34, Math.atan2(ground(wx + wide) - ground(wx - wide), wide * 2 * cell) * (name === 'fence' ? 1 : 0.5), noise(key + 4) < 0.5);
  }
}
