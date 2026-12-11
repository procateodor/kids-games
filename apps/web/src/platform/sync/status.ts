import { create } from 'zustand';

/** What `SyncStatusBadge` shows (doc 10 §7.2): up to date, waiting to send, or the server cannot be reached. */
export type SyncState = 'synced' | 'waiting' | 'unreachable';

export const useSyncStatus = create<{ state: SyncState; set(state: SyncState): void }>()((set) => ({
  state: 'synced',
  set: (state) => set({ state }),
}));
