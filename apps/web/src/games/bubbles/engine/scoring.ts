import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ reach the goal; ★ reach the par score (drops and bubbles popped in a
 * row); ★ have at least the level's spare shots left over. A lost run has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [enoughScore(s), shotsSpared(s)];
export const enoughScore = (s: GameState) => s.score >= s.cfg.par.score;
export const shotsSpared = (s: GameState) => !s.refilled && s.shotsLeft >= s.cfg.par.shots;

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
    // the platform's counters, in this game's terms: the bubbles popped and dropped are the food; nothing has a length
    foodEaten: s.popped + s.dropped + s.flies,
    maxLength: 0,
    maxCombo: s.maxCombo,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.powerUpsUsed,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the goal is: fireflies freed, points made, or bubbles gone of those the level began with (null in endless). */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  if (s.cfg.mode === 'endless') return null;
  const g = s.cfg.goal;
  if (g.kind === 'flies') return { value: Math.min(g.n, s.flies), max: g.n };
  if (g.kind === 'score') return { value: Math.min(g.n, s.score), max: g.n };
  return { value: Math.max(0, s.total - s.left), max: s.total };
}
