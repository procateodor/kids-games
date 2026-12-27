import { BEE, COL, GOLD, HIVE, JAR, ROW, type Goal, type LevelDef, type Text } from './types';

/**
 * The adventure: 3 units of 8 crates, each crate teaching one thing. Unit 1 is the first crate (a line of three, what
 * a goal asks, points, chains, a fifth kind), unit 2 the helpers one by one (D-282: the squirrel, the jar, two of them
 * together, a sixth kind, crates with holes), unit 3 the leaves and the little crates, the hive and bigger crates with
 * fewer moves. Each kind of helper comes from its lesson on (`KNOWN`): the hedgehog in u1-3, the bee in u1-7, the hive last,
 * in u3-4; the first two crates have none. The last of each unit is its boss. No level has a clock: a level gives moves.
 *
 * A crate is drawn in signs, a string a row: `.` any piece, `~` any piece on a leaf, `a`–`f` a piece of that kind
 * (apple, drop, acorn, berry, gem, carrot; `A`–`F` on a leaf), `#` no cell, `X` a little crate. The moves and the two
 * star lines are set from what the bot reaches (levels.test.ts), with room to spare for a child.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Prima ladă', en: 'The First Crate' }, about: { ro: 'Schimbă două fructe vecine și fă rânduri de trei.', en: 'Swap two neighbours and make lines of three.' } },
  { unit: 2, title: { ro: 'Ajutoarele livezii', en: 'The Orchard’s Helpers' }, about: { ro: 'Cheamă ariciul, veverița și borcanul cu dulceață.', en: 'Call the hedgehog, the squirrel and the jar of jam.' } },
  { unit: 3, title: { ro: 'Frunze și lădițe', en: 'Leaves and Crates' }, about: { ro: 'Curăță frunzele, sparge lădițele și cheamă stupul.', en: 'Clear the leaves, break the crates and call the beehive.' } },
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
const help = (n: number): Goal => ({ type: 'help', n });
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
  /** The helper it teaches. */
  lesson?: number;
  together?: true;
  /** The deal, where the id's own finishes the level by itself in a swap or two. */
  seed?: number;
  /** The score and the moves to spare the second and third star ask for. */
  par: [score: number, moves: number];
}

const SIX = ['......', '......', '......', '......', '......', '......'];
const SEVEN = ['.......', '.......', '.......', '.......', '.......', '.......', '.......'];

