import { TAU, clamp01, noise } from '../../kit/canvas';
import { paintScenery, type SceneSpec } from '../../kit/scenery';
import type { ThingKind } from '../engine/types';
import { Curve } from './curve';
import type { GoodsId, Layout, Spot } from './layout';
import type { Palette, Tone } from './palette';
import { SHAPE, drawThing, type Body } from './things';

/** The place: the meadow behind (kit/scenery.ts), the picnic's table before it, and what is on the table already. */
type G = CanvasRenderingContext2D;

const MEADOW: SceneSpec = {
  seed: 11, season: 'summer', hour: 'day', mountains: true,
  props: [{ what: 'tree', side: -1, at: 0.5, tall: 1.5, back: true }, { what: 'house', side: 1, at: 0.72, tall: 1.05, back: true }, { what: 'birch', side: 1, at: 1.75, tall: 1.3, back: true, wide: true }, { what: 'bush', side: -1, at: 1.5, tall: 0.55, back: true, wide: true }],
};

/** Everything that stands still, painted once for a size and a theme (`StillPicture`); the board's frame is the origin. */
export function paintPlace(g: G, l: Layout, p: Palette, left: number, top: number, fullW: number, fullH: number): void {
  g.save();
  g.translate(left, top);
  const ground = (l.upright ? l.friends[0].y - l.friends[0].u * 0.1 : l.back - l.friends[0].u * 1.5) - top;
  paintScenery(g, fullW, fullH, MEADOW, p.scenery, { horizon: ground, taken: (x0, y0, x1, y1) => y1 > l.back - top - 6 && y0 < fullH && x1 > 0 && x0 < fullW });
  g.restore();
  table(g, l, p, left, left + fullW, top + fullH);
}

function table(g: G, l: Layout, p: Palette, x0: number, x1: number, bottom: number): void {
  const { back, front, cx } = l;
  const deep = front - back;
  const cell = Math.max(26, Math.min(58, l.half * 0.19));
  // the shade under it, the cloth's fall, then its top
  const fall = Math.min(bottom - front + 8, cell * 1.9);
  if (front + fall < bottom) { g.fillStyle = p.shadow; g.fillRect(x0, front, x1 - x0, bottom - front); g.fillRect(x0, front, x1 - x0, fall + 14); }
  const hem = (drop: number) => {
    g.beginPath(); g.moveTo(x0, front - 2);
    g.lineTo(x1, front - 2); g.lineTo(x1, front + fall - cell * 0.3 + drop);
    const n = Math.ceil((x1 - cx) / cell) + 1;
    for (let i = n; i > -n; i--) { const x = cx + i * cell; g.quadraticCurveTo(x - cell / 2, front + fall + cell * 0.34 + drop, x - cell, front + fall - cell * 0.3 + drop); }
    g.closePath();
  };
  hem(5); g.fillStyle = p.hem; g.fill();
  g.save();
  hem(0); g.fillStyle = p.cloth; g.fill(); g.clip();
  const many = Math.ceil(((x1 - x0) / cell) / 2) + 2;
  const checks = (y0: number, y1: number, rows: number, narrow: number) => {
    // the near edge is the wide one: the lines run together a little towards the far edge
    const at = (i: number, y: number) => cx + i * cell * (1 - narrow * (1 - (y - y0) / (y1 - y0)));
    g.fillStyle = p.check;
    g.beginPath();
    for (let i = -many * 2; i < many * 2; i += 2) { g.moveTo(at(i, y0), y0); g.lineTo(at(i + 1, y0), y0); g.lineTo(at(i + 1, y1), y1); g.lineTo(at(i, y1), y1); g.closePath(); }
    g.fill();
    const edge = (r: number) => y0 + (y1 - y0) * (rows > 0 ? (r / rows) ** (narrow ? 1.25 : 1) : 0);
    g.beginPath();
    for (let r = 0; r < rows; r += 2) g.rect(x0, edge(r), x1 - x0, edge(r + 1) - edge(r));
    g.fill();
    g.fillStyle = p.checkDeep;
    g.beginPath();
    for (let r = 0; r < rows; r += 2) for (let i = -many * 2; i < many * 2; i += 2) { const a = edge(r); const b = edge(r + 1); g.moveTo(at(i, a), a); g.lineTo(at(i + 1, a), a); g.lineTo(at(i + 1, b), b); g.lineTo(at(i, b), b); g.closePath(); }
    g.fill();
  };
  checks(front, front + cell * 4, 4, 0);
  // the fall is in its own shade, with folds
  g.fillStyle = p.clothShade; g.fillRect(x0, front, x1 - x0, fall + cell);
  g.globalAlpha = 0.6;
  g.beginPath();
  for (let i = -many; i < many; i++) { const x = cx + (i + 0.5) * cell * 2; g.moveTo(x, front); g.lineTo(x + cell * 0.36, front + fall + cell); g.lineTo(x - cell * 0.36, front + fall + cell); g.closePath(); }
  g.fill();
  g.restore();
  g.save();
  g.beginPath(); g.rect(x0, back, x1 - x0, deep); g.clip();
  g.fillStyle = p.cloth; g.fillRect(x0, back, x1 - x0, deep);
  checks(back, front, 5, 0.12);
  g.restore();
  // the far edge's thickness and the near edge's light
  g.fillStyle = p.hem; g.fillRect(x0, back - 3, x1 - x0, 4);
  g.fillStyle = p.shine; g.globalAlpha = p.dark ? 0.18 : 0.5; g.fillRect(x0, front - 3, x1 - x0, 3); g.globalAlpha = 1;
}

