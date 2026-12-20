import { useEffect, useRef, useState, type RefObject } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import type { CalloutTone } from './Overlays';
import type { GameSound } from './sound';

/*
 * How a game runs, the same for every game (D-143; taken out of Snake as it was): the loop (fixed simulation steps,
 * drawn at the display's rate), the 3-2-1 before every start and resume, the pause on leaving the window, the board's
 * canvas kept to its box and to the theme, the sound with the app's mute, and the two ways a game speaks (a callout
 * over the board, a line for screen readers). Each is a small hook with plain inputs; the game keeps its own state.
 */

/** A frame never simulates more than this much time, so a tab that was away does not fast-forward. */
export const MAX_FRAME_MS = 250;
/** At most this many steps in one frame: a slow device falls behind rather than freezing. */
export const MAX_STEPS_PER_FRAME = 4;
/** How long each of 3, 2, 1 shows, and how long the last word („Hai!”) does. */
export const COUNT_MS = 600;
export const GO_MS = 350;
/** The pause between the end of a run and its result panel: shorter after a win, longer so a crash can be seen. */
export const RESULT_DELAY_MS = { won: 700, lost: 1100 } as const;

/** The loop's clock for one run: time owed to the simulation, the last frame's time (0 = not running), and how far between two steps the frame is. */
export interface LoopClock { acc: number; last: number; alpha: number }
export const newClock = (): LoopClock => ({ acc: 0, last: 0, alpha: 1 });

export interface GameLoop {
  /** The current run's clock; null before a run exists (nothing steps, nothing is drawn). */
  clock(): LoopClock | null;
  /** Whether the simulation advances: the phase is `playing` and the run is not over. */
  running(): boolean;
  /** The fixed step in ms, read before every step (a game may speed up as it goes). */
  stepMs(): number;
  /** One step of the simulation. */
  step(now: number): void;
  /** The run ended during this frame's steps (called once, before the frame is drawn). */
  ended(): void;
  /** After a running frame's steps, `steps` of them taken (0 when none was due): the place to refresh the bar. */
  after?(now: number, steps: number): void;
  /** Every frame, running or not: `alpha` is how far the frame is between the last step and the next (1 when stopped). */
  draw(alpha: number, now: number): void;
}

/**
 * The loop: every animation frame adds the time passed (capped) to the clock, takes the fixed steps that are due (a few
 * at most), and draws. The callbacks are read fresh each frame, so they may close over the latest props and state; the
 * loop itself lives for the component's lifetime.
 */
