import { randInt, type HasRng } from '../../kit/rng';
import { BIG, BURST, COL, CRATE, EMPTY, GOLD, HOLE, RAINBOW, ROW, SWEEP, type Board, type Group, type Plan, type Seed } from './types';

/**
 * The Orchard's rules as pure functions on a crate (D-188): what matches, what a match clears and leaves behind, how
 * the rest falls and what drops in, which swaps are legal, and how good a swap is. The game (game.ts) plays them out
 * over time; the tests and the bot call them directly.
 */

export const isFruit = (k: number): boolean => k >= 0 && k < RAINBOW;
/** A piece that can be swapped: a fruit or the rainbow. */
export const movable = (k: number): boolean => k >= 0 && k <= RAINBOW;

export const copyBoard = (b: Board): Board => ({ w: b.w, h: b.h, kind: b.kind.slice(), special: b.special.slice(), leaf: b.leaf.slice() });

/** Whether two cells are neighbours across or down. */
export function adjacent(b: Board, i: number, j: number): boolean {
  if (i < 0 || j < 0 || i >= b.kind.length || j >= b.kind.length) return false;
  const d = Math.abs(i - j);
  return d === b.w || (d === 1 && Math.floor(i / b.w) === Math.floor(j / b.w));
}

export function swapCells(b: Board, i: number, j: number): void {
  const k = b.kind[i]!;
  const s = b.special[i]!;
  b.kind[i] = b.kind[j]!;
  b.special[i] = b.special[j]!;
  b.kind[j] = k;
  b.special[j] = s;
}

/** How long the line of one kind through `i` is, across or down (0 where no fruit lies). */
export function lineAt(b: Board, i: number, across: boolean): number {
  const k = b.kind[i]!;
  if (!isFruit(k)) return 0;
  const x = i % b.w;
  const y = Math.floor(i / b.w);
  let n = 1;
  if (across) {
    for (let c = x - 1; c >= 0 && b.kind[y * b.w + c] === k; c--) n++;
    for (let c = x + 1; c < b.w && b.kind[y * b.w + c] === k; c++) n++;
  } else {
    for (let r = y - 1; r >= 0 && b.kind[r * b.w + x] === k; r--) n++;
    for (let r = y + 1; r < b.h && b.kind[r * b.w + x] === k; r++) n++;
  }
  return n;
}
export const matchAt = (b: Board, i: number): boolean => lineAt(b, i, true) >= 3 || lineAt(b, i, false) >= 3;

/** Every match in the crate: lines of three or more, and lines of one kind that cross joined into one. */
export function findGroups(b: Board): Group[] {
  const n = b.kind.length;
  const groups: Group[] = [];
  const across = new Array<number>(n).fill(0);
  const down = new Array<number>(n).fill(0);
  let any = false;
  for (let i = 0; i < n; i++) {
    if (!isFruit(b.kind[i]!)) continue;
    const a = lineAt(b, i, true);
    const d = lineAt(b, i, false);
    if (a >= 3) { across[i] = a; any = true; }
    if (d >= 3) { down[i] = d; any = true; }
  }
  if (!any) return groups;
  const seen = new Array<boolean>(n).fill(false);
  const stack: number[] = [];
  for (let i = 0; i < n; i++) {
    if (seen[i] || !(across[i] || down[i])) continue;
    const g: Group = { kind: b.kind[i]!, cells: [], len: 0, horiz: true, cross: -1 };
    const visit = (j: number, line: number[]) => {
      if (!seen[j] && line[j] && b.kind[j] === g.kind) { seen[j] = true; stack.push(j); }
    };
    seen[i] = true;
    stack.push(i);
    while (stack.length) {
      const c = stack.pop()!;
      g.cells.push(c);
      if (across[c]! > g.len) { g.len = across[c]!; g.horiz = true; }
      if (down[c]! > g.len) { g.len = down[c]!; g.horiz = false; }
      if (across[c] && down[c] && g.cross < 0) g.cross = c;
      const x = c % b.w;
      if (across[c]) { if (x > 0) visit(c - 1, across); if (x < b.w - 1) visit(c + 1, across); }
      if (down[c]) { if (c >= b.w) visit(c - b.w, down); if (c + b.w < n) visit(c + b.w, down); }
    }
    g.cells.sort((p, q) => p - q);
    groups.push(g);
  }
  return groups;
}

export const FEAST_LEVEL = 4;
/**
 * What a match leaves behind: four in a line a line piece (ROW or COL, as the line lay), an L, a T or five in a line a
 * BURST, and where the rainbow is in play five in a line the RAINBOW. `level`: 0 none, 1 lines, 2 bursts too, 3 all; 4 is
 * harvest day: three in a line leave what four do, four what an L does.
 */
