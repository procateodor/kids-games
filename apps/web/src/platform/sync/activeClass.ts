import { newId } from '@poiana/shared';
import { loadClass, PROGRESS_KEY, progressKey, useProgress } from '@/platform/progress/progressStore';
import type { AttemptRecord, ProgressState } from '@/platform/progress/types';
import { useSettings } from '@/platform/settings/settingsStore';
import { toSyncEvent } from './convert';
import { appendOutbox, writeCursor } from './outbox';

/**
 * The one function that changes which class this device plays as (doc 10 §7.1): the progress store's persistence
 * points at the other key and is reloaded, then `activeClassId` follows. Every screen keeps reading the one store.
 */
export async function switchClass(classId: string, name = ''): Promise<void> {
  await loadClass(classId, classId === 'local' ? useSettings.getState().className : name);
  useSettings.getState().set('activeClassId', classId);
}

/** The local class's attempts, read from its storage key while another class is in the store. */
export function localHistory(): AttemptRecord[] {
  if (useProgress.getState().profile.id === 'local') return useProgress.getState().history;
  try {
    const raw = localStorage.getItem(progressKey('local'));
    const h = raw ? (JSON.parse(raw) as { state?: Partial<ProgressState> }).state?.history : null;
    return Array.isArray(h) ? h : [];
  } catch { return []; }
}

/**
 * „Adaugă” (doc 10 §7.3): the local class's history is copied, ids kept, into the active synced class and its
 * outbox, so doing it twice changes nothing. The local class stays as it was.
 */
export function addLocalProgress(classId: string): number {
  if (useProgress.getState().profile.id !== classId) return 0;
  const records = localHistory();
  appendOutbox(records.toReversed().map((r) => ({ classId, event: toSyncEvent(r) })));
  useProgress.getState().applyRemote({ history: records, resetAt: null });
  return records.length;
}

/**
 * „Șterge progresul” for a synced class, from the adult area (doc 10 §7.1): a `progress.reset` event enters the
 * outbox. If the class is the one in the store it is emptied at once; otherwise its copy here is dropped and comes
 * back from the server the next time it is chosen.
 */
export function resetClass(classId: string, now = new Date()): void {
  const occurredAt = now.toISOString();
  appendOutbox([{ classId, event: { type: 'progress.reset', id: newId(now.getTime()), occurredAt } }]);
  if (useProgress.getState().profile.id === classId) useProgress.getState().applyRemote({ history: [], resetAt: occurredAt });
  else {
    try { localStorage.removeItem(`${PROGRESS_KEY}:${classId}`); } catch { /* ignore */ }
    writeCursor(classId, null);
  }
}
