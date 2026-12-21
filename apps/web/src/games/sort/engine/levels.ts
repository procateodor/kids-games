import type { LevelDef, Text } from './types';

/**
 * The adventure: 3 units of 8 puzzles (D-166). Unit 1 is the game itself: three and four kinds of treat with two empty
 * baskets to help. Unit 2 takes one of the empty baskets away and counts the moves. Unit 3 lays a cloth over some
 * baskets (only the top thing is seen until it is taken), starts a clock, and its last puzzles mix them. The last
 * puzzle of each unit is its boss: a kind more than the unit had. A level says how many kinds, spare baskets and
 * cloths it has and how long its shortest solution is; its deal comes from its seed (its id) and is checked by the
 * solver, so it is the same puzzle every time. `levels.test.ts` sorts every one.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Primele coșuri', en: 'The First Baskets' }, about: { ro: 'Trei și patru feluri de bunătăți, cu două coșuri goale de ajutor.', en: 'Three and four kinds of treat, with two empty baskets to help.' } },
  { unit: 2, title: { ro: 'Un singur coș gol', en: 'One Empty Basket' }, about: { ro: 'Mai multe feluri, un singur coș de ajutor și mutări numărate.', en: 'More kinds, a single spare basket and counted moves.' } },
  { unit: 3, title: { ro: 'Șervetul și ceasul', en: 'The Cloth and the Clock' }, about: { ro: 'Coșuri acoperite cu șervet, un ceas care ticăie și toți prietenii la masă.', en: 'Baskets under a cloth, a ticking clock and every friend at the table.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  kinds: number;
  spares: number;
  cloths?: number;
  par: [number, number];
  limited?: boolean;
  timed?: boolean;
}

/**
 * How much luck may do in a level (see `PuzzleSpec.luck`). Of players who press at random, at most one in twenty-five
 * sorts a counted or a clocked level with one spare basket at all, and one in twelve such a level with two (where no
 * move is a dead end, so more of them get through). In a level with no limit luck is measured against the second star:
 * at most one in twelve earns it, one in eight where there are only three kinds or a cloth (few small deals are harder,
 * and a cloth gives two moves more). The dealer's count is of 160 such players, and the deal kept is one whose count
 * came out low, so the true share is a little over these (levels.test.ts measures it with players of its own, D-166).
 */
function luckOf(r: Row): number {
  if (r.limited || r.timed) return r.spares === 1 ? 0.04 : 1 / 12;
  return r.cloths || r.kinds === 3 ? 1 / 8 : 1 / 12;
}

/**
 * Where each level's deal stands in its seed's sequence (`Deal.at`), worked out once by the dealer, so a level opens at
 * once instead of searching for its deal on the child's device. `levels.test.ts` deals every level afresh and checks
 * these; after a change to the rules or the checks the test prints the new table.
 */
