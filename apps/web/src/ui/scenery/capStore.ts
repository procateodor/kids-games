import { useSyncExternalStore } from 'react';

/**
 * Whether a screen paints a sky cap under the header (D-102), and whether the header still sits over it. The header is
 * transparent over the cap (logo in `scene-text`, glass controls) and turns solid `surface-page` once the cap has
 * scrolled under it; screens without a cap keep the solid header. A sentinel in the cap drives `over` through an
 * IntersectionObserver (no scroll listener).
 */
export interface CapState { present: boolean; over: boolean }
let state: CapState = { present: false, over: false };
const subs = new Set<() => void>();

export function setCap(next: CapState) {
  if (next.present === state.present && next.over === state.over) return;
  state = next;
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const snapshot = () => state;

export const useCap = () => useSyncExternalStore(subscribe, snapshot, snapshot);
