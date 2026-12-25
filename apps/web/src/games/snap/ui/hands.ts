import type { Pad } from '../../kit/gamepad';
import { DEAD_ZONE } from '../../kit/gamepad';
import type { GameState, Input } from '../engine/types';

/**
 * Every way to play, brought down to the one input the engine reads: up to two fingers (or the mouse) that pull at the
 * thing, keys and the board's own key that push it, a gamepad's stick, triggers and A. All of them are held here
 * between the page's events, and written out before each step.
 */
interface Grip { id: number; x: number; y: number; dx: number; dy: number; side: -1 | 1; sign: -1 | 1; near: boolean }

/** A whole pull of the stick, in bends: enough to push the springiest thing right through. */
const STICK = 1.5;
/** Below this many pixels up or down, a pull keeps the way it was going. */
const TURN = 10;

/** The shortest push that is seen, in steps. */
const TAP_STEPS = 6;

/** Steps a click pushes for: a click has no length of its own, so what is bent in one go or held against is held long enough to give (not while one thing goes and the next comes). */
export const clickSteps = ({ phase, thing: { rule } }: GameState): number => ((phase === 'work' || phase === 'enter') && (rule === 'brisk' || rule === 'spring' || rule === 'heave') ? 50 : TAP_STEPS);

/** The keys that push: which way (1 the ends down), which half, and whether to and fro may choose the way itself. */
export const PUSH_KEYS: Record<string, { push: 1 | -1; side: -1 | 0 | 1; auto: boolean }> = {
  ' ': { push: 1, side: 0, auto: true }, Enter: { push: 1, side: 0, auto: true },
  ArrowDown: { push: 1, side: 0, auto: false }, ArrowUp: { push: -1, side: 0, auto: false },
  ArrowLeft: { push: 1, side: -1, auto: true }, ArrowRight: { push: 1, side: 1, auto: true },
  KeyS: { push: 1, side: 0, auto: false }, KeyW: { push: -1, side: 0, auto: false }, KeyA: { push: 1, side: -1, auto: true }, KeyD: { push: 1, side: 1, auto: true },
};
/** The key's name in that table (letters by their place on the keyboard, so other layouts keep the shape of the four). */
export const pushKey = (e: { key: string; code: string }): string | null => (e.key in PUSH_KEYS ? e.key : e.code in PUSH_KEYS ? e.code : null);

/** The two triggers (the kit's pad has no name for them) as one pull: the right one bends the ends down (to 1), the left one up (to -1). */
export function readTriggers(): number {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return 0;
  let most = 0;
  try { for (const g of navigator.getGamepads()) if (g?.connected) { const v = (g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0); if (Math.abs(v) > Math.abs(most)) most = v; } } catch { return 0; }
  return Math.abs(most) < 0.06 ? 0 : (Math.sign(most) * (Math.abs(most) - 0.06)) / 0.94;
}
const past = (v: number): number => Math.max(0, (Math.abs(v) - DEAD_ZONE) / (1 - DEAD_ZONE));

export class Hands {
  private grips: Grip[] = [];
  private keys: string[] = [];
  /** Keys that went down since the last step, and those let go before it: even the shortest press counts for one. */
  private fresh: string[] = [];
  private gone: string[] = [];
  private button = false;
  /** Steps the board's key has been down. */
  private held = 0;
  /** Steps a click without a press (a screen reader's, a switch's) still counts as a push. */
  private tap = 0;
  /** The step after such a push, or before one that starts over, at which nothing is pressed: the next click is a new push. */
  private lift = false;
  /** One of several things was touched (its place), for one step. */
  private take = -1;

  clear(): void { this.grips = []; this.keys = []; this.fresh = []; this.gone = []; this.button = false; this.tap = 0; this.lift = false; this.take = -1; }
  get holding(): boolean { return this.grips.length > 0; }

  /** A finger takes hold at (x, y); `cx` is the thing's middle. A third finger, or a palm, is not a hand. */
  grab(id: number, x: number, y: number, cx: number, near: boolean): boolean {
    if (this.grips.length >= 2 || this.grips.some((g) => g.id === id)) return false;
    this.grips.push({ id, x, y, dx: 0, dy: 0, side: x < cx ? -1 : 1, sign: 1, near });
    return true;
  }
  move(id: number, x: number, y: number): void {
    const g = this.grips.find((q) => q.id === id);
    if (!g) return;
    g.dx = x - g.x; g.dy = y - g.y;
    if (Math.abs(g.dy) > TURN) g.sign = g.dy < 0 ? -1 : 1;
  }
  release(id: number): void { this.grips = this.grips.filter((q) => q.id !== id); }
  /** Whether a finger lies over the crease, so the thing must be lifted clear of it. */
  get near(): boolean { return this.grips.some((g) => g.near); }

  keyDown(name: string): void { if (!this.keys.includes(name)) this.keys.push(name); this.fresh.push(name); this.gone = this.gone.filter((k) => k !== name); }
  keyUp(name: string): void { if (this.fresh.includes(name)) this.gone.push(name); else this.keys = this.keys.filter((k) => k !== name); }
  /** The board's key, down or up: one let go before it was seen to bend anything (a quick tap, down and up between two steps) bends on for as long as a click does. */
  press(on: boolean): void {
    if (on) this.held = 0;
    else if (this.button && this.held < TAP_STEPS) this.click(TAP_STEPS - this.held);
    this.button = on;
  }
  /** A click: a push of so many steps. One that comes while the last still runs lets it run, or (`anew`: that one is spent) starts over. */
  click(steps: number, anew = false): void { if (this.tap > 0 && !anew) return; this.lift ||= this.tap > 0; this.tap = steps; }
  pick(at: number): void { this.take = at; }

  /** One finger's pull in bends: up or down, and the two ends brought together. */
  private static pull(g: Grip, reach: number): number {
    const inward = g.near ? 0 : Math.max(0, g.side < 0 ? g.dx : -g.dx);
    return (g.dy + g.sign * inward * 0.6) / reach;
  }

  /** Writes what is held now into the game's input. `reach`: a finger's pixels to a bend. */
  write(i: Input, reach: number, pad: Pad | null, trigger: number): void {
    i.grip = false; i.raw = 0; i.push = 0; i.auto = true; i.side = 0; i.take = this.take; this.take = -1;
    if (this.grips.length) {
      let best = this.grips[0]!;
      for (const g of this.grips) if (Math.abs(Hands.pull(g, reach)) > Math.abs(Hands.pull(best, reach))) best = g;
      i.grip = true; i.raw = Hands.pull(best, reach); i.side = best.side;
      return;
    }
    const key = this.keys.length ? PUSH_KEYS[this.keys[this.keys.length - 1]!] : undefined;
    if (key) { i.push = key.push; i.side = key.side; i.auto = key.auto; }
    this.fresh = []; if (this.gone.length) { this.keys = this.keys.filter((k) => !this.gone.includes(k)); this.gone = []; }
    if (key) return;
    if (this.button) this.held++;
    if (this.lift) { this.lift = false; return; }
    if (this.button || this.tap > 0 || pad?.a || pad?.b) { if (this.tap > 0 && --this.tap === 0) this.lift = true; i.push = 1; return; }
    if (trigger) { i.grip = true; i.raw = trigger * STICK; return; }
    if (pad && (pad.x || pad.y)) {
      i.grip = true;
      // up and down bend it; to one side bends that half
      if (Math.abs(pad.x) > Math.abs(pad.y)) { i.raw = past(pad.x) * STICK; i.side = pad.x < 0 ? -1 : 1; } else i.raw = Math.sign(pad.y) * past(pad.y) * STICK;
    }
  }
}
