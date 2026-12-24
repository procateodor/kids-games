import { hashString } from '../../kit/rng';
import type { Difficulty, Locale } from '../../kit/types';
import type { Crate, GameConfig, LevelDef } from './types';

export function configFromLevel(l: LevelDef, locale: Locale, seed = hashString(l.id)): GameConfig {
  return { mode: 'adventure', levelId: l.id, locale, seed, board: l.board[locale], leaves: l.leaves, misses: l.misses, more: l.more, patience: l.patience, given: l.given, crate: null };
}

/**
 * The endless crate has no clock and nothing in it is lost by a wrong guess (but in turbo, a letter of the sack): it
 * ends when the sack is empty and no word is left in the crate. A short word costs the sack its letters; a longer one
 * brings some back, so who finds long words plays longer.
 */
export const ENDLESS: Record<Difficulty, Crate & { patience: number; starsAt: readonly number[] }> = {
  calm: { stones: 18, sack: 40, back: [0, 0, 0, 1, 2, 4, 5, 6, 7], miss: 0, patience: 9, starsAt: [300, 900, 2000] },
  classic: { stones: 23, sack: 36, back: [0, 0, 0, 0, 2, 4, 6, 7, 8], miss: 0, patience: 14, starsAt: [400, 1200, 3000] },
  turbo: { stones: 27, sack: 24, back: [0, 0, 0, 0, 1, 4, 7, 9, 11], miss: 1, patience: 20, starsAt: [400, 1200, 3000] },
};

export function configForEndless(difficulty: Difficulty, locale: Locale, seed: number): GameConfig {
  const { patience, starsAt, ...crate } = ENDLESS[difficulty];
  return { mode: 'endless', levelId: `endless-${difficulty}`, locale, difficulty, seed, board: null, leaves: 0, misses: 0, more: 0, patience, given: 0, crate, starsAt };
}
