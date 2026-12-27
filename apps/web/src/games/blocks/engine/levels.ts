import type { Goal, LevelDef, Mix, Par, Text } from './types';

/**
 * The adventure: 3 units of 8 plots. Unit 1 is the first beds (small patches, rows and columns, two beds at once, the
 * chain), unit 2 the weeds (a plot that starts with weeds to pull out by picking their beds, and only so many patches to
 * do it with), unit 3 the big garden (large patches that need room kept for them, and scores that ask for chains). The
 * last plot of each unit is its boss: it mixes what the unit taught, with patches to spare for a careful gardener only.
 * A level deals by its own seed (its id, or the seed it names where the id deals far luckier or unluckier than most);
 * the pars are about seven tenths of what the bot does over many deals, and `levels.test.ts` plays every level with the
 * bot, with a gardener who does not think, with one who presses at random and with nobody at all.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Primele rânduri', en: 'First Rows' }, about: { ro: 'Petice mici, rânduri și coloane de umplut.', en: 'Small patches, rows and columns to fill.' } },
  { unit: 2, title: { ro: 'Buruienile', en: 'The Weeds' }, about: { ro: 'Buruieni de scos și petice numărate.', en: 'Weeds to pull out, and only so many patches.' } },
  { unit: 3, title: { ro: 'Grădina mare', en: 'The Big Garden' }, about: { ro: 'Petice mari, lanțuri și scoruri de atins.', en: 'Large patches, chains and scores to reach.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  goal: Goal;
  budget?: number;
  plot?: string[];
  dew?: [number, number];
  mix: Mix;
  par: Par;
  seed?: number;
}

/** The sunflower comes with „Două deodată”, the level that teaches two beds at once. */
const SUN_FROM = 3;

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    goal: r.goal,
    ...(r.budget ? { budget: r.budget } : {}),
    ...(r.plot ? { plot: r.plot } : {}),
    ...(n > 1 || i >= SUN_FROM ? { sun: true } : {}),
    ...(r.dew ? { dew: r.dew } : {}),
    mix: r.mix,
    par: r.par,
    ...(r.seed ? { seed: r.seed } : {}),
  }));
}

