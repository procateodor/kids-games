import { CHAIN_GAP, PLANT_POINTS, SWEEP_POINTS, WATER_POINTS, bloomed, drunk, pickPoints, sunNeeds } from './game';
import { FULL, N, bits, fits, fullBeds, pick, put, sow, taken } from './plot';
import { CAN, shapeAt } from './shapes';
import { WEED, type GameState, type Shape } from './types';

/**
 * A gardener for the tests and the dev-tools' autopilot (D-164). It plays with what a child has: the three patches in
 * the tray, each set down whole on free ground. For every order of the patches it tries the places each could go,
 * keeps the most promising few at each step and looks at the plot they leave: the points earned on the way (picks,
 * several beds at once, the chain) and how open the ground is afterwards (free cells, few ragged edges, no cell shut in
 * on every side, room left for a large patch). On a level it leans towards the level's goal: the weeds' beds, the
 * number of beds. It does not know what the next deal holds.
 */

export interface Move { slot: number; x: number; y: number }

/** How many of a step's placements are looked into further: of the first patch, then of the second. */
const KEEP = [20, 10] as const;

/** What the plot left behind is worth, in points of the score. */
const W = {
  /** Every cell still taken. */
  taken: 3,
  /** Every edge between taken and free ground (the plot's border counts as taken): ragged ground fits little. */
  edge: 2.5,
  /** A free cell shut in on all four sides (only a single seedling fits it), and one shut in on three. */
  lone: 16,
  tight: 5,
  /** Room for the nine-cell block, and for a line of five lying or standing. */
  block: 30,
  line: 12,
  /** A patch of the tray that could not be planted at all. */
  stuck: 1e6,
  /** On a level that counts beds: every bed, over its points. */
  bed: 60,
  /** On a level that pulls weeds: every weed still standing, and every cell still free in the fuller of its row and its column. */
  weed: 300,
  weedNeed: 30,
  gainByWeeds: [0.5, 0.08],
  /** The goal reached: before anything else, and the sooner the better. */
  done: 1e5,
  sooner: 2000,
  /** The bed through the dewdrop, which brings the watering can. */
  dew: 90,
  /** A sunflower standing (a second one is worth less, a third nothing), and each place planted in its two beds: it turns when one of them is full. */
  sun: 12,
  sunBed: 1,
} as const;

/** A plot the search has reached: its ground, its weeds, the chain, and what was earned on the way. */
interface Node {
  rows: number[];
  suns: readonly number[];
  weeds: number[];
  chain: number;
  idle: number;
  gain: number;
  beds: number;
  /** The longest the chain has been, the run's own best included. */
  maxChain: number;
  /** Patches planted on the way. */
  depth: number;
  /** The dewdrop still lies there. */
  dew: boolean;
  /** The level's goal is met here: the run would end, so nothing is planted after it. */
  done: boolean;
  /** The first move of the way here. */
  first: Move | null;
  /** The way here, when the whole plan is wanted. */
  path: Move[];
  /** The tray's slots planted on the way (bits). */
  used: number;
  value: number;
}

/** How open the ground is: higher is better (see `W`). */
export function openness(rows: readonly number[]): number {
  let edges = 0;
  let lone = 0;
  let tight = 0;
  let block = false;
  let lineH = false;
  for (let y = 0; y < N; y++) {
    const r = rows[y]!;
    const up = y > 0 ? rows[y - 1]! : FULL;
    const down = y < N - 1 ? rows[y + 1]! : FULL;
    // along the row, with the border on both ends
    const ext = 1 | (r << 1) | (1 << (N + 1));
    edges += bits((ext ^ (ext >> 1)) & ((1 << (N + 1)) - 1));
    // to the row above (the top border for the first), and the bottom border under the last
    edges += bits((r ^ up) & FULL);
    if (y === N - 1) edges += bits(~r & FULL);
    const free = ~r & FULL;
    const left = ((r << 1) | 1) & FULL;
    const right = (r >> 1) | (1 << (N - 1));
    const all = free & left & right & up & down;
    const three = free & ((left & right & up) | (left & right & down) | (left & up & down) | (right & up & down));
    lone += bits(all);
    tight += bits(three & ~all);
    if (!lineH && free & (free >> 1) & (free >> 2) & (free >> 3) & (free >> 4)) lineH = true;
    if (!block && y + 2 < N) {
      const e = ~(r | rows[y + 1]! | rows[y + 2]!) & FULL;
      if (e & (e >> 1) & (e >> 2)) block = true;
    }
  }
  let lineV = false;
  for (let y = 0; y + 4 < N && !lineV; y++) if (~(rows[y]! | rows[y + 1]! | rows[y + 2]! | rows[y + 3]! | rows[y + 4]!) & FULL) lineV = true;
  return -taken(rows) * W.taken - edges * W.edge - lone * W.lone - tight * W.tight + (block ? W.block : 0) + (lineH ? W.line : 0) + (lineV ? W.line : 0);
}

