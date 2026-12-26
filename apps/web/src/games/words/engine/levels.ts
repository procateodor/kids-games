import type { Text } from '../../kit/types';
import type { LevelDef } from './types';

/**
 * The path: eight units of eight, each unit with an idea of its own (picture words; the crossing; the missing letter;
 * the golden letter; words of syllables; families; a friend's sentence; mirrors and ladders), a visit to the crate in
 * the middle and a feast at its end. What is on the table is written a language at a time in rounds/; here is what both
 * have the same: the names and what a level asks.
 */

/** The seconds of quiet before a friend points, by unit: a child who reads has found the word by then, a child who is learning has tried. */
const PATIENCE = [9, 14, 16, 18, 20, 22, 24, 26];
/** The leaves of the twig: hard to lose them all at first, and possible later. */
const LEAVES = [12, 12, 10, 5, 4, 4, 3, 3];
/** Levels where trying is most of the play have a leaf more than their unit. */
const LEAFIER = ['u7-6', 'u7-7', 'u7-8', 'u8-3', 'u8-5', 'u8-6', 'u8-7'];
/** Tries that may find nothing, for the star. */
const MISSES = [4, 4, 4, 4, 4, 4, 4, 5];
/** Levels where a friend may be asked so often before the star is gone: any word goes there, or the words are long, and a child who learns to read asks. */
const ASKS: Readonly<Record<string, number>> = { 'u3-1': 1, 'u3-2': 1, 'u3-4': 1, 'u3-5': 1, 'u4-1': 2, 'u4-2': 2, 'u4-4': 2, 'u4-5': 2, 'u5-1': 1, 'u5-3': 1, 'u5-4': 1, 'u5-5': 1, 'u5-6': 2, 'u5-7': 1, 'u5-8': 1, 'u6-4': 3, 'u6-6': 1, 'u7-1': 3, 'u7-2': 2, 'u7-4': 2, 'u7-5': 2, 'u7-6': 2, 'u8-3': 3, 'u8-4': 3 };
const GIVEN = [1, 1, 0, 0, 0, 1, 0, 1];

/** What an idea is, said once where it is new and again where it comes back alone. */
export const TIPS = {
  draw: { ro: 'Trage o linie prin litere, de la prima la ultima.', en: 'Draw a line through the letters, from the first to the last.' },
  jar: { ro: 'Un cuvânt bun care nu e pe tablă sare în borcan.', en: 'A good word that is not on the board hops into the jar.' },
  crate: { ro: 'În ladă se leagă doar literele care se ating.', en: 'In the crate only letters that touch can join.' },
  cross: { ro: 'Unde se întâlnesc două cuvinte, litera e aceeași.', en: 'Where two words meet, the letter is the same.' },
  low: { ro: 'Fiecare cuvânt scoate pietre. Cele lungi scot mai multe.', en: 'Every word takes stones away. Long ones take more.' },
  gap: { ro: 'Fiecărui cuvânt îi lipsește o literă. Atinge-o pe cea bună.', en: 'Each word lacks one letter. Tap the right one.' },
  gold: { ro: 'Orice cuvânt e bun. Cel cu litera aurie face cât două.', en: 'Any word will do. One with the golden letter counts as two.' },
  out: { ro: 'Fă cuvinte care trec prin literele aurii.', en: 'Make words that go through the golden letters.' },
  parts: { ro: 'Pe fiecare piatră stă o silabă. Leagă-le pe rând.', en: 'Each stone holds a part of a word. Join them in order.' },
  long: { ro: 'Aici se numără cuvintele de patru litere sau mai lungi.', en: 'Here words of four letters or more are counted.' },
  joker: { ro: 'Buburuza ține loc de orice literă. Treci linia și prin ea!', en: 'The ladybird stands for any letter. Draw the line through her too!' },
  family: { ro: 'Semnul spune din ce familie sunt cuvintele.', en: 'The sign tells which family the words belong to.' },
  animals: { ro: 'Orice cuvânt e bun, iar un animal face cât două.', en: 'Any word will do, and an animal counts as two.' },
  say: { ro: 'Citește propoziția și fă cuvântul care lipsește.', en: 'Read the sentence and make the word that is missing.' },
  mirror: { ro: 'Citește cuvântul de la coadă la cap, ca în oglindă.', en: 'Read the word from its end to its beginning, as in a mirror.' },
  ladder: { ro: 'Pe scară se schimbă o singură literă la fiecare treaptă.', en: 'On the ladder one letter changes at every step.' },
  feast: { ro: 'Începe cu poza pe care o știi cel mai bine.', en: 'Begin with the picture that you know best.' },
} as const satisfies Record<string, Text>;

