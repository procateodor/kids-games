/** A finger on the pond at one moment: where on the page (CSS pixels), when (ms), and the angle it aimed at. */
export interface Aimed { x: number; y: number; at: number; aim: number }

/** How far a finger rolls as it lifts, at most, and how long that takes. */
const ROLL_PX = 12;
const ROLL_MS = 80;

/**
 * The aim to blow at when a finger lifts at (`x`, `y`): a finger rolls as it leaves the glass, a few pixels, and with
 * them a degree or two, which is enough to miss the place the line showed (the clumsy player of the tests, a degree and
 * a half off, needs three times the bubbles of one who is not). So it is what it aimed at just before; null (as it
 * stands) for a tap, and for a finger that was still on its way.
 */
export function aimBeforeLift(trail: readonly Aimed[], x: number, y: number, at: number): number | null {
  const before = trail.findLast((p) => at - p.at >= ROLL_MS);
  return before && Math.hypot(x - before.x, y - before.y) <= ROLL_PX ? before.aim : null;
}
