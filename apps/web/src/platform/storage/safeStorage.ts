import type { StateStorage } from 'zustand/middleware';

/** What the shell reports once (doc 04 §C.3). */
export const storageStatus = {
  available: true,
  corrupt: new Set<string>(),
  writeFailed: false,
};

function probe(): Storage | null {
  try {
    const s = window.localStorage;
    const k = '__poiana_probe__';
    s.setItem(k, '1');
    s.removeItem(k);
    return s;
  } catch {
    storageStatus.available = false;
    return null;
  }
}

/**
 * localStorage for the persisted stores (doc 11 §A.7). An unreadable value is copied to `<key>.corrupt`
 * (replacing any earlier copy) and the store starts from defaults; a failed write (quota, private mode)
 * is swallowed and reported once. The app never crashes on stored data.
 */
export function safeStorage(): StateStorage {
  const s = typeof window === 'undefined' ? null : probe();
  const memory = new Map<string, string>();
  return {
    getItem(name) {
      // (what could not be written is newer than what is there)
      const raw = memory.get(name) ?? s?.getItem(name) ?? null;
      if (raw === null) return null;
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== 'object' || !('state' in parsed)) throw new Error('shape');
        return raw;
      } catch {
        try { s?.setItem(`${name}.corrupt`, raw); s?.removeItem(name); } catch { /* ignore */ }
        storageStatus.corrupt.add(name);
        return null;
      }
    },
    setItem(name, value) {
      if (!s) { memory.set(name, value); return; }
      try { s.setItem(name, value); memory.delete(name); } catch { storageStatus.writeFailed = true; memory.set(name, value); }
    },
    removeItem(name) {
      memory.delete(name);
      try { s?.removeItem(name); } catch { /* ignore */ }
    },
  };
}

/**
 * One record, two pages: a second tab, or the installed app beside the browser. What the other one wrote is taken here at
 * once; kept as it was, this page's older copy went back over it at its next change, and a day's stars, XP and gems with it.
 */
export function keepTogether(store: Kept): void {
  if (typeof window === 'undefined') return;
  const { name } = store.persist.getOptions();
  window.addEventListener('storage', (e) => { if (e.key === name) takeKept(store); });
}
interface Kept { persist: { getOptions(): { name?: string; storage?: { getItem(name: string): unknown } }; rehydrate(): Promise<void> | void } }
/** Takes what is kept; when nothing is (the storage emptied, or unreadable), what the page still knows stays. */
export function takeKept(store: Kept): void {
  const { name = '', storage } = store.persist.getOptions();
  if (storage?.getItem(name)) void store.persist.rehydrate();
}
