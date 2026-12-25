import { family, mend, page } from './family';
import { storageStatus, takeKept, together } from './safeStorage';
import { WHO_KEY, who } from './who';

/**
 * Two tabs on one device, as far as the child is concerned. What each store takes from another tab as it is written is
 * safeStorage.ts's (`keepTogether`); here a page that slept, and heard nothing, reads its child's records again as it comes
 * to the front, before anything on it writes; one whose child is not the device's any more makes way, and one whose child
 * was taken off keeps nothing. Loaded a moment after the start (main.tsx).
 */

const inGame = () => /\/joaca\//.test(location.pathname);

/** This page's child was taken off the device in another tab: it keeps nothing any more, and makes way. */
function left(): void {
  storageStatus.closed = true;
  if (!inGame()) void page.can().then((can) => { if (can) page.again(); });
}
const mine = () => family().kids.some((k) => k.id === who);

/** The page is in front again. */
function back(): void {
  if (!mine()) { left(); return; }
  // (another child plays on the device now: this page makes way for theirs, but never in the middle of a game)
  if (family().now !== who && !inGame()) { void page.can().then((can) => { if (can) page.again(); }); return; }
  for (const s of together) takeKept(s);
}

const onStorage = (e: StorageEvent) => {
  if ((e.key === WHO_KEY || e.key === null) && !mine()) left();
};
// (on the window and in the capture phase: before every listener on the document, one of which writes the record)
const onShow = () => { if (!document.hidden) back(); };
const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) back(); };

/** Starts listening; returns the way to stop (tests). */
export function startFollowing(): () => void {
  mend();
  window.addEventListener('storage', onStorage);
  window.addEventListener('visibilitychange', onShow, { capture: true });
  window.addEventListener('pageshow', onPageShow);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('visibilitychange', onShow, { capture: true });
    window.removeEventListener('pageshow', onPageShow);
  };
}
