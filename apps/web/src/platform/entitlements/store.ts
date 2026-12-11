import { create } from 'zustand';
import type { Capability, EntitlementsResponse, KeySet, PlanId } from '@poiana/shared';

const PLATFORM = import.meta.env.VITE_PLATFORM === 'on' || import.meta.env.MODE === 'test';
/**
 * `poiana.entitlements.v1` (doc 18 §5): the last signed statement of what this adult or board may use, its key set,
 * and the claims read from it once its signature was checked (token.ts). The app's checks are for presentation only:
 * the server decides every request. The games-only build has no key and none of this code.
 */
export const ENTITLEMENTS_KEY = PLATFORM ? 'poiana.entitlements.v1' : '';

export interface StoredEntitlements {
  v: 1;
  token: string;
  keys: KeySet;
  /** From the verified token: capabilities, plan, expiry (ms). */
  claims: { cap: Capability[]; plan: PlanId; exp: number; sub: string };
  /** From the response, for the adult screens only. */
  trial: EntitlementsResponse['trial'];
  sources: EntitlementsResponse['sources'];
  fetchedAt: number;
}

function read(): StoredEntitlements | null {
  if (!ENTITLEMENTS_KEY) return null;
  try {
    const v = JSON.parse(localStorage.getItem(ENTITLEMENTS_KEY) ?? 'null') as StoredEntitlements | null;
    if (v?.v === 1 && typeof v.token === 'string' && Array.isArray(v.claims?.cap) && typeof v.claims.exp === 'number') return v;
  } catch { /* unreadable: nothing beyond the free levels */ }
  return null;
}

interface State { data: StoredEntitlements | null; set(d: StoredEntitlements | null): void }

export const useEntitlements = /* @__PURE__ */ create<State>()((set) => ({
  data: read(),
  set(data) {
    if (ENTITLEMENTS_KEY) {
      try { if (data) localStorage.setItem(ENTITLEMENTS_KEY, JSON.stringify(data)); else localStorage.removeItem(ENTITLEMENTS_KEY); } catch { /* memory still applies */ }
    }
    set({ data });
  },
}));

/** Whether the stored statement grants `cap` now. An expired statement grants nothing. */
export const grants = (d: StoredEntitlements | null, cap: Capability, now = Date.now()) => !!d && d.claims.exp > now && d.claims.cap.includes(cap);
