import { queryClient } from '@/platform/api/queryClient';
import { AuthError, signOutServer } from './authApi';
import { ACCOUNT_KEYS, useSession } from './sessionStore';

/**
 * Sign-out, in the order of doc 11 A.11: (1) a last attempt to send the outbox (none before Phase 15); (2) revoke the
 * server session; (3) delete the account-mode keys; (4) drop cached account data. The anonymous local class and its
 * progress stay. Offline, every step but (2) still runs and the marker `pendingSignOut` remains until the server is told.
 * Returns whether the server was reached.
 */
export async function signOut(): Promise<boolean> {
  let reached = true;
  try { await signOutServer(); } catch (e) { reached = !(e instanceof AuthError && e.failure === 'network'); }
  for (const k of ACCOUNT_KEYS) { try { localStorage.removeItem(k); } catch { /* ignore */ } }
  queryClient.clear();
  useSession.getState().clear(!reached);
  return reached;
}

/** At start-up in account mode: finish a sign-out that could not reach the server (doc 11 A.11). */
export async function retryPendingSignOut(): Promise<void> {
  if (!useSession.getState().pendingSignOut) return;
  try { await signOutServer(); useSession.getState().clear(false); } catch { /* still offline: try next time */ }
}
