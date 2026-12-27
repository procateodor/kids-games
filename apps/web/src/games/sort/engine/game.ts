import { limitsOf, specFor } from './config';
import { boardOf, createDealer, dealPuzzle, type Dealer } from './deal';
import { CAP, anyMove, carried, createSearch, isSorted, type Search } from './solver';
import type { BoostKind } from '../../kit/types';
import type { Difficulty, GameConfig, GameState, Move, SortEvent } from './types';

/**
 * The Baskets (D-166): the rules. Pure and seeded: a run is the same for the same seed and the same presses.
 *
 * A child has four things to do, and each is a function here: `press` a basket (lift its top run, put the lifted run
 * down, put it back), `undo` a move, ask for a `hint`, and put the board back as it was dealt (`resetPuzzle`). `tick`
 * moves the clock. Each returns what happened, for the picture, the sound and the screen reader.
 *
 * A deal that can be sorted can still be played into a dead end, where no move, or no move that leads anywhere, is
 * left (D-171). So after every move the board is judged again (`verdict`): the solver, run in slices by the screen,
 * says whether a way to a sorted board is left and keeps the shortest one (`way`), which is also what a hint shows. On a
 * dead board the child is told so and offered the way back (`rescue`): the moves are taken back, free and past the
 * undos' count, to the nearest board from which it can still be sorted. Nothing a cloth hides comes out of it.
 */

/** The simulation's step: only the clock runs on it (a press acts at once). */
export const STEP_MS = 1000 / 60;
/** Endless: how long a sorted puzzle stays on the board before the next one is dealt. */
export const NEXT_DELAY_MS = 1500;
/** Points: a basket done; a puzzle sorted; each move left under the limit (or under the second star's count); each second left on a clock; a hint taken. */
export const POINTS = { basket: 50, sorted: 100, moveLeft: 10, secondLeft: 1, hint: -30 } as const;
/**
 * A hint, and the judging of a board, look at no more than this many boards. A board that played into a dead end is
 * proven so in a few dozen (measured over thousands of random games on every level and in endless: at most 40, and a
 * way found in at most about 320), so this is a bound that is never met; a search that met it is taken as a dead end,
 * so that the child is offered the way back to a board that is known to be good (D-171).
 */
export const HINT_LIMIT = 60_000;
/** The rescue looks back for the nearest good board with no more than this many boards in all (D-171); past it, back to the deal. */
export const RESCUE_LIMIT = 20_000;

const puzzleSeed = (seed: number, n: number): number => (seed ^ Math.imul(n, 0x9e3779b1)) >>> 0;

/** The search for a run's next puzzle, begun while the one on the board is played (endless). */
const ahead = new WeakMap<GameState, { n: number; dealer: Dealer }>();

/**
 * Endless: looks a little further for the next puzzle (one deal a call). The screen calls it once a frame while the
 * child plays, so the puzzle is there when it is wanted and no frame waits for the search. What is found does not
 * depend on when it is looked for: the next puzzle's seed is the run's.
 */
export function prepare(s: GameState): void {
  if (s.cfg.mode !== 'endless' || s.status !== 'playing') return;
  const n = s.puzzle + 1;
  let a = ahead.get(s);
  if (!a || a.n !== n) {
    a = { n, dealer: createDealer(specFor(s.cfg, n), puzzleSeed(s.cfg.seed, n)) };
    ahead.set(s, a);
  }
  a.dealer.step();
}

/** Lays the run's `n`th puzzle on the board. */
function lay(s: GameState, n: number): void {
  const spec = specFor(s.cfg, n);
  const begun = ahead.get(s);
  let deal = begun?.n === n ? begun.dealer.step() : null;
  // (a level's own deal is known beforehand; a search begun ahead of time is finished here if it has to be)
  if (!deal) deal = begun?.n === n ? finish(begun.dealer) : dealPuzzle(spec, puzzleSeed(s.cfg.seed, n), n === 1 ? s.cfg.dealAt : undefined);
  s.puzzle = n;
  s.spec = spec;
  s.deal = deal;
  s.limits = limitsOf(spec, deal.solution.length);
  s.puzzleMs = 0;
  s.moves = 0;
  s.done = 0;
  s.undosLeft = s.cfg.undos;
  s.hintsLeft = s.cfg.hints;
  s.hintsUsed = 0;
  s.rescues = 0;
  s.nextAtMs = 0;
  boostPuzzle(s);
  place(s);
}

