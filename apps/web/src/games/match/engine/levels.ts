import { BURST, COL, GOLD, RAINBOW, ROW, type Goal, type LevelDef, type Text } from './types';

/**
 * The adventure: 3 units of 8 crates, each crate teaching one thing. Unit 1 is the first crate (a line of three, what
 * a goal asks, points, chains, a fifth kind), unit 2 the special fruit (four in a line, an L or a T, two specials
 * swapped, a sixth kind, crates with holes), unit 3 the leaves and the little crates, the rainbow and bigger crates
 * with fewer moves. The last of each unit is its boss. No level has a clock: a level gives moves.
 *
 * A crate is drawn in signs, a string a row: `.` any piece, `~` any piece on a leaf, `a`–`f` a piece of that kind
 * (apple, drop, acorn, berry, gem, carrot; `A`–`F` on a leaf), `#` no cell, `X` a little crate. The moves and the two
 * star lines are set from what the bot reaches (levels.test.ts), with room to spare for a child.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Prima ladă', en: 'The First Crate' }, about: { ro: 'Schimbă două fructe vecine și fă rânduri de trei.', en: 'Swap two neighbours and make lines of three.' } },
  { unit: 2, title: { ro: 'Fructe speciale', en: 'Special Fruit' }, about: { ro: 'Patru la rând, un L sau un T fac fructe cu puteri.', en: 'Four in a line, an L or a T make fruit with powers.' } },
  { unit: 3, title: { ro: 'Frunze și lădițe', en: 'Leaves and Crates' }, about: { ro: 'Curăță frunzele, sparge lădițele și cheamă curcubeul.', en: 'Clear the leaves, break the crates and call the rainbow.' } },
];

const APPLE = 0;
const DROP = 1;
const ACORN = 2;
const BERRY = 3;
const GEM = 4;
const CARROT = 5;
const pick = (kind: number, n: number): Goal => ({ type: 'pick', kind, n });
const score = (n: number): Goal => ({ type: 'score', n });
const LEAVES: Goal = { type: 'leaves' };
const crates = (n: number): Goal => ({ type: 'crates', n });

interface Row {
  title: Text;
  tip?: Text;
  shape: string[];
  stamps?: Array<[number, number, number]>;
  kinds: number;
  moves: number;
  goals: Goal[];
  hintSec?: number;
  /** The deal, where the id's own finishes the level by itself in a swap or two. */
  seed?: number;
  /** The score and the moves to spare the second and third star ask for. */
  par: [score: number, moves: number];
}

const SIX = ['......', '......', '......', '......', '......', '......'];
const SEVEN = ['.......', '.......', '.......', '.......', '.......', '.......', '.......'];

