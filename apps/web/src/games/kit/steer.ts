import { focusStops } from './focus';

/*
 * Going from key to key with a controller (D-183): a push moves the focus to the nearest key in that direction, on the
 * app's pages (screens/pagePad.ts) and in a game's panels (kit/gamepad.ts). It is measured from where the keys really
 * are, so no page has to say how it is laid out. A page may mark three things:
 *   data-pad-start  where the first push lands (the first game of the hub);
 *   data-pad-back   the key B presses; inside a `data-pad-step`, only while the focus is in there (a camp that is open);
 *   data-pad-side   a small key on a card's corner: going down a list passes it, a push to the side reaches it.
 */

/** The page's focus ring for a controller (D-133): lit by a push, out again when the focus is on nothing. A ring that Tab lit is left alone. */
export function padRing(on: boolean): void {
  const mark = document.documentElement.dataset;
  if (on) mark.focusRing ??= 'pad'; else if (mark.focusRing === 'pad') delete mark.focusRing;
}

const seen = (el: Element): boolean => !el.closest('[aria-hidden="true"]') && (el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true);
/** The keys of a page or a panel that can be reached now, in order. */
export const keysOf = (scope: Element): HTMLElement[] => focusStops(scope).filter(seen);

/** What has the focus, where it stands for a place in `scope`: not the page, a panel as a whole or a page's title. */
export function placeIn(scope: Element): HTMLElement | null {
  const at = document.activeElement;
  return at instanceof HTMLElement && at !== document.body && at !== scope && at.tagName !== 'H1' && scope.contains(at) ? at : null;
}

/** The bar that floats over the page and holds this key (a phone's tabs, a pinned header), if one does. */
function barOf(el: Element, scope: Element): Element | null {
  for (let n: Element | null = el; n && n !== scope && n !== document.body; n = n.parentElement) {
    const { position, top } = getComputedStyle(n);
    if (position === 'fixed') return n;
    // (a header that is not pinned yet is a part of the page like any other, and so is a column that stays in view)
    if (position === 'sticky' && n.tagName !== 'ASIDE' && (top === 'auto' || Math.abs(n.getBoundingClientRect().top - parseFloat(top)) < 1.5)) return n;
  }
  return null;
}

/** The nearest of `keys` in a direction from `from`, by the gap to it, with one that is off to the side counted as farther. */
export function nearest(keys: readonly HTMLElement[], at: Element | null, from: DOMRect, dx: number, dy: number, scope: Element): HTMLElement | null {
  const found: { el: HTMLElement; cost: number }[] = [];
  for (const el of keys) {
    if (el === at || (dy > 0 && el.hasAttribute('data-pad-side'))) continue;
    const b = el.getBoundingClientRect();
    // (nor a link that waits above the page's top until Tab brings it in)
    if ((!b.width && !b.height) || (scope === document.body && b.bottom + window.scrollY <= 0)) continue;
    const acrossX = b.left + b.width / 2 - from.left - from.width / 2;
    const acrossY = b.top + b.height / 2 - from.top - from.height / 2;
    const gapX = Math.max(b.left - from.right, from.left - b.right);
    const gapY = Math.max(b.top - from.bottom, from.top - b.bottom);
    const gap = dx ? gapX : gapY;
    const off = Math.max(0, dx ? gapY : gapX);
    if ((dx ? acrossX * dx : acrossY * dy) <= 4 || gap < -0.5 * (dx ? Math.min(b.width, from.width) : Math.min(b.height, from.height))) continue;
    // (to the side means to the side: not a key far below that happens to lie a little to the right)
    if (dx && off > Math.max(0, gap) + 12) continue;
    found.push({ el, cost: Math.max(0, gap) + 3 * off + 0.2 * Math.abs(dx ? acrossY : acrossX) });
  }
  found.sort((a, b) => a.cost - b.cost);
  // what floats over the page is not between two of its keys: it comes last, unless the focus is on it already
  const mine = at && barOf(at, scope);
  return (found.find(({ el }) => { const bar = barOf(el, scope); return !bar || bar === mine }) ?? found[0])?.el ?? null;
}

