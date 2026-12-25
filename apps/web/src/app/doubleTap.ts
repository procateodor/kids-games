import { useLayoutEffect } from 'react';

/*
 * The second half of a double tap (small children tap everything twice). It landed on whatever the first half had put
 * under the finger: two taps on a game's way back went on through the hub to the front page (the logo stands where the
 * arrow was), two on „Filtre” set a filter nobody chose as the drawer slid up, a level's card and a counter's card
 * opened and shut again, and a window closed by its own backdrop. So a tap that follows another at once, in the same
 * place, does not press a page or a window that has only just come, nor undo what the first one opened. Any other key may
 * be tapped as fast as one likes.
 *
 * Only on the children's pages: a grown-up's forms (account, school, plans, back office) take every press as it is made.
 */

/** Taps closer than this, in time and in place, are one burst. */
const BURST_MS = 400;
const BURST_PX = 24;
/** For this long a new page does not take a tap in the place of the one that asked for it: an impatient second tap, on a slow device. */
const SETTLE_MS = 350;
/** However long the tapping goes on, the keys answer after this. */
const MOST_MS = 1500;

let last = { t: -Infinity, x: 0, y: 0 };
/** When the burst began and in which window (none: the page), and whether the press at hand carries it on. */
let burst = -Infinity;
let began: Element | null = null;
let again = false;
let turned = -Infinity;
let childs = true;

/** The front page, the games' pages and the games. */
const CHILDS = /^\/($|jocuri|joaca|cine)/;

const windowOf = (el: EventTarget | null) => (el instanceof Element ? el.closest('[role="dialog"], [role="alertdialog"]') : null);

const stray = (target: EventTarget | null, now: number): boolean => {
  if (!childs || !again || now - burst > MOST_MS || !(target instanceof Element)) return false;
  const over = windowOf(target);
  return burst < turned || (over !== null && over !== began)
    || !!target.closest('[aria-haspopup="dialog"][aria-expanded="true"], [data-slot$="-overlay"]');
};

function onDown(e: PointerEvent): void {
  if (!e.isPrimary) return;
  // (when the finger came down, not when the page got round to it: it may have been busy drawing what the first tap asked for)
  const now = e.timeStamp;
  again = Math.hypot(e.clientX - last.x, e.clientY - last.y) < BURST_PX
    && (now - last.t < BURST_MS || (last.t < turned && now - turned < SETTLE_MS));
  if (!again) { burst = now; began = windowOf(e.target); }
  last = { t: now, x: e.clientX, y: e.clientY };
  // (a window closes as its backdrop is pressed, before the click)
  if (stray(e.target, now)) e.stopPropagation();
}

function onClick(e: MouseEvent): void {
  // a key's or a controller's click has no pointer behind it
  if (e.detail === 0 || !stray(e.target, e.timeStamp)) return;
  e.preventDefault();
  e.stopPropagation();
}

/** Once, at the app's root: listens for the taps, and is told of every new page by its address. */
export function useDoubleTap(pathname: string): void {
  useLayoutEffect(() => {
    window.addEventListener('pointerdown', onDown, { capture: true });
    window.addEventListener('click', onClick, { capture: true });
    return () => { window.removeEventListener('pointerdown', onDown, { capture: true }); window.removeEventListener('click', onClick, { capture: true }); };
  }, []);
  useLayoutEffect(() => { turned = performance.now(); childs = CHILDS.test(pathname); }, [pathname]);
}
