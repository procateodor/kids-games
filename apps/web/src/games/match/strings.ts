import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import { RAINBOW, ROW, COL, GOLD, type Difficulty, type Goal, type Locale } from './engine/types';

/**
 * The Orchard's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions.
 */
export interface MatchStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  /** So many of a kind („9 mere”), by the engine's number for the kind; and the kind's bare name, many („mere”). */
  kind: (kind: number, n: number) => string;
  kindName: (kind: number) => string;
  /** What a goal asks, in a line; a few goals in one line; the word over the bar's count. */
  goal: (g: Goal) => string;
  goalLabel: (goals: readonly Goal[]) => string;
  /** How far a goal is, read out („mere: 3 din 9”). */
  goalState: (g: Goal, value: number, max: number) => string;
  movesLine: (n: number) => string;
  basketLine: string;
  starScore: (score: number) => string;
  starMoves: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  moves: (n: number) => string;
  movesLeft: (n: number) => string;
  movesBack: (n: number) => string;
  cascade: (m: number) => string;
  made: (special: number) => string;
  goalDone: (g: Goal) => string;
  /** Told in a word over the board (one line on a phone), and whole to the screen reader: so for the leaves too. */
  shuffle: string;
  shuffleSaid: string;
  newKind: (kind: number) => string;
  newLeaves: string;
  newLeavesSaid: string;
  /** The golden fruit's ladder and harvest day: a word for the callout, the whole of it for the screen reader. */
  ladder: string;
  ladderSaid: string;
  feast: string;
  feastSaid: string;
  stage: (n: number) => string;
  lost: { title: string; hint: string };
  double: string;
  /** The names of the ladder and of harvest day in the bar. */
  ladderName: string;
  feastName: string;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { combo: string };
  boardLabel: (p: { cols: number; rows: number; moves: number | null; goals: readonly string[]; score: number; paused: boolean; cursor: string | null }) => string;
  /** Where the cursor is and what lies there, read out. */
  cursorAt: (row: number, col: number, what: string, held: boolean) => string;
  /** A cell's content in a word: a kind (by number), the rainbow, a little crate, or nothing. */
  piece: (kind: number, special: number) => string;
}

const shell = SHELL_STRINGS;

const RO_KINDS: ReadonlyArray<readonly [string, string]> = [['măr', 'mere'], ['picătură', 'picături'], ['ghindă', 'ghinde'], ['căpșună', 'căpșuni'], ['nestemată', 'nestemate'], ['morcov', 'morcovi']];
const EN_KINDS: ReadonlyArray<readonly [string, string]> = [['apple', 'apples'], ['drop', 'drops'], ['acorn', 'acorns'], ['strawberry', 'strawberries'], ['gem', 'gems'], ['carrot', 'carrots']];

