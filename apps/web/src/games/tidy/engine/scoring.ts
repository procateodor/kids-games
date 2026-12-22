import type { GameOutcome } from '../../kit/types';
import type { GameState } from './types';

/** XP: 10 for a finished level and 5 per star (as the other games'). */
export const XP = { base: 10, perStar: 5 } as const;

/**
 * The stars, each earned on its own: ★ everything is put away; ★ the par score (long rows without a slip, the golden
 * things); ★ no more misses than the level allows (a wrong container, or a thing left to go round the shelf).
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return 1 + (enoughScore(s) ? 1 : 0) + (fewMisses(s) ? 1 : 0);
}
export const enoughScore = (s: GameState): boolean => s.score >= s.cfg.par.score;
export const fewMisses = (s: GameState): boolean => s.misses <= s.cfg.par.misses;

export const xpFor = (s: GameState, stars: number): number => (s.status === 'won' ? XP.base + XP.perStar * stars : 0);

/** The report of a finished run. A level is never lost: it ends when everything is put away. */
export function outcomeOf(s: GameState): GameOutcome {
  const stars = adventureStars(s);
  return {
    mode: s.cfg.mode,
    levelId: s.cfg.levelId,
    won: s.status === 'won',
    stars,
    score: s.score,
    // the platform's counters, in this game's terms: the things put away are the food; nothing here has a length
    foodEaten: s.sorted,
    maxLength: 0,
    maxCombo: s.maxStreak,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.golden,
    xp: xpFor(s, stars),
  };
}

/** How far along the level is: things put away of all its things. */
export const goalProgress = (s: GameState): { value: number; max: number } => ({ value: s.sorted, max: s.cfg.total });
