import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { START_X } from './game';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ finish the level; ★ gather the par's fireflies (or finish within its seconds, where that is the goal); ★ a clean flight (no
 * hard knock against a rock or the pad, no shield broken). A lost flight has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [secondStar(s), cleanFlight(s)];
export const secondStar = (s: GameState) => (s.cfg.par.seconds ? s.timeMs <= s.cfg.par.seconds * 1000 : s.fireflies >= s.cfg.par.fireflies);
export const cleanFlight = (s: GameState) => s.bumps === 0 && s.hurt === 0;

/** Endless stars: one per score threshold passed. */
export function endlessStars(s: GameState): number {
  const at = s.cfg.starsAt;
  return at ? at.filter((n) => s.score >= n).length : 0;
}

export function xpFor(s: GameState, stars: number): number {
  if (s.cfg.mode === 'endless') return Math.min(XP.endlessCap, Math.floor(s.score / XP.endlessDivisor));
  return s.status === 'won' ? XP.base + XP.perStar * stars : 0;
}

/** The report of a finished flight. In endless `won` means a new best score. */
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
    // the platform's counters, in this game's terms: fireflies are the food; a rocket has no length
    foodEaten: s.fireflies,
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
    case 'pad': { const max = Math.round(g.cells - START_X); return { value: Math.max(0, Math.min(max, Math.floor(s.far - START_X))), max }; }
    case 'fireflies': return { value: Math.min(g.count, s.fireflies), max: g.count };
    case 'rings': return { value: Math.min(g.count, s.ringsDone), max: g.count };
    case 'score': return { value: Math.min(g.score, s.score), max: g.score };
  }
}
