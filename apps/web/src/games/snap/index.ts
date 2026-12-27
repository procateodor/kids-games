/** Snap! („Trosc!”, game id `trosc`): the component and what the games' registry asks of a game (games/registry.ts). */
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS } from './engine/levels';
import { STRINGS } from './strings';
import { SnapGame } from './ui/SnapGame';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });
export const SNAP_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({ id: l.id, unit: l.unit, index: l.index, boss: !!l.boss, title: l.title, goal: both((loc) => STRINGS[loc].goal(l.things.length, l.unit)) }));

export const snapModule: GameModule = {
  friend: () => import('./friend'),
  Game: SnapGame,
  eases: true,
  levels: SNAP_LEVELS,
  units: ([
    [{ ro: 'Picnicul din poiană', en: 'The Meadow Picnic' }, { ro: 'Îndoaie, trosc, împarte!', en: 'Bend, snap, share!' }, 'green', 'tup', 'martinel'],
    [{ ro: 'Focul de tabără', en: 'The Campfire' }, { ro: 'Vreascuri și coajă pentru un foc mare.', en: 'Twigs and bark for a big fire.' }, 'streak', 'martinel', 'sori'],
    [{ ro: 'Bunătăți din grădină', en: 'Garden Goodies' }, { ro: 'Mazăre, morcovi și țelina cu ațe.', en: 'Peas, carrots and stringy celery.' }, 'gold', 'ilinca', 'oac'],
    [{ ro: 'Seara de iarnă', en: 'The Winter Evening' }, { ro: 'Încet cu gheața: din ea iese un felinar.', en: 'Easy with the ice: it makes a lantern.' }, 'blue', 'nori', 'mimi'],
    [{ ro: 'Cuibul din copac', en: 'The Nest in the Tree' }, { ro: 'Crengile verzi nu se dau bătute: încoace și încolo!', en: 'Green twigs do not give in: to and fro!' }, 'green', 'sori', 'tup'],
    [{ ro: 'Noaptea licuricilor', en: 'Firefly Night' }, { ro: 'Bețișoare care se aprind când trosnesc.', en: 'Sticks that light up when they snap.' }, 'blue', 'oac', 'ilinca'],
    [{ ro: 'Atelierul de culori', en: 'The Colour Workshop' }, { ro: 'Cretă pentru desene, lut pentru mozaic.', en: 'Chalk for drawings, clay for a mosaic.' }, 'streak', 'mimi', 'nori'],
    [{ ro: 'Marele ospăț', en: 'The Great Feast' }, { ro: 'Toți prietenii la o masă, cu tot ce ai învățat.', en: 'All the friends at one table, with all you have learned.' }, 'gold', 'tup', 'martinel'],
  ] as const).map(([title, about, tone, a, b], i) => ({ unit: i + 1, title, about, tone, friends: [{ who: a, pose: 'wave' }, { who: b, pose: 'cheer' }] })),
  layout: [1, 2, 3, 4, 5, 6, 7, 8].map((unit) => ({ id: `unit-${unit}`, levels: LEVELS.filter((l) => l.unit === unit).map((l) => l.id) })),
  endless: {
    about: { ro: 'Prietenii se așază la masă după masă și comenzile nu se mai termină: rupe curat cât mai multe și bate-ți recordul.', en: 'Friends sit down at table after table and the orders never end: snap as many as you can cleanly and beat your best.' },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({ id, name: both((l) => STRINGS[l].difficulty[id].name), about: both((l) => STRINGS[l].difficulty[id].about) })),
  },
};
