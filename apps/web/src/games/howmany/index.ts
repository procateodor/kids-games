/**
 * How Many? („Câte sunt?”, game id `catesunt`; D-202): the component and what the games' registry asks of a game
 * (games/registry.ts): the levels and units for its page and which level opens which. A game of levels only (it has
 * no endless mode) and a gentle one (D-193): none of its levels can be lost.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary, UnitSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { HOSTS, HowManyGame } from './ui/HowManyGame';

export { HowManyGame, type HowManyGameProps } from './ui/HowManyGame';

export const HOWMANY_GAME_ID = 'catesunt';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 64 levels in play order, for drawing the path. Their goal: how many steps, with which numbers. */
export const HOWMANY_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.forms.length, l.lo, l.hi)),
}));

/** Which level opens which: the units in order, each with its levels in order (the last is its party). */
export const HOWMANY_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

/** Each unit's colour on the path and the two friends who stand by it: the first is the one who asks in its levels. */
const PATH: ReadonlyArray<Pick<UnitSummary, 'tone'> & { friend: UnitSummary['friends'][1] }> = [
  { tone: 'green', friend: { who: 'tup', pose: 'cheer' } },
  { tone: 'gold', friend: { who: 'mimi', pose: 'point' } },
  { tone: 'blue', friend: { who: 'oac', pose: 'think' } },
  { tone: 'purple', friend: { who: 'nori', pose: 'talk' } },
  { tone: 'brand', friend: { who: 'martinel', pose: 'cheer' } },
  { tone: 'streak', friend: { who: 'ilinca', pose: 'celebrate' } },
  { tone: 'green', friend: { who: 'tup', pose: 'think' } },
  { tone: 'gold', friend: { who: 'mimi', pose: 'celebrate' } },
];

export const howManyModule: GameModule = {
  friend: () => import('./friend'),
  Game: HowManyGame,
  levels: HOWMANY_LEVELS,
  units: UNITS.map((u, i) => ({ ...u, tone: PATH[i]!.tone, friends: [{ who: HOSTS[i]!, pose: i % 2 ? 'point' : 'wave' }, PATH[i]!.friend] })),
  layout: HOWMANY_LAYOUT,
  gentle: true,
};
