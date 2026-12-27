import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, Family, Goal, Locale, LostCause, Shape } from './engine/types';

/**
 * Patches' own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts, D-143):
 * `STRINGS[locale]` holds both. Plain data and small functions. A full row or column is a row („rând”, as the child is told; `beds` in the code), a shape of
 * seedlings a patch („petic”).
 */
export interface BlocksStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  /** `weeds` is how many weeds the plot starts with (the weeds' goal names the number). */
  goal: (g: Goal, weeds: number) => string;
  goalShort: (g: Goal) => string;
  budget: (n: number) => string;
  starPatches: (n: number) => string;
  starScore: (score: number) => string;
  starChain: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { patchesLeft: string; beds: string; chainLabel: string };
  lost: Record<LostCause, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { beds: string };
  chain: (n: number) => string;
  /** A pick of two beds or more at once, and a plot left bare. */
  many: (beds: number) => string;
  sweep: string;
  /** The dewdrop: it has come, and the bed through it was picked (a word for the callout, the whole for the reader); the can poured. */
  dew: string;
  canCall: string;
  canSaid: string;
  watered: (cells: number) => string;
  /** The sunflower (D-283): its pictures in words, the callout as `n` of them sow, and what a reader is told: where one stands, that the patch in hand would grow one or set some off, that one grew, that they sowed. */
  sun: {
    title: string;
    how: readonly [string, string];
    call: (n: number) => string;
    stands: (at: ReadonlyArray<{ row: number; col: number }>) => string;
    wouldGrow: string;
    wouldSow: (beds: number) => string;
    grew: (row: number, col: number) => string;
    sowed: (n: number, beds: number) => string;
  };
  /** Said as a boost comes to help when nothing fits (D-174). */
  rescued: { seedling: string; clearing: string; sun: string };
  /** A level lost before begins with so many rescues (kit/help.ts, D-206). */
  helps: (n: number) => string;
  /** A patch in words: „linie de 3, culcată”. */
  patch: (shape: Shape) => string;
  boardLabel: (p: { planted: number; weeds: number; suns: ReadonlyArray<{ row: number; col: number }>; tray: string[]; score: number; goal: string | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & {
    /** A patch taken in hand by the keys, and where it lies (rows and columns count from 1). */
    held: (name: string, row: number, col: number, fits: boolean) => string;
    /** A patch taken in hand by a tap, for a tap on its place. */
    inHand: (name: string) => string;
    at: (row: number, col: number, fits: boolean) => string;
    back: string;
    noFit: string;
    planted: (name: string, row: number, col: number) => string;
    picked: (beds: number, points: number) => string;
    dealt: (names: string[]) => string;
  };
}

const shell = SHELL_STRINGS;

const FAMILY_RO: Record<Family, (s: Shape) => string> = {
  dot: () => 'un singur răsad',
  line: (s) => `linie de ${s.size}, ${s.w > 1 ? 'culcată' : 'în picioare'}`,
  corner: (s) => `colț de ${s.size}`,
  square: () => 'pătrat de 4',
  tee: () => 'T de 4',
  step: () => 'treaptă de 4',
  block: (s) => (s.size === 9 ? 'pătrat mare, de 9' : `dreptunghi de 6, ${s.w > s.h ? 'culcat' : 'în picioare'}`),
  can: () => 'stropitoarea, care golește nouă locuri',
};
const FAMILY_EN: Record<Family, (s: Shape) => string> = {
  dot: () => 'a single seedling',
  line: (s) => `line of ${s.size}, ${s.w > 1 ? 'lying' : 'standing'}`,
  corner: (s) => `corner of ${s.size}`,
  square: () => 'square of 4',
  tee: () => 'T of 4',
  step: () => 'step of 4',
  block: (s) => (s.size === 9 ? 'large square of 9' : `block of 6, ${s.w > s.h ? 'lying' : 'standing'}`),
  can: () => 'the watering can, which frees nine places',
};

export const STRINGS: Record<Locale, BlocksStrings> = {
  ro: {
    ...shell.ro,
    // the boosts' words (D-174), and what is said as one comes to help
    boost: {
      ...shell.ro.boost,
      seedling: { name: 'Răsad', about: 'Un răsad mic, când nimic nu mai încape.' },
      clearing: { name: 'Curățenie', about: 'Un rând se golește, când nimic nu mai încape.' },
    },
    rescued: { seedling: 'Un răsad pentru tine!', clearing: 'Un rând curățat!', sun: 'Floarea-soarelui te ajută!' },
    helps: (n) => `${n} ajutoare!`,
    sun: {
      title: 'Floarea-soarelui',
      how: ['Două rânduri cu un singur petic: crește o floarea-soarelui.', 'Umple rândul ei: seamănă și coloana, și înfloresc amândouă.'],
      call: (n) => (n > 1 ? `${roCount(n, 'floare', 'flori')}, una după alta!` : 'Semințe peste tot!'),
      stands: (at) => ` Floarea-soarelui: ${at.map((p) => `rândul ${p.row}, coloana ${p.col}`).join('; ')}.`,
      wouldGrow: 'Aici ar crește o floarea-soarelui.',
      wouldSow: (n) => `Floarea-soarelui ar semăna: ${roCount(n, 'rând', 'rânduri')} în plus.`,
      grew: (row, col) => `A crescut o floarea-soarelui la rândul ${row}, coloana ${col}. Umple-i rândul sau coloana.`,
      sowed: (n, beds) => `${n > 1 ? `${roCount(n, 'floare', 'flori')} au semănat` : 'Floarea-soarelui a semănat'}: ${roCount(beds, 'rând', 'rânduri')} în plus.`,
    },
    game: 'Peticele',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Petice mici pe o grădină goală. Cresc foarte încet: joacă fără grabă.' },
      classic: { name: 'Clasic', about: 'De toate: petice mici și mari, tot mai multe mari.' },
      turbo: { name: 'Turbo', about: 'Petice mari și o grădină care pornește cu buruieni.' },
    },
    goal: (g, weeds) => {
      switch (g.kind) {
        case 'beds': return `Culege ${roCount(g.count, 'rând', 'rânduri')}.`;
        case 'weeds': return weeds === 1 ? 'Scoate buruiana.' : `Scoate toate cele ${roCount(weeds, 'buruiană', 'buruieni')}.`;
        case 'score': return `Fă ${roCount(g.score, 'punct', 'puncte')}.`;
      }
    },
    goalShort: (g) => ({ beds: 'Rânduri', weeds: 'Buruieni', score: 'Puncte' })[g.kind],
    budget: (n) => `Ai ${roCount(n, 'petic', 'petice')}.`,
    starPatches: (n) => `Termină cu cel mult ${roCount(n, 'petic', 'petice')}`,
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starChain: (n) => `Fă un lanț de ${n}`,
    controlsKeys: 'Tastele 1, 2, 3 iau un petic, săgețile îl mută, Enter îl plantează, Escape îl pune înapoi. Sau trage-l cu mouse-ul.',
    controlsTouch: 'Trage un petic pe grădină. Sau atinge-l, apoi atinge locul lui.',
    hud: { ...shell.ro.hud, patchesLeft: 'Petice rămase', beds: 'Rânduri', chainLabel: 'Lanțul' },
    lost: {
      stuck: { title: 'Nu mai e loc!', hint: 'Niciun petic nu mai încape. Plantează-l întâi pe cel mai mare și păstrează un colț liber pentru el.' },
      budget: { title: 'S-au terminat peticele!', hint: 'Plantează aproape de țintă: fiecare petic să umple un rând sau o coloană care contează.' },
    },
    stats: { ...shell.ro.stats, beds: 'Rânduri' },
    chain: (n) => `Lanț ×${n}`,
    many: (beds) => ({ 2: 'Două deodată!', 3: 'Trei deodată!' } as Record<number, string>)[beds] ?? `${beds} deodată!`,
    sweep: 'Grădină curată!',
    dew: 'O picătură de rouă! Culege rândul sau coloana ei și vine stropitoarea.',
    canCall: 'Stropitoarea vine!',
    canSaid: 'Ai cules picătura de rouă: stropitoarea vine cu peticele noi.',
    watered: (n) => (n ? `Udat: ${roCount(n, 'loc e liber', 'locuri sunt libere')} din nou.` : 'Udat: nu era nimic aici.'),
    patch: (s) => FAMILY_RO[s.family](s),
    boardLabel: ({ planted, weeds, suns, tray, score, goal, paused }) =>
      `Grădina${paused ? ', în pauză' : ''}: ${planted} din 64 de locuri sunt ocupate${weeds ? `, dintre care ${roCount(weeds, 'buruiană', 'buruieni')}` : ''}.${suns.length ? STRINGS.ro.sun.stands(suns) : ''} ${tray.length ? `Petice: ${tray.join('; ')}.` : 'Niciun petic.'} Scor ${score}.${goal ? ` ${goal}` : ''}`,
    announce: {
      ...shell.ro.announce,
      held: (name, row, col, fits) => `În mână: ${name}. Rândul ${row}, coloana ${col}${fits ? '' : ', nu încape aici'}.`,
      inHand: (name) => `În mână: ${name}. Atinge locul lui pe grădină.`,
      at: (row, col, fits) => `Rândul ${row}, coloana ${col}${fits ? '' : ', nu încape'}.`,
      back: 'Petic pus înapoi.',
      noFit: 'Nu încape aici.',
      planted: (name, row, col) => `Plantat: ${name}, la rândul ${row}, coloana ${col}.`,
      picked: (beds, points) => `${beds === 1 ? 'Un rând cules' : `${roCount(beds, 'rând', 'rânduri')} culese`}, ${roCount(points, 'punct', 'puncte')}.`,
      dealt: (names) => `Petice noi: ${names.join('; ')}.`,
    },
  },
  en: {
    ...shell.en,
    // the boosts' words (D-174), and what is said as one comes to help
    boost: {
      ...shell.en.boost,
      seedling: { name: 'Seedling', about: 'A tiny patch, when nothing fits any more.' },
      clearing: { name: 'Clearing', about: 'A row is cleared, when nothing fits any more.' },
    },
    rescued: { seedling: 'A seedling for you!', clearing: 'A row cleared!', sun: 'The sunflower helps!' },
    helps: (n) => `${n} helps!`,
    sun: {
      title: 'The sunflower',
      how: ['Two rows with one patch: a sunflower grows.', 'Fill its row: it sows its column too, and both bloom.'],
      call: (n) => (n > 1 ? `${enCount(n, 'flower', 'flowers')}, one after another!` : 'Seeds everywhere!'),
      stands: (at) => ` Sunflowers: ${at.map((p) => `row ${p.row}, column ${p.col}`).join('; ')}.`,
      wouldGrow: 'A sunflower would grow here.',
      wouldSow: (n) => `The sunflower would sow: ${enCount(n, 'more row', 'more rows')}.`,
      grew: (row, col) => `A sunflower grew at row ${row}, column ${col}. Fill its row or its column.`,
      sowed: (n, beds) => `${n > 1 ? `${enCount(n, 'flower', 'flowers')} sowed` : 'The sunflower sowed'}: ${enCount(beds, 'more row', 'more rows')}.`,
    },
    game: 'Patches',
    difficulty: {
      calm: { name: 'Calm', about: 'Small patches on an empty plot. They grow very slowly: take your time.' },
      classic: { name: 'Classic', about: 'A bit of everything: small patches and large, more and more of the large.' },
      turbo: { name: 'Turbo', about: 'Large patches, and a plot that starts with weeds.' },
    },
    goal: (g, weeds) => {
      switch (g.kind) {
        case 'beds': return `Pick ${enCount(g.count, 'row', 'rows')}.`;
        case 'weeds': return weeds === 1 ? 'Pull out the weed.' : `Pull out all ${weeds} weeds.`;
        case 'score': return `Score ${enCount(g.score, 'point', 'points')}.`;
      }
    },
    goalShort: (g) => ({ beds: 'Rows', weeds: 'Weeds', score: 'Points' })[g.kind],
    budget: (n) => `You have ${enCount(n, 'patch', 'patches')}.`,
    starPatches: (n) => `Finish with at most ${enCount(n, 'patch', 'patches')}`,
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starChain: (n) => `Make a chain of ${n}`,
    controlsKeys: 'Keys 1, 2, 3 take a patch, the arrows move it, Enter plants it, Escape puts it back. Or drag it with the mouse.',
    controlsTouch: 'Drag a patch onto the plot. Or tap it, then tap its place.',
    hud: { ...shell.en.hud, patchesLeft: 'Patches left', beds: 'Rows', chainLabel: 'The chain' },
    lost: {
      stuck: { title: 'No room left!', hint: 'None of the patches fits any more. Plant the largest one first, and keep a corner free for it.' },
      budget: { title: 'Out of patches!', hint: 'Plant close to the goal: let every patch fill a row or a column that counts.' },
    },
    stats: { ...shell.en.stats, beds: 'Rows' },
    chain: (n) => `Chain ×${n}`,
    many: (beds) => ({ 2: 'Two at once!', 3: 'Three at once!' } as Record<number, string>)[beds] ?? `${beds} at once!`,
    sweep: 'A clean plot!',
    dew: 'A dewdrop! Pick its row or its column and the watering can comes.',
    canCall: 'The can is coming!',
    canSaid: 'You picked the dewdrop: the watering can comes with the new patches.',
    watered: (n) => (n ? `Watered: ${enCount(n, 'place is free', 'places are free')} again.` : 'Watered: there was nothing here.'),
    patch: (s) => FAMILY_EN[s.family](s),
    boardLabel: ({ planted, weeds, suns, tray, score, goal, paused }) =>
      `The plot${paused ? ', paused' : ''}: ${planted} of 64 places are taken${weeds ? `, ${enCount(weeds, 'weed', 'weeds')} among them` : ''}.${suns.length ? STRINGS.en.sun.stands(suns) : ''} ${tray.length ? `Patches: ${tray.join('; ')}.` : 'No patches.'} Score ${score}.${goal ? ` ${goal}` : ''}`,
    announce: {
      ...shell.en.announce,
      held: (name, row, col, fits) => `In hand: ${name}. Row ${row}, column ${col}${fits ? '' : ', it does not fit here'}.`,
      inHand: (name) => `In hand: ${name}. Tap its place on the plot.`,
      at: (row, col, fits) => `Row ${row}, column ${col}${fits ? '' : ', does not fit'}.`,
      back: 'Patch put back.',
      noFit: 'It does not fit here.',
      planted: (name, row, col) => `Planted: ${name}, at row ${row}, column ${col}.`,
      picked: (beds, points) => `${beds === 1 ? 'One row picked' : `${beds} rows picked`}, ${enCount(points, 'point', 'points')}.`,
      dealt: (names) => `New patches: ${names.join('; ')}.`,
    },
  },
};
