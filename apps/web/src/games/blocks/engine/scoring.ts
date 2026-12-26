import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ finish the level; ★ finish it with no more patches than the par's; ★ reach
 * the par's score (or, where the goal is itself a score, the par's chain of picks). A lost run has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [fewPatches(s), thirdStar(s)];
export const fewPatches = (s: GameState) => s.placed <= s.cfg.par.patches;
export const thirdStar = (s: GameState) => (s.cfg.par.chain !== undefined ? s.maxChain >= s.cfg.par.chain : s.score >= (s.cfg.par.score ?? 0));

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
    // of the platform's counters the chain and the watering cans have a meaning here (a garden has no food and no length)
    maxCombo: s.maxChain,
    powerUpsUsed: s.watered,
    durationMs: Math.round(s.timeMs),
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
    case 'beds': return { value: Math.min(g.count, s.beds), max: g.count };
    case 'weeds': return { value: s.weedsAtStart - s.weedsLeft, max: s.weedsAtStart };
    case 'score': return { value: Math.min(g.score, s.score), max: g.score };
  }
}
