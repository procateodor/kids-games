import { family, mend, page, saveAgain } from './family';
import { showToast } from '@/ui/toastStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { keepAsking } from './persist';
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
let said = false;
function stay(): void {
  if (said) return;
  said = true;
  void import('@/screens/Family/words').then(({ WHO_WORDS }) => showToast({ id: 'stay', tone: 'warning', text: WHO_WORDS[useSettings.getState().locale].storage })).catch(() => {});
}
const mine = () => family().kids.some((k) => k.id === who);

/**
 * Remembers in the history entry, which outlives a reload (as app/preloadReload.ts does; sessionStorage stays empty), that
 * the page made way as it started. Whether it had not done so yet: a list nobody could put right must not reload for ever.
 */
function firstTime(leaving: boolean): boolean {
  try {
    const { poianaMadeWay: before, ...state } = (history.state ?? {}) as Record<string, unknown>;
    if (!leaving === !before) return !before;
    history.replaceState(leaving ? { ...state, poianaMadeWay: true } : state, '');
    return true;
  } catch { return false; }
}

/** The page is in front again. */
function back(): void {
  if (!mine()) { left(); return; }
  // (another child plays on the device now: this page makes way for theirs, but never in the middle of a game)
  // nor while something they won is only in this page's memory: then it stays, and says why
  if (family().now !== who && !inGame()) { void page.can().then((can) => { if (can) { if (saveAgain()) page.again(); else stay(); } }); return; }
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
  // (the turn was still with a child taken off a moment ago: this page is nobody's, and the next one is for a child there is)
  const right = mend();
  if (mine()) firstTime(false);
  else if (right && firstTime(true)) left();
  const quiet = keepAsking();
  window.addEventListener('storage', onStorage);
  window.addEventListener('visibilitychange', onShow, { capture: true });
  window.addEventListener('pageshow', onPageShow);
  return () => {
    quiet();
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('visibilitychange', onShow, { capture: true });
    window.removeEventListener('pageshow', onPageShow);
  };
}
