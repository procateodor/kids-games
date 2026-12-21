import type { LevelDef, PairKind, Text } from './types';

/**
 * The adventure: 3 units of 8 boards. Unit 1 is the friends (small boards, every card shown for a moment before the
 * first turn), unit 2 the big meadow (bigger boards, no peek, a count of tries, and the friends' things on the largest),
 * unit 3 together (a pair is a friend and their thing; then a clock; then cards that trade places). The last board of
 * each unit is its boss, with everything the unit taught. The cards are dealt anew on every try; `levels.test.ts`
 * plays every board.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Prietenii', en: 'The Friends' }, about: { ro: 'Table mici și o privire la început: fă cunoștință cu prietenii.', en: 'Small boards and a peek at the start: meet the friends.' } },
  { unit: 2, title: { ro: 'Poiana mare', en: 'The Big Meadow' }, about: { ro: 'Table mai mari, fără privire la început și cu încercări numărate.', en: 'Bigger boards, no peek at the start, and a count of tries.' } },
  { unit: 3, title: { ro: 'Împreună', en: 'Together' }, about: { ro: 'Fiecare prieten cu lucrul lui, un ceas și cărți care își schimbă locul.', en: 'Each friend with their thing, a clock, and cards that trade places.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  pairs: number;
  kind?: PairKind;
  /** Seconds every card is shown before the first turn. */
  peek?: number;
  /** Tries allowed. */
  turns?: number;
  /** The clock, in seconds. */
  time?: number;
  /** Seconds between two trades of places. */
  swap?: number;
  par: [three: number, two: number];
}

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    board: { pairs: r.pairs, kind: r.kind ?? 'same', peekMs: (r.peek ?? 0) * 1000 },
    ...(r.turns ? { turnLimit: r.turns } : {}),
    ...(r.time ? { timeLimitSec: r.time } : {}),
    ...(r.swap ? { swapEverySec: r.swap } : {}),
    par: { three: r.par[0], two: r.par[1] },
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Bună, prieteni!', en: 'Hello, Friends!' }, tip: { ro: 'Privește bine cărțile cât stau cu fața în sus. Apoi întoarce două: dacă pe amândouă e același prieten, ai găsit o pereche!', en: 'Look well at the cards while they are face up. Then turn two: if the same friend is on both, you have found a pair!' },
      pairs: 2, peek: 3, par: [1, 2] },
    { title: { ro: 'Trei perechi', en: 'Three Pairs' },
      pairs: 3, peek: 3, par: [1, 3] },
    { title: { ro: 'Opt cărți', en: 'Eight Cards' }, tip: { ro: 'Fiecare greșeală se numără. Cu puține greșeli primești toate cele trei stele.', en: 'Every mistake is counted. With few mistakes you earn all three stars.' },
      pairs: 4, peek: 4, par: [2, 4] },
    { title: { ro: 'O privire scurtă', en: 'A Short Peek' }, tip: { ro: 'Cărțile se arată mai puțin acum. Ține minte unde stă fiecare prieten.', en: 'The cards are shown for a shorter time now. Keep in mind where each friend is.' },
      pairs: 4, peek: 2, par: [2, 4] },
    { title: { ro: 'Zece cărți', en: 'Ten Cards' },
      pairs: 5, peek: 4, par: [2, 5] },
    { title: { ro: 'Poiana se umple', en: 'The Meadow Fills Up' },
      pairs: 6, peek: 5, par: [3, 6] },
    { title: { ro: 'Cât ai clipi', en: 'In a Blink' },
      pairs: 6, peek: 3, par: [3, 6] },
    { title: { ro: 'Toți prietenii', en: 'All the Friends' },
      pairs: 7, peek: 6, par: [3, 7] },
  ]),
  ...unit(2, [
    { title: { ro: 'Fără privire', en: 'No Peeking' }, tip: { ro: 'Cărțile nu se mai arată la început. Uită-te bine la fiecare carte pe care o întorci. O carte întoarsă prima oară nu e niciodată greșeală.', en: 'The cards are not shown at the start any more. Look well at every card you turn. A card turned for the first time is never a mistake.' },
      pairs: 4, turns: 11, par: [1, 3] },
    { title: { ro: 'Cinci perechi', en: 'Five Pairs' }, tip: { ro: 'Două cărți întoarse sunt o încercare. Ai un număr de încercări: nu le irosi pe cărți pe care le știi deja.', en: 'Two cards turned are one try. You have a number of tries: do not waste them on cards you already know.' },
      pairs: 5, turns: 13, par: [1, 3] },
    { title: { ro: 'Douăsprezece cărți', en: 'Twelve Cards' },
      pairs: 6, turns: 14, par: [2, 4] },
    { title: { ro: 'Lucrurile prietenilor', en: 'The Friends’ Things' }, tip: { ro: 'Acum au cărți și lucrurile prietenilor: morcovul, mierea, frunza… Perechea e tot din două cărți la fel.', en: 'Now the friends’ things have cards too: the carrot, the honey, the leaf… A pair is still two cards the same.' },
      pairs: 8, turns: 18, par: [2, 5] },
    { title: { ro: 'Pătratul', en: 'The Square' },
      pairs: 8, turns: 17, par: [2, 5] },
    { title: { ro: 'Douăzeci de cărți', en: 'Twenty Cards' },
      pairs: 10, turns: 22, par: [3, 6] },
    { title: { ro: 'Cu băgare de seamă', en: 'With Care' },
      pairs: 10, turns: 21, par: [3, 6] },
    { title: { ro: 'Poiana toată', en: 'The Whole Meadow' },
      pairs: 12, turns: 26, par: [4, 8] },
  ]),
  ...unit(3, [
    { title: { ro: 'Al cui e morcovul?', en: 'Whose Carrot Is It?' }, tip: { ro: 'Acum perechea e un prieten și lucrul lui: Țup și morcovul, Martinel și mierea. Dunga colorată de jos îți arată cine cu cine merge.', en: 'Now a pair is a friend and their thing: Țup and the carrot, Martinel and the honey. The coloured stripe at the bottom shows who goes with whom.' },
      pairs: 3, kind: 'belong', peek: 3, par: [1, 3] },
    { title: { ro: 'Fiecare cu al lui', en: 'To Each Their Own' },
      pairs: 4, kind: 'belong', par: [1, 3] },
    { title: { ro: 'Șase prieteni, șase lucruri', en: 'Six Friends, Six Things' },
      pairs: 6, kind: 'belong', par: [2, 4] },
    { title: { ro: 'Ceasul', en: 'The Clock' }, tip: { ro: 'Ceasul merge! Găsește toate perechile înainte să se termine timpul. Fiecare greșeală costă trei secunde.', en: 'The clock is running! Find every pair before the time runs out. Every mistake costs three seconds.' },
      pairs: 6, time: 90, par: [2, 4] },
    { title: { ro: 'Repede, împreună', en: 'Quickly, Together' },
      pairs: 6, kind: 'belong', time: 90, par: [2, 4] },
    { title: { ro: 'Schimb de locuri', en: 'Trading Places' }, tip: { ro: 'Din când în când, două cărți își schimbă locul. Se ridică puțin înainte să plece: urmărește-le!', en: 'Now and then two cards trade places. They lift a little before they go: follow them!' },
      pairs: 6, swap: 10, par: [2, 5] },
    { title: { ro: 'Toți, cu lucrurile lor', en: 'Everyone, with Their Things' },
      pairs: 7, kind: 'belong', time: 120, par: [3, 6] },
    { title: { ro: 'Marea potrivire', en: 'The Great Match' }, tip: { ro: 'Toate la un loc: fiecare prieten cu lucrul lui, ceasul și cărțile care își schimbă locul.', en: 'All of it at once: each friend with their thing, the clock, and the cards that trade places.' },
      pairs: 7, kind: 'belong', time: 120, swap: 12, par: [3, 7] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
