import { useGamificationStore } from '@/platform/gamification/store';
import { useHub } from '@/platform/hub/hubStore';
import { useProgress } from '@/platform/progress/progressStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { family, mend, page } from './family';
import { storageStatus } from './safeStorage';
import { WHO_KEY, who } from './who';

/**
 * Two tabs on one device. A tab reads its child's record once, as it loads, and writes it whole at every change: a tab
 * left open in the morning wrote the morning's stars over the afternoon's. So what another tab writes for the same child
 * is read again here at once, and once more as the page comes back to the front (a sleeping page hears nothing), before
 * anything on it writes. Loaded a moment after the start (main.tsx).
 */

/** A store kept by zustand's `persist`. */
export interface Kept {
  getState(): unknown;
  persist: { getOptions(): { name?: string; version?: number; partialize?(state: never): unknown }; rehydrate(): void | Promise<void> };
}
const kept = new Set<Kept>([useGamificationStore, useHub, useSettings, useProgress] as unknown as Kept[]);
/** Another record of the child's joins them (their character, src/avatar). */
export const follow = (store: unknown): void => { kept.add(store as Kept); };

/** Reads a record again if another tab has changed it. */
function reread(store: Kept): void {
  // (a page that could not write holds what the device does not: it must not be thrown away)
  if (storageStatus.writeFailed || storageStatus.closed) return;
  const { name, version, partialize } = store.persist.getOptions();
  let raw: string | null = null;
  try { raw = localStorage.getItem(name!); } catch { /* storage blocked */ }
  if (raw === null || raw === JSON.stringify({ state: partialize!(store.getState() as never), version })) return;
  // (one written by another version of the app is that version's: two tabs would convert it back and forth for ever)
  try { if ((JSON.parse(raw) as { version?: unknown }).version !== version) return; } catch { return; }
  void store.persist.rehydrate();
}

const inGame = () => /\/joaca\//.test(location.pathname);

/** This page's child was taken off the device in another tab: it keeps nothing any more, and makes way. */
function left(): void {
  storageStatus.closed = true;
  if (!inGame()) void page.can().then((can) => { if (can) page.again(); });
}
const mine = () => family().kids.some((k) => k.id === who);

/** The page is in front again. */
function back(): void {
  if (!mine()) { left(); return; }
  // (another child plays on the device now: this page makes way for theirs, but never in the middle of a game)
  if (family().now !== who && !inGame()) { void page.can().then((can) => { if (can) page.again(); }); return; }
  for (const s of kept) reread(s);
}

const onStorage = (e: StorageEvent) => {
  if ((e.key === WHO_KEY || e.key === null) && !mine()) { left(); return; }
  for (const s of kept) if (e.key === null || e.key === s.persist.getOptions().name) reread(s);
};
// (on the window and in the capture phase: before every listener on the document, one of which writes the record)
const onShow = () => { if (!document.hidden) back(); };
const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) back(); };

/** Starts listening; returns the way to stop (tests). */
export function startFollowing(): () => void {
  mend();
  window.addEventListener('storage', onStorage);
  window.addEventListener('visibilitychange', onShow, { capture: true });
  window.addEventListener('pageshow', onPageShow);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('visibilitychange', onShow, { capture: true });
    window.removeEventListener('pageshow', onPageShow);
  };
}
