import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Locale } from '../kit/types';
import type { Lifeline } from './engine/types';

/**
 * Bright Sparks' own words („Isteții”, D-196), Romanian first, English second, on top of the words every game shares
 * (kit/strings.ts, D-143): `STRINGS[locale]` holds both. Plain data and small functions. The questions themselves are
 * not here: they are made (questions/gen.ts) or written (questions/bank.*.ts) in each language.
 *
 * A wrong answer is never called wrong: it is „Aproape!” / "Almost!", and then the fact. A callout beside the bar is
 * cut short on a phone held sideways, so what is shouted there is a word or two (`short`); the whole sentence goes to
 * the screen reader's line.
 */
export interface QuizStrings extends ShellStrings {
  game: string;
  /** The round's goal, and the two lines under it. */
  goal: (need: number, questions: number) => string;
  goalShort: string;
  noClock: string;
  helps: (helps: readonly Lifeline[]) => string | null;
  /** The spark that a row of right answers gives (D-254): what it takes, in hand, used; and the golden question. */
  spark: { rule: (row: number) => string; held: string; got: string; used: string };
  golden: { name: string; lead: string; known: string; said: string };
  starWin: (need: number, questions: number) => string;
  starAll: (questions: number) => string;
  starNoHelp: string;
  controlsKeys: (helps: number) => string;
  controlsTouch: string;
  /** „Întrebarea 3 din 7”. */
  questionOf: (n: number, total: number) => string;
  /** The row of dots in words. */
  dots: (n: number, total: number, right: number) => string;
  /** The row of right answers one after another: seen as a spark and a number, read as a sentence. */
  sparks: (n: number) => string;
  answers: string;
  /** What an answer's sign says to a screen reader. */
  mark: { right: string; yours: string; out: string; hinted: (who: string) => string };
  right: string;
  almost: string;
  points: (n: number) => string;
  /** After a wrong pick: which answer was the right one. */
  itWas: (answer: string) => string;
  /** The key that goes on: to the next question, to the facts worth seeing again, to the result. */
  onward: string;
  toFacts: string;
  toResult: string;
  help: Record<Lifeline, { name: string; about: string }>;
  helpsTitle: string;
  used: string;
  /** The friend's hint: thinking, then pointing (honestly: a friend is right four times in five). */
  thinks: (who: string) => string;
  hint: (who: string, letter: string) => string;
  hintHonest: string;
  /** What a screen reader is told. */
  saidRight: (points: number, why: string) => string;
  saidAlmost: (answer: string, why: string) => string;
  saidSpared: (answer: string) => string;
  saidHalf: (letters: readonly string[]) => string;
  saidHint: (who: string, letter: string, answer: string) => string;
  /** The facts that were new, seen once more before the result. */
  review: { title: string; lead: (n: number) => string; answer: string; said: (n: number) => string };
  /** What is shouted beside the bar: a word or two. */
  short: { right: string; almost: string; row: (m: number) => string; half: string; perfect: string };
  /** A round not won: kind words and what to do. */
  lost: { heading: string; hint: (right: number, need: number) => string; back: string };
  combo: (m: number) => string;
  loading: string;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { right: string };
  boardLabel: (p: { n: number; total: number; right: number; score: number; review: boolean; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

/** The friends by name, the same in both languages. */
export const WHO: Record<string, string> = { tup: 'Țup', martinel: 'Martinel', ilinca: 'Ilinca', oac: 'Oac', mimi: 'Mimi', nori: 'Nori', sori: 'Sori' };
/** The answers' letters: also their keys. */
export const LETTERS = ['A', 'B', 'C', 'D'] as const;

const list = (items: readonly string[], and: string): string => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`);

export const STRINGS: Record<Locale, QuizStrings> = {
  ro: {
    ...shell.ro,
    game: 'Isteții',
    goal: (need, n) => `Răspunde corect la cel puțin ${need} din ${roCount(n, 'întrebare', 'întrebări')}.`,
    goalShort: 'Întrebări',
    noClock: 'Nu e niciun ceas: gândește-te în voie.',
    helps: (h) => (h.length === 0 ? null : h.length === 1
      ? 'Ai un ajutor, o singură dată: „Jumătate” scoate două răspunsuri greșite.'
      : 'Ai două ajutoare, fiecare o singură dată: „Jumătate” și „Părerea unui prieten”.'),
    spark: {
      rule: (n) => `${n} răspunsuri corecte la rând îți dau o scânteie: când nu nimerești, mai alegi o dată.`,
      held: 'Ai o scânteie: încă o alegere', got: 'Ai o scânteie!', used: 'Scânteia: mai alege!',
    },
    golden: {
      name: 'Întrebarea de aur', lead: 'Ai citit răspunsul adineauri. Runda e câștigată oricum.', known: 'Acum o știi!',
      said: 'Întrebarea de aur: una dintre întrebările noi, încă o dată. Runda e câștigată oricum.',
    },
    starWin: (need, n) => `Câștigă runda: ${need} din ${n} corecte`,
    starAll: (n) => `Toate cele ${n} corecte`,
    starNoHelp: 'Câștigă fără niciun ajutor',
    controlsKeys: (helps) => `Tastele 1–4 sau A–D aleg răspunsul. Săgețile mută, Enter apasă.${helps >= 2 ? ' 5 și 6 sunt ajutoarele.' : helps === 1 ? ' 5 este ajutorul.' : ''}`,
    controlsTouch: 'Atinge răspunsul pe care îl crezi corect.',
    questionOf: (n, total) => `Întrebarea ${n} din ${total}`,
    dots: (n, total, right) => `Întrebarea ${n} din ${total}. Până acum: ${right === 1 ? 'un răspuns corect' : `${roCount(right, 'răspuns corect', 'răspunsuri corecte')}`}.`,
    sparks: (n) => (n === 1 ? 'Un răspuns corect la rând' : `${roCount(n, 'răspuns corect', 'răspunsuri corecte')} la rând`),
    answers: 'Răspunsuri',
    mark: { right: 'răspunsul corect', yours: 'alegerea ta', out: 'scos', hinted: (who) => `părerea lui ${who}` },
    right: 'Corect!',
    almost: 'Aproape!',
    points: (n) => `+${roCount(n, 'punct', 'puncte')}`,
    itWas: (a) => `Răspunsul corect: ${a}`,
    onward: 'Mai departe',
    toFacts: 'Mai departe',
    toResult: 'Gata',
    help: {
      half: { name: 'Jumătate', about: 'Scoate două răspunsuri greșite.' },
      friend: { name: 'Părerea unui prieten', about: 'Un prieten îți spune ce crede. Are dreptate de 4 ori din 5.' },
    },
    helpsTitle: 'Ajutoare',
    used: 'folosit',
    thinks: (who) => `${who} se gândește…`,
    hint: (who, letter) => `${who} crede că e ${letter}.`,
    hintHonest: 'Un prieten are dreptate de 4 ori din 5, nu de fiecare dată.',
    saidRight: (points, why) => `Corect! ${roCount(points, 'punct', 'puncte')}. ${why}`,
    saidAlmost: (a, why) => `Aproape! Răspunsul corect: ${a}. ${why}`,
    saidSpared: (a) => `Nu e „${a}”. Mai alege o dată!`,
    saidHalf: (letters) => `Două răspunsuri greșite au fost scoase. Au rămas ${list(letters, 'și')}.`,
    saidHint: (who, letter, a) => `${who} crede că e ${letter}: ${a}. Un prieten are dreptate de 4 ori din 5, nu de fiecare dată.`,
    review: {
      title: 'De ținut minte',
      lead: (n) => (n === 1 ? 'Un lucru a fost nou. Iată-l încă o dată:' : `${roCount(n, 'lucru a fost nou', 'lucruri au fost noi')}. Iată-le încă o dată:`),
      answer: 'Răspuns',
      said: (n) => (n === 1 ? 'De ținut minte: un lucru a fost nou.' : `De ținut minte: ${roCount(n, 'lucru a fost nou', 'lucruri au fost noi')}.`),
    },
    short: { right: 'Corect!', almost: 'Aproape!', row: (m) => `Scântei ×${m}`, half: 'Jumătate', perfect: 'Perfect!' },
    lost: {
      heading: 'Aproape!',
      hint: (right, need) => `${right === 0 ? 'Runda asta a fost grea' : `Ai ${right === 1 ? 'un răspuns corect' : roCount(right, 'răspuns corect', 'răspunsuri corecte')}`}; pentru rundă îți trebuie ${need}.`,
      back: 'Mai încerci? Trei întrebări se întorc, iar acum le știi răspunsul. Celelalte sunt noi.',
    },
    combo: (m) => `Combo ×${m}`,
    loading: 'Pregătesc întrebările…',
    looks: { title: 'Cartonașele', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')}` },
    stats: { ...shell.ro.stats, right: 'Corecte' },
    boardLabel: ({ n, total, right, score, review, paused }) => [
      paused ? 'Pauză.' : null,
      review ? 'De ținut minte: lucrurile noi din rundă.' : `Întrebarea ${n} din ${total}.`,
      `${right === 1 ? 'Un răspuns corect' : roCount(right, 'răspuns corect', 'răspunsuri corecte')}.`,
      `Scor ${score}.`,
    ].filter(Boolean).join(' '),
  },
  en: {
    ...shell.en,
    game: 'Bright Sparks',
    goal: (need, n) => `Answer at least ${need} of ${enCount(n, 'question', 'questions')} right.`,
    goalShort: 'Questions',
    noClock: 'There is no clock: take your time.',
    helps: (h) => (h.length === 0 ? null : h.length === 1
      ? 'You have one help, to use once: "Half" takes away two wrong answers.'
      : 'You have two helps, each to use once: "Half" and "A friend\'s hint".'),
    spark: {
      rule: (n) => `${n} right answers in a row give you a spark: when you miss, you choose once more.`,
      held: 'You have a spark: one more choice', got: 'You have a spark!', used: 'The spark: choose again!',
    },
    golden: {
      name: 'The golden question', lead: 'You read its answer just now. The round is won anyway.', known: 'Now you know it!',
      said: 'The golden question: one of the new ones, once more. The round is won anyway.',
    },
    starWin: (need, n) => `Win the round: ${need} of ${n} right`,
    starAll: (n) => `All ${n} right`,
    starNoHelp: 'Win without any help',
    controlsKeys: (helps) => `Keys 1–4 or A–D pick an answer. The arrows move, Enter presses.${helps >= 2 ? ' 5 and 6 are the helps.' : helps === 1 ? ' 5 is the help.' : ''}`,
    controlsTouch: 'Tap the answer you think is right.',
    questionOf: (n, total) => `Question ${n} of ${total}`,
    dots: (n, total, right) => `Question ${n} of ${total}. So far: ${enCount(right, 'right answer', 'right answers')}.`,
    sparks: (n) => `${enCount(n, 'right answer', 'right answers')} in a row`,
    answers: 'Answers',
    mark: { right: 'the right answer', yours: 'your pick', out: 'taken away', hinted: (who) => `${who}'s hint` },
    right: 'Correct!',
    almost: 'Almost!',
    points: (n) => `+${enCount(n, 'point', 'points')}`,
    itWas: (a) => `The right answer: ${a}`,
    onward: 'Next',
    toFacts: 'Next',
    toResult: 'Done',
    help: {
      half: { name: 'Half', about: 'Takes away two wrong answers.' },
      friend: { name: "A friend's hint", about: 'A friend tells you what they think. They are right 4 times out of 5.' },
    },
    helpsTitle: 'Helps',
    used: 'used',
    thinks: (who) => `${who} is thinking…`,
    hint: (who, letter) => `${who} thinks it is ${letter}.`,
    hintHonest: 'A friend is right 4 times out of 5, not every time.',
    saidRight: (points, why) => `Correct! ${enCount(points, 'point', 'points')}. ${why}`,
    saidAlmost: (a, why) => `Almost! The right answer: ${a}. ${why}`,
    saidSpared: (a) => `Not "${a}". Choose once more!`,
    saidHalf: (letters) => `Two wrong answers were taken away. ${list(letters, 'and')} are left.`,
    saidHint: (who, letter, a) => `${who} thinks it is ${letter}: ${a}. A friend is right 4 times out of 5, not every time.`,
    review: {
      title: 'Worth remembering',
      lead: (n) => (n === 1 ? 'One thing was new. Here it is once more:' : `${n} things were new. Here they are once more:`),
      answer: 'Answer',
      said: (n) => (n === 1 ? 'Worth remembering: one thing was new.' : `Worth remembering: ${n} things were new.`),
    },
    short: { right: 'Correct!', almost: 'Almost!', row: (m) => `Sparks ×${m}`, half: 'Half', perfect: 'Perfect!' },
    lost: {
      heading: 'Almost!',
      hint: (right, need) => `${right === 0 ? 'This round was a hard one' : `You have ${enCount(right, 'right answer', 'right answers')}`}; the round needs ${need}.`,
      back: 'Try again? Three questions come back, and now you know their answers. The others are new.',
    },
    combo: (m) => `Combo ×${m}`,
    loading: 'Getting the questions ready…',
    looks: { title: 'The cards', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')}` },
    stats: { ...shell.en.stats, right: 'Right' },
    boardLabel: ({ n, total, right, score, review, paused }) => [
      paused ? 'Paused.' : null,
      review ? 'Worth remembering: the new things of the round.' : `Question ${n} of ${total}.`,
      `${enCount(right, 'right answer', 'right answers')}.`,
      `Score ${score}.`,
    ].filter(Boolean).join(' '),
  },
};
