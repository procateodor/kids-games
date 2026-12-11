import { useCallback, useEffect, useRef } from 'react';

/**
 * Counts idle time only while `active` (playing, empty queue, no teacher bar or modal); pauses while the page is
 * hidden (doc 05 §6.5). `onTick(elapsedMs)` runs once a second.
 */
export function useIdleTimer(active: boolean, onTick: (elapsedMs: number) => void) {
  const elapsed = useRef(0);
  const cb = useRef(onTick);
  cb.current = onTick;
  useEffect(() => {
    if (!active) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) { elapsed.current += now - last; cb.current(elapsed.current); }
      last = now;
    }, 1000);
    return () => clearInterval(id);
  }, [active]);
  const reset = useCallback(() => { elapsed.current = 0; }, []);
  return { reset, elapsed: () => elapsed.current };
}
