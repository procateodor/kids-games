import { TAU, noise } from '../../kit/canvas';
import type { Palette } from './palette';

/**
 * The trees, the ivy and the storm clouds. A gate's column is as wide as what the engine knocks against, so what hangs
 * from the sky is leaves all the way up, and the tree under the opening carries leaves on both sides of its trunk. The
 * leaves are painted once for a cell's size and copied.
 */

type G = CanvasRenderingContext2D;
const fill = (g: G, color: string, path: () => void) => { g.fillStyle = color; g.beginPath(); path(); g.fill(); };
const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };

/** Rounds of leaves `b` (x, y, r): the shade under them, their face, the light on their top left, and a few leaves drawn on them. */
function leaves(g: G, pal: Palette, b: readonly number[], w: number, seed: number) {
  const all = (dx: number, dy: number, k: number) => () => { for (let i = 0; i < b.length; i += 3) dot(g, (b[i]! + dx) * w, (b[i + 1]! + dy) * w, b[i + 2]! * k * w); };
  fill(g, pal.leafShade, all(0, 0, 1));
  fill(g, pal.leaf, all(-0.02, -0.045, 0.93));
  fill(g, pal.leafLight, () => { for (let i = 0; i < b.length; i += 3) dot(g, (b[i]! - b[i + 2]! * 0.32) * w, (b[i + 1]! - b[i + 2]! * 0.4) * w, b[i + 2]! * 0.4 * w); });
  // small leaves: a stroke with two rounded sides, in the shade's colour
  fill(g, pal.leafShade, () => {
    for (let i = 0; i < b.length; i += 3) for (let j = 0; j < 2; j++) {
      const a = noise(seed + i * 7 + j) * TAU; const d = b[i + 2]! * (0.25 + noise(seed + i * 5 + j) * 0.35);
      const x = (b[i]! + Math.cos(a) * d + 0.05) * w; const y = (b[i + 1]! + Math.abs(Math.sin(a)) * d) * w; const l = 0.06 * w;
      g.moveTo(x - l, y); g.quadraticCurveTo(x, y - l * 0.9, x + l, y); g.quadraticCurveTo(x, y + l * 0.9, x - l, y);
    }
  });
}

/** The crown of the tree under an opening: its top is y = 0, its middle x = 0; in gate widths. */
const CROWN = [0, 0.5, 0.5, -0.32, 0.92, 0.38, 0.34, 0.9, 0.38, 0, 1.16, 0.46, -0.36, 1.42, 0.32, 0.36, 1.46, 0.33];
/** A tuft on the trunk, one to each side. */
const TUFT = [-0.24, 0.18, 0.24, 0.04, 0.06, 0.2, -0.06, 0.32, 0.2];
/** The ivy's end over an opening (its foot is y = 0) and a length of it (one gate width tall, joining the next). */
const IVY_END = [0, -0.46, 0.46, -0.3, -0.86, 0.36, 0.32, -0.9, 0.36, 0, -1.2, 0.42];
const IVY = [-0.26, -0.22, 0.34, 0.28, -0.4, 0.34, -0.2, -0.72, 0.36, 0.22, -0.92, 0.34];

type Name = 'crown' | 'tuft' | 'ivyEnd' | 'ivy';
/** Half the width, and the room above and below the origin, in gate widths. */
const ROOM: Record<Name, readonly [number, number, number]> = { crown: [0.8, 0.06, 1.9], tuft: [0.55, 0.2, 0.6], ivyEnd: [0.75, 1.7, 0.42], ivy: [0.75, 1.36, 0.2] };

/** The leaves' pictures, painted once for a size, a pixel ratio and a palette. */
export class Foliage {
  private readonly made = new Map<Name, HTMLCanvasElement | null>();
  private w = 0;
  private dpr = 0;
  private pal: Palette | null = null;

  use(w: number, dpr: number, pal: Palette) {
    if (w === this.w && dpr === this.dpr && pal === this.pal) return;
    this.w = w; this.dpr = dpr; this.pal = pal;
    this.made.clear();
  }

