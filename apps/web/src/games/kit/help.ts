import { createContext, type ReactNode } from 'react';
import type { BoostKind } from '@/platform/gamification';
import type { GameModule } from '@/games/registry';
import type { GameOutcome } from './types';

/**
 * A hand after losing (D-206): a level lost begins with a little help the next time, a little more after every further
 * loss, until it is won. It is free, it is said plainly, and nothing sells it. It came after the second loss until D-239:
 * the second try of a small child was the first one over again, and a loss costs a heart. An older child loses too
 * seldom to notice. How much there is stands in the level's own record, each child's their own (`help` in
 * platform/gamification, read with `selectLevelHelp`): until D-246 it was kept only while the page was open, and the lost
 * card promised a help that a page loaded again did not give.
 */

/** The help as most games give it: so many more chances, through the same door as the endless shop's. */
export const chances = (help: number): BoostKind[] => Array<BoostKind>(help).fill('chance');

/** How far the help grows in a game that takes `more` of it: a child far slower than any other then wins each level too (simulated, D-274). */
export const MOST_HELP = 9;

/** The help the next run would begin with, for the panel of a level lost (kit/Overlays.tsx). */
export const NextHelp = createContext(0);

/**
 * The start panel of a game no level of which is won yet shows the friend, the name and the goal alone, and this key, which opens the
 * rest (D-262): on level 1 of all the games it was a page of 51 to 105 words. Null from the first win on.
 */
export const FirstStart = createContext<ReactNode>(null);

/**
 * Whether the child knows how the game is steered: from the third level won on, its start card no longer shows it (with the
 * goal, the tip and the stars it was a page of some sixty words again). It is still there for a screen reader, and the
 * pause card always shows it.
 */
export const KnowsSteering = createContext(false);
/** So many levels won in a game, and its steering is known. */
export const STEERING_LEVELS = 3;

/** The hearts left, for the same panel (`HeartsRow`, drawn by the play screen); null where a level costs none. */
export const HeartsLeft = createContext<ReactNode>(null);

/** Whether the level just lost took the last heart: its card then leads on, it does not offer a try there is no heart for. */
export const LastHeart = createContext(false);

/**
 * The endless run on the screen, for whoever leaves it: `keep()` ends it where it is, so that its score, its XP and a new
 * record are the child's. „Record nou!” was told as it fell (D-212), and a child called to dinner who then pressed
 * „Ieși” found the old one on the page: a long calm run could be kept only by losing it. The loop fills it in
 * (kit/run.ts); nothing happens in a level, before the first point, or once the run is over.
 * `score()`: its points now, 0 where there is no such run; `outcome()`: all it would report if it ended now, null where there
 * is none. Reading them ends nothing.
 */
export const endlessRun: { keep(): void; score(): number; outcome(): GameOutcome | null } = { keep: () => {}, score: () => 0, outcome: () => null };

/** All the XP the run just ended brought, the first win's and the three stars' extra with it, for the cards that end a run well; null where nothing keeps count (then the game's own number shows). */
export const EarnedXp = createContext<number | null>(null);

/** How far the day's goal has come with the run just ended, for the cards that end a run well; null once it is reached, and where nobody counts. */
export const GoalSoFar = createContext<ReactNode>(null);

/** Whether the endless run just ended won a heart back, for its card. */
export const HeartWon = createContext(false);

/** How a heart comes back, for the card of an endless run that brought none to a child who has none left; null otherwise. */
export const HeartHint = createContext<string | null>(null);

/** A rival the run just ended passed in the league, as a line with their face (the play screen draws it), for the cards that end a run well. */
export const RivalPassed = createContext<ReactNode>(null);

/** Whose run this is, on the pause card of a shared device after a while (screens/Play/WhosRun.tsx draws it); null in a match for two. */
export const RunOf = createContext<ReactNode>(null);

/** The way from a level won back to the path, for its card; null where nothing keeps one. */
export const BackToPath = createContext<(() => void) | null>(null);

/**
 * The way to the calm pace, for the card of an endless run that ended before it had begun (D-233): a small child who
 * pressed „Turbo” crashed after three seconds, again and again, and nothing on the card said there is a gentler way.
 * Null where it is not offered: at the calm pace, in a game without one, and after a run that had some length or a star.
 */
export const CalmPace = createContext<(() => void) | null>(null);
/** A run shorter than this has not really begun. */
export const SHORT_RUN_MS = 30_000;
/** How many short runs one after another are offered it, in a game: a child who plays on past it three times knows it is there. */
const OFFERS = 3;
const passedBy = new Map<string, number>();
/** Whether the card of this run offers the calm pace; called once for each run that ended. */
export function offersCalm(gameId: string, difficulty: string, run: { stars: number; durationMs: number }): boolean {
  if (difficulty === 'calm') return false;
  if (run.stars > 0 || run.durationMs >= SHORT_RUN_MS) { passedBy.delete(gameId); return false; }
  const n = (passedBy.get(gameId) ?? 0) + 1;
  passedBy.set(gameId, n);
  return n <= OFFERS;
}

/**
 * What the card of a level lost again offers (D-274; kit/friend/Aid.tsx draws it): from the second loss on the friend shows
 * the place, from the fourth on there is a way round it (`skip`) and another game for a change. Null where nothing helps.
 */
export interface LostAid {
  tries: number;
  friend: GameModule['friend'];
  skip?(): void;
  other?: { icon: ReactNode; title: string; go(): void };
}
export const LostAid = createContext<LostAid | null>(null);
