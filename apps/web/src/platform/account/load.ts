import type { DeviceAccounts } from './device';
import type { ServerAccounts } from './server';

export type BackEnd = DeviceAccounts | ServerAccounts;
let backEnd: BackEnd | undefined;

/** The back end of this build (a literal, so the other one's code is not in it at all: scripts/check-bundle-size.ts). The routes wait for it. */
export async function loadAccounts(): Promise<void> {
  backEnd ??= import.meta.env.VITE_PLATFORM === 'on' ? (await import('./server')).serverAccounts : (await import('./device')).deviceAccounts;
}
/** The back end, once its route has loaded it. */
export const accounts = (): BackEnd => backEnd!;
/** Another one in its place (tests). */
export const standIn = (b: BackEnd): void => { backEnd = b; };
