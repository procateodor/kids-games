/**
 * The Little Cloud („Norișor”, game id `autostrada`; D-154): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's skies and units for its page, which sky opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { CloudGame } from './ui/CloudGame';

export { CloudGame, type CloudGameProps } from './ui/CloudGame';

export const CLOUD_GAME_ID = 'norisor';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 skies in play order, for drawing the path. */
export const CLOUD_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal) + (l.timeLimitSec ? ` ${STRINGS[loc].timeLimit(l.timeLimitSec)}` : '')),
}));

/** Which sky opens which: the units in order, each with its skies in order (the last is its boss). */
export const CLOUD_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const cloudModule: GameModule = {
  eases: 'more',
  friend: () => import('./friend'),
  Game: CloudGame,
  levels: CLOUD_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'blue', friends: [{ who: 'nori', pose: 'wave' }, { who: 'sori', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'purple', friends: [{ who: 'oac', pose: 'think' }, { who: 'mimi', pose: 'point' }] },
    { ...UNITS[2]!, tone: 'green', friends: [{ who: 'ilinca', pose: 'talk' }, { who: 'tup', pose: 'celebrate' }] },
  ],
  layout: CLOUD_LAYOUT,
  endless: {
    about: {
      ro: 'Cerul nu se termină: treci printre cât mai mulți copaci, adună picături și bate-ți recordul.',
      en: 'The sky never ends: fly past as many trees as you can, gather raindrops and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
