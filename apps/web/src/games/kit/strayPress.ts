import { useCallback, useLayoutEffect, useRef, type MouseEvent } from 'react';

/*
 * Presses meant for the game that land on a panel. A result comes up by itself, under a finger that is still tapping
 * (a puff, a jump, a bubble) or a key that is still held, and its main key has the focus: „Mai încearcă” was pressed
 * before the panel could be seen. The same with a double tap on „Nivelul următor”, whose second half pressed START on
 * the next level's panel. A press like that carries on from the ones before the panel; one made for the panel does not.
 */

/** Presses closer than this are one burst of tapping. */
const BURST_MS = 450;
/** A finger or a key that steers holds, lets go and lands again sooner than this: still the same steering. */
const LIFT_MS = 350;
/**
 * A result takes no press that began in its first half second, whoever was playing (D-246). It waited so only for one
 * who had pressed in the second before it, and a child who steers by one tap in a while, or by holding, had not: the
 * finger on its way to the next lane landed on „Mai încearcă”. Nobody reads the card and reaches its key that soon.
 */
const SETTLE_MS = 500;
/** However long the tapping goes on, the panel answers after this. */
const MOST_MS = 1500;

/** A click this long after the last press came from no press the page has seen. */
const UNSEEN_MS = 1000;
/** A click this soon after a finger or a key came up is that press's own, however long it was held. */
const OWN_MS = 150;

export interface Presses { last: number; burst: number; repeat: boolean; /** When a finger or a key last came up. */ up: number }
export const newPresses = (): Presses => ({ last: -Infinity, burst: -Infinity, repeat: false, up: -Infinity });

/** A press at `now`: `burst` is when the tapping it belongs to began. A held key's repeats carry on the press they came from. */
export function press(p: Presses, now: number, repeat = false): void {
  p.repeat = repeat;
  if (!repeat && now - p.last > BURST_MS && now - p.up > LIFT_MS) p.burst = now;
  p.last = now;
}

/** Whether a click at `now` on a panel that came up at `shown` was meant for what was there before it; `result`: not a start panel, which only waits out a double tap. */
export function isStray(p: Presses, shown: number, now: number, result = true): boolean {
  // a key held down since before the panel, until it has come up (or, let go in another window, has long been silent)
  const heldOn = now - p.up <= OWN_MS || (p.up < shown && now - p.last <= UNSEEN_MS);
  if (p.repeat && p.burst < shown && heldOn) return true;
  // (a click with no press before it is a controller's or a screen reader's: it began as it came)
  const began = now - p.last > UNSEEN_MS && now - p.up > OWN_MS ? now : p.last;
  if (result && began - shown < SETTLE_MS) return true;
  return now - shown < MOST_MS && p.burst < shown && p.last > shown && now - p.last < BURST_MS;
}

const presses = newPresses();
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => press(presses, performance.now()), { capture: true, passive: true });
  for (const t of ['pointerup', 'pointercancel', 'keyup'] as const) window.addEventListener(t, () => { presses.up = performance.now(); }, { capture: true, passive: true });
  window.addEventListener('keydown', (e) => press(presses, performance.now(), e.repeat), { capture: true, passive: true });
}

/** No press seen yet, as on a page just opened. For the tests (test/setup.ts), which move the clock back between them. */
export const forgetPresses = (): void => { Object.assign(presses, newPresses()); };

/**
 * A press the page is told of in no event of its own: a controller's key, which presses a panel's key through
 * `click()`. Whoever reads the controller says so here, before that click.
 */
export const notePress = (): void => press(presses, performance.now());

/** For a panel that comes up by itself: its `onClickCapture`, which drops the clicks that were not meant for it. */
export function useStrayPress(result: boolean): (e: MouseEvent) => void {
  const shown = useRef(0);
  useLayoutEffect(() => { shown.current = performance.now(); }, []);
  return useCallback((e: MouseEvent) => {
    const now = performance.now();
    // a clock that went back says nothing about the press: the panel answers
    if (now < shown.current || !isStray(presses, shown.current, now, result)) return;
    e.preventDefault();
    e.stopPropagation();
  }, [result]);
}
