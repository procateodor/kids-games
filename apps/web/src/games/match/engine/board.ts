import { randInt, type HasRng } from '../../kit/rng';
import { BEE, BEES, BIG, COL, CRATE, EMPTY, GOLD, HIVE, HOLE, JAR, ROW, SWEEP, type Board, type Group, type Plan, type Shot } from './types';

/**
 * The Orchard's rules as pure functions on a crate (D-188): what matches, what a match clears and leaves behind, how
 * the rest falls and what drops in, which swaps are legal, and how good a swap is. The game (game.ts) plays them out
 * over time; the tests and the bot call them directly.
 */

export const isFruit = (k: number): boolean => k >= 0 && k < HIVE;
/** A piece that can be swapped: a fruit, the hive or the bee. */
export const movable = (k: number): boolean => k >= 0 && k !== CRATE;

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
/** Whether four of one kind lie in a square with `i` as its top left cell. */
function squareFrom(b: Board, i: number): boolean {
  const k = b.kind[i]!;
  return isFruit(k) && i % b.w < b.w - 1 && i + b.w < b.kind.length && b.kind[i + 1] === k && b.kind[i + b.w] === k && b.kind[i + b.w + 1] === k;
}
/** The top left cells a square that `i` is part of may have: `i` itself, the one on its left, over it, and between. */
function inSquare(b: Board, i: number): boolean {
  const left = i % b.w > 0;
  return squareFrom(b, i) || (left && squareFrom(b, i - 1)) || (i >= b.w && (squareFrom(b, i - b.w) || (left && squareFrom(b, i - b.w - 1))));
}
export const matchAt = (b: Board, i: number): boolean => lineAt(b, i, true) >= 3 || lineAt(b, i, false) >= 3 || inSquare(b, i);

/** Every match in the crate: lines of three or more and squares of four, those of one kind that cross or share a cell joined into one. */
export function findGroups(b: Board): Group[] {
  const n = b.kind.length;
  const { w } = b;
  const groups: Group[] = [];
  const across = new Array<number>(n).fill(0);
  const down = new Array<number>(n).fill(0);
  const square = new Array<boolean>(n).fill(false);
  let any = false;
  for (let i = 0; i < n; i++) {
    if (!isFruit(b.kind[i]!)) continue;
    const a = lineAt(b, i, true);
    const d = lineAt(b, i, false);
    if (a >= 3) { across[i] = a; any = true; }
    if (d >= 3) { down[i] = d; any = true; }
    if (squareFrom(b, i)) { square[i] = true; any = true; }
  }
  if (!any) return groups;
  const seen = new Array<boolean>(n).fill(false);
  const stack: number[] = [];
  const visit = (j: number) => { if (!seen[j]) { seen[j] = true; stack.push(j); } };
  for (let i = 0; i < n; i++) {
    if (seen[i] || !(across[i] || down[i] || square[i])) continue;
    const g: Group = { kind: b.kind[i]!, cells: [], len: 0, horiz: true, cross: -1, arms: 0, square: false };
    const same = (j: number, line: number[]) => { if (line[j] && b.kind[j] === g.kind) visit(j); };
    visit(i);
    while (stack.length) {
      const c = stack.pop()!;
      const x = c % w;
      g.cells.push(c);
      if (across[c]! > g.len) { g.len = across[c]!; g.horiz = true; }
      if (down[c]! > g.len) { g.len = down[c]!; g.horiz = false; }
      if (across[c] && down[c]) {
        const arms = +(x > 0 && b.kind[c - 1] === g.kind) + +(x < w - 1 && b.kind[c + 1] === g.kind) + +(b.kind[c - w] === g.kind) + +(b.kind[c + w] === g.kind);
        if (arms > g.arms) { g.arms = arms; g.cross = c; }
      }
      if (across[c]) { if (x > 0) same(c - 1, across); if (x < w - 1) same(c + 1, across); }
      if (down[c]) { if (c >= w) same(c - w, down); if (c + w < n) same(c + w, down); }
      // the squares it is part of, by their top left cells
      for (const q of [c, x > 0 ? c - 1 : -1, c - w, x > 0 ? c - w - 1 : -1]) {
        if (q < 0 || !square[q] || b.kind[q] !== g.kind) continue;
        g.square = true;
        visit(q); visit(q + 1); visit(q + w); visit(q + w + 1);
      }
    }
    g.cells.sort((p, q) => p - q);
    groups.push(g);
  }
  return groups;
}

