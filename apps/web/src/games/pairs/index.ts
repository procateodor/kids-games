/**
 * Pairs („Perechile”, game id `perechile`; D-163): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's boards and units for its page, which board opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { PairsGame } from './ui/PairsGame';

export { PairsGame, type PairsGameProps } from './ui/PairsGame';

export const PAIRS_GAME_ID = 'perechile';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 boards in play order, for drawing the path. */
export const PAIRS_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.board)
    + (l.turnLimit ? ` ${STRINGS[loc].turnLimit(l.turnLimit)}` : '')
    + (l.timeLimitSec ? ` ${STRINGS[loc].timeLimit(l.timeLimitSec)}` : '')),
}));

/** Which board opens which: the units in order, each with its boards in order (the last is its boss). */
export const PAIRS_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const pairsModule: GameModule = {
  friend: () => import('./friend'),
  eases: true,
  Game: PairsGame,
  levels: PAIRS_LEVELS,
  // the whole cast stands along the path: two friends to a unit, and Mimi, the host, comes back at the end
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'mimi', pose: 'wave' }, { who: 'tup', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'blue', friends: [{ who: 'martinel', pose: 'think' }, { who: 'ilinca', pose: 'point' }] },
    { ...UNITS[2]!, tone: 'gold', friends: [{ who: 'oac', pose: 'talk' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: PAIRS_LAYOUT,
  endless: {
    about: {
      ro: 'Tablă după tablă, tot mai mari: fă perechi una după alta fără greșeală și bate-ți recordul.',
      en: 'Board after board, each larger: make pair after pair without a mistake and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