  private paint(name: Name): HTMLCanvasElement | null {
    const { w, dpr } = this; const pal = this.pal!;
    const [half, up, down] = ROOM[name];
    const c = document.createElement('canvas');
    c.width = Math.ceil(half * 2 * w * dpr); c.height = Math.ceil((up + down) * w * dpr);
    const g = c.getContext('2d');
    if (!g) return null;
    g.setTransform(dpr, 0, 0, dpr, c.width / 2, up * w * dpr);
    if (name === 'crown') {
      leaves(g, pal, CROWN, w, 11);
      // small red fruit
      fill(g, pal.berry, () => { for (const [x, y] of [[-0.18, 0.66], [0.26, 0.98], [-0.42, 1.18], [0.1, 1.42], [0.2, 0.38]] as const) dot(g, x * w, y * w, 0.055 * w); });
    } else if (name === 'tuft') leaves(g, pal, TUFT, w, 31);
    else if (name === 'ivy') {
      leaves(g, pal, IVY, w, 51);
      this.bloom(g, [[-0.3, -0.5], [0.34, -0.12]]);
    } else {
      // threads with a leaf at the end, hanging a little under the leaves
      g.strokeStyle = pal.leafShade; g.lineWidth = 0.05 * w; g.lineCap = 'round';
      g.beginPath();
      for (const [x, l] of [[-0.42, 0.02], [0.44, 0.06]] as const) { g.moveTo(x * w, -0.5 * w); g.lineTo(x * w, l * w); }
      g.stroke();
      fill(g, pal.leaf, () => { for (const [x, l] of [[-0.42, 0.02], [0.44, 0.06]] as const) for (const s of [-1, 1]) for (const k of [0, 0.2]) { const y = (l - k) * w; g.moveTo(x * w, y); g.quadraticCurveTo((x + s * 0.12) * w, y - 0.1 * w, (x + s * 0.13) * w, y + 0.05 * w); g.quadraticCurveTo((x + s * 0.03) * w, y + 0.09 * w, x * w, y); } });
      leaves(g, pal, IVY_END, w, 71);
      this.bloom(g, [[0.12, -0.42], [-0.34, -0.8], [0.3, -1.06]]);
    }
    return c;
  }

  /** Small white blossom with a gold heart. */
  private bloom(g: G, at: ReadonlyArray<readonly [number, number]>) {
    const { w } = this; const pal = this.pal!;
    fill(g, pal.blossom, () => { for (const [x, y] of at) for (let i = 0; i < 5; i++) dot(g, (x + Math.cos((i / 5) * TAU) * 0.06) * w, (y + Math.sin((i / 5) * TAU) * 0.06) * w, 0.045 * w); });
    fill(g, pal.gold, () => { for (const [x, y] of at) dot(g, x * w, y * w, 0.035 * w); });
  }

  /** Copies a picture with its origin at (x, y), leaning by `turn`, turned to the other side when `flip`. */
  draw(ctx: G, name: Name, x: number, y: number, turn = 0, flip = false) {
    let c = this.made.get(name);
    if (c === undefined) { c = this.paint(name); this.made.set(name, c); }
    if (!c) return;
    const [, up] = ROOM[name];
    const w = c.width / this.dpr; const h = c.height / this.dpr;
    if (!turn && !flip) { ctx.drawImage(c, x - w / 2, y - up * this.w, w, h); return; }
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(c, -w / 2, -up * this.w, w, h);
    ctx.restore();
  }
}

/**
 * A gate at `x`: the tree from the ground up to `hi`, and ivy from `top` (the screen's) down to `lo`. `sway` is a small
 * angle; `id` makes one tree unlike the next.
 */
