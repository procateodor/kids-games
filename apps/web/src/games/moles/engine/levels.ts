import { LAUGH_CHAIN } from './script';
import type { GiftKind, GoalKind, LevelDef, Plan, Text } from './types';

/**
 * The adventure: 3 units of 8 rounds, each teaching one thing. Unit 1 is the first burrows (a tap tickles a mole,
 * counting, the combo, the carrots, the quick and the golden mole, the first gift), unit 2 the friends who must not be
 * tapped and the moles with a pot on their head, unit 3 the busy garden (three at once, the sleepy mole's two
 * burrows, the scarecrow, rows that pop one after another). The last round of each unit is its boss: longer, with
 * everything the unit taught. A round is a clock and a goal; its moles are dealt from its plan (script.ts).
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Primele vizuini', en: 'The First Burrows' }, about: { ro: 'Gâdilă cârtițele care ies din vizuini și păzește morcovii.', en: 'Tickle the moles that pop out of their burrows and guard the carrots.' } },
  { unit: 2, title: { ro: 'Prieteni în grădină', en: 'Friends in the Garden' }, about: { ro: 'Prietenii ies să te salute: pe ei nu-i atinge. Unele cârtițe poartă oală!', en: 'Friends pop up to wave: do not tap them. Some moles wear a pot!' } },
  { unit: 3, title: { ro: 'Grădina aglomerată', en: 'The Busy Garden' }, about: { ro: 'Multe vizuini, cârtițe somnoroase și rânduri întregi care ies pe rând.', en: 'Many burrows, sleepy moles and whole rows popping one after another.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  grid?: readonly [number, number];
  sec: number;
  goal: readonly [GoalKind, number];
  gap: readonly [number, number];
  stay: readonly [number, number];
  mix?: Plan['mix'];
  first?: Plan['first'];
  gifts?: readonly GiftKind[];
  rows?: number;
  cap?: number;
  atOnce?: number;
  mistakes?: number;
  par?: number;
  ease?: number;
  laugh?: number;
  ring?: number;
}

/** What each unit's rounds share: the garden's size, how long the crumbs wiggle, how many may be up at once, and the second star's share. */
const BASE = {
  1: { grid: [3, 2], tell: 0.65, cap: 2, atOnce: 1, par: 1.5, ease: 0 },
  2: { grid: [3, 3], tell: 0.5, cap: 3, atOnce: 1, par: 2, ease: 0.5 },
  3: { grid: [4, 3], tell: 0.42, cap: 4, atOnce: 2, par: 2.4, ease: 0.5 },
} as const;

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  const base = BASE[n];
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    grid: r.grid ?? base.grid,
    goal: { kind: r.goal[0], n: r.goal[1] },
    plan: {
      sec: r.sec, gap: r.gap, stay: r.stay, tell: base.tell, cap: r.cap ?? base.cap, atOnce: r.atOnce ?? base.atOnce,
      mix: r.mix ?? { mole: 1 }, first: r.first ?? [], gifts: r.gifts ?? [], rows: r.rows ?? 0, ease: r.ease ?? base.ease,
    },
    // (it is met in u2-3, where two laughing are enough; the bigger garden asks one more)
    laugh: r.laugh ?? (n === 1 || (n === 2 && i < 2) ? 0 : LAUGH_CHAIN + n - 2),
    // (and rings on for two seconds in the levels after it: with less, slow hands never caught one again)
    ...(r.ring ? { ring: r.ring } : n === 3 || (n === 2 && i > 2) ? { ring: 120 } : {}),
    mistakes: r.mistakes ?? 1,
    parShare: r.par ?? base.par,
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Prima cârtiță', en: 'The First Mole' }, tip: { ro: 'Când o cârtiță scoate capul, atinge-o: o gâdili și fuge înapoi în vizuină.', en: 'When a mole pops its head out, tap it: you tickle it and it dives back into its burrow.' },
      grid: [2, 2], sec: 40, goal: ['count', 6], gap: [2.8, 2.5], stay: [4.6, 4], cap: 1, par: 1.2 },
    { title: { ro: 'Opt cârtițe', en: 'Eight Moles' }, tip: { ro: 'Bara de sus numără cârtițele gâdilate. Ai timp cât arată ceasul.', en: 'The bar at the top counts the moles you tickle. You have as long as the clock shows.' },
      grid: [2, 2], sec: 45, goal: ['count', 8], gap: [2.4, 2.1], stay: [4.2, 3.6], cap: 1, par: 1.2 },
    { title: { ro: 'Una după alta', en: 'One After Another' }, tip: { ro: 'Fiecare cârtiță gâdilată la rând valorează mai mult. Vizuinile goale lasă-le în pace!', en: 'Each mole tickled in a row is worth more. Leave the empty burrows alone!' },
      grid: [2, 2], sec: 45, goal: ['score', 150], gap: [2, 1.8], stay: [3.8, 3.4] },
    { title: { ro: 'Păzește morcovii', en: 'Guard the Carrots' }, tip: { ro: 'O cârtiță pe care n-o gâdili la timp pleacă cu un morcov. Grădina e mai mare acum!', en: 'A mole you do not tickle in time leaves with a carrot. The garden is bigger now!' },
      sec: 45, goal: ['carrots', 3], gap: [2, 1.7], stay: [3.6, 3.2] },
    { title: { ro: 'Cârtița grăbită', en: 'The Quick Mole' }, tip: { ro: 'Cârtița cu batic roșu stă puțin afară, dar valorează dublu. Fii pe fază!', en: 'The mole with the red scarf stays out only a moment, but is worth double. Be ready!' },
      sec: 50, goal: ['count', 12], gap: [1.9, 1.6], stay: [3.4, 3], mix: { mole: 3, quick: 1 }, first: ['mole', 'mole', 'quick'] },
    { title: { ro: 'Cârtița de aur', en: 'The Golden Mole' }, tip: { ro: 'Cârtița de aur vine rar și valorează cât cinci. Ea nu ia morcovi: vrea doar să se joace.', en: 'The golden mole comes rarely and is worth five. It takes no carrots: it only wants to play.' },
      sec: 50, goal: ['score', 300], gap: [1.9, 1.6], stay: [3.4, 3], mix: { mole: 4, quick: 1, gold: 1 }, first: ['mole', 'gold'] },
    { title: { ro: 'Cadoul', en: 'The Gift' }, tip: { ro: 'Din vizuini ies și cadouri. Atinge melcul: o vreme, cârtițele stau afară de două ori mai mult.', en: 'Gifts pop out of the burrows too. Tap the snail: for a while the moles stay out twice as long.' },
      sec: 50, goal: ['count', 14], gap: [1.8, 1.5], stay: [3.2, 2.8], mix: { mole: 4, quick: 1.2, gold: 0.4 }, gifts: ['slow'] },
    { title: { ro: 'Grădina Ilincăi', en: 'Ilinca’s Garden' }, tip: { ro: 'Toată grădina, cu tot ce ai învățat: gâdilă la rând și nu lăsa morcovii să plece.', en: 'The whole garden, with all you have learnt: tickle in a row and do not let the carrots go.' },
      sec: 60, goal: ['count', 20], gap: [1.7, 1.3], stay: [3.1, 2.5], mix: { mole: 4, quick: 1.5, gold: 0.5 }, gifts: ['slow'] },
  ]),
  ...unit(2, [
    { title: { ro: 'Bună, prieteni!', en: 'Hello, Friends!' }, tip: { ro: 'Prietenii ies doar să te salute. Pe ei nu-i atinge: la al treilea atins, runda se oprește.', en: 'Friends pop up only to wave. Do not tap them: at the third one tapped, the round stops.' },
      sec: 50, goal: ['count', 10], gap: [1.8, 1.5], stay: [2.9, 2.5], mix: { mole: 4, friend: 1.6 }, first: ['mole', 'friend'], cap: 2 },
    { title: { ro: 'Cârtița cu oală', en: 'The Mole with a Pot' }, tip: { ro: 'Cârtița cu oală pe cap vrea două atingeri: prima îi dă jos oala.', en: 'The mole with a pot on its head takes two taps: the first knocks the pot off.' },
      sec: 50, goal: ['count', 12], gap: [1.8, 1.5], stay: [2.8, 2.4], mix: { mole: 3, helmet: 1.6, friend: 1 }, first: ['mole', 'helmet'], cap: 2 },
    { title: { ro: 'Două deodată', en: 'Two at Once' }, tip: { ro: 'Uneori ies două deodată. Gâdilă una cât râde cealaltă: râsul se ia!', en: 'Two may pop up at once. Tickle one while the other laughs: laughter catches!' },
      sec: 50, goal: ['score', 350], gap: [1.7, 1.4], stay: [2.7, 2.3], mix: { mole: 4, quick: 1, friend: 1 }, atOnce: 2, laugh: 2, ring: 150 },
    { title: { ro: 'Floarea-soarelui', en: 'The Sunflower' }, tip: { ro: 'Atinge floarea-soarelui: o vreme, fiecare cârtiță valorează dublu.', en: 'Tap the sunflower: for a while every mole is worth double.' },
      sec: 55, goal: ['score', 500], gap: [1.6, 1.3], stay: [2.6, 2.2], mix: { mole: 4, helmet: 1, friend: 1, gold: 0.5 }, gifts: ['sun'], atOnce: 2 },
    { title: { ro: 'Tot mai iute', en: 'Faster and Faster' }, tip: { ro: 'Cârtițele se grăbesc tot mai tare. Păstrează măcar doi morcovi până la sfârșit.', en: 'The moles hurry more and more. Keep at least two carrots to the end.' },
      sec: 50, goal: ['carrots', 2], gap: [1.4, 0.9], stay: [2.4, 1.7], mix: { mole: 4, quick: 1.2, friend: 1 }, atOnce: 2 },
    { title: { ro: 'Oale și prieteni', en: 'Pots and Friends' }, tip: { ro: 'Atinge pana cea mare: o vreme, gâdili și cârtițele din vizuinile de alături.', en: 'Tap the big feather: for a while you tickle the moles in the burrows next door too.' },
      sec: 55, goal: ['count', 18], gap: [1.4, 1.1], stay: [2.4, 2], mix: { mole: 3, helmet: 2, friend: 1.5, quick: 0.8 }, gifts: ['feather', 'feather'], atOnce: 2 },
    { title: { ro: 'Doar cele de aur', en: 'Only the Golden Ones' }, tip: { ro: 'Aici se numără doar cârtițele de aur. Pe celelalte gâdilă-le ca să-ți păzești morcovii.', en: 'Here only the golden moles count. Tickle the others to guard your carrots.' },
      sec: 55, goal: ['gold', 5], gap: [1.4, 1.1], stay: [2.5, 2.1], mix: { mole: 3, gold: 2, friend: 1, quick: 0.8 }, first: ['gold', 'mole'], atOnce: 2 },
    { title: { ro: 'Petrecerea din grădină', en: 'The Garden Party' }, tip: { ro: 'Toți au venit la petrecere: cârtițe cu oală, grăbite, de aur, și prietenii care te salută.', en: 'Everyone came to the party: moles with pots, quick ones, golden ones, and the friends who wave.' },
      sec: 65, goal: ['count', 24], gap: [1.3, 1], stay: [2.4, 1.9], mix: { mole: 4, helmet: 1.5, quick: 1.2, gold: 0.6, friend: 1.5 }, gifts: ['sun', 'slow'], atOnce: 2 },
  ]),
  ...unit(3, [
    { title: { ro: 'Trei deodată', en: 'Three at Once' }, tip: { ro: 'Acum ies și câte trei. Privește toată grădina, nu doar o vizuină!', en: 'Now three may pop up at once. Watch the whole garden, not just one burrow!' },
      sec: 50, goal: ['count', 24], gap: [1.5, 1.2], stay: [2.4, 2], mix: { mole: 4, quick: 1, friend: 1 }, atOnce: 3 },
    { title: { ro: 'Cârtița somnoroasă', en: 'The Sleepy Mole' }, tip: { ro: 'Cârtița cu scufie se mută pe sub pământ: gâdil-o, apoi privește unde se mișcă țărâna și gâdil-o iar.', en: 'The mole in a nightcap tunnels away: tickle it, then watch where the soil stirs and tickle it again.' },
      sec: 55, goal: ['count', 18], gap: [1.6, 1.3], stay: [2.4, 2], mix: { mole: 3, sleepy: 1.8, friend: 1 }, first: ['mole', 'sleepy'], cap: 3 },
    { title: { ro: 'Sperietoarea', en: 'The Scarecrow' }, tip: { ro: 'Atinge sperietoarea: toate cârtițele sar afară deodată. Gâdilă-le repede, la rând!', en: 'Tap the scarecrow: every mole jumps out at once. Tickle them quickly, one after another!' },
      sec: 55, goal: ['score', 800], gap: [1.4, 1.1], stay: [2.3, 1.9], mix: { mole: 4, helmet: 1, quick: 1, friend: 1 }, gifts: ['scare', 'scare'] },
    { title: { ro: 'Clipe scurte', en: 'Short Moments' }, tip: { ro: 'Cârtițele stau afară doar o clipă. Păstrează măcar doi morcovi.', en: 'The moles stay out only a moment. Keep at least two carrots.' },
      sec: 50, goal: ['carrots', 2], gap: [1.3, 1], stay: [1.6, 1.2], mix: { mole: 4, quick: 0.8, friend: 1 }, cap: 2, atOnce: 1, ease: 0.8 },
    { title: { ro: 'Rândul', en: 'The Row' }, tip: { ro: 'Un rând întreg iese pe rând, de la stânga la dreapta. Urmează-l cu degetul!', en: 'A whole row pops one by one, from left to right. Follow it with your finger!' },
      sec: 55, goal: ['count', 28], gap: [1.4, 1.1], stay: [2.2, 1.8], mix: { mole: 4, quick: 1, friend: 1 }, gifts: ['feather'], rows: 4 },
    { title: { ro: 'De toate', en: 'A Bit of Everything' },
      sec: 60, goal: ['score', 1200], gap: [1.3, 1], stay: [2.2, 1.7], mix: { mole: 4, helmet: 1.5, quick: 1.2, sleepy: 1, gold: 0.6, friend: 1.4 }, gifts: ['sun'], rows: 1, atOnce: 3 },
    { title: { ro: 'Somnoroase și grăbite', en: 'Sleepy and Quick' },
      sec: 60, goal: ['count', 26], gap: [1.3, 0.95], stay: [2.1, 1.6], mix: { mole: 3, sleepy: 1.6, quick: 1.6, friend: 1.4 }, gifts: ['slow', 'feather'], rows: 2, atOnce: 3 },
    { title: { ro: 'Marea grădină', en: 'The Great Garden' }, tip: { ro: 'Cea mai mare petrecere din grădină: de toate, mult și repede. Cadourile te ajută!', en: 'The biggest party in the garden: everything, lots of it and fast. The gifts help!' },
      sec: 70, goal: ['count', 32], gap: [1.25, 0.9], stay: [2.1, 1.5], mix: { mole: 4, helmet: 1.4, quick: 1.4, sleepy: 1.2, gold: 0.7, friend: 1.5 }, gifts: ['slow', 'sun', 'scare'], rows: 3, atOnce: 3 },
  ]),
];

/** Whether a level changes how many laughs make a ball (or is the first with one): its card shows how in pictures. */
export const teachesLaugh = (l: LevelDef): boolean => l.laugh > 0 && LEVELS[LEVELS.indexOf(l) - 1]?.laugh !== l.laugh;

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
