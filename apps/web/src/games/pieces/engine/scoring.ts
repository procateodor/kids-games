import { starsFor, type GameOutcome, type RulesKept } from '../../kit/types';
import { progress } from './game';
import type { GameState } from './types';

/** XP: 10 for a finished level and 5 per star (as the other games'). */
export const XP = { base: 10, perStar: 5 } as const;

/**
 * The stars, each earned on its own, and none of them for speed: ★ the picture is whole; ★ few wrong drops in
 * the whole level; ★ nearly every piece at the first try.
 */
export function adventureStars(s: GameState): number {
  if (s.status !== 'won') return 0;
  return starsFor(rulesKept(s));
}
/** The rules of the second and the third star the run kept; the result's card names the first one missed. */
export const rulesKept = (s: GameState): RulesKept => [fewMisses(s), firstTries(s)];
export const fewMisses = (s: GameState): boolean => s.misses <= s.cfg.par.misses;
export const firstTries = (s: GameState): boolean => s.firsts >= s.cfg.par.first;

export const xpFor = (s: GameState, stars: number): number => (s.status === 'won' ? XP.base + XP.perStar * stars : 0);

/** The report of a finished run. A level is never lost: it ends when its picture is whole. */
export function outcomeOf(s: GameState): GameOutcome {
  const stars = adventureStars(s);
  return {
    mode: s.cfg.mode,
    levelId: s.cfg.levelId,
    won: s.status === 'won',
    stars,
    score: s.score,
    // the platform's counters, in this game's terms: the pieces put right at the first try are the food; nothing here has a length
    foodEaten: s.firsts,
    maxLength: 0,
    maxCombo: s.maxStreak,
    durationMs: Math.round(s.timeMs),
    powerUpsUsed: 0,
    xp: xpFor(s, stars),
    ...(s.status === 'won' ? { kept: rulesKept(s) } : {}),
  };
}

/** How far along the level is: its own pieces put right, of all of them (the practice picture moves nothing). */
export const goalProgress = (s: GameState): { value: number; max: number } => ({ value: progress(s), max: s.cfg.pieces });