/** Baskets' boosts (D-174): more moves, more time and more hints, on each of the run's first three puzzles. */
export const BOOSTS: Record<Difficulty, readonly BoostKind[]> = { calm: ['moves', 'hints'], classic: ['moves', 'time', 'hints'], turbo: ['moves', 'time', 'hints'] };
export const BOOST_PUZZLES = 3;
export const BOOST = { moves: 5, ms: 20_000, hints: 2 } as const;

/** What the boosts add to the puzzle just laid: on the first `BOOST_PUZZLES`, the moves, the seconds and the hints; then nothing. */
function boostPuzzle(s: GameState): void {
  const on = s.puzzle <= BOOST_PUZZLES;
  s.extraMoves = on && s.boosts.moves && s.limits.moveLimit ? BOOST.moves : 0;
  s.extraMs = on && s.boosts.time && s.limits.timeLimitMs ? BOOST.ms : 0;
  if (on && s.boosts.hints) s.hintsLeft += BOOST.hints;
}

/**
 * A run's boosts, before its first step (D-174): they hold for the puzzle on the board and the two after it. The
 * points for moves and seconds left are still counted from the puzzle's own limits, so a boost lets a run go further
 * but adds nothing to what a sorted puzzle pays.
 */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  const was = s.boosts;
  s.boosts = { moves: was.moves || boosts.includes('moves'), time: was.time || boosts.includes('time'), hints: was.hints || boosts.includes('hints') };
  // the puzzle already on the board gets them now, the hints once
  if (s.puzzle > BOOST_PUZZLES) return;
  if (s.boosts.moves && s.limits.moveLimit) s.extraMoves = BOOST.moves;
  if (s.boosts.time && s.limits.timeLimitMs) s.extraMs = BOOST.ms;
  if (s.boosts.hints && !was.hints) s.hintsLeft += BOOST.hints;
}

/** What each step of help gives a level that was lost before: this many moves where they are counted, and this long where a clock runs. */
export const HELP = { moves: 5, ms: 30_000 } as const;
/**
 * A level lost before is eased (kit/help.ts, D-206), before its first step. The stars still count from the puzzle's own
 * par, so help lets a level be finished and earns no star by itself. Says what was given, for the callout.
 */
export function ease(s: GameState, help: number): { moves: number; time: boolean } | null {
  if (help <= 0 || s.cfg.mode !== 'adventure') return null;
  const moves = s.limits.moveLimit ? HELP.moves * help : 0;
  const time = s.limits.timeLimitMs > 0;
  if (!moves && !time) return null;
  s.extraMoves += moves;
  if (time) s.extraMs += HELP.ms * help;
  return { moves, time };
}

function finish(dealer: Dealer) {
  for (;;) {
    const deal = dealer.step();
    if (deal) return deal;
  }
}

/** The board as it was dealt: every thing back in its place, each with a number of its own. */
function place(s: GameState): void {
  let id = 0;
  s.kindOf = [];
  s.baskets = s.deal.baskets.map((b) => b.map((kind) => { s.kindOf.push(kind); return id++; }));
  s.hidden = s.deal.hidden.slice();
  s.held = null;
  s.history = [];
  s.hint = null;
  // the deal was proven, and its solution is a way from it
  s.verdict = 'open';
  s.way = s.deal.solution.slice();
  s.boardId++;
}

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, status: 'playing', cause: null, rng: cfg.seed >>> 0, tick: 0, timeMs: 0, puzzleMs: 0, puzzle: 0,
    spec: specFor(cfg, 1), deal: { baskets: [], hidden: [], solution: [], tries: 0, at: 0 }, limits: { par: 0, three: 0, two: 0, moveLimit: 0, timeLimitMs: 0 },
    baskets: [], kindOf: [], hidden: [], held: null, moves: 0, history: [], undosLeft: 0, hintsLeft: 0, hintsUsed: 0, hint: null,
    boosts: { moves: false, time: false, hints: false }, extraMoves: 0, extraMs: 0, verdict: null, way: null, boardId: 0, rescues: 0, rescuesTotal: 0, nextAtMs: 0, score: 0, done: 0, doneTotal: 0, solved: 0, movesTotal: 0, undosTotal: 0, hintsTotal: 0,
  };
  lay(s, 1);
  return s;
}

/** The baskets as kinds (bottom first), for the solver. */
export const kindsOf = (s: GameState): number[][] => s.baskets.map((b) => b.map((t) => s.kindOf[t]!));
/** The board as the solver reads it. */
export const board = (s: GameState): number[] => boardOf(kindsOf(s), s.hidden);

