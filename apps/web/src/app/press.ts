/*
 * A finger's press on any key of the app, of its pages and of its games (D-273). Three things a browser does with one are
 * not what a child's finger needs, and are set right here for every key at once:
 *
 * - `:active` comes late on a touch screen, or not at all for a quick tap (the browser waits to see whether the page is
 *   being scrolled). The key pressed wears `data-pressed` from the moment the finger lands, and the `active:` styles
 *   answer to it as well (design/ui.css). It goes when the finger leaves the key
 *   (unless the key keeps it, `touch-action: none`), lifts, or scrolls the page.
 * - A finger held still on a key opens no menu of the browser's (Android; Safari is told in design/global.css).
 * - A finger that slides more than some 15 pixels on its way up gets no click, and small fingers slide. A short press
 *   that came down on a key and lifted on it is sent the click the browser kept back. On a page that can scroll the
 *   browser takes such a slide for a pan, though the page has nowhere to go sideways, and says no more of the pointer:
 *   there the touch itself, which goes on, tells where the finger lifted (D-272).
 */

/** What takes a press. */
const KEYS = 'button, a[href], label, summary, [role="button"], [role="tab"], [role="radio"], [role="option"], [role="menuitem"]';
/** The sign stays at least so long: a quick tap is over before it could be seen. */
const SHOW_MS = 90;
/** A press that slid further than SLIDE, or took longer than TAP_MS, was no tap; EDGE: how far past the key it may lift. */
const TAP_MS = 500;
const SLIDE = 24;
const EDGE = 8;
/** The browser's own click has come by then, if it comes at all (as games/kit/guards.ts has it). */
const CLICK_MS = 40;
/** …but on a page zoomed in, where Safari waits for a second tap: its own click within so long after ours, no finger having landed since, is the same press,
 *  whatever it falls on: the key's own work may have put another page or panel under it by then. */
const LATE_MS = 500;

/** The touch-action of a key that leaves the finger to the browser. */
const OPEN = /^(auto|manipulation|)$/;

interface Press { key: HTMLElement; /** Its touch-action. */ takes: string; box: DOMRect; x: number; y: number; at: number; /** `scrolls`, as it came down. */ scrolls: number }

const down = new Map<number, Press>();
/** Presses that have lifted, until it is known whether the browser clicks: each on its own, as two thumbs may lift one just after the other. */
const lifted = new Set<Press>();
/** How often anything has scrolled, the zoomed page under the glass too. */
let scrolls = 0;
const onScroll = () => { scrolls++; };
/** A press the browser has taken for a pan: whether it was one is known as the touch ends. */
let waiting: Press | null = null;
let sent = -Infinity;
let sending = false;

const keyOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>(KEYS) : null);
const dead = (key: HTMLElement) => key.matches(':disabled, [aria-disabled="true"], [data-disabled]');
const within = (b: DOMRect, x: number, y: number) => x >= b.left - EDGE && x <= b.right + EDGE && y >= b.top - EDGE && y <= b.bottom + EDGE;
const unmark = ({ key }: Press) => { for (const p of down.values()) if (p.key === key) return; key.removeAttribute('data-pressed'); };