export function specialOf(g: Group, level: number): number {
  if (level <= 0) return 0;
  const line = g.horiz ? ROW : COL;
  if (level >= FEAST_LEVEL) return g.len >= 5 ? RAINBOW : g.len >= 4 || g.cross >= 0 ? BURST : line;
  if (g.len >= 5) return level >= 3 ? RAINBOW : level >= 2 ? BURST : line;
  if (g.cross >= 0) return level >= 2 ? BURST : g.len >= 4 ? line : 0;
  return g.len >= 4 ? line : 0;
}

/** A special that does something by itself when set off (the golden fruit does not). */
const fires = (special: number): boolean => special > 0 && special !== GOLD;

/** The kind most of the pieces not yet picked are of (the rainbow's choice when it is set off by a blast). */
function commonest(b: Board, clear: readonly number[]): number {
  const n = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < b.kind.length; i++) if (isFruit(b.kind[i]!) && !clear[i]) n[b.kind[i]!]!++;
  let best = 0;
  for (let k = 1; k < 6; k++) if (n[k]! > n[best]!) best = k;
  return best;
}

/**
 * The specials a swap sets off by itself, at the pieces' places after the swap of `i` and `j`: the rainbow sweeps the
 * kind it is swapped with (two rainbows sweep everything); two line pieces clear a row and a column, two bursts a
 * 5 × 5, a line and a burst each do their own.
 */
export function seedsFor(b: Board, i: number, j: number): Seed[] {
  const ki = b.kind[i]!;
  const kj = b.kind[j]!;
  if (!movable(ki) || !movable(kj)) return [];
  if (ki === RAINBOW && kj === RAINBOW) return [{ i: j, fx: SWEEP, arg: -1 }, { i, fx: 0, arg: 0 }];
  if (ki === RAINBOW) return [{ i: j, fx: SWEEP, arg: kj }];
  if (kj === RAINBOW) return [{ i, fx: SWEEP, arg: ki }];
  const si = b.special[i]!;
  const sj = b.special[j]!;
  if (!fires(si) || !fires(sj)) return [];
  if (si === BURST && sj === BURST) return [{ i: j, fx: BIG, arg: 0 }, { i, fx: 0, arg: 0 }];
  if (si !== BURST && sj !== BURST) return [{ i: j, fx: ROW, arg: 0 }, { i: j, fx: COL, arg: 0 }, { i, fx: 0, arg: 0 }];
  return [{ i: j, fx: si, arg: 0 }, { i, fx: sj, arg: 0 }];
}

/**
 * What a clearing does: the matched pieces are picked (and the crates beside them break), each special among them is
 * set off and picks what it reaches (other specials too, in a chain; crates in its way break), and a big match leaves
 * a special behind, at the swapped cell when it is part of the match. `a`, `c`: the swap's two cells, or -1.
 */
export function resolve(b: Board, groups: Group[], level: number, a = -1, c = -1, seeds: readonly Seed[] = []): Plan {
  const n = b.kind.length;
  const plan: Plan = { groups, clear: new Array<number>(n).fill(0), spawns: [], blasts: [], crates: [], count: 0, picked: [0, 0, 0, 0, 0, 0], leaves: 0, gold: 0 };
  const queue: number[] = [];
  const hit = (j: number) => {
    const k = b.kind[j]!;
    if (k === CRATE) { if (!plan.crates.includes(j)) plan.crates.push(j); return; }
    if (k < 0 || plan.clear[j]) return;
    plan.clear[j] = 1;
    if (k === RAINBOW || fires(b.special[j]!)) queue.push(j);
  };
  const fire = (i: number, fx: number, arg: number) => {
    if (!fx) return;
    plan.blasts.push({ i, fx });
    const x = i % b.w;
    const y = Math.floor(i / b.w);
    if (fx === ROW) for (let cx = 0; cx < b.w; cx++) hit(y * b.w + cx);
    else if (fx === COL) for (let cy = 0; cy < b.h; cy++) hit(cy * b.w + x);
    else if (fx === BURST || fx === BIG) {
      const r = fx === BIG ? 2 : 1;
      for (let cy = Math.max(0, y - r); cy <= Math.min(b.h - 1, y + r); cy++) {
        for (let cx = Math.max(0, x - r); cx <= Math.min(b.w - 1, x + r); cx++) hit(cy * b.w + cx);
      }
    } else for (let j = 0; j < n; j++) if (arg < 0 ? movable(b.kind[j]!) : b.kind[j] === arg) hit(j);
  };
  for (const s of seeds) if (movable(b.kind[s.i]!)) plan.clear[s.i] = 1;
  for (const s of seeds) fire(s.i, s.fx, s.arg);
  for (const g of groups) {
    for (const cell of g.cells) {
      hit(cell);
      const x = cell % b.w;
      if (x > 0 && b.kind[cell - 1] === CRATE) hit(cell - 1);
      if (x < b.w - 1 && b.kind[cell + 1] === CRATE) hit(cell + 1);
      if (cell >= b.w && b.kind[cell - b.w] === CRATE) hit(cell - b.w);
      if (cell + b.w < n && b.kind[cell + b.w] === CRATE) hit(cell + b.w);
    }
    const special = specialOf(g, level);
    if (special) {
      const at = g.cells.includes(a) ? a : g.cells.includes(c) ? c : g.cross >= 0 ? g.cross : g.cells[g.cells.length >> 1]!;
      plan.spawns.push(special === RAINBOW ? { i: at, kind: RAINBOW, special: 0 } : { i: at, kind: g.kind, special });
    }
  }
  while (queue.length) {
    const i = queue.shift()!;
    if (b.kind[i] === RAINBOW) fire(i, SWEEP, commonest(b, plan.clear));
    else fire(i, b.special[i]!, 0);
  }
  for (let i = 0; i < n; i++) {
    if (!plan.clear[i]) continue;
    plan.count++;
    if (isFruit(b.kind[i]!)) plan.picked[b.kind[i]!]!++;
    if (b.leaf[i]) plan.leaves++;
    if (b.special[i] === GOLD) plan.gold++;
  }
  return plan;
}

