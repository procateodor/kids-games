import type { SolveResult } from '@/engine-kit/types';
import type { PathConfig } from '../schema';
import { editableStones, landings, ruleOf, solutionsOf, stepOf, type FillRule } from './path';
import type { PathAction } from './types';

export type FillFacts = { step: number; answers: number[] } | { rule: Exclude<FillRule, 'step'>; answers: number[] };
export type JumpFacts = { solutions: number[]; hops: Record<string, number> };

/**
 * Fill: places the right tile on every hidden stone and decoy, in stone order (then „Sari!” when checking is on
 * request); facts `{ step, answers }`, or `{ rule, answers }` on a growing or doubling row. Jump: tries every jump
 * size; facts `{ solutions, hops }`, where `hops` counts the landings of each size before it reaches or passes the
 * carrot (or stops before the sleepy frog).
 */
export function solve(config: PathConfig): SolveResult<PathAction> {
  const task = config.task;
  if (task.mode === 'jump') {
    const solutions = solutionsOf(task);
    const hops = Object.fromEntries(task.jumps.map((j) => [String(j), landings(task, j).landed.length]));
    const facts: JumpFacts = { solutions, hops };
    return {
      solvable: solutions.length >= task.distinctSolutions,
      facts,
      script: solutions.slice(0, task.distinctSolutions).map((size) => ({ type: 'jump', size })),
    };
  }
  const used = new Set<number>();
  const script: PathAction[] = [];
  let solvable = true;
  for (const at of editableStones(task)) {
    const tile = task.tray.findIndex((v, i) => v === task.stones[at] && !used.has(i));
    if (tile < 0) { solvable = false; continue; }
    used.add(tile);
    script.push({ type: 'place', tile, at });
  }
  if (task.checking === 'on-request') script.push({ type: 'check' });
  const answers = editableStones(task).map((i) => task.stones[i]!);
  const rule = ruleOf(task);
  const facts: FillFacts = rule === 'step' ? { step: stepOf(task.stones), answers } : { rule, answers };
  return { solvable, facts, script };
}
