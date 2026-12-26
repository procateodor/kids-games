/*
 * A gamepad, where one is plugged in (D-183): the standard layout's stick and cross as one direction, and three keys
 * (A, B, start). Read on demand, into one object that is written in place, so a game may ask every step. A browser
 * shows a pad only after one of its keys has been pressed on the page, so nothing here ever asks for permission.
 *
 * `usePad` is the whole of it for a play component: `useGameSession` calls it for its games, and a game with a
 * component of its own calls it itself.
 */

import type * as PadPanel from './padPanel';
import { useEffect, useRef } from 'react';
import { useHalf, type Half } from './duel';
import { notePress } from './strayPress';
import type { Phase } from './types';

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
/** Under this a pushed stick counts as let go: a hand that trembles at the edge does not push again and again. */
const LET_GO = 0.4;

const PAD: Pad = { x: 0, y: 0, a: false, b: false, start: false };
const axis = (v: number | undefined): number => (v === undefined || Math.abs(v) < DEAD_ZONE ? 0 : Math.max(-1, Math.min(1, v)));
const down = (b: GamepadButton | undefined): boolean => !!b && (b.pressed || b.value > 0.5);

/** Which of the pads the last reading was of. */
let read = -1;

/** The connected pad as it is now (of several, the first one in use), or null when there is none. The object returned is reused: read it, do not keep it. `half`: where two play at once the first pad is the left one's, the second the right one's. */
export function readPad(half?: Half | null): Pad | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
  let pads: ReturnType<Navigator['getGamepads']>;
  try { pads = navigator.getGamepads(); } catch { return null; }
  let found = false;
  let nth = 0;
  for (const g of pads) {
    if (!g || !g.connected || (half && (half.side === 'left' ? 0 : 1) !== nth++)) continue;
    const b = g.buttons;
    // the cross (keys 12 to 15 of the standard layout) wins over the stick
    const dx = (down(b[15]) ? 1 : 0) - (down(b[14]) ? 1 : 0);
    const dy = (down(b[13]) ? 1 : 0) - (down(b[12]) ? 1 : 0);
    PAD.x = dx || axis(g.axes[0]);
    PAD.y = dy || axis(g.axes[1]);
    PAD.a = down(b[0]);
    PAD.b = down(b[1]) || down(b[2]);
    PAD.start = down(b[9]);
    found = true;
    read = g.index;
    if (PAD.x || PAD.y || PAD.a || PAD.b || PAD.start) break; // an idle pad does not hide the one that is played with
  }
  return found ? PAD : null;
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
    const far = was[k] ? LET_GO : PUSHED;
    const now = k === 'a' ? pad.a : k === 'b' ? pad.b : k === 'start' ? pad.start
      : k === 'left' ? pad.x < -far : k === 'right' ? pad.x > far : k === 'up' ? pad.y < -far : pad.y > far;
    if (now && !was[k]) PRESSED.push(k);
    was[k] = now;
  }
  return PRESSED;
}

/** What the controller calls itself, or null with none: its make says what is printed on its keys (kit/padHints.ts). */
export function padName(): string | null {
  try { return navigator.getGamepads?.().find((p) => p?.connected)?.id ?? null; } catch { return null; }
}

/** The page's focus ring for a controller (D-133): lit by a push, out again when the focus is on nothing. A ring that Tab lit is left alone. */
export function padRing(on: boolean): void {
  const mark = document.documentElement.dataset;
  if (on) mark.focusRing ??= 'pad'; else if (mark.focusRing === 'pad') delete mark.focusRing;
}

/** The keys that are up: what a reader of the pad begins from. */
export const NO_KEYS: Readonly<Record<PadButton, boolean>> = { a: false, b: false, start: false, left: false, right: false, up: false, down: false };
export const WAYS: Partial<Record<PadButton, readonly [number, number]>> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
/** Whether a push is the lesser half of a stick held aslant: a panel takes one way at a time. */
export const aslant = (pad: Pad, b: PadButton): boolean => {
  const way = WAYS[b];
  return !!way && (way[0] ? Math.abs(pad.y) > Math.abs(pad.x) : Math.abs(pad.x) >= Math.abs(pad.y));
};

