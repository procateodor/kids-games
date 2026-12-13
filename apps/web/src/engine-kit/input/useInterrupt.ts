import { useEffect, useRef } from 'react';

/** Keys that move focus or only modify: they never act on the scene, so they do not interrupt. */
const PASSIVE = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);

/**
 * While `on`, the child's next input (a pointer press or a key, caught in the capture phase before any handler acts on
 * it) calls `stop`. For view-only sequences that play outside the event queue (a clap, a rhythm): they must give way
 * the moment the child acts, so they never overlap the director's own animations and voice. `ignore` skips presses
 * inside matching elements (the button that restarts the sequence itself).
 */
export function useInterrupt(on: boolean, stop: () => void, ignore?: string) {
  const stopRef = useRef(stop);
  stopRef.current = stop;
  useEffect(() => {
    if (!on) return;
    const skip = (t: EventTarget | null) => !!ignore && !!(t as Element | null)?.closest?.(ignore);
    const onPointer = (e: PointerEvent) => { if (!skip(e.target)) stopRef.current(); };
    const onKey = (e: KeyboardEvent) => { if (!PASSIVE.has(e.key) && !skip(e.target)) stopRef.current(); };
    window.addEventListener('pointerdown', onPointer, { capture: true });
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', onPointer, { capture: true });
      window.removeEventListener('keydown', onKey, { capture: true });
    };
  }, [on, ignore]);
}
