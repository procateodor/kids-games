/**
 * The Tower („Turnul”, game id `turnul`; D-190): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's towers and units for its page, which tower opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { StackGame } from './ui/StackGame';

export { StackGame, type StackGameProps } from './ui/StackGame';

export const STACK_GAME_ID = 'turnul';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 towers in play order, for drawing the path. */
export const STACK_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal[l.goal[0]](l.goal[1])),
}));

/** Which tower opens which: the units in order, each with its towers in order (the last is its boss). */
export const STACK_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const stackModule: GameModule = {
  eases: 'more',
  friend: () => import('./friend'),
  Game: StackGame,
  levels: STACK_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'martinel', pose: 'wave' }, { who: 'tup', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'oac', pose: 'think' }, { who: 'mimi', pose: 'talk' }] },
    { ...UNITS[2]!, tone: 'blue', friends: [{ who: 'nori', pose: 'point' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: STACK_LAYOUT,
  endless: {
    about: {
      ro: 'Un turn fără sfârșit: tot mai sus, cu un palier lat la fiecare zece etaje. Cât de sus ajungi?',
      en: 'A tower without end: higher and higher, with a wide landing every ten floors. How high can you go?',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
