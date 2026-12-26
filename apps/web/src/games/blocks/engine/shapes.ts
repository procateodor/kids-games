import type { Family, Shape, Tier } from './types';

/**
 * The patches there are (D-164). A patch is never turned, so each way a shape can lie is a patch of its own. They are
 * the plain shapes of one to five squares that this kind of puzzle has always been played with, and two larger blocks;
 * each family plants its own seedling (its colour on the plot).
 */

const KIND: Record<Family, number> = { dot: 1, line: 2, corner: 3, square: 4, tee: 5, step: 6, block: 7, can: 0 };

/** [id, family, tier, the shape's rows: `X` a cell of it, `.` none]. */
const DRAWN: ReadonlyArray<readonly [string, Family, Tier, readonly string[]]> = [
  ['dot', 'dot', 'tiny', ['X']],
  ['line-2-h', 'line', 'tiny', ['XX']],
  ['line-2-v', 'line', 'tiny', ['X', 'X']],

  ['line-3-h', 'line', 'small', ['XXX']],
  ['line-3-v', 'line', 'small', ['X', 'X', 'X']],
  ['corner-3-a', 'corner', 'small', ['XX', 'X.']],
  ['corner-3-b', 'corner', 'small', ['XX', '.X']],
  ['corner-3-c', 'corner', 'small', ['X.', 'XX']],
  ['corner-3-d', 'corner', 'small', ['.X', 'XX']],
  ['square-2', 'square', 'small', ['XX', 'XX']],

  ['line-4-h', 'line', 'mid', ['XXXX']],
  ['line-4-v', 'line', 'mid', ['X', 'X', 'X', 'X']],
  ['corner-4-a', 'corner', 'mid', ['X.', 'X.', 'XX']],
  ['corner-4-b', 'corner', 'mid', ['.X', '.X', 'XX']],
  ['corner-4-c', 'corner', 'mid', ['XX', 'X.', 'X.']],
  ['corner-4-d', 'corner', 'mid', ['XX', '.X', '.X']],
  ['corner-4-e', 'corner', 'mid', ['XXX', 'X..']],
  ['corner-4-f', 'corner', 'mid', ['XXX', '..X']],
  ['corner-4-g', 'corner', 'mid', ['X..', 'XXX']],
  ['corner-4-h', 'corner', 'mid', ['..X', 'XXX']],
  ['tee-a', 'tee', 'mid', ['XXX', '.X.']],
  ['tee-b', 'tee', 'mid', ['.X.', 'XXX']],
  ['tee-c', 'tee', 'mid', ['X.', 'XX', 'X.']],
  ['tee-d', 'tee', 'mid', ['.X', 'XX', '.X']],
  ['step-a', 'step', 'mid', ['XX.', '.XX']],
  ['step-b', 'step', 'mid', ['.XX', 'XX.']],
  ['step-c', 'step', 'mid', ['X.', 'XX', '.X']],
  ['step-d', 'step', 'mid', ['.X', 'XX', 'X.']],

  ['line-5-h', 'line', 'big', ['XXXXX']],
  ['line-5-v', 'line', 'big', ['X', 'X', 'X', 'X', 'X']],
  ['corner-5-a', 'corner', 'big', ['XXX', 'X..', 'X..']],
  ['corner-5-b', 'corner', 'big', ['XXX', '..X', '..X']],
  ['corner-5-c', 'corner', 'big', ['X..', 'X..', 'XXX']],
  ['corner-5-d', 'corner', 'big', ['..X', '..X', 'XXX']],
  ['block-6-h', 'block', 'big', ['XXX', 'XXX']],
  ['block-6-v', 'block', 'big', ['XX', 'XX', 'XX']],
  ['block-9', 'block', 'big', ['XXX', 'XXX', 'XXX']],
];

export const SHAPES: readonly Shape[] = DRAWN.map(([id, family, tier, lines], index) => {
  const cells: Array<readonly [number, number]> = [];
  const rows = lines.map((line, y) => {
    let bits = 0;
    for (let x = 0; x < line.length; x++) if (line[x] === 'X') { bits |= 1 << x; cells.push([x, y]); }
    return bits;
  });
  return { index, id, family, tier, kind: KIND[family], w: lines[0]!.length, h: lines.length, size: cells.length, cells, rows };
});

/**
 * The watering can: carried and set down as a patch is, on any nine cells of the plot, taken or not. It covers no cell
 * by itself (its rows have no bits, so it fits everywhere); what stands under it is what it frees (game.ts `place`).
 * It is no patch of the dealer's: it is not in `SHAPES`, and no tier has it.
 */
export const CAN = SHAPES.length;
export const CAN_SHAPE: Shape = {
  index: CAN, id: 'can', family: 'can', tier: 'big', kind: 0, w: 3, h: 3, size: 9, rows: [0, 0, 0],
  cells: [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => [x, y] as const)),
};
/** A patch's shape by the number the tray holds. */
export const shapeAt = (index: number): Shape => (index === CAN ? CAN_SHAPE : SHAPES[index]!);

export const shapeById = (id: string): Shape => {
  const found = SHAPES.find((s) => s.id === id);
  if (!found) throw new Error(`Patches: unknown shape "${id}"`);
  return found;
};

/** The one-cell patch: it fits wherever any ground is free, so the dealer can always fall back on it. */
export const DOT = shapeById('dot').index;

/**
 * Each tier's patches by family: the dealer picks a tier, then a family, then one of the family's patches, so a family
 * with many ways of lying (the corners) is not dealt more often than one with few (the squares).
 */
export const BY_TIER: Record<Tier, ReadonlyArray<readonly number[]>> = (() => {
  const out: Record<Tier, number[][]> = { tiny: [], small: [], mid: [], big: [] };
  const seen: Record<string, number[]> = {};
  for (const s of SHAPES) {
    const key = `${s.tier}/${s.family}`;
    if (!seen[key]) { seen[key] = []; out[s.tier].push(seen[key]); }
    seen[key].push(s.index);
  }
  return out;
})();
