import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { BoardSpec, Difficulty, FaceId, Locale, LoseCause } from './engine/types';

/**
 * Pairs' own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts, D-143):
 * `STRINGS[locale]` holds both. Plain data and small functions. Two cards turned are a try („o încercare”).
 */
export interface PairsStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (b: BoardSpec) => string;
  goalShort: string;
  turnLimit: (n: number) => string;
  /** The callout as a level lost before begins with more tries. */
  moreTurns: (n: number) => string;
  /** … or with no limit on them, or with a longer clock. */
  freeTurns: string;
  moreTime: string;
  swaps: string;
  starPairs: string;
  starMistakes: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & {
    mistakes: (n: number) => string;
    mistakesWord: string;
    mistakesOf: (n: number, budget: number) => string;
    turnsLeft: (n: number) => string;
    /** The band under the bar: what ends an endless run, and the row of pairs. */
    band: string;
    clock: (sec: number) => string;
  };
  /** Who or what a card shows, as a name by itself („Țup”, „morcovul”). */
  face: Record<FaceId, string>;
  /** The table's name for a screen reader, and one card's: where it lies and, once it is up, what is on it. */
  table: string;
  card: (p: { row: number; col: number; face: string | null; matched: boolean; lantern?: boolean }) => string;
  boardLabel: (p: { cards: number; rows: number; cols: number; found: number; pairs: number; mistakes: number; paused: boolean }) => string;
  /** The two ways a level is lost (the mistakes allowed end only a calm endless run, which has its own panel). */
  lost: Record<Exclude<LoseCause, 'mistakes'>, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { mistakes: string };
  streak: (n: number) => string;
  /** The short messages in the bar's band. */
  shout: { pair: (a: string, b: string | null) => string; swap: string; cost: (sec: number) => string; bonus: (points: number) => string; light: string; party: string };
  announce: ShellStrings['announce'] & {
    up: (face: string) => string;
    pair: (a: string, b: string | null, found: number, pairs: number) => string;
    miss: (a: string, b: string, mistake: boolean) => string;
    peek: string;
    peekEnd: string;
    swapSoon: (a: { row: number; col: number }, b: { row: number; col: number }) => string;
    swapped: (a: { row: number; col: number }, b: { row: number; col: number }) => string;
    deal: (board: number, cards: number, belong: boolean) => string;
    /** What a lantern shows, and the party table. */
    light: (faces: readonly string[]) => string;
    party: (cards: number) => string;
  };
}

const shell = SHELL_STRINGS;
const cap = (text: string) => text.charAt(0).toLocaleUpperCase('ro') + text.slice(1);

