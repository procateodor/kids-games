import { keyOf } from '@/platform/storage/who';

/**
 * Who runs (D-165): five of Poiana's cast (packages/ui/src/characters/cast.tsx). They all run alike: the choice is
 * only whom the child likes. It is kept on the device, under one key, so the same friend is there the next time.
 */
export type RunnerId = 'tup' | 'martinel' | 'oac' | 'ilinca' | 'nori';
export const RUNNERS: readonly RunnerId[] = ['tup', 'martinel', 'oac', 'ilinca', 'nori'];
export const DEFAULT_RUNNER: RunnerId = 'tup';

const KEY = keyOf('poiana.goana.runner');
const isRunner = (v: unknown): v is RunnerId => typeof v === 'string' && (RUNNERS as readonly string[]).includes(v);

/** The friend chosen last time (Țup the first time, or where the device keeps nothing). */
export function readRunner(): RunnerId {
  try {
    const v = localStorage.getItem(KEY);
    return isRunner(v) ? v : DEFAULT_RUNNER;
  } catch {
    return DEFAULT_RUNNER;
  }
}

export function saveRunner(who: RunnerId) {
  try { localStorage.setItem(KEY, who); } catch { /* a device that keeps nothing: the choice lasts for this visit */ }
}
