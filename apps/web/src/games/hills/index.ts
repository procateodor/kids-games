/**
 * The Hills („Dealuri”, game id `dealuri`; D-146): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's drives and units for its page, which drive opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { HillsGame } from './ui/HillsGame';

export { HillsGame, type HillsGameProps } from './ui/HillsGame';

export const HILLS_GAME_ID = 'dealuri';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 drives in play order, for drawing the path. */
export const HILLS_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal) + (l.timeLimitSec ? ` ${STRINGS[loc].timeLimit(l.timeLimitSec)}` : '')),
}));

/** Which drive opens which: the units in order, each with its drives in order (the last is its boss). */
export const HILLS_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const hillsModule: GameModule = {
  eases: true,
  friend: () => import('./friend'),
  Game: HillsGame,
  levels: HILLS_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'mimi', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'martinel', pose: 'point' }, { who: 'oac', pose: 'think' }] },
    { ...UNITS[2]!, tone: 'blue', friends: [{ who: 'sori', pose: 'talk' }, { who: 'nori', pose: 'celebrate' }] },
  ],
  layout: HILLS_LAYOUT,
  endless: {
    about: {
      ro: 'Dealurile nu se termină: condu cât poți de departe, adună ghinde și bate-ți recordul.',
      en: 'The hills never end: drive as far as you can, gather acorns and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
