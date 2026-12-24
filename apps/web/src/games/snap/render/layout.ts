import type { ThingKind } from '../engine/types';

/** What the picnic's four places take: breadsticks in the jar, chocolate on the plate, ice in the jug, twigs in the nest. */
export type GoodsId = 'jar' | 'plate' | 'jug' | 'nest';
export const GOES_TO: Record<ThingKind, GoodsId> = { grisina: 'jar', ciocolata: 'plate', turture: 'jug', creanga: 'nest', verde: 'nest', nuia: 'nest' };

export interface Spot { x: number; y: number; u: number }
export interface Layout {
  w: number; h: number;
  /** The thing's middle and half its length. */
  cx: number; cy: number; half: number;
  /** How far a finger moves for one bend, in pixels. */
  reach: number;
  /** The table's far and near edge. */
  back: number; front: number;
  friends: readonly [Spot, Spot];
  /** The middle of the goods' foot and their size, for so many of them. */
  goods(n: number, i: number): Spot;
  upright: boolean;
}

/**
 * Where everything stands, from the board's box alone. Upright (a phone, a tablet), the friends stand in the meadow over
 * the thing; on its side, one at each end of it. The thing never reaches the friends' faces or the goods when it bends.
 */
export function layoutFor(w: number, h: number): Layout {
  const upright = h > w * 0.95;
  const cx = w / 2;
  const u = upright ? Math.min(w * 0.1, h * 0.062, 66) : Math.min(h * 0.125, w * 0.06, 76);
  const half = upright ? Math.min(w * 0.42, h * 0.27, 330) : Math.min(w * 0.5 - u * 4.4, h * 0.64, 340);
  const cy = upright ? Math.max(h * 0.43, u * 3.4 + half * 0.62) : h * (h < 420 ? 0.37 : 0.42);
  const back = upright ? Math.min(h * 0.78, cy + half * 0.74) : h * (h < 420 ? 0.68 : 0.7);
  const front = upright ? Math.min(h - 76, back + Math.max(54, h * 0.13)) : h * (h < 420 ? 0.93 : 0.9);
  const size = Math.min((front - back) * 0.8, half * 0.42, 84);
  const friends: [Spot, Spot] = upright
    ? [{ x: cx - Math.min(w * 0.29, half * 0.8), y: cy - half * 0.5 - u * 0.9, u }, { x: cx + Math.min(w * 0.29, half * 0.8), y: cy - half * 0.5 - u * 0.9, u }]
    : [{ x: cx - half - u * 2.2, y: back - u * 0.72, u }, { x: cx + half + u * 2.2, y: back - u * 0.72, u }];
  return {
    w, h, cx, cy, half, reach: Math.max(62, Math.min(125, half * 0.5)), back, front, friends, upright,
    goods: (n, i) => ({ x: cx + (i - (n - 1) / 2) * Math.min(half * 0.62, size * 2.3), y: back + (front - back) * 0.62, u: size }),
  };
}
