/** Snap! („Trosc!”, game id `trosc`): stage 1, not in the games' registry yet (preview.ts says how it opens). */
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS } from './engine/levels';
import { STRINGS } from './strings';
import { SnapGame } from './ui/SnapGame';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });
export const SNAP_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({ id: l.id, unit: l.unit, index: l.index, boss: false, title: l.title, goal: both((loc) => STRINGS[loc].goal(l.things.length)) }));

export const snapModule: GameModule = {
  Game: SnapGame,
  levels: SNAP_LEVELS,
  units: [
    { unit: 1, title: { ro: 'Primul picnic', en: 'The First Picnic' }, about: { ro: 'Îndoaie, trosc, împarte!', en: 'Bend, snap, share!' }, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'martinel', pose: 'cheer' }] },
    { unit: 2, title: { ro: 'Bancul de probă', en: 'The Bench' }, about: { ro: 'Câte un nivel pentru fiecare regulă.', en: 'One level for each rule.' }, tone: 'gold', friends: [{ who: 'oac', pose: 'think' }, { who: 'mimi', pose: 'talk' }] },
  ],
  layout: [1, 2].map((unit) => ({ id: `unit-${unit}`, levels: LEVELS.filter((l) => l.unit === unit).map((l) => l.id) })),
};
