/**
 * Sky Guardians („Paznicii Cerului”, game id `paznicii`; D-200): the component and what the games' registry asks of a
 * game (games/registry.ts): the journey's 96 stages and twelve skies for its page, which stage opens which, endless,
 * and the camp's card.
 */
import type { UnitLayout } from '@/platform/gamification';
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS, UNITS } from './engine/levels';
import { BOSS_NAMES } from './engine/names';
import { STRINGS } from './strings';
import { GuardiansGame } from './ui/GuardiansGame';

export { GuardiansGame, type GuardiansGameProps } from './ui/GuardiansGame';

export const GUARDIANS_GAME_ID = 'paznicii';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });

/** The 96 stages in play order, for drawing the path. */
export const GUARDIANS_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({
  id: l.id,
  unit: l.unit,
  index: l.index,
  boss: !!l.boss,
  title: l.title,
  goal: both((loc) => (l.boss ? `${STRINGS[loc].goal(l.waves.length)} ${STRINGS[loc].goalBoss(BOSS_NAMES[l.sky]![loc])}` : STRINGS[loc].goal(l.waves.length))),
}));

/** Which stage opens which: the skies in order, each with its stages in order (the last is its big cloud). */
export const GUARDIANS_LAYOUT: readonly UnitLayout[] = UNITS.map((u) => ({
  id: `unit-${u.unit}`,
  levels: LEVELS.filter((l) => l.unit === u.unit).map((l) => l.id),
}));

const TONES = ['green', 'blue', 'gold', 'purple', 'streak', 'brand'] as const;
const FRIENDS: ReadonlyArray<GameModule['units'][number]['friends']> = [
  [{ who: 'sori', pose: 'wave' }, { who: 'tup', pose: 'cheer' }],
  [{ who: 'oac', pose: 'point' }, { who: 'sori', pose: 'talk' }],
  [{ who: 'mimi', pose: 'think' }, { who: 'martinel', pose: 'wave' }],
  [{ who: 'ilinca', pose: 'talk' }, { who: 'nori', pose: 'idle' }],
  [{ who: 'nori', pose: 'think' }, { who: 'sori', pose: 'point' }],
  [{ who: 'tup', pose: 'celebrate' }, { who: 'mimi', pose: 'wave' }],
];

export const guardiansModule: GameModule = {
  Game: GuardiansGame,
  friend: () => import('./friend'),
  levels: GUARDIANS_LEVELS,
  units: UNITS.map((u, i) => ({ ...u, tone: TONES[i % TONES.length]!, friends: FRIENDS[i % FRIENDS.length]! })),
  layout: GUARDIANS_LAYOUT,
  eases: true,
  endless: {
    about: {
      ro: 'Cerul fără sfârșit: valuri din toate cele douăsprezece ceruri, tot mai iuți, și un nor mare la fiecare al zecelea.',
      en: 'The endless sky: waves from all twelve skies, quicker and quicker, and a big cloud every tenth one.',
    },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({
      id,
      name: both((loc) => STRINGS[loc].difficulty[id].name),
      about: both((loc) => STRINGS[loc].difficulty[id].about),
    })),
  },
  camp: () => import('./camp/CampCard').then((m) => m.CampCard),
};
