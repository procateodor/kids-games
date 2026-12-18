import type { FillState, FillTask, JumpTask } from './types';

/** The stones the child changes: the hidden ones and the decoys, in stone order. */
export const editableStones = (task: FillTask): number[] =>
  [...new Set([...task.hidden, ...task.decoys.map((d) => d.at)])].sort((a, b) => a - b);

/** The step of an arithmetic row (0 when the row has fewer than two stones). */
export const stepOf = (stones: readonly number[]): number => (stones.length > 1 ? stones[1]! - stones[0]! : 0);

export type FillRule = NonNullable<FillTask['rule']>;
/** How a row grows (D-120): the same step (the default), a step one bigger each time, or doubling. */
export const ruleOf = (task: FillTask): FillRule => task.rule ?? 'step';

/** What is wrong with a row for its rule, or null when it follows it. */
export function ruleBreak(stones: readonly number[], rule: FillRule): string | null {
  const diffs = stones.slice(1).map((v, i) => v - stones[i]!);
  if (rule === 'double') return stones[0]! >= 1 && stones.every((v, i) => i === 0 || v === 2 * stones[i - 1]!) ? null : 'stones: not a doubling row';
  if (rule === 'growing') return diffs[0]! >= 1 && diffs.every((d, i) => i === 0 || d === diffs[i - 1]! + 1) ? null : 'stones: not a growing row (each step one more than the last)';
  if (diffs[0] === 0) return 'stones: the step is 0';
  return diffs.every((d) => d === diffs[0]) ? null : 'stones: not an arithmetic row';
}

/** The label on the arc between stone i and stone i + 1: „+2”, „−10”, or „×2” on a doubling row. */
export const gapLabels = (task: FillTask): string[] => task.stones.slice(1).map((v, i) => {
  if (ruleOf(task) === 'double') return '×2';
  const d = v - task.stones[i]!;
  return d > 0 ? `+${d}` : `−${-d}`;
});

/** What stone i shows now: its tile's value, a decoy's wrong number, the given number, or null when it is empty. */
export function shownAt(state: FillState, task: FillTask, i: number): number | null {
  const tile = state.placed[i];
  if (tile !== null && tile !== undefined) return task.tray[tile]!;
  if (state.decoys.includes(i)) return task.decoys.find((d) => d.at === i)!.shows;
  if (task.hidden.includes(i)) return null;
  return task.stones[i]!;
}

/** Every stone shows its right number. */
export const complete = (state: FillState, task: FillTask) => task.stones.every((v, i) => shownAt(state, task, i) === v);

/** The empty stones the child still has to fill. */
export const emptyStones = (state: FillState, task: FillTask) => editableStones(task).filter((i) => shownAt(state, task, i) === null);

/** The way the number line counts: up (1, as before) or down (-1) when `to` is below `from` (D-120). */
export const dirOf = (task: JumpTask): 1 | -1 => (task.to < task.from ? -1 : 1);

/**
 * Where Țup lands jumping by `size` from `from`: every landing up to the target, whether the last one is it, and the
 * number the next jump would reach. With a sleepy frog on the way the jump stops on the stone before it: `frog` is
 * true and `next` is the frog's number.
 */
export function landings(task: JumpTask, size: number): { landed: number[]; reached: boolean; next: number; frog: boolean } {
  const d = dirOf(task);
  const landed: number[] = [];
  let pos = task.from;
  while (d * (task.target - (pos + d * size)) >= 0) {
    if (pos + d * size === task.frog) return { landed, reached: false, next: task.frog, frog: true };
    pos += d * size;
    landed.push(pos);
  }
  return { landed, reached: pos === task.target, next: pos + d * size, frog: false };
}

/** The jump sizes that land exactly on the target (and skip the frog), in the order of the buttons. */
export const solutionsOf = (task: JumpTask) => task.jumps.filter((j) => landings(task, j).reached);

/** The jump sizes that would land on the target but meet the frog on the way. */
export const blockedBy = (task: JumpTask) => task.jumps.filter((j) => landings(task, j).frog && landings({ ...task, frog: undefined }, j).reached);

/** A jump size as written on its button and chip: „+3”, or „−3” on a line that counts down. */
export const jumpLabel = (task: JumpTask, size: number) => (dirOf(task) < 0 ? `−${size}` : `+${size}`);
