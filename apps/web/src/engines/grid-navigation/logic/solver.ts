import type { SolveResult } from '@/engine-kit/types';
import type { NavConfig } from '../schema';
import { parseMap } from './parseMap';
import { cmdKey, DIRS, type Command, type NavAction } from './types';

export interface NavFacts { minCommands: number; hops: number; optimalSolutions: number; example: string[] }

/**
 * Breadth-first search over (col, row, collected mask); one edge is one palette command, valid only if every hop
 * is walkable (doc 06 §4.6). Counts distinct shortest command sequences; the example is the lexicographically
 * smallest by palette order. Port of `solveNav` in tools/build-levels.mjs.
 */
export function solve(config: NavConfig): SolveResult<NavAction> & { facts: NavFacts | Record<string, never> } {
  const pm = parseMap(config.map);
  const full = (1 << pm.collectibles.length) - 1;
  const cIndex = new Map(pm.collectibles.map((c, i) => [`${c.col},${c.row}`, i]));
  const needAll = config.rules.collectAllBeforeGoal;
  type S = [number, number, number];
  const apply = ([c, r, mask]: S, cmd: Command): { won: true; hops: number } | { won: false; state: S; hops: number } | null => {
    let hops = 0;
    for (let i = 0; i < cmd.times; i++) {
      const [dc, dr] = DIRS[cmd.dir];
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= pm.cols || nr >= pm.rows || pm.blocked[`${nc},${nr}`]) return null;
      c = nc; r = nr; hops++;
      const ci = cIndex.get(`${c},${r}`);
      if (ci !== undefined) mask |= 1 << ci;
      if (c === pm.goal.col && r === pm.goal.row && (!needAll || mask === full)) return { won: true, hops };
    }
    return { won: false, state: [c, r, mask], hops };
  };
  const key = (s: S) => s.join(',');
  const start: S = [pm.start.col, pm.start.row, 0];
  type Node = { s: S; count: number; path: Command[]; hops: number };
  let frontier: Node[] = [{ s: start, count: 1, path: [], hops: 0 }];
  const seen = new Set([key(start)]);
  for (let depth = 1; depth <= 40 && frontier.length; depth++) {
    const next = new Map<string, Node>();
    let wonCount = 0;
    let example: { path: Command[]; hops: number } | null = null;
    for (const node of frontier) {
      for (const cmd of config.control.palette) {
        const res = apply(node.s, cmd);
        if (!res) continue;
        if (res.won) {
          wonCount += node.count;
          example ??= { path: [...node.path, cmd], hops: node.hops + res.hops };
          continue;
        }
        const k = key(res.state);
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
