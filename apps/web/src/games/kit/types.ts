/**
 * The words every game shares (D-143): the two languages, the two ways to play, the endless difficulties, what a
 * finished run reports and what the play screen hands a game. Pure data, no DOM: an engine may import this file.
 */

import type { BoostKind } from '@/platform/gamification/constants';

export type { BoostKind };

export type Locale = 'ro' | 'en';
export type Text = Record<Locale, string>;
export type Mode = 'adventure' | 'endless';
export type Difficulty = 'calm' | 'classic' | 'turbo';

/** The endless difficulties in order, and the one a run starts on when none is asked for. */
export const DIFFICULTIES: readonly Difficulty[] = ['calm', 'classic', 'turbo'];
export const DEFAULT_DIFFICULTY: Difficulty = 'classic';
export const isDifficulty = (d: string | undefined): d is Difficulty => d === 'calm' || d === 'classic' || d === 'turbo';

/** Where a game is between its first screen and its result. */
export type Phase = 'intro' | 'countdown' | 'playing' | 'paused' | 'over';

/** Whether a level won kept the rule of its second and of its third star, in the start panel's order. */
export type RulesKept = readonly [boolean, boolean];
/** The stars of a level won: one for the win, one for each rule kept. */
export const starsFor = (kept: RulesKept): number => 1 + Number(kept[0]) + Number(kept[1]);

/**
 * What a finished run reports to the play screen: the fields of the platform's `Outcome` a game fills (the screen adds
 * the game's id). The counters come from Snake; the quests and achievements read them, so a game that has no such
 * thing leaves them out and they count as 0.
 */
export interface GameOutcome {
  mode: Mode;
  levelId: string;
  /** In endless `won` means a new best score. */
  won: boolean;
  stars: number;
  score: number;
  durationMs: number;
  /** XP the game awards for this run, before the platform's bonuses. */
  xp: number;
  difficulty?: Difficulty;
  foodEaten?: number;
  maxLength?: number;
  powerUpsUsed?: number;
  maxCombo?: number;
  /** Endless: the score beat the `bestScore` passed in. */
  newBest?: boolean;
  /** What ended a lost run, in the game's own words. */
  cause?: string;
  /** Adventure, a level won: the star rules it kept, for the result's card alone (it names the first one missed); never stored. */
  kept?: RulesKept;
}

/** What the play screen (or a dev page) hands a game. `O` is the game's own outcome, when it reports more. */
export interface GameProps<O extends GameOutcome = GameOutcome> {
  mode: Mode;
  /** Adventure: which level. */
  levelId?: string;
  /** Endless: calm, classic (default) or turbo. */
  difficulty?: Difficulty;
  /** Endless: the best score so far, to beat; the game never stores it. */
  bestScore?: number;
  /**
   * Endless: the boosts bought for the game's next run (D-174). The run started from the start panel takes those its
   * difficulty offers (the panel's shop spends them as it starts); a run started again from the pause menu or the result
   * has none. Unknown kinds are ignored.
   */
  boosts?: readonly string[];
  /** Shown in the bar when given. */
  hearts?: number;
  /** Adventure with no hearts left: RETRY and RESTART call this instead of playing again (D-128). */
  onOutOfHearts?(): void;
  locale: Locale;
  onExit(): void;
  /** Called once per finished run, as the result shows. */
  onFinish(outcome: O): void;
  /** Adventure: the result's CONTINUE opens the next level (otherwise it calls `onExit`). */
  onNext?(): void;
  /** A fixed seed (tests, replays); otherwise each attempt differs. */
  seed?: number;
  /** The built-in bot steers (dev page, demos). */
  autopilot?: boolean;
  /** A level lost before begins with a little help (kit/help.ts, D-206): 0 for none, up to 3. */
  help?: number;
  className?: string;
}

/**
 * The boosts a run starts with (D-174): of those bought (`boosts`), the kinds the run offers, in the offer's order. An
 * engine takes this list at the start of its run; anything else bought stays unused.
 */
export function pickBoosts(boosts: readonly string[] | undefined, offered: readonly BoostKind[]): BoostKind[] {
  if (!boosts?.length) return [];
  return offered.filter((k) => boosts.includes(k));
}
