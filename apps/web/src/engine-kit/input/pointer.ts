/**
 * The single-pointer policy (doc 05 §8.1). While a drag is in progress every other pointerdown is ignored.
 * A pointer that is only resting is replaced by a new pointerdown on an interactive target. The active pointer
 * is released on pointerup/pointercancel, or after 10 s without events.
 */
const STUCK_MS = 10_000;
let active: { id: number; dragging: boolean; owner: symbol; last: number } | null = null;
const replaced = new Set<number>();

export const pointerPolicy = {
  /** Returns true when this pointer may act. */
  claim(pointerId: number, owner: symbol, now = performance.now()): boolean {
    if (active && now - active.last > STUCK_MS) active = null;
    if (active && active.id !== pointerId) {
      if (active.dragging) return false;
      replaced.add(active.id);
    }
    replaced.delete(pointerId);
    active = { id: pointerId, dragging: false, owner, last: now };
    return true;
  },
  touch(pointerId: number, now = performance.now()) { if (active?.id === pointerId) active.last = now; },
  startDrag(pointerId: number) { if (active?.id === pointerId) active.dragging = true; },
  isActive(pointerId: number, owner?: symbol) { return !!active && active.id === pointerId && (!owner || active.owner === owner) && !replaced.has(pointerId); },
  wasReplaced(pointerId: number) { return replaced.has(pointerId); },
  release(pointerId: number) { if (active?.id === pointerId) active = null; replaced.delete(pointerId); },
  dragging() { return !!active?.dragging; },
  reset() { active = null; replaced.clear(); },
};

/** Only the main mouse button; pen and touch like mouse. */
export const isPrimaryButton = (e: { pointerType: string; button: number }) => e.pointerType !== 'mouse' || e.button === 0;
