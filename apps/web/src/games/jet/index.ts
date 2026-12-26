/**
 * The Jet Car („Bolidul”, game id `autostrada`; D-153): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's roads and units for its page, which road opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { JetGame } from './ui/JetGame';

export { JetGame, type JetGameProps } from './ui/JetGame';

export const JET_GAME_ID = 'bolidul';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 roads in play order, for drawing the path. */
export const JET_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal) + (l.timeLimitSec ? ` ${STRINGS[loc].timeLimit(l.timeLimitSec)}` : '')),
}));

/** Which road opens which: the units in order, each with its roads in order (the last is its boss). */
export const JET_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const jetModule: GameModule = {
  eases: 'more',
  friend: () => import('./friend'),
  Game: JetGame,
  levels: JET_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'blue', friends: [{ who: 'martinel', pose: 'point' }, { who: 'nori', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'tup', pose: 'think' }, { who: 'mimi', pose: 'wave' }] },
    { ...UNITS[2]!, tone: 'purple', friends: [{ who: 'oac', pose: 'talk' }, { who: 'sori', pose: 'celebrate' }] },
  ],
  layout: JET_LAYOUT,
  endless: {
    about: {
      ro: 'Drumul nu se termină: treci prin cât mai multe porți, adună căpșuni și bate-ți recordul.',
      en: 'The road never ends: go through as many gates as you can, gather strawberries and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
