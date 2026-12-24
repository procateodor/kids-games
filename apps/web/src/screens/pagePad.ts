import { focusStops, topPanel } from '@/games/kit/focus';
import { NO_KEYS, WAYS, aslant, padPressed, padRing, readPad, type PadButton } from '@/games/kit/gamepad';
import { firstKey, goTo, keysOf, mainKey, placeIn, stepBack, steer } from '@/games/kit/steer';

/*
 * A game controller on the app's own pages: the hub, a game's page with its path, the league, the quests, the settings.
 * A child who plays with one had to put it down between two games. The stick or the cross goes to the nearest key that
 * way (kit/steer.ts), A presses it, B goes one step back, Start presses the page's main key (a game's next level).
 * While a game is shown its own reader answers (kit/gamepad.ts) and this one only follows what is held, so a press
 * never counts twice on the way from a page into a game or out of it.
 *
 * main.tsx asks for this file when the browser says that a controller is there; until then nothing of it is loaded, and
 * it stops reading when the controller goes.
 */

/** A push that is held goes on, as a held arrow key does: after this long, then this often. */
const REPEAT_AFTER_MS = 420;
const REPEAT_MS = 130;
/** What had the focus is gone (a thing bought, a window that closes): if nothing else took it by then, the key next to it does. */
const LOST_MS = 260;

/** The window on top, if one is open (one that is fading away is not). */
const openPanel = (): Element | null => (topPanel()?.getAttribute('data-state') === 'closed' ? null : topPanel());

/** The key a page was left by, for coming back to it: the card of the game that was opened. */
const leftBy = new Map<string, string>();
const pageKey = () => location.pathname.replace(/\/$/, '');

/** Where the first push on a page lands: the key it was left by, the level to play next, the first game, else its first key (a page that is only read: its tab). */
function start(): HTMLElement | undefined {
  const keys = keysOf(document.body);
  const left = leftBy.get(pageKey());
  const main = document.querySelector('main');
  // (a marked key counts while the page is still coming up, when its parts cannot be seen yet)
  const marked = focusStops(document.body);
  return marked.find((k) => left !== undefined && k.getAttribute('href') === left)
    ?? marked.find((k) => k.matches('[data-node-state="current"], [data-pad-start]')) ?? keys.find((k) => main?.contains(k)) ?? keys.find((k) => k.matches('[aria-current="page"]')) ?? keys[0];
}

/** B on a page: what the focus is in (a camp that is open) closes; else the page's own way back, or up to the games, or home. */
function pageBack(): void {
  const shut = document.activeElement?.closest('[data-pad-step]')?.querySelector<HTMLElement>('[data-pad-back]');
  if (shut) {
    shut.click();
    requestAnimationFrame(() => { if (shut.isConnected) goTo(shut, document.body); });
    return;
  }
  const up = [...document.querySelectorAll<HTMLElement>('[data-pad-back]')].find((k) => !k.closest('[data-pad-step]'));
  if (up) { up.click(); return; }
  const [, below] = /\/jocuri(\/.+)?$/.exec(pageKey()) ?? [];
  const link = below ? document.querySelector<HTMLElement>('a[href$="/jocuri/"]') : document.querySelector<HTMLElement>('[data-landing-header] a[href]');
  link?.click();
}

