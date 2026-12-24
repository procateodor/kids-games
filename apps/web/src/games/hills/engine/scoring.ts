import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { START_X } from './game';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ finish the level; ★ make the par's points, or, where the goal is itself points or jumps, never
 * turn over (the acorns hang where the car passes, so their number was the same for everyone who finished; points come
 * from a row of them kept unbroken, which is steady driving); ★ finish within the par's time. A lost drive has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [secondStar(s), inTime(s)];
export const secondStar = (s: GameState) => (s.cfg.par.score ? s.score >= s.cfg.par.score : s.hurt === 0);
export const inTime = (s: GameState) => s.timeMs <= s.cfg.par.seconds * 1000;

/** Endless stars: one per score threshold passed. */
export function endlessStars(s: GameState): number {
  const at = s.cfg.starsAt;
  return at ? at.filter((n) => s.score >= n).length : 0;
}

export function xpFor(s: GameState, stars: number): number {
  if (s.cfg.mode === 'endless') return Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor));
  return s.status === 'won' ? XP.base + XP.perStar * stars : 0;
}

/** The report of a finished drive. In endless `won` means a new best score. */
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
    // the platform's counters, in this game's terms: acorns are the food; a car has no length
    foodEaten: s.acorns,
    maxLength: 0,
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
    case 'flag': { const max = Math.round(g.cells - START_X); return { value: Math.max(0, Math.min(max, Math.floor(s.far - START_X))), max }; }
    case 'acorns': return { value: Math.min(g.count, s.acorns), max: g.count };
    case 'jumps': return { value: Math.min(g.count, s.jumps), max: g.count };
    case 'score': return { value: Math.min(g.score, s.score), max: g.score };
  }
}