/** Whether the level's goal would be met at `n`. */
function reached(s: GameState, n: Node): boolean {
  const goal = s.cfg.goal;
  if (!goal) return false;
  switch (goal.kind) {
    case 'beds': return s.beds + n.beds >= goal.count;
    case 'score': return s.score + n.gain >= goal.score;
    case 'weeds': return s.weedsAtStart > 0 && n.weeds.every((w) => w === 0);
  }
}

/**
 * Whether ending the level at `n` would earn all three stars, or is as good as it will get: the third star's measure
 * (the score, or the chain) is met, or the patches the second star allows are nearly used up. The bot plays for the
 * stars as a child can: it does not pick the last bed while there are points still to be made cheaply.
 */
function ripe(s: GameState, n: Node): boolean {
  const par = s.cfg.par;
  const planted = s.placed + n.depth;
  if (planted >= par.patches - 2) return true;
  if (s.cfg.budget && planted >= s.cfg.budget - 3) return true;
  if (par.chain !== undefined) return n.maxChain >= par.chain;
  return s.score + n.gain >= (par.score ?? 0);
}

/** What the sunflowers on a plot are worth where they stand. */
function standing(rows: readonly number[], suns: readonly number[]): number {
  let v = 0;
  let k = 1;
  for (let y = 0; y < N; y++) for (let f = suns[y]!; f && k > 0; f &= f - 1, k -= 0.5) {
    const x = 31 - Math.clz32(f & -f);
    let down = 0;
    for (let r = 0; r < N; r++) down += (rows[r]! >> x) & 1;
    v += k * (W.sun + W.sunBed * Math.max(bits(rows[y]!), down));
  }
  return v;
}

/** What a reached plot is worth: the points on the way, the ground's openness and the level's goal. */
function worth(s: GameState, n: Node): number {
  const goal = s.cfg.goal;
  // where weeds are the goal the points come second: a pick far from the weeds is a patch spent. They count for
  // something until the third star's score is in the bag, and for next to nothing after it
  const byWeeds = goal?.kind === 'weeds' ? (s.score + n.gain >= (s.cfg.par.score ?? 0) ? W.gainByWeeds[1] : W.gainByWeeds[0]) : 1;
  let v = n.gain * byWeeds + openness(n.rows);
  if (s.dew >= 0 && !n.dew) v += W.dew;
  if (n.done) return ripe(s, n) ? W.done - n.depth * W.sooner + n.gain : -W.done;
  if (goal?.kind === 'beds') v += n.beds * W.bed;
  if (goal?.kind === 'weeds') {
    for (let y = 0; y < N; y++) {
      const w = n.weeds[y]!;
      if (!w) continue;
      const rowFree = N - bits(n.rows[y]!);
      for (let x = 0; x < N; x++) {
        if (!(w & (1 << x))) continue;
        let colFree = 0;
        for (let r = 0; r < N; r++) if (!(n.rows[r]! & (1 << x))) colFree++;
        v -= W.weed + Math.min(rowFree, colFree) * W.weedNeed;
      }
    }
  }
  v += standing(n.rows, n.suns);
  // a chain that is still alive is worth keeping alive
  if (n.chain > 0) v += (CHAIN_GAP - n.idle) * 8;
  return v;
}

