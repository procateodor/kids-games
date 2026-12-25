import { useEffect } from 'react';
import { useGate } from '@/platform/session/gate';

/** How long an adult's page stays open with nobody at it. */
export const IDLE_MS = 5 * 60_000;

/** An adult is in the middle of a form: a field has words in it or the cursor, or waits for a code from another app. */
const filling = () => [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type="checkbox"], [type="radio"], [hidden]), textarea')]
  .some((i) => !!i.value || i === document.activeElement || i.autocomplete === 'one-time-code');

/**
 * Closes the gate behind an adult who is not there any more: the tablet was put away or another app came up (unless they
 * went for a password or a code in the middle of a form), or nobody touched the page for a few minutes.
 */
export function useGateGuard(idle = true): void {
  const passed = useGate((g) => g.passed);
  useEffect(() => {
    if (!passed) return undefined;
    let last = Date.now();
    const late = () => idle && Date.now() - last > IDLE_MS;
    const look = () => { if (late()) useGate.getState().close(); };
    const touch = () => { look(); last = Date.now(); };
    const hide = () => { if (document.hidden && !filling()) useGate.getState().close(); else look(); };
    const clock = setInterval(look, 15_000);
    document.addEventListener('visibilitychange', hide);
    for (const e of ['pointerdown', 'keydown'] as const) window.addEventListener(e, touch, { capture: true, passive: true });
    return () => {
      clearInterval(clock);
      document.removeEventListener('visibilitychange', hide);
      for (const e of ['pointerdown', 'keydown'] as const) window.removeEventListener(e, touch, { capture: true });
    };
  }, [passed, idle]);
}
