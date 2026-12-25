import { clamp01 } from '../../kit/canvas';

/**
 * The snake after it has bumped its head (the run has ended: this is the picture only). It used to stand like a stick
 * against the wall. Now its head is pressed flat and thrown back, and the bump runs down its body like a push down a
 * spring: it crumples into a zigzag, piece after piece, wobbles and straightens out again, before the panel comes
 * (`RESULT_DELAY_MS.lost`).
 */

/** Seconds the head stays pressed against what it hit, and what the push takes from one piece to the next. */
const HELD = 0.07;
const NEXT = 0.026;

/** How far the head is on from where it stood, in cells: into the wall a little (over 0), then back (under 0). */
export function recoil(t: number): number {
  if (t < HELD) return 0.16 * Math.sin(clamp01(t / HELD) * Math.PI * 0.5);
  const u = t - HELD;
  return 0.16 * Math.exp(-u * 30) - 0.34 * (1 - Math.exp(-u * 7) * Math.cos(u * 15)) * clamp01(u / 0.05);
}

/** How far piece `i` (1 is the one behind the head) stands out to its side, in cells; every second one to the other side. */
export function crumple(t: number, i: number): number {
  const u = t - HELD * 0.6 - i * NEXT;
  if (u <= 0) return 0;
  return (i % 2 ? 1 : -1) * 0.36 * Math.min(1, u / 0.05) * Math.exp(-u * 5) * Math.cos(u * 15);
}

/** How its head shakes itself: a turn, in radians. */
export function dazed(t: number): number {
  const u = t - HELD - 0.1;
  return u <= 0 ? 0 : 0.42 * Math.sin(u * 21) * Math.exp(-u * 3.6);
}
