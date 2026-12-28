/** Words from letters („Cuvințel”, game id `cuvintel`): levels in eight places and an endless crate of letters. */
import type { GameModule, LevelSummary } from '../registry';
import type { Locale, Text } from '../kit/types';
import { LEVELS } from './engine/levels';
import { STRINGS, type Idea } from './strings';
import { fetchTable } from './ui/table';
import { WordsGame } from './ui/WordsGame';

const both = (f: (l: Locale) => string): Text => ({ ro: f('ro'), en: f('en') });
export const WORDS_LEVELS: readonly LevelSummary[] = LEVELS.map((l) => ({ id: l.id, unit: l.unit, index: l.index, boss: !!l.boss, title: l.title, goal: both((loc) => STRINGS[loc].goals[l.idea as Idea]) }));

export const wordsModule: GameModule = {
  brings: fetchTable,
  friend: () => import('./friend'),
  Game: WordsGame,
  levels: WORDS_LEVELS,
  units: [
    { unit: 1, title: { ro: 'Pietrele din poiană', en: 'The Meadow Stones' }, about: { ro: 'Primele cuvinte, scurte și cu poze.', en: 'The first words, short and with pictures.' }, tone: 'green', friends: [{ who: 'tup', pose: 'wave' }, { who: 'mimi', pose: 'cheer' }] },
    { unit: 2, title: { ro: 'Scoicile din pârâu', en: 'The Stream Shells' }, about: { ro: 'Cuvintele se întâlnesc într-o literă.', en: 'Words meet in a letter.' }, tone: 'blue', friends: [{ who: 'oac', pose: 'wave' }, { who: 'nori', pose: 'talk' }] },
    { unit: 3, title: { ro: 'Livada', en: 'The Orchard' }, about: { ro: 'Fiecărui cuvânt îi lipsește o literă.', en: 'Every word lacks a letter.' }, tone: 'brand', friends: [{ who: 'mimi', pose: 'think' }, { who: 'tup', pose: 'cheer' }] },
    { unit: 4, title: { ro: 'Câmpul cu moară', en: 'The Windmill Field' }, about: { ro: 'Litera aurie face cât două cuvinte.', en: 'The golden letter is worth two words.' }, tone: 'gold', friends: [{ who: 'martinel', pose: 'cheer' }, { who: 'sori', pose: 'wave' }] },
    { unit: 5, title: { ro: 'Pădurea cu silabe', en: 'The Forest of Parts' }, about: { ro: 'Pe fiecare piatră stă o silabă.', en: 'Each stone holds a part of a word.' }, tone: 'green', friends: [{ who: 'martinel', pose: 'think' }, { who: 'ilinca', pose: 'talk' }] },
    { unit: 6, title: { ro: 'Ferma cu nasturi', en: 'The Button Farm' }, about: { ro: 'Cuvinte din aceeași familie.', en: 'Words of one family.' }, tone: 'streak', friends: [{ who: 'mimi', pose: 'wave' }, { who: 'oac', pose: 'cheer' }] },
    { unit: 7, title: { ro: 'Satul de iarnă', en: 'The Winter Village' }, about: { ro: 'Prietenii spun o vorbă căreia îi lipsește un cuvânt.', en: 'The friends say something that lacks a word.' }, tone: 'blue', friends: [{ who: 'nori', pose: 'talk' }, { who: 'tup', pose: 'think' }] },
    { unit: 8, title: { ro: 'Castelul oglinzilor', en: 'The Castle of Mirrors' }, about: { ro: 'Cuvinte în oglindă și scări de litere.', en: 'Mirror words and ladders of letters.' }, tone: 'purple', friends: [{ who: 'ilinca', pose: 'think' }, { who: 'martinel', pose: 'cheer' }] },
  ],
  layout: [1, 2, 3, 4, 5, 6, 7, 8].map((unit) => ({ id: `unit-${unit}`, levels: LEVELS.filter((l) => l.unit === unit).map((l) => l.id) })),
  eases: 'new',
  endless: {
    about: { ro: 'O ladă plină cu litere: literele care se ating fac cuvinte, cuvintele sar afară și altele cad la loc. Șase cuvinte fără încercări goale aduc o buburuză, care ține loc de orice literă.', en: 'A crate full of letters: letters that touch make words, words hop out and others tumble in. Six words with no empty try bring a ladybird, who stands for any letter.' },
    difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({ id, name: both((l) => STRINGS[l].difficulty[id].name), about: both((l) => STRINGS[l].difficulty[id].about) })),
  },
};