/** Every helper there is; and harvest day, when even three in a line call one. */
export const EVERY = 5;
export const FEAST_LEVEL = 6;
/**
 * What a match becomes: five in a line the HIVE, a cross (lines that go four ways from where they meet) the big jar, an L
 * or a T a JAR, four in a line a runner (ROW or COL, as the line lay), four in a square the BEE. `level`: the kinds known,
 * one more with each lesson (1 the hedgehog, 2 the bee, 3 the squirrel, 4 the jars, 5 the hive). Four in a line always call
 * somebody, the hedgehog where the squirrel is not known yet, and five the best of those known; what else calls a helper
 * not known yet is only picked. On harvest day three in a line leave what four do, four what an L does.
 */
export function specialOf(g: Group, level: number): number {
  if (level <= 0) return 0;
  const line = g.horiz ? ROW : COL;
  const jar = g.arms >= 4 ? BIG : JAR;
  if (level >= FEAST_LEVEL) return g.len >= 5 ? HIVE : g.cross >= 0 ? BIG : g.len >= 4 ? JAR : g.square ? BEE : line;
  if (g.len >= 5 && level >= 4) return level >= EVERY ? HIVE : BIG;
  if (g.cross >= 0 && level >= 4) return jar;
  if (g.len >= 4) return level >= 3 ? line : ROW;
  return g.square && level >= 2 ? BEE : 0;
}

/** A helper on a fruit: something that does a thing by itself when set off (the golden fruit does not). */
const fires = (special: number): boolean => special > 0 && special !== GOLD;
/** Whether a helper stands at `i`, and which: ROW, COL, JAR, BIG, HIVE or BEE (0: none). */
export function helperAt(b: Board, i: number): number {
  const k = b.kind[i]!;
  return k === HIVE || k === BEE ? k : fires(b.special[i]!) ? b.special[i]! : 0;
}

/* ---------------- what the helpers do ---------------- */

/** How far a jar's splash reaches, in cells from its middle to a cell's: a jar the 3 × 3, a big one the 5 × 5 but its corners; two jars the 5 × 5, and on to nearly the whole crate. */
export const REACH = [0, 1.5, 2.3, 2.9, 3.2, 4.3] as const;
/** The steps it all takes: a helper gathers itself (two of them longer, as they run into each other), then runs a cell in so many, a splash grows a cell in so many, a bee flies from call to call. */
export const PACE = { gather: 6, pair: 13, fuse: 5, run: 3.4, splash: 3, fly: 7, turn: 10, most: 60 } as const;
/** How many things a bee calls at, and how many bees two of them (or one and a hive) bring. */
export const BEE_CALLS = 3;
export const TWO_BEES = 3;
export const SWARM = 8;
/** How many fruit a hive's bees make helpers where it meets one: hedgehogs in as many rows, squirrels in as many columns, jars as far apart as may be (of the big ones three: more would be the whole crate). */
export const ARMY = 4;
export const BIG_ARMY = 3;

const shot = (i: number, fx: number, size = 0, arg = -1, turn = 0): Shot => ({ i, fx, arg, size, turn });
/** What the helper `h` does by itself at `i` (the hive picks its kind when it goes: `arg` -2). `kind`: its fruit, where that is not the cell's. */
export const shotOf = (h: number, i: number, kind = -1): Shot =>
  h === HIVE ? shot(i, SWEEP, 0, -2) : h === BEE ? shot(i, BEES, 1) : h === JAR || h === BIG ? shot(i, JAR, h === BIG ? 2 : 1, kind) : shot(i, h, 0, kind);

