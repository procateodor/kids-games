import { queryClient } from '@/platform/api/queryClient';
import { AuthError, signOutServer } from './authApi';
import { PROGRESS_KEY, dropToLocalClass } from '@/platform/progress/progressStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { ACCOUNT_KEYS, useSession } from './sessionStore';

/** Every synced class's progress on this device: `poiana.progress.v1:<classId>` (doc 10 §7.1). */
function removeSyncedClasses() {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      .filter((k): k is string => !!k && k.startsWith(`${PROGRESS_KEY}:`));
    for (const k of keys) localStorage.removeItem(k);
  } catch { /* storage unavailable */ }
}

/**
 * Sign-out, in the order of doc 11 A.11: (1) a last attempt to send the outbox; (2) revoke the server session;
 * (3) back to the local class, and delete the synced classes and the account-mode keys; (4) drop cached account
 * data. The anonymous local class and its progress stay. Offline, every step but (2) still runs and the marker
 * `pendingSignOut` remains until the server is told. Returns whether the server was reached.
 */
export async function signOut(): Promise<boolean> {
  const sync = await import('@/platform/sync/scheduler').catch(() => null);
  const classes = await import('@/platform/sync/activeClass').catch(() => null);
  await sync?.lastAttempt().catch(() => {});
  sync?.stopSync();
  let reached = true;
  try { await signOutServer(); } catch (e) { reached = !(e instanceof AuthError && e.failure === 'network'); }
  // Each step below runs even if an earlier one fails (storage unavailable, say): a sign-out never stops half-way
  // with the account's keys, session or cached data left on the device. If the local class cannot be loaded, the
  // synced class still leaves memory and the device plays for the local class again.
  try {
    await classes?.switchClass('local').catch(async () => {
      try {
        useSettings.getState().set('activeClassId', 'local');
        await dropToLocalClass(useSettings.getState().className);
      } catch { /* storage unavailable: the rest of the sign-out still runs */ }
    });
    removeSyncedClasses();
    // the synced classes' stars, quests and golden stickers go with their progress (D-119)
    await import('@/platform/progression/progressionStore').then((m) => m.useProgression.getState().keepLocalOnly()).catch(() => {});
  } finally {
    for (const k of ACCOUNT_KEYS) { try { localStorage.removeItem(k); } catch { /* ignore */ } }
    try { (await import('@/platform/sync/outbox').catch(() => null))?.forgetMemory(); } catch { /* ignore */ }
    // Nothing beyond the free levels stays, and no plus level either (doc 18 §6).
    await (await import('@/platform/entitlements/renew').catch(() => null))?.clearEntitlements().catch(() => {});
    queryClient.clear();
    useSession.getState().clear(!reached);
  }
  return reached;
}

/** At start-up in account mode: finish a sign-out that could not reach the server (doc 11 A.11). */
export async function retryPendingSignOut(): Promise<void> {
  if (!useSession.getState().pendingSignOut) return;
  try { await signOutServer(); useSession.getState().clear(false); } catch { /* still offline: try next time */ }
}
