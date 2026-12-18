import type { Locale } from '@/engine-kit/types';

interface Table {
  /** „1, 2 sau 3” / “1, 2 or 3”. */
  or(xs: string[]): string;
  and(xs: string[]): string;
  count(word: string, choices: string): string;
  grown(n: number, word: string): string;
  first(syl: string, pictures: string): string;
  startsWith(word: string, syl: string): string;
  last(syl: string, pictures: string): string;
  endsWith(word: string, syl: string): string;
  odd(pictures: string): string;
  oddWon(word: string, n: number): string;
  next(syl: string): string;
  body(list: string): string;
  empty: string;
  made(list: string): string;
  mark(at: number): string;
  left(n: number): string;
  built(word: string): string;
  cut(word: string, list: string): string;
  gap(a: string, b: string): string;
  whole(word: string): string;
}

const join = (xs: string[], last: string) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`);

/** The words of `describe`, one table per language (doc 19 §5.4). Syllables and words stay as written in capitals. */
export const messages: Record<Locale, Table> = {
  ro: {
    or: (xs) => join(xs, 'sau'),
    and: (xs) => join(xs, 'și'),
    count: (w, c) => `Imaginea arată ${w}. Alege omida cu ${c} bucăți.`,
    grown: (n, w) => `Ilinca are acum ${n === 1 ? 'o bucată' : `${n} bucăți`}: ${w}.`,
    first: (s, ps) => `Pe Ilinca scrie ${s}. Imaginile: ${ps}.`,
    startsWith: (w, s) => `${w} începe cu ${s}.`,
    last: (s, ps) => `La coada Ilincăi scrie ${s}. Care cuvânt se termină așa? Imaginile: ${ps}.`,
    endsWith: (w, s) => `${w} se termină cu ${s}.`,
    odd: (ps) => `Imaginile: ${ps}. Una are alt număr de silabe.`,
    oddWon: (w, n) => `${w} are ${n === 1 ? 'o silabă' : `${n} silabe`}, altfel decât celelalte.`,
    next: (s) => `Cuvântul următor începe cu ${s}.`,
    body: (l) => `Pe omidă: ${l}.`,
    empty: 'loc gol',
    made: (l) => `Cuvinte făcute: ${l}.`,
    mark: (at) => `Bucata ${at + 1} nu se potrivește.`,
    left: (n) => (n === 1 ? 'Mai e un loc gol.' : `Mai sunt ${n} locuri goale.`),
    built: (w) => `Ai făcut cuvântul ${w}.`,
    cut: (w, l) => `Cuvântul ${w}, în bucăți: ${l}.`,
    gap: (a, b) => `Tăietura dintre ${a} și ${b} nu e bună.`,
    whole: (w) => `Cuvântul ${w}, încă netăiat.`,
  },
  en: {
    or: (xs) => join(xs, 'or'),
    and: (xs) => join(xs, 'and'),
    count: (w, c) => `The picture shows ${w}. Choose the caterpillar with ${c} segments.`,
    grown: (n, w) => `Ilinca now has ${n === 1 ? 'one segment' : `${n} segments`}: ${w}.`,
    first: (s, ps) => `Ilinca's back says ${s}. The pictures: ${ps}.`,
    startsWith: (w, s) => `${w} starts with ${s}.`,
    last: (s, ps) => `Ilinca's tail says ${s}. Which word ends like that? The pictures: ${ps}.`,
    endsWith: (w, s) => `${w} ends with ${s}.`,
    odd: (ps) => `The pictures: ${ps}. One has a different number of syllables.`,
    oddWon: (w, n) => `${w} has ${n === 1 ? 'one syllable' : `${n} syllables`}, unlike the others.`,
    next: (s) => `The next word starts with ${s}.`,
    body: (l) => `On the caterpillar: ${l}.`,
    empty: 'empty place',
    made: (l) => `Words made: ${l}.`,
    mark: (at) => `Segment ${at + 1} does not fit.`,
    left: (n) => (n === 1 ? 'One place is still empty.' : `${n} places are still empty.`),
    built: (w) => `You made the word ${w}.`,
    cut: (w, l) => `The word ${w}, in pieces: ${l}.`,
    gap: (a, b) => `The cut between ${a} and ${b} is not right.`,
    whole: (w) => `The word ${w}, not cut yet.`,
  },
};