function onDown(e: PointerEvent): void {
  if (e.pointerType === 'mouse') return;
  // (the first finger on the glass: any other is one whose lifting was never heard)
  if (e.isPrimary) for (const [id, p] of down) { down.delete(id); unmark(p); }
  const key = keyOf(e.target);
  sent = -Infinity;
  waiting = null;
  if (!key || dead(key)) return;
  down.set(e.pointerId, { key, takes: getComputedStyle(key).touchAction, box: key.getBoundingClientRect(), x: e.clientX, y: e.clientY, at: e.timeStamp, scrolls });
  key.setAttribute('data-pressed', 'true');
}
function onMove(e: PointerEvent): void {
  const p = down.get(e.pointerId);
  // (a key that keeps the finger to itself, a pedal or an arrow, acts until it lifts, wherever it has slid; a pad moves the sign itself)
  if (!p || p.takes === 'none') return;
  const on = within(p.box, e.clientX, e.clientY);
  if (on === p.key.hasAttribute('data-pressed')) return;
  if (on) p.key.setAttribute('data-pressed', 'true'); else p.key.removeAttribute('data-pressed');
}
function onUp(e: PointerEvent): void {
  const p = down.get(e.pointerId);
  if (!p) return;
  down.delete(e.pointerId);
  const held = e.timeStamp - p.at;
  if (e.type === 'pointercancel' || held >= SHOW_MS) unmark(p); else window.setTimeout(unmark, SHOW_MS - held, p);
  if (e.type !== 'pointercancel') press(p, e);
  else if (!down.size) waiting = p;
}
/** The touch goes on where the pointer was cancelled: a finger that went sideways more than down, and moved nothing, only slid. */
function onTouchEnd(e: TouchEvent): void {
  const p = waiting;
  const t = e.changedTouches[0];
  waiting = null;
  if (!p || !t || e.type !== 'touchend' || e.touches.length || Math.abs(t.clientX - p.x) <= Math.abs(t.clientY - p.y) || inRow(p.key)) return;
  press(p, { clientX: t.clientX, clientY: t.clientY, timeStamp: e.timeStamp }, true);
}
/** Whether a key stands in a row that scrolls sideways: there a finger drawn sideways means the row. */
function inRow(key: HTMLElement): boolean {
  for (let el = key.parentElement; el; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  return false;
}
/** A finger has lifted: where it was a press, and the browser says nothing of it, its click is sent. `still`: only if nothing has scrolled. */
function press(p: Press, { clientX, clientY, timeStamp }: { clientX: number; clientY: number; timeStamp: number }, still = false): void {
  if (timeStamp - p.at > TAP_MS || Math.hypot(clientX - p.x, clientY - p.y) > SLIDE || !within(p.box, clientX, clientY)) return;
  // (a key that is dragged, or scrolls its row, makes its own rules and says so in its touch-action)
  if (!OPEN.test(p.takes)) return;
  lifted.add(p);
  window.setTimeout(() => {
    if (!lifted.delete(p) || (still && scrolls !== p.scrolls) || !p.key.isConnected || dead(p.key)) return;
    sent = -Infinity;
    sending = true;
    p.key.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX, clientY }));
    sending = false;
    // (another finger's own click may be on its way)
    sent = down.size || lifted.size ? -Infinity : performance.now();
  }, CLICK_MS);
}

/** A finger held on a key, a picture or a board opens the browser's menu for links and images over the page: a child who only presses long never means it. */
function onMenu(e: Event): void {
  if ((e as PointerEvent).pointerType === 'touch' && (keyOf(e.target) || (e.target instanceof Element && e.target.closest('img, svg, canvas')))) e.preventDefault();
}

/** Once, as the app starts. Returns what stops it. */
export function watchPresses(): () => void {
  const onClick = (e: MouseEvent) => {
    // (one click is one press: the first that lifted on that key)
    if (!sending) for (const p of lifted) if (e.target instanceof Node && p.key.contains(e.target)) { lifted.delete(p); break; }
    const twice = e.detail > 0 && performance.now() - sent < LATE_MS;
    if (e.isTrusted || twice) sent = -Infinity;
    if (twice) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  const opts = { capture: true, passive: true };
  const moves = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp]] as const;
  const touches = [['touchend', onTouchEnd], ['touchcancel', onTouchEnd]] as const;
  for (const [type, on] of moves) window.addEventListener(type, on, opts);
  for (const [type, on] of touches) window.addEventListener(type, on, opts);
  window.addEventListener('scroll', onScroll, opts);
  window.visualViewport?.addEventListener('scroll', onScroll);
  window.addEventListener('click', onClick, true);
  window.addEventListener('contextmenu', onMenu, { capture: true });
  return () => {
    down.clear();
    lifted.clear();
    waiting = null;
    for (const [type, on] of moves) window.removeEventListener(type, on, opts);
    for (const [type, on] of touches) window.removeEventListener(type, on, opts);
    window.removeEventListener('scroll', onScroll, opts);
    window.visualViewport?.removeEventListener('scroll', onScroll);
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('contextmenu', onMenu, { capture: true });
  };
}