/** Starts reading the controller; the function returned stops it (for tests). */
export function startPagePad(): () => void {
  const was = { ...NO_KEYS };
  let raf = 0;
  /** What had the focus last on a page, where it stood, and in which window. */
  let last: { el: Element; from: DOMRect; page: string; panel: Element | null } | null = null;
  let lostAt = 0;
  let held: { key: PadButton; next: number } | null = null;

  const act = (b: PadButton) => {
    const panel = openPanel();
    const scope = panel ?? document.body;
    const at = placeIn(scope);
    const way = WAYS[b];
    const lit = document.documentElement.dataset.focusRing !== undefined;
    const main = b === 'start' && (panel ? mainKey(panel) : keysOf(scope).find((k) => k.matches('[data-node-state="current"], [data-pad-main]')));
    if (main) { padRing(true); goTo(main, scope); main.click(); return; }
    if (b === 'b') { if (panel) stepBack(panel); else pageBack(); return; }
    // the palette's list is not made of keys of its own: its field hears the arrows and Enter
    if (at?.closest('[cmdk-root]') && at instanceof HTMLInputElement && (b === 'a' || way?.[1])) {
      const key = b === 'a' ? 'Enter' : b === 'up' ? 'ArrowUp' : 'ArrowDown';
      at.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      return;
    }
    padRing(true);
    // nobody has been told yet where the focus is: the first press shows it, and presses nothing
    if (!at || (!lit && !way)) {
      const first = at ?? (panel ? firstKey(panel) : start());
      if (first) goTo(first, scope); else if (panel) stepBack(panel); // (a card that is only read)
    } else if (!way) {
      if (!panel && at instanceof HTMLAnchorElement) leftBy.set(pageKey(), at.getAttribute('href') ?? '');
      at.click();
    } else if (!steer(scope, way[0], way[1]) && panel?.matches('[data-slot="level-card"]')) stepBack(panel); // (off a level's card: back to the path)
  };

  /** Follows the focus: into a window that opened, to the next key when its own is gone, and the ring out on a new page. */
  const follow = (now: number) => {
    const panel = openPanel();
    const scope = panel ?? document.body;
    const page = pageKey();
    const at = placeIn(scope);
    if (at) {
      if (last?.el !== at || panel !== last.panel) last = { el: at, from: at.getBoundingClientRect(), page, panel };
      else if (at.isConnected) last.from = at.getBoundingClientRect();
      lostAt = 0;
      return;
    }
    if (document.documentElement.dataset.focusRing !== 'pad') return;
    if (panel && panel !== last?.panel) {
      if (!panel.contains(document.activeElement)) return; // (it has not taken the focus yet)
      const first = firstKey(panel);
      if (first) goTo(first, panel);
      return;
    }
    if (last?.page !== page) { padRing(false); last = null; return; }
    if (!lostAt) lostAt = now;
    if (now - lostAt < LOST_MS) return;
    const { from } = last;
    let near: HTMLElement | undefined;
    let least = Infinity;
    for (const k of keysOf(scope)) {
      const b = k.getBoundingClientRect();
      const far = Math.hypot(b.left + b.width / 2 - from.left - from.width / 2, b.top + b.height / 2 - from.top - from.height / 2);
      if (far < least) { least = far; near = k; }
    }
    lostAt = 0;
    if (near) goTo(near, scope); else padRing(false);
  };

  const poll = (now: number) => {
    raf = requestAnimationFrame(poll);
    const pad = readPad();
    if (!pad) return;
    const pressed = padPressed(pad, was);
    if (document.querySelector('[data-game]') || !document.hasFocus()) { last = held = null; return; }
    follow(now);
    for (const b of pressed) {
      if (aslant(pad, b)) continue;
      held = WAYS[b] ? { key: b, next: now + REPEAT_AFTER_MS } : null;
      act(b);
    }
    if (held && !was[held.key]) held = null;
    if (held && now >= held.next) { held.next = now + REPEAT_MS; act(held.key); }
  };
  const on = () => {
    const pad = readPad();
    if (raf || !pad) return;
    padPressed(pad, was); // (the press that woke the controller up is not one on the page)
    raf = requestAnimationFrame(poll);
  };
  const off = () => { if (!readPad()) { cancelAnimationFrame(raf); raf = 0; padRing(false); } };
  window.addEventListener('gamepadconnected', on);
  window.addEventListener('gamepaddisconnected', off);
  on();
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('gamepadconnected', on);
    window.removeEventListener('gamepaddisconnected', off);
  };
}