export const STRINGS: Record<Locale, PairsStrings> = {
  ro: {
    ...shell.ro,
    // the boosts' words (D-174)
    boost: {
      ...shell.ro.boost,
      peek: { name: 'Privire', about: 'Vezi toate cărțile o clipă, la trei table.' },
      time: { name: 'Timp în plus', about: '20 de secunde în plus pe ceas.' },
      mistakes: { name: 'Greșeli în plus', about: 'Încă două greșeli voie.' },
    },
    game: 'Perechile',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Table mici și niciun ceas. Jocul se termină la a opta greșeală.' },
      classic: { name: 'Clasic', about: 'Un ceas blând: fiecare pereche îți dă timp, fiecare greșeală ia puțin.' },
      turbo: { name: 'Turbo', about: 'Table mari și un ceas grăbit.' },
    },
    goal: (b) => (b.kind === 'belong'
      ? `Potrivește ${roCount(b.pairs, 'prieten', 'prieteni')} cu lucrul fiecăruia.`
      : `Găsește cele ${roCount(b.pairs, 'pereche', 'perechi')} de cărți la fel.`),
    goalShort: 'Perechi',
    moreTurns: (n) => `Ai ${roCount(n, 'încercare', 'încercări')} în plus!`,
    freeTurns: 'Încearcă de câte ori vrei!',
    moreTime: 'Ai mai mult timp!',
    turnLimit: (n) => `Ai ${roCount(n, 'încercare', 'încercări')}.`,
    swaps: 'Din când în când, două cărți își schimbă locul.',
    starPairs: 'Găsește toate perechile',
    starMistakes: (n) => (n === 1 ? 'Cel mult o greșeală' : `Cel mult ${roCount(n, 'greșeală', 'greșeli')}`),
    controlsKeys: 'Săgețile aleg o carte, Enter sau Spațiu o întoarce (ori clic pe carte). Escape pentru pauză.',
    controlsTouch: 'Atinge o carte ca să o întorci.',
    hud: {
      ...shell.ro.hud,
      mistakes: (n) => `Greșeli: ${n}`,
      mistakesWord: 'Greșeli:',
      mistakesOf: (n, budget) => `${n} din ${budget}`,
      turnsLeft: (n) => `Încercări rămase: ${n}`,
      band: 'Ceasul, greșelile și seria de perechi',
      clock: (sec) => `Timp: ${sec} s`,
    },
    face: {
      tup: 'Țup', martinel: 'Martinel', ilinca: 'Ilinca', oac: 'Oac', mimi: 'Mimi', nori: 'Nori', sori: 'Sori',
      carrot: 'morcovul', honey: 'mierea', leaf: 'frunza', lily: 'nufărul', bow: 'fundița', drop: 'picătura', sunflower: 'floarea-soarelui',
    },
    table: 'Cărțile',
    card: ({ row, col, face, matched, lantern }) => `Rândul ${row}, coloana ${col}: ${face === null ? 'cu fața în jos' : matched ? `${face}, pereche găsită` : lantern ? `${face}, cu felinar` : face}`,
    boardLabel: ({ cards, rows, cols, found, pairs, mistakes, paused }) =>
      `Poiana cu cărți${paused ? ', în pauză' : ''}: ${roCount(cards, 'carte', 'cărți')} pe ${roCount(rows, 'rând', 'rânduri')} și ${roCount(cols, 'coloană', 'coloane')}. Perechi găsite: ${found} din ${pairs}. Greșeli: ${mistakes}.`,
    lost: {
      turns: { title: 'S-au terminat încercările!', hint: 'Nu întoarce de două ori o carte pe care o știi, decât ca să-i faci perechea. Cărțile noi nu costă nimic în plus.' },
      time: { title: 'A expirat timpul!', hint: 'Fiecare greșeală ia trei secunde din ceas. Mai bine te gândești o clipă decât să întorci la întâmplare.' },
    },
    stats: { ...shell.ro.stats, mistakes: 'Greșeli' },
    streak: (n) => `Serie x${n}`,
    shout: {
      pair: (a, b) => (b ? `${cap(a)} și ${b}!` : `${cap(a)}!`),
      swap: 'Schimb de locuri!',
      cost: (sec) => `−${sec} s`,
      bonus: (points) => `Tablă gata! +${points}`,
      light: 'Felinarul!',
      party: 'E petrecere!',
    },
    announce: {
      ...shell.ro.announce,
      up: (face) => `${cap(face)}.`,
      pair: (a, b, found, pairs) => `Pereche: ${b ? `${a} și ${b}` : a}. ${found} din ${pairs}.`,
      miss: (a, b, mistake) => `${cap(a)} și ${b} nu se potrivesc.${mistake ? ' Greșeală.' : ''}`,
      peek: 'Cărțile se arată. Privește-le bine.',
      peekEnd: 'Cărțile s-au întors cu fața în jos.',
      swapSoon: (a, b) => `Două cărți își vor schimba locul: rândul ${a.row}, coloana ${a.col} și rândul ${b.row}, coloana ${b.col}.`,
      swapped: (a, b) => `Cartea din rândul ${a.row}, coloana ${a.col} și cea din rândul ${b.row}, coloana ${b.col} și-au schimbat locul.`,
      deal: (board, cards, belong) => `Tabla ${board}: ${roCount(cards, 'carte', 'cărți')}.${belong ? ' Potrivește fiecare prieten cu lucrul lui.' : ''}`,
      light: (faces) => `Felinarul arată cărțile din jur: ${faces.join(', ')}.`,
      party: (cards) => `Masa de sărbătoare: ${roCount(cards, 'carte', 'cărți')}. Aici ceasul stă și greșelile nu se numără.`,
    },
  },
  en: {
    ...shell.en,
    // the boosts' words (D-174)
    boost: {
      ...shell.en.boost,
      peek: { name: 'Peek', about: 'See every card for a moment, on three boards.' },
      time: { name: 'Extra time', about: '20 more seconds on the clock.' },
      mistakes: { name: 'Extra mistakes', about: 'Two more mistakes allowed.' },
    },
    game: 'Pairs',
    difficulty: {
      calm: { name: 'Calm', about: 'Small boards and no clock. The game ends at the eighth mistake.' },
      classic: { name: 'Classic', about: 'A gentle clock: every pair gives you time, every mistake takes a little.' },
      turbo: { name: 'Turbo', about: 'Big boards and a clock in a hurry.' },
    },
    goal: (b) => (b.kind === 'belong'
      ? `Match ${enCount(b.pairs, 'friend', 'friends')} with what is theirs.`
      : `Find the ${enCount(b.pairs, 'pair', 'pairs')} of cards the same.`),
    goalShort: 'Pairs',
    moreTurns: (n) => `You have ${enCount(n, 'more try', 'more tries')}!`,
    freeTurns: 'Try as many times as you like!',
    moreTime: 'You have more time!',
    turnLimit: (n) => `You have ${enCount(n, 'try', 'tries')}.`,
    swaps: 'Now and then two cards trade places.',
    starPairs: 'Find every pair',
    starMistakes: (n) => `At most ${enCount(n, 'mistake', 'mistakes')}`,
    controlsKeys: 'The arrows choose a card, Enter or Space turns it (or click the card). Escape to pause.',
    controlsTouch: 'Tap a card to turn it.',
    hud: {
      ...shell.en.hud,
      mistakes: (n) => `Mistakes: ${n}`,
      mistakesWord: 'Mistakes:',
      mistakesOf: (n, budget) => `${n} of ${budget}`,
      turnsLeft: (n) => `Tries left: ${n}`,
      band: 'The clock, the mistakes and the row of pairs',
      clock: (sec) => `Time: ${sec} s`,
    },
    face: {
      tup: 'Țup', martinel: 'Martinel', ilinca: 'Ilinca', oac: 'Oac', mimi: 'Mimi', nori: 'Nori', sori: 'Sori',
      carrot: 'the carrot', honey: 'the honey', leaf: 'the leaf', lily: 'the lily pad', bow: 'the bow', drop: 'the raindrop', sunflower: 'the sunflower',
    },
    table: 'The cards',
    card: ({ row, col, face, matched, lantern }) => `Row ${row}, column ${col}: ${face === null ? 'face down' : matched ? `${face}, pair found` : lantern ? `${face}, with a lantern` : face}`,
    boardLabel: ({ cards, rows, cols, found, pairs, mistakes, paused }) =>
      `The meadow of cards${paused ? ', paused' : ''}: ${enCount(cards, 'card', 'cards')} in ${enCount(rows, 'row', 'rows')} and ${enCount(cols, 'column', 'columns')}. Pairs found: ${found} of ${pairs}. Mistakes: ${mistakes}.`,
    lost: {
      turns: { title: 'Out of tries!', hint: 'Do not turn a card you know twice, unless it is to make its pair. New cards cost nothing extra.' },
      time: { title: 'Time’s up!', hint: 'Every mistake takes three seconds off the clock. Better to think for a moment than to turn cards at random.' },
    },
    stats: { ...shell.en.stats, mistakes: 'Mistakes' },
    streak: (n) => `Row x${n}`,
    shout: {
      pair: (a, b) => (b ? `${cap(a)} and ${b}!` : `${cap(a)}!`),
      swap: 'Trading places!',
      cost: (sec) => `−${sec} s`,
      bonus: (points) => `Board done! +${points}`,
      light: 'The lantern!',
      party: 'Party time!',
    },
    announce: {
      ...shell.en.announce,
      up: (face) => `${cap(face)}.`,
      pair: (a, b, found, pairs) => `A pair: ${b ? `${a} and ${b}` : a}. ${found} of ${pairs}.`,
      miss: (a, b, mistake) => `${cap(a)} and ${b} do not match.${mistake ? ' A mistake.' : ''}`,
      peek: 'The cards are showing. Look at them well.',
      peekEnd: 'The cards have turned face down.',
      swapSoon: (a, b) => `Two cards are about to trade places: row ${a.row}, column ${a.col} and row ${b.row}, column ${b.col}.`,
      swapped: (a, b) => `The card in row ${a.row}, column ${a.col} and the one in row ${b.row}, column ${b.col} have traded places.`,
      deal: (board, cards, belong) => `Board ${board}: ${enCount(cards, 'card', 'cards')}.${belong ? ' Match each friend with what is theirs.' : ''}`,
      light: (faces) => `The lantern shows the cards around: ${faces.join(', ')}.`,
      party: (cards) => `The party table: ${enCount(cards, 'card', 'cards')}. Here the clock stands still and mistakes do not count.`,
    },
  },
};
