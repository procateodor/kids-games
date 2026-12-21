/**
 * The Baskets („Coșurile”, D-166): the solver. It proves a deal can be sorted and finds a shortest way to do it, and it
 * is also the bot and the hint. Pure code: no DOM, no clock, no randomness.
 *
 * A basket is one small number (`pack`): its things from the bottom up, three bits each (0 = no thing, otherwise the
 * kind + 1), then two bits for how many of its lowest things still lie under the cloth. A board is an array of such
 * numbers. Two boards whose baskets are the same in another order are the same puzzle, so a board is remembered by
 * its baskets' numbers sorted (`keyOf`): the search never looks twice at one arrangement of the same baskets.
 *
 * The search is A*: the cost so far plus a count that can never be more than the moves still needed (`needs`), so the
 * first finished board it reaches was reached by a shortest way. It works in slices (`run(budget)`), so a screen can
 * ask for a hint and keep drawing while the answer is found.
 */

/** Things a basket holds when full. */
export const CAP = 4;

/** A move: the top run of basket `from` (as many of it as fit) onto basket `to`. */
export interface Move { from: number; to: number }

/** A basket as one number, from its things (bottom first) and how many of the lowest are hidden. */
export function pack(things: readonly number[], hidden = 0): number {
  let code = hidden << 12;
  for (let i = 0; i < things.length; i++) code |= (things[i]! + 1) << (3 * i);
  return code;
}

/** How many things a packed basket holds. */
export const sizeOf = (code: number): number => (code & 0xe00 ? 4 : code & 0x1c0 ? 3 : code & 0x38 ? 2 : code & 0x7 ? 1 : 0);
const hiddenOf = (code: number): number => code >> 12;
/** The thing at `slot` (0 = the bottom), as kind + 1. */
const at = (code: number, slot: number): number => (code >> (3 * slot)) & 7;

/** Four of one kind (a basket that is done). */
export function isFull(code: number): boolean {
  const a = code & 7;
  return a !== 0 && (code & 0xfff) === (a | (a << 3) | (a << 6) | (a << 9));
}

/** Every thing in the basket is of one kind, and none is hidden (an empty basket counts). */
function isPlain(code: number, size: number): boolean {
  if (hiddenOf(code)) return false;
  const a = code & 7;
  for (let i = 1; i < size; i++) if (at(code, i) !== a) return false;
  return true;
}

/** How many things on top are of the top's kind and in sight: what a move takes. */
function runOf(code: number, size: number): number {
  const top = at(code, size - 1);
  const floor = hiddenOf(code);
  let n = 1;
  while (size - 1 - n >= floor && at(code, size - 1 - n) === top) n++;
  return n;
}

/** Every basket is empty or holds four of one kind. */
export function isSorted(board: readonly number[]): boolean {
  for (const code of board) if ((code & 0xfff) !== 0 && !isFull(code)) return false;
  return true;
}

/**
 * How many things the move `from` → `to` would carry (0: it cannot be made). The rule of the game, in one place: the
 * top run goes onto an empty basket or onto its own kind, as many of it as there is room for.
 */
export function carried(board: readonly number[], from: number, to: number): number {
  if (from === to) return 0;
  const a = board[from]!;
  const b = board[to]!;
  const sa = sizeOf(a);
  const sb = sizeOf(b);
  if (sa === 0 || sb === CAP || isFull(a)) return 0;
  if (sb > 0 && at(b, sb - 1) !== at(a, sa - 1)) return 0;
  return Math.min(runOf(a, sa), CAP - sb);
}

/** The board after `n` things went from the top of `from` onto `to` (in a new array). Taking a thing uncovers the one under it. */
export function moved(board: readonly number[], from: number, to: number, n: number): number[] {
  const next = board.slice();
  let a = board[from]!;
  let b = board[to]!;
  const sa = sizeOf(a);
  const sb = sizeOf(b);
  const kind = at(a, sa - 1);
  for (let i = 0; i < n; i++) b |= kind << (3 * (sb + i));
  const left = sa - n;
  const hidden = Math.min(hiddenOf(a), Math.max(0, left - 1));
  a = (a & ((1 << (3 * left)) - 1)) | (hidden << 12);
  // a basket that is done has nothing left to hide
  if (isFull(b)) b &= 0xfff;
  next[from] = a;
  next[to] = b;
  return next;
}

/** The board's name: its baskets sorted, so the order they stand in does not matter. */
function keyOf(board: readonly number[], scratch: number[]): string {
  const n = board.length;
  for (let i = 0; i < n; i++) scratch[i] = board[i]!;
  scratch.length = n;
  scratch.sort(byNumber);
  return String.fromCharCode(...scratch);
}
const byNumber = (a: number, b: number): number => a - b;

