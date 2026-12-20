import type { PathItem, PathNodeState } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { DIFFICULTIES } from '@/games/kit/types';
import type { GameMeta, GameModule, LevelSummary } from '@/games/registry';
import {
  selectEndlessBest, selectGameTotals, selectLevelRecord, selectLevelStatus, selectNextLevel, type GamificationData,
} from '@/platform/gamification';

/** How far a player is in a game: levels finished, stars won (of three per level), the best endless score. */
export interface GameProgress { done: number; total: number; stars: number; maxStars: number; best: number }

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

/** A game's progress on its own page, counted level by level, and the next level to play. */
export function gameProgress(data: GamificationData, game: GameMeta, module: GameModule): GameProgress & { next: LevelSummary | null } {
  let done = 0;
  let stars = 0;
  for (const l of module.levels) {
    const r = selectLevelRecord(data, game.id, l.id);
    if (r?.completed) { done += 1; stars += r.stars; }
  }
  const best = Math.max(...module.endless.difficulties.map((d) => selectEndlessBest(data, game.id, d.id)));
  const nextId = selectNextLevel(data, game.id, module.layout);
  return {
    done, total: module.levels.length, stars, maxStars: module.levels.length * 3, best,
    next: module.levels.find((l) => l.id === nextId) ?? null,
  };
}

/** The path's nodes for one unit: locked, available, the next one to play, completed, or perfect (three stars). */
export function unitItems(data: GamificationData, game: GameMeta, module: GameModule, unit: number, locale: Locale): PathItem[] {
  const next = selectNextLevel(data, game.id, module.layout);
  return module.levels.filter((l) => l.unit === unit).map((l) => {
    const status = selectLevelStatus(data, game.id, module.layout, l.id);
    const stars = selectLevelRecord(data, game.id, l.id)?.stars ?? 0;
    const state: PathNodeState = status === 'locked' ? 'locked'
      : status === 'completed' ? (stars >= 3 ? 'perfect' : 'completed')
      : l.id === next ? 'current' : 'available';
    return { id: l.id, kind: l.boss ? 'boss' : 'lesson', state, title: l.title[locale] };
  });
}