/* ---------------- the goods: what the picnic has so far ---------------- */

const curve = new Curve();
const piece: Body = { kind: 'grisina', curve, A: 1, H: 1, a: -1, b: 0, brokenA: false, brokenB: true, seed: 1, lines: [0] };
/** A half of a thing laid down on the table or stood in a jar: its middle at (x, y). */
export function drawHalf(g: G, kind: ThingKind, x: number, y: number, A: number, turn: number, right: boolean, seed: number, lines: readonly number[] = [0], a = right ? 0 : -1, b = right ? 1 : 0): void {
  piece.kind = kind; piece.A = A; piece.H = A * SHAPE[kind].thick; piece.a = a; piece.b = b; piece.brokenA = a > -1; piece.brokenB = b < 1; piece.seed = seed; piece.lines = lines;
  const mid = (a + b) / 2;
  curve.bend(A, 0, mid, 0, a, b).at(mid, 0);
  g.save();
  g.translate(x, y); g.rotate(turn); g.translate(-curve.x, -curve.y);
  drawThing(g, piece, null, 0);
  g.restore();
}

/** One piece that has come to the picnic. */
export interface Stored { kind: ThingKind; right: boolean; seed: number; lines: readonly number[]; a: number; b: number }

/** Where the `i`th piece of a place comes to rest: its middle (in the place's sizes from its foot), its turn and its length. */
export function restOf(id: GoodsId, i: number): { x: number; y: number; turn: number; long: number } {
  const k = i % 6;
  if (id === 'jar') return { x: [-0.02, -0.24, 0.22, -0.12, 0.13, 0.03][k]!, y: -0.98 - (k % 3) * 0.07, turn: -Math.PI / 2 + [0.03, -0.2, 0.2, -0.1, 0.11, 0.05][k]!, long: 1.16 };
  if (id === 'plate') return { x: [-0.38, 0.38, 0, -0.2, 0.25, 0][k]!, y: -0.25 - [0, 0.02, 0.24, 0.26, 0.4, 0.5][k]!, turn: [-0.08, 0.1, 0.02, 0.2, -0.16, 0][k]!, long: 0.92 };
  if (id === 'jug') return { x: [-0.12, 0.14, 0.02, -0.18, 0.18, 0][k]!, y: -0.72 - (k % 3) * 0.1, turn: [0.9, -1.0, 0.3, -0.5, 0.6, 1.4][k]!, long: 0.62 };
  return { x: [-0.34, 0.34, 0, -0.2, 0.22, 0.02][k]!, y: -0.36 - [0, 0.03, 0.1, 0.16, 0.18, 0.24][k]!, turn: [0.34, -0.36, 0.06, -0.24, 0.26, -0.05][k]!, long: 1 };
}