/** Takes the picked pieces, the leaves under them and the broken crates out, and puts the new specials in. */
export function applyPlan(b: Board, plan: Plan): void {
  for (let i = 0; i < plan.clear.length; i++) {
    if (!plan.clear[i]) continue;
    b.kind[i] = EMPTY;
    b.special[i] = 0;
    b.leaf[i] = 0;
  }
  for (const j of plan.crates) b.kind[j] = EMPTY;
  for (const s of plan.spawns) { b.kind[s.i] = s.kind; b.special[s.i] = s.special; }
}

/**
 * Lets every piece fall as far as it can: straight down its column, past the holes, on to the piece or the crate under
 * it. `drop` takes how many rows each piece fell (for the picture). A crate holds what is above it.
 */
export function applyGravity(b: Board, drop: number[]): void {
  drop.fill(0);
  for (let x = 0; x < b.w; x++) {
    // the lowest free cell of the stretch being packed (-1: none yet)
    let free = -1;
    for (let y = b.h - 1; y >= 0; y--) {
      const i = y * b.w + x;
      const k = b.kind[i]!;
      if (k === CRATE) free = -1;
      else if (k === EMPTY) { if (free < 0) free = y; }
      else if (k !== HOLE && free >= 0) {
        const to = free * b.w + x;
        b.kind[to] = k;
        b.special[to] = b.special[i]!;
        b.kind[i] = EMPTY;
        b.special[i] = 0;
        drop[to] = free - y;
        for (free--; free > y && b.kind[free * b.w + x] === HOLE; free--);
      }
    }
  }
}

/** New pieces drop into the empty cells open to the top, from the seeded generator: any of the first `kinds` kinds. */
export function refill(b: Board, rng: HasRng, kinds: number, drop: number[]): void {
  for (let x = 0; x < b.w; x++) {
    let low = -1;
    for (let y = 0; y < b.h; y++) {
      const k = b.kind[y * b.w + x]!;
      if (k === EMPTY) low = y;
      else if (k !== HOLE) break;
    }
    for (let y = 0; y <= low; y++) {
      const i = y * b.w + x;
      if (b.kind[i] !== EMPTY) continue;
      b.kind[i] = randInt(rng, kinds);
      b.special[i] = 0;
      drop[i] = low + 1;
    }
  }
}

/** Whether swapping two neighbours is a move: it makes a match, or it sets a special off (see `seedsFor`). `far`: any two pieces (the ladder). */
export function canSwap(b: Board, i: number, j: number, far = false): boolean {
  if (i === j || (!far && !adjacent(b, i, j))) return false;
  const ki = b.kind[i]!;
  const kj = b.kind[j]!;
  if (!movable(ki) || !movable(kj)) return false;
  if (ki === RAINBOW || kj === RAINBOW || (fires(b.special[i]!) && fires(b.special[j]!))) return true;
  if (ki === kj) return false;
  swapCells(b, i, j);
  const ok = matchAt(b, i) || matchAt(b, j);
  swapCells(b, i, j);
  return ok;
}

/** Every legal move, as pairs of cells one after the other (a, b, a, b, …). */
export function findMoves(b: Board, first = false): number[] {
  const out: number[] = [];
  for (let i = 0; i < b.kind.length; i++) {
    if (!movable(b.kind[i]!)) continue;
    if (i % b.w < b.w - 1 && canSwap(b, i, i + 1)) { out.push(i, i + 1); if (first) return out; }
    if (i + b.w < b.kind.length && canSwap(b, i, i + b.w)) { out.push(i, i + b.w); if (first) return out; }
  }
  return out;
}
export const hasMove = (b: Board): boolean => findMoves(b, true).length > 0;

