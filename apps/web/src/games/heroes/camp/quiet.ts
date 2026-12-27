import { useEffect } from 'react';

/**
 * Asks for a file in a quiet moment after the first paint, so that the key which needs it opens at once on a slow net
 * too. One that fails is no loss: the press asks again.
 */
export function useQuietly(ask: () => Promise<unknown>): void {
  useEffect(() => {
    const run = () => { void ask().catch(() => {}); };
    if ('requestIdleCallback' in window) { const id = window.requestIdleCallback(run, { timeout: 4000 }); return () => window.cancelIdleCallback(id); }
    const id = setTimeout(run, 1000);
    return () => clearTimeout(id);
  }, [ask]);
}
