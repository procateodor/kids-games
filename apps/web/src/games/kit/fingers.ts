import type { PointerEvent } from 'react';
import { isThere } from './duel';

/** A finger that wanders less than this has not moved: it taps, or it only rests (pixels). */
export const SLOP = 10;

/** A press longer than this is no tap: something rests there. */
const TAP_MS = 350;

/** Two hands that take turns are down together no longer than this. */
const HAND_MS = 500;

/** A finger (or the mouse, pressed) on the board: where it came down on the page, and whether it has moved since. */
export interface Finger { type: string; x: number; y: number; moved: boolean; at: number }

/**
 * Which finger has the game, in a game played with one (D-210). The one that began keeps it: a palm that lands beside
 * it neither steers, fires nor ends its drag. A finger that never moved is only resting there, though (a hand on the
 * tablet's edge), so another one that slides takes the game from it, and so does one still down when the first has
 * lifted. Taking over is by sliding, never by landing; only two hands that take turns need no slide (`next`).
 */
export class Fingers {
  private down = new Map<number, Finger>();
  private lead: number | null = null;
  /** The finger that came down last while the one that has just lifted had the game. */
  private heir: number | null = null;

  /** A press on the board. True: this finger has the game. */
  press(e: PointerEvent): boolean {
    // one whose lifting was never heard: any other of its kind when this is the first of it on the glass, or one the browser knows nothing of
    for (const [id, f] of this.down) if ((e.isPrimary && f.type === e.pointerType) || !isThere(id, e.currentTarget)) this.forget(id);
    this.down.set(e.pointerId, { type: e.pointerType, x: e.clientX, y: e.clientY, moved: false, at: e.timeStamp });
    this.lead ??= e.pointerId;
    return this.lead === e.pointerId;
  }

  /** A move: the finger when it has the game (from now on, perhaps), null for any other. */
  move(e: PointerEvent): Finger | null {
    const f = this.down.get(e.pointerId);
    if (!f) return null;
    if (!f.moved && Math.hypot(e.clientX - f.x, e.clientY - f.y) > SLOP) f.moved = true;
    if (this.lead !== e.pointerId) {
      if (!f.moved || (this.lead !== null && this.down.get(this.lead)?.moved)) return null;
      this.lead = e.pointerId;
    }
    return f;
  }

  /** A finger lifted or taken away: the finger when it had the game, null for any other. */
  lift(e: PointerEvent): Finger | null {
    const f = this.lead === e.pointerId ? this.down.get(e.pointerId) ?? null : null;
    const last = [...this.down.keys()].at(-1);
    this.heir = f && last !== undefined && last !== e.pointerId ? last : null;
    this.forget(e.pointerId);
    return f;
  }

  /** Whether a finger about to lift made a short tap of its own beside the one that has the game, which has not moved: the other hand's. */
  tapped(e: PointerEvent): boolean {
    const f = this.down.get(e.pointerId);
    return !!f && this.lead !== null && this.lead !== e.pointerId && !f.moved && e.timeStamp - f.at < TAP_MS && !this.down.get(this.lead)?.moved;
  }

  /**
   * After the finger that had the game has lifted: one that came down after it, just before that, has the game now without
   * having to slide (the other hand's turn; a palm at rest was there first, or has long been). Null when there is none.
   */
  next(e: PointerEvent): Finger | null {
    const f = this.heir === null ? undefined : this.down.get(this.heir);
    if (!f || this.lead !== null || e.timeStamp - f.at > HAND_MS) return null;
    this.lead = this.heir;
    return f;
  }

  /** Whether a finger has the game now. */
  get busy(): boolean { return this.lead !== null; }

  /** Nothing is down any more, as far as the game goes (a pause). */
  clear(): void { this.down.clear(); this.lead = null; }

  private forget(id: number): void {
    this.down.delete(id);
    if (this.lead === id) this.lead = null;
  }
}

/** A small child's tap also takes its time. */
const WOBBLE_MS = 500;

/** A child's tap wanders further than a tap should: a press this short that ended this near is still one, where its game found nothing to do with it as a drag. Ask it of a lift only, never of a touch taken away. */
export const wobbled = (f: { x: number; y: number; at: number }, e: { clientX: number; clientY: number; timeStamp: number }): boolean => e.timeStamp - f.at < WOBBLE_MS && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 24;
