import type { PathItem, PathNodeState, Tone } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { SNAKE_GAME_ID, SNAKE_LEVELS, SNAKE_UNITS, type Difficulty } from '@/games/snake';
import {
  selectLevelRecord, selectLevelStatus, selectNextLevel, type GamificationData, type UnitLayout,
} from '@/platform/gamification';

/** Snake's adventure as the gamification layer sees it: three units, the last level of each its boss. */
export const SNAKE_LAYOUT: readonly UnitLayout[] = SNAKE_UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: SNAKE_LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const UNIT_TONES: Record<1 | 2 | 3, Tone> = { 1: 'green', 2: 'blue', 3: 'purple' };

/** The route of a level, of an endless run, and back. */
export const playLevelPath = (levelId: string) => `/joaca/${SNAKE_GAME_ID}/nivel/${levelId}`;
export const playEndlessPath = (d: Difficulty) => `/joaca/${SNAKE_GAME_ID}/fara-sfarsit/${d}`;
export const GAMES_PATH = '/jocuri/';

/** The path's nodes for one unit: locked, available, the next one to play, completed, or perfect (three stars). */
export function unitItems(data: GamificationData, unit: 1 | 2 | 3, locale: Locale): PathItem[] {
  const next = selectNextLevel(data, SNAKE_GAME_ID, SNAKE_LAYOUT);
  return SNAKE_LEVELS.filter((l) => l.unit === unit).map((l) => {
    const status = selectLevelStatus(data, SNAKE_GAME_ID, SNAKE_LAYOUT, l.id);
    const stars = selectLevelRecord(data, SNAKE_GAME_ID, l.id)?.stars ?? 0;
    const state: PathNodeState = status === 'locked' ? 'locked'
      : status === 'completed' ? (stars >= 3 ? 'perfect' : 'completed')
      : l.id === next ? 'current' : 'available';
    return { id: l.id, kind: l.boss ? 'boss' : 'lesson', state, title: l.title[locale] };
  });
}

export const isDifficulty = (d: string | undefined): d is Difficulty => d === 'calm' || d === 'classic' || d === 'turbo';
