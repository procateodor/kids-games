/**
 * The Orchard („Livada”, game id `livada`; D-188): the component and what the games' registry asks of a game
 * (games/registry.ts): the adventure's crates and units for its page, which crate opens which, and endless.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { STRINGS } from './strings';
import { MatchGame } from './ui/MatchGame';

export { MatchGame, type MatchGameProps } from './ui/MatchGame';

export const MATCH_GAME_ID = 'livada';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 24 crates in play order, for drawing the path. */
export const MATCH_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => l.goals.map((g) => STRINGS[loc].goal(g)).join(' ')),
}));

/** Which crate opens which: the units in order, each with its crates in order (the last is its boss). */
export const MATCH_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

export const matchModule: GameModule = {
  friend: () => import('./friend'),
  eases: true,
  Game: MatchGame,
  levels: MATCH_LEVELS,
  units: [
    { ...UNITS[0]!, tone: 'green', friends: [{ who: 'mimi', pose: 'wave' }, { who: 'tup', pose: 'cheer' }] },
    { ...UNITS[1]!, tone: 'gold', friends: [{ who: 'ilinca', pose: 'think' }, { who: 'sori', pose: 'talk' }] },
    { ...UNITS[2]!, tone: 'purple', friends: [{ who: 'martinel', pose: 'point' }, { who: 'mimi', pose: 'celebrate' }] },
  ],
  layout: MATCH_LAYOUT,
  endless: {
    about: {
      ro: 'Un coș de mutări în loc de țintă: potrivirile mari și cascadele îți dau mutări înapoi. Cât de departe ajungi?',
      en: 'A basket of moves in place of a goal: big matches and chains give moves back. How far can you go?',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
};