const isJar = (h: number): boolean => h === JAR || h === BIG;
/**
 * What a swap of `i` and `j` sets off, at the pieces' places after it. A hive or a bee goes off with whatever it is
 * swapped with. Two helpers do one thing greater than both: two runners a row and a column; a runner with a jar three
 * lines (five with a big one); two jars one splash that reaches further; a bee carries a runner or a jar to where it does
 * most, and two bees bring a third; a hive picks every fruit of the kind and makes four of them such helpers, sends a swarm
 * with a bee, and two hives take everything.
 */
export function shotsFor(b: Board, i: number, j: number): Shot[] {
  if (!movable(b.kind[i]!) || !movable(b.kind[j]!)) return [];
  // (`one` comes to lie at `j`, where it is all set off; `two` at `i`)
  const one = helperAt(b, i);
  const two = helperAt(b, j);
  const gone = shot(i, 0);
  if (one === HIVE && two === HIVE) return [shot(j, SWEEP, 0, -1), gone];
  if (one === HIVE || two === HIVE) {
    const other = one === HIVE ? two : one;
    if (other === BEE) return [shot(j, BEES, SWARM), gone];
    const at = one === HIVE ? j : i;
    return other ? [shot(j, SWEEP, other === BIG ? BIG_ARMY : ARMY, b.kind[one === HIVE ? j : i]!, other), gone] : [shot(at, SWEEP, 0, b.kind[one === HIVE ? j : i]!)];
  }
  if (one === BEE && two === BEE) return [shot(j, BEES, TWO_BEES), gone];
  if (one === BEE || two === BEE) {
    const other = one === BEE ? two : one;
    return other ? [shot(j, BEES, 1, b.kind[one === BEE ? j : i]!, other), gone] : [shot(one === BEE ? j : i, BEES, 1)];
  }
  if (!one || !two) return [];
  if (isJar(one) && isJar(two)) return [shot(j, JAR, 3 + +(one === BIG) + +(two === BIG)), gone];
  if (isJar(one) || isJar(two)) return [shot(j, isJar(one) ? two : one, one === BIG || two === BIG ? 2 : 1), gone];
  return [shot(j, ROW), shot(j, COL), gone];
}

/** The cells a runner or a splash takes from its middle, each with the steps until it is there. */
function reached(b: Board, s: Shot, take: (j: number, after: number) => void): void {
  const x = s.i % b.w;
  const y = Math.floor(s.i / b.w);
  if (s.fx === JAR) {
    const r = REACH[s.size]!;
    const far = Math.floor(r);
    for (let cy = Math.max(0, y - far); cy <= Math.min(b.h - 1, y + far); cy++) {
      for (let cx = Math.max(0, x - far); cx <= Math.min(b.w - 1, x + far); cx++) {
        const d = Math.hypot(cx - x, cy - y);
        if (d <= r) take(cy * b.w + cx, Math.round(d * PACE.splash));
      }
    }
    return;
  }
  const row = s.fx === ROW;
  const [mid, along, wide, long] = row ? [y, x, b.h, b.w] : [x, y, b.w, b.h];
  for (let line = Math.max(0, mid - s.size); line <= Math.min(wide - 1, mid + s.size); line++) {
    for (let c = 0; c < long; c++) take(row ? line * b.w + c : c * b.w + line, Math.round(Math.abs(c - along) * PACE.run) + Math.abs(line - mid));
  }
}

/**
 * What a clearing does and when: the matched pieces are picked (and the crates beside them break), each helper among them
 * goes off a moment later and picks what it reaches, the nearer the sooner (other helpers too, which go off in their
 * turn; crates in its way break), and a big match leaves a helper behind, at the swapped cell when it is part of the
 * match. `a`, `c`: the swap's two cells, or -1. `want`: what the bees look for.
 */
