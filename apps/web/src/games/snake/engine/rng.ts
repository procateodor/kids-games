/**
 * Seeded randomness (mulberry32). The state is a plain 32-bit number kept in the game state, so a run is reproducible
 * from its seed and its inputs, and the whole state serialises.
 */

export interface HasRng { rng: number }

/** A float in [0, 1); advances `s.rng`. */
export function rand(s: HasRng): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let r = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
}

/** An integer in [0, n). */
export const randInt = (s: HasRng, n: number): number => Math.floor(rand(s) * n);

/** A stable 32-bit hash of a string (FNV-1a): seeds from level ids. */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
