import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { goalReached, totalSteps } from './game';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as Snake's). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars, each earned on its own: ★ reach the goal by the end of the clock; ★ reach the par score (moles
 * tickled in a row); ★ make no more mistakes (carrots lost, friends tapped) than the level allows. A lost round has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [enoughScore(s), fewMistakes(s)];
export const enoughScore = (s: GameState) => s.score >= s.cfg.par.score;
export const fewMistakes = (s: GameState) => s.mistakes <= s.cfg.par.mistakes;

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
    // the platform's counters, in this game's terms: the moles tickled are the food; nothing here has a length
    foodEaten: s.tickled,
    maxLength: 0,
    maxCombo: s.maxCombo,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: s.gifts,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/**
 * How far along the goal is (null in endless, which has none): moles tickled, points or golden moles of those asked
 * for; where the goal is to keep the carrots, the seconds of the round gone by.
 */
export function goalProgress(s: GameState): { value: number; max: number } | null {
  const g = s.cfg.goal;
  if (!g || !s.cfg.plan) return null;
  if (g.kind === 'carrots') return { value: Math.min(s.cfg.plan.sec, Math.floor(s.step / 60)), max: s.cfg.plan.sec };
  const value = g.kind === 'count' ? s.tickled : g.kind === 'score' ? s.score : s.golds;
  return { value: Math.min(g.n, value), max: g.n };
}

/** How long the bar shows the goal met, full and gold, before it goes on. */
const FULL_STEPS = 90;

/**
 * What the bar shows. A round goes on to the end of its clock after its goal (there are still points to make and carrots
 * to keep), and stood under a bar that was full: the child waited eighteen seconds for an end already told (D-246). Now it
 * fills once more, with the time left from then on: a full bar and the end of the round come together.
 */
export function barProgress(s: GameState): { value: number; max: number; time?: boolean } | null {
  if (s.goalAt === undefined || s.step < s.goalAt + FULL_STEPS) return goalProgress(s);
  const all = totalSteps(s) - s.goalAt;
  // (a round that ends right after its goal has no second bar)
  return all < 2 * FULL_STEPS ? goalProgress(s) : { value: Math.min(Math.floor(all / 60), Math.floor((s.step - s.goalAt) / 60)), max: Math.floor(all / 60), time: true };
}

export { goalReached };
