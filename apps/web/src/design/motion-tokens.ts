import { dur, ease } from '@poiana/tokens';

/** Durations in milliseconds (doc 08 §2.1). Generated from packages/tokens, so CSS and TS cannot drift. Motion wants seconds: use t(). */
export const DUR = dur;
export type Bezier = [number, number, number, number];
export const EASE: { out: Bezier; in: Bezier; inOut: Bezier; press: Bezier } = ease;

export interface Spring { type: 'spring'; stiffness: number; damping: number; mass: number }
const spring = (stiffness: number, damping: number, mass = 1): Spring => ({ type: 'spring', stiffness, damping, mass });
export const SPRING = {
  pop: spring(420, 30),
  snap: spring(600, 38),
  home: spring(320, 26),
  soft: spring(180, 24),
  scale: spring(60, 6),
  scaleReduced: spring(300, 35),
} as const;

export const SLOW_FACTOR = 1.6;

/** ms → seconds, scaled by the classroom speed factor (1 or 1.6). */
export const t = (ms: number, speed = 1): number => (ms * speed) / 1000;

/** The same spring, k times slower, same damping ratio. */
export const slowSpring = (s: Spring, k: number): Spring =>
  k === 1 ? s : { ...s, stiffness: s.stiffness / (k * k), damping: s.damping / k };
