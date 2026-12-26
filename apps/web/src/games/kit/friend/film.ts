import type { Way } from '../firstKeys';

/** What the picture of a film is asked to do; a game's own renderer on a canvas of the film's. */
export interface FilmPicture<S> {
  resize(w: number, h: number, dpr: number): void;
  /** Before each step of the world: where things are now, for a picture drawn between two steps. */
  before?(s: S): void;
  heard?(events: readonly unknown[], s: S, now: number): void;
  draw(s: S, alpha: number, now: number): void;
  /** Where the hand is, in CSS pixels of the canvas, in a game that is played with a finger on the board; `down`: it presses. */
  hand?(s: S, press: Way | null): { x: number; y: number; down: boolean } | null;
}

/** How a game that moves shows a few seconds of its own play at the place where the child lost (kit/friend/Film.tsx). */
export interface FilmOf<S> {
  stepMs(s: S): number;
  /** The friend's move, then the world's step: what is pressed now, and what the step reported. A new one for each showing (a friend may remember). */
  player(): (s: S) => { press: Way | null; events: readonly unknown[] };
  /** What must not grow while the friend plays: lives lost, balls let through, blows taken. */
  harm(s: S): number;
  /** Whether the run still goes on. */
  live(s: S): boolean;
  won(s: S): boolean;
  /** The same level from its first step, and how far a run has come: for a place no friend could come out of any more. */
  again?(lost: S): S;
  place?(s: S): number;
  /** The run ended by the clock, not by a mishap: the film shows the last seconds played briskly, and ends with them. */
  late?(lost: S): boolean;
  /** The keys drawn under the picture, in their order, and how a finger does it (`board`: the hand is on the picture itself). */
  ways: readonly Way[];
  touch: 'swipe' | 'hold' | 'tap' | 'board';
  picture(canvas: HTMLCanvasElement, el: Element, still: boolean): FilmPicture<S>;
}

/** The key for a way of moving, for the games moved freely: the larger part of it, and none while it hardly moves. */
export function wayOf(dx: number, dy: number, least: number): Way | null {
  if (Math.hypot(dx, dy) < least) return null;
  return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
}
