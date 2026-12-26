import { clear, reach, submit, tap } from '../engine/game';
import type { GameState } from '../engine/types';
import type { WordsRenderer } from '../render/renderer';

/** How much of a stone counts: all of it and a little more for a tap, its middle for a line on its way past. */
const TAP = 1.16;
const PASS = 0.76;

/**
 * A finger or the mouse on the letters. A line drawn through them is let go when the finger lifts; a letter touched and
 * left stays chosen, and the next one touched joins it: nobody has to choose a way to play first.
 */
export class Hand {
  private down = false;
  /** The line has run on to another letter since the finger came down: lifting it says the word. */
  private drew = false;
  /** The finger came down on the last letter again. */
  private again = false;
  /** A line is being drawn now. */
  get drawing(): boolean { return this.down && this.drew; }
  private x = 0;
  private y = 0;

  /** False when there is no letter there. */
  press(s: GameState, r: WordsRenderer, x: number, y: number): boolean {
    this.x = x; this.y = y; this.drew = false; this.again = false;
    const id = r.stoneAt(s, x, y, TAP);
    if (id === null) return false;
    this.down = true;
    r.hideCursor();
    if (s.path[s.path.length - 1] === id) this.again = true; else tap(s, id);
    // (where one letter is all that lacks it has been said already)
    if (!s.path.length) this.down = false;
    return true;
  }
  move(s: GameState, r: WordsRenderer, x: number, y: number): void {
    if (!this.down) return;
    // every letter between the last place and this one is met, however fast the finger went
    const far = Math.hypot(x - this.x, y - this.y); const n = Math.max(1, Math.ceil(far / 7));
    for (let i = 1; i <= n; i++) {
      const id = r.stoneAt(s, this.x + ((x - this.x) * i) / n, this.y + ((y - this.y) * i) / n, PASS);
      if (id !== null && id !== s.path[s.path.length - 1] && reach(s, id)) this.drew = true;
    }
    this.x = x; this.y = y;
    if (this.drew || far > 3 || r.finger) r.finger = { x, y };
  }
  /** The other thumb touched a letter while this one was down: it joins, and the finger that is down goes on. */
  beside(s: GameState, r: WordsRenderer, x: number, y: number): void {
    const id = r.stoneAt(s, x, y, TAP);
    if (id !== null && id !== s.path[s.path.length - 1]) { this.again = false; r.hideCursor(); tap(s, id); }
  }
  lift(s: GameState, r: WordsRenderer): void {
    if (!this.down) return;
    this.down = false;
    r.finger = null;
    if (this.drew) submit(s); else if (this.again && s.path.length) tap(s, s.path[s.path.length - 1]!);
  }
  /** Taken away by the system, or a pause: nothing is said. */
  drop(s: GameState | null, r: WordsRenderer | null): void {
    if (r) r.finger = null;
    if (this.down && this.drew && s) clear(s);
    this.down = false;
  }
}
