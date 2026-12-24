import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { height } from './game';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ finish the tower; ★ reach the par score (perfect drops and stars), or
 * where the level says so make a few perfect drops in a row; ★ slip no more than the level allows (never, or once on
 * a boss). A lost run has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [skilled(s), fewSlips(s)];
export const skilled = (s: GameState): boolean => (s.cfg.par.kind === 'streak' ? s.maxStreak : s.score) >= s.cfg.par.n;
export const fewSlips = (s: GameState): boolean => s.slips <= s.cfg.par.slips;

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
    // the platform's counters, in this game's terms: the floors laid are the food, the highest floor is the length
    foodEaten: s.built,
    maxLength: 0, // (a snake's length, D-128: a tower must not finish „Crește șarpele”)
    maxCombo: s.maxStreak,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.powerUpsUsed,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the goal is (null in endless, which has no end). */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  const g = s.cfg.goal;
  if (!g) return null;
  const value = g.kind === 'floors' ? height(s) : g.kind === 'perfects' ? s.perfects : g.kind === 'stars' ? s.stars : s.score;
  return { value: Math.min(g.n, value), max: g.n };
}
