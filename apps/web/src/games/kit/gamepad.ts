/*
 * A gamepad, where one is plugged in (D-183): the standard layout's stick and cross as one direction, and three keys
 * (A, B, start). Read on demand, into one object that is written in place, so a game may ask every step. A browser
 * shows a pad only after one of its keys has been pressed on the page, so nothing here ever asks for permission.
 */

export interface Pad {
  /** The left stick or the cross: -1 (left, up) to 1 (right, down), 0 inside the dead zone. */
  x: number;
  y: number;
  a: boolean;
  b: boolean;
  start: boolean;
}
export type PadButton = 'a' | 'b' | 'start' | 'left' | 'right' | 'up' | 'down';

/** A stick at rest is rarely at 0: under this it counts as still. */
export const DEAD_ZONE = 0.28;
/** Past this a stick counts as pushed, for the directions told once per push. */
const PUSHED = 0.55;

const PAD: Pad = { x: 0, y: 0, a: false, b: false, start: false };
const axis = (v: number | undefined): number => (v === undefined || Math.abs(v) < DEAD_ZONE ? 0 : Math.max(-1, Math.min(1, v)));
const down = (b: GamepadButton | undefined): boolean => !!b && (b.pressed || b.value > 0.5);

/** The first connected pad as it is now, or null when there is none. The object returned is reused: read it, do not keep it. */
export function readPad(): Pad | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
  let pads: ReturnType<Navigator['getGamepads']>;
  try { pads = navigator.getGamepads(); } catch { return null; }
  for (const g of pads) {
    if (!g || !g.connected) continue;
    const b = g.buttons;
    // the cross (keys 12 to 15 of the standard layout) wins over the stick
    const dx = (down(b[15]) ? 1 : 0) - (down(b[14]) ? 1 : 0);
    const dy = (down(b[13]) ? 1 : 0) - (down(b[12]) ? 1 : 0);
    PAD.x = dx || axis(g.axes[0]);
    PAD.y = dy || axis(g.axes[1]);
    PAD.a = down(b[0]);
    PAD.b = down(b[1]) || down(b[2]);
    PAD.start = down(b[9]);
    return PAD;
  }
  return null;
}

const ORDER: readonly PadButton[] = ['a', 'b', 'start', 'left', 'right', 'up', 'down'];
const PRESSED: PadButton[] = [];

/**
 * The keys that went down since `was` was last written (the directions count as keys: once each time the stick or the
 * cross is pushed). `was` is updated in place; the list returned is reused.
 */
export function padPressed(pad: Pad, was: Record<PadButton, boolean>): readonly PadButton[] {
  PRESSED.length = 0;
  for (const k of ORDER) {
    const now = k === 'a' ? pad.a : k === 'b' ? pad.b : k === 'start' ? pad.start
      : k === 'left' ? pad.x < -PUSHED : k === 'right' ? pad.x > PUSHED : k === 'up' ? pad.y < -PUSHED : pad.y > PUSHED;
    if (now && !was[k]) PRESSED.push(k);
    was[k] = now;
  }
  return PRESSED;
}