export function resolve(b: Board, groups: Group[], level: number, a = -1, c = -1, shots: readonly Shot[] = [], want: Want = NO_WANT): Plan {
  const n = b.kind.length;
  const plan: Plan = {
    groups, clear: new Array<number>(n).fill(0), at: new Array<number>(n).fill(0), len: 0, rate: 1, turned: [], spawns: [], blasts: [], crates: [],
    count: 0, picked: [0, 0, 0, 0, 0, 0], leaves: 0, gold: 0,
  };
  const { clear, at } = plan;
  /** What is still to go off, with its step; a helper waits here by its cell, to go sooner if something nearer reaches it. */
  const waiting: Array<{ t: number; own: boolean; shot: Shot }> = [];
  /** The helpers fruit have been made by a hive (over the crate's own). */
  let turned: number[] | null = null;
  const hit = (j: number, t: number) => {
    const k = b.kind[j]!;
    if (k === CRATE) { if (!plan.crates.includes(j)) { plan.crates.push(j); at[j] = t; } else if (t < at[j]!) at[j] = t; return; }
    if (k < 0) return;
    const h = turned?.[j] || helperAt(b, j);
    if (clear[j]) {
      const q = h ? waiting.find((p) => p.own && p.shot.i === j) : undefined;
      if (q && t + PACE.fuse < q.t) q.t = at[j] = t + PACE.fuse;
      else if (!h && t < at[j]!) at[j] = t;
      return;
    }
    clear[j] = 1;
    at[j] = h ? t + PACE.fuse : t;
    if (h) waiting.push({ t: t + PACE.fuse, own: true, shot: shotOf(h, j) });
  };
  const first = shots.some((s) => !s.fx) ? PACE.pair : PACE.gather;
  for (const s of shots) if (movable(b.kind[s.i]!)) { clear[s.i] = 1; at[s.i] = first; waiting.push({ t: first, own: false, shot: s }); }
  for (const g of groups) {
    const special = specialOf(g, level);
    const spot = g.cells.includes(a) ? a : g.cells.includes(c) ? c : g.cross >= 0 ? g.cross : g.cells[g.cells.length >> 1]!;
    if (special) plan.spawns.push(special === HIVE || special === BEE ? { i: spot, kind: special, special: 0 } : { i: spot, kind: g.kind, special });
    for (const cell of g.cells) {
      const x = cell % b.w;
      const t = Math.min(5, Math.abs(x - (spot % b.w)) + Math.abs(Math.floor(cell / b.w) - Math.floor(spot / b.w)));
      hit(cell, t);
      if (x > 0 && b.kind[cell - 1] === CRATE) hit(cell - 1, t);
      if (x < b.w - 1 && b.kind[cell + 1] === CRATE) hit(cell + 1, t);
      if (cell >= b.w && b.kind[cell - b.w] === CRATE) hit(cell - b.w, t);
      if (cell + b.w < n && b.kind[cell + b.w] === CRATE) hit(cell + b.w, t);
    }
  }
  while (waiting.length) {
    let next = 0;
    for (let q = 1; q < waiting.length; q++) if (waiting[q]!.t < waiting[next]!.t) next = q;
    const { t, shot: s } = waiting.splice(next, 1)[0]!;
    if (!s.fx) continue;
    const blast = { ...s, at: t, to: [] as number[][] };
    plan.blasts.push(blast);
    if (s.fx === SWEEP) {
      if (s.arg === -2) blast.arg = wanted(b, clear, want);
      const x = s.i % b.w;
      const y = Math.floor(s.i / b.w);
      const far = (j: number) => Math.hypot((j % b.w) - x, Math.floor(j / b.w) - y);
      const all: number[] = [];
      for (let j = 0; j < n; j++) if (!clear[j] && (blast.arg < 0 ? movable(b.kind[j]!) || b.kind[j] === CRATE : b.kind[j] === blast.arg)) all.push(j);
      all.sort((p, q) => far(p) - far(q));
      blast.to = all.map((j) => [j]);
      if (!s.turn) {
        // a bee to each, the nearest first
        const gap = Math.min(3, 26 / Math.max(1, all.length));
        all.forEach((j, q) => hit(j, t + PACE.fly + Math.round(q * gap)));
        continue;
      }
      // a bee to each, and some bring a helper; when those have come they go off one after another, and the rest are picked meanwhile
      turned ??= new Array<number>(n).fill(0);
      const army = scattered(b, all, s);
      all.sort((p, q) => +army.includes(q) - +army.includes(p));
      blast.to = all.map((j) => [j]);
      const go = t + PACE.fly + PACE.turn + PACE.gather;
      all.forEach((j, q) => {
        if (!army.includes(j)) { hit(j, go + Math.round((q * 12) / all.length)); return; }
        turned![j] = s.turn;
        plan.turned.push({ i: j, special: s.turn, at: t + PACE.fly + Math.round((q * PACE.turn) / army.length) });
        clear[j] = 1;
        at[j] = go + q * 4;
        waiting.push({ t: at[j]!, own: true, shot: shotOf(s.turn, j) });
      });
      continue;
    }
    if (s.fx === BEES) {
      let start = t;
      let gone: readonly number[] = clear;
      if (s.turn) {
        // it carries the other to where that does most, and lets it go there
        const to = bestPlace(b, clear, s.turn, want, s.i);
        start += PACE.fly + 4;
        blast.to.push([to]);
        const own = shotOf(s.turn, to, s.arg);
        waiting.push({ t: start, own: false, shot: own });
        // (what that will take the bee need not call at)
        const after = clear.slice();
        reached(b, own, (j) => { after[j] = 1; });
        gone = after;
      }
      const calls = callsOf(b, gone, want, s.size * BEE_CALLS, blast.to[0]?.[0] ?? s.i);
      for (let q = 0; q < s.size; q++) {
        const round = calls.filter((_, m) => m % s.size === q);
        if (q === 0 && s.turn) blast.to[0]!.push(...round); else blast.to.push(round);
        round.forEach((j, m) => hit(j, start + (m + 1) * PACE.fly));
      }
      continue;
    }
    reached(b, s, (j, after) => hit(j, t + after));
  }
  for (let i = 0; i < n; i++) if ((clear[i] || b.kind[i] === CRATE) && at[i]! > plan.len) plan.len = at[i]!;
  for (const x of plan.blasts) if (x.at > plan.len) plan.len = x.at;
  if (plan.len > PACE.most) {
    // the longest chain is still over in a second
    const k = plan.rate = PACE.most / plan.len;
    for (let i = 0; i < n; i++) at[i] = Math.round(at[i]! * k);
    for (const x of plan.blasts) x.at = Math.round(x.at * k);
    for (const x of plan.turned) x.at = Math.round(x.at * k);
    plan.len = PACE.most;
  }
  for (let i = 0; i < n; i++) {
    if (!clear[i]) continue;
    plan.count++;
    if (isFruit(b.kind[i]!)) plan.picked[b.kind[i]!]!++;
    if (b.leaf[i]) plan.leaves++;
    if (b.special[i] === GOLD) plan.gold++;
  }
  return plan;
}