const beds = (count: number): Goal => ({ kind: 'beds', count });
const score = (points: number): Goal => ({ kind: 'score', score: points });
const WEEDS: Goal = { kind: 'weeds' };

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Primul rând', en: 'The First Row' },
      tip: { ro: 'Trage un petic pe grădină. Un rând plin de la un capăt la altul înflorește și este cules.', en: 'Drag a patch onto the plot. A row planted from end to end blooms and is picked.' },
      goal: beds(2), mix: { tiny: 3, small: 2 }, par: { patches: 6, score: 150 }, seed: 3,
      plot: ['........', '........', '........', '........', '........', '........', '22.11444', '3311.222'] },
    { title: { ro: 'Rânduri și coloane', en: 'Rows and Columns' },
      tip: { ro: 'Și o coloană plină, de sus până jos, se culege: se numără ca un rând.', en: 'A column planted from top to bottom is picked too: it counts as a row.' },
      goal: beds(3), mix: { tiny: 2, small: 3 }, par: { patches: 15, score: 300 }, seed: 2,
      plot: ['...2....', '...2....', '...2....', '........', '........', '...3....', '...3....', '...4....'] },
    { title: { ro: 'Trei petice', en: 'Three Patches' },
      tip: { ro: 'Când le-ai plantat pe toate trei, vin altele. Găsește întâi locul peticului cel mai mare.', en: 'When all three are planted, three more come. Find the place of the largest patch first.' },
      goal: beds(4), mix: { tiny: 2, small: 3 }, par: { patches: 22, score: 400 } },
    { title: { ro: 'Două deodată', en: 'Two at Once' },
      tip: { ro: 'Culege două rânduri cu un singur petic și crește o floarea-soarelui. Umple rândul ei: ea seamănă și coloana!', en: 'Pick two rows with one patch and a sunflower grows. Fill its row, and it sows its column too!' },
      goal: beds(5), mix: { tiny: 1, small: 3 }, par: { patches: 18, score: 650 },
      plot: ['........', '........', '........', '........', '........', '........', '222..333', '114..224'] },
    { title: { ro: 'Lanțul', en: 'The Chain' },
      tip: { ro: 'Culege din nou înainte să plantezi trei petice la rând fără cules: lanțul crește și punctele la fel.', en: 'Pick again before three patches go down without a pick: the chain grows, and so do the points.' },
      goal: beds(6), mix: { tiny: 1, small: 3 }, par: { patches: 28, score: 700 },
      plot: ['........', '........', '........', '........', '........', '.....s..', '........', '........'] },
    { title: { ro: 'Colțuri și trepte', en: 'Corners and Steps' },
      tip: { ro: 'Peticele nu se întorc: caută locul în care intră așa cum sunt.', en: 'Patches cannot be turned: look for the place they fit as they are.' },
      goal: beds(7), mix: { tiny: 1, small: 3, mid: 1 }, par: { patches: 31, score: 1000 }, seed: 16 },
    { title: { ro: 'Grădina răvășită', en: 'The Ruffled Garden' },
      goal: beds(8), mix: { tiny: 2, small: 3, mid: 1 }, par: { patches: 31, score: 1350 }, seed: 1,
      plot: ['1..2..3.', '..4...3.', '.5..6...', '.5....7.', '...1s...', '2.....3.', '2..4....', '..5...66'] },
    { title: { ro: 'Recolta cea mare', en: 'The Big Harvest' },
      goal: beds(12), mix: { tiny: 1, small: 3, mid: 2 }, par: { patches: 40, score: 1900 }, seed: 8,
      plot: ['1.2..3.4', '1.2..3.4', '........', '..55....', '....66..', '........', '7.1..2.3', '7.1..2.3'] },
  ]),
  ...unit(2, [
    { title: { ro: 'Prima buruiană', en: 'The First Weed' },
      tip: { ro: 'Buruienile nu se culeg singure: umple rândul sau coloana lor și dispar și ele.', en: 'Weeds do not go by themselves: fill their row or their column and they go with it.' },
      goal: WEEDS, mix: { tiny: 2, small: 3 }, par: { patches: 8, score: 100 },
      plot: ['........', '........', '........', '........', '........', '........', '........', '..#..#..'] },
    { title: { ro: 'Petice numărate', en: 'Counted Patches' },
      tip: { ro: 'Ai doar câteva petice. Nu le irosi departe de buruieni.', en: 'You have only so many patches. Do not waste them far from the weeds.' },
      goal: WEEDS, budget: 18, mix: { tiny: 2, small: 3 }, par: { patches: 13, score: 150 }, seed: 1,
      plot: ['........', '........', '........', '...#....', '...#....', '........', '........', '#......#'] },
    { title: { ro: 'Patru colțuri', en: 'Four Corners' },
      goal: WEEDS, budget: 20, mix: { tiny: 1, small: 3, mid: 1 }, par: { patches: 14, score: 150 }, seed: 2,
      plot: ['#......#', '........', '........', '........', '........', '........', '........', '#......#'] },
    { title: { ro: 'Cuibul de buruieni', en: 'The Nest of Weeds' },
      tip: { ro: 'O coloană culeasă scoate toate buruienile din ea deodată.', en: 'One column picked pulls out every weed in it at once.' },
      goal: WEEDS, budget: 14, mix: { tiny: 1, small: 3, mid: 1 }, par: { patches: 10, score: 150 }, seed: 1,
      plot: ['........', '........', '...#....', '...##...', '...##...', '....#...', '........', '........'] },
    { title: { ro: 'Pe diagonală', en: 'On the Slant' },
      tip: { ro: 'Culege rândul sau coloana cu picătura de rouă: vine stropitoarea! Ea golește nouă locuri, și de buruieni.', en: 'Pick the row or the column with the dewdrop: the watering can comes! It frees nine places, weeds and all.' }, dew: [3, 4],
      goal: WEEDS, budget: 26, mix: { tiny: 1, small: 3, mid: 1 }, par: { patches: 20, score: 500 },
      plot: ['........', '.#......', '..#.....', '........', '........', '.....#..', '......#.', '........'] },
    { title: { ro: 'Gardul viu', en: 'The Hedge' },
      goal: WEEDS, budget: 20, mix: { tiny: 1, small: 2, mid: 2 }, par: { patches: 14, score: 150 },
      plot: ['........', '........', '#..#..#s', '........', '........', '.#..#..#', '........', '........'] },
    { title: { ro: 'Buruieni peste tot', en: 'Weeds Everywhere' },
      goal: WEEDS, budget: 36, mix: { tiny: 1, small: 2, mid: 2 }, par: { patches: 31, score: 1150 }, seed: 1,
      plot: ['#..s....', '....#...', '.......#', '..#.....', '.....#..', '#.......', '...#....', '......#.'] },
    { title: { ro: 'Grădina părăsită', en: 'The Forsaken Garden' }, dew: [4, 4],
      goal: WEEDS, budget: 40, mix: { tiny: 1, small: 2, mid: 3 }, par: { patches: 32, score: 1550 }, seed: 1,
      plot: ['#..#....', '......#.', '.#......', '....#..#', '#.......', '..#..#..', '.......#', '.#..#...'] },
  ]),
  ...unit(3, [
    { title: { ro: 'Petice mari', en: 'Large Patches' },
      tip: { ro: 'Peticele mari au nevoie de loc. Păstrează un colț liber pentru ele.', en: 'Large patches need room. Keep a corner free for them.' },
      goal: beds(6), mix: { small: 2, mid: 3, big: 2 }, par: { patches: 20, score: 950 },
      plot: ['........', '........', '........', '........', '........', '........', '.s......', '........'] },
    { title: { ro: 'Puncte, puncte', en: 'Points, Points' },
      tip: { ro: 'Aici contează punctele: mai multe rânduri deodată și lanțuri lungi.', en: 'Here the points count: several rows at once, and long chains.' },
      goal: score(1500), mix: { small: 2, mid: 3, big: 2 }, par: { patches: 23, chain: 3 } },
    { title: { ro: 'Loc pentru cel mare', en: 'Room for the Big One' },
      goal: beds(9), budget: 34, mix: { small: 1, mid: 3, big: 3 }, par: { patches: 28, score: 1700 } },
    { title: { ro: 'Buruieni și petice mari', en: 'Weeds and Big Patches' }, dew: [3, 6],
      goal: WEEDS, budget: 30, mix: { small: 2, mid: 3, big: 2 }, par: { patches: 24, score: 700 }, seed: 7,
      plot: ['........', '........', '.#....#.', '...##...', '...##...', '.#....#.', '........', '........'] },
    { title: { ro: 'Lanțul lung', en: 'The Long Chain' },
      tip: { ro: 'Pregătește două rânduri aproape pline, apoi culege-le unul după altul.', en: 'Get two rows nearly full, then pick them one after the other.' },
      goal: score(2500), budget: 36, mix: { small: 2, mid: 3, big: 2 }, par: { patches: 32, chain: 4 }, seed: 3 },
    { title: { ro: 'Douăsprezece rânduri', en: 'Twelve Rows' },
      goal: beds(12), budget: 42, mix: { small: 2, mid: 3, big: 3 }, par: { patches: 35, score: 2450 }, seed: 1,
      plot: ['........', '.s......', '........', '........', '........', '........', '........', '........'] },
    { title: { ro: 'Grădina de vară', en: 'The Summer Garden' },
      goal: score(3000), budget: 40, mix: { small: 2, mid: 3, big: 2 }, par: { patches: 35, chain: 5 }, seed: 3,
      plot: ['........', '..1..2..', '........', '.3....4.', '.3....4.', '........', '..5..6..', '........'] },
    { title: { ro: 'Marea grădină', en: 'The Great Garden' }, dew: [0, 1],
      goal: WEEDS, budget: 42, mix: { tiny: 1, small: 2, mid: 3, big: 2 }, par: { patches: 32, score: 1200 },
      plot: ['#..s...#', '........', '..#..#..', '...##...', '...##...', '..#..#..', '........', '#......#'] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);

/** How many weeds a level's plot starts with (its goal and its page say the number). */
export const weedsOf = (def: LevelDef): number => (def.plot ?? []).reduce((n, line) => n + [...line].filter((c) => c === '#').length, 0);
