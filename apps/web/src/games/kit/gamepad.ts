/*
 * A gamepad, where one is plugged in (D-183): the standard layout's stick and cross as one direction, and three keys
 * (A, B, start). Read on demand, into one object that is written in place, so a game may ask every step. A browser
 * shows a pad only after one of its keys has been pressed on the page, so nothing here ever asks for permission.
 *
 * `usePad` is the whole of it for a play component: `useGameSession` calls it for its games, and a game with a
 * component of its own calls it itself.
 */

import { useEffect, useRef } from 'react';
import { focusStops, topPanel } from './focus';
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

/** The connected pad as it is now (of several, the first one in use), or null when there is none. The object returned is reused: read it, do not keep it. */
export function readPad(): Pad | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
  let pads: ReturnType<Navigator['getGamepads']>;
  try { pads = navigator.getGamepads(); } catch { return null; }
  let found = false;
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
    found = true;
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

/**
 * The page's focus ring for a pad (the library's `data-focus-ring`, which Tab sets and a pointer clears): a push on a
 * panel lights it, as nothing else told that „De la capăt” had the focus and no longer „Continuă”; any other key of the
 * pad puts it out, so no ring comes up by itself on the next panel (D-133). A ring that Tab lit is left alone.
 */
function padRing(on: boolean): void {
  const mark = document.documentElement.dataset;
  if (on) mark.focusRing ??= 'pad'; else if (mark.focusRing === 'pad') delete mark.focusRing;
}

/** A pad's key on a panel: the directions go from key to key, round and round; A presses the one that has the focus. */
function onPanel(b: PadButton): void {
  const panel = topPanel();
  const at = document.activeElement;
  if (b === 'a' && (at instanceof HTMLButtonElement || at instanceof HTMLAnchorElement)) { padRing(false); at.click(); return; }
  if (!panel || b === 'b') return;
  const stops = focusStops(panel);
  if (!stops.length) return;
  const i = at instanceof HTMLElement ? stops.indexOf(at) : -1;
  const step = b === 'left' || b === 'up' ? -1 : 1;
  padRing(true);
  stops[i < 0 ? 0 : (i + step + stops.length) % stops.length]!.focus();
}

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
 * resumes; on a panel, the directions move the focus and A presses what has it, at first the panel's main key). Nothing runs until a pad
 * says it is there. Call it once, beside the key listener, and do in `press` what a key press does, or in `hold` what
 * a held key does:
 *
 *   usePad({ phase: () => phaseRef.current, pause, resume, press: (b) => { if (b === 'left') turn(-1); } });
 */
export function usePad(use: PadUse): void {
  const latest = useRef(use);
  latest.current = use;
  const was = useRef<Record<PadButton, boolean>>({ a: false, b: false, start: false, left: false, right: false, up: false, down: false });
  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    let raf = 0;
    const poll = () => {
      raf = requestAnimationFrame(poll);
      const pad = readPad();
      if (!pad) { latest.current.hold?.(null); return; }
      const ph = latest.current.phase();
      const armed = ph === 'playing' || ph === 'countdown';
      latest.current.hold?.(armed ? pad : null);
      for (const b of padPressed(pad, was.current)) {
        // (a pad sends the page no event of its own: a result would not know that these keys were meant for the play)
        notePress();
        if (b === 'start') { padRing(false); if (armed) latest.current.pause(); else if (ph === 'paused') latest.current.resume(); continue; }
        if (armed) { latest.current.press?.(b, ph); continue; }
        onPanel(b);
      }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(poll); };
    const off = () => { if (!readPad()) { cancelAnimationFrame(raf); raf = 0; latest.current.hold?.(null); } };
    window.addEventListener('gamepadconnected', on);
    window.addEventListener('gamepaddisconnected', off);
    if (readPad()) on();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('gamepadconnected', on); window.removeEventListener('gamepaddisconnected', off); };
  }, []);
}
