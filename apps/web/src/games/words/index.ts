/** Words from letters („Cuvințel”, game id `cuvintel`): stage 1, not in the games' registry yet (preview.ts says how it opens). */
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS } from './engine/levels';
import { STRINGS } from './strings';
import { WordsGame } from './ui/WordsGame';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });
export const WORDS_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({ id: l.id, unit: l.unit, index: l.index, boss: !!l.boss, title: l.title, goal: both((loc) => STRINGS[loc].goal(l.board[loc].put.length)) }));

export const wordsModule: GameModule = {
  Game: WordsGame,
  levels: WORDS_LEVELS,
  units: [
    { unit: 1, title: { ro: 'Pietrele din poiană', en: 'The Meadow Stones' }, about: { ro: 'Primele cuvinte, cu trei și patru litere.', en: 'The first words, of three and four letters.' }, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'martinel', pose: 'cheer' }] },
    { unit: 3, title: { ro: 'Castelul', en: 'The Castle' }, about: { ro: 'O tablă mai mare, cu șase litere.', en: 'A larger board, with six letters.' }, tone: 'gold', friends: [{ who: 'ilinca', pose: 'think' }, { who: 'mimi', pose: 'talk' }] },
  ],
  layout: [1, 3].map((unit) => ({ id: `unit-${unit}`, levels: LEVELS.filter((l) => l.unit === unit).map((l) => l.id) })),
  endless: {
    about: { ro: 'O ladă plină cu litere: literele care se ating fac cuvinte, cuvintele sar afară și altele cad la loc.', en: 'A crate full of letters: letters that touch make words, words hop out and others tumble in.' },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({ id, name: both((l) => STRINGS[l].difficulty[id].name), about: both((l) => STRINGS[l].difficulty[id].about) })),
  },
};
