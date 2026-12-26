import { rand, randInt, type HasRng } from '../../kit/rng';

/**
 * Endless walls, built from the run's seed: each one mirrored about the field's middle, one of a few shapes, with
 * more rows, more tough blocks and a few stones as the waves go. A stone never stands next to another (not even
 * cornerwise), so no block is ever shut in; every wall holds a few gifts and a golden block or two.
 */
const HALF = 5;
type Shape = (r: number, c: number, rows: number) => boolean;
const SHAPES: readonly Shape[] = [
  () => true,
  (r, c) => (r + c) % 2 === 0,
  (r, c) => c >= HALF - 1 - r,
  (_r, c) => c % 2 === 0,
  (r, c, rows) => Math.abs(r - (rows - 1) / 2) + (HALF - 1 - c) <= Math.max(2, rows / 2),
  (r, c, rows) => r === 0 || r === rows - 1 || c === 0 || c === HALF - 1,
  (r) => r % 2 === 0,
  (r, c) => c !== 2 || r % 3 === 0,
];

/** The third wall is a feast, and every fifth after it (D-254, D-258: the first was the fifth, some four minutes on, which few small children saw): a golden picture, with no stone and nothing tough in it, and a comet at its heart. */
const FEASTS: ReadonlyArray<readonly string[]> = [
  ['.ee..', 'e*?e.', 'e***e', 'e**C*', '.e***', '..e**', '...e*'],
  ['...*c', '..*c?', '.*cc*', '*ccC*', '.*cc*', '..*cc', '...*c'],
  ['b*b*b', '*b?b*', 'b*C*b', '*b*b*', 'b*b*b'],
];
export const isFeast = (wave: number): boolean => wave % 5 === 3;
const mirrored = (row: string): string => row + [...row].reverse().join('');

export function waveLayout(s: HasRng, wave: number): string[] {
  if (isFeast(wave)) return FEASTS[Math.floor(wave / 5) % FEASTS.length]!.map(mirrored);
  const rows = Math.min(8, 3 + Math.floor(wave / 2));
  const shape = SHAPES[wave === 1 ? 0 : randInt(s, SHAPES.length)]!;
  const tough = Math.min(0.3, 0.04 * (wave - 1));
  const stone = wave < 3 ? 0 : Math.min(0.07, 0.015 * (wave - 2));
  const grid: string[][] = [];
  const turn = randInt(s, 6);
  for (let r = 0; r < rows; r++) {
    const row: string[] = [];
    for (let c = 0; c < HALF; c++) {
      let sign = '.';
      if (shape(r, c, rows)) {
        sign = 'abcdef'[(r + turn) % 6]!;
        const roll = rand(s);
        const stoneNear = (row[c - 1] === 'S') || (r > 0 && [c - 1, c, c + 1].some((k) => grid[r - 1]![k] === 'S'));
        // (the middle column is mirrored on to its neighbour, so a stone there would stand beside its twin)
        if (roll < stone && r > 0 && r < rows - 1 && c < HALF - 1 && !stoneNear) sign = 'S';
        else if (roll < stone + tough) sign = 'T';
      }
      row.push(sign);
    }
    grid.push(row);
  }
  // the gifts and the gold, anywhere a plain or tough block stands (a wall always has some)
  const full = grid.flatMap((row, r) => row.map((sign, c) => ({ r, c, sign }))).filter((p) => p.sign !== '.' && p.sign !== 'S');
  const put = (sign: string) => {
    if (!full.length) return;
    const p = full.splice(randInt(s, full.length), 1)[0]!;
    grid[p.r]![p.c] = sign;
  };
  put('?');
  if (wave % 2 === 0) put('?');
  put('*');
  return grid.map((row) => mirrored(row.join('')));
}
