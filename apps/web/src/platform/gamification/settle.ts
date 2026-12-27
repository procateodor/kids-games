import { takeKept } from '@/platform/storage/safeStorage';
import { useGamificationStore } from './store';
import { dayKey } from './time';

/** The lock a page holds as long as the run of this name may still be played on it. */
export const lockOf = (id: string): string => `poiana.run.${id}`;

/**
 * At the start of the app: an endless run whose page never came back (the tab closed, the phone gone flat) is counted as if
 * it had ended where it was put aside, through the ordinary path and without a word. Its page is surely gone once its lock
 * is ours; while it lives in another tab this waits, and finds nothing left to count if the run ends there. Two pages that
 * start at once ask one after the other, and the second reads what the first has written.
 *
 * It counts for the day it was played on, unless the record has been in a later day since: a day is never opened again.
 */
export async function settle(): Promise<void> {
  const id = useGamificationStore.getState().data.pending?.id;
  if (!id || !navigator.locks) return;
  const { judge } = await import('@/album/stickers');
  const count = () => {
    takeKept(useGamificationStore);
    const { data, recordOutcome } = useGamificationStore.getState();
    const run = data.pending;
    if (run?.id !== id) return;
    const now = Date.now();
    const then = run.at < now && dayKey(run.at) !== dayKey(now) && data.quests.day <= dayKey(run.at);
    recordOutcome(run.outcome, { run: id, stickers: judge, now: then ? run.at : now });
  };
  // (busy: it lives in another tab, and nobody here waits for it)
  await navigator.locks.request(lockOf(id), { ifAvailable: true }, (lock) => {
    if (lock) count(); else void navigator.locks.request(lockOf(id), count).catch(() => {});
  });
}