/** Which of the cells `all` get the helper a hive brings: for the runners each in a line of its own, for the jars the one furthest from those that have one. */
function scattered(b: Board, all: readonly number[], s: Shot): number[] {
  const out: number[] = [];
  const line = (j: number) => (s.turn === ROW ? Math.floor(j / b.w) : j % b.w);
  while (out.length < s.size) {
    let best = -1;
    let top = 0.5;
    for (const j of all) {
      if (helperAt(b, j)) continue;
      let v = 99;
      for (const o of out) v = Math.min(v, s.turn === ROW || s.turn === COL ? Math.abs(line(j) - line(o)) : Math.hypot((j % b.w) - (o % b.w), Math.floor(j / b.w) - Math.floor(o / b.w)));
      if (v > top) { top = v; best = j; }
    }
    if (best < 0) break;
    out.push(best);
  }
  return out;
}

/** The kind a hive takes when nobody chose one: the one the goal asks most of that lies in the crate, else the commonest. */
function wanted(b: Board, clear: readonly number[], want: Want): number {
  const n = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < b.kind.length; i++) if (isFruit(b.kind[i]!) && !clear[i]) n[b.kind[i]!]!++;
  let best = 0;
  const worth = (k: number) => n[k]! + 20 * Math.min(n[k]!, Math.max(0, want.pick[k]!));
  for (let k = 1; k < 6; k++) if (worth(k) > worth(best)) best = k;
  return best;
}

