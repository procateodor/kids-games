import { create } from 'zustand';

/** `localStorage` key holding the build id of the first version kept whole (doc 11 §A.7). */
export const OFFLINE_KEY = 'poiana.offline.v1';

export type OfflineState = 'preparing' | 'ready' | 'unavailable' | 'unknown';
interface OfflineStore {
  state: OfflineState;
  /** A newer version is whole here, and the page moves to it at the first quiet moment (copy.ts). */
  updateAvailable: boolean;
  /**
   * This build is older than the API's `minClientVersion` (doc 21 §9; the API answers it with 426 `client.outdated`):
   * the library screens say so, never mid-game, for as long as no newer version could be had.
   */
  outdated: boolean;
  /** Set by the registration hook; loads the page again in the newest version. */
  apply: (() => void) | null;
  set(p: Partial<Omit<OfflineStore, 'set'>>): void;
}
export const useOfflineStore = create<OfflineStore>()((set) => ({ state: 'unknown', updateAvailable: false, outdated: false, apply: null, set: (p) => set(p) }));

const readyBefore = () => { try { return !!localStorage.getItem(OFFLINE_KEY); } catch { return false; } };

/** The badge's state before the worker reports anything (doc 11 §A.6). */
export function initialOfflineState(): OfflineState {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return 'unavailable';
  if (readyBefore() || navigator.serviceWorker.controller) return 'ready';
  return 'preparing';
}

/**
 * The escape hatch of doc 11 §A.7: `?sw=off` unregisters every service worker of the origin, deletes all Cache
 * Storage entries and reloads without the parameter. Settings and progress are not touched. Returns true when it
 * is running, in which case the app must not start or register a worker. Without internet it only takes the parameter away.
 */
export function swEscapeHatch(loc: Location = window.location): boolean {
  const url = new URL(loc.href);
  if (url.searchParams.get('sw') !== 'off') return false;
  url.searchParams.delete('sw');
  void (async () => {
    // With no internet, or a Wi-Fi with nothing behind it, the copy is all there is: taking it away would leave the device
    // with nothing to open. The worker's own file is asked for, which no worker, however broken, answers itself.
    const plain = url.pathname + url.search + url.hash;
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}sw.js`, { cache: 'reload', signal: AbortSignal.timeout(10_000) });
      if (!res.ok || !/javascript/.test(res.headers.get('content-type') ?? '')) throw new Error('not our host');
    } catch { loc.replace(plain); return; }
    try {
      const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
      // (not longer than this: it stands behind any check of the worker that hangs, and is done after it all the same)
      await Promise.race([Promise.all(regs.map((r) => r.unregister())), new Promise((done) => { setTimeout(done, 3000); })]);
    } catch { /* nothing to unregister */ }
    try {
      const keys = (await globalThis.caches?.keys?.()) ?? [];
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch { /* no Cache Storage */ }
    try { localStorage.removeItem(OFFLINE_KEY); } catch { /* storage unavailable */ }
    // (the browser's own copy of the page may be ten minutes old, and of the very build one is leaving)
    try { await fetch(url.pathname + url.search, { cache: 'reload', signal: AbortSignal.timeout(5000) }); } catch { /* no internet: it opens from what there is */ }
    loc.replace(plain);
  })();
  return true;
}
