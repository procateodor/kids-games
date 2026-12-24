import { starsFor, type RulesKept } from '../../kit/types';
import type { Difficulty, GameState, SnakeOutcome } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50. */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ finish the level; ★ finish within the par time; ★ reach the par score
 * without getting hurt (no poison eaten, no shield broken). A lost run has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [fastEnough(s), cleanScore(s)];
export const fastEnough = (s: GameState) => s.timeMs <= s.cfg.par.timeSec * 1000;
export const cleanScore = (s: GameState) => s.score >= s.cfg.par.score && s.hurt === 0;

/** Endless stars: one per score threshold passed. */
export function endlessStars(s: GameState): number {
  const at = s.cfg.starsAt;
  if (!at) return 0;
  return at.filter((n) => s.score >= n).length;
}

export function xpFor(s: GameState, stars: number): number {
  if (s.cfg.mode === 'endless') return Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor));
  return s.status === 'won' ? XP.base + XP.perStar * stars : 0;
}

/** The report of a finished run. In endless `won` means a new best score. */
export function outcomeOf(s: GameState, bestScore = 0): SnakeOutcome {
  const endless = s.cfg.mode === 'endless';
  const stars = endless ? endlessStars(s) : adventureStars(s);
  const newBest = endless ? s.score > bestScore && s.score > 0 : undefined;
  return {
    mode: s.cfg.mode,
    levelId: s.cfg.levelId,
    won: endless ? !!newBest : s.status === 'won',
    stars,
    score: s.score,
    foodEaten: s.foodEaten,
    maxLength: s.maxLength,
    maxCombo: s.maxCombo,
    durationMs: s.timeMs,
    powerUpsUsed: s.powerUpsUsed,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the level's goal: `value` of `max` (null in endless). */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  const g = s.cfg.goal;
  if (!g) return null;
  switch (g.kind) {
    case 'eat': return { value: Math.min(g.count, s.foodEaten), max: g.count };
    case 'length': return { value: Math.min(g.length, s.snake.length + s.pendingGrowth), max: g.length };
    case 'gems': return { value: s.gemsTaken, max: s.gemsTotal };
    case 'score': return { value: Math.min(g.score, s.score), max: g.score };
  }
}
