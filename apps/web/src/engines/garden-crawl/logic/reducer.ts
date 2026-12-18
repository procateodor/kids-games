import type { Emitted, Evaluation, Step } from '@/engine-kit/types';
import type { CrawlConfig } from '../schema';
import {
  DIRS, MAX_HEARTS, MILESTONE, OPPOSITE, RAINBOW_STEPS, SLOW_STEPS, key, same,
  type Bug, type BumpInto, type Cell, type CrawlAction, type CrawlEvent, type CrawlState, type Direction, type Item, type Leaf, type Power,
} from './types';

type Ev = Emitted<CrawlState, CrawlEvent>;

/** Her body at the start: the head on `start`, the rest behind it, opposite to where she faces. */
export function startBody(config: CrawlConfig): Cell[] {
  const [dc, dr] = DIRS[config.start.dir];
  return Array.from({ length: config.start.length }, (_, k) => ({ col: config.start.col - dc * k, row: config.start.row - dr * k }));
}

/** The leaf she is after: the next of a fixed level's row, or the one the endless garden grew. */
export const currentLeaf = (state: CrawlState, config: CrawlConfig): Leaf | null =>
  (config.endless ? state.leaf : config.targets[state.next] ?? null);
export const leafLabel = (config: CrawlConfig, n: number) => String((config.endless?.from ?? 1) + (config.endless?.step ?? 1) * n);

/** How many steps a ladybug's walk takes before it repeats: round a loop, or there and back along the route. */
export const bugCycle = (bug: Bug) => (bug.loop ? bug.route.length : 2 * bug.route.length - 2);
/** Where a ladybug is after `phase` steps of her walk. */
export function bugCell(bug: Bug, phase: number): Cell {
  const n = bug.route.length;
  const p = phase % bugCycle(bug);
  return bug.route[p < n ? p : 2 * n - 2 - p]!;
}
/** Which way a ladybug faces: towards the cell she walks onto next. */
export function bugFacing(bug: Bug, phase: number): Direction {
  const a = bugCell(bug, phase), b = bugCell(bug, phase + 1);
  return b.col > a.col ? 'right' : b.col < a.col ? 'left' : b.row < a.row ? 'up' : 'down';
}
/** The cells a level's ladybugs, burrows and buds keep for themselves (the endless garden grows nothing there). */
export const twistCells = (config: CrawlConfig): Cell[] => [
  ...(config.bugs ?? []).flatMap((b) => b.route), ...(config.burrows ?? []).flatMap((b) => [b.a, b.b]), ...(config.buds ?? []),
];
/** The burrow whose hole is on `c`, and the hole she comes out of. */
export function burrowAt(config: CrawlConfig, c: Cell): { index: number; to: Cell } | null {
  const index = (config.burrows ?? []).findIndex((b) => same(b.a, c) || same(b.b, c));
  if (index < 0) return null;
  const b = config.burrows![index]!;
  return { index, to: same(b.a, c) ? b.b : b.a };
}

/** One draw of a seeded generator (mulberry32): a number in [0, 1) and the generator's next state. */
export function draw(seed: number): [number, number] {
  const t = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
  return [((r ^ (r >>> 14)) >>> 0) / 4294967296, t];
}

/** A free cell for something new: not on her, a rock, a leaf, a power-up or her start (a curl must land on grass), and
 *  if it can be, at least three steps from her head, so nothing appears under her nose. */
function freeCell(state: CrawlState, config: CrawlConfig, rng: number): [Cell | null, number] {
  const taken = new Set([...state.body, ...config.rocks, ...config.decoys, ...startBody(config), ...state.extra, ...(state.leaf ? [state.leaf] : []), ...twistCells(config)].map(key));
  const head = state.body[0]!;
  const free: Cell[] = [];
  for (let row = 0; row < config.rows; row++) for (let col = 0; col < config.cols; col++) if (!taken.has(`${col},${row}`)) free.push({ col, row });
  const far = free.filter((c) => Math.abs(c.col - head.col) + Math.abs(c.row - head.row) >= 3);
  const pool = far.length ? far : free;
  if (!pool.length) return [null, rng];
  const [x, next] = draw(rng);
  return [pool[Math.floor(x * pool.length)]!, next];
}

const KINDS: Item['kind'][] = ['heart', 'snail', 'scissors', 'gift'];
const SURPRISES: Power[] = ['heart', 'snail', 'scissors', 'rainbow'];

