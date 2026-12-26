import type { Goal, LevelDef, Rules, Text } from './types';

/**
 * The adventure: 3 units of 8 harvests, each one teaching one thing. Unit 1 is the basket (moving, catching, fruit in
 * a row, golden fruit, the first gift), and nothing in it can be lost: a missed apple only starts the count again.
 * Unit 2 is choosing: rotten fruit to let fall, goals that ask for one kind, the wind. Unit 3 is the storm: gusts that
 * turn, fruit in rows and zigzags, two at once far apart, harvests by the clock. The last harvest of each unit is its
 * boss: longer, with everything the unit taught. What falls comes from the level's seed, the same on every try.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Coșul', en: 'The Basket' }, about: { ro: 'Mișcă coșul, prinde merele și adună-le la rând.', en: 'Move the basket, catch the apples and string them together.' } },
  { unit: 2, title: { ro: 'Alege ce culegi', en: 'Choose What You Catch' }, about: { ro: 'Unele fructe sunt stricate, iar uneori contează un singur fel.', en: 'Some fruit is rotten, and sometimes only one kind counts.' } },
  { unit: 3, title: { ro: 'Furtuna', en: 'The Storm' }, about: { ro: 'Vântul se schimbă, iar fructele cad în șiruri, tot mai repede.', en: 'The wind turns, and the fruit falls in rows, faster and faster.' } },
];

/** How fruit falls in each unit unless a level says otherwise: slower, sparser and into a wider basket at first. */
const BASE: Record<1 | 2 | 3, Rules> = {
  1: { basket: 2.6, fall: 2.5, gap: 2, hang: 0.7, kinds: ['apple'], rotten: 0, golden: 0, gifts: [], giftEvery: 13, patterns: ['single'], wind: 0, gusts: false, maxSlips: 0, strict: false },
  2: { basket: 2.3, fall: 3.1, gap: 1.35, hang: 0.55, kinds: ['apple', 'berry'], rotten: 0.25, golden: 0.08, gifts: [], giftEvery: 11, patterns: ['single', 'single', 'row'], wind: 0, gusts: false, maxSlips: 3, strict: false },
  3: { basket: 2.1, fall: 3.7, gap: 1.05, hang: 0.45, kinds: ['apple', 'berry', 'acorn'], rotten: 0.22, golden: 0.1, gifts: ['wide', 'shield'], giftEvery: 12, patterns: ['single', 'single', 'row'], wind: 0, gusts: false, maxSlips: 3, strict: false },
};

interface Row {
  title: Text;
  tip?: Text;
  goal: Goal;
  /** A harvest by the clock: its length in seconds. */
  clock?: number;
  /** The second star's score in such a harvest. */
  par?: number;
  /** The mistakes the third star forgives (none, or one on a boss, unless a harvest says otherwise). */
  slips?: number;
  rules?: Partial<Rules>;
}

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    goal: r.goal,
    clockSec: r.clock ?? 0,
    ...(r.par ? { par: r.par } : {}),
    rules: { ...BASE[n], ...r.rules },
    slips: r.slips ?? (i === rows.length - 1 ? 1 : 0),
  }));
}

