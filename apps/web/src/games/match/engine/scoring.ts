import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { goalCount } from './game';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ reach the goal; ★ reach the par score (chains, specials and the moves
 * left, which turn into points); ★ reach the goal with at least `par.moves` moves to spare. A lost run has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [enoughScore(s), movesSpared(s)];
export const enoughScore = (s: GameState) => s.score >= s.cfg.par.score;
export const movesSpared = (s: GameState) => !s.refilled && s.left >= s.cfg.par.moves;

/** Endless stars: one per score threshold passed. */
export function endlessStars(s: GameState): number {
  const at = s.cfg.starsAt;
  return at ? at.filter((n) => s.score >= n).length : 0;
}

export function xpFor(s: GameState, stars: number): number {
  if (s.cfg.mode === 'endless') return Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor));
  return s.status === 'won' ? XP.base + XP.perStar * stars : 0;
}

/** The report of a finished run. In endless `won` means a new best score. */
export function outcomeOf(s: GameState, bestScore = 0): GameOutcome {
  const endless = s.cfg.mode === 'endless';
  const stars = endless ? endlessStars(s) : adventureStars(s);
  const newBest = endless ? s.score > bestScore && s.score > 0 : undefined;
  return {
    mode: s.cfg.mode,
    levelId: s.cfg.levelId,
    won: endless ? !!newBest : s.status === 'won',
    stars,
    score: s.score,
    // the platform's counters, in this game's terms: the pieces picked are the food, the longest chain the combo, the
    // specials set off the power-ups; nothing here has a length
    foodEaten: s.pickedAll,
    maxLength: 0,
    maxCombo: s.maxCascade,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.specialsUsed,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the level is: every goal's count, added up (null in endless, which has no goal). */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  if (s.cfg.mode === 'endless') return null;
  let value = 0;
  let max = 0;
  for (const g of s.cfg.goals) {
    const c = goalCount(s, g);
    value += c.value;
    max += c.max;
  }
  return { value, max };
}
