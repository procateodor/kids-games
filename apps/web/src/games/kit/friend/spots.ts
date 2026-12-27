import type { Point } from './types';

/** The middle of a thing on a board of keys, from the corner of the board's box, or null where it is not there (D-275). `r`: half its shorter side; `w`, `h`: its size, where it is clearly longer one way. */
export function spotOf(box: HTMLElement, what: string | Element | null | undefined): Point | null {
  const el = typeof what === 'string' ? box.querySelector(what) : what;
  if (!el) return null;
  const a = el.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (!a.width) return null;
  const at = { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, r: Math.min(a.width, a.height) / 2 };
  return Math.max(a.width / a.height, a.height / a.width) > 1.3 ? { ...at, w: a.width, h: a.height } : at;
}

/** Those that are there, or null where none is. */
export function spotsOf(...at: Array<Point | null>): Point[] | null {
  const there = at.filter((p) => p !== null);
  return there.length ? there : null;
}
