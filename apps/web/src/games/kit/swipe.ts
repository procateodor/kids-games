import type { PointerEvent } from 'react';

/** A way a finger swipes: up, right, down, left. */
export type SwipeWay = 0 | 1 | 2 | 3;

/** A swipe is known once the finger has gone this far (CSS pixels: as long under a finger on a phone as on a tablet). */
const SWIPE_PX = 12;
/** A swipe on a slant, when the way it goes most leads nowhere: so far to the side, and no flatter than 25 degrees, and that side is meant. */
const SIDE_PX = 10;
const SLANT = Math.tan((25 * Math.PI) / 180);
/** Quicker than this (pixels a ms) a finger swipes: one step, however long the swipe. Slower, it drags, and may ask again. */
const FLICK = 0.4;
/** A finger that has not gone SWIPE_PX in this time does not swipe: it rests, and slips a little. */
const DRIFT_MS = 400;
/** What lifts sooner than this, and has gone no farther, was a tap (as kit/fingers.ts has it). */
const TAP_MS = 350;
const TAP_PX = 10;
/** A finger that lifts within a tap's time, not SWIPE_PX away but this far and at this pace (pixels a ms), flicked: no tap slips so quickly. */
const FLICK_PX = 7;
const FLICK_PACE = 0.25;

interface Stroke {
  /** Where it came down, when, and whether it may still be a tap. */
  x: number; y: number; at: number; tap: boolean;
  /** From where, and since when, the same way again is measured. */
  ax: number; ay: number; aAt: number;
  /** The farthest it went the last way asked: any other way counts from there. */
  fx: number; fy: number; last: SwipeWay | null;
  /** The last way asked led nowhere (the snake went that way already): bending off it is meant from 25 degrees on. */
  idle: boolean;
}

/** How far (dx, dy) goes one way. */
const along = (w: SwipeWay, dx: number, dy: number): number => (w === 0 ? -dy : w === 1 ? dx : w === 2 ? dy : -dx);

/**
 * Swipes on the board, the same in every game that is steered by them (D-272). Each finger is followed on its own, so a
 * palm that lands does not take the swipe from the one that steers, and one begun before the last has lifted counts. A
 * swipe is told while the finger still moves, and the stroke may go on from there: round a corner, back, or slowly on.
 */
export class Swipes {
  private on = new Map<number, Stroke>();

  press({ pointerId, clientX: x, clientY: y, timeStamp: at }: PointerEvent): void {
    this.on.set(pointerId, { x, y, at, tap: true, ax: x, ay: y, aAt: at, fx: x, fy: y, last: null, idle: false });
  }

  /**
   * A move. `ask` is called for each way the finger swipes, in order (one event of a slow device brings several points of
   * its path). `can`: whether a way leads anywhere now. `again`: how far the finger drags on, left or right, for one more
   * step the same way (up and down there is none: a long slow swipe up is one jump).
   */
  move(e: PointerEvent, ask: (w: SwipeWay) => void, can: (w: SwipeWay) => boolean, again = Infinity): void {
    const s = this.on.get(e.pointerId);
    if (!s) return;
    const path = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const p of path.length ? path : [e]) {
      const w = point(s, p.clientX, p.clientY, p.timeStamp, can, again);
      if (w === null) continue;
      // (this finger steers: any other that is down only rests there, and is no tap when it lifts)
      for (const other of this.on.values()) other.tap = false;
      ask(w);
    }
  }

  /** A finger lifted: whether it was a short tap, and no swipe. The shortest flicks are known only here, and are asked (`ask` and `can` as for a move). */
  lift(e: PointerEvent, ask: (w: SwipeWay) => void, can: (w: SwipeWay) => boolean): boolean {
    const s = this.on.get(e.pointerId);
    this.drop(e);
    const took = s ? e.timeStamp - s.at : 0;
    if (!s?.tap || took > TAP_MS) return false;
    const far = Math.hypot(e.clientX - s.x, e.clientY - s.y);
    if (far <= TAP_PX && (far < FLICK_PX || far / Math.max(1, took) < FLICK_PACE)) return true;
    const w = point(s, e.clientX, e.clientY, e.timeStamp, can, Infinity, FLICK_PX * Math.SQRT1_2);
    if (w !== null) { for (const other of this.on.values()) other.tap = false; ask(w); }
    return false;
  }

  /** A finger taken away (by a gesture of the phone's own): nothing comes of it. */
  drop(e: PointerEvent): void { this.on.delete(e.pointerId); }
}

/** One point of a finger's path: the way it asks for there, or null. `least`: how far it must have gone. */
function point(s: Stroke, x: number, y: number, at: number, can: (w: SwipeWay) => boolean, again: number, least = SWIPE_PX): SwipeWay | null {
  const from = () => { s.ax = x; s.ay = y; s.aAt = at; };
  const asked = (w: SwipeWay) => { from(); s.fx = x; s.fy = y; s.last = w; s.idle = !can(w); return w; };
  if (s.last !== null) {
    const far = along(s.last, x - s.fx, y - s.fy);
    const off = Math.abs(s.last % 2 ? y - s.fy : x - s.fx);
    if (far > 0 && !(s.idle && off >= SLANT * far)) { s.fx = x; s.fy = y; }
    const on = along(s.last, x - s.ax, y - s.ay);
    if (s.last % 2 && on >= again) {
      if (on / Math.max(1, at - s.aAt) < FLICK) return asked(s.last);
      from();
    }
  }
  const dx = x - s.fx;
  const dy = y - s.fy;
  const [wide, tall] = [Math.abs(dx), Math.abs(dy)];
  if (Math.max(wide, tall) < least) {
    if (s.last === null && at - s.aAt > DRIFT_MS) { from(); s.fx = x; s.fy = y; }
    return null;
  }
  const across: SwipeWay = dx > 0 ? 1 : 3;
  const upright: SwipeWay = dy > 0 ? 2 : 0;
  const [most, side] = wide > tall ? [across, upright] : [upright, across];
  const less = Math.min(wide, tall);
  if (!can(most) && can(side) && less >= SLANT * Math.max(wide, tall)) return less >= Math.min(SIDE_PX, least) ? asked(side) : null;
  return most === s.last ? null : asked(most);
}