function labelOf(goals: readonly Goal[], words: { score: string; fruit: string; leaves: string; crates: string; mixed: string }, kindName: (k: number) => string): string {
  const types = new Set(goals.map((g) => g.type));
  if (types.size !== 1) return words.mixed;
  const g = goals[0]!;
  if (g.type === 'score') return words.score;
  if (g.type === 'leaves') return words.leaves;
  if (g.type === 'crates') return words.crates;
  return goals.length === 1 ? kindName(g.kind) : words.fruit;
}
const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const STRINGS: Record<Locale, MatchStrings> = {
  ro: {
    ...shell.ro,
    game: 'Livada',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Un coș de 30 de mutări și patru feluri de fructe. Mutările se întorc ușor.' },
      classic: { name: 'Clasic', about: 'Un coș de 20 de mutări. Patru la rând și cascadele îți dau mutări înapoi.' },
      turbo: { name: 'Turbo', about: 'Doar 15 mutări în coș: fiecare potrivire mare contează.' },
    },
    kind: (k, n) => roCount(n, RO_KINDS[k]![0], RO_KINDS[k]![1]),
    kindName: (k) => RO_KINDS[k]![1],
    goal: (g) => (g.type === 'score' ? `Fă ${roCount(g.n, 'punct', 'puncte')}.` : g.type === 'pick' ? `Culege ${roCount(g.n, RO_KINDS[g.kind]![0], RO_KINDS[g.kind]![1])}.`
      : g.type === 'leaves' ? 'Curăță toate frunzele.' : `Sparge ${roCount(g.n, 'lădiță', 'lădițe')}.`),
    goalLabel: (goals) => cap(labelOf(goals, { score: 'puncte', fruit: 'fructe', leaves: 'frunze', crates: 'lădițe', mixed: 'țintă' }, (k) => RO_KINDS[k]![1])),
    goalState: (g, value, max) => `${g.type === 'score' ? 'puncte' : g.type === 'pick' ? RO_KINDS[g.kind]![1] : g.type === 'leaves' ? 'frunze' : 'lădițe'}: ${value} din ${max}`,
    movesLine: (n) => `Ai ${roCount(n, 'mutare', 'mutări')}, fără ceas.`,
    basketLine: 'Jocul se termină când coșul se golește.',
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starMoves: (n) => `Termină cu cel puțin ${roCount(n, 'mutare rămasă', 'mutări rămase')}`,
    controlsKeys: 'Săgețile mută cursorul. Spațiu ridică fructul, apoi o săgeată îl schimbă cu vecinul. Backspace îl lasă jos, P pune pauză.',
    controlsTouch: 'Trage un fruct spre vecinul lui. Sau atinge un fruct, apoi vecinul cu care îl schimbi.',
    moves: (n) => roCount(n, 'mutare', 'mutări'),
    movesLeft: (n) => (n === 1 ? 'Ultima mutare!' : `Mai ai ${roCount(n, 'mutare', 'mutări')}`),
    movesBack: (n) => (n === 1 ? '+1 mutare' : `+${n} mutări`),
    cascade: (m) => `Cascadă ×${m}`,
    made: (special) => (special === RAINBOW ? 'Curcubeu!' : special === ROW || special === COL ? 'Fruct cu săgeată!' : 'Fruct exploziv!'),
    goalDone: (g) => (g.type === 'score' ? 'Puncte adunate!' : g.type === 'pick' ? `Gata cu ${RO_KINDS[g.kind]![1]}!` : g.type === 'leaves' ? 'Frunze curățate!' : 'Lădițe sparte!'),
    shuffle: 'Amestec fructele!',
    shuffleSaid: 'Nicio mutare: amestec fructele!',
    newKind: (k) => `Un fel nou: ${RO_KINDS[k]![1]}!`,
    newLeaves: 'Frunze! Curăță-le!',
    newLeavesSaid: 'Frunze! Curăță-le ca să primești mutări.',
    ladder: 'Schimbă oricare două!',
    ladderSaid: 'Ai o scară! Alege un fruct, apoi oricare altul cu care se potrivește, oricât de departe.',
    feast: 'Ziua recoltei!',
    feastSaid: 'Ziua recoltei! Cinci mutări în care și trei la rând fac un fruct special.',
    stage: (n) => `Treapta ${n}`,
    lost: { title: 'Ai rămas fără mutări', hint: 'Uită-te sus la ce ai de cules și caută întâi potrivirile acelea. Patru la rând fac un fruct special.' },
    double: 'Puncte duble',
    ladderName: 'Scara',
    feastName: 'Ziua recoltei',
    boost: {
      ...shell.ro.boost,
      moves: { name: 'Mutări în plus', about: 'Cinci mutări în plus în coș.' },
      hints: { name: 'Indicii rapide', about: 'Indiciul vine după două secunde, toată runda.' },
      double: { name: 'Puncte duble', about: 'Puncte duble la primele zece mutări.' },
      chance: { name: 'Încă o șansă', about: 'Când coșul se golește prima oară, primești cinci mutări.' },
    },
    looks: { title: 'Lada ta', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, combo: 'Cascadă' },
    boardLabel: ({ cols, rows, moves, goals, score, paused, cursor }) =>
      `Livada${paused ? ', în pauză' : ''}. Ladă de ${cols} pe ${rows}.${moves === null ? '' : ` ${roCount(moves, 'mutare', 'mutări')}.`}${goals.length ? ` Țintă: ${goals.join('; ')}.` : ''} Scor ${score}.${cursor ? ` ${cursor}` : ''}`,
    cursorAt: (row, col, what, held) => `Cursor: rândul ${row}, coloana ${col}, ${what}${held ? ', ridicat' : ''}.`,
    piece: (k, special) => (k === RAINBOW ? 'curcubeu' : k > RAINBOW ? 'lădiță' : k < 0 ? 'gol' : `${RO_KINDS[k]![0]}${special === ROW || special === COL ? ' cu săgeată' : special === GOLD ? ' de aur' : special ? ' exploziv' : ''}`),
  },
  en: {
    ...shell.en,
    game: 'The Orchard',
    difficulty: {
      calm: { name: 'Calm', about: 'A basket of 30 moves and four kinds of fruit. Moves come back easily.' },
      classic: { name: 'Classic', about: 'A basket of 20 moves. Four in a line and chains give moves back.' },
      turbo: { name: 'Turbo', about: 'Only 15 moves in the basket: every big match counts.' },
    },
    kind: (k, n) => enCount(n, EN_KINDS[k]![0], EN_KINDS[k]![1]),
    kindName: (k) => EN_KINDS[k]![1],
    goal: (g) => (g.type === 'score' ? `Score ${enCount(g.n, 'point', 'points')}.` : g.type === 'pick' ? `Pick ${enCount(g.n, EN_KINDS[g.kind]![0], EN_KINDS[g.kind]![1])}.`
      : g.type === 'leaves' ? 'Clear all the leaves.' : `Break ${enCount(g.n, 'little crate', 'little crates')}.`),
    goalLabel: (goals) => cap(labelOf(goals, { score: 'points', fruit: 'fruit', leaves: 'leaves', crates: 'crates', mixed: 'goal' }, (k) => EN_KINDS[k]![1])),
    goalState: (g, value, max) => `${g.type === 'score' ? 'points' : g.type === 'pick' ? EN_KINDS[g.kind]![1] : g.type === 'leaves' ? 'leaves' : 'crates'}: ${value} of ${max}`,
    movesLine: (n) => `You have ${enCount(n, 'move', 'moves')} and no clock.`,
    basketLine: 'The run ends when the basket is empty.',
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starMoves: (n) => `Finish with at least ${enCount(n, 'move', 'moves')} left`,
    controlsKeys: 'The arrows move the cursor. Space picks the fruit up, then an arrow swaps it with its neighbour. Backspace puts it down, P pauses.',
    controlsTouch: 'Drag a fruit towards its neighbour. Or tap a fruit, then the neighbour to swap it with.',
    moves: (n) => enCount(n, 'move', 'moves'),
    movesLeft: (n) => (n === 1 ? 'Last move!' : `${n} moves left`),
    movesBack: (n) => (n === 1 ? '+1 move' : `+${n} moves`),
    cascade: (m) => `Chain ×${m}`,
    made: (special) => (special === RAINBOW ? 'A rainbow!' : special === ROW || special === COL ? 'An arrow fruit!' : 'A burst fruit!'),
    goalDone: (g) => (g.type === 'score' ? 'Points made!' : g.type === 'pick' ? `${cap(EN_KINDS[g.kind]![1])} done!` : g.type === 'leaves' ? 'Leaves cleared!' : 'Crates broken!'),
    shuffle: 'Shuffling the fruit!',
    shuffleSaid: 'No moves left: shuffling the fruit!',
    newKind: (k) => `A new kind: ${EN_KINDS[k]![1]}!`,
    newLeaves: 'Leaves! Clear them!',
    newLeavesSaid: 'Leaves! Clear them to earn moves.',
    ladder: 'Swap any two!',
    ladderSaid: 'You have a ladder! Pick a fruit, then any other that makes a match, however far away.',
    feast: 'Harvest day!',
    feastSaid: 'Harvest day! For five moves even three in a row make a special fruit.',
    stage: (n) => `Stage ${n}`,
    lost: { title: 'No moves left', hint: 'Look at the top for what to pick and go for those matches first. Four in a line make a special fruit.' },
    double: 'Double points',
    ladderName: 'The ladder',
    feastName: 'Harvest day',
    boost: {
      ...shell.en.boost,
      moves: { name: 'Extra moves', about: 'Five more moves in the basket.' },
      hints: { name: 'Quick hints', about: 'The hint comes after two seconds, all run long.' },
      double: { name: 'Double points', about: 'Double points for the first ten moves.' },
      chance: { name: 'One more chance', about: 'The first time the basket is empty, you get five moves.' },
    },
    looks: { title: 'Your crate', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, combo: 'Chain' },
    boardLabel: ({ cols, rows, moves, goals, score, paused, cursor }) =>
      `The orchard${paused ? ', paused' : ''}. A crate of ${cols} by ${rows}.${moves === null ? '' : ` ${enCount(moves, 'move', 'moves')}.`}${goals.length ? ` Goal: ${goals.join('; ')}.` : ''} Score ${score}.${cursor ? ` ${cursor}` : ''}`,
    cursorAt: (row, col, what, held) => `Cursor: row ${row}, column ${col}, ${what}${held ? ', picked up' : ''}.`,
    piece: (k, special) => (k === RAINBOW ? 'rainbow' : k > RAINBOW ? 'little crate' : k < 0 ? 'empty' : `${special === ROW || special === COL ? 'arrow ' : special === GOLD ? 'golden ' : special ? 'burst ' : ''}${EN_KINDS[k]![0]}`),
  },
};
