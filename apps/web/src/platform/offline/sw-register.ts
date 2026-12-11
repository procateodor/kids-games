import { create } from 'zustand';

/** `localStorage` key holding the build id of the last completed precache (doc 11 §A.7). */
export const OFFLINE_KEY = 'poiana.offline.v1';

export type OfflineState = 'preparing' | 'ready' | 'unavailable' | 'unknown';
interface OfflineStore {
  state: OfflineState;
  updateAvailable: boolean;
  /**
   * This build is older than the API's `minClientVersion` (doc 21 §9; the API answers it with 426 `client.outdated`):
   * the update is offered on the library screens, never mid-game, until it is applied.
   */
  outdated: boolean;
  /** Set by the registration hook; activates the waiting worker and reloads. */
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
 * is running, in which case the app must not start or register a worker.
 */
export function swEscapeHatch(loc: Location = window.location): boolean {
  const url = new URL(loc.href);
  if (url.searchParams.get('sw') !== 'off') return false;
  url.searchParams.delete('sw');
  void (async () => {
    try {
      const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
      await Promise.all(regs.map((r) => r.unregister()));
    } catch { /* nothing to unregister */ }
    try {
      const keys = (await globalThis.caches?.keys?.()) ?? [];
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch { /* no Cache Storage */ }
    try { localStorage.removeItem(OFFLINE_KEY); } catch { /* storage unavailable */ }
    loc.replace(url.pathname + url.search + url.hash);
  })();
  return true;
}
