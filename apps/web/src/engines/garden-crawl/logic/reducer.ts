import type { Emitted, Evaluation, Step } from '@/engine-kit/types';
import type { CrawlConfig } from '../schema';
import {
  DIRS, MAX_HEARTS, MILESTONE, OPPOSITE, RAINBOW_STEPS, SLOW_STEPS, key, same,
  type BumpInto, type Cell, type CrawlAction, type CrawlEvent, type CrawlState, type Direction, type Item, type Leaf, type Power,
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
  const taken = new Set([...state.body, ...config.rocks, ...config.decoys, ...startBody(config), ...state.extra, ...(state.leaf ? [state.leaf] : [])].map(key));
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
  };
  return config.endless ? grow(s, config) : s;
}

const at = (cells: Cell[], c: Cell) => cells.findIndex((x) => same(x, c));

/** What the cell ahead holds for her: nothing, or what she bumps into. The tail's cell is free when it moves on. */
function blocked(state: CrawlState, config: CrawlConfig, c: Cell): BumpInto | null {
  if (c.col < 0 || c.row < 0 || c.col >= config.cols || c.row >= config.rows) return 'wall';
  if (at(config.rocks, c) >= 0) return 'rock';
  if (at(config.decoys, c) >= 0) return 'decoy';
  const body = state.grow > 0 ? state.body : state.body.slice(0, -1);
  if (at(body, c) >= 0) return 'self';
  // a leaf of a fixed row that is not the next one (eaten leaves are gone; later ones wait their turn)
  if (!config.endless && config.targets.findIndex((t) => same(t, c)) > state.next) return 'decoy';
  return null;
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
  const hit = blocked(s, config, target);
  if (hit) {
    if (s.hearts > 0) {
      // a shield: she stops where she is, the heart is used
      s = { ...s, hearts: s.hearts - 1, status: 'stopped' };
      events.push({ type: 'crawl/bump', at: target, into: hit, shielded: true });
      if (hit === 'decoy') events.push({ type: 'feedback/notice', reason: 'not-yet', voice: 'grd.not-yet' });
      return { state: s, events, counts: { moves: turned ? 1 : 0 } };
    }
    // no shield: she curls up and goes back to the start; every leaf eaten and power-up taken is kept
    s = { ...s, body: startBody(config), dir: config.start.dir, status: 'stopped', grow: 0 };
    events.push({ type: 'crawl/bump', at: target, into: hit, shielded: false });
    events.push({ type: 'feedback/retry', reason: hit === 'decoy' ? 'not-yet' : 'bump', voice: hit === 'decoy' ? 'grd.not-yet' : 'grd.oops' });
    events.push({ type: 'crawl/curl', show: s });
    return { state: s, events, counts: { moves: turned ? 1 : 0 } };
  }

  // a step: the head moves on, the tail follows unless she is still growing
  const body = [target, ...(s.grow > 0 ? s.body : s.body.slice(0, -1))];
  s = { ...s, body, grow: Math.max(0, s.grow - 1), slow: Math.max(0, s.slow - 1), rainbow: Math.max(0, s.rainbow - 1) };
  events.push({ type: 'crawl/step', head: target, dir: s.dir, turned });

  const leaf = currentLeaf(s, config);
  if (leaf && same(leaf, target)) {
    const index = s.next;
    s = { ...s, next: index + 1, grow: s.grow + (config.grow ? 1 : 0) };
    if (config.endless) {
      events.push({ type: 'crawl/eat', index, label: leaf.label, at: target, remaining: -1 });
      if (s.next % MILESTONE === 0) events.push({ type: 'crawl/milestone', count: s.next, label: leaf.label, at: target });
      s = grow({ ...s, leaf: null }, config);
    } else {
      const remaining = config.targets.length - s.next;
      events.push({ type: 'crawl/eat', index, label: leaf.label, at: target, remaining });
      events.push({ type: 'feedback/partial', found: s.next, of: config.targets.length });
      if (remaining === 0) {
        s = { ...s, status: 'won' };
        events.push({ type: 'crawl/finish' });
      }
    }
  }

  const item = config.items.findIndex((it, i) => !s.taken[i] && same(it, target));
  if (item >= 0) {
    s = { ...s, taken: s.taken.map((v, i) => (i === item ? true : v)) };
    s = takePower(s, config.items[item]!, item, events);
  }
  const grown = s.extra.findIndex((it) => same(it, target));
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
