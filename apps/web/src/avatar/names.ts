import type { Locale } from '@poiana/shared';

/**
 * A character's name, turned out of two lists of kind words with the arrows („Vulpița Curajoasă”, "Brave Fox"). Nothing
 * is typed, so there is nothing personal in it, and any two words make a name that may stand on a classroom's screen.
 * The names are creatures of the meadow, never "the boy" or "the girl": the word before or after them agrees with the
 * creature (Romanian), not with the child. Kept as two ids; the words are looked up here, in the page's language.
 */
export interface NickName { noun: string; word: string }

type Noun = readonly [id: string, ro: string, gender: 'm' | 'f', en: string];
type Word = readonly [id: string, masculine: string, feminine: string, en: string];

const NOUN_LIST: readonly Noun[] = [
  ['fox', 'Vulpița', 'f', 'Fox'],
  ['bear', 'Ursulețul', 'm', 'Bear'],
  ['bunny', 'Iepurașul', 'm', 'Bunny'],
  ['cat', 'Pisica', 'f', 'Cat'],
  ['dog', 'Cățelul', 'm', 'Puppy'],
  ['owl', 'Bufnița', 'f', 'Owl'],
  ['dragon', 'Dragonul', 'm', 'Dragon'],
  ['unicorn', 'Unicornul', 'm', 'Unicorn'],
  ['frog', 'Broscuța', 'f', 'Frog'],
  ['robot', 'Robotul', 'm', 'Robot'],
  ['hedgehog', 'Ariciul', 'm', 'Hedgehog'],
  ['squirrel', 'Veverița', 'f', 'Squirrel'],
  ['lion', 'Leul', 'm', 'Lion'],
  ['ladybug', 'Buburuza', 'f', 'Ladybug'],
  ['dolphin', 'Delfinul', 'm', 'Dolphin'],
  ['turtle', 'Țestoasa', 'f', 'Turtle'],
  ['wolf', 'Lupul', 'm', 'Wolf'],
  ['bee', 'Albina', 'f', 'Bee'],
  ['penguin', 'Pinguinul', 'm', 'Penguin'],
  ['deer', 'Căprioara', 'f', 'Deer'],
  ['firefly', 'Licuriciul', 'm', 'Firefly'],
  ['swan', 'Lebăda', 'f', 'Swan'],
  ['otter', 'Vidra', 'f', 'Otter'],
  ['comet', 'Cometa', 'f', 'Comet'],
  ['lamb', 'Mielușelul', 'm', 'Lamb'],
  ['monkey', 'Maimuțica', 'f', 'Monkey'],
  ['elephant', 'Elefantul', 'm', 'Elephant'],
  ['axolotl', 'Axolotlul', 'm', 'Axolotl'],
  ['dino', 'Dinozaurul', 'm', 'Dinosaur'],
  ['monster', 'Monstrulețul', 'm', 'Monster'],
];

const WORD_LIST: readonly Word[] = [
  ['merry', 'Vesel', 'Veselă', 'Merry'],
  ['brave', 'Curajos', 'Curajoasă', 'Brave'],
  ['clever', 'Isteț', 'Isteață', 'Clever'],
  ['playful', 'Jucăuș', 'Jucăușă', 'Playful'],
  ['quick', 'Iute', 'Iute', 'Quick'],
  ['gentle', 'Blând', 'Blândă', 'Gentle'],
  ['magic', 'Fermecat', 'Fermecată', 'Magic'],
  ['friendly', 'Prietenos', 'Prietenoasă', 'Friendly'],
  ['strong', 'Puternic', 'Puternică', 'Strong'],
  ['sparkling', 'Sclipitor', 'Sclipitoare', 'Sparkling'],
  ['funny', 'Hazliu', 'Hazlie', 'Funny'],
  ['lively', 'Zglobiu', 'Zglobie', 'Lively'],
  ['dreamy', 'Visător', 'Visătoare', 'Dreamy'],
  ['bold', 'Viteaz', 'Vitează', 'Bold'],
  ['golden', 'Auriu', 'Aurie', 'Golden'],
  ['curious', 'Curios', 'Curioasă', 'Curious'],
  ['busy', 'Harnic', 'Harnică', 'Busy'],
  ['starry', 'Înstelat', 'Înstelată', 'Starry'],
  ['kind', 'Darnic', 'Darnică', 'Kind'],
  ['lucky', 'Norocos', 'Norocoasă', 'Lucky'],
  ['bright', 'Luminos', 'Luminoasă', 'Bright'],
  ['caring', 'Grijuliu', 'Grijulie', 'Caring'],
  ['patient', 'Răbdător', 'Răbdătoare', 'Patient'],
  ['wonderful', 'Minunat', 'Minunată', 'Wonderful'],
];

export const NOUNS: readonly string[] = NOUN_LIST.map((n) => n[0]);
export const WORDS: readonly string[] = WORD_LIST.map((w) => w[0]);

const nounOf = (id: string): Noun => NOUN_LIST.find((n) => n[0] === id) ?? NOUN_LIST[0]!;
const wordOf = (id: string): Word => WORD_LIST.find((w) => w[0] === id) ?? WORD_LIST[0]!;

/** The two words as they stand in the name, each by itself (each has its own arrows). An id of another version is the first word. */
export function nameParts({ noun, word }: NickName, locale: Locale): NickName {
  const n = nounOf(noun);
  const w = wordOf(word);
  return locale === 'ro' ? { noun: n[1], word: n[2] === 'f' ? w[2] : w[1] } : { noun: n[3], word: w[3] };
}

/** Which word comes first in the language: „Vulpița Curajoasă”, "Brave Fox". */
export const nameOrder = (locale: Locale): readonly (keyof NickName)[] => (locale === 'ro' ? ['noun', 'word'] : ['word', 'noun']);

export function nameText(name: NickName, locale: Locale): string {
  const parts = nameParts(name, locale);
  return nameOrder(locale).map((part) => parts[part]).join(' ');
}

/** The next name on one of the two lists (`step` 1 or -1); past the end it begins again. */
export function turnName(name: NickName, part: keyof NickName, step: number): NickName {
  const list = part === 'noun' ? NOUNS : WORDS;
  const at = Math.max(0, list.indexOf(name[part]));
  return { ...name, [part]: list[(at + step + list.length) % list.length]! };
}

/** The kinds that go by the bear's name („ursul panda”, „ursul koala”). */
const BEARS: readonly string[] = ['panda', 'koala'];
/** The name a character has until the child turns one: a fox is „Vulpița Veselă”; the child kind, no creature, is a firefly. */
export const nameFor = (kind: string): NickName => {
  const noun = BEARS.includes(kind) ? 'bear' : kind;
  return { noun: NOUNS.includes(noun) ? noun : 'firefly', word: WORDS[0]! };
};
