import { TAU } from '../../kit/canvas';
import type { G } from './brush';
import type { GoodsId } from './layout';
import type { Palette, Tone } from './palette';

/** What a place on the table is drawn from: what it holds (`n` pieces), the clock, the bounce of the last that came (1 to 0) and the end's joy. */
export interface Hold { n: number; now: number; still: boolean; bounce: number; won: boolean }
/**
 * A place that takes pieces, its foot's middle at (0, 0) and `u` its size. `rest` says where the `i`th piece lies (its
 * middle in sizes from the foot, its turn and its length); in one that `stand`s them up, the broken end is always down.
 */
export interface Home {
  shadow: number;
  stand?: boolean;
  rest(i: number): readonly [x: number, y: number, turn: number, long: number];
  draw(g: G, u: number, p: Palette, things: () => void, h: Readonly<Hold>): void;
}
export const HOMES: Partial<Record<GoodsId, Home>> = {};
export const homeOf = (id: GoodsId): Home => HOMES[id] ?? HOMES.plate!;
/** Pieces after the sixth lie over the first ones, a little off. */
export const six = (rows: readonly (readonly [number, number, number, number])[]) => (i: number): readonly [number, number, number, number] => {
  const [x, y, turn, long] = rows[i % 6]!;
  const k = Math.floor(i / 6);
  return [x * (1 - k * 0.16), y - k * 0.1, turn * (1 + k * 0.08), long];
};

/** A vessel's outline: half its width above and below, from `y0` down to `y1`, its bottom's corners round. */
export const vessel = (g: G, w0: number, w1: number, y0: number, y1: number, r: number): void => {
  g.beginPath(); g.moveTo(-w0, y0); g.lineTo(-w1, y1 - r); g.quadraticCurveTo(-w1, y1, -w1 + r, y1); g.lineTo(w1 - r, y1); g.quadraticCurveTo(w1, y1, w1, y1 - r); g.lineTo(w0, y0); g.closePath();
};
/** One ellipse of a colour. */
export const oval = (g: G, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); g.fill(); };
/** Light round a flame or a lantern: rings that thin out. */
export const glow = (g: G, x: number, y: number, r: number, color: string, k: number): void => {
  const a = g.globalAlpha;
  for (const [size, al] of [[1, 0.1], [0.72, 0.13], [0.46, 0.18]] as const) { g.globalAlpha = a * al * k; oval(g, x, y, r * size, r * size, color); }
  g.globalAlpha = a;
};
/** A flame, its foot at (x, y): three tongues one in the other, swaying. */
export function flame(g: G, x: number, y: number, h: number, p: Palette, now: number, still: boolean, key = 0): void {
  for (let i = 0; i < 3; i++) {
    const k = [1, 0.68, 0.36][i]!;
    const sway = still ? 0 : Math.sin(now / 130 + key * 2 + i) * h * 0.07;
    const top = h * k * (still ? 1 : 1 + Math.sin(now / 90 + key * 3 + i * 1.7) * 0.07);
    const w = h * 0.36 * k;
    g.fillStyle = p.flame[i]!;
    g.beginPath(); g.moveTo(x + sway, y - top); g.bezierCurveTo(x + w * 0.35, y - top * 0.62, x + w * 1.25, y - top * 0.42, x + w * 0.78, y - h * 0.06); g.quadraticCurveTo(x, y + h * 0.1, x - w * 0.78, y - h * 0.06); g.bezierCurveTo(x - w * 1.25, y - top * 0.42, x - w * 0.5, y - top * 0.5, x + sway, y - top); g.fill();
  }
}

