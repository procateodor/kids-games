import { family, makeWay, mend, page, stillHere } from './family';
import { showToast } from '@/ui/toastStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { keepAsking } from './persist';
import { storageStatus, takeKept, together } from './safeStorage';
import { useGamificationStore } from '@/platform/gamification/store';
import { asks, inApp, isChilds, unsure } from './turn';
import { WHO_KEY, several, who } from './who';

/**
 * Two tabs on one device, as far as the child is concerned. What each store takes from another tab as it is written is
 * safeStorage.ts's (`keepTogether`); here a page that slept, and heard nothing, reads its child's records again as it comes
 * to the front, before anything on it writes; one whose child is not the device's any more makes way, and one whose child
 * was taken off keeps nothing. Loaded a moment after the start (main.tsx).
 */

const inGame = () => /\/joaca\//.test(location.pathname);
/**
 * Whether a run is under way, played or paused: it belongs to the child who began it, and nothing takes it from them. Not
 * on a start panel or a result (`data-rest`, games/kit/Overlays.tsx), on what the game's page shows without the game, nor
 * before and after a match for two (`data-duo`, screens/Duo/Duo.tsx).
 */
function inRun(): boolean {
  if (!inGame()) return false;
  const two = document.querySelector<HTMLElement>('[data-duo]');
  if (two) return !['setup', 'end'].includes(two.dataset.duo!);
  return !!document.querySelector('[data-game]') && !document.querySelector('[data-rest]:not([data-leaving])');
}

/**
 * This page's child was taken off the device in another tab: it keeps nothing any more from this moment on, and makes way.
 * Told by the other tab, which starts again itself just then, it lets that one go first: both at once in one process, and
 * Chromium's page fell over about one time in seven (D-281).
 */
function left(told = false): void {
  storageStatus.closed = true;
  if (!inGame()) void page.can().then(async (can) => {
    if (told) await new Promise((go) => setTimeout(go, 400));
    if (can) page.again();
  });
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
  if (family().now !== who && !inRun()) { void makeWay().then((how) => { if (how === 'storage') stay(); }); return; }
  for (const s of together) takeKept(s);
  // (opened again after a while: whose turn is it? In the middle of a run the question waits for its end)
  if (!asks()) touch(); else if (isChilds(inApp(location.pathname)) && !inRun()) ask(askedFor());
}

/** The way to „Cine se joacă?” from an open page of the games, and then on to `to` (App.tsx). */
let ask: (to: string) => void = () => {};
/** Where the one who is chosen goes on: this page; from a level that is won, or by a key that leaves the game (`data-leaves`), its game's path, where the next one is marked for each child. */
function askedFor(leaving = false): string {
  const path = inApp(location.pathname);
  return leaving || document.querySelector('[data-rest] [data-back-to-path]') ? path.replace(/^\/joaca\/([^/]+).*/, '/jocuri/$1/') : path + location.search;
}
/**
 * A press on a page that may be the wrong child's: „Mai încearcă” on a card left there since the afternoon, a chest on a
 * page that was in sight all the while. The question comes first, and the press does nothing. In a run only „De la început”
 * waits for it (`data-again`); a link is the router's, which asks on the way and then goes on to where it leads.
 */
function onClick(e: Event): void {
  if (!unsure() || !isChilds(inApp(location.pathname))) return;
  const at = e.target as Element;
  if (at.closest('a[href]') || (inRun() && !at.closest('[data-again]'))) return;
  e.preventDefault(); e.stopImmediatePropagation();
  ask(askedFor(!!at.closest('[data-leaves]')));
}
let last = 0;
/** Somebody presses something: noted once a minute, so that another tab, or the page after a crash, knows of it too. */
function touch(): void {
  if (Math.abs(Date.now() - last) < 60_000) return;
  last = Date.now();
  stillHere();
}
const SIGNS = ['pointerdown', 'keydown', 'click'] as const;

const onStorage = (e: StorageEvent) => {
  if ((e.key === WHO_KEY || e.key === null) && !mine()) left(true);
};
// (on the window and in the capture phase: before every listener on the document, one of which writes the record)
const onShow = () => { if (!document.hidden) back(); };
const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) back(); };

/** Starts listening; returns the way to stop (tests). */
export function startFollowing(askWho: (to: string) => void = () => {}): () => void {
  ask = askWho; last = 0;
  // (the turn was still with a child taken off a moment ago: this page is nobody's, and the next one is for a child there is)
  const right = mend();
  if (mine()) firstTime(false);
  else if (right && firstTime(true)) left();
  const quiet = keepAsking();
  if (!document.hidden) touch();
  // (the question is here before it is needed: on a net that hangs it would keep the page hidden for as long)
  if (several()) void import('@/screens/Family/route').catch(() => {});
  for (const e of SIGNS) window.addEventListener(e, touch, { capture: true, passive: true });
  window.addEventListener('click', onClick, { capture: true });
  // (played with a controller, a game says so only by its end)
  const deaf = useGamificationStore.subscribe((s, was) => { if (s.data.stats.runs !== was.data.stats.runs) touch(); });
  window.addEventListener('storage', onStorage);
  window.addEventListener('visibilitychange', onShow, { capture: true });
  window.addEventListener('pageshow', onPageShow);
  return () => {
    quiet(); deaf();
    for (const e of SIGNS) window.removeEventListener(e, touch, { capture: true });
    window.removeEventListener('click', onClick, { capture: true });
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('visibilitychange', onShow, { capture: true });
    window.removeEventListener('pageshow', onPageShow);
  };
}