const glassPath = (g: G, w0: number, w1: number, y0: number, y1: number, r: number) => {
  g.beginPath(); g.moveTo(-w0, y0); g.lineTo(-w1, y1 - r); g.quadraticCurveTo(-w1, y1, -w1 + r, y1); g.lineTo(w1 - r, y1); g.quadraticCurveTo(w1, y1, w1, y1 - r); g.lineTo(w0, y0); g.closePath();
};

/** One place of the picnic with what it holds. `bounce` 1 to 0 after something came; `now` stirs the lemonade and the bird. */
export function drawGoods(g: G, id: GoodsId, at: Spot, held: readonly Stored[], p: Palette, bounce: number, now: number, still: boolean): void {
  const u = at.u;
  g.save();
  g.translate(at.x, at.y);
  g.fillStyle = p.shadow;
  g.beginPath(); g.ellipse(u * 0.06, 0.02 * u, u * (id === 'jar' || id === 'jug' ? 0.56 : 1.0), u * 0.17, 0, 0, TAU); g.fill();
  if (bounce > 0) { const k = Math.sin(bounce * Math.PI * 2) * bounce * 0.09; g.scale(1 + k, 1 - k); }
  const things = (from = 0) => {
    for (let i = from; i < held.length; i++) {
      const s = held[i]!; const r = restOf(id, i);
      const A = (r.long * u) / (s.b - s.a);
      drawHalf(g, s.kind, r.x * u, r.y * u, A, id === 'jar' ? r.turn + (s.right ? 0 : Math.PI) : r.turn, s.right, s.seed, s.lines, s.a, s.b);
    }
  };
  if (id === 'jar') {
    glassPath(g, u * 0.46, u * 0.4, -u * 0.86, 0, u * 0.12); g.fillStyle = p.glass; g.fill();
    things();
    // its near side: a band of paper with a wheat ear, the rim and the gleam
    glassPath(g, u * 0.46, u * 0.4, -u * 0.86, 0, u * 0.12); g.fillStyle = p.glass; g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1;
    g.fillStyle = p.wood.face; g.beginPath(); g.moveTo(-u * 0.435, -u * 0.52); g.lineTo(u * 0.435, -u * 0.52); g.lineTo(u * 0.41, -u * 0.16); g.lineTo(-u * 0.41, -u * 0.16); g.closePath(); g.fill();
    g.fillStyle = p.wood.shade; g.fillRect(-u * 0.413, -u * 0.2, u * 0.826, u * 0.045);
    g.fillStyle = p.cloth;
    g.beginPath(); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const y = -u * (0.24 + i * 0.045); g.moveTo(k * u * 0.05 + u * 0.03, y); g.ellipse(k * u * 0.045, y, u * 0.045, u * 0.02, k * -0.8, 0, TAU); } g.fill();
    g.strokeStyle = p.glassEdge; g.lineWidth = Math.max(1.5, u * 0.045); g.lineJoin = 'round';
    glassPath(g, u * 0.46, u * 0.4, -u * 0.86, 0, u * 0.12); g.stroke();
    g.strokeStyle = p.shine; g.lineCap = 'round'; g.lineWidth = u * 0.06; g.beginPath(); g.moveTo(-u * 0.34, -u * 0.76); g.lineTo(-u * 0.335, -u * 0.62); g.stroke();
  } else if (id === 'plate') {
    const dish = (rx: number, ry: number, y: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, y, rx * u, ry * u, 0, 0, TAU); g.fill(); };
    dish(1.0, 0.3, -0.03 * u, p.plate.deep); dish(1.0, 0.3, -0.09 * u, p.plate.face); dish(0.93, 0.255, -0.095 * u, p.plate.light); dish(0.7, 0.18, -0.085 * u, p.plate.shade); dish(0.69, 0.17, -0.075 * u, p.plate.face);
    g.fillStyle = p.checkDeep;
    g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; const x = Math.cos(a) * 0.82 * u; const y = -0.09 * u + Math.sin(a) * 0.215 * u; g.moveTo(x + u * 0.028, y); g.arc(x, y, u * 0.028, 0, TAU); } g.fill();
    things();
  } else if (id === 'jug') {
    // the handle, the lemonade, the ice in it, the glass before it
    g.strokeStyle = p.glassEdge; g.lineWidth = u * 0.1; g.beginPath(); g.ellipse(u * 0.52, -u * 0.6, u * 0.22, u * 0.27, 0, -1.7, 1.7); g.stroke();
    g.strokeStyle = p.glass; g.lineWidth = u * 0.05; g.stroke();
    glassPath(g, u * 0.42, u * 0.52, -u * 1.12, 0, u * 0.16); g.fillStyle = p.glass; g.fill();
    g.save(); glassPath(g, u * 0.42, u * 0.52, -u * 1.12, 0, u * 0.16); g.clip();
    const sway = still ? 0 : Math.sin(now / 480) * u * 0.012 + Math.sin(bounce * 9) * bounce * u * 0.06;
    const top = -u * 0.8;
    g.fillStyle = p.lemonade.face; g.beginPath(); g.moveTo(-u, top + sway); g.quadraticCurveTo(0, top - sway, u, top + sway * 0.4); g.lineTo(u, u); g.lineTo(-u, u); g.fill();
    g.fillStyle = p.lemonade.light; g.beginPath(); g.ellipse(0, top, u * 0.5, u * 0.05, 0, 0, TAU); g.fill();
    // a slice of lemon
    g.fillStyle = p.lemonade.light; g.beginPath(); g.arc(-u * 0.16, -u * 0.32, u * 0.2, 0, TAU); g.fill();
    g.strokeStyle = p.lemonade.shade; g.lineWidth = u * 0.035; g.beginPath(); g.arc(-u * 0.16, -u * 0.32, u * 0.185, 0, TAU); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + 0.3; g.moveTo(-u * 0.16 - Math.cos(a) * u * 0.15, -u * 0.32 - Math.sin(a) * u * 0.15); g.lineTo(-u * 0.16 + Math.cos(a) * u * 0.15, -u * 0.32 + Math.sin(a) * u * 0.15); } g.stroke();
    things();
    g.fillStyle = p.lemonade.face; g.globalAlpha = 0.42; g.fillRect(-u, top + u * 0.1, u * 2, u); g.globalAlpha = 1;
    g.restore();
    g.strokeStyle = p.glassEdge; g.lineWidth = Math.max(1.5, u * 0.045); g.lineJoin = 'round'; glassPath(g, u * 0.42, u * 0.52, -u * 1.12, 0, u * 0.16); g.stroke();
    g.strokeStyle = p.shine; g.lineCap = 'round'; g.lineWidth = u * 0.07; g.beginPath(); g.moveTo(-u * 0.33, -u * 0.98); g.lineTo(-u * 0.38, -u * 0.52); g.stroke();
  } else {
    nest(g, u, held, p, bounce, now, still, things);
  }
  g.restore();
}

