/**
 * The Pantry („Cămara”, game id `camara`; D-192): the component and what the games' registry asks of a game
 * (games/registry.ts): the levels and units for its page and which level opens which. A game of levels only (it has
 * no endless mode) and a gentle one (D-193): none of its levels can be lost.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary, UnitSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { levelThings } from './engine/config';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { TidyGame } from './ui/TidyGame';

export { TidyGame, type TidyGameProps } from './ui/TidyGame';

export const TIDY_GAME_ID = 'camara';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 64 levels in play order, for drawing the path. Their goal: the things to put away, and where they come from. */
export const TIDY_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(levelThings(l)) + (l.rounds.some((d) => d.shelf) ? ` ${STRINGS[loc].onShelf}` : '')),
}));

/** Which level opens which: the units in order, each with its levels in order (the last is its boss). */
export const TIDY_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

/** Each unit's colour on the path and the two friends who stand by it; the colours come round again. Ilinca, whose pantry it is, opens and closes the path. */
const PATH: ReadonlyArray<Pick<UnitSummary, 'tone' | 'friends'>> = [
  { tone: 'green', friends: [{ who: 'ilinca', pose: 'wave' }, { who: 'tup', pose: 'cheer' }] },
  { tone: 'gold', friends: [{ who: 'martinel', pose: 'think' }, { who: 'mimi', pose: 'point' }] },
  { tone: 'blue', friends: [{ who: 'oac', pose: 'point' }, { who: 'nori', pose: 'talk' }] },
  { tone: 'purple', friends: [{ who: 'sori', pose: 'celebrate' }, { who: 'ilinca', pose: 'think' }] },
  { tone: 'brand', friends: [{ who: 'tup', pose: 'wave' }, { who: 'martinel', pose: 'cheer' }] },
  { tone: 'streak', friends: [{ who: 'mimi', pose: 'talk' }, { who: 'oac', pose: 'celebrate' }] },
  { tone: 'green', friends: [{ who: 'nori', pose: 'think' }, { who: 'sori', pose: 'point' }] },
  { tone: 'gold', friends: [{ who: 'ilinca', pose: 'cheer' }, { who: 'tup', pose: 'celebrate' }] },
];

export const tidyModule: GameModule = {
  friend: () => import('./friend'),
  Game: TidyGame,
  levels: TIDY_LEVELS,
  units: UNITS.map((u, i) => ({ ...u, ...PATH[i % PATH.length]! })),
  layout: TIDY_LAYOUT,
  gentle: true,
};
