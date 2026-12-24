import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, Locale } from '../kit/types';

/** The game's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts). */
export interface WordsStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (words: number) => string;
  goalShort: string;
  leavesGoal: (n: number) => string;
  starMisses: (n: number) => string;
  starMore: (n: number) => string;
  controlsTouch: string;
  controlsKeys: string;
  leaves: string;
  sack: string;
  /** The two keys by the letters, and what a screen reader finds beside them. */
  shuffle: string;
  shake: string;
  help: string;
  letters: string;
  letter: (ch: string, on: boolean, gold: boolean) => string;
  done: string;
  takeBack: string;
  jar: (word: string) => string;
  super: string;
  lastLetters: string;
  say: {
    line: (letters: string) => string;
    found: (word: string, left: number) => string;
    crate: (word: string, points: number, sack: number) => string;
    jar: (word: string) => string;
    again: (word: string) => string;
    no: (letters: string, leaves: number | null) => string;
    free: (word: string) => string;
    hint: (letters: string) => string;
    shuffled: (letters: string) => string;
    noLetter: (ch: string) => string;
  };
  lost: { title: string; hint: string };
  over: string;
  longest: string;
  boardLabel: (p: { letters: string; words: string; done: number; of: number; leaves: number; score: number; paused: boolean }) => string;
  crateLabel: (p: { letters: string; sack: number; score: number; paused: boolean }) => string;
  /** A word of the board, read out: what is seen of it and what its picture says. */
  slot: (seen: string, clue: string, n: number) => string;
}