/**
 * A count the moves still needed can never be under. A run of one kind lying on another kind has to leave (one move at
 * least), and of the baskets whose lowest run is of the same kind only one can keep it. Things under a cloth count
 * as they are: the solver knows them, the child does not.
 */
function needs(board: readonly number[], bottoms: Uint8Array): number {
  let h = 0;
  bottoms.fill(0);
  for (const code of board) {
    const size = sizeOf(code);
    if (!size) continue;
    let prev = code & 7;
    bottoms[prev]!++;
    for (let i = 1; i < size; i++) {
      const k = at(code, i);
      if (k !== prev) { h++; prev = k; }
    }
  }
  for (let k = 1; k < 8; k++) if (bottoms[k]! > 1) h += bottoms[k]! - 1;
  return h;
}

interface Node { board: number[]; g: number; parent: Node | null; from: number; to: number }

export type SearchState = 'more' | 'found' | 'none' | 'gaveUp';

export interface Search {
  /** Looks at up to `budget` more boards. `more`: call again; `gaveUp`: the limit of boards was reached with no answer. */
  run(budget: number): SearchState;
  /** Once `found`: the moves of a shortest way, first to last. */
  moves(): Move[];
  /** Boards looked at so far. */
  seen(): number;
}

/** Past this many boards a search gives up: no deal the game makes comes near it (levels.test.ts measures). */
export const SEARCH_LIMIT = 400_000;

/** A search for a shortest way to sort `start`, to be run in slices. */
export function createSearch(start: readonly number[], limit = SEARCH_LIMIT): Search {
  const scratch: number[] = [];
  const bottoms = new Uint8Array(8);
  const best = new Map<string, number>();
  // the boards still to look at, by cost so far plus the count of `needs`; within one such number the deepest first
  const open: Node[][] = [];
  let lowest = 0;
  let count = 0;
  let state: SearchState = 'more';
  let goal: Node | null = null;

  const push = (node: Node) => {
    const f = node.g + needs(node.board, bottoms);
    (open[f] ??= []).push(node);
    if (f < lowest) lowest = f;
  };
  const first: Node = { board: start.slice(), g: 0, parent: null, from: -1, to: -1 };
  best.set(keyOf(first.board, scratch), 0);
  lowest = needs(first.board, bottoms);
  push(first);

  const run = (budget: number): SearchState => {
    if (state !== 'more') return state;
    for (let done = 0; done < budget; done++) {
      while (lowest < open.length && !(open[lowest]?.length)) lowest++;
      if (lowest >= open.length) { state = 'none'; return state; }
      const node = open[lowest]!.pop()!;
      const board = node.board;
      // a shorter way to this board was found after it was put in the line
      if (best.get(keyOf(board, scratch))! < node.g) { done--; continue; }
      if (isSorted(board)) { goal = node; state = 'found'; return state; }
      if (++count > limit) { state = 'gaveUp'; return state; }
      const n = board.length;
      let usedEmpty = false;
      for (let to = 0; to < n; to++) {
        const b = board[to]!;
        const sb = sizeOf(b);
        if (sb === CAP) continue;
        // one empty basket is as good as another
        if (sb === 0) { if (usedEmpty) continue; usedEmpty = true; }
        for (let from = 0; from < n; from++) {
          if (from === to) continue;
          const a = board[from]!;
          const sa = sizeOf(a);
          if (sa === 0) continue;
          // things of one kind with nothing under them gain nothing by going to an empty basket
          if (sb === 0 && isPlain(a, sa)) continue;
          const k = carried(board, from, to);
          if (!k) continue;
          const next = moved(board, from, to, k);
          const key = keyOf(next, scratch);
          const g = node.g + 1;
          const known = best.get(key);
          if (known !== undefined && known <= g) continue;
          best.set(key, g);
          push({ board: next, g, parent: node, from, to });
        }
      }
    }
    return state;
  };

  return {
    run,
    moves() {
      const out: Move[] = [];
      for (let node = goal; node && node.parent; node = node.parent) out.push({ from: node.from, to: node.to });
      return out.reverse();
    },
    seen: () => count,
  };
}

/** A shortest way to sort `board`, all at once: its moves, or null when there is none (or the search gave up). */
export function solve(board: readonly number[], limit = SEARCH_LIMIT): Move[] | null {
  const search = createSearch(board, limit);
  let state = search.run(limit + 1);
  while (state === 'more') state = search.run(limit + 1);
  return state === 'found' ? search.moves() : null;
}

/** Whether any move can be made at all. */
export function anyMove(board: readonly number[]): boolean {
  for (let from = 0; from < board.length; from++) {
    for (let to = 0; to < board.length; to++) if (carried(board, from, to)) return true;
  }
  return false;
}