/** Name, tip, and words for the jar (0: the star asks to do without help). */
type Row = readonly [ro: string, en: string, tip: keyof typeof TIPS, more: number];
const ROWS: readonly (readonly Row[])[] = [
  [['Primul cuvânt', 'The First Word', 'draw', 0], ['Încă două', 'Two More', 'draw', 0], ['Patru pietre', 'Four Stones', 'jar', 0], ['Două table', 'Two Boards', 'draw', 0], ['Pietre și poze', 'Stones and Pictures', 'jar', 0], ['Lada cu litere', 'The Crate of Letters', 'crate', 0], ['Pe potecă', 'Along the Path', 'draw', 0], ['Sărbătoarea poienii', 'The Meadow Feast', 'feast', 0]],
  [['Trei se întâlnesc', 'Three Meet', 'cross', 0], ['Pe malul apei', 'By the Water', 'cross', 0], ['Litera de la colț', 'The Corner Letter', 'jar', 0], ['Ieși din ladă!', 'Out of the Crate!', 'low', 0], ['Podul de cuvinte', 'The Bridge of Words', 'jar', 1], ['Pietre ude', 'Wet Stones', 'cross', 0], ['Sar broaștele', 'Hopping Frogs', 'jar', 1], ['Sărbătoarea pârâului', 'The Stream Feast', 'feast', 1]],
  [['Litera pierdută', 'The Lost Letter', 'gap', 0], ['La început sau în mijloc', 'First or Middle', 'gap', 0], ['Coșul cu fructe', 'The Fruit Basket', 'gap', 1], ['Semne mici', 'Small Signs', 'gap', 0], ['Lada din livadă', 'The Orchard Crate', 'low', 0], ['Sub măr', 'Under the Tree', 'gap', 1], ['Frunze și litere', 'Leaves and Letters', 'gap', 1], ['Sărbătoarea livezii', 'The Orchard Feast', 'feast', 1]],
  [['Litera aurie', 'The Golden Letter', 'gold', 0], ['Spice și cuvinte', 'Wheat and Words', 'gold', 0], ['Aur pe câmp', 'Gold in the Field', 'gold', 1], ['Scoate aurul', 'Let the Gold Out', 'out', 0], ['De două ori', 'Twice as Good', 'gold', 0], ['Moara de vânt', 'The Windmill', 'gold', 1], ['Căpița de fân', 'The Haystack', 'gold', 1], ['Sărbătoarea câmpului', 'The Field Feast', 'feast', 1]],
  [['Bucăți de cuvinte', 'Parts of Words', 'parts', 0], ['Pas cu pas', 'Step by Step', 'parts', 0], ['Cuvinte lungi', 'Long Words', 'parts', 0], ['Lada din pădure', 'The Forest Crate', 'joker', 0], ['Trei odată', 'Three at Once', 'parts', 0], ['Luminiș', 'The Glade', 'parts', 0], ['Pe sub brazi', 'Under the Firs', 'parts', 0], ['Sărbătoarea pădurii', 'The Forest Feast', 'feast', 0]],
  [['Cine locuiește aici?', 'Who Lives Here?', 'family', 1], ['Cerul și masa', 'Sky and Table', 'family', 1], ['De la cap la talpă', 'From Head to Toe', 'family', 1], ['Animale în ladă', 'Animals in the Crate', 'animals', 0], ['Haine și cozi', 'Coats and Tails', 'family', 1], ['Afară ninge', 'Snow Outside', 'family', 0], ['Ghiozdanul', 'The School Bag', 'family', 1], ['Sărbătoarea fermei', 'The Farm Feast', 'feast', 2]],
  [['Vorba prietenului', 'A Friend Says', 'say', 0], ['Ce lipsește?', 'What Is Missing?', 'say', 0], ['Povești la sobă', 'Stories by the Stove', 'say', 2], ['Lada din zăpadă', 'The Snowy Crate', 'long', 0], ['Fulgi și vorbe', 'Flakes and Words', 'say', 0], ['Lână moale', 'Soft Wool', 'say', 0], ['La masă', 'At the Table', 'say', 2], ['Sărbătoarea iernii', 'The Winter Feast', 'feast', 3]],
  [['Oglinda', 'The Mirror', 'mirror', 2], ['Scara din turn', 'The Tower Stairs', 'ladder', 2], ['Ușa secretă', 'The Secret Door', 'mirror', 0], ['Comoara', 'The Treasure', 'out', 0], ['O literă altfel', 'One Letter Changed', 'ladder', 2], ['Regele spune', 'The King Says', 'say', 2], ['Turnul cel înalt', 'The Tall Tower', 'ladder', 2], ['Sărbătoarea cea mare', 'The Great Feast', 'feast', 3]],
];

export const LEVELS: readonly LevelDef[] = ROWS.flatMap((rows, u) => rows.map(([ro, en, tip, more], i): LevelDef => ({
  id: `u${u + 1}-${i + 1}`, unit: u + 1, index: i + 1, title: { ro, en }, idea: tip, tip: TIPS[tip], ...(i === 7 ? { boss: true } : {}),
  leaves: LEAVES[u]! + (LEAFIER.includes(`u${u + 1}-${i + 1}`) ? 1 : 0), grow: u < 6 ? 'word' : 'board', misses: MISSES[u]!, more, asks: ASKS[`u${u + 1}-${i + 1}`] ?? 0, tells: !u, patience: u + i ? PATIENCE[u]! : 1.2, given: GIVEN[u]!,
})));
export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