export const STRINGS: Record<Locale, WordsStrings> = {
  ro: {
    ...SHELL_STRINGS.ro,
    game: 'Cuvințel',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Lada e mică și sacul e plin. Litere care se ating fac cuvinte, fără nicio grabă.' },
      classic: { name: 'Clasic', about: 'Cuvintele de patru litere sau mai lungi aduc litere noi în sac. Cât de departe ajungi?' },
      turbo: { name: 'Turbo', about: 'Multe litere în ladă, puține în sac. O încercare goală costă o literă.' },
    },
    goal: (n) => `Găsește ${n === 1 ? 'cuvântul' : `cele ${n} cuvinte`} din tablă.`,
    goalShort: 'Cuvinte',
    leavesGoal: (n) => `Ai ${roCount(n, 'frunză', 'frunze')}: una cade la o încercare goală, una crește la loc cu fiecare cuvânt.`,
    starMisses: (n) => `Cel mult ${roCount(n, 'încercare goală', 'încercări goale')}`,
    starMore: (n) => (n === 0 ? 'Fără să ceri ajutor' : `Pune în borcan ${n === 1 ? 'încă un cuvânt' : `încă ${roCount(n, 'cuvânt', 'cuvinte')}`}`),
    controlsTouch: 'Trage cu degetul prin litere sau atinge-le pe rând; atinge încă o dată ultima literă când cuvântul e gata.',
    controlsKeys: 'Trage cu mouse-ul prin litere sau scrie cuvântul și apasă Enter. Backspace ia înapoi o literă, Esc pune pauză.',
    leaves: 'frunze',
    sack: 'litere în sac',
    shuffle: 'Amestecă literele',
    shake: 'Scutură lada',
    help: 'Cere ajutor',
    letters: 'Literele',
    letter: (ch, on, gold) => `${ch}${gold ? ', aurie' : ''}${on ? ', aleasă' : ''}`,
    done: 'Gata cuvântul',
    takeBack: 'Ia înapoi o literă',
    jar: (w) => `Și ${w}!`,
    super: 'Ce cuvânt lung!',
    lastLetters: 'Ultimele litere!',
    say: {
      line: (l) => l,
      found: (w, left) => `${w}! ${left ? `Mai ${left === 1 ? 'e un cuvânt' : `sunt ${left} cuvinte`}.` : 'Ai găsit toate cuvintele.'}`,
      crate: (w, p, sack) => `${w}! ${roCount(p, 'punct', 'puncte')}. ${roCount(sack, 'literă', 'litere')} în sac.`,
      jar: (w) => `${w} e un cuvânt bun: merge în borcan.`,
      again: (w) => `${w} e găsit deja.`,
      no: (l, leaves) => `${l}: nu știu cuvântul acesta.${leaves === null ? '' : ` ${roCount(leaves, 'frunză', 'frunze')}.`}`,
      free: (w) => `S-a făcut și ${w}.`,
      hint: (l) => `Începe cu ${l}.`,
      shuffled: (l) => `Literele acum: ${l}.`,
      noLetter: (ch) => `${ch} nu se poate pune aici.`,
    },
    lost: { title: 'Au căzut toate frunzele', hint: 'Privește poza și spune-i numele rar, literă cu literă. Dacă te oprești puțin, un prieten îți arată de unde să începi.' },
    over: 'Sacul s-a golit',
    longest: 'Cel mai lung',
    boardLabel: ({ letters, words, done, of, leaves, score, paused }) => `Cuvințel${paused ? ', în pauză' : ''}. Litere: ${letters}. Găsite ${done} din ${of}. ${words} ${roCount(leaves, 'frunză', 'frunze')}. Scor ${score}.`,
    crateLabel: ({ letters, sack, score, paused }) => `Lada cu litere${paused ? ', în pauză' : ''}. De sus în jos: ${letters}. ${roCount(sack, 'literă', 'litere')} în sac. Scor ${score}.`,
    slot: (seen, clue, n) => `Cuvântul ${n}: ${seen}. ${clue}`,
  },
  en: {
    ...SHELL_STRINGS.en,
    game: 'Word Hop',
    difficulty: {
      calm: { name: 'Calm', about: 'A small crate and a full sack. Letters that touch make words, with no hurry at all.' },
      classic: { name: 'Classic', about: 'Words of four letters or more bring new letters to the sack. How far can you go?' },
      turbo: { name: 'Turbo', about: 'Many letters in the crate, few in the sack. An empty try costs a letter.' },
    },
    goal: (n) => `Find the ${n === 1 ? 'word' : `${n} words`} of the board.`,
    goalShort: 'Words',
    leavesGoal: (n) => `You have ${enCount(n, 'leaf', 'leaves')}: one falls when a try finds nothing, one grows back with every word.`,
    starMisses: (n) => `At most ${enCount(n, 'try', 'tries')} that find nothing`,
    starMore: (n) => (n === 0 ? 'Do it without asking for help' : `Put ${n === 1 ? 'one more word' : `${n} more words`} in the jar`),
    controlsTouch: 'Draw through the letters with a finger, or tap them one by one; tap the last one again when the word is ready.',
    controlsKeys: 'Draw through the letters with the mouse, or type the word and press Enter. Backspace takes a letter back, Esc pauses.',
    leaves: 'leaves',
    sack: 'letters in the sack',
    shuffle: 'Mix the letters',
    shake: 'Shake the crate',
    help: 'Ask for help',
    letters: 'The letters',
    letter: (ch, on, gold) => `${ch}${gold ? ', golden' : ''}${on ? ', chosen' : ''}`,
    done: 'The word is ready',
    takeBack: 'Take back a letter',
    jar: (w) => `And ${w}!`,
    super: 'What a long word!',
    lastLetters: 'The last letters!',
    say: {
      line: (l) => l,
      found: (w, left) => `${w}! ${left ? `${enCount(left, 'word', 'words')} to go.` : 'You have found all the words.'}`,
      crate: (w, p, sack) => `${w}! ${enCount(p, 'point', 'points')}. ${enCount(sack, 'letter', 'letters')} in the sack.`,
      jar: (w) => `${w} is a good word: it goes in the jar.`,
      again: (w) => `${w} is found already.`,
      no: (l, leaves) => `${l}: I do not know that word.${leaves === null ? '' : ` ${enCount(leaves, 'leaf', 'leaves')}.`}`,
      free: (w) => `${w} is made too.`,
      hint: (l) => `It begins with ${l}.`,
      shuffled: (l) => `The letters now: ${l}.`,
      noLetter: (ch) => `${ch} cannot go here.`,
    },
    lost: { title: 'All the leaves have fallen', hint: 'Look at the picture and say its name slowly, letter by letter. If you wait a little, a friend shows you where to begin.' },
    over: 'The sack is empty',
    longest: 'Longest',
    boardLabel: ({ letters, words, done, of, leaves, score, paused }) => `Word Hop${paused ? ', paused' : ''}. Letters: ${letters}. Found ${done} of ${of}. ${words} ${enCount(leaves, 'leaf', 'leaves')}. Score ${score}.`,
    crateLabel: ({ letters, sack, score, paused }) => `The crate of letters${paused ? ', paused' : ''}. From the top down: ${letters}. ${enCount(sack, 'letter', 'letters')} in the sack. Score ${score}.`,
    slot: (seen, clue, n) => `Word ${n}: ${seen}. ${clue}`,
  },
};
