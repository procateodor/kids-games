import type { RemoteLevelSource } from '@/engine-kit/loadLevel';
import { LevelLockedError, LevelNotFoundError } from '@/engine-kit/errors';

/**
 * Plus levels (doc 18 §6): fetched from the API with the session's cookie and kept in a cache of their own,
 * `poiana-plus-v1`, which the service worker never touches. Offline, a level comes from that cache or not at all.
 */
export const PLUS_CACHE = 'poiana-plus-v1';
export const levelUrl = (gameId: string, levelId: string) => `/api/v1/content/levels/${encodeURIComponent(gameId)}/${encodeURIComponent(levelId)}`;
const hasCaches = () => typeof caches !== 'undefined';

export async function fetchPlus(url: string): Promise<Response> {
  return fetch(url, { credentials: 'same-origin', headers: { 'X-Client-Version': __APP_RELEASE__ } });
}

export const remoteLevelSource: RemoteLevelSource = async (gameId, levelId) => {
  const url = levelUrl(gameId, levelId);
  let res: Response | null = null;
  try { res = await fetchPlus(url); } catch { /* offline: the cache below */ }
  if (res?.ok) {
    if (hasCaches()) { try { await (await caches.open(PLUS_CACHE)).put(url, res.clone()); } catch { /* storage full: plays without keeping */ } }
    return res.json() as Promise<unknown>;
  }
  if (res && (res.status === 401 || res.status === 403)) throw new LevelLockedError(levelId, 'no-plan');
  if (res?.status === 404) throw new LevelNotFoundError(gameId, levelId);
  const cached = hasCaches() ? await (await caches.open(PLUS_CACHE)).match(url).catch(() => undefined) : undefined;
  if (cached) return cached.json() as Promise<unknown>;
  throw new LevelLockedError(levelId, 'offline');
};
