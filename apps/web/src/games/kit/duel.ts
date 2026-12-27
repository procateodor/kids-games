import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Player } from '@/platform/audio/player';

/**
 * A turn of „În doi” (screens/Duo): two children on one device, a run each. The screen that leads the match gives this
 * round the game, and only the panels and the bar that every game shares read it, so no game knows of it: the start
 * panel leaves its place to the hand-over from one child to the other, the bar tells whose turn it is where a run
 * without end tells the record, a paused turn offers no second try, and no card comes up at the end.
 */
export interface Duel {
  /** Takes the start key: what it would have done, to be called once the child whose turn it is says so. */
  ready(start: () => void): void;
  /** Where the hand-over shows how the game is steered; null while there is no such place. */
  how: Element | null;
  /** In the bar: whose turn it is, and what it has opened. */
  bar: ReactNode;
  /** Takes the game's pause, for the browser's own Back (screens/Duo/useBack.ts). */
  hold?(pause: () => void): void;
  /** The game's pause panel is up; the answer is called once it goes. */
  paused?(resume: () => void): () => void;
  /** Two play at the same time, and this game is one half of the screen (screens/Duo/both). */
  half?: Half;
}

/**
 * One half of a screen two children play on at once, as its game and the parts all games share see it. The game itself has
 * two or three lines for it, and only one that is made for it (`TurnRule.both`) is ever given one:
 *
 *   const half = useHalf();                                        // null in every other round
 *   half?.tell((n) => n.push(s.x, s.y), safe(s));                  // after each step: where its figure is, in a few numbers
 *   if (half) s.spare = 1;                                         // and one more chance, always: whoever is out goes on where they were
 *   if (half && !half.mine(e)) return;                             // in a key listener of its own: not this child's key
 *   renderer.draw(…, half?.ghost());                               // and in the picture, under all that matters in it:
 *   ghost?.figure(ctx, x(ghost.at(0)), y(ghost.at(1)), r, look, (c) => drawFriend(c, …));
 */
export interface Half {
  readonly side: 'left' | 'right';
  /** Whom this child has chosen to be: one of the cast (`tup`, `martinel`, …), or a character of their own. */
  readonly friend: string;
  /** This child's own colour, for a small thing their figure wears where both figures are alike. */
  readonly ink: { face: string; edge: string };
  /** The few numbers that say where this half's figure is, written after a step of its run. `safe`: nothing can hit it for a moment, so the other sees it paler. */
  tell(write: (into: number[]) => void, safe?: boolean): void;
  /** The other child's play for this frame, or null when there is nothing to show of it. */
  ghost(): Ghost | null;
  /** Whether a steering key is this half's: WASD and Space on the left, the arrows and Enter on the right. (Escape and P are for both, and heard in one place.) */
  mine(e: KeyboardEvent): boolean;
  /** (the kit's own: the loop after every step and frame, the pause, the panel in its place, the end of a go, a controller's key outside the play, which of the controllers is its own, its place at the sound they share) */
  step(run: { status: string }): void;
  frame(alpha: number): void;
  hold(pause: () => void): void;
  paused(resume: () => void): () => void;
  out(again: () => void): void;
  pad(button: string): void;
  getGamepads(): (Gamepad | null)[];
  seat<S extends Player>(sound: S): S;
}

/** The other child's figure, somewhere between their last step and the one before, and the faint way everything of it is drawn. */
export interface Ghost {
  /** Their numbers after the newest step and the one before it, and how far between the two this frame is (0 to 1). */
  readonly now: readonly number[];
  readonly was: readonly number[];
  readonly share: number;
  /** One of the numbers, between the two steps. */
  at(i: number): number;
  /** The path just made on `ctx`, filled and outlined in the other child's colour. */
  shape(ctx: CanvasRenderingContext2D): void;
  /** The open path just made on `ctx`, as a soft band `wide` px wide with a dotted line down its middle; `share` (to 1) of its strength where it covers much of the picture. */
  band(ctx: CanvasRenderingContext2D, wide: number, share?: number): void;
  /**
   * A figure drawn about 0, 0 in its own colours, `r` the most it reaches from there: laid down at x, y as one soft shape.
   * `look` names what it looks like now, in a few steps of each movement: it is painted once for each name, and kept.
   * `size` (to 1): drawn that much smaller, from the same picture. `pale`: a white shape, this strong (the game
   * knows its own ground), with its line and what is left open in it in their colour: for a figure that a fill of that colour
   * would make into something else.
   */
  figure(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, look: string, paint: (ctx: CanvasRenderingContext2D) => void, size?: number, pale?: number): void;
  /** They are out of this picture: a small quiet mark at its edge, pointing to them (`angle` 0 right, a quarter turn down). */
  mark(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void;
}
export const DuelTurn = createContext<Duel | null>(null);
export const useDuel = (): Duel | null => useContext(DuelTurn);

/** What a start panel says of steering: where it stands, or in the hand-over's place for it. */
export function useHandOver(steering: ReactNode): ReactNode {
  const duel = useDuel();
  return duel ? duel.how && createPortal(steering, duel.how) : steering;
}
/** Hands the start key over, as it is now. */
export function useStartKey(start: () => void): void {
  const duel = useDuel();
  useEffect(() => { duel?.ready(start); });
}

/** This game's half of the screen, where two play at once. */
export const useHalf = (): Half | null => useDuel()?.half ?? null;
/**
 * For a panel of a run that waits or is over, in a match: whose it is. Where two play at once the match has a panel for
 * both in its place, or sends this child on while the other plays: `go` is the panel's own way on (resume, or a new go).
 */
export function useAside(go: () => void, over = false): Duel | null {
  const duel = useDuel();
  const half = duel?.half;
  const paused = half?.paused ?? duel?.paused;
  const latest = useRef(go);
  latest.current = go;
  useEffect(() => { const on = () => latest.current(); if (over) half?.out(on); else return paused?.(on); }, [half, paused, over]);
  return duel;
}

/**
 * Looks at the run after every step of the loop (kit/run.ts). A turn has a length of its own, and ends as a run that is
 * won: whoever leads the match says so by the run's `status`, and the game ends it as it ends any other.
 *
 * `on`: two children are playing by turns. What a page remembers of its last run (the friend who waits where it ended) is
 * the other one's then: it is neither shown nor kept, so nobody is told they came further than somebody else.
 */
export const turnWatch: { step: ((run: { status: string }) => void) | null; on: boolean } = { step: null, on: false };

/**
 * Whether the browser still knows a finger that came down on `board`. A lift can be lost (a system gesture, a board made anew
 * under it), and while another child's finger rests on the screen no new one is the first of its kind, which tells it
 * otherwise (kit/fingers.ts). Only a pointer that is down can be captured: any other is refused.
 */
export function isThere(pointerId: number, board: Element | undefined): boolean {
  if (!board?.hasPointerCapture || board.hasPointerCapture(pointerId)) return true;
  try { board.setPointerCapture(pointerId); return true; } catch { return false; }
}
