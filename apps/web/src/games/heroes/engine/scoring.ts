import type { GameOutcome } from '../../kit/types';
import { heroesUp } from './game';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished stage and 5 per star; in endless a point per 10 score, at most 50 (as the other games'). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/** Adventure stars, each earned on its own: ★ win the match; ★ with nobody resting at the end; ★ within the stage's time. */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return 1 + (allUp(s) ? 1 : 0) + (inTime(s) ? 1 : 0);
}
export const allUp = (s: GameState): boolean => heroesUp(s) === s.team.length;
export const inTime = (s: GameState): boolean => s.timeMs <= s.cfg.parSec * 1000;

/** The Cloud Tower's stars: one per score threshold passed. */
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
    // the platform's counters, in this game's terms: the Grumps cheered up are the food, the specials the power-ups
    foodEaten: s.all,
    maxLength: 0,
    maxCombo: 0,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.specials,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the stage is: Grumps cheered up of those it began with (null in the tower, which has no end). */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  if (s.cfg.mode === 'endless') return null;
  return { value: Math.min(s.cheered, s.total), max: s.total };
}