function nest(g: G, u: number, held: readonly Stored[], p: Palette, bounce: number, now: number, still: boolean, things: (from?: number) => void): void {
  const straw = (c: string, seed: number, n: number, ry: number, y: number) => {
    g.strokeStyle = c; g.lineWidth = Math.max(1.5, u * 0.055); g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.02 + 0.96 * ((i + noise(seed + i) * 0.7) / n));
      const x = Math.cos(a) * u * 0.74; const yy = y * u + Math.sin(a) * ry * u;
      const d = 0.18 + noise(seed + i + 40) * 0.2; const lean = (noise(seed + i + 80) - 0.5) * 0.3 - Math.cos(a) * 0.22;
      g.moveTo(x - d * u, yy - lean * u * 0.6); g.quadraticCurveTo(x, yy + u * 0.05, x + d * u, yy + lean * u * 0.6);
    }
    g.stroke();
  };
  const w: Tone = p.wood;
  // the hollow, the bird in it once there is something to sit on, then the near side
  g.fillStyle = w.deep; g.beginPath(); g.ellipse(0, -u * 0.36, u * 0.78, u * 0.22, 0, 0, TAU); g.fill();
  if (held.length) bird(g, u, now, still, bounce);
  g.fillStyle = w.shade; g.beginPath(); g.ellipse(0, -u * 0.34, u * 0.84, u * 0.36, 0, 0, Math.PI); g.fill();
  straw(w.deep, 3, 11, 0.3, -0.33); straw(w.face, 9, 12, 0.25, -0.35); straw(w.light, 21, 9, 0.17, -0.35);
  things();
}