export function useGameLoop(loop: GameLoop) {
  const latest = useRef(loop);
  latest.current = loop;
  useEffect(() => {
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const l = latest.current;
      const c = l.clock();
      if (!c) return;
      if (l.running()) {
        const dt = c.last ? Math.min(MAX_FRAME_MS, now - c.last) : 0;
        c.last = now;
        c.acc += dt;
        let steps = 0;
        // the phase cannot change inside a frame, so `running` here asks only whether the run has ended
        while (c.acc >= l.stepMs() && l.running() && steps < MAX_STEPS_PER_FRAME) {
          c.acc -= l.stepMs();
          l.step(now);
          steps++;
        }
        const over = !l.running();
        if (over) { c.acc = 0; l.ended(); }
        c.alpha = over ? 1 : c.acc / l.stepMs();
        l.after?.(now, steps);
      } else {
        c.last = 0;
      }
      l.draw(c.alpha, now);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
}

/**
 * 3, 2, 1, go: while `active`, counts `count` down from 3 with a blip each, says `go` at 0 (a higher blip, and
 * `onGo` for the screen reader's line), then calls `onDone`, which starts the play.
 */
export function useCountdown({ active, count, setCount, sound, go, onGo, onDone }: {
  active: boolean; count: number; setCount(n: number): void; sound: GameSound; go: string; onGo(word: string): void; onDone(): void;
}) {
  const latest = useRef({ setCount, onGo, onDone });
  latest.current = { setCount, onGo, onDone };
  useEffect(() => {
    if (!active) return;
    if (count === 3) sound.count(false);
    const id = window.setTimeout(() => {
      const l = latest.current;
      if (count > 1) { l.setCount(count - 1); sound.count(false); }
      else if (count === 1) { l.setCount(0); sound.count(true); l.onGo(go); }
      else l.onDone();
    }, count === 0 ? GO_MS : COUNT_MS);
    return () => window.clearTimeout(id);
  }, [active, count, sound, go]);
}

/** Leaving the window or the tab pauses. `pause` is read fresh, so it may close over the latest state. */
export function usePauseOnLeave(pause: () => void) {
  const latest = useRef(pause);
  latest.current = pause;
  useEffect(() => {
    const away = () => latest.current();
    const vis = () => { if (document.visibilityState === 'hidden') latest.current(); };
    window.addEventListener('blur', away);
    document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('blur', away); document.removeEventListener('visibilitychange', vis); };
  }, []);
}

/** A key press that belongs to a field being typed in, not to the game. */
export const isTyping = (e: KeyboardEvent): boolean => {
  const target = e.target as HTMLElement | null;
  return !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
};
/** Escape pauses and resumes from anywhere; Space and P too, except on a focused key (where Space presses the key). */
export const isPauseKey = (e: KeyboardEvent): boolean =>
  e.key === 'Escape' || ((e.key === ' ' || e.key === 'p' || e.key === 'P') && (e.target as HTMLElement | null)?.tagName !== 'BUTTON');

/** What a mounted board answers to: its box changed size, the theme changed, it is going away. */
export interface Board {
  resize(width: number, height: number, dpr: number): void;
  /** Read the colours (and the font) again. */
  retheme(): void;
  dispose?(): void;
}

/**
 * The board's canvas kept to its box and to the theme. `mount` builds the game's renderer on the canvas once (null when
 * it cannot, as where there is no 2D canvas: the board stays blank and the rest of the game still works); from then on
 * the board is resized with its container, and re-themed when the brand or light and dark change while playing.
 */
export function useBoard(wrap: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>, mount: (canvas: HTMLCanvasElement, el: HTMLElement) => Board | null) {
  const make = useRef(mount);
  make.current = mount;
  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const board = make.current(cv, el);
    if (!board) return;
    const size = () => board.resize(el.clientWidth, el.clientHeight, window.devicePixelRatio || 1);
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    // the theme (brand, light or dark) can change while playing: read the colours again
    const mo = new MutationObserver(() => board.retheme());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-brand', 'data-theme'] });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-brand'] });
    return () => { ro.disconnect(); mo.disconnect(); board.dispose?.(); };
    // once: the refs are stable and `mount` is read through a ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * The game's sound, tied to the app's mute and effects volume (read fresh for every blip), and the bar's sound key:
 * turning the sound on plays a click, so the change is heard.
 */
export function useGameSound<S extends GameSound>(create: (level: () => number) => S): { sound: S; muted: boolean; toggleSound(): void } {
  const muted = useSettings((s) => s.muted);
  const sfxVolume = useSettings((s) => s.sfxVolume);
  const setSetting = useSettings((s) => s.set);
  const volume = useRef(0);
  volume.current = muted ? 0 : sfxVolume;
  const [sound] = useState(() => create(() => volume.current));
  useEffect(() => () => sound.dispose(), [sound]);
  const toggleSound = () => {
    setSetting('muted', !muted);
    sound.unlock();
    if (muted) window.setTimeout(() => sound.click(), 30);
  };
  return { sound, muted, toggleSound };
}

/** The line read out by screen readers (a polite live region): at most one every 3.5 s, unless `force`d. */
export function useAnnouncer(): { said: string; say(text: string, force?: boolean): void } {
  const [said, setSaid] = useState('');
  const last = useRef(0);
  const say = (text: string, force = false) => {
    const now = performance.now();
    if (!force && now - last.current < 3500) return;
    last.current = now;
    setSaid(text);
  };
  return { said, say };
}

export interface CalloutState { text: string; tone: CalloutTone; id: number }

/** A short message over the board that goes away by itself after 1.3 s (see `Callout`). */
export function useCallout(): { callout: CalloutState | null; shout(text: string, tone: CalloutTone): void; clear(): void } {
  const [callout, setCallout] = useState<CalloutState | null>(null);
  const id = useRef(0);
  useEffect(() => {
    if (!callout) return;
    const timer = window.setTimeout(() => setCallout(null), 1300);
    return () => window.clearTimeout(timer);
  }, [callout]);
  return { callout, shout: (text, tone) => setCallout({ text, tone, id: ++id.current }), clear: () => setCallout(null) };
}
