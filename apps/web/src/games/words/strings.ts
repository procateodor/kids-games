import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, Locale } from '../kit/types';
import type { TIPS } from './engine/levels';
import type { Aim } from './engine/types';

/** What a level is about (engine/levels.ts): what it asks is said by it. */
export type Idea = keyof typeof TIPS;

/** The game's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts). */
export interface WordsStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goals: Record<Idea, string>;
  rounds: (n: number) => string;
  goalShort: string;
  /** What grows a leaf back: every word, every board, or (a level of one board) nothing. */
  leavesGoal: (n: number, back: 'word' | 'board' | null) => string;
  starMisses: (n: number) => string;
  starMore: (words: number, asks: number) => string;
  controlsTouch: string;
  controlsKeys: string;
  leaves: string;
  sack: string;
  inSack: (n: number) => string;
  /** The friend's line over the table: what a round asks where no picture says it. */
  note: { free: (n: number) => string; mirror: string; aim: Record<Aim, string>; family: Record<string, string>; again: string };
  looks: { title: string; locked: (stars: number) => string };
  /** The two keys by the letters, and what a screen reader finds beside them. */
  shuffle: string;
  shake: string;
  help: string;
  gift: string;
  letters: string;
  letter: (ch: string, on: boolean, gold: boolean) => string;
  done: string;
  takeBack: string;
  jar: (word: string) => string;
  super: string;
  lastLetters: string;
  /** The ladybird that stands for any letter, by her name and as she comes; the picture that a friend holds up over the crate. */
  joker: { name: string; here: string };
  wish: { here: string; found: (letters: number) => string; about: (clue: string) => string };
  say: {
    line: (letters: string) => string;
    found: (word: string, left: number) => string;
    crate: (word: string, points: number, sack: number) => string;
    /** A long word's letters have become a golden stone. */
    golden: string;
    jar: (word: string) => string;
    again: (word: string) => string;
    no: (letters: string, leaves: number | null) => string;
    free: (word: string) => string;
    hint: (letters: string) => string;
    shuffled: (letters: string) => string;
    listed: (word: string, done: number, of: number) => string;
    round: (n: number, of: number) => string;
    aim: (done: number, of: number) => string;
    feast: string;
    noLetter: (ch: string) => string;
    joker: string;
    became: (ch: string) => string;
  };
  lost: { title: string; hint: string; letters: string; lettersHint: string };
  /** An endless run over, with the longest word it found. */
  over: (longest: string) => string;
  boardLabel: (p: { letters: string; words: string; done: number; of: number; leaves: number; score: number; paused: boolean }) => string;
  crateLabel: (p: { letters: string; sack: number; score: number; paused: boolean }) => string;
  /** A word of the board, read out: what is seen of it and what its picture says. */
  slot: (seen: string, clue: string, n: number) => string;
  /** A round without pictures, read out: what is asked, and what is there. */
  asks: { family: (name: string) => string; mirror: (word: string) => string; ladder: (word: string, clue: string) => string; list: (words: string, n: number) => string };
}

