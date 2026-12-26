import type { GameRecord, GamificationData, LevelRecord, LevelStatus, UnitLayout } from './types';

export const emptyGameRecord = (): GameRecord => ({ levels: {}, endlessBest: {} });
export const emptyLevelRecord = (): LevelRecord => ({ stars: 0, bestScore: 0, completed: false, plays: 0 });
export const DEFAULT_DIFFICULTY = 'normal';

export const gameRecord = (d: GamificationData, gameId: string): GameRecord => d.games[gameId] ?? emptyGameRecord();

const completed = (r: GameRecord, id: string | undefined) => !!id && !!r.levels[id]?.completed;

/**
 * A level is open when the one before it in its unit is completed; a unit's first level opens when the previous
 * unit's last level (its boss) is completed; the very first level is always open. Hearts are checked separately.
 */
export function levelStatus(r: GameRecord, units: readonly UnitLayout[], levelId: string): LevelStatus {
  if (completed(r, levelId)) return 'completed';
  for (let u = 0; u < units.length; u++) {
    const i = units[u]!.levels.indexOf(levelId);
    if (i < 0) continue;
    if (i > 0) return completed(r, units[u]!.levels[i - 1]) ? 'unlocked' : 'locked';
    if (u === 0) return 'unlocked';
    const prev = units[u - 1]!.levels;
    return completed(r, prev[prev.length - 1]) ? 'unlocked' : 'locked';
  }
  return 'locked';
}

/** The first open level not yet completed, in order (the „Continue” target); null when all are done. */
export function nextLevel(r: GameRecord, units: readonly UnitLayout[]): string | null {
  for (const u of units) for (const id of u.levels) if (levelStatus(r, units, id) === 'unlocked') return id;
  return null;
}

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
