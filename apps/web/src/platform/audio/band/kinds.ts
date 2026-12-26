/**
 * How much a thing matters says how loud it is, and what gives way when two things meet: written once here, so 27 games agree.
 * `from`..`to` is the loudness of the whole cue, in LUFS of its strongest 200 ms through a phone's loudspeaker, at the app's
 * ordinary effects volume (0.8); a cue's `strong` (0..1) moves it from one to the other. `rank`: the higher goes first.
 */
export const KINDS = {
  /** Goes on by itself, or while a finger holds: an engine, a spray, a car gone by. */
  hum: { rank: 0, from: -50, to: -42 },
  /** The child's own small act: take, put, turn a card, change lane, jump. Mostly a thing, no note. */
  touch: { rank: 1, from: -42, to: -36 },
  /** Refused, missed, run out, let go, undone. */
  soft: { rank: 2, from: -41, to: -35 },
  /** Picked up, caught, right, popped. */
  gain: { rank: 3, from: -36, to: -31 },
  /** A power, gold, a goal, a floor, a friend's help. One at a time. */
  event: { rank: 4, from: -31, to: -27 },
  /** Look out! */
  call: { rank: 5, from: -34, to: -29 },
  /** A knock that costs something, a crash, a stumble. */
  bump: { rank: 6, from: -34, to: -29 },
  /** The run has ended without a win. The rest is softer meanwhile. */
  over: { rank: 7, from: -32, to: -28 },
  /** A level won, a record. Nothing is louder, and the rest is softer meanwhile. */
  big: { rank: 8, from: -27, to: -23 },
} as const;
export type Kind = keyof typeof KINDS;

/** Of a phrase (an event, or bigger) only one is heard at a time. */
export const phrase = (k?: Kind): boolean => k === 'event' || k === 'over' || k === 'big';

/**
 * The n-th in a row (from 1), as a step on the five notes: up from C5 to G6, then round and round on top. It never climbs out
 * of what is pleasant, however long the row.
 */
export const rung = (n: number): number => { const i = Math.max(1, Math.round(n) || 1); return i <= 9 ? i - 1 : [7, 8, 5, 8][(i - 10) % 4]!; };
