import type { Accounts } from './types';

/** The back end of this build (a literal, so the other one's code is not in it at all: scripts/check-bundle-size.ts). */
export const loadAccounts = async (): Promise<Accounts> =>
  (import.meta.env.VITE_PLATFORM === 'on' ? (await import('./server')).serverAccounts : (await import('./device')).deviceAccounts);