const fruit = (n: number): Goal => ({ type: 'fruit', n });

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Primul măr', en: 'First Apple' }, tip: { ro: 'Du coșul sub măr. Umbra de pe iarbă îți arată unde cade.', en: 'Bring the basket under the apple. The shadow on the grass shows where it will land.' },
      goal: fruit(6) },
    { title: { ro: 'Mere, mere', en: 'Apples, Apples' },
      goal: fruit(10), rules: { gap: 1.7 } },
    { title: { ro: 'La rând', en: 'In a Row' }, tip: { ro: 'Fiecare fruct prins la rând valorează mai mult. Unul scăpat ia numărătoarea de la capăt.', en: 'Each fruit caught in a row is worth more. A missed one starts the count again.' },
      goal: fruit(12), rules: { gap: 1.6, patterns: ['single', 'row'] } },
    { title: { ro: 'Mărul de aur', en: 'The Golden Apple' }, tip: { ro: 'Fructele aurii cad mai repede și aduc mult mai multe puncte.', en: 'Golden fruit falls faster and is worth many more points.' },
      goal: fruit(12), rules: { gap: 1.6, golden: 0.3, patterns: ['single', 'single', 'row'] } },
    { title: { ro: 'Cadoul', en: 'The Gift' }, tip: { ro: 'Prinde cadoul: coșul se lățește pentru o vreme.', en: 'Catch the gift: the basket grows wider for a while.' },
      goal: fruit(14), rules: { gap: 1.5, firstGift: 'wide', gifts: ['wide'], patterns: ['single', 'single', 'row'] } },
    { title: { ro: 'Mere și căpșuni', en: 'Apples and Strawberries' }, tip: { ro: 'Acum cad două feluri de fructe. Toate sunt bune!', en: 'Two kinds of fruit fall now. All of them are good!' },
      goal: fruit(16), rules: { gap: 1.5, kinds: ['apple', 'berry'], golden: 0.1, gifts: ['wide'], patterns: ['single', 'single', 'row'] } },
    { title: { ro: 'Mai repede', en: 'Faster' }, tip: { ro: 'Fructele cad mai repede. Privește în sus, spre coroane, ca să le vezi din timp.', en: 'The fruit falls faster. Look up at the crowns to see it early.' },
      goal: fruit(18), rules: { fall: 3.2, gap: 1.35, kinds: ['apple', 'berry'], golden: 0.1, gifts: ['wide'], patterns: ['single', 'single', 'row'] } },
    { title: { ro: 'Livada plină', en: 'The Full Orchard' }, tip: { ro: 'Tot ce ai învățat: șiruri, fructe aurii și cadouri.', en: 'All you have learnt: rows, golden fruit and gifts.' },
      goal: fruit(30), rules: { fall: 3.1, gap: 1.3, kinds: ['apple', 'berry'], golden: 0.15, gifts: ['wide'], giftEvery: 10, patterns: ['single', 'row', 'row'] } },
  ]),
  ...unit(2, [
    { title: { ro: 'Fructe stricate', en: 'Rotten Fruit' }, tip: { ro: 'Fructele mov, încruntate, sunt stricate: lasă-le să cadă pe iarbă.', en: 'Purple, frowning fruit is rotten: let it fall on the grass.' },
      goal: fruit(12), rules: { rotten: 0.4, golden: 0, patterns: ['single'] } },
    { title: { ro: 'Umbrela de frunză', en: 'The Leaf Umbrella' }, tip: { ro: 'Umbrela de frunză te apără de un fruct stricat.', en: 'The leaf umbrella keeps one rotten fruit off you.' },
      goal: fruit(14), rules: { rotten: 0.4, firstGift: 'shield', gifts: ['shield'], giftEvery: 9 } },
    { title: { ro: 'Doar căpșuni', en: 'Strawberries Only' }, tip: { ro: 'Aici contează doar căpșunile. Merele nu te costă nimic.', en: 'Only strawberries count here. The apples cost you nothing.' },
      goal: { type: 'kind', kind: 'berry', n: 8 }, rules: { gap: 1.2, rotten: 0, golden: 0, patterns: ['single'], maxSlips: 0 } },
    { title: { ro: 'Zece ghinde', en: 'Ten Acorns' }, tip: { ro: 'Bara de sus numără ghindele prinse.', en: 'The bar at the top counts the acorns you catch.' },
      goal: { type: 'kind', kind: 'acorn', n: 10 }, rules: { gap: 1.2, kinds: ['apple', 'berry', 'acorn'], rotten: 0.2 } },
    { title: { ro: 'Magnetul', en: 'The Magnet' }, tip: { ro: 'Magnetul trage fructele bune spre coș.', en: 'The magnet draws good fruit towards the basket.' },
      goal: fruit(16), rules: { rotten: 0.2, firstGift: 'magnet', gifts: ['magnet'], giftEvery: 10 } },
    { title: { ro: 'Bate vântul', en: 'The Wind Blows' }, tip: { ro: 'Vântul duce fructele într-o parte. Urmărește umbra de pe iarbă.', en: 'The wind carries the fruit sideways. Follow the shadow on the grass.' },
      goal: fruit(16), rules: { wind: 0.7, rotten: 0.15 } },
    { title: { ro: 'Culesul cu ceas', en: 'Harvest by the Clock' }, tip: { ro: 'Ceasul arată cât ține culesul. Prinde destule fructe până se oprește.', en: 'The clock shows how long the harvest lasts. Catch enough fruit before it stops.' },
      goal: fruit(20), clock: 40, par: 850, rules: { rotten: 0.2, gifts: ['wide', 'shield'] } },
    { title: { ro: 'Coșul plin', en: 'The Full Basket' }, tip: { ro: 'Fructe stricate, vânt și cadouri: alege bine ce prinzi.', en: 'Rotten fruit, wind and gifts: choose well what you catch.' },
      goal: fruit(32), rules: { fall: 3.4, gap: 1.15, kinds: ['apple', 'berry', 'acorn'], wind: -0.6, golden: 0.12, gifts: ['wide', 'shield', 'magnet'], giftEvery: 10 } },
  ]),
  ...unit(3, [
    { title: { ro: 'Rafale', en: 'Gusts' }, tip: { ro: 'Vântul își schimbă direcția. Umbrele se mută odată cu el.', en: 'The wind changes direction. The shadows move with it.' },
      goal: fruit(18), rules: { wind: 0.9, gusts: true, rotten: 0.15 } },
    { title: { ro: 'Șiruri', en: 'Rows' }, tip: { ro: 'Fructele cad în șir: plimbă coșul lin de la un capăt la altul.', en: 'The fruit falls in a row: sweep the basket smoothly from one end to the other.' },
      goal: fruit(22), rules: { patterns: ['row', 'row', 'single'] } },
    { title: { ro: 'Zigzag', en: 'Zigzag' }, tip: { ro: 'Stânga, dreapta, stânga: ține ritmul.', en: 'Left, right, left: keep the beat.' },
      goal: fruit(22), rules: { patterns: ['zigzag', 'zigzag', 'single'] } },
    { title: { ro: 'Alege!', en: 'Choose!' }, tip: { ro: 'Două cad deodată, departe una de alta. Cel auriu aduce mai multe puncte, dar celălalt îți ține șirul.', en: 'Two fall at once, far apart. The golden one brings more points, but the other keeps your streak.' },
      goal: { type: 'score', n: 600 }, clock: 45, par: 900, slips: 10, rules: { rotten: 0.1, golden: 0, patterns: ['pair', 'pair', 'single'] } },
    { title: { ro: 'Timp încetinit', en: 'Slow Time' }, tip: { ro: 'Cadoul cu melc încetinește totul o vreme.', en: 'The snail gift slows everything down for a while.' },
      goal: fruit(24), rules: { fall: 4.5, gap: 0.9, firstGift: 'slow', gifts: ['slow'], giftEvery: 9, patterns: ['single', 'row', 'zigzag'] } },
    { title: { ro: 'Iute ca vântul', en: 'Fast as the Wind' }, tip: { ro: 'Un fruct bun între două stricate: stai chiar sub el.', en: 'A good fruit between two rotten ones: stand right under it.' },
      goal: fruit(32), clock: 45, par: 1700, slips: 2, rules: { fall: 4.5, gap: 0.85, gifts: ['wide', 'shield', 'slow'], patterns: ['single', 'row', 'zigzag', 'trap'] } },
    { title: { ro: 'Fără scăpări', en: 'None Dropped' }, tip: { ro: 'Un fruct bun scăpat e o greșeală aici, iar la cinci culesul se oprește. Trambulina din cadou aruncă fructele înapoi în sus.', en: 'A good fruit missed is a mistake here, and five end the harvest. The trampoline in the gift throws the fruit back up.' },
      goal: fruit(20), rules: { kinds: ['apple', 'berry', 'carrot'], strict: true, maxSlips: 5, firstGift: 'bounce', gifts: ['bounce'], patterns: ['single', 'row', 'zigzag'] } },
    { title: { ro: 'Marea furtună', en: 'The Great Storm' }, tip: { ro: 'Cel mai lung cules: rafale, șiruri, fructe stricate și toate cadourile.', en: 'The longest harvest: gusts, rows, rotten fruit and every gift.' },
      goal: fruit(50), clock: 75, par: 4000, rules: { fall: 4.3, gap: 0.9, kinds: ['apple', 'berry', 'carrot', 'acorn'], wind: 0.9, gusts: true, rotten: 0.25, golden: 0.12, gifts: ['wide', 'shield', 'magnet', 'slow', 'bounce'], giftEvery: 10, patterns: ['single', 'single', 'row', 'row', 'zigzag', 'pair', 'trap', 'rush'] } },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
