/**
 * Bubbles („Bulele”, game id `bulele`; D-187): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's levels and units for its page, which level opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { BubblesGame } from './ui/BubblesGame';

export { BubblesGame, type BubblesGameProps } from './ui/BubblesGame';

export const BUBBLES_GAME_ID = 'bulele';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });
const bubbles = (layout: readonly string[]) => layout.join('').replace(/[. ]/g, '').length;

/** The 24 levels in play order, for drawing the path. */
export const BUBBLES_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.goal, bubbles(l.layout)) + (l.sinkEvery ? ` ${STRINGS[loc].sinks(l.sinkEvery)}` : '')),
}));

/** Which level opens which: the units in order, each with its levels in order (the last is its boss). */
export const BUBBLES_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const bubblesModule: GameModule = {
  friend: () => import('./friend'),
  eases: true,
  Game: BubblesGame,
  levels: BUBBLES_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'oac', pose: 'wave' }, { who: 'mimi', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'blue', friends: [{ who: 'ilinca', pose: 'think' }, { who: 'tup', pose: 'point' }] },
    { ...UNITS[2]!, tone: 'purple', friends: [{ who: 'nori', pose: 'talk' }, { who: 'oac', pose: 'celebrate' }] },
  ],
  layout: BUBBLES_LAYOUT,
  endless: {
    about: {
      ro: 'Un iaz fără sfârșit: pocnește bulele înainte să ajungă la Oac, golește iazul și bate-ți recordul.',
      en: 'A pond without end: pop the bubbles before they reach Oac, clear the pond and beat your best.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
