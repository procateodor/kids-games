/**
 * Bits and Pieces („Bucățele”, game id `bucatele`; D-203): the component and what the games' registry asks of a
 * game (games/registry.ts): the levels and units for its page and which level opens which. A game of levels only
 * (it has no endless mode) and a gentle one (D-193): none of its levels can be lost.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary, UnitSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { PICTURES } from './engine/pictures';
import { STRINGS } from './strings';
import { HOSTS, PiecesGame } from './ui/PiecesGame';

export { PiecesGame, type PiecesGameProps } from './ui/PiecesGame';

export const PIECES_GAME_ID = 'bucatele';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 64 levels in play order, for drawing the path. Their goal: how many pieces, and how the picture is drawn. */
export const PIECES_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => STRINGS[loc].goal(PICTURES[l.picture]!.rows.length, l.outline, l.turned)),
}));

/** Which level opens which: the units in order, each with its levels in order (the last is its big picture). */
export const PIECES_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

/** Each unit's colour on the path and the two friends who stand by it: the first is the one who asks in its levels. */
const PATH: ReadonlyArray<Pick<UnitSummary, 'tone'> & { friend: UnitSummary['friends'][1] }> = [
  { tone: 'green', friend: { who: 'tup', pose: 'cheer' } },
  { tone: 'gold', friend: { who: 'ilinca', pose: 'point' } },
  { tone: 'blue', friend: { who: 'martinel', pose: 'think' } },
  { tone: 'purple', friend: { who: 'oac', pose: 'talk' } },
  { tone: 'brand', friend: { who: 'mimi', pose: 'cheer' } },
  { tone: 'streak', friend: { who: 'sori', pose: 'celebrate' } },
  { tone: 'green', friend: { who: 'nori', pose: 'think' } },
  { tone: 'gold', friend: { who: 'tup', pose: 'celebrate' } },
];

export const piecesModule: GameModule = {
  friend: () => import('./friend'),
  Game: PiecesGame,
  levels: PIECES_LEVELS,
  units: UNITS.map((u, i) => ({ ...u, tone: PATH[i]!.tone, friends: [{ who: HOSTS[i]!, pose: i % 2 ? 'point' : 'wave' }, PATH[i]!.friend] })),
  layout: PIECES_LAYOUT,
  gentle: true,
};