/** A basket holding four of one kind. */
export function isDone(s: GameState, basket: number): boolean {
  const b = s.baskets[basket]!;
  if (b.length !== CAP) return false;
  const k = s.kindOf[b[0]!];
  return b.every((t) => s.kindOf[t] === k);
}

/** The things a press on `basket` lifts, top first: the top thing and those of its kind under it that are in sight. */
export function topRun(s: GameState, basket: number): number[] {
  const b = s.baskets[basket]!;
  if (!b.length) return [];
  const kind = s.kindOf[b[b.length - 1]!];
  const out: number[] = [];
  for (let i = b.length - 1; i >= s.hidden[basket]! && s.kindOf[b[i]!] === kind; i--) out.push(b[i]!);
  return out;
}

/** Whether the run is waiting between two puzzles (endless): nothing can be pressed then. */
export const between = (s: GameState): boolean => s.nextAtMs > 0;
const live = (s: GameState): boolean => s.status === 'playing' && !between(s);

/** Seconds left on the puzzle's clock, or null when it has none. */
export const secondsLeft = (s: GameState): number | null =>
  (s.limits.timeLimitMs ? Math.max(0, Math.ceil((s.limits.timeLimitMs + s.extraMs - s.puzzleMs) / 1000)) : null);
/** Moves left under the puzzle's limit, or null when it has none. */
export const movesLeft = (s: GameState): number | null => (s.limits.moveLimit ? Math.max(0, s.limits.moveLimit + s.extraMoves - s.moves) : null);

/**
 * A press on a basket, from a finger, the mouse or a key. With nothing lifted it lifts the basket's top run; with a run
 * lifted it puts the run back (the same basket), moves it (a basket it can go to) or refuses (any other). Never a dead
 * press: every case says what happened.
 */
export function press(s: GameState, basket: number): SortEvent[] {
  if (!live(s) || basket < 0 || basket >= s.baskets.length) return [];
  if (s.held === null) {
    if (isDone(s, basket)) return [{ type: 'cheer', basket }];
    const things = topRun(s, basket);
    if (!things.length) return [{ type: 'wrong', basket }];
    s.held = basket;
    return [{ type: 'lift', basket, things }];
  }
  if (s.held === basket) {
    s.held = null;
    return [{ type: 'putBack', basket }];
  }
  const from = s.held;
  const count = carried(board(s), from, basket);
  if (!count) return [{ type: 'wrong', basket }];
  const lifted = topRun(s, from);
  s.held = null;
  return make(s, from, basket, count, lifted);
}

