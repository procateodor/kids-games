/**
 * The Rocket („Racheta”, game id `racheta`; D-145): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's flights and units for its page, which flight opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { RocketGame } from './ui/RocketGame';

export { RocketGame, type RocketGameProps } from './ui/RocketGame';

export const ROCKET_GAME_ID = 'racheta';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 flights in play order, for drawing the path. */
export const ROCKET_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal) + (l.timeLimitSec ? ` ${STRINGS[loc].timeLimit(l.timeLimitSec)}` : '')),
}));

/** Which flight opens which: the units in order, each with its flights in order (the last is its boss). */
export const ROCKET_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const rocketModule: GameModule = {
  eases: 'more',
  friend: () => import('./friend'),
  Game: RocketGame,
  levels: ROCKET_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'oac', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'purple', friends: [{ who: 'martinel', pose: 'think' }, { who: 'mimi', pose: 'point' }] },
    { ...UNITS[2]!, tone: 'blue', friends: [{ who: 'nori', pose: 'talk' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: ROCKET_LAYOUT,
  endless: {
    about: {
      ro: 'Cerul nu se termină: zboară cât poți de departe, prinde licurici și bate-ți recordul.',
      en: 'The sky never ends: fly as far as you can, catch fireflies and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
