import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, Locale, LoseCause } from './engine/types';

/**
 * The Baskets' own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions. A kind is its place in the engine's list
 * (carrot, honey, leaf, lily, berry, drop, sunflower), and so is the friend whose favourite it is.
 */
export interface SortStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  /** „3 morcovi”, „o frunză”. */
  kind: (kind: number, n: number) => string;
  /** The kind by itself, as in a list: „morcov”. */
  kindName: (kind: number) => string;
  friend: (kind: number) => string;
  goal: (baskets: number) => string;
  moveLimit: (n: number) => string;
  /** The callout as a level lost before begins with more moves, more time or both (D-206). */
  eased: (moves: number, time: boolean) => string;
  starFill: string;
  starMoves: (n: number) => string;
  starBest: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { baskets: string; moves: string; movesLeft: string; round: string; targets: string; /** Two or three stars and the moves left for them (null: out of reach by now), or the one for whoever finishes. */ target: (stars: number, left: number | null) => string };
  tools: { label: string; undo: (left: number) => string; hint: (left: number) => string; gift: string; restart: string; reset: string; rescue: string };
  basket: {
    board: string;
    empty: (n: number) => string;
    holds: (n: number, top: string[], hidden: number) => string;
    done: (n: number, things: string, friend: string) => string;
    lifted: string;
  };
  lost: Record<LoseCause, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { moves: string; baskets: string };
  callout: { done: (friend: string) => string; stuck: string; noWay: string; dead: string; rescued: string; lastMoves: (n: number) => string; puzzle: (n: number) => string; sorted: string };
  boardLabel: (p: { baskets: number; done: number; moves: number; left: number | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & {
    lifted: (things: string, basket: number) => string;
    putBack: string;
    moved: (things: string, from: number, to: number) => string;
    wrong: string;
    nothing: string;
    done: (basket: number, things: string, friend: string) => string;
    revealed: (thing: string, basket: number) => string;
    undone: (left: number) => string;
    hint: (things: string, from: number, to: number) => string;
    noWay: string;
    stuck: string;
    dead: string;
    rescued: (steps: number, fromStart: boolean) => string;
    reset: string;
    sorted: string;
    next: (n: number, baskets: number) => string;
  };
}

const shell = SHELL_STRINGS;

const RO_KINDS: ReadonlyArray<readonly [one: string, many: string, a: string]> = [
  ['morcov', 'morcovi', 'un morcov'], ['oală cu miere', 'oale cu miere', 'o oală cu miere'], ['frunză', 'frunze', 'o frunză'], ['nufăr', 'nuferi', 'un nufăr'],
  // (Sori's sunflower is „floare” here: the plant's own name has no plural a child would say after a number)
  ['căpșună', 'căpșuni', 'o căpșună'], ['picătură', 'picături', 'o picătură'], ['floare', 'flori', 'o floare'],
];
const EN_KINDS: ReadonlyArray<readonly [one: string, many: string]> = [
  ['carrot', 'carrots'], ['honey pot', 'honey pots'], ['leaf', 'leaves'], ['water lily', 'water lilies'], ['strawberry', 'strawberries'], ['raindrop', 'raindrops'], ['sunflower', 'sunflowers'],
];
const FRIENDS = ['Țup', 'Martinel', 'Ilinca', 'Oac', 'Mimi', 'Nori', 'Sori'] as const;

export const STRINGS: Record<Locale, SortStrings> = {
  ro: {
    ...shell.ro,
    // the boosts' words (D-174)
    boost: {
      ...shell.ro.boost,
      moves: { name: 'Mutări în plus', about: 'Cinci mutări în plus la primele 3 runde.' },
      time: { name: 'Timp în plus', about: '20 de secunde în plus la primele 3 runde.' },
      hints: { name: 'Indicii în plus', about: 'Două indicii în plus la primele 3 runde.' },
    },
    game: 'Coșurile',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Fără ceas și cu două coșuri goale. Fiecare rundă are mutările ei: jocul se termină când rămâi fără mutări.' },
      classic: { name: 'Clasic', about: 'Un ceas blând la fiecare rundă și mutări numărate. Jocul se termină când se termină timpul sau mutările.' },
      turbo: { name: 'Turbo', about: 'Mai multe feluri, un singur coș gol și un ceas grăbit. Jocul se termină când se termină timpul sau mutările.' },
    },
    kind: (k, n) => (n === 1 ? RO_KINDS[k]![2] : roCount(n, RO_KINDS[k]![0], RO_KINDS[k]![1])),
    kindName: (k) => RO_KINDS[k]![0],
    friend: (k) => FRIENDS[k]!,
    goal: (n) => `Umple ${roCount(n, 'coș', 'coșuri')}: câte patru la fel în fiecare.`,
    moveLimit: (n) => `Ai ${roCount(n, 'mutare', 'mutări')}.`,
    eased: (moves, time) => (!time ? `Ai ${roCount(moves, 'mutare', 'mutări')} în plus!` : moves ? 'Mutări și timp în plus!' : 'Ai mai mult timp!'),
    starFill: 'Umple toate coșurile',
    starMoves: (n) => `Cel mult ${roCount(n, 'mutare', 'mutări')}`,
    starBest: (n) => `Cel mult ${roCount(n, 'mutare', 'mutări')}, fără indiciu`,
    controlsKeys: 'Săgețile aleg coșul, Enter sau Spațiu ridică și pune. U dă înapoi, H arată o mutare, Escape pune la loc sau face pauză. Merge și cu mouse-ul.',
    controlsTouch: 'Atinge un coș ca să ridici, apoi alt coș ca să pui. Poți și să tragi cu degetul.',
    hud: { ...shell.ro.hud, baskets: 'Coșuri', moves: 'Mutări', movesLeft: 'Mutări rămase', round: 'Runda', targets: 'Ținte pentru stele', target: (stars, left) => (stars === 1 ? 'O stea: umple toate coșurile' : left === null ? `${stars} stele: data viitoare` : `${stars} stele: încă ${left === 1 ? 'o mutare' : roCount(left, 'mutare', 'mutări')}${stars === 3 ? ', fără indiciu' : ''}`) },
    tools: {
      label: 'Ajutoare',
      // the count stands as a word of its own, as on the key's corner (a screen reader's name holds what is seen)
      undo: (left) => `Dă înapoi o mutare, mai ai ${left}`,
      hint: (left) => `Arată o mutare bună, mai ai ${left}`,
      gift: 'Arată o mutare bună, pe gratis',
      restart: 'Nivelul de la capăt',
      reset: 'Runda de la capăt',
      // the undo key's name on a board that can no longer be sorted: it takes the child back, free (D-171)
      rescue: 'Înapoi pe drumul bun',
    },
    basket: {
      board: 'Coșurile',
      empty: (n) => `Coșul ${n}: gol.`,
      holds: (n, top, hidden) => `Coșul ${n}, de sus în jos: ${top.join(', ')}${hidden ? `, apoi ${hidden === 1 ? 'un lucru ascuns' : `${hidden} lucruri ascunse`} sub șervet` : ''}.`,
      done: (n, things, friend) => `Coșul ${n}, gata: ${things}, pentru ${friend}.`,
      lifted: 'Ridicat.',
    },
    lost: {
      time: { title: 'A expirat timpul!', hint: 'Uită-te întâi ce lucruri stau deasupra și unde pot merge. O mutare gândită bine face cât trei grăbite.' },
      moves: { title: 'S-au terminat mutările!', hint: 'Nu umple coșul gol cu primul lucru care îți iese în cale: păstrează-l pentru felul pe care îl poți aduna tot.' },
    },
    stats: { ...shell.ro.stats, moves: 'Mutări', baskets: 'Coșuri' },
    callout: {
      done: (friend) => `Coșul lui ${friend}!`,
      stuck: 'Nicio mutare!',
      // short enough for the band beside the score on a phone (the longer line was cut off, D-171)
      noWay: 'Drum închis!',
      dead: 'Drum închis!',
      rescued: 'Pe drumul bun!',
      lastMoves: (n) => (n === 1 ? 'Ultima mutare!' : `Încă ${n} mutări`),
      puzzle: (n) => `Runda ${n}`,
      sorted: 'Toate gata!',
    },
    boardLabel: ({ baskets, done, moves, left, paused }) =>
      `Coșurile${paused ? ', în pauză' : ''}. ${roCount(baskets, 'coș', 'coșuri')}, ${done === 1 ? 'unul gata' : `${done} gata`}. ${left === null ? `Mutări făcute: ${moves}` : `Mutări rămase: ${left}`}.`,
    announce: {
      ...shell.ro.announce,
      lifted: (things, basket) => `Ai ridicat ${things} din coșul ${basket}.`,
      putBack: 'Pus la loc.',
      moved: (things, from, to) => `${things}: din coșul ${from} în coșul ${to}.`,
      wrong: 'Acolo nu merge: doar într-un coș gol sau peste unul la fel.',
      nothing: 'Coșul e gol: nu ai ce ridica.',
      done: (basket, things, friend) => `Coșul ${basket} e gata: ${things}, pentru ${friend}!`,
      revealed: (thing, basket) => `Sub șervet, în coșul ${basket}: ${thing}.`,
      undone: (left) => `Mutare dată înapoi. ${left === 0 ? 'Nu mai poți da înapoi.' : left === 1 ? 'Mai poți da înapoi o dată.' : `Mai poți da înapoi de ${left} ori.`}`,
      hint: (things, from, to) => `Indiciu: mută ${things} din coșul ${from} în coșul ${to}.`,
      noWay: 'Pe aici coșurile nu se mai pot umple. Săgeata întoarsă te duce înapoi pe drumul bun.',
      stuck: 'Nu mai e nicio mutare. Săgeata întoarsă te duce înapoi pe drumul bun.',
      dead: 'Pe aici coșurile nu se mai pot umple. Săgeata întoarsă te duce înapoi pe drumul bun.',
      rescued: (steps, fromStart) => `${fromStart ? 'Coșurile sunt din nou ca la început' : steps === 1 ? 'O mutare dată înapoi' : `${roCount(steps, 'mutare dată', 'mutări date')} înapoi`}. De aici se poate!`,
      reset: 'Coșurile sunt din nou ca la început.',
      sorted: 'Toate coșurile sunt gata!',
      next: (n, baskets) => `Runda ${n}: ${roCount(baskets, 'coș', 'coșuri')}.`,
    },
  },
  en: {
    ...shell.en,
    // the boosts' words (D-174)
    boost: {
      ...shell.en.boost,
      moves: { name: 'Extra moves', about: 'Five more moves on the first 3 rounds.' },
      time: { name: 'Extra time', about: '20 more seconds on the first 3 rounds.' },
      hints: { name: 'Extra hints', about: 'Two more hints on the first 3 rounds.' },
    },
    game: 'The Baskets',
    difficulty: {
      calm: { name: 'Calm', about: 'No clock, and two empty baskets. Every round has its own moves: the game ends when you run out of them.' },
      classic: { name: 'Classic', about: 'A gentle clock on every round, and counted moves. The game ends when the time or the moves run out.' },
      turbo: { name: 'Turbo', about: 'More kinds, a single empty basket and a clock in a hurry. The game ends when the time or the moves run out.' },
    },
    kind: (k, n) => (n === 1 ? `one ${EN_KINDS[k]![0]}` : enCount(n, EN_KINDS[k]![0], EN_KINDS[k]![1])),
    kindName: (k) => EN_KINDS[k]![0],
    friend: (k) => FRIENDS[k]!,
    goal: (n) => `Fill ${enCount(n, 'basket', 'baskets')}: four of a kind in each.`,
    moveLimit: (n) => `You have ${enCount(n, 'move', 'moves')}.`,
    eased: (moves, time) => (!time ? `You have ${enCount(moves, 'more move', 'more moves')}!` : moves ? 'More moves, more time!' : 'You have more time!'),
    starFill: 'Fill every basket',
    starMoves: (n) => `At most ${enCount(n, 'move', 'moves')}`,
    starBest: (n) => `At most ${enCount(n, 'move', 'moves')}, with no hint`,
    controlsKeys: 'The arrows pick a basket, Enter or Space lifts and puts down. U takes a move back, H shows a move, Escape puts back or pauses. The mouse works too.',
    controlsTouch: 'Tap a basket to lift, then another basket to put down. You can drag with your finger too.',
    hud: { ...shell.en.hud, baskets: 'Baskets', moves: 'Moves', movesLeft: 'Moves left', round: 'Round', targets: 'Targets for the stars', target: (stars, left) => (stars === 1 ? 'One star: fill every basket' : left === null ? `${stars} stars: next time` : `${stars} stars: ${enCount(left, 'more move', 'more moves')}${stars === 3 ? ', with no hint' : ''}`) },
    tools: {
      label: 'Helpers',
      undo: (left) => `Take a move back, ${left} left`,
      hint: (left) => `Show a good move, ${left} left`,
      gift: 'Show a good move, for free',
      restart: 'Start the level again',
      reset: 'Start the round again',
      rescue: 'Back on the right track',
    },
    basket: {
      board: 'The baskets',
      empty: (n) => `Basket ${n}: empty.`,
      holds: (n, top, hidden) => `Basket ${n}, from the top down: ${top.join(', ')}${hidden ? `, then ${hidden === 1 ? 'one hidden thing' : `${hidden} hidden things`} under the cloth` : ''}.`,
      done: (n, things, friend) => `Basket ${n}, done: ${things}, for ${friend}.`,
      lifted: 'Lifted.',
    },
    lost: {
      time: { title: 'Time’s up!', hint: 'Look first at what lies on top and where it can go. One move thought through is worth three in a hurry.' },
      moves: { title: 'Out of moves!', hint: 'Do not fill the empty basket with the first thing that comes along: keep it for the kind you can gather whole.' },
    },
    stats: { ...shell.en.stats, moves: 'Moves', baskets: 'Baskets' },
    callout: {
      done: (friend) => `${friend}’s basket!`,
      stuck: 'No move left!',
      noWay: 'Dead end!',
      dead: 'Dead end!',
      rescued: 'Back on track!',
      lastMoves: (n) => (n === 1 ? 'Last move!' : `${n} moves left`),
      puzzle: (n) => `Round ${n}`,
      sorted: 'All done!',
    },
    boardLabel: ({ baskets, done, moves, left, paused }) =>
      `The baskets${paused ? ', paused' : ''}. ${enCount(baskets, 'basket', 'baskets')}, ${done} done. ${left === null ? `Moves made: ${moves}` : `Moves left: ${left}`}.`,
    announce: {
      ...shell.en.announce,
      lifted: (things, basket) => `Lifted ${things} from basket ${basket}.`,
      putBack: 'Put back.',
      moved: (things, from, to) => `${things}: from basket ${from} to basket ${to}.`,
      wrong: 'It does not go there: only into an empty basket or onto its own kind.',
      nothing: 'The basket is empty: nothing to lift.',
      done: (basket, things, friend) => `Basket ${basket} is done: ${things}, for ${friend}!`,
      revealed: (thing, basket) => `Under the cloth, in basket ${basket}: ${thing}.`,
      undone: (left) => `Move taken back. ${left === 0 ? 'No more undos.' : left === 1 ? 'One undo left.' : `${left} undos left.`}`,
      hint: (things, from, to) => `Hint: move ${things} from basket ${from} to basket ${to}.`,
      noWay: 'From here the baskets cannot all be filled. The turned arrow takes you back to the right track.',
      stuck: 'No move is left. The turned arrow takes you back to the right track.',
      dead: 'From here the baskets cannot all be filled. The turned arrow takes you back to the right track.',
      rescued: (steps, fromStart) => `${fromStart ? 'The baskets are as they were at the start' : steps === 1 ? 'One move taken back' : `${enCount(steps, 'move', 'moves')} taken back`}. You can do it from here!`,
      reset: 'The baskets are as they were at the start.',
      sorted: 'Every basket is done!',
      next: (n, baskets) => `Round ${n}: ${enCount(baskets, 'basket', 'baskets')}.`,
    },
  },
};
