import { TAU } from '../../kit/canvas';
import type { G } from './brush';
import type { GoodsId } from './layout';
import type { Palette } from './palette';

/** What a place on the table is drawn from: what it holds (`n` pieces), the clock, the bounce of the last that came (1 to 0) and the end's joy. */
export interface Hold { n: number; now: number; still: boolean; bounce: number; won: boolean }
/**
 * A place that takes pieces, its foot's middle at (0, 0) and `u` its size. `rest` says where the `i`th piece lies (its
 * middle in sizes from the foot, its turn and its length); in one that `stand`s them up, the broken end is always down.
 */
export interface Home {
  shadow: number;
  stand?: boolean;
  /** How high it stands by itself, in sizes, where its pieces do not show it (scene.ts, `tallOf`). */
  tall?: number;
  rest(i: number): readonly [x: number, y: number, turn: number, long: number];
  draw(g: G, u: number, p: Palette, things: () => void, h: Readonly<Hold>): void;
  /** The light it throws round it: it lies behind the friends, never over their faces. */
  light?(g: G, u: number, p: Palette, h: Readonly<Hold>): void;
}
export const HOMES: Partial<Record<GoodsId, Home>> = {};
export const homeOf = (id: GoodsId): Home => HOMES[id] ?? HOMES.plate!;
/** Pieces after the sixth lie over the first ones, a little off. */
export const six = (rows: readonly (readonly [number, number, number, number])[]) => (i: number): readonly [number, number, number, number] => {
  const [x, y, turn, long] = rows[i % 6]!;
  const k = Math.floor(i / 6);
  return [x * (1 - k * 0.16), y - k * 0.1, turn * (1 + k * 0.08), long];
};

/** One ellipse of a colour. */
export const oval = (g: G, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); g.fill(); };

HOMES.plate = {
  shadow: 1, rest: six([[-0.38, -0.25, -0.08, 0.92], [0.38, -0.27, 0.1, 0.92], [0, -0.49, 0.02, 0.92], [-0.2, -0.51, 0.2, 0.92], [0.25, -0.65, -0.16, 0.92], [0, -0.75, 0, 0.92]]),
  draw(g, u, p, things) {
    for (const [rx, ry, y, c] of [[1, 0.3, -0.03, p.plate.deep], [1, 0.3, -0.09, p.plate.face], [0.93, 0.255, -0.095, p.plate.light], [0.7, 0.18, -0.085, p.plate.shade], [0.69, 0.17, -0.075, p.plate.face]] as const) oval(g, 0, y * u, rx * u, ry * u, c);
    g.fillStyle = p.rim;
    g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; const x = Math.cos(a) * 0.82 * u; const y = -0.09 * u + Math.sin(a) * 0.215 * u; g.moveTo(x + u * 0.028, y); g.arc(x, y, u * 0.028, 0, TAU); } g.fill();
    things();
  },
};
