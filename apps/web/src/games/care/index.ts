/**
 * Bath Time („Baia”, game id `baia`; D-191): the component and what the games' registry asks of a game
 * (games/registry.ts): the baths and units for its page and which bath opens which. A game of levels only (it has no
 * endless mode) and a gentle one (D-193): none of its baths can be lost.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary, UnitSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS, planSpots } from './engine/levels';
import { STRINGS } from './strings';
import { CareGame } from './ui/CareGame';

export { CareGame, type CareGameProps } from './ui/CareGame';

export const CARE_GAME_ID = 'baia';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 64 baths in play order, for drawing the path. Their goal: the friends to look after and their spots. */
export const CARE_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => {
  const spots = l.friends.reduce((n, f) => n + planSpots(f), 0);
  return {
    id: l.id,
    unit: l.unit,
    index: l.index,
    boss: !!l.boss,
    title: l.title,
    goal: both((loc) => (l.friends.length > 1 ? STRINGS[loc].goalFriends(l.friends.length, spots) : STRINGS[loc].goalSpots(spots))),
  };
});

/** Which bath opens which: the units in order, each with its baths in order (the last is its boss). */
export const CARE_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

/** Each unit's colour on the path and the two friends who stand by it; the colours come round again after six units. */
const PATH: ReadonlyArray<Pick<UnitSummary, 'tone' | 'friends'>> = [
  { tone: 'blue', friends: [{ who: 'tup', pose: 'wave' }, { who: 'martinel', pose: 'cheer' }] },
  { tone: 'green', friends: [{ who: 'oac', pose: 'point' }, { who: 'mimi', pose: 'think' }] },
  { tone: 'gold', friends: [{ who: 'ilinca', pose: 'talk' }, { who: 'sori', pose: 'celebrate' }] },
  { tone: 'purple', friends: [{ who: 'martinel', pose: 'wave' }, { who: 'oac', pose: 'cheer' }] },
  { tone: 'brand', friends: [{ who: 'nori', pose: 'point' }, { who: 'tup', pose: 'celebrate' }] },
  { tone: 'streak', friends: [{ who: 'mimi', pose: 'wave' }, { who: 'ilinca', pose: 'think' }] },
  { tone: 'blue', friends: [{ who: 'oac', pose: 'talk' }, { who: 'martinel', pose: 'celebrate' }] },
  { tone: 'green', friends: [{ who: 'tup', pose: 'cheer' }, { who: 'mimi', pose: 'celebrate' }] },
];

export const careModule: GameModule = {
  friend: () => import('./friend'),
  Game: CareGame,
  levels: CARE_LEVELS,
  units: UNITS.map((u, i) => ({ ...u, ...PATH[i % PATH.length]! })),
  layout: CARE_LAYOUT,
  gentle: true,
};
