import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { waveCount } from './game';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished stage and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ finish the stage; ★ lose at most one shield bubble; ★ reach the stage's
 * score (combos, gifts and raindrops bring it). A stage that ended on the parachute has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [fewBumps(s), enoughScore(s)];
export const fewBumps = (s: GameState): boolean => s.bumps <= s.cfg.par.bumps;
export const enoughScore = (s: GameState): boolean => s.score >= s.cfg.par.score;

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
    // the platform's counters, in this game's terms: the clouds tickled away are the food; nothing here has a length
    foodEaten: s.tickled,
    maxLength: 0,
    maxCombo: s.maxCombo,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.gifts + s.flashesUsed,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the stage is: waves finished of the waves it has (null in endless, which has no end). */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  const max = waveCount(s);
  if (!max) return null;
  return { value: s.status === 'won' ? max : Math.max(0, Math.min(max, s.wave + (s.pause > 0 ? 1 : 0))), max };
}
