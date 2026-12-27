/** A swipe that plainly goes one way is known after so many pixels, on any screen; one between two ways after so many. */
const CLEAR = 12;
const SLANTED = 20;

/**
 * Whether a pull of `far` pixels is too short yet: a bee or a hive (`goes`) goes off with whatever it is swapped with, so
 * it is pulled half a cell's way (`unit`, its side in pixels), where a slip of the finger does not get.
 */
export const tooShort = (far: number, goes: boolean, unit: number): boolean => goes && far < unit / 2;

type Way = readonly [number, number];

/**
 * The way a finger that has gone (dx, dy) swaps its piece, or null while that is not known yet. A slanted swipe goes
 * the likelier way: the longer one, unless there is no neighbour that way and there is one the other (`free`).
 * `lifted`: the finger is up, and will say no more.
 */
export function swipeWay(dx: number, dy: number, lifted: boolean, free: (dx: number, dy: number) => boolean): Way | null {
  const far = Math.hypot(dx, dy);
  if (far < CLEAR) return null;
  const across: Way = [Math.sign(dx), 0];
  const along: Way = [0, Math.sign(dy)];
  const wide = Math.abs(dx) > Math.abs(dy);
  const first = wide ? across : along;
  const second = wide ? along : across;
  const slanted = Math.min(Math.abs(dx), Math.abs(dy)) > Math.max(Math.abs(dx), Math.abs(dy)) * 0.6;
  if (!slanted) return first;
  if (far < SLANTED && !lifted) return null;
  return !free(...first) && free(...second) ? second : first;
}
