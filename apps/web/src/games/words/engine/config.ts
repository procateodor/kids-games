import { hashString } from '../../kit/rng';
import type { Difficulty, Locale } from '../../kit/types';
import type { Crate, GameConfig, LevelDef, Round } from './types';

/** A level with its rounds, which each language has its own of (rounds/). A level lost before has a leaf more for each loss (`help`, D-275): the stars count tries, not leaves. */
export function configFromLevel(l: LevelDef, locale: Locale, rounds: readonly Round[], seed = hashString(l.id), family?: ReadonlySet<string>, help = 0): GameConfig {
  return { mode: 'adventure', levelId: l.id, locale, seed, rounds, leaves: l.leaves + help, grow: l.grow, misses: l.misses, more: l.more, asks: l.asks, tells: l.tells, patience: l.patience, given: l.given, crate: null, family, feast: !!l.boss };
}

/**
 * The endless crate has no clock and nothing in it is lost by a wrong guess (but in turbo, a letter of the sack): it
 * ends when the sack is empty and no word is left in the crate. A short word costs the sack its letters; a longer one
 * brings some back, so who finds long words plays longer.
 */
export const ENDLESS: Record<Difficulty, Crate & { patience: number; starsAt: readonly number[] }> = {
  calm: { stones: 18, sack: 42, back: [0, 0, 0, 0, 2, 4, 5, 6, 7], miss: 0, patience: 9, starsAt: [300, 800, 1600] },
  classic: { stones: 23, sack: 48, back: [0, 0, 0, 0, 2, 5, 6, 7, 8], miss: 0, patience: 14, starsAt: [400, 1000, 2000] },
  turbo: { stones: 27, sack: 46, back: [0, 0, 0, 0, 2, 5, 7, 9, 11], miss: 1, patience: 20, starsAt: [400, 1000, 2000] },
};

export function configForEndless(difficulty: Difficulty, locale: Locale, seed: number, wishes?: GameConfig['wishes']): GameConfig {
  const { patience, starsAt, ...crate } = ENDLESS[difficulty];
  return { mode: 'endless', levelId: `endless-${difficulty}`, locale, difficulty, seed, rounds: [], leaves: 0, grow: 'word', misses: 0, more: 0, asks: 0, tells: false, patience, given: 0, crate, starsAt, wishes };
}
