/**
 * What holds the pieces. At the picnic a jar, a plate and a basket; by the tents the fire itself; in the garden a bowl
 * and a crate; in the snow an ice lantern and a mug; the nest; by night a lamp for the light sticks; in the workshop a board and a
 * mosaic; and at the feast a pot and a cake.
 */
export type GoodsId = 'jar' | 'plate' | 'basket' | 'fire' | 'bowl' | 'crate' | 'lantern' | 'mug' | 'nest' | 'lamp' | 'slate' | 'mosaic' | 'pot' | 'cake';

/** Half of each place's width, in its size. */
export const WIDE: Record<GoodsId, number> = { jar: 0.56, plate: 1, basket: 0.96, fire: 1.12, bowl: 0.9, crate: 1.02, lantern: 0.84, mug: 0.66, nest: 0.94, lamp: 0.8, slate: 0.96, mosaic: 1, pot: 0.92, cake: 0.96 };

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
  /** Where `n` things lie to be chosen from: each one's middle and half its length. */
  offers(n: number): { x: number; y: number; half: number }[];
  upright: boolean;
  /** So low that the bar lies close over the thing. */
  low: boolean;
}

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

/**
 * Where everything stands, from the board's box alone (the bar is above it: y 0 is just under it). Upright (a phone, a
 * tablet), from the top down: the friends at
 * the two sides with room for the break's word between them, the thing, and a deep table with what is ready so far;
 * what height is left is shared among them. On its side a friend stands at each end of the thing. The thing never
 * reaches the friends' faces or hides the goods when it bends.
 */
export function layoutFor(w: number, h: number): Layout {
  const upright = h > w * 0.95;
  const low = !upright && h < 470;
  // (on a low screen the one key has the right-hand corner: the picture makes room for it)
  const cx = w / 2 - (low ? 30 : 0);
  const u = upright ? Math.min(w * 0.13, h * 0.07, 84) : Math.min(h * 0.125, w * 0.06, 78);
  const half = upright ? Math.min(w * 0.43, h * 0.27, 340) : Math.min(cx - u * 4.2, h * 0.62, 350);
  let friendY = 0; let cy = 0; let back = 0; let front = 0;
  if (upright) {
    const top = clamp(h * 0.02, 4, 26);
    const deep = clamp(h * 0.32, 96, 360);
    const spare = Math.max(0, h - 92 - (top + u * 3 + half * 0.9 + deep));
    friendY = top + u * 2 + spare * 0.22;
    cy = friendY + u + half * 0.46 + spare * 0.14;
    back = cy + half * 0.42 + spare * 0.08;
    front = Math.min(h - 84, back + deep + spare * 0.5);
  } else {
    cy = h * (low ? 0.47 : 0.45);
    back = h * (low ? 0.75 : 0.68);
    front = h * (low ? 0.97 : 0.92);
    friendY = back - u * 0.72;
  }
  const deep = front - back;
  const out = upright ? Math.min(w / 2 - u * 1.12, half * 1.12) : half + u * 2.1;
  const friends: [Spot, Spot] = [{ x: cx - out, y: friendY, u }, { x: cx + out, y: friendY, u }];
  const wide = Math.min(w - 16, half * 2.7);
  const GAP = 0.14;
  const across = (ids: readonly GoodsId[]) => ids.reduce((n, q) => n + WIDE[q] * 2, 0) + GAP * (ids.length - 1);
  return {
    w, h, cx, cy, half, reach: clamp(half * 0.5, 62, 125), back, front, friends, upright, low,
    offers: (n) => { const h = half * (n > 2 ? 0.295 : 0.4); const step = half * (n > 2 ? 0.75 : 1.02); return Array.from({ length: n }, (_, i) => ({ x: cx + (i - (n - 1) / 2) * step, y: cy + (low ? 8 : 0), half: h })); },
    goods: (ids, id) => {
      // one row; or, where the table is deep and there is much on it, two
      const most = Math.min(half * 0.66, low ? 66 : 136);
      const one = Math.min(most, wide / across(ids), deep * 0.74);
      const cut = Math.ceil(ids.length / 2);
      const two = ids.length > 2 && upright ? Math.min(most, wide / Math.max(across(ids.slice(0, cut)), across(ids.slice(cut))), deep * 0.42) : 0;
      const u = Math.max(one, two);
      const first = two > one ? ids.indexOf(id) < cut : true;
      const row = two > one ? (first ? ids.slice(0, cut) : ids.slice(cut)) : ids;
      let x = cx - (across(row) * u) / 2;
      for (const q of row) { if (q === id) { x += WIDE[q] * u; break; } x += (WIDE[q] * 2 + GAP) * u; }
      return { x, y: two > one ? back + deep * (first ? 0.44 : 0.93) : back + deep * (upright ? 0.62 : 0.76), u };
    },
  };
}
