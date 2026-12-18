import type { SolveResult } from '@/engine-kit/types';
import type { NavConfig } from '../schema';
import { hop, init } from './reducer';
import { cmdKey, type Command, type NavAction, type NavState } from './types';

export interface NavFacts { minCommands: number; hops: number; optimalSolutions: number; example: string[] }

/** The parts of a state that matter for the way ahead: Țup's cell, the carrots, the key and the hedgehogs (not facing). */
const stateKey = (s: NavState) =>
  `${s.actor.col},${s.actor.row},${s.collected.map(Number).join('')}${s.hasKey ? 'k' : ''}${s.hogs ? `|${s.hogs.map((h) => h.i * 2 + (h.d > 0 ? 1 : 0)).join(',')}` : ''}`;

type Applied = { won: true; hops: number } | { won: false; state: NavState; hops: number } | null;

/**
 * One palette command from `s`, hop by hop with the reducer's own `hop` (so the twists of D-120 behave the same here).
 * A bump ends a plan, so it is no edge in program mode; in direct mode it is a press like any other (the hedgehogs walk
 * on while Țup waits), and on a level without hedgehogs it leads back to the same state, which the search skips.
 */
function apply(s: NavState, cmd: Command, config: NavConfig): Applied {
  let hops = 0;
  let cur = s;
  for (let i = 0; i < cmd.times; i++) {
    const r = hop(cur, cmd.dir, config);
    if (r.bumped) return config.control.mode === 'direct' ? { won: false, state: r.state, hops } : null;
    hops++;
    if (r.won) return { won: true, hops };
    cur = r.state;
  }
  return { won: false, state: cur, hops };
}

/**
 * Breadth-first search over the game's states; one edge is one palette command, valid only if every hop is walkable
 * (doc 06 §4.6). Counts distinct shortest command sequences; the example is the lexicographically smallest by palette
 * order. Port of `solveNav` in tools/build-levels.mjs, widened to the key, gates, puddles and hedgehogs of D-120.
 */
export function solve(config: NavConfig): SolveResult<NavAction> & { facts: NavFacts | Record<string, never> } {
  const start = init(config);
  type Node = { s: NavState; count: number; path: Command[]; hops: number };
  let frontier: Node[] = [{ s: start, count: 1, path: [], hops: 0 }];
  const seen = new Set([stateKey(start)]);
  for (let depth = 1; depth <= 40 && frontier.length; depth++) {
    const next = new Map<string, Node>();
    let wonCount = 0;
    let example: { path: Command[]; hops: number } | null = null;
    for (const node of frontier) {
      for (const cmd of config.control.palette) {
        const res = apply(node.s, cmd, config);
        if (!res) continue;
        if (res.won) {
          wonCount += node.count;
          example ??= { path: [...node.path, cmd], hops: node.hops + res.hops };
          continue;
        }
        const k = stateKey(res.state);
        if (seen.has(k)) continue;
        const e = next.get(k);
        if (e) { e.count += node.count; continue; }
        next.set(k, { s: res.state, count: node.count, path: [...node.path, cmd], hops: node.hops + res.hops });
      }
    }
    if (wonCount > 0 && example) {
      const ex = example.path;
      const script: NavAction[] = config.control.mode === 'direct'
        ? ex.map((c) => ({ type: 'move', command: c }))
        : [...ex.map((c) => ({ type: 'append' as const, command: c })), { type: 'run' }];
      return { solvable: true, facts: { minCommands: depth, hops: example.hops, optimalSolutions: wonCount, example: ex.map(cmdKey) }, script };
    }
    for (const k of next.keys()) seen.add(k);
    frontier = [...next.values()];
  }
  return { solvable: false, facts: {}, script: [] };
}

/**
 * Direct mode keeps every move (there is no plan to reset): this counts the states a child can reach from which the
 * goal is out of reach for good, such as a pocket a puddle slides into but no way leads out of (D-120). A sound level
 * has none. `limit` caps the search; a level that big is reported as one trap rather than searched for ever.
 */
export function countTraps(config: NavConfig, limit = 20000): number {
  const start = init(config);
  const nodes = new Map<string, { next: Set<string>; wins: boolean }>();
  const queue: NavState[] = [start];
  nodes.set(stateKey(start), { next: new Set(), wins: false });
  while (queue.length) {
    const s = queue.shift()!;
    const node = nodes.get(stateKey(s))!;
    for (const cmd of config.control.palette) {
      const r = apply(s, cmd, config)!;
      if (r.won) { node.wins = true; continue; }
      const k = stateKey(r.state);
      node.next.add(k);
      if (nodes.has(k)) continue;
      if (nodes.size >= limit) return 1;
      nodes.set(k, { next: new Set(), wins: false });
      queue.push(r.state);
    }
  }
  const good = new Set([...nodes].filter(([, n]) => n.wins).map(([k]) => k));
  for (let grew = true; grew;) {
    grew = false;
    for (const [k, n] of nodes) if (!good.has(k) && [...n.next].some((x) => good.has(x))) { good.add(k); grew = true; }
  }
  return nodes.size - good.size;
}
