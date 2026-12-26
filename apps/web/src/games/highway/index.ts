/**
 * The Highway („Autostrada”, game id `autostrada`; D-144): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's roads and units for its page, which road opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { HighwayGame } from './ui/HighwayGame';

export { HighwayGame, type HighwayGameProps } from './ui/HighwayGame';

export const HIGHWAY_GAME_ID = 'autostrada';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 roads in play order, for drawing the path. */
export const HIGHWAY_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal) + (l.timeLimitSec ? ` ${STRINGS[loc].timeLimit(l.timeLimitSec)}` : '')),
}));

/** Which road opens which: the units in order, each with its roads in order (the last is its boss). */
export const HIGHWAY_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const highwayModule: GameModule = {
  eases: 'more',
  friend: () => import('./friend'),
  Game: HighwayGame,
  levels: HIGHWAY_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'mimi', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'martinel', pose: 'point' }, { who: 'oac', pose: 'talk' }] },
    { ...UNITS[2]!, tone: 'blue', friends: [{ who: 'nori', pose: 'think' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: HIGHWAY_LAYOUT,
  endless: {
    about: {
      ro: 'Drumul nu se termină: mergi cât poți de departe, adună morcovi și bate-ți recordul.',
      en: 'The road never ends: drive as far as you can, gather carrots and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