export function drawGate(ctx: G, f: Foliage, pal: Palette, x: number, w: number, lo: number, hi: number, top: number, ground: number, id: number, sway: number) {
  // the trunk, wider at its foot, with roots, a light side and two short boughs
  const foot = ground + w * 0.1;
  const from = hi + w * 0.9;
  if (foot > from) {
    ctx.fillStyle = pal.trunk;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.15, from); ctx.lineTo(x + w * 0.15, from);
    ctx.lineTo(x + w * 0.19, foot - w * 0.4); ctx.quadraticCurveTo(x + w * 0.24, foot - w * 0.06, x + w * 0.46, foot); ctx.lineTo(x - w * 0.46, foot);
    ctx.quadraticCurveTo(x - w * 0.24, foot - w * 0.06, x - w * 0.19, foot - w * 0.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.trunkLight;
    ctx.beginPath();
    ctx.roundRect(x - w * 0.12, from, w * 0.075, Math.max(0, foot - from - w * 0.35), w * 0.03);
    for (let i = 0, y = from + w * (1.1 + noise(id * 3) * 0.4); y < foot - w * 0.5; i++, y += w * 0.8) ctx.roundRect(x + w * (i % 2 ? 0.02 : -0.02), y, w * 0.11, w * 0.045, w * 0.02);
    ctx.fill();
    // leaves up the trunk, to one side and the other, a bough under each
    ctx.strokeStyle = pal.trunk; ctx.lineWidth = w * 0.1; ctx.lineCap = 'round';
    const step = w * 1.02;
    const tufts = Math.floor((foot - w * 0.55 - (hi + w * 1.75)) / step);
    ctx.beginPath();
    for (let i = 0; i < tufts; i++) { const side = (i + id) % 2 ? 1 : -1; const y = hi + w * 2.1 + i * step; ctx.moveTo(x, y + w * 0.3); ctx.lineTo(x + side * w * 0.3, y + w * 0.05); }
    ctx.stroke();
    for (let i = 0; i < tufts; i++) { const side = (i + id) % 2 ? 1 : -1; f.draw(ctx, 'tuft', x + side * w * 0.26, hi + w * 1.8 + i * step, sway * side, side > 0); }
  }
  f.draw(ctx, 'crown', x, hi, 0, id % 2 === 1);

  // the ivy: lengths of leaves from the top, and its end over the opening
  if (lo > top - w) {
    ctx.fillStyle = pal.trunk;
    ctx.fillRect(x - w * 0.09, top - 4, w * 0.18, Math.max(0, lo - w - top + 4));
    const tile = w * 1.0;
    // (counted from the opening, so it hangs in one piece with it)
    for (let i = 0, y = lo - w * 1.05; y > top - w * 0.3; i++, y -= tile) f.draw(ctx, 'ivy', x, y, 0, (i + id) % 2 === 1);
    f.draw(ctx, 'ivyEnd', x, lo, sway, id % 2 === 0);
  }
}

/** A storm cloud of radius `R` at (x, y): dark rounds with a cross face, and a bolt under it that swells and settles. */
export function drawStorm(ctx: G, pal: Palette, x: number, y: number, R: number, t: number, id: number, look: number) {
  const breathe = t ? Math.sin(t * 2.2 + id) * 0.025 : 0;
  ctx.save();
  ctx.translate(x, y);
  // the bolt, behind the cloud
  const k = 1 + (t ? 0.09 * Math.max(0, Math.sin(t * 3.1 + id * 1.7)) : 0);
  ctx.save();
  ctx.translate(0, R * 0.36); ctx.scale(k, k);
  ctx.fillStyle = ctx.strokeStyle = pal.bolt; ctx.lineJoin = 'round'; ctx.lineWidth = R * 0.07;
  ctx.beginPath();
  ctx.moveTo(R * 0.14, -R * 0.1); ctx.lineTo(-R * 0.22, R * 0.4); ctx.lineTo(R * 0.01, R * 0.4); ctx.lineTo(-R * 0.1, R * 0.76); ctx.lineTo(R * 0.3, R * 0.24); ctx.lineTo(R * 0.08, R * 0.24); ctx.lineTo(R * 0.24, -R * 0.1);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.scale(1 + breathe, 1 - breathe);
  const cloud = (dy: number, s: number) => {
    dot(ctx, 0, -R * 0.12 + dy, R * 0.7 * s); dot(ctx, -R * 0.52, R * 0.16 + dy, R * 0.46 * s); dot(ctx, R * 0.52, R * 0.14 + dy, R * 0.48 * s);
    ctx.roundRect(-R * 0.72, R * 0.06 + dy, R * 1.44, R * 0.54 * s, R * 0.27 * s);
  };
  ctx.fillStyle = pal.stormDeep;
  ctx.beginPath(); cloud(0, 1); ctx.fill();
  ctx.fillStyle = pal.storm;
  ctx.beginPath(); cloud(-R * 0.06, 0.95); ctx.fill();
  ctx.fillStyle = pal.stormLight;
  ctx.beginPath(); dot(ctx, -R * 0.2, -R * 0.46, R * 0.2); dot(ctx, -R * 0.62, R * 0.02, R * 0.12); ctx.fill();
  // cross eyes, turned to who comes, and a small mouth
  ctx.fillStyle = pal.stormEye;
  ctx.beginPath();
  for (let s = -1; s <= 1; s += 2) { ctx.moveTo(s * R * 0.24 + R * 0.15, R * 0.02); ctx.ellipse(s * R * 0.24, R * 0.02, R * 0.15, R * 0.165, 0, 0, TAU); }
  ctx.fill();
  ctx.fillStyle = pal.eye;
  ctx.beginPath(); for (let s = -1; s <= 1; s += 2) dot(ctx, s * R * 0.24 - R * 0.05, R * 0.03 + look * R * 0.05, R * 0.08); ctx.fill();
  ctx.strokeStyle = pal.stormDeep; ctx.lineCap = 'round'; ctx.lineWidth = R * 0.12;
  ctx.beginPath(); for (let s = -1; s <= 1; s += 2) { ctx.moveTo(s * R * 0.44, -R * 0.24); ctx.lineTo(s * R * 0.1, -R * 0.08); }
  ctx.moveTo(-R * 0.12, R * 0.36); ctx.quadraticCurveTo(0, R * 0.25, R * 0.12, R * 0.36);
  ctx.stroke();
  ctx.restore();
}