/** What scrolls round `el` inside `scope`; the window (null) on a page. */
function scrollerOf(el: Element | null, scope: Element): Element | null {
  const scrolls = (n: Element) => n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY);
  for (let n = el; n && scope.contains(n); n = n.parentElement) if (n !== document.body && scrolls(n)) return n;
  return scope === document.body ? null : [...scope.querySelectorAll('[data-slot$="-body"], div')].find(scrolls) ?? null;
}
const viewOf = (box: Element | null): { top: number; bottom: number } => {
  const r = box?.getBoundingClientRect();
  return { top: Math.max(0, r?.top ?? 0), bottom: Math.min(window.innerHeight, r?.bottom ?? window.innerHeight) };
};
const glide = (): ScrollBehavior => (document.documentElement.dataset.reducedMotion === 'true' ? 'auto' : 'smooth');

/** Gives a key the focus and brings it well into view: to the middle when it stands near an edge, where a bar may lie over it. */
export function goTo(el: HTMLElement, scope: Element): void {
  el.focus({ preventScroll: true });
  const r = el.getBoundingClientRect();
  const { top, bottom } = viewOf(scrollerOf(el, scope));
  const edge = (bottom - top) * 0.2;
  if ((r.top < top + edge || r.bottom > bottom - edge) && !barOf(el, scope)) el.scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: glide() });
}

/**
 * One push: the focus goes to the nearest key that way. Where there is none, or it is more than a screen away, the page
 * scrolls instead (a map or a table of friends has things to read and no keys). `round`: a panel of a few keys, where
 * the last is followed by the first. `from`: where the focus was, when what had it has gone. Says whether anything came of it.
 */
export function steer(scope: Element, dx: number, dy: number, { round = false, from }: { round?: boolean; from?: DOMRect } = {}): boolean {
  const keys = keysOf(scope);
  const at = placeIn(scope);
  const here = at?.getBoundingClientRect() ?? from;
  if (!here) return false;
  const box = scrollerOf(at, scope);
  const view = viewOf(box);
  // the focus was scrolled out of sight: a push towards it brings it back
  if (at && dy && here.height && (dy < 0 ? here.bottom < view.top : here.top > view.bottom)) { goTo(at, scope); return true; }
  const near = nearest(keys, at, here, dx, dy, scope);
  if (near) {
    const r = near.getBoundingClientRect();
    if (!dy || (dy > 0 ? r.top - view.bottom : view.top - r.bottom) < (view.bottom - view.top) * 0.6) { goTo(near, scope); return true; }
  }
  if (dy && (here.width || here.height)) {
    const by = (view.bottom - view.top) * 0.6 * dy;
    const [now, most] = box ? [box.scrollTop, box.scrollHeight - box.clientHeight] : [window.scrollY, document.documentElement.scrollHeight - window.innerHeight];
    if (dy > 0 ? now < most - 2 : now > 2) { (box ?? window).scrollBy?.({ top: by, behavior: glide() }); return true; }
  }
  // no key that way: the other key of the same card, or, on a panel, the next one round
  // (a page that is not laid out, as in a test, has only its order to go by)
  const all = round || (!here.width && !here.height);
  const card = !all && dx && at?.closest('li');
  const ring = all ? keys : card ? keys.filter((k) => card.contains(k)) : [];
  if (ring.length < 2 && !all) return false;
  const i = at ? ring.indexOf(at) : -1;
  const next = ring[i < 0 ? 0 : (i + dx + dy + ring.length) % ring.length];
  if (next) goTo(next, scope);
  return !!next;
}

/** Where a window starts for a controller: the choice that is on, the way out of a question that deletes, else its first key. */
export function firstKey(panel: Element): HTMLElement | undefined {
  const keys = keysOf(panel);
  return panel.getAttribute('role') === 'alertdialog' ? keys[keys.length - 1] : keys.find((k) => k.matches('[role="radio"][aria-checked="true"]')) ?? keys[0];
}

/** A panel's main key, the one Start presses: START on a level's card, a window's own at its foot, a game's green key. Never one that buys. */
export const mainKey = (panel: Element): HTMLElement | null =>
  panel.querySelector<HTMLElement>(panel.matches('[data-slot="level-card"]') ? 'button:not(:disabled)'
    : panel.closest('[data-game]') ? '.face-primary:not(:disabled)' : '[data-slot$="-footer"] .face-primary:not(:disabled)');

/** B in an open window: its own way back (a hero's page to the team), or out of it, as Escape does. */
export function stepBack(panel: Element): void {
  const back = panel.querySelector<HTMLElement>('[data-pad-back]');
  if (back) back.click();
  else (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
}
