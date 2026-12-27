/**
 * Heroes of the Meadow („Eroii Poienii”, game id `eroii`; D-197): the component and what the games' registry asks of a
 * game (games/registry.ts): the road's 96 stages and twelve lands for its page, which stage opens which, the Cloud
 * Tower, and the camp's card.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { BOSS_NAMES, HERO_NAMES } from './engine/names';
import { STRINGS } from './strings';
import { HeroesGame } from './ui/HeroesGame';

export { HeroesGame, type HeroesGameProps } from './ui/HeroesGame';

export const HEROES_GAME_ID = 'eroii';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 96 stages in play order, for drawing the path: what each asks, whose badge a first win gives and who joins after it. */
export const HEROES_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => {
    const t = STRINGS[loc];
    return `${l.boss ? t.goalBoss(BOSS_NAMES[l.bossId]![loc]) : t.goal(l.rivals.length)} ${t.goalBadge(HERO_NAMES[l.badge][loc])}${l.joins ? ` ${t.goalJoins(HERO_NAMES[l.joins][loc])}` : ''}`;
  }),
}));

/** Which stage opens which: the lands in order, each with its stages in order (the last is its big Grump). */
export const HEROES_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

const TONES = ['green', 'blue', 'gold', 'purple', 'streak', 'brand'] as const;
const FRIENDS: ReadonlyArray<GameModule['units'][number]['friends']> = [
  [{ who: 'martinel', pose: 'wave' }, { who: 'tup', pose: 'cheer' }],
  [{ who: 'oac', pose: 'point' }, { who: 'ilinca', pose: 'talk' }],
  [{ who: 'ilinca', pose: 'think' }, { who: 'martinel', pose: 'point' }],
  [{ who: 'mimi', pose: 'wave' }, { who: 'tup', pose: 'talk' }],
  [{ who: 'nori', pose: 'think' }, { who: 'sori', pose: 'point' }],
  [{ who: 'sori', pose: 'celebrate' }, { who: 'martinel', pose: 'wave' }],
];

export const heroesModule: GameModule = {
  friend: () => import('./friend'),
  Game: HeroesGame,
  levels: HEROES_LEVELS,
  units: UNITS.map((u, i) => ({ ...u, tone: TONES[i % TONES.length]!, friends: FRIENDS[i % FRIENDS.length]! })),
  layout: HEROES_LAYOUT,
  endless: {
    about: {
      ro: 'Turnul norilor: urci etaj după etaj cu echipa ta. Mofturoșii sunt tot mai tari, voia bună rămâne cum era, iar la fiecare al cincilea etaj e un popas.',
      en: 'The Cloud Tower: climb floor after floor with your own team. The Grumps get stronger, your pep stays as it was, and every fifth floor is a rest.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
  camp: () => import('./camp/CampCard').then((m) => m.CampCard),
};
