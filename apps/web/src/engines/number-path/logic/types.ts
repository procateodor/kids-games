import type { FillTask, JumpTask, PathConfig } from '../schema';

export type { FillTask, JumpTask, PathConfig };

/** Fill mode: what lies on each stone. `placed[i]` is the tray index of the tile on stone i; `decoys` the stones still
 *  showing a wrong number; `mark` the first wrong stone of the last check (cleared by any change). */
export interface FillState {
  mode: 'fill';
  placed: Array<number | null>;
  decoys: number[];
  mark: number | null;
  status: 'playing' | 'won';
}

/** Jump mode: the jump sizes already found (several solutions), and the last jump, whose stones stay shown. */
export interface JumpState {
  mode: 'jump';
  found: number[];
  last: null | { size: number; landed: number[]; outcome: 'won' | 'found' | 'again' | 'overshoot' | 'frog' };
  status: 'playing' | 'won';
}

export type PathState = FillState | JumpState;

export type PathAction =
  | { type: 'place'; tile: number; at: number }
  | { type: 'clear'; at: number }
  | { type: 'check' }
  | { type: 'jump'; size: number };

/**
 * `at` is a stone index in fill mode and the hop's number (1, 2, …) in jump mode; `value` the number Țup lands on.
 * `sir/start` and `sir/return` bracket a run of hops (a check, the completed row, a jump).
 */
export type PathEvent =
  | { type: 'sir/place'; tile: number; at: number; value: number }
  | { type: 'sir/clear'; at: number; tile: number | null }
  | { type: 'sir/start'; size?: number }
  | { type: 'sir/hop'; at: number; value: number }
  | { type: 'sir/wobble'; at: number }
  | { type: 'sir/tile-back'; tile: number; at: number }
  | { type: 'sir/empty'; at: number[] }
  | { type: 'sir/arcs'; step: number }
  | { type: 'sir/overshoot'; at: number; next: number }
  /** Jump mode: the next landing is the sleepy frog's stone (`at`, its number); Țup stopped on `from`. */
  | { type: 'sir/frog'; at: number; from: number }
  | { type: 'sir/return' }
  | { type: 'sir/cross' }
  | { type: 'sir/solution-found'; size: number; index: number; of: number };