/** Which helpers each crate knows (GameConfig `specials`). */
const KNOWN = [0, 0, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5] as const;

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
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
    specials: KNOWN[(n - 1) * 8 + i]!,
    ...(r.lesson ? { lesson: r.lesson } : {}),
    ...(r.together ? { together: true } : {}),
    ...(r.seed ? { seed: r.seed } : {}),
    ...(r.hintSec ? { hintSec: r.hintSec } : {}),
    par: { score: r.par[0], moves: r.par[1] },
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Trei la rând', en: 'Three in a Row' }, tip: { ro: 'Trage un fruct spre vecinul lui, ca să faci un rând de trei la fel. Ele sunt culese!', en: 'Drag a fruit towards its neighbour to make a line of three of a kind. They are picked!' },
      shape: ['......', '......', '.aaba.', '......', '......', '......'], kinds: 4, moves: 12, goals: [score(300)], seed: 9, hintSec: 1.5, par: [450, 4] },
    { title: { ro: 'Mere', en: 'Apples' }, tip: { ro: 'Sus scrie ce ai de cules. Aici: mere!', en: 'The top of the crate shows what to pick. Here: apples!' },
      shape: SIX, kinds: 4, moves: 14, goals: [pick(APPLE, 9)], par: [950, 4] },
    { title: { ro: 'Ariciul', en: 'The Hedgehog' }, tip: { ro: 'Patru la rând cheamă ariciul! Atinge-l de două ori și culege tot rândul lui.', en: 'Four in a row call the hedgehog! Tap it twice and it picks its whole row.' },
      shape: ['......', '......', '..a...', 'bacaab', '......', '......'], kinds: 4, moves: 14, goals: [score(600)], lesson: ROW, seed: 39, hintSec: 3, par: [900, 5] },
    { title: { ro: 'De sus în jos', en: 'Top to Bottom' }, tip: { ro: 'Trei la fel se potrivesc și în coloană, de sus în jos.', en: 'Three of a kind match in a column too, top to bottom.' },
      shape: ['......', '..b...', '..b...', '.bcb..', '......', '......'], kinds: 4, moves: 15, goals: [pick(DROP, 10)], seed: 1, hintSec: 3, par: [1050, 3] },
    { title: { ro: 'Cascada', en: 'The Chain' }, tip: { ro: 'Când fructele care cad se potrivesc singure, punctele cresc: ×2, ×3…', en: 'When the falling fruit match by themselves, the points grow: ×2, ×3…' },
      shape: ['......', '..d...', '..a...', '..a...', 'ddba..', '......'], kinds: 4, moves: 14, goals: [score(600)], hintSec: 3, par: [750, 4] },
    { title: { ro: 'Al cincilea fel', en: 'A Fifth Kind' }, tip: { ro: 'În ladă au apărut nestemate mov. Cu cinci feluri, caută mai atent!', en: 'Purple gems have turned up in the crate. With five kinds, look more closely!' },
      shape: SIX, kinds: 5, moves: 18, goals: [pick(GEM, 8)], par: [850, 5] },
    { title: { ro: 'Albina', en: 'The Bee' }, tip: { ro: 'Patru în pătrat cheamă albina. Atinge-o de două ori: zboară singură la ce ai de cules!', en: 'Four in a square call the bee. Tap it twice: it flies by itself to what you have to pick!' },
      shape: ['......', '......', '.aa...', '.ba...', '.a....', '......'], lesson: BEE, seed: 126, hintSec: 3, kinds: 4, moves: 18, goals: [pick(APPLE, 8), pick(BERRY, 8)], par: [1100, 5] },
    { title: { ro: 'Lada plină', en: 'The Full Crate' }, tip: { ro: 'Tot ce ai învățat: rânduri, coloane și cascade.', en: 'All you have learnt: rows, columns and chains.' },
      shape: SIX, kinds: 5, moves: 24, goals: [pick(DROP, 10), pick(ACORN, 10)], par: [800, 6] },
  ]),
  ...unit(2, [
    { title: { ro: 'Veverița', en: 'The Squirrel' }, tip: { ro: 'Patru în coloană cheamă veverița: ea culege toată coloana.', en: 'Four in a column call the squirrel: it picks its whole column.' },
      shape: ['.......', '...a...', '...a...', '..ab...', '...a...', '.......', '.......'], kinds: 5, moves: 15, goals: [score(600)], lesson: COL, seed: 61, hintSec: 3, par: [950, 5] },
    { title: { ro: 'La treabă!', en: 'To Work!' }, tip: { ro: 'Un ajutor pornește și când fructul lui se potrivește cu altele. Ariciul are o picătură!', en: 'A helper also goes off when its fruit makes a match. This hedgehog has a drop!' },
      shape: ['.......', '.......', '.......', '..bbab.', '.......', '.......', '.......'], stamps: [[2, 3, ROW]], kinds: 5, moves: 20, goals: [pick(DROP, 10), help(3)], hintSec: 3, par: [1400, 3] },
    { title: { ro: 'Borcanul cu dulceață', en: 'The Jar of Jam' }, tip: { ro: 'Cinci la fel într-un L sau un T fac un borcan cu dulceață. El culege tot ce e în jur!', en: 'Five of a kind in an L or a T make a jar of jam. It picks everything round it!' },
      shape: ['...d...', '...d...', '.ddcd..', '.......', '.......', '.......', '.......'], kinds: 5, moves: 16, goals: [score(800)], lesson: JAR, seed: 7, hintSec: 3, par: [1000, 3] },
    { title: { ro: 'Împreună', en: 'Together' }, tip: { ro: 'Schimbă între ele două ajutoare vecine: împreună fac ceva și mai mare!', en: 'Swap two helpers that stand side by side: together they do something greater!' },
      shape: ['.......', '.......', '.......', 'ac.....', '.......', '....bd.', '.......'], stamps: [[0, 3, COL], [1, 3, JAR], [4, 5, ROW], [5, 5, COL]], kinds: 5, moves: 14, goals: [score(900)], together: true, seed: 39, hintSec: 3, par: [1150, 5] },
    { title: { ro: 'Al șaselea fel', en: 'A Sixth Kind' }, tip: { ro: 'Au sosit morcovii! Cu șase feluri, ajutoarele chiar îți prind bine.', en: 'The carrots are here! With six kinds, helpers are a great help.' },
      shape: SEVEN, kinds: 6, moves: 22, goals: [pick(CARROT, 12)], par: [950, 4] },
    { title: { ro: 'Lada cu găuri', en: 'The Crate with Holes' }, tip: { ro: 'Lada are găuri, iar în colțuri stau morcovi singuri: doar un ajutor ajunge la ei. Două împreună ajung la mai mulți!', en: 'This crate has holes, and carrots sit alone in its corners: only a helper gets to them. Two together get to more!' },
      shape: ['f#...#f', '#.....#', '.......', '.......', '.......', '#.....#', 'f#...#f'], stamps: [[2, 3, BEE], [3, 3, JAR]], seed: 22, kinds: 4, moves: 22, goals: [pick(CARROT, 4), pick(APPLE, 18)], par: [1500, 10] },
    { title: { ro: 'Inima', en: 'The Heart' }, tip: { ro: 'Fructul de aur îți dă o scară: cu ea schimbi oricare două fructe, oricât de departe.', en: 'The golden fruit gives you a ladder: with it you swap any two fruit, however far apart.' },
      shape: ['#..#..#', '.......', '.......', '.......', '#.....#', '##...##', '###.###'], stamps: [[3, 2, GOLD]], kinds: 5, moves: 24, goals: [score(1500)], par: [1800, 5] },
    { title: { ro: 'Coșul cel mare', en: 'The Big Basket' }, tip: { ro: 'Șase feluri și o ladă cu colțuri lipsă. Cheamă ajutoarele!', en: 'Six kinds and a crate with missing corners. Call the helpers!' },
      shape: ['##...##', '#.....#', '.......', '.......', '.......', '#.....#', '##...##'], kinds: 6, moves: 32, goals: [pick(BERRY, 10), pick(CARROT, 10)], par: [1150, 5] },
  ]),
  ...unit(3, [
    { title: { ro: 'Frunze', en: 'Leaves' }, tip: { ro: 'Sub unele fructe stau frunze. Culege fructele de pe ele, ca să le cureți.', en: 'Leaves lie under some of the fruit. Pick the fruit on them to clear them away.' },
      shape: ['.......', '.......', '..~~~..', '..~~~..', '..~~~..', '.......', '.......'], kinds: 5, moves: 20, goals: [LEAVES], par: [1650, 5] },
    { title: { ro: 'Covorul de frunze', en: 'The Carpet of Leaves' },
      shape: ['.......', '.......', '.......', '.......', '.~~~~~.', '.~~~~~.', '.......'], stamps: [[3, 1, GOLD]], kinds: 5, moves: 22, goals: [LEAVES], par: [1900, 12] },
    { title: { ro: 'Lădițe', en: 'Little Crates' }, tip: { ro: 'Lădițele nu se mișcă. Fă o potrivire lângă ele, ca să le spargi.', en: 'The little crates do not move. Make a match beside them to break them.' },
      shape: ['.......', '.......', '.......', '.......', '.......', '.......', '#XXXXX#'], kinds: 5, moves: 22, goals: [crates(5)], par: [1350, 12] },
    { title: { ro: 'Stupul', en: 'The Beehive' }, tip: { ro: 'Cinci în linie fac un stup. Schimbă-l cu un fruct: albinele culeg toate fructele de felul acela!', en: 'Five in a line make a beehive. Swap it with a fruit: the bees pick every one of that kind!' },
      shape: ['.......', '.......', '.......', '..a.a..', '.......', '.......', '.......'], stamps: [[3, 3, HIVE]], lesson: HIVE, seed: 437, kinds: 5, moves: 18, goals: [pick(APPLE, 30)], hintSec: 3, par: [1500, 5] },
    { title: { ro: 'Lada mare', en: 'The Big Crate' }, tip: { ro: 'Ariciul și borcanul curăță împreună trei rânduri. Culege sub ei, ca să coboare până la frunze!', en: 'The hedgehog and the jar clear three rows together. Pick what is under them, so they come down to the leaves!' },
      shape: ['.......', '.......', '.......', '~~~~~~~', '~~~~~~~', '.......', '.......', '.......'], stamps: [[3, 1, ROW], [4, 1, JAR]], kinds: 5, moves: 26, goals: [LEAVES], par: [2300, 14] },
    { title: { ro: 'Frunze și lădițe', en: 'Leaves and Crates' }, tip: { ro: 'La lădițele din colțuri nu ajunge nicio potrivire. Trimite un ajutor!', en: 'No match gets to the little crates in the corners. Send a helper!' },
      shape: ['.......', '..~~~..', '.~~~~~.', '.~~~~~.', '..~~~..', '#.....#', 'XX.#.XX'], stamps: [[3, 0, GOLD]], kinds: 5, moves: 30, goals: [LEAVES, crates(4)], par: [2050, 16] },
    { title: { ro: 'Puține mutări', en: 'Few Moves' }, tip: { ro: 'Doar câteva mutări: caută potrivirile mari și ajutoarele.', en: 'Only a few moves: look for the big matches and the helpers.' },
      shape: ['#.....#', '.......', '.......', '...#...', '.......', '.......', '#.....#'], kinds: 5, moves: 16, goals: [score(1000)], par: [1300, 4] },
    { title: { ro: 'Marea recoltă', en: 'The Great Harvest' }, tip: { ro: 'Cea mai mare ladă din livadă: frunze, lădițe și șase feluri. Ia-o pe îndelete!', en: 'The biggest crate in the orchard: leaves, crates and six kinds. Take your time!' },
      shape: ['~#...#~', '#.....#', '..~~~..', '..~.~..', '..~.~..', '..~~~..', '.......', '##XXX##'], stamps: [[1, 1, GOLD], [5, 4, GOLD]], kinds: 6, moves: 44, goals: [LEAVES, crates(3), pick(APPLE, 12)], par: [2650, 24] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
