import { TAU, clamp01 } from '../../kit/canvas';

/**
 * The Jet Car after it has run into something (the drive has ended: this is the picture only). It used to stop dead with
 * its nose on the barrier. Now the nose is pressed in, and the car is thrown back, off its wheels for a moment, and spins
 * out towards the side it was hit on; the cone it hit flies on down the road, and one wheel rolls away on its own and falls
 * over. All of it is over before the panel comes (`RESULT_DELAY_MS.lost`).
 */
export interface Spin {
  /** How far its nose is pressed in (0 to 1). */
  press: number;
  /** Cells back along the road, and across it. */
  back: number;
  across: number;
  turn: number;
  /** How high off the road it is (0 to 1): seen from above it is nearer, and its shadow further away. */
  lift: number;
}

/** Seconds its nose stays pressed. */
const HELD = 0.06;
const settle = (u: number, pace: number) => 1 - Math.exp(-u * pace);
/** Two hops, the second a small one. */
export const hops = (u: number, long: number): number => (u <= 0 ? 0 : u < long ? Math.sin((u / long) * Math.PI) : u < long * 1.55 ? 0.28 * Math.sin(((u - long) / (long * 0.55)) * Math.PI) : 0);

/** The car `t` seconds after it was hit on `side` (−1 its left, 1 its right). */
export function spin(t: number, side: -1 | 1, out: Spin): Spin {
  const u = Math.max(0, t - HELD);
  out.press = u ? Math.exp(-u / 0.05) : Math.sin(clamp01(t / HELD) * Math.PI * 0.5);
  out.back = 0.9 * settle(u, 6);
  out.across = -side * 0.3 * settle(u, 5);
  out.turn = side * 2.15 * settle(u, 4.2);
  out.lift = hops(u, 0.34);
  return out;
}

/** Something thrown off: cells on along the road, across it, its turn, how high it is, and how far it has fallen over (0 upright, 1 flat). */
export interface Loose { along: number; across: number; turn: number; lift: number; flat: number }

const CONE_UP = 0.4;
/** Seconds after the crash at which the cone comes down on the road: after its flight, and after one small hop more. */
export const CONE_DOWN = [CONE_UP, CONE_UP * 1.55] as const;
/** The cone, knocked on down the road and over to the free side. */
export function loseCone(t: number, side: -1 | 1, out: Loose): Loose {
  out.along = 2.3 * settle(t, 3.4);
  out.across = -side * 0.95 * settle(t, 3.4);
  out.turn = -side * TAU * 1.4 * settle(t, 3.4);
  out.lift = hops(t, CONE_UP);
  out.flat = 0;
  return out;
}

/** The wheel: it rolls back past the car, weaves, and falls over. */
export function loseWheel(t: number, side: -1 | 1, out: Loose): Loose {
  const u = Math.max(0, t - HELD);
  out.along = -2 * settle(u, 2.6);
  out.across = side * (0.12 + 0.1 * Math.sin(u * 9)) * clamp01(u * 5);
  out.turn = side * 0.35 * Math.cos(u * 9) * clamp01(u * 5);
  out.lift = hops(u, 0.22) * 0.5;
  // it tips over in the end, all at once
  const over = clamp01((u - 0.62) / 0.24);
  out.flat = over * over;
  return out;
}
