/**
 * Snake („Șarpele”, game id `sarpele`): the component, the adventure's map data for the games page, and the outcome a
 * finished run reports.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule } from '../registry';
import { LEVELS, UNITS } from './engine/levels';
import { ENDLESS } from './engine/config';
import { STRINGS } from './strings';
import { SnakeGame } from './ui/SnakeGame';
import type { Difficulty, Goal, Locale, PowerKind, Text } from './engine/types';

export { SnakeGame, type SnakeGameProps } from './ui/SnakeGame';
export type { SnakeOutcome, Difficulty, Locale as SnakeLocale, Mode as SnakeMode, CrashCause } from './engine/types';
export { XP as SNAKE_XP } from './engine/scoring';

export const SNAKE_GAME_ID = 'sarpele';

export interface SnakeLevelSummary {
  id: string;
  unit: 1 | 2 | 3;
  /** 1..8 within the unit. */
  index: number;
  boss: boolean;
  title: Text;
  /** The goal in a line, per language ("Mănâncă 5 mere."). */
  goal: Text;
  goalKind: Goal['kind'];
  timeLimitSec: number | null;
  /** What shows up in the level, for badges on the path. */
  features: Array<'portals' | 'powerUps' | 'poison' | 'patrollers' | 'timer'>;
  powerUps: readonly PowerKind[];
}

const gemsIn = (map: readonly string[]) => map.join('').match(/[K1-9]/g)?.length ?? 0;
const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 adventure levels in play order, for drawing the level path. */
export const SNAKE_LEVELS: readonly SnakeLevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal, gemsIn(l.map)) + (l.timeLimitSec ? ` ${STRINGS[loc].timeLimit(l.timeLimitSec)}` : '')),
  goalKind: l.goal.kind,
  timeLimitSec: l.timeLimitSec ?? null,
  features: [
    ...(l.map.some((r) => /[a-f]/i.test(r.replace(/[SK.#1-9]/g, ''))) ? ['portals' as const] : []),
    ...(l.powerUps?.length ? ['powerUps' as const] : []),
    ...(l.poison ? ['poison' as const] : []),
    ...(l.patrollers?.length ? ['patrollers' as const] : []),
    ...(l.timeLimitSec ? ['timer' as const] : []),
  ],
  powerUps: l.powerUps ?? [],
}));

/** The three units: number, title and a line about them. */
export const SNAKE_UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = UNITS;

/** Endless difficulties with their names, a line each and the scores for 1–3 stars. */
export const SNAKE_DIFFICULTIES: ReadonlyArray<{ id: Difficulty; name: Text; about: Text; starsAt: readonly [number, number, number] }> =
  (['calm', 'classic', 'turbo'] as const).map((id) => ({
    id,
    name: both((loc) => STRINGS[loc].difficulty[id].name),
    about: both((loc) => STRINGS[loc].difficulty[id].about),
    starsAt: ENDLESS[id].starsAt,
  }));

/** The game's name per language. */
export const SNAKE_TITLE: Text = both((loc) => STRINGS[loc].game);

/** Snake's adventure as the gamification layer sees it: three units, the last level of each its boss. */
export const SNAKE_LAYOUT: readonly UnitLayout[] = SNAKE_UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: SNAKE_LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

/**
 * Snake as the registry hands it to the game's page and the play screen (D-143, games/registry.ts): the game, its
 * levels and units (each unit's colour and the two friends beside its path), which level opens which, and endless.
 */
export const snakeModule: GameModule = {
  eases: 'more',
  friend: () => import('./friend'),
  Game: SnakeGame,
  levels: SNAKE_LEVELS,
  units: [
    { ...SNAKE_UNITS[0]!, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'oac', pose: 'cheer' }] },
    { ...SNAKE_UNITS[1]!, tone: 'blue', friends: [{ who: 'martinel', pose: 'point' }, { who: 'mimi', pose: 'talk' }] },
    { ...SNAKE_UNITS[2]!, tone: 'purple', friends: [{ who: 'ilinca', pose: 'think' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: SNAKE_LAYOUT,
  endless: {
    about: {
      ro: 'Șarpele clasic: crește cât poți, prinde puterile speciale și bate-ți recordul.',
      en: 'Classic snake: grow as long as you can, grab the power-ups and beat your best.',
    },
    difficulties: SNAKE_DIFFICULTIES,
  },
};