export const DEAL_AT: Readonly<Record<string, number>> = {
  'u1-1': 493399942, 'u1-2': -409982670, 'u1-3': -705334736, 'u1-4': 1093143875, 'u1-5': 1252956488, 'u1-6': 672610658, 'u1-7': 1433953741, 'u1-8': 1384858626,
  'u2-1': 25936479, 'u2-2': 1620263776, 'u2-3': 1343475866, 'u2-4': 1958372399, 'u2-5': -698477694, 'u2-6': 1377919310, 'u2-7': -2064967196, 'u2-8': -2074330033,
  'u3-1': -1966853704, 'u3-2': 831858025, 'u3-3': 1548658014, 'u3-4': -626725426, 'u3-5': 1085244606, 'u3-6': -961664770, 'u3-7': -413959472, 'u3-8': -772014993,
};

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    ...(DEAL_AT[`u${n}-${i + 1}`] !== undefined ? { dealAt: DEAL_AT[`u${n}-${i + 1}`] } : {}),
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    kinds: r.kinds,
    spares: r.spares,
    cloths: r.cloths ?? 0,
    par: r.par,
    ...(r.limited ? { limited: true } : {}),
    ...(r.timed ? { timed: true } : {}),
    luck: luckOf(r),
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Primul coș', en: 'The First Basket' }, tip: { ro: 'Atinge un coș ca să ridici ce e deasupra, apoi atinge alt coș ca să-l pui acolo. Un lucru merge doar într-un coș gol sau peste unul la fel.', en: 'Tap a basket to lift what is on top, then tap another basket to put it there. A thing only goes into an empty basket or onto one of its own kind.' },
      kinds: 3, spares: 2, par: [5, 6] },
    { title: { ro: 'La fel cu la fel', en: 'Like with Like' }, tip: { ro: 'Lucrurile la fel care stau unul peste altul se mută împreună.', en: 'Things of one kind lying on each other move together.' },
      kinds: 3, spares: 2, par: [7, 8] },
    { title: { ro: 'Trei prieteni', en: 'Three Friends' }, tip: { ro: 'Când un coș are patru la fel, e gata: prietenul lui vine să-l ia.', en: 'When a basket holds four of a kind it is done: its friend comes for it.' },
      kinds: 3, spares: 2, par: [8, 10] },
    { title: { ro: 'Al patrulea coș', en: 'A Fourth Basket' }, tip: { ro: 'Te-ai încurcat? Săgeata întoarsă dă înapoi o mutare, iar becul îți arată una bună.', en: 'In a tangle? The turned arrow takes a move back, and the light bulb shows you a good one.' },
      kinds: 4, spares: 2, par: [8, 9] },
    { title: { ro: 'Cu grijă', en: 'With Care' }, tip: { ro: 'Cu cât faci mai puține mutări, cu atât primești mai multe stele.', en: 'The fewer moves you make, the more stars you get.' },
      kinds: 4, spares: 2, par: [10, 11] },
    { title: { ro: 'Zi de târg', en: 'Market Day' },
      kinds: 4, spares: 2, par: [11, 12] },
    { title: { ro: 'Coșuri pline', en: 'Full Baskets' },
      kinds: 4, spares: 2, par: [12, 14] },
    { title: { ro: 'Cinci prieteni', en: 'Five Friends' },
      kinds: 5, spares: 2, par: [13, 15] },
  ]),
  ...unit(2, [
    { title: { ro: 'Loc puțin', en: 'Little Room' }, tip: { ro: 'Acum ai un singur coș gol. Gândește-te bine înainte să-l umpli!', en: 'Now there is only one empty basket. Think well before you fill it!' },
      kinds: 4, spares: 1, par: [8, 10] },
    { title: { ro: 'Mutări numărate', en: 'Counted Moves' }, tip: { ro: 'De acum mutările sunt numărate. Dacă se termină înainte să umpli coșurile, o iei de la capăt.', en: 'From now on the moves are counted. If they run out before the baskets are full, you start again.' },
      kinds: 4, spares: 1, par: [10, 12], limited: true },
    { title: { ro: 'Cinci feluri', en: 'Five Kinds' },
      kinds: 5, spares: 1, par: [11, 13], limited: true },
    { title: { ro: 'Gândește înainte', en: 'Think Ahead' }, tip: { ro: 'Nu acoperi un lucru de care vei avea nevoie curând.', en: 'Do not cover a thing you will need soon.' },
      kinds: 5, spares: 1, par: [13, 14], limited: true },
    { title: { ro: 'Pe rând', en: 'One by One' },
      kinds: 5, spares: 1, par: [15, 16], limited: true },
    { title: { ro: 'Șase feluri', en: 'Six Kinds' },
      kinds: 6, spares: 1, par: [14, 16], limited: true },
    { title: { ro: 'Cămara', en: 'The Pantry' },
      kinds: 6, spares: 1, par: [17, 18], limited: true },
    { title: { ro: 'Marea împărțeală', en: 'The Great Share-Out' },
      kinds: 6, spares: 1, par: [19, 20], limited: true },
  ]),
  ...unit(3, [
    { title: { ro: 'Sub șervet', en: 'Under the Cloth' }, tip: { ro: 'Unele coșuri au un șervet: vezi doar lucrul de deasupra. Ia-l, și apare cel de sub el.', en: 'Some baskets wear a cloth: you see only the thing on top. Take it, and the one under it comes out.' },
      kinds: 4, spares: 2, cloths: 2, par: [9, 11] },
    { title: { ro: 'Ce se ascunde?', en: 'What Is Hiding?' },
      kinds: 5, spares: 2, cloths: 2, par: [13, 15] },
    { title: { ro: 'Ceasul', en: 'The Clock' }, tip: { ro: 'Acum ticăie un ceas. Umple coșurile înainte să se termine timpul.', en: 'Now a clock is ticking. Fill the baskets before the time runs out.' },
      kinds: 5, spares: 1, par: [12, 14], timed: true },
    { title: { ro: 'Trei șervete', en: 'Three Cloths' },
      kinds: 5, spares: 2, cloths: 3, par: [14, 16] },
    { title: { ro: 'Repede și bine', en: 'Quick and Right' },
      kinds: 6, spares: 1, par: [15, 17], timed: true },
    { title: { ro: 'Ține minte', en: 'Remember' }, tip: { ro: 'Șervete și mutări numărate. Dacă o iei de la capăt, ține minte ce era sub fiecare șervet.', en: 'Cloths and counted moves. If you start again, remember what lay under each cloth.' },
      kinds: 6, spares: 2, cloths: 2, par: [17, 19], limited: true },
    { title: { ro: 'Contra timp', en: 'Against the Clock' },
      kinds: 6, spares: 1, par: [17, 19], limited: true, timed: true },
    { title: { ro: 'Ospățul din poiană', en: 'The Feast in the Glade' },
      kinds: 7, spares: 2, cloths: 2, par: [20, 23], limited: true, timed: true },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