function bird(g: G, u: number, now: number, still: boolean, bounce: number): void {
  const hop = still ? 0 : Math.abs(Math.sin(bounce * Math.PI * 2)) * bounce * 0.3 + Math.max(0, Math.sin(now / 620)) * 0.02;
  g.save();
  g.translate(u * 0.05, -u * (0.62 + hop));
  g.fillStyle = '#1482b8'; g.beginPath(); g.moveTo(u * 0.3, -u * 0.02); g.lineTo(u * 0.62, -u * 0.2); g.lineTo(u * 0.56, u * 0.02); g.closePath(); g.fill();
  g.fillStyle = '#1cb0f6'; g.beginPath(); g.ellipse(0, 0, u * 0.36, u * 0.33, 0, 0, TAU); g.fill();
  g.fillStyle = '#d7f1fd'; g.beginPath(); g.ellipse(-u * 0.09, u * 0.12, u * 0.22, u * 0.19, 0, 0, TAU); g.fill();
  g.fillStyle = '#1482b8'; g.beginPath(); g.ellipse(u * 0.14, u * 0.05, u * 0.17, u * 0.11, 0.4 - bounce * 0.8, 0, TAU); g.fill();
  g.fillStyle = '#ff9600'; g.beginPath(); g.moveTo(-u * 0.33, -u * 0.08); g.lineTo(-u * 0.52, -u * 0.02); g.lineTo(-u * 0.32, u * 0.05); g.closePath(); g.fill();
  const blink = !still && now % 3100 < 120;
  g.fillStyle = '#1d1a22'; g.beginPath(); g.ellipse(-u * 0.17, -u * 0.1, u * 0.055, u * (blink ? 0.01 : 0.06), 0, 0, TAU); g.fill();
  if (!blink) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-u * 0.155, -u * 0.12, u * 0.02, 0, TAU); g.fill(); }
  g.restore();
}

/** A soft shadow on the table under the thing that is held over it: wider and fainter the higher it is. */
export function thingShadow(g: G, l: Layout, p: Palette, wide: number, lift: number): void {
  g.fillStyle = p.shadow;
  g.globalAlpha = clamp01(0.85 - lift * 0.4);
  g.beginPath(); g.ellipse(l.cx, l.back + (l.front - l.back) * 0.2, wide, Math.max(5, (l.front - l.back) * 0.1), 0, 0, TAU); g.fill();
  g.globalAlpha = 1;
}
