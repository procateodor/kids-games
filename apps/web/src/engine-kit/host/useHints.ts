import { useCallback, useRef, useState } from 'react';
import type { HintSpec } from '../types';
import type { Attempt } from './sessionReducer';

export interface HintsDeps {
  hints: HintSpec[];
  autoOn: boolean;
  fired: () => boolean[];
  cursor: () => number;
  attempt: () => Attempt;
  /** Shows the hint: bubble, banner, sound, voice; dispatches HINT_SHOWN. */
  show(index: number, automatic: boolean): void;
}

/**
 * The rules of doc 05 §6.5: each hint has its own trigger, evaluated independently; each fires automatically at
 * most once per attempt; struggle triggers are checked only after an unsolved, drained queue. With automatic hints
 * off nothing is spoken unprompted: a due idle hint is skipped, a due struggle hint makes the button pulse.
 */
export function useHints(d: HintsDeps) {
  const deps = useRef(d);
  deps.current = d;
  const skipped = useRef(new Set<number>());
  const pulsed = useRef(new Set<number>());
  const [pulse, setPulse] = useState(0);
  const [pulsing, setPulsing] = useState(false);

  const due = (kind: 'idle' | 'struggle', idleMs: number) => {
    const { hints, fired, attempt } = deps.current;
    const f = fired();
    const a = attempt();
    return hints.findIndex((h, i) => {
      if (f[i] || skipped.current.has(i)) return false;
      const t = h.trigger;
      if (kind === 'idle') return 'idleMs' in t && idleMs >= t.idleMs;
      if (pulsed.current.has(i)) return false;
      if ('failedRuns' in t) return a.failedRuns >= t.failedRuns;
      if ('movesWithoutSuccess' in t) return a.movesSinceProgress >= t.movesWithoutSuccess;
      return false;
    });
  };

  const onIdle = useCallback((idleMs: number) => {
    const i = due('idle', idleMs);
    if (i < 0) return;
    if (deps.current.autoOn) deps.current.show(i, true);
    else skipped.current.add(i);
  }, []);

  const checkStruggle = useCallback(() => {
    const i = due('struggle', 0);
    if (i < 0) return;
    if (deps.current.autoOn) deps.current.show(i, true);
    else { pulsed.current.add(i); setPulse((n) => n + 1); setPulsing(true); }
  }, []);

  /** The Hint button, the teacher bar and key H: the next hint now, cycling. */
  const showNext = useCallback(() => {
    if (!deps.current.hints.length) return;
    setPulsing(false);
    deps.current.show(deps.current.cursor(), false);
  }, []);

  const resetAttempt = useCallback(() => { skipped.current.clear(); pulsed.current.clear(); setPulsing(false); }, []);

  return { onIdle, checkStruggle, showNext, resetAttempt, pulse, pulsing, stopPulsing: () => setPulsing(false) };
}