/** The endless garden grows the next leaf, and every `itemEvery` leaves a power-up (a gift holds a drawn surprise). */
function grow(state: CrawlState, config: CrawlConfig): CrawlState {
  const e = config.endless!;
  let s = state;
  const [cell, r1] = freeCell(s, config, s.rng);
  s = { ...s, rng: r1, leaf: cell ? { ...cell, label: leafLabel(config, s.next) } : null };
  if (s.next > 0 && s.next % e.itemEvery === 0 && s.extra.length < 3) {
    const [spot, r2] = freeCell(s, config, s.rng);
    const [k, r3] = draw(r2);
    const [g, r4] = draw(r3);
    const kind = KINDS[Math.floor(k * KINDS.length)]!;
    if (spot) s = { ...s, extra: [...s.extra, { ...spot, kind, ...(kind === 'gift' ? { gift: SURPRISES[Math.floor(g * SURPRISES.length)] } : {}) }] };
    s = { ...s, rng: r4 };
  }
  return s;
}

export function init(config: CrawlConfig): CrawlState {
  const s: CrawlState = {
    body: startBody(config), dir: config.start.dir, status: 'ready', next: 0, taken: config.items.map(() => false),
    hearts: config.hearts, slow: 0, rainbow: 0, grow: 0, leaf: null, extra: [], rng: config.endless?.seed ?? 0,
    bugs: (config.bugs ?? []).map(() => 0),
  };
  return config.endless ? grow(s, config) : s;
}

const at = (cells: Cell[], c: Cell) => cells.findIndex((x) => same(x, c));

/** What the cell ahead holds for her: nothing, or what she bumps into. The tail's cell is free when it moves on. */
function blocked(state: CrawlState, config: CrawlConfig, c: Cell): BumpInto | null {
  if (c.col < 0 || c.row < 0 || c.col >= config.cols || c.row >= config.rows) return 'wall';
  if (at(config.rocks, c) >= 0) return 'rock';
  if ((config.buds ?? []).some((b) => same(b, c) && state.next < b.after)) return 'bud';
  if ((config.bugs ?? []).some((b, i) => same(bugCell(b, state.bugs[i]!), c))) return 'bug';
  if (at(config.decoys, c) >= 0) return 'decoy';
  const body = state.grow > 0 ? state.body : state.body.slice(0, -1);
  if (at(body, c) >= 0) return 'self';
  // a leaf of a fixed row that is not the next one (eaten leaves are gone; later ones wait their turn)
  if (!config.endless && config.targets.findIndex((t) => same(t, c)) > state.next) return 'decoy';
  return null;
}

/** What she hears after a bump: the reason, and the line that explains it. */
const BUMP: Record<BumpInto, [string, string]> = {
  wall: ['bump', 'grd.oops'], rock: ['bump', 'grd.oops'], self: ['bump', 'grd.oops'],
  decoy: ['not-yet', 'grd.not-yet'], bug: ['bug', 'grd.bug'], bud: ['bud', 'grd.bud'],
};

/** After her step every ladybug walks one cell on, unless Ilinca is on the cell she would walk onto (then she waits). */
function walkBugs(s: CrawlState, config: CrawlConfig): CrawlState {
  if (!config.bugs?.length) return s;
  const bugs = config.bugs.map((b, i) => {
    const phase = s.bugs[i]!;
    const next = (phase + 1) % bugCycle(b);
    return at(s.body, bugCell(b, next)) >= 0 ? phase : next;
  });
  return { ...s, bugs };
}

function applyPower(s: CrawlState, kind: Power): CrawlState {
  switch (kind) {
    case 'heart': return { ...s, hearts: Math.min(MAX_HEARTS, s.hearts + 1) };
    case 'snail': return { ...s, slow: SLOW_STEPS };
    case 'rainbow': return { ...s, rainbow: RAINBOW_STEPS };
    case 'scissors': {
      // two segments shorter, never under two; no growth left pending
      const len = Math.max(2, Math.min(s.body.length, s.body.length - 2));
      return { ...s, body: s.body.slice(0, len), grow: 0 };
    }
  }
}

function takePower(s: CrawlState, it: Item, index: number, events: Ev[]): CrawlState {
  if (it.kind === 'gift') {
    const reveal = it.gift ?? 'rainbow';
    events.push({ type: 'crawl/gift', index, at: it, reveal });
    events.push({ type: 'crawl/power', kind: reveal, at: it, index, fromGift: true });
    return applyPower(s, reveal);
  }
  events.push({ type: 'crawl/power', kind: it.kind, at: it, index, fromGift: false });
  return applyPower(s, it.kind);
}

