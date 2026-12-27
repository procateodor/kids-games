/**
 * The Moles („Cârtițele”, game id `cartitele`; D-186): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's rounds and units for its page, which round opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { MolesGame } from './ui/MolesGame';

export { MolesGame, type MolesGameProps } from './ui/MolesGame';

export const MOLES_GAME_ID = 'cartitele';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 rounds in play order, for drawing the path. */
export const MOLES_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => `${STRINGS[loc].goal(l.goal)} ${STRINGS[loc].timeLimit(l.plan.sec)}`),
}));

/** Which round opens which: the units in order, each with its rounds in order (the last is its boss). */
export const MOLES_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const molesModule: GameModule = {
  eases: true,
  friend: () => import('./friend'),
  Game: MolesGame,
  levels: MOLES_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'ilinca', pose: 'wave' }, { who: 'tup', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'oac', pose: 'wave' }, { who: 'mimi', pose: 'talk' }] },
    { ...UNITS[2]!, tone: 'purple', friends: [{ who: 'martinel', pose: 'think' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: MOLES_LAYOUT,
  endless: {
    about: {
      ro: 'Val după val de cârtițe, fără ceas: gâdilă-le la rând, păzește morcovii și bate-ți recordul.',
      en: 'Wave after wave of moles, with no clock: tickle them in a row, guard the carrots and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
