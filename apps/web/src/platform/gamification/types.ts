import type { BoostKind, GoalKey, XpBonusKind } from './constants';

export type Stars = 0 | 1 | 2 | 3;
export type GameMode = 'adventure' | 'endless';

/** What a game reports when a run or level ends. */
export interface Outcome {
  gameId: string;
  mode: GameMode;
  /** Adventure only. */
  levelId?: string;
  /** Endless only; bests are kept per difficulty ('normal' when absent). */
  difficulty?: string;
  won: boolean;
  stars: Stars;
  score: number;
  foodEaten: number;
  maxLength: number;
  durationMs: number;
  powerUpsUsed: number;
  /** XP the game awards for this run, before the layer's bonuses. */
  xp: number;
  maxCombo?: number;
}

export interface LevelRecord {
  stars: Stars;
  bestScore: number;
  completed: boolean;
  plays: number;
  /** Set once the level has been lost: the first loss costs no heart (D-241). */
  lost?: true;
  /**
   * The help its next run begins with (1 to `MAX_LEVEL_HELP`): one more for each loss since it was last won, gone once it
   * is won (D-206, kept here since D-246). Apart from `lost`, which a win does not take back: an older version of the site
   * reads only `true` there, would have taken a number for „never lost” and given the first loss free again. It leaves
   * out what it does not know, so there the help is forgotten and nothing else.
   */
  help?: number;
  /**
   * How often the child has tried since it was last won, without winning (D-274): the losses, and in a game that cannot be
   * lost the times it was left after a while of play. From `SKIP_AFTER` on, the way round is offered.
   */
  tries?: number;
  /** Passed by: the next level opens, this one keeps its place on the path and gives nothing; gone once it is won. */
  skipped?: true;
}

export interface GameRecord {
  levels: Record<string, LevelRecord>;
  /** Best endless score per difficulty. */
  endlessBest: Record<string, number>;
}

/** A unit of a game's adventure: its levels in order; the last one is the unit's boss. */
export interface UnitLayout {
  id: string;
  levels: readonly string[];
}

export type LevelStatus = 'locked' | 'unlocked' | 'completed';

export interface LeagueResult {
  weekStart: string;
  rank: number;
  xp: number;
  fromTier: number;
  toTier: number;
  outcome: 'promoted' | 'stayed';
  gems: number;
}

/** Everything the layer stores (one device, never sent). */
export interface GamificationData {
  xp: { total: number; byDay: Record<string, number> };
  /** The goal chosen, under the number it had before the goals grew (`GOAL_OF` says what it asks for; `goalOn` a day's own). */
  dailyGoal: GoalKey;
  /** One day with a goal of its own: the day the goals grew (it kept the old one), or a first day on which one was picked. */
  goalDay: { day: string; goal: number };
  streak: {
    current: number;
    longest: number;
    /** The last day the streak covers (played, or bridged by a freeze); null when there is no streak. */
    coveredThrough: string | null;
    freezes: number;
    /** Recent days with a finished activity that awarded XP. */
    activeDays: string[];
    /** Recent days a freeze covered. */
    frozenDays: string[];
    /** Streak milestones already rewarded. */
    milestones: number[];
  };
  hearts: {
    count: number;
    /** When the current 30-minute refill period started; null when full. */
    regenFrom: number | null;
  };
  gems: number;
  quests: { day: string; progress: Record<string, number>; claimed: string[]; /** The day's different games (D-255); none on a record from before. */ games?: string[] };
  /** Tier reached per achievement id. */
  achievements: Record<string, number>;
  stats: {
    bestLength: number;
    bestCombo: number;
    foodTotal: number;
    powerUpsTotal: number;
    playMs: number;
    runs: number;
    wins: number;
  };
  league: { weekStart: string | null; tier: number; pending: LeagueResult | null };
  games: Record<string, GameRecord>;
  /** Boosts bought for a game's next endless run, by game id (D-174); a run that starts takes them. */
  boosts: Record<string, BoostKind[]>;
  /**
   * A game's own save, by game id (D-194): what a game with a camp keeps between plays (its heroes, gear, coins),
   * as plain data only the game reads. Kept here, in the one record of the child's play, so it is on the device only
   * and goes when the progress is deleted. The game checks its shape on every read (`kit/save.ts`).
   */
  saves: Record<string, GameSave>;
  /** The stickers of the child's album (D-255), `game/name`, in the order they came. The feats are the album's (`album/stickers.ts`). */
  stickers: string[];
  /** The endless run that was on the screen as its page was last put aside; gone as that run ends, or once it is counted (`settle.ts`). */
  pending?: PendingRun;
}

/** An endless run put aside: what it would have brought had it ended there. One at most is kept. */
export interface PendingRun {
  /** The page and the screen it is played on; the same name is on the lock that page holds while it lives. */
  id: string;
  /** When it was put aside. */
  at: number;
  outcome: Outcome;
}

/** A game's own save (D-194): a plain object of numbers, words, lists and objects of the same. */
export type GameSave = Record<string, unknown>;

export interface GemGain {
  source: 'level' | 'streakMilestone' | 'achievement' | 'quest' | 'league';
  amount: number;
}

/** What one `recordOutcome` changed, for the result screen to celebrate. */
export interface OutcomeSummary {
  xp: {
    base: number;
    bonuses: { kind: XpBonusKind; amount: number }[];
    total: number;
    today: number;
    dailyGoal: number;
    /** True when this outcome crossed the daily goal. */
    dailyGoalReached: boolean;
  };
  streak: {
    extended: boolean;
    current: number;
    longest: number;
    /** Freezes spent bridging days missed before this outcome. */
    freezesUsed: number;
    /** The milestone this outcome reached, if any. */
    milestone: number | null;
  };
  hearts: { lost: number; gained: number; count: number; nextHeartAt: number | null };
  gems: { gained: GemGain[]; total: number; balance: number };
  level: { levelId: string; previousStars: Stars; stars: Stars; firstClear: boolean; newBestScore: boolean } | null;
  endless: { difficulty: string; previousBest: number; best: number; newBest: boolean } | null;
  quests: { id: string; from: number; to: number; target: number; completed: boolean }[];
  achievements: { id: string; tier: number }[];
  /** The stickers this run won, in the album's order (D-255). */
  stickers: string[];
  league: { tier: number; rankBefore: number; rankAfter: number };
}

/** What the layer did on its own when time passed (on load, or before an action). */
export interface RolloverEvents {
  freezesUsed: number;
  /** The streak length lost when days were missed without enough freezes (0 when none). */
  streakLost: number;
  leagueResult: LeagueResult | null;
  /** The gems of an earlier day's chests that nobody opened, added now (0 when none). */
  chestsLeft: number;
}
