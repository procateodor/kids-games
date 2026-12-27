import type { PathItem, PathNodeState } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, type Difficulty } from '@/games/kit/types';
import type { GameMeta, GameModule, LevelSummary } from '@/games/registry';
import type { HubSort } from '@/platform/hub/hubStore';
import {
  selectEndlessBest, selectGameTotals, selectLevelRecord, selectLevelStatus, selectNextLevel, type GamificationData,
} from '@/platform/gamification';

/** How far a player is in a game: levels finished, stars won (of three per level), the best endless score. */export interface GameProgress { done: number; total: number; stars: number; maxStars: number; best: number }

/**
 * A game's progress as the hub shows it, from the child's record and the registry alone (D-143): the hub lists every
 * game, so it must not load each game's levels to count them. The same numbers as `gameProgress` for a record made
 * by the game as it is.
 */
export function hubProgress(data: GamificationData, game: GameMeta): GameProgress {
  const { done, stars } = selectGameTotals(data, game.id);
  const best = Math.max(...DIFFICULTIES.map((d) => selectEndlessBest(data, game.id, d)));
  return { done, total: game.levelCount, stars, maxStars: game.levelCount * 3, best };
}

/**
 * The pace the endless card opens with, and of a run the app itself sends a child to (with no hearts, or with every level done): the one their
 * best score was made at, since the card asks them to pass that very score; before a first run, the calm one. It was
 * always the classic pace: a child who had just lost five times on Șarpele's walls met walls and a growing speed.
 */
export function ownPace(data: GamificationData, gameId: string): Difficulty {
  const best = (d: Difficulty) => selectEndlessBest(data, gameId, d);
  const top = DIFFICULTIES.reduce((a, b) => (best(b) > best(a) ? b : a));
  return best(top) > 0 ? top : 'calm';
}

/** The pace of an endless run that a quest or the shop of boosts leads to: the calm one until the child knows the game (a record of their own, or three levels). */
export function sentPace(data: GamificationData, gameId: string): Difficulty {
  const known = Object.values(data.games[gameId]?.levels ?? {}).filter((l) => l.completed).length >= 3;
  return DIFFICULTIES.some((d) => selectEndlessBest(data, gameId, d) > 0) ? ownPace(data, gameId) : known ? DEFAULT_DIFFICULTY : 'calm';
}

/** How far the child is in a game: not started, started (a level or an endless run), every level done. */
export type Status = 'new' | 'progress' | 'done';
export const statusOf = (p: GameProgress): Status => (p.total > 0 && p.done >= p.total ? 'done' : p.done > 0 || p.best > 0 ? 'progress' : 'new');

/**
 * How much a game has been played, as one number that only grows: its level plays and its endless bests added up. The
 * hub compares it with the number it saw last time to tell which games were played since (the record keeps no dates).
 */
export function activityOf(data: GamificationData, gameId: string): number {
  const record = data.games[gameId];
  if (!record) return 0;
  let n = 0;
  for (const l of Object.values(record.levels)) n += l.plays;
  for (const b of Object.values(record.endlessBest)) n += b;
  return n;
}

/** The hub's orders (D-168), remembered by the hub's store; `progress` is the default. */
export type GameSort = HubSort;

/** A game as the hub orders it: its place in the registry, its name, the child's progress, when it was last played. */
export interface HubEntry { index: number; title: string; progress: GameProgress; lastPlayed: number }

const STATUS_RANK: Record<Status, number> = { progress: 0, new: 1, done: 2 };
const share = (p: GameProgress) => (p.total > 0 ? p.done / p.total : 0);

/**
 * "By progress" (D-168), made for a child looking for "my game": the games they have started and not finished come
 * first, the one played most recently at the top (then the one they are furthest in); then the games not yet tried, in
 * the registry's order; the finished ones last, the latest first. The registry's order breaks every tie, so the list
 * never shuffles between visits.
 */
export function byProgress(a: HubEntry, b: HubEntry): number {
  const sa = statusOf(a.progress);
  const sb = statusOf(b.progress);
  if (sa !== sb) return STATUS_RANK[sa] - STATUS_RANK[sb];
  if (sa !== 'new' && a.lastPlayed !== b.lastPlayed) return b.lastPlayed - a.lastPlayed;
  if (sa === 'progress' && share(a.progress) !== share(b.progress)) return share(b.progress) - share(a.progress);
  return a.index - b.index;
}

/**
 * The hub's list in the order asked for (a new array). A–Z reads the names in the page's language; the newest are the
 * latest entries of the registry, which only ever appends.
 */
export function orderGames<T extends HubEntry>(list: readonly T[], sort: GameSort, locale: Locale): T[] {
  const out = [...list];
  if (sort === 'az') {
    const collator = new Intl.Collator(locale === 'ro' ? 'ro-RO' : 'en-GB', { sensitivity: 'base' });
    return out.sort((a, b) => collator.compare(a.title, b.title) || a.index - b.index);
  }
  if (sort === 'newest') return out.sort((a, b) => b.index - a.index);
  return out.sort(byProgress);
}

/** A game's progress on its own page, counted level by level, and the next level to play. */
export function gameProgress(data: GamificationData, game: GameMeta, module: GameModule): GameProgress & { next: LevelSummary | null } {
  let done = 0;
  let stars = 0;
  for (const l of module.levels) {
    const r = selectLevelRecord(data, game.id, l.id);
    if (r?.completed) { done += 1; stars += r.stars; }
  }
  const best = module.endless ? Math.max(...module.endless.difficulties.map((d) => selectEndlessBest(data, game.id, d.id))) : 0;
  const nextId = selectNextLevel(data, game.id, module.layout);
  return {
    done, total: module.levels.length, stars, maxStars: module.levels.length * 3, best,
    next: module.levels.find((l) => l.id === nextId) ?? null,
  };
}

/** The path's nodes for one unit: locked, available (`later`: gone round for now), the next one to play, completed, or perfect (three stars). */
export function unitItems(data: GamificationData, game: GameMeta, module: GameModule, unit: number, locale: Locale): PathItem[] {
  const next = selectNextLevel(data, game.id, module.layout);
  return module.levels.filter((l) => l.unit === unit).map((l) => {
    const status = selectLevelStatus(data, game.id, module.layout, l.id);
    const record = selectLevelRecord(data, game.id, l.id);
    const stars = record?.stars ?? 0;
    const state: PathNodeState = status === 'locked' ? 'locked'
      : status === 'completed' ? (stars >= 3 ? 'perfect' : 'completed')
      : l.id === next ? 'current' : 'available';
    return { id: l.id, kind: l.boss ? 'boss' : 'lesson', state, title: l.title[locale], ...(status === 'completed' ? { stars } : {}), ...(status === 'unlocked' && record?.skipped && { later: true }) };
  });
}
