import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished trail and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ reach the trail's end; ★ lose no more shine than the trail forgives; ★ get there
 * within the trail's time. A lost run has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [fewSplats(s), inTime(s)];
export const fewSplats = (s: GameState): boolean => s.splats <= s.cfg.splats;
export const inTime = (s: GameState): boolean => s.timeMs <= s.cfg.par * 1000;

/** Endless stars: one per score threshold passed. */
export function endlessStars(s: GameState): number {
  const at = s.cfg.starsAt;
  return at ? at.filter((n) => s.score >= n).length : 0;
}

export function xpFor(s: GameState, stars: number): number {
  if (s.cfg.mode === 'endless') return Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor));
  return s.status === 'won' ? XP.base + XP.perStar * stars : 0;
}

/** The drops a run takes home: whole ones. */
export const coinsOf = (s: GameState): number => Math.floor(s.coins);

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
    // the platform's counters, in this game's terms: the Mudlings washed are the food, the skills chosen the powers
    foodEaten: s.washed,
    maxLength: 0,
    maxCombo: 0, // (the game has no combo: rooms cleaned finished „Fă un combo x5”)
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.level,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the trail the hero is: rooms cleaned of the rooms it has (null in endless, which has no end). */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  if (s.cfg.mode === 'endless') return null;
  return { value: s.roomsDone, max: s.rooms };
}
