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
 *   that came down on a key and lifted on it is sent the click the browser kept back.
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
/** …but on a page zoomed in, where Safari waits for a second tap: its own click within so long after ours is the same press. */
const LATE_MS = 500;

interface Press { key: HTMLElement; /** Its touch-action. */ takes: string; box: DOMRect; x: number; y: number; at: number }

const down = new Map<number, Press>();
let clicked: Element | null = null;
let sent: { key: HTMLElement; at: number } | null = null;

const keyOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>(KEYS) : null);
const dead = (key: HTMLElement) => key.matches(':disabled, [aria-disabled="true"], [data-disabled]');
const within = (b: DOMRect, x: number, y: number) => x >= b.left - EDGE && x <= b.right + EDGE && y >= b.top - EDGE && y <= b.bottom + EDGE;
const unmark = ({ key }: Press) => { for (const p of down.values()) if (p.key === key) return; key.removeAttribute('data-pressed'); };

function onDown(e: PointerEvent): void {
  if (e.pointerType === 'mouse') return;
  // (the first finger on the glass: any other is one whose lifting was never heard)
  if (e.isPrimary) for (const [id, p] of down) { down.delete(id); unmark(p); }
  const key = keyOf(e.target);
  sent = null;
  if (!key || dead(key)) return;
  down.set(e.pointerId, { key, takes: getComputedStyle(key).touchAction, box: key.getBoundingClientRect(), x: e.clientX, y: e.clientY, at: e.timeStamp });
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
  if (e.type === 'pointercancel' || held > TAP_MS || Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLIDE || !within(p.box, e.clientX, e.clientY)) return;
  // (a key that is dragged, or scrolls its row, makes its own rules and says so in its touch-action)
  if (!/^(auto|manipulation|)$/.test(p.takes)) return;
  clicked = null;
  const { clientX, clientY } = e;
  window.setTimeout(() => {
    if ((clicked && p.key.contains(clicked)) || !p.key.isConnected || dead(p.key)) return;
    sent = null;
    p.key.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX, clientY }));
    sent = { key: p.key, at: performance.now() };
  }, CLICK_MS);
}

/** A finger held on a key, a picture or a board opens the browser's menu for links and images over the page: a child who only presses long never means it. */
function onMenu(e: Event): void {
  if ((e as PointerEvent).pointerType === 'touch' && (keyOf(e.target) || (e.target instanceof Element && e.target.closest('img, svg, canvas')))) e.preventDefault();
}

/** Once, as the app starts. Returns what stops it. */
export function watchPresses(): () => void {
  const onClick = (e: MouseEvent) => {
    clicked = e.target instanceof Element ? e.target : null;
    const twice = sent && e.detail > 0 && performance.now() - sent.at < LATE_MS && clicked && sent.key.contains(clicked) && !down.size;
    if (e.isTrusted || twice) sent = null;
    if (twice) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  const opts = { capture: true, passive: true };
  const moves = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp]] as const;
  for (const [type, on] of moves) window.addEventListener(type, on, opts);
  window.addEventListener('click', onClick, true);
  window.addEventListener('contextmenu', onMenu, { capture: true });
  return () => {
    down.clear();
    for (const [type, on] of moves) window.removeEventListener(type, on, opts);
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('contextmenu', onMenu, { capture: true });
  };
}
