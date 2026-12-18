import type { SolveResult } from '@/engine-kit/types';
import type { CrawlConfig } from '../schema';
import { currentLeaf, init, reduce } from './reducer';
import { OPPOSITE, type Cell, type CrawlAction, type CrawlState, type Direction } from './types';

const DIRS: Direction[] = ['up', 'down', 'left', 'right'];
const MAX_NODES = 60000;
const keyOf = (s: CrawlState) => `${s.dir}|${s.grow}|${s.bugs.join(',')}|${s.taken.map(Number).join('')}|${s.extra.map((c) => `${c.col},${c.row}`).join(';')}|${s.body.map((c) => `${c.col},${c.row}`).join(';')}`;

/**
 * Proves the level can be finished without a single bump (doc 05 §4: every level is solvable) and returns a script the
 * validator replays: leaf by leaf through the reducer itself (`searchNext`), so the script is exactly what a child could
 * do; the endless garden up to its sticker, then „Gata!”.
 */
export function solve(config: CrawlConfig): SolveResult<CrawlAction> {
  let state = init(config);
  const script: CrawlAction[] = [];
  let turns = 0;
  // a fixed level: every leaf of the row; the endless garden: as many as it takes to earn the sticker, then „Gata!”
  const leaves = config.endless ? config.endless.goal : config.targets.length;
  for (let leaf = 0; leaf < leaves; leaf++) {
    const found = searchNext(state, config, leaf);
    if (!found) return { solvable: false, facts: { stuckAtLeaf: leaf }, script };
    for (const a of found.path) script.push(a);
    turns += found.turns;
    state = found.state;
  }
  if (config.endless) {
    script.push({ type: 'finish' });
    state = reduce(state, { type: 'finish' }, config).state;
  }
  return { solvable: state.status === 'won', facts: { steps: script.length - (config.endless ? 1 : 0), turns, route: route(script) }, script };
}

/** The script run-length coded, „R3 U2 L1”: one letter per direction, how many steps; a turn is where the letter changes. */
export function route(script: CrawlAction[]): string {
  const runs: Array<[string, number]> = [];
  for (const a of script) {
    if (a.type !== 'tick') continue;
    const letter = (a.dir ?? 'right')[0]!.toUpperCase();
    const last = runs.at(-1);
    if (last && last[0] === letter) last[1]++;
    else runs.push([letter, 1]);
  }
  return runs.map(([l, n]) => `${l}${n}`).join(' ');
}

/**
 * The way to the next leaf: an A* search over her whole state (body, direction, growth, power-ups) through the reducer,
 * guided by the steps between her head and the leaf (or through a burrow, if that is shorter), which never overestimates,
 * so the way found is a shortest one; the guide keeps a long caterpillar in a big garden to a few thousand states. A step
 * that bumps is a dead end. The ladybugs' places are part of her state, so waiting for one to pass is a way like any other.
 */
function searchNext(from: CrawlState, config: CrawlConfig, leaf: number) {
  type Node = { state: CrawlState; path: CrawlAction[]; turns: number; f: number };
  const target = currentLeaf(from, config);
  if (!target) return null;
  const d = (a: Cell, b: Cell) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
  // through a burrow: up to the hole, one step into it lands on the other hole, then on to the leaf
  const holes = (config.burrows ?? []).flatMap((b) => [[b.a, b.b], [b.b, b.a]] as const);
  const h = (st: CrawlState) => holes.reduce((m, [i, o]) => Math.min(m, d(st.body[0]!, i) + d(o, target)), d(st.body[0]!, target));
  const heap = new Heap<Node>((a, b) => a.f - b.f || b.path.length - a.path.length);
  heap.push({ state: from, path: [], turns: 0, f: h(from) });
  const seen = new Set([keyOf(from)]);
  for (let n = 0; heap.size && n < MAX_NODES; n++) {
    const node = heap.pop()!;
    // moving: carry on, or a real turn (the opposite arrow is ignored, so it is not a move of its own); waiting: any arrow
    const s = node.state;
    const dirs = s.status === 'moving' ? [s.dir, ...DIRS.filter((d) => d !== s.dir && d !== OPPOSITE[s.dir])] : DIRS;
    for (const dir of dirs) {
      const step = reduce(s, { type: 'tick', dir }, config);
      if (step.state === s || step.events.some((e) => e.type === 'crawl/bump')) continue;
      const path = [...node.path, { type: 'tick', dir } as CrawlAction];
      const next: Node = { state: step.state, path, turns: node.turns + (step.counts?.moves ?? 0), f: path.length + h(step.state) };
      if (step.state.next > leaf) return next;
      const k = keyOf(step.state);
      if (seen.has(k)) continue;
      seen.add(k);
      heap.push(next);
    }
  }
  return null;
}

/** A small binary heap (the search's open list). */
class Heap<T> {
  private items: T[] = [];
  constructor(private less: (a: T, b: T) => number) {}
  get size() { return this.items.length; }
  push(x: T) {
    const a = this.items;
    a.push(x);
    for (let i = a.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (this.less(a[i]!, a[p]!) >= 0) break;
      [a[i], a[p]] = [a[p]!, a[i]!];
      i = p;
    }
  }
  pop(): T | undefined {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length && last !== undefined) {
      a[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l]!, a[m]!) < 0) m = l;
        if (r < a.length && this.less(a[r]!, a[m]!) < 0) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m]!, a[i]!];
        i = m;
      }
    }
    return top;
  }
}
