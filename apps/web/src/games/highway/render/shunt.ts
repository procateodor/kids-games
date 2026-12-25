import { clamp01 } from '../../kit/canvas';

/**
 * Two cars that have met (the drive has ended: this is the picture only). They used to stand still where they touched. Now
 * the player's nose is pressed in and his car hops back and swings round; the other is shoved on, rocks and puts its
 * warning lights on. Changing lanes into a car beside throws both apart instead. All of it is over before the panel comes
 * (`RESULT_DELAY_MS.lost`).
 */
export interface Shunt {
  /** How far a nose is pressed in (0 to 1). */
  press: number;
  /** Cells on along the road (under 0: back) and across it. */
  along: number;
  across: number;
  turn: number;
  /** How high off the road (0 to 1). */
  lift: number;
}

/** Seconds the two stay pressed together. */
const HELD = 0.06;
const settle = (u: number, pace: number) => 1 - Math.exp(-u * pace);
const hops = (u: number, long: number) => (u <= 0 ? 0 : u < long ? Math.sin((u / long) * Math.PI) : u < long * 1.55 ? 0.28 * Math.sin(((u - long) / (long * 0.55)) * Math.PI) : 0);

/** The player's car `t` seconds on; the other is to its `side` (−1 left, 1 right), and `beside` it or ahead of it. */
export function thrown(t: number, side: -1 | 1, beside: boolean, out: Shunt): Shunt {
  const u = Math.max(0, t - HELD);
  out.press = beside ? 0 : u ? Math.exp(-u / 0.05) : Math.sin(clamp01(t / HELD) * Math.PI * 0.5);
  out.along = -(beside ? 0.25 : 0.7) * settle(u, 6);
  out.across = -side * (beside ? 0.42 : 0.14) * settle(u, 6);
  out.turn = side * (beside ? -0.6 : 0.95) * settle(u, 4.4);
  out.lift = hops(u, 0.3) * (beside ? 0.7 : 1);
  return out;
}

/** The other car: shoved on along the road by up to `room` cells, or aside. */
export function shoved(t: number, side: -1 | 1, beside: boolean, room: number, out: Shunt): Shunt {
  const u = Math.max(0, t - HELD * 0.5);
  const rock = Math.sin(u * 19) * Math.exp(-u * 4.5);
  out.press = 0;
  out.along = beside ? 0 : Math.min(room, 0.8) * settle(u, 5);
  out.across = beside ? side * 0.2 * settle(u, 7) : 0;
  out.turn = side * (beside ? 0.08 : 0.13) * settle(u, 6) + rock * 0.09;
  out.lift = hops(u, 0.22) * 0.45;
  return out;
}

/** Seconds after the crash at which the other driver sounds his horn: twice, short. */
export const HORN = [0.42, 0.6] as const;
