/**
 * The Baskets („Coșurile”, game id `cosurile`; D-166): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's puzzles and units for its page, which puzzle opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { SortGame } from './ui/SortGame';

export { SortGame, type SortGameProps } from './ui/SortGame';

export const SORT_GAME_ID = 'cosurile';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 puzzles in play order, for drawing the path. Their goal: the baskets to fill (the moves and the clock are on the start panel). */
export const SORT_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.kinds)),
}));

/** Which puzzle opens which: the units in order, each with its puzzles in order (the last is its boss). */
export const SORT_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const sortModule: GameModule = {
  friend: () => import('./friend'),
  Game: SortGame,
  levels: SORT_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'gold', friends: [{ who: 'oac', pose: 'wave' }, { who: 'martinel', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'green', friends: [{ who: 'ilinca', pose: 'think' }, { who: 'tup', pose: 'point' }] },
    { ...UNITS[2]!, tone: 'purple', friends: [{ who: 'mimi', pose: 'talk' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: SORT_LAYOUT,
  eases: true,
  endless: {
    about: {
      ro: 'Rundă după rundă, cu tot mai multe feluri de bunătăți: umple coșurile cu cât mai puține mutări și bate-ți recordul.',
      en: 'Round after round, with more and more kinds of treat: fill the baskets in as few moves as you can and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
