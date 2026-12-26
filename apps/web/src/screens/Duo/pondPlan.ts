import { LAST_ROUND, ROUNDS, LILIES, SIDES, across, total, windOf, type Match, type Side, type Way } from './match';

/*
 * Where everything stands on the pond, for a pond of any size: the bank the two set off from, the lilies they hop on
 * and the bank with the picnic. A pond taller than wide is crossed upwards, a wide one from left to right. Numbers
 * only, in px, so they can be checked for every screen.
 */

export interface Spot { x: number; y: number; /** How large a thing is drawn there: farther up a tall pond is farther away. */ scale: number }

export interface PondPlan {
  tall: boolean;
  /** How large a friend is drawn on the near bank, and how wide a lily's leaf. */
  friend: number;
  leaf: number;
  /** Where the near bank ends and the far one begins, along the way across. */
  near: number;
  far: number;
  /** Each player's stops: the near bank, every lily in turn, then the far bank. In a bridge both have the same lilies. */
  stops: Readonly<Record<Side, readonly Spot[]>>;
}

const clamp = (v: number, least: number, most: number) => Math.max(least, Math.min(most, v));

/** A leaf is this much lower than wide: the pond is seen from the bank. */
export const LEAF_FLAT = 0.46;

/** `n` places at the same distance from one another along a winding way, `t` running from 0 to 1. */
function evenly(n: number, at: (t: number) => readonly [number, number]): Array<readonly [number, number]> {
  const fine = 240;
  const points = Array.from({ length: fine + 1 }, (_, i) => at(i / fine));
  const sums = [0];
  for (let i = 1; i <= fine; i++) sums.push(sums[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  const length = sums[fine]!;
  let i = 1;
  return Array.from({ length: n }, (_, k) => {
    const want = (length * (k + 0.5)) / n;
    while (i < fine && sums[i]! < want) i++;
    const share = (want - sums[i - 1]!) / (sums[i]! - sums[i - 1]! || 1);
    const [a, b] = [points[i - 1]!, points[i]!];
    return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share] as const;
  });
}

/** The pond of a match: `lilies` a lane long in a race, or the bridge's whole length. `top`: what the page's own keys take of it. */
export function planPond(way: Way, lilies: number, w: number, h: number, top = 0): PondPlan {
  const tall = h > w;
  const [long, broad] = tall ? [h, w] : [w, h - top];
  const race = way === 'race';
  const friend = Math.round(clamp(Math.min(broad * (race ? 0.27 : 0.3), long * (tall ? 0.17 : 0.13)), 48, 148));
  const near = Math.round(friend * (tall ? 0.62 : 0.95));
  // (a friend on the last lily stands with the ears over the far bank, clear of the page's keys)
  const far = Math.round(long - (tall ? top + friend * 1.05 : friend * 1.3));
  const water = far - near;
  // (on the bank of a wide pond a child's own character has room for the widest ears there are)
  const ashore = tall ? near * 0.42 : friend * 0.5;
  const scaleAt = (along: number) => (tall ? 1 - 0.2 * clamp((along - near) / water, 0, 1) : 1);
  /** A place `along` the way and `off` to its side, both in px, as x and y. */
  const spot = (along: number, off: number): Spot => ({ x: Math.round(tall ? off : along), y: Math.round(tall ? h - along : top + off), scale: scaleAt(along) });

  const step = water / lilies;
  if (race) {
    // two lanes, side by side on a tall pond, one under the other on a wide one; the lilies lie to the left and the
    // right of the lane by turns, which leaves each hop room
    // (on a wide pond both keep about its middle, however much water there is over and under them)
    const middle = (friend * 1.02 + broad - friend * 0.3) / 2;
    const apart = clamp(broad * 0.2, friend * 0.56, friend * 1.15);
    const lanes = tall ? [broad * 0.27, broad * 0.73] : [middle - apart, middle + apart];
    const aside = tall ? Math.min(broad * 0.075, step * 1.1) : Math.min(friend * 0.16, step * 0.4);
    const leaf = Math.round(clamp(Math.min(Math.hypot(step, aside * 2) * (tall ? 1.05 : 0.92), friend * 0.72), 16, 76));
    const lane = (c: number): Spot[] => [
      spot(ashore, c),
      ...Array.from({ length: lilies }, (_, i) => spot(near + step * (i + 0.5), c + (i % 2 ? aside : -aside))),
      spot(far + (long - far) * (tall ? 0.16 : 0.42), c),
    ];
    return { tall, friend, leaf, near, far, stops: { left: lane(lanes[0]!), right: lane(lanes[1]!) } };
  }
  // one way for both, winding from side to side
  const middle = tall ? broad / 2 : (friend * 0.9 + broad - friend * 0.3) / 2;
  const swing = tall ? broad * 0.29 : Math.max(8, (broad - friend * 1.2) / 2 - 6);
  const bends = tall ? 1.5 : 2;
  const way1 = evenly(lilies, (t) => [near + water * (0.03 + 0.94 * t), middle + swing * Math.sin(t * bends * Math.PI * 2 + (tall ? 0.5 : 0))]);
  const gap = way1.slice(1).reduce((least, p, i) => Math.min(least, Math.hypot(p[0] - way1[i]![0], p[1] - way1[i]![1])), Infinity);
  const leaf = Math.round(clamp(Math.min(gap * 1.02, friend * 0.72), 16, 76));
  const bridge = way1.map(([along, off]) => spot(along, off));
  const bank = (side: Side): Spot => (tall ? spot(ashore, broad * (side === 'left' ? 0.34 : 0.66)) : spot(ashore, side === 'left' ? middle - friend * 0.22 : middle + friend * 0.62));
  const picnic = (side: Side): Spot => {
    const along = far + (long - far) * (tall ? 0.16 : 0.42);
    return spot(along, tall ? broad * (side === 'left' ? 0.36 : 0.64) : side === 'left' ? middle - friend * 0.22 : middle + friend * 0.62);
  };
  return { tall, friend, leaf, near, far, stops: { left: [bank('left'), ...bridge, picnic('left')], right: [bank('right'), ...bridge, picnic('right')] } };
}

/** Where a friend stands who has `lilies` behind them: on the last of them, on the near bank with none, never past the far bank. */
export const stopAt = (plan: PondPlan, side: Side, lilies: number): Spot => {
  const stops = plan.stops[side];
  return stops[clamp(lilies, 0, stops.length - 1)]!;
};

/* ---------- how a match stands on it ---------- */

/** Who laid a lily of the bridge; `friend`: the one who swims up at the end with those that are missing. */
export type LaidBy = Side | 'friend';

export interface Standing {
  /** The lilies behind each friend; more than there are stands for the picnic. */
  at: Readonly<Record<Side, number>>;
  /** A bridge's lilies, in the order they were laid; none in a race. */
  laid: readonly LaidBy[];
}
/** Before the match: both on the bank. */
export const ASHORE: Standing = { at: { left: 0, right: 0 }, laid: [] };

/** How long the lanes, or the bridge, of a match are: a lane has room for the best three turns there are, for what was given and for the wind's one. */
export const lengthOf = (m: Match): number => (m.way === 'together' ? m.bridge : ROUNDS * LILIES + Math.max(m.given.left, m.given.right) + 1);

/**
 * Where the two friends stand after the turns played. In a race each is as far along their own lane as they have
 * lilies. On a bridge the one who played last stands on its newest lily and the other a little behind; once it is
 * whole, both are across. `blown`: the wind before the last round has already carried them on.
 */
export function standing(m: Match, blown = true): Standing {
  if (m.way === 'race') {
    const wind = blown ? { left: 0, right: 0 } : windOf(m);
    return { at: { left: total(m, 'left') - wind.left, right: total(m, 'right') - wind.right }, laid: [] };
  }
  const all: LaidBy[] = [...SIDES.flatMap((side) => Array<Side>(m.given[side]).fill(side)), ...m.turns.flatMap((t) => Array<Side>(t.lilies).fill(t.side))];
  const laid = all.slice(0, m.bridge);
  if (all.length >= m.bridge) return { at: { left: m.bridge + 1, right: m.bridge + 1 }, laid };
  const front = m.turns.at(-1)?.side ?? laid.at(-1) as Side | undefined;
  if (!front) return ASHORE;
  return { at: { [front]: laid.length, [across(front)]: Math.max(0, laid.length - 2) } as Record<Side, number>, laid };
}

/** The wind blows in the hand-over before the last round of a race. */
export const isWindy = (m: Match): boolean => m.way === 'race' && m.turns.length === LAST_ROUND;

/** From one lily to the next takes this long; a long way goes quicker, so nobody waits for it. */
export const HOP_MS = 250;
export const hopMs = (hops: number): number => Math.min(HOP_MS, 1500 / Math.max(1, hops));

export interface Leap { x: number; y: number; sx: number; sy: number; /** When, from 0 to 1. */ at: number; /** On the way down. */ falls: boolean }
/**
 * A friend's way from one stop to another, hop by hop: down on the lily and gathered, up and stretched half way, down
 * again. The moments of a movement the browser plays by itself.
 */
export function leaps(stops: readonly Spot[], from: number, to: number, lift: number): Leap[] {
  const step = Math.sign(to - from);
  const n = Math.abs(to - from);
  const out: Leap[] = [];
  for (let i = 0; i < n; i++) {
    const a = stops[from + step * i]!;
    const b = stops[from + step * (i + 1)]!;
    const [s, e] = [a.scale, b.scale];
    out.push({ x: a.x, y: a.y, sx: s * 1.07, sy: s * 0.9, at: i / n, falls: false });
    out.push({ x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - lift, sx: ((s + e) / 2) * 0.95, sy: ((s + e) / 2) * 1.06, at: (i + 0.5) / n, falls: true });
  }
  const end = stops[to]!;
  if (n) out.push({ x: end.x, y: end.y, sx: end.scale, sy: end.scale, at: 1, falls: false });
  return out;
}

/* ---------- its shores ---------- */

/** A soft shoreline of small waves along a side, `length` long. */
export const waves = (length: number, down: boolean) => {
  const n = Math.max(2, Math.round(length / 58));
  const l = length / n;
  return Array.from({ length: n }, (_, i) => { const a = i % 2 ? 11 : -11; return down ? `q${a} ${(l / 2).toFixed(1)} 0 ${l.toFixed(1)}` : `q${(l / 2).toFixed(1)} ${a} ${l.toFixed(1)} 0`; }).join('');
};
/** Numbers that look like chance and are the same every time. */
export const speck = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
