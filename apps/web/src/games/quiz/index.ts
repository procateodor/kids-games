/**
 * Bright Sparks („Isteții”, game id `istetii`; D-196): the component and what the games' registry asks of a game
 * (games/registry.ts): the rounds and units for its page and which round opens which. A game of levels only (it has
 * no endless mode). Not a gentle one: a round needs five right answers of seven, and can be tried again.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { castOf } from './cast';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { QuizGame, readyBank } from './ui/QuizGame';

export { QuizGame, type QuizGameProps } from './ui/QuizGame';

export const QUIZ_GAME_ID = 'istetii';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 96 rounds in play order, for drawing the path. Their goal: how many right answers win. */
export const QUIZ_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(l.need, l.questions)),
}));

/** Which round opens which: the units in order, each with its rounds in order (the last is its big round). */
export const QUIZ_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const quizModule: GameModule = {
  brings: readyBank,
  friend: () => import('./friend'),
  Game: QuizGame,
  levels: QUIZ_LEVELS,
  // each unit's colour on the path and the two friends beside it: its host and the friend who gives the hint
  units: UNITS.map((u) => {
    const c = castOf(u.unit);
    return { ...u, tone: c.tone, friends: [{ who: c.host, pose: c.poses[0] }, { who: c.friend, pose: c.poses[1] }] as const };
  }),
  layout: QUIZ_LAYOUT,
  eases: 'more',
};
