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

/** A bead's attribute that `layers` levels follow on its own: its shape or its colour. */
export type Attr = 'shape' | 'color';
const keyOf = (t: string, attr?: Attr): string => {
  if (!attr) return t;
  const k = parseToken(t);
  return k.kind === 'bead' ? k[attr] : t;
};

/**
 * The smallest period consistent with the visible tokens (games plan §2.C, „Lint”): every two visible positions
 * that are a multiple of it apart hold the same token. Null when no period below the cord's length is consistent.
 * With `attr` (rule `layers`, D-120) only the beads' shapes, or only their colours, are compared.
 */
export function inferPeriod(c: ModConfig, attr?: Attr): number | null {
  const vis = visiblePositions(c);
  for (let p = 1; p < c.sequence.length; p++) {
    const seen = new Map<number, string>();
    let ok = true;
    for (const i of vis) {
      const t = keyOf(c.sequence[i]!, attr);
      const was = seen.get(i % p);
      if (was !== undefined && was !== t) { ok = false; break; }
      seen.set(i % p, t);
    }
    if (ok) return p;
  }
  return null;
}

/** The repeating unit of a `repeat` level (the smallest consistent period), or null for the other rules. */
export const unitLength = (c: ModConfig): number | null => (c.rule === 'repeat' ? inferPeriod(c) : null);

/** The place that mirrors `at` on a `mirror` cord: as far from the other end (the centre bead mirrors itself). */
export const mirrorOf = (c: ModConfig, at: number): number => c.sequence.length - 1 - at;

/**
 * The pattern's help, drawn by the Scene when `state.unit` is on (D-120): the repeating unit (`repeat`), the mirror
 * line through the cord's middle (`mirror`), or two frames, one over the shapes' unit and one over the colours'
 * (`layers`). Null for `given` levels and when the visible beads show no rhythm.
 */
export type Help = { kind: 'repeat'; length: number } | { kind: 'mirror' } | { kind: 'layers'; shape: number; color: number };
export function helpOf(c: ModConfig): Help | null {
  if (c.rule === 'mirror') return { kind: 'mirror' };
  if (c.rule === 'layers') {
    const shape = inferPeriod(c, 'shape');
    const color = inferPeriod(c, 'color');
    return shape === null || color === null ? null : { kind: 'layers', shape, color };
  }
  const length = unitLength(c);
  return length === null ? null : { kind: 'repeat', length };
}
/** The line Martinel says when the help is drawn after a tied cord (`unitHint: after`). */
export const HELP_VOICE: Record<Help['kind'], string> = { repeat: 'mod.unit', mirror: 'mod.mirror', layers: 'mod.layers' };
