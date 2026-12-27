import type { StateStorage } from 'zustand/middleware';
import { hasRest, keepRest } from './keepRest';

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

/** What found no room on the device, by key: only this page has it (family.ts tries again before the page is left). */
export const unsaved = new Map<string, string>();

interface Kind { state: unknown; version?: number }
/** What each record held as it was last read, and what this version made of it, where they are not the same (keepRest.ts). */
const held = new Map<string, Kind & { base?: unknown }>();
/** The progress is deleted: what a newer version kept in these records goes with it. */
export const forgetRest = (...names: string[]): void => { for (const n of names) held.delete(n); };

/** What is written, with what a newer version had there and this one does not know. */
function whole(name: string, value: string): string {
  const was = held.get(name);
  if (!was) return value;
  const now = JSON.parse(value) as Kind;
  const newer = (was.version ?? 0) > (now.version ?? 0);
  // (a record of a newer number is written straight after it is read, before anything has changed)
  if (!('base' in was)) { if (!newer) return value; was.base = now.state; }
  return JSON.stringify({ state: keepRest(was.state, was.base, now.state), version: newer ? was.version : now.version });
}

/**
 * localStorage for the persisted stores (doc 11 §A.7). An unreadable value is copied to `<key>.corrupt`
 * (replacing any earlier copy) and the store starts from defaults; a failed write (quota, private mode)
 * is swallowed and reported once. The app never crashes on stored data.
 */
export function safeStorage(): StateStorage {
  const s = typeof window === 'undefined' ? null : probe();
  return {
    getItem(name) {
      // (what could not be written is newer than what is there)
      const raw = unsaved.get(name) ?? s?.getItem(name) ?? null;
      if (raw === null) return null;
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== 'object' || !('state' in parsed)) throw new Error('shape');
        held.set(name, parsed as Kind);
        return raw;
      } catch {
        try { s?.setItem(`${name}.corrupt`, raw); s?.removeItem(name); } catch { /* ignore */ }
        storageStatus.corrupt.add(name);
        return null;
      }
    },
    setItem(name, value) {
      if (storageStatus.closed) return;
      value = whole(name, value);
      if (!s) { unsaved.set(name, value); return; }
      try { s.setItem(name, value); unsaved.delete(name); } catch { storageStatus.writeFailed = true; unsaved.set(name, value); }
    },
    removeItem(name) {
      unsaved.delete(name);
      held.delete(name);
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
  const met = () => {
    const { name = '', partialize = (v) => v, version = 0 } = store.persist.getOptions();
    const was = held.get(name);
    if (!was || 'base' in was) return;
    const base: unknown = JSON.parse(JSON.stringify(partialize(store.getState?.() as never)));
    // (an older record is this version's to change)
    if ((was.version ?? 0) >= version && hasRest(was.state, base)) was.base = base; else held.delete(name);
  };
  met();
  store.persist.onFinishHydration?.(met);
  window.addEventListener('storage', (e) => { if (e.key === store.persist.getOptions().name) takeKept(store); });
}
interface Kept { getState?(): unknown; persist: { onFinishHydration?(f: () => void): unknown; getOptions(): { name?: string; version?: number; partialize?(state: never): unknown; storage?: { getItem(name: string): unknown } }; rehydrate(): Promise<void> | void } }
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
