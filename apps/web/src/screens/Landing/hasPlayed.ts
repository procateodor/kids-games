import { keyOf } from '@/platform/storage/who';

/** Whether the child of this device has played here before, read straight from what is kept: the record's own code (16 kB) is not in the first load. */
export function hasPlayed(): boolean {
  try {
    const kept = JSON.parse(window.localStorage.getItem(keyOf('poiana.gamification.v1')) ?? '{}') as { state?: { data?: { stats?: { runs?: unknown } } } };
    return Number(kept.state?.data?.stats?.runs) > 0;
  } catch {
    return false;
  }
}
