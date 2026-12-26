/**
 * The Harvest („Culesul”, game id `culesul`; D-185): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's harvests and units for its page, which harvest opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { CatchGame } from './ui/CatchGame';

export { CatchGame, type CatchGameProps } from './ui/CatchGame';

export const CATCH_GAME_ID = 'culesul';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 harvests in play order, for drawing the path. */
export const CATCH_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal, l.clockSec) + (l.clockSec ? ` ${STRINGS[loc].timeLimit(l.clockSec)}` : '')),
}));

/** Which harvest opens which: the units in order, each with its harvests in order (the last is its boss). */
export const CATCH_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const catchModule: GameModule = {
  eases: true,
  friend: () => import('./friend'),
  Game: CatchGame,
  levels: CATCH_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'martinel', pose: 'wave' }, { who: 'tup', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'ilinca', pose: 'think' }, { who: 'oac', pose: 'point' }] },
    { ...UNITS[2]!, tone: 'blue', friends: [{ who: 'nori', pose: 'talk' }, { who: 'martinel', pose: 'celebrate' }] },
  ],
  layout: CATCH_LAYOUT,
  endless: {
    about: {
      ro: 'Fructele cad fără sfârșit, în valuri tot mai dese: culege cât mai multe și bate-ți recordul.',
      en: 'Fruit falls without end, in ever thicker waves: pick as much as you can and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
