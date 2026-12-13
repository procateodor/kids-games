import type { FillState, FillTask, JumpTask } from './types';

/** The stones the child changes: the hidden ones and the decoys, in stone order. */
export const editableStones = (task: FillTask): number[] =>
  [...new Set([...task.hidden, ...task.decoys.map((d) => d.at)])].sort((a, b) => a - b);

/** The step of an arithmetic row (0 when the row has fewer than two stones). */
export const stepOf = (stones: readonly number[]): number => (stones.length > 1 ? stones[1]! - stones[0]! : 0);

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

/** Where Țup lands jumping by `size` from `from`: every landing up to the target, and whether the last one is it. */
export function landings(task: JumpTask, size: number): { landed: number[]; reached: boolean; next: number } {
  const landed: number[] = [];
  let pos = task.from;
  while (pos + size <= task.target) { pos += size; landed.push(pos); }
  return { landed, reached: pos === task.target, next: pos + size };
}

/** The jump sizes that land exactly on the target, in the order of the buttons. */
export const solutionsOf = (task: JumpTask) => task.jumps.filter((j) => landings(task, j).reached);
