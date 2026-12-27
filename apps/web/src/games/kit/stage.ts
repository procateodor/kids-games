/**
 * The run on the screen, for the friend who helps (D-274, kit/friend/Friend.tsx): the loop fills in what it is, the friend what it
 * asks of it. Only a port: a game carries none of the help with it, and where nobody helps every field stays as it is here.
 */
export interface Stage {
  /** The run's state now (null before the first one), and whether steps are being taken; null where no game stands. */
  run: { state(): unknown; live(): boolean } | null;
  /** After every step of a run under way, with the step's length. */
  stepped: ((s: unknown, ms: number) => void) | null;
  /** What a step, or a press between two steps, reported. The session calls it; a game with a loop of its own does so itself. */
  heard: ((events: readonly unknown[], s: unknown) => void) | null;
  /**
   * How far the help has come (kit/friend/stuck.ts): 0 none, 1 a sign in the picture, 2 a tip, 3 „Arată-mi”. A game that lights its
   * own sign reads it as it draws; from the step that offers it on, a hint of the game's own costs no star.
   */
  step: 0 | 1 | 2 | 3;
  /** Shows it now („Arată-mi” on a key of the game's own); null where there is nothing to show. */
  show: (() => void) | null;
  /** The friend is showing something: the run waits, clock and all, and the board is still drawn. */
  hold: boolean;
  /** Where things lie on a canvas: a game's own (its renderer, its layout), handed on to its `sign` and `show`. */
  layout: unknown;
}
export const stage: Stage = { run: null, stepped: null, heard: null, step: 0, show: null, hold: false, layout: undefined };