HOMES.jar = {
  shadow: 0.56, stand: true,
  rest: six([[-0.02, -0.98, -1.54, 1.16], [-0.24, -1.05, -1.77, 1.16], [0.22, -1.12, -1.37, 1.16], [-0.12, -0.98, -1.67, 1.16], [0.13, -1.05, -1.46, 1.16], [0.03, -1.12, -1.52, 1.16]]),
  draw(g, u, p, things) {
    const body = () => vessel(g, u * 0.46, u * 0.4, -u * 0.86, 0, u * 0.12);
    body(); g.fillStyle = p.glass; g.fill();
    things();
    // its near side: a band of paper with a wheat ear, the rim and the gleam
    body(); g.fillStyle = p.glass; g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1;
    g.fillStyle = p.wood.face; g.beginPath(); g.moveTo(-u * 0.435, -u * 0.52); g.lineTo(u * 0.435, -u * 0.52); g.lineTo(u * 0.41, -u * 0.16); g.lineTo(-u * 0.41, -u * 0.16); g.closePath(); g.fill();
    g.fillStyle = p.wood.shade; g.fillRect(-u * 0.413, -u * 0.2, u * 0.826, u * 0.045);
    g.fillStyle = p.plate.light;
    g.beginPath(); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const y = -u * (0.24 + i * 0.045); g.moveTo(k * u * 0.05 + u * 0.03, y); g.ellipse(k * u * 0.045, y, u * 0.045, u * 0.02, k * -0.8, 0, TAU); } g.fill();
    g.strokeStyle = p.glassEdge; g.lineWidth = Math.max(1.5, u * 0.045); g.lineJoin = 'round'; body(); g.stroke();
    g.strokeStyle = p.shine; g.lineCap = 'round'; g.lineWidth = u * 0.06; g.beginPath(); g.moveTo(-u * 0.34, -u * 0.76); g.lineTo(-u * 0.335, -u * 0.62); g.stroke();
  },
};
HOMES.plate = {
  shadow: 1, rest: six([[-0.38, -0.25, -0.08, 0.92], [0.38, -0.27, 0.1, 0.92], [0, -0.49, 0.02, 0.92], [-0.2, -0.51, 0.2, 0.92], [0.25, -0.65, -0.16, 0.92], [0, -0.75, 0, 0.92]]),
  draw(g, u, p, things) {
    for (const [rx, ry, y, c] of [[1, 0.3, -0.03, p.plate.deep], [1, 0.3, -0.09, p.plate.face], [0.93, 0.255, -0.095, p.plate.light], [0.7, 0.18, -0.085, p.plate.shade], [0.69, 0.17, -0.075, p.plate.face]] as const) oval(g, 0, y * u, rx * u, ry * u, c);
    g.fillStyle = p.rim;
    g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; const x = Math.cos(a) * 0.82 * u; const y = -0.09 * u + Math.sin(a) * 0.215 * u; g.moveTo(x + u * 0.028, y); g.arc(x, y, u * 0.028, 0, TAU); } g.fill();
    things();
  },
};
/** Wickerwork between two heights: rows of short bows, every other row half a step on. */
export function wicker(g: G, u: number, w0: number, w1: number, y0: number, y1: number, rows: number, t: Tone): void {
  for (let r = 0; r < rows; r++) {
    const y = u * (y0 + ((r + 0.5) / rows) * (y1 - y0)); const w = u * (w0 + ((r + 0.5) / rows) * (w1 - w0)); const n = 8; const d = (w * 2) / n; const h = (u * (y1 - y0)) / rows;
    for (let i = 0; i < n; i++) { const x = -w + (i + 0.5) * d; const odd = (i + r) % 2; oval(g, x, y, d * 0.6, h * 0.52, odd ? t.shade : t.face); if (!odd) oval(g, x - d * 0.08, y - h * 0.16, d * 0.36, h * 0.14, t.light); }
  }
}
HOMES.basket = {
  shadow: 0.92, rest: six([[-0.36, -0.62, -1.2, 0.72], [0.36, -0.62, -1.9, 0.72], [0, -0.68, -1.55, 0.72], [-0.18, -0.6, -1.36, 0.72], [0.2, -0.6, -1.78, 0.72], [0, -0.56, -1.6, 0.72]]), stand: true,
  draw(g, u, p, things) {
    const w = p.wood;
    // the handle behind, the hollow and its cloth, what it holds, the woven side and the cloth's corners over it
    g.strokeStyle = w.deep; g.lineWidth = u * 0.12; g.lineCap = 'round'; g.beginPath(); g.ellipse(0, -u * 0.5, u * 0.66, u * 0.86, 0, Math.PI, TAU); g.stroke();
    g.strokeStyle = w.light; g.lineWidth = u * 0.045; g.stroke();
    oval(g, 0, -u * 0.52, u * 0.86, u * 0.2, w.deep); oval(g, 0, -u * 0.54, u * 0.78, u * 0.16, p.plate.light);
    things();
    g.fillStyle = w.deep; vessel(g, u * 0.86, u * 0.68, -u * 0.5, 0, u * 0.16); g.fill();
    g.save(); vessel(g, u * 0.86, u * 0.68, -u * 0.5, 0, u * 0.16); g.clip(); wicker(g, u, 0.88, 0.72, -0.5, 0.02, 4, w); g.restore();
    g.fillStyle = p.plate.light; g.beginPath(); g.moveTo(-u * 0.88, -u * 0.54);
    for (let i = 0; i < 4; i++) { const x = -0.88 + i * 0.44; g.lineTo(u * (x + 0.22), -u * 0.22); g.lineTo(u * (x + 0.44), -u * 0.5); } g.lineTo(u * 0.88, -u * 0.56); g.closePath(); g.fill();
    g.fillStyle = p.rim; g.beginPath(); for (let i = 0; i < 4; i++) { const x = u * (-0.66 + i * 0.44); g.moveTo(x + u * 0.05, -u * 0.4); g.arc(x, -u * 0.4, u * 0.05, 0, TAU); g.moveTo(x + u * 0.2, -u * 0.5); g.arc(x + u * 0.16, -u * 0.5, u * 0.035, 0, TAU); } g.fill();
  },
};
