/**
 * The Tournament („Turnirul”, game id `turnirul`; D-199): the component and what the games' registry asks of a game
 * (games/registry.ts): the road's 96 matches and twelve leagues for its page, which match opens which, and the
 * camp's card.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { CHAMPIONS, PERSONALITY_NAMES } from './engine/names';
import { STRINGS } from './strings';
import { ArenaGame } from './ui/ArenaGame';

export { ArenaGame } from './ui/ArenaGame';
export type { ArenaGameProps } from './ui/ArenaGame';
export { ARENA_LEVEL_COUNT } from './count';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 96 matches in play order, for drawing the path. */
export const ARENA_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: l.boss,
  title: l.title,
  goal: both((loc) => {
    const sig = l.rival.sig >= 0 ? CHAMPIONS[l.rival.sig]! : null;
    const t = STRINGS[loc];
    return `${t.intro.rival(l.rival.name[loc], PERSONALITY_NAMES[l.rival.personality][loc])}. ${sig ? t.goalBoss(sig.sig[loc], sig.sigAbout[loc]) : t.goal()}`;
  }),
}));

/** Which match opens which: the leagues in order, each with its matches in order (the last is against its champion). */
export const ARENA_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

const TONES = ['green', 'blue', 'gold', 'purple', 'streak', 'brand'] as const;
const FRIENDS: ReadonlyArray<GameModule['units'][number]['friends']> = [
  [{ who: 'tup', pose: 'wave' }, { who: 'oac', pose: 'cheer' }],
  [{ who: 'martinel', pose: 'point' }, { who: 'tup', pose: 'talk' }],
  [{ who: 'oac', pose: 'think' }, { who: 'mimi', pose: 'wave' }],
  [{ who: 'ilinca', pose: 'talk' }, { who: 'sori', pose: 'idle' }],
  [{ who: 'nori', pose: 'think' }, { who: 'tup', pose: 'point' }],
  [{ who: 'tup', pose: 'celebrate' }, { who: 'martinel', pose: 'wave' }],
];

/**
 * The Tournament for the registry (D-199): a game made of levels only (twelve leagues of eight matches), with a camp
 * of its own on its page. A match can be lost, so it is not a gentle game; it has no endless mode.
 */
export const arenaModule: GameModule = {
  Game: ArenaGame,
  friend: () => import('./friend'),
  levels: ARENA_LEVELS,
  units: UNITS.map((u, i) => ({ ...u, tone: TONES[i % TONES.length]!, friends: FRIENDS[i % FRIENDS.length]! })),
  layout: ARENA_LAYOUT,
  camp: () => import('./camp/CampCard').then((m) => m.CampCard),
};