export interface NoriLook {
  mood: 'calm' | 'puff' | 'glad' | 'dizzy';
  blink: number;
  /** How far the hat and its pompom lag behind him (radians). */
  lag: number;
  /** His beanie is off his head (a knock threw it up: it is drawn on its own), or on it and askew by this much (radians). */
  bare: boolean;
  askew: number;
}

/** Where his beanie sits, from his middle, and how it leans there; in `R`. */
export const HAT = { x: 0.08, y: -0.62, lean: -0.12 } as const;

/** His beanie, its brim's middle at the origin: a dome with two ribs, a band and a pompom, which lags behind by `lag`. */
export function drawBeanie(ctx: G, R: number, pal: Palette, lag: number) {
  ctx.save();
  ctx.translate(0, -R * 0.4); ctx.rotate(lag);
  ctx.fillStyle = pal.pompom;
  ctx.beginPath(); for (let i = 0; i < 6; i++) dot(ctx, Math.cos((i / 6) * TAU) * R * 0.09, -R * 0.13 + Math.sin((i / 6) * TAU) * R * 0.09, R * 0.09); ctx.fill();
  ctx.restore();
  ctx.fillStyle = pal.hat;
  ctx.beginPath(); ctx.moveTo(-R * 0.5, 0); ctx.bezierCurveTo(-R * 0.5, -R * 0.6, R * 0.5, -R * 0.6, R * 0.5, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.hatBand; ctx.lineWidth = R * 0.045; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-R * 0.17, -R * 0.36); ctx.quadraticCurveTo(-R * 0.24, -R * 0.22, -R * 0.25, -R * 0.1); ctx.moveTo(R * 0.17, -R * 0.36); ctx.quadraticCurveTo(R * 0.24, -R * 0.22, R * 0.25, -R * 0.1); ctx.stroke();
  ctx.fillStyle = pal.hatBand;
  ctx.beginPath(); ctx.roundRect(-R * 0.58, -R * 0.14, R * 1.16, R * 0.26, R * 0.13); ctx.fill();
}

