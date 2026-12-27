import { MAX_TRIES, SKIP_AFTER } from './constants';
import type { GameRecord, GamificationData, LevelRecord, LevelStatus, PendingRun, UnitLayout } from './types';

export const emptyGameRecord = (): GameRecord => ({ levels: {}, endlessBest: {} });
export const emptyLevelRecord = (): LevelRecord => ({ stars: 0, bestScore: 0, completed: false, plays: 0 });
export const DEFAULT_DIFFICULTY = 'normal';

export const gameRecord = (d: GamificationData, gameId: string): GameRecord => d.games[gameId] ?? emptyGameRecord();

const completed = (r: GameRecord, id: string | undefined) => !!id && !!r.levels[id]?.completed;
/** Whether the way goes on past a level: it was won, or the child went round it (D-274). */
export const passed = (r: GameRecord, id: string | undefined): boolean => completed(r, id) || (!!id && !!r.levels[id]?.skipped);

/**
 * A level is open when the one before it in its unit is completed, or was gone round; a unit's first level opens when the previous
 * unit's last level (its boss) is completed; the very first level is always open. Hearts are checked separately.
 */
export function levelStatus(r: GameRecord, units: readonly UnitLayout[], levelId: string): LevelStatus {
  if (completed(r, levelId)) return 'completed';
  for (let u = 0; u < units.length; u++) {
    const i = units[u]!.levels.indexOf(levelId);
    if (i < 0) continue;
    if (i > 0) return passed(r, units[u]!.levels[i - 1]) ? 'unlocked' : 'locked';
    if (u === 0) return 'unlocked';
    const prev = units[u - 1]!.levels;
    return passed(r, prev[prev.length - 1]) ? 'unlocked' : 'locked';
  }
  return 'locked';
}

/**
 * The first open level not yet completed, in order (the „Continue” target); null when all are done. One the child went
 * round is not asked of them again before the rest of the path is done.
 */
export function nextLevel(r: GameRecord, units: readonly UnitLayout[]): string | null {
  const open = units.flatMap((u) => u.levels).filter((id) => levelStatus(r, units, id) === 'unlocked');
  return open.find((id) => !r.levels[id]?.skipped) ?? open[0] ?? null;
}

const setLevel = (d: GamificationData, gameId: string, levelId: string, level: LevelRecord): GamificationData => {
  const game = gameRecord(d, gameId);
  return { ...d, games: { ...d.games, [gameId]: { ...game, levels: { ...game.levels, [levelId]: level } } } };
};

/**
 * The record of an endless run that is still being played, up to the points it has now: the page is put aside, and may never
 * be seen again. Only ever the larger of two numbers, so it can be told any number of times; all else a run brings is counted at its end.
 */
export function noteBest(d: GamificationData, gameId: string, pace: string, score: number): GamificationData {
  const game = gameRecord(d, gameId);
  return score > (game.endlessBest[pace] ?? 0) ? { ...d, games: { ...d.games, [gameId]: { ...game, endlessBest: { ...game.endlessBest, [pace]: Math.floor(score) } } } } : d;
}

/** The record as it stood when a run began (`stood`), before what the run had by the way was kept of it (`noteBest`): what the run brings is told against this. */
export function beforeRun(d: GamificationData, gameId: string, pace: string | undefined, stood: number | null | undefined): GamificationData {
  const game = d.games[gameId];
  if (!game || !pace || stood == null) return d;
  const { [pace]: _, ...others } = game.endlessBest;
  const { [gameId]: __, ...rest } = d.games;
  const endlessBest = stood > 0 ? { ...game.endlessBest, [pace]: stood } : others;
  // (a game first met in this very run was not there at all)
  return { ...d, games: Object.keys(endlessBest).length + Object.keys(game.levels).length ? { ...d.games, [gameId]: { ...game, endlessBest } } : rest };
}

/** The run put aside, to be counted should its page never come back (`settle.ts`): the last one put aside takes the place. */
export const notePending = (d: GamificationData, pending: PendingRun): GamificationData => ({ ...d, pending });
/** The run called `id` is counted, or over: there is nothing more to count of it. */
export function dropPending(d: GamificationData, id: string | undefined): GamificationData {
  if (!id || d.pending?.id !== id) return d;
  const { pending: _, ...rest } = d;
  return rest;
}

/** A level left without a win, in a game that cannot be lost: a try, as a loss is elsewhere (it costs nothing and counts for nothing else). */
export function noteTry(d: GamificationData, gameId: string, levelId: string): GamificationData {
  const was = gameRecord(d, gameId).levels[levelId] ?? emptyLevelRecord();
  return was.completed ? d : setLevel(d, gameId, levelId, { ...was, tries: Math.min(MAX_TRIES, (was.tries ?? 0) + 1) });
}

/** Whether the way round a level is offered: tried `SKIP_AFTER` times and never won, nor gone round already. */
export const canSkip = (r: GameRecord, levelId: string): boolean => {
  const l = r.levels[levelId];
  return !!l && !l.completed && !l.skipped && (l.tries ?? l.help ?? 0) >= SKIP_AFTER;
};

/** Goes round a level (D-274): the next one opens. No stars, no XP, no quest, no gem; refused where it is not offered. */
export const skipLevel = (d: GamificationData, gameId: string, levelId: string): GamificationData =>
  canSkip(gameRecord(d, gameId), levelId) ? setLevel(d, gameId, levelId, { ...gameRecord(d, gameId).levels[levelId]!, skipped: true }) : d;

export const countCompleted = (d: GamificationData): number =>
  Object.values(d.games).reduce((n, g) => n + Object.values(g.levels).filter((l) => l.completed).length, 0);

export const countPerfect = (d: GamificationData): number =>
  Object.values(d.games).reduce((n, g) => n + Object.values(g.levels).filter((l) => l.stars === 3).length, 0);

/** How many different games were played (a run is enough), and how many of them without end. */
export const countPlayed = (d: GamificationData): number =>
  Object.values(d.games).filter((g) => Object.keys(g.levels).length + Object.keys(g.endlessBest).length > 0).length;
export const countEndless = (d: GamificationData): number =>
  Object.values(d.games).filter((g) => Object.keys(g.endlessBest).length > 0).length;

/** How many stickers a page of the album holds (album/stickers.ts). */
export const PAGE_STICKERS = 4;
/** The full pages of the child's album: the games with all their stickers won. */
export function fullPages(stickers: readonly string[]): number {
  const got = new Map<string, number>();
  for (const id of stickers) { const game = id.split('/')[0]!; got.set(game, (got.get(game) ?? 0) + 1); }
  return [...got.values()].filter((n) => n >= PAGE_STICKERS).length;
}

/** Total stars of a game (for a header). */
export const starsOf = (r: GameRecord): number => Object.values(r.levels).reduce((n, l) => n + l.stars, 0);
