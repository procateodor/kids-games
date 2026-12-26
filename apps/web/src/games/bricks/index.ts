/**
 * The Wall („Zidul”, game id `zidul`; D-184): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's walls and units for its page, which wall opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { BricksGame } from './ui/BricksGame';

export { BricksGame, type BricksGameProps } from './ui/BricksGame';

export const BRICKS_GAME_ID = 'zidul';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });
const blocks = (layout: readonly string[]) => layout.join('').replace(/[.S]/g, '').length;

/** The 24 walls in play order, for drawing the path. */
export const BRICKS_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(blocks(l.layout)) + (l.sinkSec ? ` ${STRINGS[loc].sinks(l.sinkSec)}` : '')),
}));

/** Which wall opens which: the units in order, each with its walls in order (the last is its boss). */
export const BRICKS_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const bricksModule: GameModule = {
  eases: 'more',
  friend: () => import('./friend'),
  Game: BricksGame,
  levels: BRICKS_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'oac', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'martinel', pose: 'think' }, { who: 'mimi', pose: 'talk' }] },
    { ...UNITS[2]!, tone: 'blue', friends: [{ who: 'nori', pose: 'point' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: BRICKS_LAYOUT,
  endless: {
    about: {
      ro: 'Zid după zid, fără sfârșit: dărâmă cât mai multe, prinde cadourile și bate-ți recordul.',
      en: 'Wall after wall, without end: bring down as many as you can, catch the gifts and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
