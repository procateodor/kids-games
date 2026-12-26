import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as the other games'). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars: ★ every pair found; ★ with at most `par.two` mistakes; ★ with at most `par.three`. A mistake is a
 * try that differs when the player had seen enough to know better (engine/game.ts), so a card turned for the first
 * time never costs a star. A lost run has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [s.mistakes <= s.cfg.par.two, s.mistakes <= s.cfg.par.three];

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
    // of the platform's counters only the combo has a meaning here: the longest row of pairs with no mistake between them
    maxCombo: s.maxStreak,
    powerUpsUsed: s.lanterns,
    durationMs: s.timeMs,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the level's goal: pairs found of the board's pairs (null in endless, which has no goal). */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  return s.cfg.mode === 'adventure' ? { value: s.found, max: s.spec.pairs } : null;
}