/** Nori, `R` about his size, at the origin: the cast's little cloud with a light top and a shaded foot, his beanie (in the colours of `hat`) and his face. */
export function drawNori(ctx: G, R: number, pal: Palette, body: string, look: Readonly<NoriLook>, hat = pal) {
  const shape = () => {
    ctx.roundRect(-R * 1.02, -R * 0.05, R * 2.04, R * 0.95, R * 0.47);
    dot(ctx, -R * 0.5, -R * 0.05, R * 0.46); dot(ctx, R * 0.08, -R * 0.32, R * 0.6); dot(ctx, R * 0.62, R * 0.02, R * 0.4);
  };
  ctx.fillStyle = body;
  ctx.beginPath(); shape(); ctx.fill();
  // the shade along his foot, the light on his left
  ctx.fillStyle = pal.noriShade;
  ctx.beginPath(); ctx.moveTo(-R * 0.96, R * 0.6); ctx.quadraticCurveTo(-R * 0.4, R * 0.76, 0, R * 0.76); ctx.quadraticCurveTo(R * 0.5, R * 0.76, R * 0.97, R * 0.58); ctx.quadraticCurveTo(R * 0.86, R * 0.9, R * 0.55, R * 0.9); ctx.lineTo(-R * 0.55, R * 0.9); ctx.quadraticCurveTo(-R * 0.86, R * 0.9, -R * 0.96, R * 0.6); ctx.fill();
  ctx.fillStyle = pal.noriLight;
  ctx.beginPath(); ctx.ellipse(-R * 0.66, -R * 0.14, R * 0.17, R * 0.1, -0.7, 0, TAU); dot(ctx, -R * 0.84, R * 0.1, R * 0.055); ctx.fill();

  // his beanie, tipped a little
  if (!look.bare) {
    ctx.save();
    ctx.translate(R * HAT.x, R * HAT.y);
    ctx.rotate(HAT.lean + look.lag * 0.5 + look.askew);
    drawBeanie(ctx, R, hat, look.lag);
    ctx.restore();
  }

  const a = ctx.globalAlpha;
  ctx.fillStyle = pal.cheek;
  ctx.globalAlpha = a * 0.6;
  ctx.beginPath(); ctx.ellipse(-R * 0.42, R * 0.42, R * 0.15, R * 0.11, 0, 0, TAU); ctx.moveTo(R * 0.79, R * 0.42); ctx.ellipse(R * 0.64, R * 0.42, R * 0.15, R * 0.11, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = a;
  ctx.fillStyle = ctx.strokeStyle = pal.eye;
  ctx.lineWidth = Math.max(1.4, R * 0.075); ctx.lineCap = 'round';
  const e = R * 0.1;
  ctx.beginPath();
  for (const x of [-R * 0.16, R * 0.385]) {
    const y = R * 0.21;
    if (look.mood === 'glad') { ctx.moveTo(x - e, y + e * 0.4); ctx.quadraticCurveTo(x, y - e * 1.4, x + e, y + e * 0.4); }
    else if (look.mood === 'dizzy') { ctx.moveTo(x - e * 0.8, y - e * 0.8); ctx.lineTo(x + e * 0.8, y + e * 0.8); ctx.moveTo(x + e * 0.8, y - e * 0.8); ctx.lineTo(x - e * 0.8, y + e * 0.8); }
    else { ctx.moveTo(x + e, y); ctx.ellipse(x, y, e, e * 1.15 * Math.max(0.12, 1 - look.blink), 0, 0, TAU); }
  }
  if (look.mood === 'glad' || look.mood === 'dizzy') ctx.stroke();
  else {
    ctx.fill();
    if (look.blink < 0.5) { ctx.fillStyle = pal.white; ctx.beginPath(); for (const x of [-R * 0.16, R * 0.385]) dot(ctx, x + e * 0.35, R * 0.21 - e * 0.4, e * 0.34); ctx.fill(); ctx.fillStyle = pal.eye; }
  }
  ctx.beginPath();
  if (look.mood === 'puff') { ctx.ellipse(R * 0.11, R * 0.49, R * 0.085, R * 0.1, 0, 0, TAU); ctx.fill(); }
  else if (look.mood === 'dizzy') { ctx.moveTo(-R * 0.04, R * 0.54); ctx.quadraticCurveTo(R * 0.11, R * 0.42, R * 0.26, R * 0.54); ctx.stroke(); }
  else if (look.mood === 'glad') { ctx.moveTo(-R * 0.06, R * 0.4); ctx.quadraticCurveTo(R * 0.11, R * 0.78, R * 0.28, R * 0.4); ctx.closePath(); ctx.fill(); }
  else { ctx.arc(R * 0.11, R * 0.4, R * 0.13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
}

const BARE: NoriLook = { mood: 'calm', blink: 0, lag: 0, bare: true, askew: 0 };
/** Another child's Nori as he is seen faintly, all of one colour (kit/duel.ts): his eyes and his smile left open, so it is a face and none of the clouds. Without his beanie, which is the sign of one's own: in brown and orange a cloud that rises to a point is no longer a cloud. */
export function drawOtherNori(ctx: G, R: number, pal: Palette) {
  drawNori(ctx, R, pal, pal.white, BARE);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); for (const x of [-0.17, 0.395]) { ctx.moveTo((x + 0.12) * R, R * 0.2); ctx.ellipse(x * R, R * 0.2, R * 0.12, R * 0.15, 0, 0, TAU); } ctx.fill();
  ctx.lineCap = 'round'; ctx.lineWidth = R * 0.09;
  ctx.beginPath(); ctx.arc(R * 0.11, R * 0.4, R * 0.17, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
  ctx.restore();
}
