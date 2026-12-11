import { useCallback, useRef, useState } from 'react';
import type { Emitted, EngineEventBase } from '../types';

export const WATCHDOG_MS = 5000;
export type Director<S, E extends EngineEventBase> = (e: Emitted<S, E>, signal: AbortSignal) => Promise<void>;

/**
 * Plays a step's events one at a time through the Scene's director (doc 05 §6.4). An event that carries `show`
 * has that state committed (synchronously, by `show`) just before it plays. A watchdog ends any event after
 * 5 s × the speed factor. `reset` aborts playback at the next await; nothing plays after an abort.
 */
export function useEventQueue<S, E extends EngineEventBase>(speedFactor = 1) {
  const playRef = useRef<Director<S, E>>(async () => {});
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const abortRef = useRef(new AbortController());
  const speedRef = useRef(speedFactor);
  speedRef.current = speedFactor;

  const setBusyBoth = (v: boolean) => { busyRef.current = v; setBusy(v); };

  const push = useCallback(async (events: Array<Emitted<S, E>>, show: (state: S) => void, onDrained: () => void) => {
    const { signal } = abortRef.current;
    setBusyBoth(true);
    for (const event of events) {
      if (signal.aborted) return;
      if (event.show !== undefined) show(event.show);
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([
        playRef.current(event, signal).catch((err) => console.error('director failed', event.type, err)),
        new Promise<void>((r) => { timer = setTimeout(() => { console.warn('event timed out', event.type); r(); }, WATCHDOG_MS * speedRef.current); }),
      ]);
      clearTimeout(timer);
    }
    if (signal.aborted) return;
    setBusyBoth(false);
    onDrained();
  }, []);

  const reset = useCallback(() => {
    abortRef.current.abort();
    abortRef.current = new AbortController();
    setBusyBoth(false);
  }, []);

  const registerDirector = useCallback((fn: Director<S, E>) => { playRef.current = fn; }, []);

  return { busy, busyRef, push, reset, registerDirector, signal: () => abortRef.current.signal };
}
