import type { Lay, LevelDef, PairKind, Text } from './types';

/**
 * The adventure: 3 units of 8 boards. Unit 1 is the friends (small boards, every card shown for a moment before the
 * first turn), unit 2 the big meadow (bigger boards, no peek, a count of tries, and the friends' things on the largest),
 * unit 3 together (a pair is a friend and their thing; then a clock; then cards that trade places). The last board of
 * each unit is its boss, with everything the unit taught. The boards that were only a pair or two more than the one
 * before have a rule of their own about where the partners lie (`Lay`), or a peek that goes along the table. The cards are dealt anew on every try; `levels.test.ts`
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
  /** The rule its partners lie by, and a peek that goes along the table line by line. */
  lay?: Lay;
  wave?: boolean;
  /** Pairs that carry a lantern. */
  lanterns?: number;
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
    board: { pairs: r.pairs, kind: r.kind ?? 'same', peekMs: (r.peek ?? 0) * 1000, ...(r.lay ? { lay: r.lay } : {}), ...(r.wave ? { wave: true } : {}), ...(r.lanterns ? { lanterns: r.lanterns } : {}) },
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
    { title: { ro: 'Zece cărți', en: 'Ten Cards' }, tip: { ro: 'Masa are două jumătăți. Perechea fiecărei cărți e mereu în cealaltă jumătate.', en: 'The table has two halves. Each card’s pair is always in the other half.' },
      pairs: 5, lay: 'halves', peek: 4, par: [2, 5] },
    { title: { ro: 'Poiana se umple', en: 'The Meadow Fills Up' }, tip: { ro: 'Aici perechile sunt vecine: cele două cărți la fel stau mereu una lângă alta.', en: 'Here the pairs are neighbours: two cards the same always lie side by side.' },
      pairs: 6, lay: 'near', peek: 5, par: [3, 6] },
    { title: { ro: 'Cât ai clipi', en: 'In a Blink' }, tip: { ro: 'Cărțile nu se mai arată toate deodată, ci câte trei: urmărește-le de la un capăt la altul!', en: 'The cards are not shown all at once any more, but three at a time: follow them from one end to the other!' },
      pairs: 6, peek: 6, wave: true, par: [3, 6] },
    { title: { ro: 'Toți prietenii', en: 'All the Friends' }, tip: { ro: 'Pe două cărți la fel stă un felinar. Găsește-le, și lumina lui îți arată o clipă cărțile din jurul lor!', en: 'Two cards the same carry a lantern. Find them, and its light shows you the cards around them for a moment!' },
      pairs: 7, lanterns: 1, peek: 6, par: [3, 7] },
  ]),
  ...unit(2, [
    { title: { ro: 'Fără privire', en: 'No Peeking' }, tip: { ro: 'Cărțile nu se mai arată la început. E greșeală doar când întorci degeaba o carte deja văzută sau când uiți unde e perechea.', en: 'The cards are not shown at the start any more. It is a mistake only when you turn a card you have already seen for nothing, or forget where its pair is.' },
      pairs: 4, turns: 12, par: [1, 3] },
    { title: { ro: 'Cinci perechi', en: 'Five Pairs' }, tip: { ro: 'Două cărți întoarse sunt o încercare. Ai un număr de încercări: nu le irosi pe cărți pe care le știi deja.', en: 'Two cards turned are one try. You have a number of tries: do not waste them on cards you already know.' },
      pairs: 5, turns: 15, par: [1, 3] },
    { title: { ro: 'Douăsprezece cărți', en: 'Twelve Cards' }, tip: { ro: 'Masa e tăiată în două: după o carte dintr-o jumătate, caută-i perechea în cealaltă.', en: 'The table is cut in two: after a card in one half, look for its pair in the other.' },
      pairs: 6, lay: 'halves', turns: 16, par: [2, 4] },
    { title: { ro: 'Lucrurile prietenilor', en: 'The Friends’ Things' }, tip: { ro: 'Acum au cărți și lucrurile prietenilor: morcovul, mierea, frunza… Perechea e tot din două cărți la fel.', en: 'Now the friends’ things have cards too: the carrot, the honey, the leaf… A pair is still two cards the same.' },
      pairs: 8, lanterns: 1, turns: 21, par: [2, 5] },
    { title: { ro: 'Pătratul', en: 'The Square' }, tip: { ro: 'Pătratul e ca o oglindă: ce e lângă linia din mijloc are perechea chiar de cealaltă parte a ei, ce e la margine, la marginea cealaltă.', en: 'The square is like a mirror: a card next to the middle line has its pair right across it, a card at the edge has it at the other edge.' },
      pairs: 8, lay: 'mirror', turns: 20, par: [2, 5] },
    { title: { ro: 'Douăzeci de cărți', en: 'Twenty Cards' }, tip: { ro: 'Sunt multe, dar perechile sunt vecine: caută chiar lângă cartea întoarsă.', en: 'There are many, but the pairs are neighbours: look right beside the card you turned.' },
      pairs: 10, lay: 'near', turns: 30, par: [3, 6] },
    { title: { ro: 'Cu băgare de seamă', en: 'With Care' }, tip: { ro: 'Bagă de seamă: cele două jumătăți sunt așezate la fel. O carte din colțul uneia are perechea în același colț al celeilalte.', en: 'Take care to notice: the two halves are laid out alike. A card in a corner of one has its pair in the same corner of the other.' },
      pairs: 10, lay: 'copy', turns: 29, par: [3, 6] },
    { title: { ro: 'Poiana toată', en: 'The Whole Meadow' },
      pairs: 12, lanterns: 2, turns: 37, par: [4, 8] },
  ]),
  ...unit(3, [
    { title: { ro: 'Al cui e morcovul?', en: 'Whose Carrot Is It?' }, tip: { ro: 'Acum perechea e un prieten și lucrul lui: Țup și morcovul, Martinel și mierea. Dunga colorată de jos îți arată cine cu cine merge.', en: 'Now a pair is a friend and their thing: Țup and the carrot, Martinel and the honey. The coloured stripe at the bottom shows who goes with whom.' },
      pairs: 3, kind: 'belong', peek: 3, par: [1, 3] },
    { title: { ro: 'Fiecare cu al lui', en: 'To Each Their Own' },
      pairs: 4, kind: 'belong', par: [1, 3] },
    { title: { ro: 'Șase prieteni, șase lucruri', en: 'Six Friends, Six Things' }, tip: { ro: 'Prietenii stau cu toții într-o jumătate a mesei, iar lucrurile lor în cealaltă.', en: 'All the friends lie in one half of the table, and their things in the other.' },
      pairs: 6, kind: 'belong', lay: 'halves', par: [2, 4] },
    { title: { ro: 'Ceasul', en: 'The Clock' }, tip: { ro: 'Ceasul merge! Găsește toate perechile înainte să se termine timpul. Fiecare greșeală costă trei secunde.', en: 'The clock is running! Find every pair before the time runs out. Every mistake costs three seconds.' },
      pairs: 6, time: 90, par: [2, 4] },
    { title: { ro: 'Repede, împreună', en: 'Quickly, Together' }, tip: { ro: 'Ceasul merge, dar fiecare prieten stă chiar lângă lucrul lui.', en: 'The clock is running, but each friend lies right beside their thing.' },
      pairs: 6, kind: 'belong', lay: 'near', time: 90, par: [2, 4] },
    { title: { ro: 'Schimb de locuri', en: 'Trading Places' }, tip: { ro: 'Cele două cărți se ridică puțin înainte să plece: urmărește-le!', en: 'The two cards lift a little before they go: follow them!' },
      pairs: 6, swap: 10, par: [2, 5] },
    { title: { ro: 'Toți, cu lucrurile lor', en: 'Everyone, with Their Things' }, tip: { ro: 'La început cărțile se arată pe rând, de la un capăt al mesei la altul. Ceasul pornește abia după aceea.', en: 'At the start the cards are shown in turn, from one end of the table to the other. The clock starts only after that.' },
      pairs: 7, lanterns: 1, kind: 'belong', peek: 7, wave: true, time: 120, par: [4, 8] },
    { title: { ro: 'Marea potrivire', en: 'The Great Match' }, tip: { ro: 'Toate la un loc: fiecare prieten cu lucrul lui, ceasul și cărțile care își schimbă locul.', en: 'All of it at once: each friend with their thing, the clock, and the cards that trade places.' },
      pairs: 7, kind: 'belong', time: 120, swap: 12, par: [3, 7] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
