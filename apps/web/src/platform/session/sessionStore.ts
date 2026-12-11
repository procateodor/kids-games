import { create } from 'zustand';
import type { Locale } from '@poiana/shared';

/**
 * `poiana.session.v1` (doc 11 A.7, A.11): the signed-in adult's public profile, so that a reload offline still shows
 * their name, or only the marker of a sign-out the server has not heard of yet. Never the session token, which lives
 * in an HttpOnly cookie the app cannot read. Its presence is what puts the device in account mode (doc 11 B.1).
 */
export const SESSION_KEY = 'poiana.session.v1';
/** Account-mode keys removed at sign-out (doc 11 A.11), besides every `poiana.progress.v1:<classId>`. */
export const ACCOUNT_KEYS = ['poiana.entitlements.v1', 'poiana.outbox.v1', 'poiana.sync.v1', 'poiana.classes.v1'] as const;

export interface Profile { id: string; name: string; locale: Locale; emailVerified: boolean; twoFactorEnabled: boolean }
type Stored = { v: 1; user: Profile } | { v: 1; pendingSignOut: true };

function read(): Stored | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Stored>;
    if (v?.v === 1 && ('pendingSignOut' in v || ('user' in v && typeof v.user?.id === 'string'))) return v as Stored;
  } catch { /* unreadable: treated as signed out */ }
  return null;
}
function write(v: Stored | null) {
  try {
    if (v) localStorage.setItem(SESSION_KEY, JSON.stringify(v));
    else localStorage.removeItem(SESSION_KEY);
  } catch { /* storage full or blocked: the in-memory state still applies */ }
}

interface SessionState {
  profile: Profile | null;
  pendingSignOut: boolean;
  setProfile(p: Profile): void;
  /** Signed out here; `pending` when the server could not be told (offline). */
  clear(pending: boolean): void;
}

const initial = read();
export const useSession = create<SessionState>()((set) => ({
  profile: initial && 'user' in initial ? initial.user : null,
  pendingSignOut: !!initial && 'pendingSignOut' in initial,
  setProfile(profile) { write({ v: 1, user: profile }); set({ profile, pendingSignOut: false }); },
  clear(pending) { write(pending ? { v: 1, pendingSignOut: true } : null); set({ profile: null, pendingSignOut: pending }); },
}));
