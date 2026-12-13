import type { LevelEnvelope } from '@/engine-kit/types';
import type { PathConfig } from '../schema';
import { editableStones, landings, solutionsOf } from './path';

/** The largest number a level may show for its most advanced grade (games plan §2.A, „Lint”). */
const RANGE: Record<string, number> = {
  'prescolar-3-5': 10, 'prescolar-5-6': 10, 'clasa-pregatitoare': 31, 'clasa-1': 100, 'clasa-2': 1000, 'clasa-3': 1000, 'clasa-4': 1000,
};
export const rangeFor = (grades: readonly string[]) => Math.max(0, ...grades.map((g) => RANGE[g] ?? 0));
export const MAX_HOPS = 8;
export const MAX_SPAN = 20;

const multisetHas = (pool: readonly number[], need: readonly number[]) => {
  const left = [...pool];
  return need.every((v) => { const i = left.indexOf(v); if (i < 0) return false; left.splice(i, 1); return true; });
};

/** Checks the schema cannot express, including the rules that read the envelope (grades and age band). */
export function lint(config: PathConfig, level?: LevelEnvelope): string[] {
  const p: string[] = [];
  const task = config.task;
  const grades = (level?.grades ?? []) as string[];
  const limit = level ? rangeFor(grades) : Infinity;
  if (task.mode === 'jump') {
    if (!(task.from < task.target && task.target <= task.to)) p.push('jump: from < target ≤ to does not hold');
    if (task.to - task.from > MAX_SPAN) p.push(`jump: the line is longer than ${MAX_SPAN}`);
    if (new Set(task.jumps).size !== task.jumps.length) p.push('jump: duplicate jump sizes');
    for (const j of task.jumps) {
      if (j > task.to - task.from) p.push(`jump ${j}: longer than the whole line`);
      if (landings(task, j).landed.length > MAX_HOPS) p.push(`jump ${j}: more than ${MAX_HOPS} hops`);
    }
    if (task.to > limit) p.push(`range: ${task.to} is above ${limit} for the level's grades`);
    if (level && level.ageBand === '3-6') p.push('jump mode is for ages 7–10');
    const solutions = solutionsOf(task).length;
    if (solutions < task.distinctSolutions) p.push(`fewer solutions (${solutions}) than distinctSolutions`);
    return p;
  }
  const { stones, hidden, decoys, tray } = task;
  const step = stones[1]! - stones[0]!;
  if (step === 0) p.push('stones: the step is 0');
  if (stones.some((v, i) => i > 0 && v - stones[i - 1]! !== step)) p.push('stones: not an arithmetic row');
  for (const i of [...hidden, ...decoys.map((d) => d.at)]) if (i >= stones.length) p.push(`stone ${i} does not exist`);
  if (new Set(hidden).size !== hidden.length) p.push('hidden: duplicate stones');
  if (decoys.some((d) => hidden.includes(d.at))) p.push('a decoy on a hidden stone');
  const editable = editableStones(task);
  if (editable.length === 0) p.push('nothing to fill: no hidden stone and no decoy');
  for (const d of decoys) if (d.shows === stones[d.at]) p.push(`decoy ${d.at} shows the right number`);
  if (!multisetHas(tray, editable.map((i) => stones[i]!))) p.push('the tray does not hold every missing number');
  const all = [...stones, ...tray, ...decoys.map((d) => d.shows)];
  if (task.show !== 'numerals' && all.some((v) => v > 10)) p.push('dots only up to 10');
  const top = Math.max(...all);
  if (top > limit) p.push(`range: ${top} is above ${limit} for the level's grades`);
  if (decoys.length && task.checking === 'live') p.push('decoys need on-request checking');
  if (level) {
    const young = level.ageBand === '3-6';
    if (young !== (task.checking === 'live')) p.push('checking is live for ages 3–6 and on request for ages 7–10');
    if (young && editable.length && editable[0]! < 2) p.push('ages 3–6: at least two neighbouring visible stones before the first gap');
  }
  return p;
}
