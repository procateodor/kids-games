import type { EntitlementsResponse, KeySet } from '@poiana/shared';
import { ApiError, fetchEntitlementKeys, fetchEntitlements, startTrialCall } from '@/platform/api/client';
import { deletePack } from './offlinePack';
import { grants, useEntitlements } from './store';
import { verifyToken } from './token';

/**
 * Keeping the statement fresh (doc 18 §5), in account mode only: at start, when the app comes back to the
 * foreground after an hour, and every six hours. A statement whose signature does not check is dropped; when the
 * plan lapses or the adult signs out, the plus cache goes with it. Offline, the stored statement stands until it
 * expires; a level already open is never interrupted (the check is made when a level opens).
 */
const FRESH_MS = 60 * 60_000;
const EVERY_MS = 6 * 60 * 60_000;

const kidOf = (token: string) => {
  try { return (JSON.parse(atob(token.split('.')[0]!.replace(/-/g, '+').replace(/_/g, '/'))) as { kid?: string }).kid; } catch { return undefined; }
};

async function keysFor(token: string, stored: KeySet | undefined): Promise<KeySet> {
  const kid = kidOf(token);
  if (stored && stored.keys.some((k) => k.kid === kid)) return stored;
  return fetchEntitlementKeys();
}

async function store(r: EntitlementsResponse): Promise<boolean> {
  const keys = await keysFor(r.token, useEntitlements.getState().data?.keys);
  const claims = await verifyToken(r.token, keys);
  if (!claims) { await clearEntitlements(); return false; }
  const before = useEntitlements.getState().data;
  useEntitlements.getState().set({ v: 1, token: r.token, keys, claims, trial: r.trial, sources: r.sources, fetchedAt: Date.now() });
  if (grants(before, 'content.plus') && !claims.cap.includes('content.plus')) await deletePack();
  return true;
}

/** Asks the server now. `'offline'` keeps what is stored. */
export async function refreshEntitlements(): Promise<'ok' | 'offline' | 'signed-out'> {
  try {
    await store(await fetchEntitlements());
    return 'ok';
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) { await clearEntitlements(); return 'signed-out'; }
    return 'offline';
  }
}

export async function startTrial(): Promise<EntitlementsResponse> {
  const r = await startTrialCall();
  await store(r);
  return r;
}

/** Sign-out, unpairing, or a statement that does not check: nothing beyond the free levels, no plus cache. */
export async function clearEntitlements(): Promise<void> {
  useEntitlements.getState().set(null);
  await deletePack();
}

let timer: ReturnType<typeof setInterval> | null = null;
export function startEntitlements(): () => void {
  const lapse = () => { const d = useEntitlements.getState().data; if (d && d.claims.exp <= Date.now()) void deletePack(); };
  void (async () => {
    const d = useEntitlements.getState().data;
    if (d && !(await verifyToken(d.token, d.keys))) await clearEntitlements();
    lapse();
    await refreshEntitlements();
  })();
  const onFocus = () => {
    if (document.visibilityState === 'hidden') return;
    lapse();
    const d = useEntitlements.getState().data;
    if (!d || Date.now() - d.fetchedAt > FRESH_MS) void refreshEntitlements();
  };
  window.addEventListener('focus', onFocus);
  document.addEventListener('visibilitychange', onFocus);
  window.addEventListener('online', onFocus);
  timer = setInterval(() => void refreshEntitlements(), EVERY_MS);
  return () => {
    window.removeEventListener('focus', onFocus);
    document.removeEventListener('visibilitychange', onFocus);
    window.removeEventListener('online', onFocus);
    if (timer) clearInterval(timer);
    timer = null;
  };
}
