import type { ThingKind } from '../engine/types';

/** What the picnic's four places take: breadsticks in the jar, chocolate on the plate, ice in the jug, twigs in the nest. */
export type GoodsId = 'jar' | 'plate' | 'jug' | 'nest';
export const GOES_TO: Record<ThingKind, GoodsId> = { grisina: 'jar', ciocolata: 'plate', turture: 'jug', creanga: 'nest', verde: 'nest', nuia: 'nest' };

/** Half of each place's width, in its size. */
const WIDE: Record<GoodsId, number> = { jar: 0.52, plate: 1, jug: 0.66, nest: 0.94 };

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
  /** The middle of a place's foot and its size, when the table has these places on it. */
  goods(ids: readonly GoodsId[], id: GoodsId): Spot;
  upright: boolean;
  /** So low that the bar lies close over the thing: the signs and the word go under it instead. */
  low: boolean;
}

/**
 * Where everything stands, from the board's box alone. Upright (a phone, a tablet), the friends stand in the meadow over
 * the thing; on its side, one at each end of it. The thing never reaches the friends' faces or the goods when it bends.
 */
export function layoutFor(w: number, h: number): Layout {
  const upright = h > w * 0.95;
  const cx = w / 2;
  const u = upright ? Math.min(w * 0.125, h * 0.066, 76) : Math.min(h * 0.125, w * 0.06, 76);
  const half = upright ? Math.min(w * 0.42, h * 0.27, 330) : Math.min(w * 0.5 - u * 4.4, h * 0.64, 340);
  const cy = upright ? Math.max(h * 0.43, 104 + u * 2.9 + half * 0.5) : h * (h < 420 ? 0.37 : 0.42);
  const back = upright ? Math.min(h * 0.78, cy + half * 0.74) : h * (h < 420 ? 0.68 : 0.7);
  const front = upright ? Math.min(h - 76, back + Math.max(54, h * 0.13)) : h * (h < 420 ? 0.93 : 0.9);
  const size = Math.min((front - back) * 0.8, half * 0.42, 112);
  const friends: [Spot, Spot] = upright
    ? [{ x: cx - Math.min(w * 0.29, half * 0.8), y: cy - half * 0.5 - u * 0.9, u }, { x: cx + Math.min(w * 0.29, half * 0.8), y: cy - half * 0.5 - u * 0.9, u }]
    : [{ x: cx - half - u * 2.2, y: back - u * 0.72, u }, { x: cx + half + u * 2.2, y: back - u * 0.72, u }];
  return {
    w, h, cx, cy, half, reach: Math.max(62, Math.min(125, half * 0.5)), back, front, friends, upright, low: !upright && h < 470,
    goods: (ids, id) => {
      const gap = 0.16;
      const sum = ids.reduce((n, q) => n + WIDE[q] * 2, 0) + gap * (ids.length - 1);
      const u = Math.min(size, (Math.min(w, half * 2.9) - 16) / sum);
      // (a low screen has the rule's sign over the table's middle: one or two places make room for it)
      let x = cx - (sum * u) / 2 - (!upright && h < 470 && ids.length < 3 ? half * 0.42 : 0);
      for (const q of ids) { if (q === id) { x += WIDE[q] * u; break; } x += (WIDE[q] * 2 + gap) * u; }
      return { x, y: back + (front - back) * 0.66, u };
    },
  };
}