/** The part that moves about a panel (kit/padPanel.ts): fetched with the first controller, so a game does not carry it. */
let panels: typeof PadPanel | null = null;
export const loadPanels = async (): Promise<typeof PadPanel> => (panels ??= await import('./padPanel'));
const onPanel = (b: PadButton, intro: boolean): void => {
  const at = document.activeElement;
  // A presses what has the focus and waits for nothing. (A window of the app over the game keeps the ring: the focus stays among its keys.)
  if (b === 'a' && (at instanceof HTMLButtonElement || at instanceof HTMLAnchorElement)) {
    if (!at.closest('[role="dialog"][data-slot]')) padRing(false);
    at.click();
    return;
  }
  if (panels) panels.onPanel(b, intro); else void loadPanels().then((m) => m.onPanel(b, intro), () => undefined);
};

/** What a play component tells `usePad`; the functions are read fresh each time, so they may close over a render. */
export interface PadUse {
  /** The phase now (a ref's value, not a render's). */
  phase(): Phase;
  pause(): void;
  resume(): void;
  /** A key went down while the board is live, playing or in the countdown (the directions too, once each push). */
  press?(button: PadButton, phase: Phase): void;
  /**
   * What is held now, for a game that holds: told every frame while the board is live, and null while it is not, or
   * when the pad has gone, so nothing stays held through a pause. The pad is reused: read it, do not keep it.
   */
  hold?(pad: Pad | null): void;
}

/**
 * A gamepad for a play component, where one is plugged in: its keys once each time they go down (start pauses and
 * resumes; on a panel, the directions move the focus, A presses what has it, at first the panel's main key, start
 * presses the main key and B goes back). A key held since before the game was shown is not a press in it. Nothing runs
 * until a pad says it is there. Call it once, beside the key listener, and do in `press` what a key press does, or in `hold` what
 * a held key does:
 *
 *   usePad({ phase: () => phaseRef.current, pause, resume, press: (b) => { if (b === 'left') turn(-1); } });
 */
export function usePad(use: PadUse): void {
  const latest = useRef(use);
  latest.current = use;
  const was = useRef<Record<PadButton, boolean>>({ ...NO_KEYS });
  // the pad the run is played with (a key of it was the last thing pressed in the play), or null
  const held = useRef<number | null>(null);
  const half = useHalf();
  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    let raf = 0;
    const poll = () => {
      raf = requestAnimationFrame(poll);
      const pad = readPad(half);
      if (!pad) { latest.current.hold?.(null); return; }
      const ph = latest.current.phase();
      const armed = ph === 'playing' || ph === 'countdown';
      latest.current.hold?.(armed ? pad : null);
      for (const b of padPressed(pad, was.current)) {
        // (a pad sends the page no event of its own: a result would not know that these keys were meant for the play)
        notePress();
        if (b === 'start' && armed) { padRing(false); latest.current.pause(); continue; }
        if (ph === 'paused' && (b === 'start' || b === 'b')) { padRing(false); latest.current.resume(); continue; }
        // (nor would the number of the 3-2-1, which answers every press)
        if (ph === 'countdown') window.dispatchEvent(new Event('padpress'));
        if (armed) { held.current = read; latest.current.press?.(b, ph); continue; }
        // (between two rounds, side by side: each one's own panel, and not the one place the focus is at)
        if (half && ph !== 'paused') { half.pad(b); continue; }
        if (!aslant(pad, b)) onPanel(b, ph === 'intro');
      }
    };
    const on = () => { void loadPanels().catch(() => undefined); if (!raf) raf = requestAnimationFrame(poll); };
    const off = (e: Event) => {
      const none = !readPad(half);
      if (none) { cancelAnimationFrame(raf); raf = 0; latest.current.hold?.(null); }
      // its battery is flat, or its cable came out: the run waits for the child instead of going on without a hand on it
      // (another pad may still lie there: it is the one in the hand that counts)
      const ph = latest.current.phase();
      if (held.current !== null && (none || (e as GamepadEvent).gamepad?.index === held.current) && (ph === 'playing' || ph === 'countdown')) latest.current.pause();
    };
    // (a finger or a key since: the pad only lies there)
    const other = () => { held.current = null; };
    window.addEventListener('pointerdown', other, true);
    window.addEventListener('keydown', other, true);
    window.addEventListener('gamepadconnected', on);
    window.addEventListener('gamepaddisconnected', off);
    const pad = readPad(half);
    // what is held now was pressed on the page before, or in the level before: it opened this game and does not start it too
    if (pad) { padPressed(pad, was.current); on(); }
    return () => { cancelAnimationFrame(raf); window.removeEventListener('gamepadconnected', on); window.removeEventListener('gamepaddisconnected', off); window.removeEventListener('pointerdown', other, true); window.removeEventListener('keydown', other, true); };
  }, [half]);
}
