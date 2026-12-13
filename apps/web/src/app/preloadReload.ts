/**
 * A chunk that fails to load after a new release (its file is gone from the server): reload once to get the new
 * files. The time of that reload is remembered in the history entry's state (it survives `location.reload()`; not in
 * sessionStorage, which stays empty, doc 11 §A.7), so a chunk that keeps failing shows the error page instead of
 * reloading in a loop. Offline a missing chunk is the network, not a release: no reload, the import fails as it would
 * (a prefetch ignores it); reloading there wiped a child's success screen when the next level's prefetch failed.
 */
export const PRELOAD_RELOAD = 'poianaPreloadReload';
export function reloadAfterPreloadError(e: Event, reload: () => void = () => location.reload()): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    const state: unknown = history.state;
    const prior = state && typeof state === 'object' ? Number((state as Record<string, unknown>)[PRELOAD_RELOAD] ?? 0) : 0;
    if (Date.now() - prior < 60_000) return;
    // React Router keeps its own keys (usr, key, idx) in the same object: they are carried over.
    history.replaceState({ ...(state && typeof state === 'object' ? state : {}), [PRELOAD_RELOAD]: Date.now() }, '');
  } catch { return; }
  e.preventDefault();
  reload();
}