export const STRINGS: Record<Locale, WordsStrings> = {
  ro: {
    ...SHELL_STRINGS.ro,
    game: 'Cuvințel',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Lada e mică și sacul e plin. Literele care se ating fac cuvinte, fără nicio grabă.' },
      classic: { name: 'Clasic', about: 'Cuvintele de patru litere sau mai lungi aduc litere noi în sac. Cât de departe ajungi?' },
      turbo: { name: 'Turbo', about: 'Lada e plină până sus. O încercare goală costă o literă.' },
    },
    goals: {
      draw: 'Găsește cuvintele din poze.', jar: 'Găsește cuvintele din poze.', cross: 'Găsește cuvintele care se întâlnesc.', crate: 'Fă cuvinte din literele care se ating în ladă.',
      low: 'Scoate pietre din ladă până când prietenul poate sări afară.', gap: 'Pune fiecărui cuvânt litera care îi lipsește.', gold: 'Fă cuvinte istețe din literele pe care le ai.', out: 'Scoate literele aurii din ladă.',
      parts: 'Leagă silabele și fă cuvintele din poze.', long: 'Fă cuvinte lungi, de patru litere sau mai mult.', joker: 'Fă cuvinte lungi, de patru litere sau mai mult.', family: 'Găsește cuvintele din aceeași familie.', animals: 'Fă cuvinte în ladă. Caută mai ales animale.',
      say: 'Fă cuvântul care lipsește din vorba prietenului.', mirror: 'Găsește ce scrie în oglindă.', ladder: 'Urcă scara: schimbă câte o literă.', feast: 'Umple tabla cea mare și se deschide o poză.',
    },
    rounds: (n) => `Sunt ${n} table, una după alta.`,
    goalShort: 'Cuvinte',
    leavesGoal: (n, back) => `Ai ${roCount(n, 'frunză', 'frunze')}: una cade la o încercare goală${back ? `, una crește cu fiecare ${back === 'word' ? 'cuvânt' : 'tablă plină'}` : ''}.`,
    starMisses: (n) => `Cel mult ${roCount(n, 'încercare goală', 'încercări goale')}`,
    starMore: (n, asks) => (n === 0 ? (asks ? `Apasă becul cel mult ${asks === 1 ? 'o dată' : `de ${asks} ori`}` : 'Fără să apeși becul') : `Pune în borcan ${n === 1 ? 'încă un cuvânt' : `încă ${roCount(n, 'cuvânt', 'cuvinte')}`}`),
    controlsTouch: 'Trage cu degetul prin litere sau atinge-le pe rând, iar pe ultima încă o dată. Atinge o poză și afli ceva despre ea.',
    controlsKeys: 'Trage cu mouse-ul prin litere sau scrie cuvântul și apasă Enter. Backspace ia înapoi o literă, Escape pune pauză.',
    leaves: 'frunze',
    sack: 'litere în sac',
    inSack: (n) => `În sac: ${n}`,
    note: {
      free: (n) => `Fă ${n} cuvinte, oricare vrei tu.`, mirror: 'Citește de la coadă la cap.', again: 'Ascultă încă o dată',
      aim: { words: 'Fă cuvinte de trei litere sau mai lungi.', long: 'Se numără cele de patru litere sau mai lungi.', gold: 'Scoate literele aurii!', low: 'Coboară pietrele sub linie!', animals: 'Un animal face cât două cuvinte.' },
      family: { animals: 'Animale', sky: 'Pe cer', food: 'De mâncat', body: 'Corpul nostru', clothes: 'Haine', winter: 'Iarna', school: 'La școală' },
    },
    looks: { title: 'Pietrele tale', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    shuffle: 'Amestecă literele',
    shake: 'Scutură lada',
    help: 'Cere ajutor',
    gift: 'Cere ajutor, fără să te coste steaua',
    letters: 'Literele',
    letter: (ch, on, gold) => `${ch}${gold ? ', aurie' : ''}${on ? ', aleasă' : ''}`,
    done: 'Gata cuvântul',
    takeBack: 'Ia înapoi o literă',
    jar: (w) => `Și ${w}!`,
    super: 'Ce cuvânt lung!',
    lastLetters: 'Ultimele pietre!',
    joker: { name: 'buburuza', here: 'Buburuza: orice literă!' },
    wish: { here: 'Cuvântul din poză e în ladă!', found: (n) => `Ai găsit poza! Încă ${roCount(n, 'literă', 'litere')}`, about: (clue) => `Poza pe care o ține prietenul: ${clue}` },
    say: {
      line: (l) => l,
      found: (w, left) => `${w}! ${left ? `Mai ${left === 1 ? 'e un cuvânt' : `sunt ${left} cuvinte`}.` : 'Ai găsit toate cuvintele.'}`,
      golden: 'Din literele lui se face o piatră aurie!',
      crate: (w, p, sack) => `${w}! ${roCount(p, 'punct', 'puncte')}. ${roCount(sack, 'literă', 'litere')} în sac.`,
      jar: (w) => `${w} e un cuvânt bun: merge în borcan.`,
      again: (w) => `${w} e găsit deja.`,
      no: (l, leaves) => `${l}: nu știu cuvântul acesta.${leaves === null ? '' : ` ${roCount(leaves, 'frunză', 'frunze')}.`}`,
      free: (w) => `S-a făcut și ${w}.`,
      hint: (l) => `Începe cu ${l}.`,
      shuffled: (l) => `Literele acum: ${l}.`,
      noLetter: (ch) => `${ch} nu se poate pune aici.`,
      joker: 'O buburuză a venit în ladă. Ține loc de orice literă.',
      became: (ch) => `Buburuza e ${ch}.`,
      listed: (w, done, of) => `${w}! Ai ${done} din ${of}.`,
      round: (n, of) => `Tabla ${n} din ${of}.`,
      aim: (done, of) => `${done} din ${of}.`,
      feast: 'Tabla e plină și s-a deschis poza: toți prietenii dansează!',
    },
    lost: { title: 'Au căzut toate frunzele', hint: 'Privește poza și spune-i numele rar, literă cu literă. Becul cheamă un prieten: ajutorul e mereu gratuit.', letters: 'S-au terminat pietrele', lettersHint: 'Mai încearcă: caută întâi cuvintele care te ajută aici și scutură lada când nu mai vezi niciunul.' },
    over: (w) => `Sacul s-a golit.${w && ` Cel mai lung cuvânt: ${w}.`}`,
    boardLabel: ({ letters, words, done, of, leaves, score, paused }) => `Cuvințel${paused ? ', în pauză' : ''}. Litere: ${letters}. Găsite ${done} din ${of}. ${words} ${roCount(leaves, 'frunză', 'frunze')}. Scor ${score}.`,
    crateLabel: ({ letters, sack, score, paused }) => `Lada cu litere${paused ? ', în pauză' : ''}. De sus în jos: ${letters}. ${roCount(sack, 'literă', 'litere')} în sac. Scor ${score}.`,
    slot: (seen, clue, n) => `Cuvântul ${n}: ${seen}. ${clue}`,
    asks: { family: (name) => `Familia: ${name}.`, mirror: (w) => `Ce iese din ${w} de la coadă la cap?`, ladder: (w, clue) => `Schimbă o literă din ${w}. ${clue}`, list: (words, n) => `Fă ${n} cuvinte, oricare.${words ? ` Găsite: ${words}.` : ''}` },
  },
  en: {
    ...SHELL_STRINGS.en,
    game: 'Pebble Words',
    difficulty: {
      calm: { name: 'Calm', about: 'A small crate and a full sack. Letters that touch make words, with no hurry at all.' },
      classic: { name: 'Classic', about: 'Words of four letters or more bring new letters to the sack. How far can you go?' },
      turbo: { name: 'Turbo', about: 'The crate is full to the brim. An empty try costs a letter.' },
    },
    goals: {
      draw: 'Find the words of the pictures.', jar: 'Find the words of the pictures.', cross: 'Find the words that meet.', crate: 'Make words from letters that touch in the crate.',
      low: 'Take stones out of the crate until the friend can hop out.', gap: 'Give each word the letter that it lacks.', gold: 'Make clever words from the letters you have.', out: 'Let the golden letters out of the crate.',
      parts: 'Join the parts and make the words of the pictures.', long: 'Make long words, of four letters or more.', joker: 'Make long words, of four letters or more.', family: 'Find the words of one family.', animals: 'Make words in the crate. Look for animals most of all.',
      say: 'Make the word that is missing from what the friend says.', mirror: 'Find what the mirror says.', ladder: 'Climb the ladder: change one letter at a time.', feast: 'Fill the big board and a picture opens.',
    },
    rounds: (n) => `There are ${n} boards, one after another.`,
    goalShort: 'Words',
    leavesGoal: (n, back) => `You have ${enCount(n, 'leaf', 'leaves')}: one falls when a try finds nothing${back ? `, one grows back with every ${back === 'word' ? 'word' : 'full board'}` : ''}.`,
    starMisses: (n) => `At most ${enCount(n, 'try', 'tries')} that find nothing`,
    starMore: (n, asks) => (n === 0 ? (asks ? `Press the light bulb ${asks === 1 ? 'once' : asks === 2 ? 'twice' : `${asks} times`} at most` : 'Do not press the light bulb') : `Put ${n === 1 ? 'one more word' : `${n} more words`} in the jar`),
    controlsTouch: 'Draw through the letters, or tap them one by one, the last twice. Tap a picture to hear about it.',
    controlsKeys: 'Draw through the letters with the mouse, or type the word and press Enter. Backspace takes a letter back, Escape pauses.',
    leaves: 'leaves',
    sack: 'letters in the sack',
    inSack: (n) => `In the sack: ${n}`,
    note: {
      free: (n) => `Make ${n} words, any you like.`, mirror: 'Read it from end to beginning.', again: 'Hear it again',
      aim: { words: 'Make words of three letters or more.', long: 'Words of four letters or more count.', gold: 'Let the golden letters out!', low: 'Bring the stones below the line!', animals: 'An animal counts as two words.' },
      family: { animals: 'Animals', sky: 'In the sky', food: 'Things to eat', body: 'Our body', clothes: 'Clothes', winter: 'Winter', school: 'At school' },
    },
    looks: { title: 'Your stones', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    shuffle: 'Mix the letters',
    shake: 'Shake the crate',
    help: 'Ask for help',
    gift: 'Ask for help, at no cost to the star',
    letters: 'The letters',
    letter: (ch, on, gold) => `${ch}${gold ? ', golden' : ''}${on ? ', chosen' : ''}`,
    done: 'The word is ready',
    takeBack: 'Take back a letter',
    jar: (w) => `And ${w}!`,
    super: 'What a long word!',
    lastLetters: 'The last stones!',
    joker: { name: 'the ladybird', here: 'Ladybird: any letter!' },
    wish: { here: 'The picture’s word is in the crate!', found: (n) => `You found the picture! ${enCount(n, 'more letter', 'more letters')}`, about: (clue) => `The picture the friend holds up: ${clue}` },
    say: {
      line: (l) => l,
      found: (w, left) => `${w}! ${left ? `${enCount(left, 'word', 'words')} to go.` : 'You have found all the words.'}`,
      golden: 'Its letters become a golden stone!',
      crate: (w, p, sack) => `${w}! ${enCount(p, 'point', 'points')}. ${enCount(sack, 'letter', 'letters')} in the sack.`,
      jar: (w) => `${w} is a good word: it goes in the jar.`,
      again: (w) => `${w} is found already.`,
      no: (l, leaves) => `${l}: I do not know that word.${leaves === null ? '' : ` ${enCount(leaves, 'leaf', 'leaves')}.`}`,
      free: (w) => `${w} is made too.`,
      hint: (l) => `It begins with ${l}.`,
      shuffled: (l) => `The letters now: ${l}.`,
      noLetter: (ch) => `${ch} cannot go here.`,
      joker: 'A ladybird has come into the crate. She stands for any letter.',
      became: (ch) => `The ladybird is ${ch}.`,
      listed: (w, done, of) => `${w}! You have ${done} of ${of}.`,
      round: (n, of) => `Board ${n} of ${of}.`,
      aim: (done, of) => `${done} of ${of}.`,
      feast: 'The board is full and its picture has opened: all the friends are dancing!',
    },
    lost: { title: 'All the leaves have fallen', hint: 'Look at the picture and say its name slowly, letter by letter. The light bulb calls a friend: help is always free.', letters: 'No stones are left', lettersHint: 'Try again: look first for the words that help you here, and shake the crate when you see no more.' },
    over: (w) => `The sack is empty.${w && ` Your longest word: ${w}.`}`,
    boardLabel: ({ letters, words, done, of, leaves, score, paused }) => `Pebble Words${paused ? ', paused' : ''}. Letters: ${letters}. Found ${done} of ${of}. ${words} ${enCount(leaves, 'leaf', 'leaves')}. Score ${score}.`,
    crateLabel: ({ letters, sack, score, paused }) => `The crate of letters${paused ? ', paused' : ''}. From the top down: ${letters}. ${enCount(sack, 'letter', 'letters')} in the sack. Score ${score}.`,
    slot: (seen, clue, n) => `Word ${n}: ${seen}. ${clue}`,
    asks: { family: (name) => `The family: ${name}.`, mirror: (w) => `What is ${w} from its end to its beginning?`, ladder: (w, clue) => `Change one letter of ${w}. ${clue}`, list: (words, n) => `Make ${n} words, any you like.${words ? ` Found: ${words}.` : ''}` },
  },
};