/**
 * Deals a kind into every empty cell, none of them making a line of three; then makes sure the crate holds no match
 * and at least one move. The kinds already there (a level's own) stay.
 */
export function deal(b: Board, rng: HasRng, kinds: number): void {
  const base = b.kind.slice();
  for (let attempt = 0; attempt < 200; attempt++) {
    for (let i = 0; i < base.length; i++) b.kind[i] = base[i]!;
    for (let i = 0; i < base.length; i++) {
      if (base[i] !== EMPTY) continue;
      for (let roll = 0; roll < 12; roll++) {
        b.kind[i] = randInt(rng, kinds);
        if (!matchAt(b, i)) break;
      }
    }
    if (!findGroups(b).length && hasMove(b)) return;
  }
}

/** Mixes the pieces among their cells until no match stands and a move can be made (when no move was left). */
export function shuffle(b: Board, rng: HasRng, kinds: number): void {
  const cells: number[] = [];
  for (let i = 0; i < b.kind.length; i++) if (movable(b.kind[i]!)) cells.push(i);
  for (let attempt = 0; attempt < 80; attempt++) {
    for (let n = cells.length - 1; n > 0; n--) swapCells(b, cells[n]!, cells[randInt(rng, n + 1)]!);
    if (!findGroups(b).length && hasMove(b)) return;
  }
  // no arrangement of these pieces works: a fresh deal (the specials stay where they are)
  for (const i of cells) if (isFruit(b.kind[i]!)) b.kind[i] = EMPTY;
  deal(b, rng, kinds);
}

/* ---------------- how good a move is (the hint and the bot) ---------------- */

/** What the run still asks for: pieces of each kind, leaves, crates; in endless, moves back for the basket (big matches, chains). */
export interface Want { pick: readonly number[]; leaves: boolean; crates: boolean; basket: boolean }
export const NO_WANT: Want = { pick: [0, 0, 0, 0, 0, 0], leaves: false, crates: false, basket: false };

const scratch: number[] = [];

/**
 * A swap's worth, from what can be seen: it is played out on a copy (the matches, the specials, what falls and
 * matches again; what will drop in is not known and not guessed) and counted: what the goal asks for first, then the
 * points, with something for each special made.
 */
export function moveValue(b: Board, i: number, j: number, level: number, want: Want = NO_WANT): number {
  const c = copyBoard(b);
  const seeds = seedsFor(c, i, j);
  swapCells(c, i, j);
  const need = want.pick.slice();
  let value = 0;
  let groups = findGroups(c);
  for (let step = 1; step <= 12 && (groups.length || (step === 1 && seeds.length)); step++) {
    const plan = resolve(c, groups, level, step === 1 ? i : -1, step === 1 ? j : -1, step === 1 ? seeds : []);
    value += plan.count * 10 * Math.min(5, step) + plan.spawns.length * 90 + plan.gold * 250;
    for (let k = 0; k < 6; k++) {
      const got = Math.min(need[k]!, plan.picked[k]!);
      need[k]! -= got;
      value += got * 160;
    }
    if (want.leaves) value += plan.leaves * 320;
    if (want.crates) value += plan.crates.length * 320;
    if (want.basket) {
      if (step > 1 && !want.leaves) value += 200;
      for (const g of groups) if (g.cells.length >= 4) value += 200;
    }
    applyPlan(c, plan);
    scratch.length = c.kind.length;
    applyGravity(c, scratch);
    groups = findGroups(c);
  }
  return value;
}

/** The best swap a ladder can make: any two pieces that are no neighbours (null when none is a move). */
export function bestFar(b: Board, level: number, want: Want = NO_WANT): { a: number; b: number; value: number } | null {
  let best: { a: number; b: number; value: number } | null = null;
  for (let i = 0; i < b.kind.length; i++) {
    for (let j = i + 1; j < b.kind.length; j++) {
      if (adjacent(b, i, j) || !canSwap(b, i, j, true)) continue;
      const value = moveValue(b, i, j, level, want);
      if (!best || value > best.value) best = { a: i, b: j, value };
    }
  }
  return best;
}

/** The best legal move by `moveValue` (the first of the best), or null when there is none. */
export function bestMove(b: Board, level: number, want: Want = NO_WANT): { a: number; b: number } | null {
  const moves = findMoves(b);
  let best = -1;
  let at = -1;
  for (let m = 0; m < moves.length; m += 2) {
    const v = moveValue(b, moves[m]!, moves[m + 1]!, level, want);
    if (v > best) { best = v; at = m; }
  }
  return at < 0 ? null : { a: moves[at]!, b: moves[at + 1]! };
}