/** Makes a move that the rules allow, and says all that follows from it. */
function make(s: GameState, from: number, to: number, count: number, lifted: number[]): SortEvent[] {
  const out: SortEvent[] = [];
  const src = s.baskets[from]!;
  const dst = s.baskets[to]!;
  const things = src.splice(src.length - count, count);
  // the lifted run comes down in the order it stood: the lowest of it first
  dst.push(...things);
  s.moves++;
  s.movesTotal++;
  s.history.push({ from, to, count });
  s.hint = null;
  s.boardId++;
  // a move along the known way keeps the rest of it; any other move has the board judged again
  const way = s.verdict === 'open' ? s.way : null;
  if (way?.length && way[0]!.from === from && way[0]!.to === to) way.shift();
  else { s.verdict = null; s.way = null; }
  out.push({ type: 'move', from, to, kind: s.kindOf[things[0]!]!, things, back: lifted.filter((t) => !things.includes(t)) });
  // taking a thing uncovers the one under it
  const hidden = Math.min(s.hidden[from]!, Math.max(0, src.length - 1));
  if (hidden !== s.hidden[from]) {
    s.hidden[from] = hidden;
    out.push({ type: 'reveal', basket: from, thing: src[src.length - 1]! });
  }
  if (isDone(s, to)) {
    s.hidden[to] = 0;
    s.done++;
    s.doneTotal++;
    s.score += POINTS.basket;
    out.push({ type: 'done', basket: to, kind: s.kindOf[things[0]!]! });
  }
  const now = board(s);
  if (isSorted(now)) {
    // counted from the puzzle's own limits, a boost's moves and seconds left out (D-174)
    const left = s.limits.timeLimitMs ? Math.max(0, Math.ceil((s.limits.timeLimitMs - s.puzzleMs) / 1000)) : null;
    const spare = Math.max(0, (s.limits.moveLimit || s.limits.two) - s.moves);
    const bonus = Math.max(0, POINTS.sorted + spare * POINTS.moveLeft + (left ?? 0) * POINTS.secondLeft + s.hintsUsed * POINTS.hint);
    s.score += bonus;
    s.solved++;
    if (s.cfg.mode === 'endless') {
      s.nextAtMs = s.timeMs + NEXT_DELAY_MS;
      out.push({ type: 'sorted', bonus });
    } else {
      s.status = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }
  if (s.limits.moveLimit && s.moves >= s.limits.moveLimit + s.extraMoves) {
    s.status = 'lost';
    s.cause = 'moves';
    out.push({ type: 'lose', cause: 'moves' });
    return out;
  }
  if (!anyMove(now)) {
    // nothing can move: a dead end that needs no search to prove
    s.verdict = 'dead';
    s.way = null;
    out.push({ type: 'stuck' });
  }
  return out;
}

/** Whether a move can be taken back now. */
export const canUndo = (s: GameState): boolean => live(s) && s.undosLeft > 0 && s.history.length > 0;

/**
 * Takes the last move back: the things go home, and the board is as it was (what a cloth has shown stays shown). The
 * move stays counted, so a move taken back costs a move against the stars and the limit; a puzzle allows five.
 */
export function undo(s: GameState): SortEvent[] {
  if (!canUndo(s)) return [];
  const out: SortEvent[] = [];
  if (s.held !== null) { out.push({ type: 'putBack', basket: s.held }); s.held = null; }
  const { from, to, things } = takeBack(s);
  s.undosLeft--;
  s.undosTotal++;
  s.verdict = null;
  s.way = null;
  out.push({ type: 'undo', from, to, things });
  return out;
}

/** The last move taken back on the board (an undo's or a rescue's part of the work): where the things went from and to, and which. */
function takeBack(s: GameState): { from: number; to: number; things: number[] } {
  const last = s.history.pop()!;
  if (isDone(s, last.to)) {
    s.done--;
    s.doneTotal--;
    s.score -= POINTS.basket;
  }
  const dst = s.baskets[last.to]!;
  const things = dst.splice(dst.length - last.count, last.count);
  s.baskets[last.from]!.push(...things);
  s.hint = null;
  s.boardId++;
  return { from: last.to, to: last.from, things };
}

/* ---------- is there still a way? (D-171) ---------- */

/** The search that judges the board as it is: a shortest way from it, or the proof that there is none. The screen runs it in slices. */
export const judgeSearch = (s: GameState): Search => createSearch(board(s), HINT_LIMIT);

/**
 * Takes what a finished search for this board found: a way (the board is open, and a hint will show the way's first
 * move) or none (the board is dead: the child is told, and the rescue is offered). A search that gave up is taken as
 * none, so that no board the solver cannot vouch for is left without the way back. Says `dead` once, when it is found.
 */
export function judge(s: GameState, search: Search): SortEvent[] {
  if (s.verdict !== null || s.status !== 'playing') return [];
  const state = search.run(0);
  if (state === 'more') return [];
  if (state === 'found') {
    s.verdict = 'open';
    s.way = search.moves();
    return [];
  }
  s.verdict = 'dead';
  s.way = null;
  return [{ type: 'dead' }];
}

/** Judges the board at once (the tests' and the bot's way; the screen spreads the search over frames). */
export function judgeNow(s: GameState): SortEvent[] {
  if (s.verdict !== null) return [];
  const search = judgeSearch(s);
  while (search.run(HINT_LIMIT) === 'more') { /* until it ends */ }
  return judge(s, search);
}

/** Whether the child can be brought back from a dead end now: only on a board known to be dead, and then always. */
export const canRescue = (s: GameState): boolean => live(s) && s.verdict === 'dead';

/**
 * The way back from a dead end (D-171): the moves are taken back, newest first, to the nearest board from which the
 * puzzle can still be sorted, each board on the way judged by the solver (all of them within `RESCUE_LIMIT` boards
 * looked at). It is free: the undos are not spent, nor is any star taken for it, since the moves made into the dead end
 * stay counted, as an undo's do, and those already cost what a wrong turning costs; and it is offered only when the
 * board is lost, so it cannot be used to look ahead. A thing a cloth showed stays shown, and none comes out that was
 * not. Should no good board be found on the way back, the board goes back to the deal itself (proven at the deal).
 */
export function rescue(s: GameState): SortEvent[] {
  if (!canRescue(s)) return [];
  const out: SortEvent[] = [];
  if (s.held !== null) { out.push({ type: 'putBack', basket: s.held }); s.held = null; }
  const back = wayBack(s);
  s.rescues++;
  s.rescuesTotal++;
  if (!back) {
    const steps = s.history.length;
    s.doneTotal -= s.done;
    s.score -= s.done * POINTS.basket;
    s.done = 0;
    place(s);
    out.push({ type: 'rescue', steps, fromStart: true });
    return out;
  }
  for (let i = 0; i < back.steps; i++) takeBack(s);
  s.verdict = 'open';
  s.way = back.way;
  out.push({ type: 'rescue', steps: back.steps, fromStart: false });
  return out;
}

/** How many moves back the nearest good board lies, and a way from it; null when none was found within the limit. */
function wayBack(s: GameState): { steps: number; way: Move[] } | null {
  const baskets = kindsOf(s);
  let budget = RESCUE_LIMIT;
  for (let steps = 1; steps <= s.history.length && budget > 0; steps++) {
    const last = s.history[s.history.length - steps]!;
    const dst = baskets[last.to]!;
    baskets[last.from]!.push(...dst.splice(dst.length - last.count, last.count));
    // what a cloth showed stays shown: the board after the undo has the cloths as they are now (as `takeBack` leaves them)
    const search = createSearch(boardOf(baskets, s.hidden), budget);
    let state = search.run(budget + 1);
    while (state === 'more') state = search.run(budget + 1);
    budget -= search.seen();
    if (state === 'found') return { steps, way: search.moves() };
  }
  return null;
}

/** Whether a hint can be asked for now. */
export const canHint = (s: GameState): boolean => live(s) && s.hintsLeft > 0;

/**
 * Shows the first move of the way the judging of this board found (so a hint is always a move on a real way to a
 * sorted board, D-171): a hint is spent, and the third star is gone (a puzzle allows three). On a dead board nothing is
 * spent: the child is pointed to the way back. A board not judged yet gives nothing: judge it first (`judgeSearch`).
 *
 * `free`: a child who is stuck is shown it (D-275). Then nothing is spent, no star is lost, and where the moves that are left are too few
 * for the way, the missing ones are added: what a friend shows leads to the end.
 */
export function takeHint(s: GameState, free = false): SortEvent[] {
  if (!(free ? live(s) : canHint(s)) || s.verdict === null) return [];
  const out: SortEvent[] = [];
  if (s.held !== null) { out.push({ type: 'putBack', basket: s.held }); s.held = null; }
  const move: Move | undefined = s.verdict === 'open' ? s.way?.[0] : undefined;
  if (!move) { out.push({ type: 'noWay' }); return out; }
  s.hint = move;
  if (free) {
    // the way is longer than the moves that are left: shown so, it would end in a loss a few moves on
    const short = s.way!.length - (movesLeft(s) ?? Infinity);
    if (short > 0) s.extraMoves += short;
  } else {
    s.hintsLeft--;
    s.hintsUsed++;
    s.hintsTotal++;
  }
  out.push({ type: 'hint', from: move.from, to: move.to });
  return out;
}

/** A hint, found at once (the tests' and the bot's way; the screen spreads the search over frames). */
export function hint(s: GameState): SortEvent[] {
  if (!canHint(s)) return [];
  const out = judgeNow(s);
  return [...out, ...takeHint(s)];
}

/**
 * Puts the board back as it was dealt (endless: the way out of a tangle). The moves made stay counted and the clock
 * runs on, so it is no way round the limits; the undos and hints already spent stay spent.
 */
export function resetPuzzle(s: GameState): SortEvent[] {
  if (!live(s)) return [];
  s.doneTotal -= s.done;
  s.score -= s.done * POINTS.basket;
  s.done = 0;
  place(s);
  return [{ type: 'reset' }];
}

/** One step of the clock. In endless it also deals the next puzzle, a moment after one is sorted. */
export function tick(s: GameState): SortEvent[] {
  if (s.status !== 'playing') return [];
  s.tick++;
  s.timeMs += STEP_MS;
  if (between(s)) {
    if (s.timeMs < s.nextAtMs) return [];
    lay(s, s.puzzle + 1);
    return [{ type: 'next', puzzle: s.puzzle }];
  }
  s.puzzleMs += STEP_MS;
  if (s.limits.timeLimitMs && s.puzzleMs >= s.limits.timeLimitMs + s.extraMs) {
    s.status = 'lost';
    s.cause = 'time';
    return [{ type: 'lose', cause: 'time' }];
  }
  return [];
}
