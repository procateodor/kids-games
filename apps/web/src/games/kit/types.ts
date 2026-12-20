/**
 * The words every game shares (D-143): the two languages, the two ways to play, the endless difficulties, what a
 * finished run reports and what the play screen hands a game. Pure data, no DOM: an engine may import this file.
 */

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
  className?: string;
}