/** Whether nothing that can be swapped lies beside a cell: no match gets there, only a helper. */
export function lonely(b: Board, j: number): boolean {
  const x = j % b.w;
  const free = (i: number): boolean => i >= 0 && i < b.kind.length && movable(b.kind[i]!);
  return !(free(j - b.w) || free(j + b.w) || (x > 0 && free(j - 1)) || (x < b.w - 1 && free(j + 1)));
}
/** How much a bee likes to call at a cell not yet picked: what the goal asks for first, and of that what no match gets to; a helper is left for the child. */
function liking(b: Board, clear: readonly number[], want: Want, need: readonly number[], j: number): number {
  const k = b.kind[j]!;
  if (clear[j] || k === HOLE || k === EMPTY) return -1;
  if (helperAt(b, j)) return 0;
  const goal = k === CRATE ? (want.crates ? 95 : 0) : (b.leaf[j] && want.leaves ? 90 : 0) + (isFruit(k) && need[k]! > 0 ? 80 : 0);
  return (k === CRATE ? 3 : 5) + goal + (goal && lonely(b, j) ? 250 : 0) + (b.special[j] === GOLD ? 60 : 0);
}
/** What of the goal is still to be picked once all that is on its way has been. */
function needAfter(b: Board, clear: readonly number[], want: Want): number[] {
  const need = want.pick.slice();
  for (let i = 0; i < clear.length; i++) if (clear[i] && isFruit(b.kind[i]!)) need[b.kind[i]!]!--;
  return need;
}
/** The cells the bees call at, `n` of them, each as near as may be to the one before: what the goal asks for, else fruit here and there. */
function callsOf(b: Board, clear: readonly number[], want: Want, n: number, from: number): number[] {
  const need = needAfter(b, clear, want);
  const taken = clear.slice();
  const out: number[] = [];
  let last = from;
  for (let q = 0; q < n; q++) {
    let best = -1;
    let top = 0;
    for (let j = 0; j < taken.length; j++) {
      const like = liking(b, taken, want, need, j);
      if (like <= 0) continue;
      const far = Math.abs((j % b.w) - (last % b.w)) + Math.abs(Math.floor(j / b.w) - Math.floor(last / b.w));
      const v = like + 2 - far * 0.2 - (far < 2 ? 1 : 0);
      if (v > top) { top = v; best = j; }
    }
    if (best < 0) break;
    taken[best] = 1;
    if (isFruit(b.kind[best]!)) need[b.kind[best]!]!--;
    out.push(best);
    last = best;
  }
  return out;
}
/** Where a helper brought by a bee does most for the goal (the nearest to the crate's middle of the best). */
function bestPlace(b: Board, clear: readonly number[], h: number, want: Want, not: number): number {
  const need = needAfter(b, clear, want);
  let best = not;
  let top = -1;
  for (let j = 0; j < b.kind.length; j++) {
    if (!movable(b.kind[j]!) || clear[j]) continue;
    let v = 0;
    reached(b, shotOf(h, j), (c) => { v += Math.max(0, liking(b, clear, want, need, c)); });
    v -= Math.hypot((j % b.w) - (b.w - 1) / 2, Math.floor(j / b.w) - (b.h - 1) / 2);
    if (v > top) { top = v; best = j; }
  }
  return best;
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

/** Whether swapping two neighbours is a move: it makes a match, or it sets a helper off (see `shotsFor`). `far`: any two pieces (the ladder). */
export function canSwap(b: Board, i: number, j: number, far = false): boolean {
  if (i === j || (!far && !adjacent(b, i, j))) return false;
  const ki = b.kind[i]!;
  const kj = b.kind[j]!;
  if (!movable(ki) || !movable(kj)) return false;
  if (ki >= HIVE || kj >= HIVE || (fires(b.special[i]!) && fires(b.special[j]!))) return true;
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

/** What the run still asks for: pieces of each kind, leaves, crates, helpers set off; in endless, moves back for the basket (big matches, chains). */
export interface Want { pick: readonly number[]; leaves: boolean; crates: boolean; basket: boolean; help?: boolean }
export const NO_WANT: Want = { pick: [0, 0, 0, 0, 0, 0], leaves: false, crates: false, basket: false };

/** What a helper standing in the crate is worth: a move that makes one gains it, one that sets it off by hand spends it. */
const WORTH: Record<number, number> = { [ROW]: 90, [COL]: 90, [JAR]: 130, [BIG]: 200, [HIVE]: 260, [BEE]: 60 };
const scratch: number[] = [];

/**
 * A swap's worth, from what can be seen: it is played out on a copy (the matches, the helpers, what falls and
 * matches again; what will drop in is not known and not guessed) and counted: what the goal asks for first, then the
 * points, with something for each helper made. The same cell twice: the helper there is set off.
 */
export function moveValue(b: Board, i: number, j: number, level: number, want: Want = NO_WANT): number {
  const c = copyBoard(b);
  const alone = i === j;
  const shots = alone ? [shotOf(helperAt(c, i), i)] : shotsFor(c, i, j);
  const need = { ...want, pick: want.pick.slice() };
  let value = alone ? -(WORTH[helperAt(c, i)] ?? 0) : 0;
  if (!alone) swapCells(c, i, j);
  let groups = findGroups(c);
  for (let step = 1; step <= 12 && (groups.length || (step === 1 && shots.length)); step++) {
    const plan = resolve(c, groups, level, step === 1 ? i : -1, step === 1 ? j : -1, step === 1 ? shots : [], need);
    value += plan.count * 10 * Math.min(5, step) + plan.gold * 250;
    for (const s of plan.spawns) value += (WORTH[s.kind] ?? WORTH[s.special] ?? 0) * (want.help ? 2 : 1);
    if (want.help) value += plan.blasts.length * 400;
    for (let k = 0; k < 6; k++) {
      const got = Math.min(need.pick[k]!, plan.picked[k]!);
      need.pick[k]! -= got;
      value += got * 160;
    }
    if (want.leaves) value += plan.leaves * 320;
    if (want.crates) value += plan.crates.length * 320;
    if (want.basket) {
      if (step > 1 && !want.leaves) value += 200;
      for (const g of groups) if (isBig(g)) value += 200;
    }
    applyPlan(c, plan);
    scratch.length = c.kind.length;
    applyGravity(c, scratch);
    groups = findGroups(c);
  }
  return value;
}
/** A match that gives a move back in endless: four in a line or more, or lines that cross. */
export const isBig = (g: Group): boolean => g.len >= 4 || g.cross >= 0;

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

/** The best legal move by `moveValue` (the first of the best), or null when there is none: a swap, or a helper set off where it stands (its cell twice). */
export function bestMove(b: Board, level: number, want: Want = NO_WANT): { a: number; b: number } | null {
  const moves = findMoves(b);
  for (let i = 0; i < b.kind.length; i++) if (helperAt(b, i)) moves.push(i, i);
  let best = -Infinity;
  let at = -1;
  for (let m = 0; m < moves.length; m += 2) {
    const v = moveValue(b, moves[m]!, moves[m + 1]!, level, want);
    if (v > best) { best = v; at = m; }
  }
  return at < 0 ? null : { a: moves[at]!, b: moves[at + 1]! };
}
