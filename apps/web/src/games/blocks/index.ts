/**
 * Patches („Peticele”, game id `peticele`; D-164): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's plots and units for its page, which plot opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS, weedsOf } from './engine/levels';
import { STRINGS } from './strings';
import { BlocksGame } from './ui/BlocksGame';

export { BlocksGame, type BlocksGameProps } from './ui/BlocksGame';

export const BLOCKS_GAME_ID = 'peticele';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 plots in play order, for drawing the path. */
export const BLOCKS_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal, weedsOf(l)) + (l.budget ? ` ${STRINGS[loc].budget(l.budget)}` : '')),
}));

/** Which plot opens which: the units in order, each with its plots in order (the last is its boss). */
export const BLOCKS_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const blocksModule: GameModule = {
  friend: () => import('./friend'),
  eases: 'more',
  Game: BlocksGame,
  levels: BLOCKS_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'ilinca', pose: 'wave' }, { who: 'sori', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'martinel', pose: 'think' }, { who: 'oac', pose: 'point' }] },
    { ...UNITS[2]!, tone: 'purple', friends: [{ who: 'mimi', pose: 'talk' }, { who: 'ilinca', pose: 'celebrate' }] },
  ],
  layout: BLOCKS_LAYOUT,
  endless: {
    about: {
      ro: 'Grădina nu se termină: plantează petic după petic, culege cât mai multe rânduri și bate-ți recordul.',
      en: 'The garden never ends: plant patch after patch, pick as many rows as you can and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
