/**
 * Splash Trail („Poteca Stropilor”, game id `stropii`; D-198): the component and what the games' registry asks of a
 * game (games/registry.ts): the path's 80 trails and ten places for its page, which trail opens which, the long
 * trail, and the camp's card.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { BOSS_NAMES } from './engine/names';
import { STRINGS } from './strings';
import { SplashGame } from './ui/SplashGame';

export { SplashGame, type SplashGameProps } from './ui/SplashGame';

export const SPLASH_GAME_ID = 'stropii';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 80 trails in play order, for drawing the path. */
export const SPLASH_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => (l.boss ? `${STRINGS[loc].goal(l.rooms.length)} ${STRINGS[loc].goalBoss(BOSS_NAMES[l.place]![loc])}` : STRINGS[loc].goal(l.rooms.length))),
}));

/** Which trail opens which: the places in order, each with its trails in order (the last ends with its big one). */
export const SPLASH_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

const TONES = ['green', 'gold', 'brand', 'blue', 'purple', 'streak'] as const;
const FRIENDS: ReadonlyArray<GameModule['units'][number]['friends']> = [
  [{ who: 'oac', pose: 'wave' }, { who: 'tup', pose: 'cheer' }],
  [{ who: 'tup', pose: 'point' }, { who: 'oac', pose: 'talk' }],
  [{ who: 'mimi', pose: 'think' }, { who: 'oac', pose: 'wave' }],
  [{ who: 'oac', pose: 'talk' }, { who: 'nori', pose: 'idle' }],
  [{ who: 'nori', pose: 'think' }, { who: 'mimi', pose: 'point' }],
  [{ who: 'tup', pose: 'celebrate' }, { who: 'mimi', pose: 'wave' }],
];

export const splashModule: GameModule = {
  Game: SplashGame,
  friend: () => import('./friend'),
  levels: SPLASH_LEVELS,
  units: UNITS.map((u, i) => ({ ...u, tone: TONES[i % TONES.length]!, friends: FRIENDS[i % FRIENDS.length]! })),
  layout: SPLASH_LAYOUT,
  endless: {
    about: {
      ro: 'Poteca lungă: cameră după cameră, o abilitate la fiecare a doua, Noroieți tot mai iuți și unul mare la fiecare a zecea.',
      en: 'The long trail: room after room, a skill every second one, quicker and quicker Mudlings and a big one every tenth.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
  camp: () => import('./camp/CampCard').then((m) => m.CampCard),
};
