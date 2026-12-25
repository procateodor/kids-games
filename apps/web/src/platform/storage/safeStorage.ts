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
      const raw = s ? s.getItem(name) : (memory.get(name) ?? null);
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
      try { s.setItem(name, value); } catch { storageStatus.writeFailed = true; memory.set(name, value); }
    },
    removeItem(name) {
      memory.delete(name);
      try { s?.removeItem(name); } catch { /* ignore */ }
    },
  };
}
