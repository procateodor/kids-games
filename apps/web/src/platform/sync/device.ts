import type { DeviceSelf } from '@poiana/shared';
import { unpairSelf } from '@/platform/api/client';
import { PROGRESS_KEY } from '@/platform/progress/progressStore';
import { useDevice } from '@/platform/session/deviceStore';
import { switchClass } from './activeClass';
import { CURSORS_KEY, forgetMemory, OFFERED_KEY, OUTBOX_KEY } from './outbox';

/** The board was paired (doc 17 §7): it plays for that class from now on; the local class stays as it was. */
export async function pairWith(d: DeviceSelf): Promise<void> {
  useDevice.getState().set({ v: 1, id: d.id, classId: d.classId, className: d.className });
  await switchClass(d.classId, d.className);
}

/**
 * Unpairing (doc 17 §8.4): from the board itself (`tellServer`: one last send, then the server ends the session), or
 * because the server no longer knows the board (revoked on a phone, or idle). The class's copy, the outbox and the
 * cursors leave the device; the local class stays.
 */
export async function unpair(tellServer: boolean): Promise<void> {
  if (tellServer) {
    const { lastAttempt } = await import('./scheduler');
    await lastAttempt().catch(() => {});
    await unpairSelf().catch(() => { /* offline or already gone: the server forgets an idle board by itself */ });
  }
  const { stopSync } = await import('./scheduler');
  stopSync();
  await switchClass('local');
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k): k is string => !!k && k.startsWith(`${PROGRESS_KEY}:`));
    for (const k of [...keys, OUTBOX_KEY, CURSORS_KEY, OFFERED_KEY]) localStorage.removeItem(k);
  } catch { /* storage unavailable */ }
  forgetMemory();
  await (await import('@/platform/entitlements/renew')).clearEntitlements();
  useDevice.getState().set(null);
}
