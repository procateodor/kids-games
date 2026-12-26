import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { CAP } from './solver';
import type { Difficulty, GameState } from './types';

/** XP: in the adventure 10 for a finished level and 5 per star; in endless a point per 10 score, at most 50 (as the other games'). */
export const XP = { base: 10, perStar: 5, endlessDivisor: 10, endlessCap: 50 } as const;

/**
 * Adventure stars (D-166), counted against the solver's shortest solution (the par): ★ every basket filled; ★ in no
 * more moves than the par and a half; ★ in no more than the par and a fifth, with no hint taken. A move taken back
 * stays counted, so an undo costs a move; a hint costs the third star. A lost run has none.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [fewMoves(s), fewestMoves(s)];
export const fewMoves = (s: GameState) => s.moves <= s.limits.two;
export const fewestMoves = (s: GameState) => s.moves <= s.limits.three && s.hintsUsed === 0;

/**
 * What can still be won, while the baskets are being filled: the moves left for three stars and for two, null once out of
 * reach. A hint takes the third (the bar went on promising it), and so does the last of its moves while a basket is not
 * full: there is another one to come.
 */
export function stillToWin(s: GameState): { three: number | null; two: number | null } {
  const left = (most: number) => { const n = most - s.moves; return n > 0 || (n === 0 && s.done >= s.spec.kinds) ? n : null; };
  return { three: s.hintsUsed ? null : left(s.limits.three), two: left(s.limits.two) };
}

/** Endless stars: one per score threshold passed. */
export function endlessStars(s: GameState): number {
  const at = s.cfg.endless?.starsAt;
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
    // the platform's counters, in this game's terms: the treats handed to the friends are the food. A basket has no
    // length, and there are no power-ups and no combos, so those are left out
    foodEaten: s.doneTotal * CAP,
    durationMs: s.timeMs,
    xp: xpFor(s, stars),
    ...(endless ? { difficulty: s.cfg.difficulty as Difficulty, newBest } : s.status === 'won' ? { kept: rulesKept(s) } : {}),
    ...(s.status === 'lost' && s.cause ? { cause: s.cause } : {}),
  };
}

/** How far along the puzzle is: baskets done of the baskets there are to fill. */
export const goalProgress = (s: GameState): { value: number; max: number } => ({ value: s.done, max: s.spec.kinds });
