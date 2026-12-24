/** Snap! („Trosc!”, game id `trosc`): units 1 to 4, not in the games' registry yet (preview.ts says how it opens). */
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS } from './engine/levels';
import { STRINGS } from './strings';
import { SnapGame } from './ui/SnapGame';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });
export const SNAP_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({ id: l.id, unit: l.unit, index: l.index, boss: !!l.boss, title: l.title, goal: both((loc) => STRINGS[loc].goal(l.things.length, l.unit)) }));

export const snapModule: GameModule = {
  Game: SnapGame,
  eases: true,
  levels: SNAP_LEVELS,
  units: ([
    [{ ro: 'Picnicul din poiană', en: 'The Meadow Picnic' }, { ro: 'Îndoaie, trosc, împarte!', en: 'Bend, snap, share!' }, 'green', 'tup', 'martinel'],
    [{ ro: 'Focul de tabără', en: 'The Campfire' }, { ro: 'Vreascuri și coajă pentru un foc mare.', en: 'Twigs and bark for a big fire.' }, 'streak', 'martinel', 'sori'],
    [{ ro: 'Bunătăți din grădină', en: 'Garden Goodies' }, { ro: 'Mazăre, morcovi și țelina cu ațe.', en: 'Peas, carrots and stringy celery.' }, 'gold', 'ilinca', 'oac'],
    [{ ro: 'Seara de iarnă', en: 'The Winter Evening' }, { ro: 'Încet cu gheața: din ea iese un felinar.', en: 'Easy with the ice: it makes a lantern.' }, 'blue', 'nori', 'mimi'],
  ] as const).map(([title, about, tone, a, b], i) => ({ unit: i + 1, title, about, tone, friends: [{ who: a, pose: 'wave' }, { who: b, pose: 'cheer' }] })),
  layout: [1, 2, 3, 4].map((unit) => ({ id: `unit-${unit}`, levels: LEVELS.filter((l) => l.unit === unit).map((l) => l.id) })),
};