export function reduce(state: CrawlState, action: CrawlAction, config: CrawlConfig): Step<CrawlState, CrawlEvent> {
  if (state.status === 'won') return { state, events: [] };
  if (action.type === 'finish') {
    // the endless garden ends when the child says so, once the sticker is earned
    if (!config.endless || state.next < config.endless.goal) return { state, events: [] };
    return { state: { ...state, status: 'won' }, events: [{ type: 'crawl/finish' }] };
  }
  const events: Ev[] = [];
  const head = state.body[0]!;
  const neck = state.body[1];
  let s = state;
  let turned = false;
  const wants = action.dir;
  const ahead = (d: Direction): Cell => ({ col: head.col + DIRS[d][0], row: head.row + DIRS[d][1] });

  if (s.status === 'ready' || s.status === 'stopped') {
    // she waits: only an arrow starts her, and never straight back into her own neck
    if (!wants || (neck && same(ahead(wants), neck))) return { state, events: [] };
    turned = wants !== s.dir;
    s = { ...s, status: 'moving', dir: wants };
    events.push({ type: 'crawl/start', dir: wants });
  } else if (wants && wants !== s.dir && !(s.body.length > 1 && wants === OPPOSITE[s.dir])) {
    turned = true;
    s = { ...s, dir: wants };
  }

  const target = ahead(s.dir);
  // into a burrow: she comes out of the other hole, so that is the cell that must be free
  const hole = burrowAt(config, target);
  const to = hole ? hole.to : target;
  const hit = blocked(s, config, target) ?? (hole ? blocked(s, config, to) : null);
  if (hit) {
    const [reason, voice] = BUMP[hit];
    if (s.hearts > 0) {
      // a shield: she stops where she is, the heart is used; what she bumped into is explained, never scolded
      s = { ...s, hearts: s.hearts - 1, status: 'stopped' };
      events.push({ type: 'crawl/bump', at: target, into: hit, shielded: true });
      if (reason !== 'bump') events.push({ type: 'feedback/notice', reason, voice });
      return { state: s, events, counts: { moves: turned ? 1 : 0 } };
    }
    // no shield: she curls up and goes back to the start; every leaf eaten and power-up taken is kept
    s = { ...s, body: startBody(config), dir: config.start.dir, status: 'stopped', grow: 0 };
    events.push({ type: 'crawl/bump', at: target, into: hit, shielded: false });
    events.push({ type: 'feedback/retry', reason, voice });
    events.push({ type: 'crawl/curl', show: s });
    return { state: s, events, counts: { moves: turned ? 1 : 0 } };
  }

  // a step: the head moves on, the tail follows unless she is still growing; then the ladybugs walk on
  const body = [to, ...(s.grow > 0 ? s.body : s.body.slice(0, -1))];
  s = walkBugs({ ...s, body, grow: Math.max(0, s.grow - 1), slow: Math.max(0, s.slow - 1), rainbow: Math.max(0, s.rainbow - 1) }, config);
  if (hole) events.push({ type: 'crawl/burrow', index: hole.index, from: target, to });
  events.push({ type: 'crawl/step', head: to, dir: s.dir, turned });

  const leaf = currentLeaf(s, config);
  if (leaf && same(leaf, to)) {
    const index = s.next;
    s = { ...s, next: index + 1, grow: s.grow + (config.grow ? 1 : 0) };
    if (config.endless) {
      events.push({ type: 'crawl/eat', index, label: leaf.label, at: to, remaining: -1 });
      if (s.next % MILESTONE === 0) events.push({ type: 'crawl/milestone', count: s.next, label: leaf.label, at: to });
      s = grow({ ...s, leaf: null }, config);
    } else {
      const remaining = config.targets.length - s.next;
      events.push({ type: 'crawl/eat', index, label: leaf.label, at: to, remaining });
      events.push({ type: 'feedback/partial', found: s.next, of: config.targets.length });
      if (remaining === 0) {
        s = { ...s, status: 'won' };
        events.push({ type: 'crawl/finish' });
      }
    }
    // the buds that waited for this leaf open (lint: never after a fixed level's last leaf)
    (config.buds ?? []).forEach((bud, i) => { if (bud.after === s.next) events.push({ type: 'crawl/bloom', index: i, at: { col: bud.col, row: bud.row } }); });
  }

  const item = config.items.findIndex((it, i) => !s.taken[i] && same(it, to));
  if (item >= 0) {
    s = { ...s, taken: s.taken.map((v, i) => (i === item ? true : v)) };
    s = takePower(s, config.items[item]!, item, events);
  }
  const grown = s.extra.findIndex((it) => same(it, to));
  if (grown >= 0) {
    const it = s.extra[grown]!;
    s = takePower({ ...s, extra: s.extra.filter((_, i) => i !== grown) }, it, grown, events);
  }
  return { state: s, events, counts: { moves: turned ? 1 : 0 } };
}

export function evaluate(state: CrawlState, config: CrawlConfig): Evaluation {
  if (config.endless) return { solved: state.status === 'won', progress: Math.min(1, state.next / config.endless.goal) };
  return { solved: state.next >= config.targets.length, progress: state.next / config.targets.length };
}
