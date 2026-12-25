import type { StateStorage } from 'zustand/middleware';

/** What the shell reports once (doc 04 §C.3). */
export const storageStatus = {
  available: true,
  corrupt: new Set<string>(),
  writeFailed: false,
  /** This page keeps nothing any more: its child was taken off the device (family.ts). */
  closed: false,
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

const unsaved: Array<() => boolean> = [];
/** Before the page is left for another: writes once more what found no room. Whether everything is kept now. */
export const saveAgain = (): boolean => storageStatus.closed || unsaved.map((again) => again()).every(Boolean);

/**
 * localStorage for the persisted stores (doc 11 §A.7). An unreadable value is copied to `<key>.corrupt`
 * (replacing any earlier copy) and the store starts from defaults; a failed write (quota, private mode)
 * is swallowed and reported once. The app never crashes on stored data.
 */
export function safeStorage(): StateStorage {
  const s = typeof window === 'undefined' ? null : probe();
  const memory = new Map<string, string>();
  unsaved.push(() => {
    for (const [k, v] of memory) { try { s!.setItem(k, v); memory.delete(k); } catch { /* still no room */ } }
    return !memory.size;
  });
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
      if (storageStatus.closed) return;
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
 * A record belongs to the child who plays on this page (who.ts): its name is asked at each word of another tab, and what is
 * written for another child is not this page's to take.
 */
export function keepTogether(store: Kept): void {
  if (typeof window === 'undefined') return;
  together.add(store);
  window.addEventListener('storage', (e) => { if (e.key === store.persist.getOptions().name) takeKept(store); });
}
interface Kept { persist: { getOptions(): { name?: string; version?: number; storage?: { getItem(name: string): unknown } }; rehydrate(): Promise<void> | void } }
/** Every store that does so: a page that slept reads them all again as it comes back (follow.ts). */
export const together = new Set<Kept>();
/**
 * Takes what is kept; when nothing is (the storage emptied, or unreadable), what the page still knows stays. What another
 * version of the app wrote is left alone: two tabs would convert it back and forth for ever.
 */
export function takeKept(store: Kept): void {
  const { name = '', version, storage } = store.persist.getOptions();
  const kept = storage?.getItem(name) as { version?: number } | null | undefined;
  if (kept && kept.version === version && !storageStatus.closed) void store.persist.rehydrate();
}
