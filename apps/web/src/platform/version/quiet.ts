import { inApp } from '@/platform/storage/turn';
import { storageStatus, unsaved } from '@/platform/storage/safeStorage';
import { useToasts } from '@/ui/toastStore';

/**
 * Whether something is going on here: the one place that says when an open page may be loaded again in a newer version by
 * itself (D-279). The child must lose nothing and be taken from nothing, so it names what is safe, not what is not: a page
 * that only shows things, with nothing open over it, nothing being written, moved, said or won, and nobody touching it for
 * some seconds. Anything it does not know is „something”. To hold it back from elsewhere: `aria-busy="true"` or
 * `data-busy` on what is under way.
 */

/** The pages that only show: the landing, „Cine se joacă?”, the games, a game's page, the league and the quests. Never a game, a match for two, the wardrobe or „Pentru adulți”. */
const CALM = /^\/(cine\/?|jocuri(\/(?!profil|in-doi)[\w-]+)?\/?)?$/;
const OPEN = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-modal="true"], [aria-expanded="true"], [aria-busy="true"], [data-busy], dialog[open], [popover]:popover-open';
const FIELD = 'input:not([type="hidden"], [type="button"], [type="submit"]), textarea, select, [contenteditable]:not([contenteditable="false"])';
/** So long without a touch, a key, a scroll or a new page. */
export const STILL_MS = 4000;

let touched = 0;
let watching = false;
const touch = () => { touched = Date.now(); };
/** Listens for the child's hand; from here on the page counts as touched just now. */
export function watchHands(): void {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  touch();
  for (const type of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'keydown', 'wheel', 'scroll', 'click', 'focusin', 'input']) window.addEventListener(type, touch, { capture: true, passive: true });
}

let at = '';
/** What is going on, in a word; null when nothing is. */
export function goingOn(now = Date.now()): string | null {
  const address = location.pathname + location.search;
  if (address !== at) { at = address; touched = Math.max(touched, now); }
  if (touched > now) touched = now;                    // (the device's clock was put back)
  if (!CALM.test(inApp(location.pathname))) return 'page';
  if (!watching) return 'unknown';
  if (now - touched < STILL_MS) return 'hands';
  if (unsaved.size || !storageStatus.available || storageStatus.writeFailed) return 'unsaved';
  // (the static page of the host brings its own picture and leaves it in place, hidden: scripts/prerender-hero.mjs)
  if (!document.querySelector('#root > *') || document.querySelector('.boot:not([data-first]), .crossing')) return 'loading';
  try { if (document.querySelector(OPEN)) return 'open'; } catch { return 'unknown'; }
  if (document.activeElement?.matches(FIELD)) return 'writing';
  for (const f of document.querySelectorAll<HTMLInputElement>(FIELD)) {
    if (/^(checkbox|radio)$/.test(f.type) ? f.checked !== f.defaultChecked : typeof f.value === 'string' && f.matches('input, textarea') && f.value !== f.defaultValue) return 'writing';
  }
  // (a notice still to be read; the one of a build too old for its server asks for just this)
  if (useToasts.getState().queue.some((t) => t.id !== 'update')) return 'notice';
  if (window.speechSynthesis?.speaking || window.speechSynthesis?.pending) return 'voice';
  // (gems on their way, a cheer: what ends by itself; the friends' breathing has no end)
  if (!document.hidden && document.getAnimations?.().some((a) => a.playState === 'running' && Number.isFinite(Number(a.effect?.getComputedTiming().endTime)))) return 'motion';
  return null;
}
export const isQuiet = (): boolean => goingOn() === null;