/** The plot after `shape` is planted on (`x`, `y`) from `from`, with what the engine would count for it. */
function after(s: GameState, from: Node, slot: number, shape: Shape, x: number, y: number, whole: boolean): Node {
  const rows = from.rows.slice();
  let weeds = from.weeds;
  put(rows, shape, x, y);
  let gain = from.gain + shape.size * PLANT_POINTS;
  let chain = from.chain;
  let idle = from.idle;
  let beds = from.beds;
  let dew = from.dew;
  const can = shape.index === CAN;
  if (can) {
    weeds = weeds.slice();
    gain -= shape.size * PLANT_POINTS;
    for (let cy = y; cy < y + 3; cy++) {
      gain += bits(rows[cy]! & (7 << x)) * WATER_POINTS;
      rows[cy]! &= ~(7 << x);
      weeds[cy]! &= ~(7 << x);
    }
  }
  let suns = from.suns;
  let mask = 0;
  let grown = -1;
  const drink = can ? drunk(from.suns, x, y) : 0;
  if (drink) {
    // (a sunflower that drinks sows both its beds)
    const full = from.rows.map((r, cy) => (drink & (1 << cy) ? FULL : r | (drink >> N)));
    mask = sow(full, suns, fullBeds(full));
    pick(rows, mask);
    const left = suns.slice();
    pick(left, mask);
    suns = left;
  } else if (!can) {
    const b = bloomed(rows, suns, shape, x, y, sunNeeds(s));
    mask = b.all; suns = b.suns; grown = b.grown;
  }
  if (can && !mask) { /* no bed, and the chain as it was */ } else if (mask) {
    if (dew && (mask & (1 << ((s.dew / N) | 0)) || (mask >> N) & (1 << (s.dew % N)))) dew = false;
    weeds = weeds.slice();
    pick(weeds, mask);
    chain++;
    idle = 0;
    const count = bits(mask);
    beds += count;
    gain += pickPoints(count, chain);
    if (taken(rows) - (grown >= 0 ? 1 : 0) === suns.reduce((c, r) => c + bits(r), grown >= 0 ? -1 : 0)) gain += SWEEP_POINTS;
  } else {
    idle++;
    if (chain > 0 && idle >= CHAIN_GAP) chain = 0;
  }
  const move: Move = { slot, x, y };
  const n: Node = {
    rows, suns, weeds, chain, idle, gain, beds, maxChain: Math.max(from.maxChain, chain), depth: from.depth + (can ? 0 : 1), dew, done: false,
    first: from.first ?? move, path: whole ? [...from.path, move] : from.path, used: from.used | (1 << slot), value: 0,
  };
  n.done = reached(s, n);
  n.value = worth(s, n);
  return n;
}

/** Every plot one more patch leads to from `from`: each patch of the tray not yet planted (a shape once), everywhere it fits. */
function grow(s: GameState, from: Node, whole: boolean): Node[] {
  const out: Node[] = [];
  let seen = 0;
  for (let slot = 0; slot < s.tray.length; slot++) {
    const patch = s.tray[slot];
    if (!patch || from.used & (1 << slot)) continue;
    // two patches of one shape lead to the same plots
    let twin = false;
    for (let other = 0; other < slot; other++) if (seen & (1 << other) && s.tray[other]!.shape === patch.shape) twin = true;
    seen |= 1 << slot;
    if (twin) continue;
    const shape = shapeAt(patch.shape);
    for (let y = 0; y + shape.h <= N; y++) for (let x = 0; x + shape.w <= N; x++) {
      if (fits(from.rows, shape, x, y)) out.push(after(s, from, slot, shape, x, y, whole));
    }
  }
  return out;
}

function search(s: GameState, whole: boolean): Node | null {
  if (s.status !== 'playing') return null;
  const left = s.tray.filter((p) => p !== null).length;
  if (!left) return null;
  const weeds = new Array<number>(N).fill(0);
  for (let i = 0; i < N * N; i++) if (s.cells[i] === WEED) weeds[(i / N) | 0]! |= 1 << (i % N);
  const root: Node = {
    rows: s.rows.slice(), suns: s.suns, weeds, chain: s.chain, idle: s.idle, gain: 0, beds: 0, maxChain: s.maxChain, depth: 0, dew: s.dew >= 0, done: false,
    first: null, path: [], used: 0, value: 0,
  };
  let front: Node[] = [root];
  let best: Node | null = null;
  const offer = (n: Node, value: number) => { if (!best || value > best.value) best = value === n.value ? n : { ...n, value }; };
  for (let depth = 0; depth < left; depth++) {
    const next: Node[] = [];
    for (const node of front) {
      const grown = grow(s, node, whole);
      // a way that leaves a patch with nowhere to go is the worst there is, but still a way
      if (!grown.length && node.first) offer(node, node.value - W.stuck * (left - depth));
      for (const g of grown) {
        // the run ends where the goal is met: such a plot is an end of the search, not a step of it
        if (g.done || depth === left - 1) offer(g, g.value);
        else next.push(g);
      }
    }
    if (!next.length) break;
    next.sort((a, b) => b.value - a.value);
    front = next.slice(0, depth === 0 ? KEEP[0] * left : KEEP[0] * KEEP[1]);
  }
  return best;
}

/** The next patch to plant and where, or null when nothing fits. */
export function botMove(s: GameState): Move | null {
  return search(s, false)?.first ?? null;
}

/** The whole plan for the tray as it is: the patches in the order to plant them, each with its place. */
export function botPlan(s: GameState): Move[] {
  return search(s, true)?.path ?? [];
}