/** Which specials a unit's crates make unless a level says otherwise: none, lines and bursts, and the rainbow from its level on. */
function unit(n: 1 | 2 | 3, specials: number[], rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    shape: r.shape,
    ...(r.stamps ? { stamps: r.stamps } : {}),
    kinds: r.kinds,
    moves: r.moves,
    goals: r.goals,
    specials: specials[i]!,
    ...(r.seed ? { seed: r.seed } : {}),
    ...(r.hintSec ? { hintSec: r.hintSec } : {}),
    par: { score: r.par[0], moves: r.par[1] },
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [0, 0, 0, 0, 0, 0, 0, 0], [
    { title: { ro: 'Trei la rând', en: 'Three in a Row' }, tip: { ro: 'Trage un fruct spre vecinul lui, ca să faci un rând de trei la fel. Ele sunt culese!', en: 'Drag a fruit towards its neighbour to make a line of three of a kind. They are picked!' },
      shape: ['......', '......', '.aaba.', '......', '......', '......'], kinds: 4, moves: 12, goals: [score(300)], seed: 4, hintSec: 1.5, par: [450, 4] },
    { title: { ro: 'Mere', en: 'Apples' }, tip: { ro: 'Sus scrie ce ai de cules. Aici: mere!', en: 'The top of the crate shows what to pick. Here: apples!' },
      shape: SIX, kinds: 4, moves: 14, goals: [pick(APPLE, 9)], par: [950, 4] },
    { title: { ro: 'Puncte', en: 'Points' }, tip: { ro: 'Fiecare fruct cules aduce 10 puncte. Mutările rămase la sfârșit aduc și ele puncte.', en: 'Each fruit picked is worth 10 points. The moves left at the end are worth points too.' },
      shape: SIX, kinds: 4, moves: 14, goals: [score(600)], seed: 14, par: [900, 5] },
    { title: { ro: 'De sus în jos', en: 'Top to Bottom' }, tip: { ro: 'Trei la fel se potrivesc și în coloană, de sus în jos.', en: 'Three of a kind match in a column too, top to bottom.' },
      shape: ['......', '..b...', '..b...', '.bcb..', '......', '......'], kinds: 4, moves: 15, goals: [pick(DROP, 10)], hintSec: 3, par: [1050, 3] },
    { title: { ro: 'Cascada', en: 'The Chain' }, tip: { ro: 'Când fructele care cad se potrivesc singure, punctele cresc: ×2, ×3…', en: 'When the falling fruit match by themselves, the points grow: ×2, ×3…' },
      shape: ['......', '..d...', '..a...', '..a...', 'ddba..', '......'], kinds: 4, moves: 14, goals: [score(600)], hintSec: 3, par: [750, 4] },
    { title: { ro: 'Al cincilea fel', en: 'A Fifth Kind' }, tip: { ro: 'În ladă au apărut nestemate mov. Cu cinci feluri, caută mai atent!', en: 'Purple gems have turned up in the crate. With five kinds, look more closely!' },
      shape: SIX, kinds: 5, moves: 18, goals: [pick(GEM, 8)], par: [850, 5] },
    { title: { ro: 'Două ținte', en: 'Two Goals' }, tip: { ro: 'Acum ai de cules două feluri. Lada e gata când le ai pe amândouă.', en: 'Now there are two kinds to pick. The crate is done when you have both.' },
      shape: SIX, kinds: 4, moves: 18, goals: [pick(APPLE, 8), pick(BERRY, 8)], par: [1400, 5] },
    { title: { ro: 'Lada plină', en: 'The Full Crate' }, tip: { ro: 'Tot ce ai învățat: rânduri, coloane și cascade.', en: 'All you have learnt: rows, columns and chains.' },
      shape: SIX, kinds: 5, moves: 24, goals: [pick(DROP, 10), pick(ACORN, 10)], par: [800, 6] },
  ]),
  ...unit(2, [1, 1, 2, 2, 2, 2, 2, 2], [
    { title: { ro: 'Patru la rând', en: 'Four in a Row' }, tip: { ro: 'Patru la fel în linie lasă în urmă un fruct cu săgeată.', en: 'Four of a kind in a line leave a fruit with an arrow behind.' },
      shape: ['.......', '.......', '...a...', '.aaba..', '.......', '.......', '.......'], kinds: 5, moves: 15, goals: [score(600)], hintSec: 3, par: [950, 5] },
    { title: { ro: 'Săgeata', en: 'The Arrow' }, tip: { ro: 'Potrivește fructul cu săgeată: culege tot rândul sau toată coloana lui.', en: 'Match the fruit with the arrow: it picks its whole row or its whole column.' },
      shape: ['.......', '.......', '.......', '..bbab.', '.......', '.......', '.......'], stamps: [[2, 3, ROW]], kinds: 5, moves: 20, goals: [pick(DROP, 14)], hintSec: 3, par: [1400, 3] },
    { title: { ro: 'Explozia', en: 'The Burst' }, tip: { ro: 'Un L sau un T din cinci la fel lasă un fruct care culege tot ce e în jurul lui.', en: 'An L or a T of five of a kind leaves a fruit that picks everything round it.' },
      shape: ['...d...', '...d...', '.ddcd..', '.......', '.......', '.......', '.......'], kinds: 5, moves: 16, goals: [score(800)], hintSec: 3, par: [1000, 3] },
    { title: { ro: 'Două deodată', en: 'Two at Once' }, tip: { ro: 'Schimbă între ele două fructe speciale: pornesc amândouă!', en: 'Swap two special fruit with each other: both go off!' },
      shape: ['.......', '.......', '.......', '..ac...', '.......', '..bd...', '.......'], stamps: [[2, 3, COL], [3, 3, BURST], [2, 5, ROW], [3, 5, COL]], kinds: 5, moves: 14, goals: [score(900)], hintSec: 3, par: [1150, 5] },
    { title: { ro: 'Al șaselea fel', en: 'A Sixth Kind' }, tip: { ro: 'Au sosit morcovii! Cu șase feluri, fructele speciale te ajută mult.', en: 'The carrots are here! With six kinds, special fruit help a lot.' },
      shape: SEVEN, kinds: 6, moves: 22, goals: [pick(CARROT, 12)], par: [950, 4] },
    { title: { ro: 'Lada cu găuri', en: 'The Crate with Holes' }, tip: { ro: 'Lada aceasta are găuri: fructele cad pe lângă ele.', en: 'This crate has holes: the fruit fall past them.' },
      shape: ['#.....#', '.......', '..#.#..', '.......', '..#.#..', '.......', '#.....#'], kinds: 5, moves: 22, goals: [pick(APPLE, 14), pick(GEM, 14)], par: [800, 3] },
    { title: { ro: 'Inima', en: 'The Heart' }, tip: { ro: 'Fructul de aur îți dă o scară: cu ea schimbi oricare două fructe, oricât de departe.', en: 'The golden fruit gives you a ladder: with it you swap any two fruit, however far apart.' },
      shape: ['#..#..#', '.......', '.......', '.......', '#.....#', '##...##', '###.###'], stamps: [[3, 2, GOLD]], kinds: 5, moves: 24, goals: [score(1500)], par: [1800, 5] },
    { title: { ro: 'Coșul cel mare', en: 'The Big Basket' }, tip: { ro: 'Șase feluri și o ladă cu colțuri lipsă. Fă fructe speciale!', en: 'Six kinds and a crate with missing corners. Make special fruit!' },
      shape: ['##...##', '#.....#', '.......', '.......', '.......', '#.....#', '##...##'], kinds: 6, moves: 32, goals: [pick(BERRY, 10), pick(CARROT, 10)], par: [1150, 5] },
  ]),
  ...unit(3, [2, 2, 2, 3, 3, 3, 3, 3], [
    { title: { ro: 'Frunze', en: 'Leaves' }, tip: { ro: 'Sub unele fructe stau frunze. Culege fructele de pe ele, ca să le cureți.', en: 'Leaves lie under some of the fruit. Pick the fruit on them to clear them away.' },
      shape: ['.......', '.......', '..~~~..', '..~~~..', '..~~~..', '.......', '.......'], kinds: 5, moves: 20, goals: [LEAVES], par: [1650, 5] },
    { title: { ro: 'Covorul de frunze', en: 'The Carpet of Leaves' },
      shape: ['.......', '.......', '.......', '.......', '.~~~~~.', '.~~~~~.', '.......'], stamps: [[3, 1, GOLD]], kinds: 5, moves: 32, goals: [LEAVES], par: [2200, 8] },
    { title: { ro: 'Lădițe', en: 'Little Crates' }, tip: { ro: 'Lădițele nu se mișcă. Fă o potrivire lângă ele, ca să le spargi.', en: 'The little crates do not move. Make a match beside them to break them.' },
      shape: ['.......', '.......', '.......', '.......', '.......', '.......', '#XXXXX#'], kinds: 5, moves: 30, goals: [crates(5)], par: [1600, 10] },
    { title: { ro: 'Curcubeul', en: 'The Rainbow' }, tip: { ro: 'Cinci la rând fac un curcubeu. Schimbă-l cu un fruct: le culege pe toate de felul acela!', en: 'Five in a line make a rainbow. Swap it with a fruit: it picks every one of that kind!' },
      shape: ['.......', '.......', '.......', '..a.a..', '.......', '.......', '.......'], stamps: [[3, 3, RAINBOW]], kinds: 5, moves: 18, goals: [pick(APPLE, 30)], hintSec: 3, par: [1650, 5] },
    { title: { ro: 'Lada mare', en: 'The Big Crate' }, tip: { ro: 'O ladă mai înaltă, cu două rânduri de frunze la mijloc.', en: 'A taller crate, with two rows of leaves across its middle.' },
      shape: ['.......', '.......', '.......', '~~~~~~~', '~~~~~~~', '.......', '.......', '.......'], kinds: 5, moves: 36, goals: [LEAVES], par: [2300, 12] },
    { title: { ro: 'Frunze și lădițe', en: 'Leaves and Crates' },
      shape: ['.......', '..~~~..', '.~~~~~.', '.~~~~~.', '..~~~..', '.......', 'XX.#.XX'], stamps: [[3, 0, GOLD]], kinds: 5, moves: 43, goals: [LEAVES, crates(4)], par: [2050, 11] },
    { title: { ro: 'Puține mutări', en: 'Few Moves' }, tip: { ro: 'Doar câteva mutări: caută potrivirile mari și fructele speciale.', en: 'Only a few moves: look for the big matches and the special fruit.' },
      shape: ['#.....#', '.......', '.......', '...#...', '.......', '.......', '#.....#'], kinds: 5, moves: 16, goals: [score(1000)], par: [1300, 4] },
    { title: { ro: 'Marea recoltă', en: 'The Great Harvest' }, tip: { ro: 'Cea mai mare ladă din livadă: frunze, lădițe și șase feluri. Ia-o pe îndelete!', en: 'The biggest crate in the orchard: leaves, crates and six kinds. Take your time!' },
      shape: ['#.....#', '.......', '..~~~..', '..~.~..', '..~.~..', '..~~~..', '.......', '##XXX##'], stamps: [[1, 1, GOLD], [5, 4, GOLD]], kinds: 6, moves: 56, goals: [LEAVES, crates(3), pick(APPLE, 12)], par: [3100, 15] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
