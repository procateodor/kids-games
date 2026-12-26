/*
 * What a browser does with hands on a board that no child means, set right for every game at once. It listens on the
 * page from the moment the play screen is loaded (`screens/Play` imports it, so no game's own chunk carries it), and
 * only to what happens on a game's screen (`data-game`).
 */

/** A finger that wanders further, or stays down longer, has not tapped (as `kit/fingers.ts` has it). */
const SLOP = 10;
const TAP_MS = 350;

/** (`data-duo-both`: two children at one screen, who press their keys at the same moment between two rounds as well) */
const inGame = (e: Event) => (e.target instanceof Element && e.target.closest('[data-game], [data-duo-both]') ? e.target : null);

/**
 * A pinch on a laptop's trackpad comes as a wheel with Ctrl: over a board in play it zoomed the whole page, as two
 * fingers on a touch screen do not. Over a panel, whose words someone may want larger, it still zooms.
 */
const onWheel = (e: WheelEvent) => { if (e.ctrlKey && inGame(e)?.closest('[role=dialog]') === null) e.preventDefault(); };

/**
 * A tap on a key while another finger is down: a hand that rests on the tablet, or a thumb that holds. The browser
 * sends no click for it, so nothing happened, however often the child pressed. It is sent here, as the browser would
 * (`detail` 1: a key that acts as the finger lands takes no notice), unless the browser did after all.
 */
const down = new Map<number, { x: number; y: number; at: number; beside: boolean }>();
let clicked: Element | null = null;
const onTouch = (e: PointerEvent) => {
  if (e.pointerType !== 'touch') return;
  const { type, pointerId, clientX, clientY, timeStamp } = e;
  if (type === 'pointerdown') {
    // the first finger on the glass: any other is one whose lifting was never heard
    if (e.isPrimary) down.clear();
    for (const f of down.values()) f.beside = true;
    down.set(pointerId, { x: clientX, y: clientY, at: timeStamp, beside: down.size > 0 });
    return;
  }
  const f = down.get(pointerId);
  down.delete(pointerId);
  if (type !== 'pointerup' || !f?.beside || timeStamp - f.at > TAP_MS || Math.hypot(clientX - f.x, clientY - f.y) > SLOP) return;
  // (a touch's events all go to what it landed on, so this is the key it came down on)
  const key = inGame(e)?.closest('button');
  if (!key) return;
  clicked = null;
  window.setTimeout(() => {
    if (clicked !== key) key.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX, clientY }));
  }, 40);
};

if (typeof window !== 'undefined') {
  // (not passive: a passive listener cannot stop the zoom)
  window.addEventListener('wheel', onWheel, { capture: true, passive: false });
  for (const t of ['pointerdown', 'pointerup', 'pointercancel'] as const) window.addEventListener(t, onTouch, { capture: true, passive: true });
  window.addEventListener('click', (e) => { clicked = e.target instanceof Element ? e.target.closest('button') : null; }, { capture: true, passive: true });
}
