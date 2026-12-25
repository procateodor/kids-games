import { useCallback, useLayoutEffect, useRef, type MouseEvent } from 'react';

/*
 * Presses meant for the game that land on a panel. A result comes up by itself, under a finger that is still tapping
 * (a puff, a jump, a bubble) or a key that is still held, and its main key has the focus: „Mai încearcă” was pressed
 * before the panel could be seen. The same with a double tap on „Nivelul următor”, whose second half pressed START on
 * the next level's panel. A press like that carries on from the ones before the panel; one made for the panel does not.
 */

/** Presses closer than this are one burst of tapping. */
const BURST_MS = 450;
/** For this long a result does not take a press from someone who was pressing just before it came. */
const SETTLE_MS = 350;
/** „Just before”: the last press no longer than this before the panel. */
const BEFORE_MS = 900;
/** However long the tapping goes on, the panel answers after this. */
const MOST_MS = 1500;

/** A click this long after the last press came from no press the page has seen. */
const UNSEEN_MS = 1000;

export interface Presses { last: number; burst: number; repeat: boolean }
export const newPresses = (): Presses => ({ last: -Infinity, burst: -Infinity, repeat: false });

/** A press at `now`: `burst` is when the tapping it belongs to began. A held key's repeats carry on the press they came from. */
export function press(p: Presses, now: number, repeat = false): void {
  p.repeat = repeat;
  if (!repeat && now - p.last > BURST_MS) p.burst = now;
  p.last = now;
}

/** Whether a click at `now` on a panel that came up at `shown` was meant for what was there before it; `before` is the last press ahead of the panel; `result`: not a start panel, which only waits out a double tap. */
export function isStray(p: Presses, shown: number, before: number, now: number, result = true): boolean {
  // a key held down since before the panel
  if (p.repeat && p.burst < shown) return true;
  const since = now - shown;
  if (result && since < SETTLE_MS && shown - before < BEFORE_MS) return true;
  return since < MOST_MS && p.burst < shown && p.last > shown && now - p.last < BURST_MS;
}

const presses = newPresses();
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => press(presses, performance.now()), { capture: true, passive: true });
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
  const shown = useRef({ at: 0, before: -Infinity });
  useLayoutEffect(() => { shown.current = { at: performance.now(), before: presses.last }; }, []);
  return useCallback((e: MouseEvent) => {
    const now = performance.now();
    // a clock that went back says nothing about the press: the panel answers
    if (now < shown.current.at) return;
    // (a click with no press before it is a controller's: a result does not take one at once)
    const unseen = result && now - presses.last > UNSEEN_MS && now - shown.current.at < SETTLE_MS;
    if (!unseen && !isStray(presses, shown.current.at, shown.current.before, now, result)) return;
    e.preventDefault();
    e.stopPropagation();
  }, [result]);
}
