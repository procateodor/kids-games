import type { Way } from '../firstKeys';

/** How a game that moves shows a few seconds of its own play (kit/friend/Film.tsx). */
export interface FilmOf<S> {
  /** The level as it stands before its first step, with enough forgiven for the friend to come through. */
  make(levelId: string): S;
  stepMs: number | ((s: S) => number);
  /** The friend's move, then the world's step. */
  play(s: S): void;
  /** What is pressed at this moment, for the keys and the finger beside the picture. */
  press(s: S): Way | null;
  /** The game's own picture on a canvas of the film's. */
  picture(canvas: HTMLCanvasElement, el: Element): { resize(w: number, h: number, dpr: number): void; draw(s: S, alpha: number, now: number): void };
}
