import type { ModConfig } from '../schema';

export const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'drop'] as const;
export const COLORS = ['red', 'white', 'yellow', 'blue', 'green', 'violet'] as const;
/** The story pictures the engine can draw (view/pictures.tsx). */
export const PICTURES = ['egg', 'chick', 'hen', 'seed', 'sprout', 'tree', 'apples'] as const;
export type Shape = (typeof SHAPES)[number];
export type Color = (typeof COLORS)[number];
export type PictureName = (typeof PICTURES)[number];

export type Parsed =
  | { kind: 'bead'; shape: Shape; color: Color }
  | { kind: 'pic'; name: string }
  | { kind: 'act'; act: 'clap' | 'stomp' };

/** A token as the schema accepts it, split into its parts. */
export function parseToken(t: string): Parsed {
  if (t.startsWith('pic-')) return { kind: 'pic', name: t.slice(4) };
  if (t.startsWith('act-')) return { kind: 'act', act: t.slice(4) as 'clap' | 'stomp' };
  const [shape, color] = t.split('-') as [Shape, Color];
  return { kind: 'bead', shape, color };
}

/** Positions the child changes: the hidden ones and the decoys, in cord order. */
export const answerPositions = (c: ModConfig): number[] =>
  [...new Set([...c.hidden, ...c.decoys.map((d) => d.at)])].sort((a, b) => a - b);

/** Positions shown right from the start. */
export const visiblePositions = (c: ModConfig): number[] => {
  const a = new Set(answerPositions(c));
  return c.sequence.map((_, i) => i).filter((i) => !a.has(i));
};

/**
 * The smallest period consistent with the visible tokens (games plan §2.C, „Lint”): every two visible positions
 * that are a multiple of it apart hold the same token. Null when no period below the cord's length is consistent.
 */
export function inferPeriod(c: ModConfig): number | null {
  const vis = visiblePositions(c);
  for (let p = 1; p < c.sequence.length; p++) {
    const seen = new Map<number, string>();
    let ok = true;
    for (const i of vis) {
      const t = c.sequence[i]!;
      const was = seen.get(i % p);
      if (was !== undefined && was !== t) { ok = false; break; }
      seen.set(i % p, t);
    }
    if (ok) return p;
  }
  return null;
}

/** The repeating unit of a `repeat` level (the smallest consistent period), or null for `given`. */
export const unitLength = (c: ModConfig): number | null => (c.rule === 'repeat' ? inferPeriod(c) : null);
