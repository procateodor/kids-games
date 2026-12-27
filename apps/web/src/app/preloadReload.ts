/**
 * A chunk that fails to load after a new release (its file is gone from the server): reload once to get the new
 * files. The time of that reload is remembered in the history entry's state (it survives `location.reload()`; not in
 * sessionStorage, which stays empty, doc 11 §A.7), so a chunk that keeps failing shows the error page instead of
 * reloading in a loop. Offline a missing chunk is the network, not a release: no reload, the import fails as it would
 * (a prefetch ignores it); reloading there wiped a child's success screen when the next level's prefetch failed.
 *
 * Nor is a child taken out of a run: the games fetch parts quietly while one is on, and do without what does not come. A
 * part the screen cannot do without ends at the error boundary (router.tsx), which knows it by `isLostChunk` and reloads there.
 */
export const PRELOAD_RELOAD = 'poianaPreloadReload';

/** What failed to load on this page. React throws the same error each time a lazy part that failed once is asked for again. */
const lost = new WeakSet<object>();
export const isLostChunk = (error: unknown): boolean => typeof error === 'object' && error !== null && lost.has(error);

/** A run played, paused or just ended, or a match for two: not a start panel, nor a game still on its way (no board yet). */
function runIsOn(): boolean {
  const two = document.querySelector<HTMLElement>('[data-duo]');
  if (two) return two.dataset.duo !== 'setup';
  return !!document.querySelector('[data-game] [data-board-box]') && !document.querySelector('[data-rest="start"]:not([data-leaving])');
}

/** Reloads for the new files. False when it would not help (no net) or was just done. */
export function reloadOnce(reload: () => void = () => location.reload()): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const state: unknown = history.state;
    const prior = state && typeof state === 'object' ? Number((state as Record<string, unknown>)[PRELOAD_RELOAD] ?? 0) : 0;
    if (Date.now() - prior < 60_000) return false;
    // React Router keeps its own keys (usr, key, idx) in the same object: they are carried over.
    history.replaceState({ ...(state && typeof state === 'object' ? state : {}), [PRELOAD_RELOAD]: Date.now() }, '');
  } catch { return false; }
  reload();
  return true;
}

export function reloadAfterPreloadError(e: Event, reload?: () => void): void {
  const error = (e as Event & { payload?: unknown }).payload;
  if (typeof error === 'object' && error !== null) lost.add(error);
  if (!runIsOn() && reloadOnce(reload)) e.preventDefault();
}
