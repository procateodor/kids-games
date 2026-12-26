/**
 * The Dash („Goana”, game id `goana`; D-165): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's paths and units for its page, which path opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { UNIT_FRUIT } from './engine/config';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { RunnerGame } from './ui/RunnerGame';

export { RunnerGame, type RunnerGameProps } from './ui/RunnerGame';

export const RUNNER_GAME_ID = 'goana';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 paths in play order, for drawing the path. */
export const RUNNER_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal, UNIT_FRUIT[l.unit]) + (l.timeLimitSec ? ` ${STRINGS[loc].timeLimit(l.timeLimitSec)}` : '')),
}));

/** Which path opens which: the units in order, each with its paths in order (the last is its boss). */
export const RUNNER_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const runnerModule: GameModule = {
  eases: 'more',
  friend: () => import('./friend'),
  Game: RunnerGame,
  levels: RUNNER_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'martinel', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'blue', friends: [{ who: 'oac', pose: 'point' }, { who: 'ilinca', pose: 'talk' }] },
    { ...UNITS[2]!, tone: 'gold', friends: [{ who: 'nori', pose: 'think' }, { who: 'tup', pose: 'celebrate' }] },
  ],
  layout: RUNNER_LAYOUT,
  endless: {
    about: {
      ro: 'Poteca nu se termină: aleargă cât mai departe, adună tot ce găsești și bate-ți recordul.',
      en: 'The path never ends: run as far as you can, gather all you find and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
