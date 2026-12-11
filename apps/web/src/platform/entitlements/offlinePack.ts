import { contentManifest, type ContentManifest } from '@poiana/shared';
import { fetchPlus, levelUrl, PLUS_CACHE } from './remoteLevels';

/**
 * „Descarcă pentru offline” (doc 18 §6): every plus level of the manifest into the plus cache, so a class can play
 * them without a network while the statement is valid. Removed on sign-out, unpairing, or when the plan lapses.
 */
export const PACK_KEY = 'poiana.pack.v1';
export interface PackStatus { version: string; levels: number; at: number }

export function packStatus(): PackStatus | null {
  try {
    const v = JSON.parse(localStorage.getItem(PACK_KEY) ?? 'null') as PackStatus | null;
    return v && typeof v.version === 'string' && typeof v.levels === 'number' ? v : null;
  } catch { return null; }
}

export class PackError extends Error {
  constructor(readonly reason: 'network' | 'locked' | 'storage') { super(reason); }
}

export async function downloadPack(onProgress?: (done: number, total: number) => void): Promise<PackStatus> {
  if (typeof caches === 'undefined') throw new PackError('storage');
  let res: Response;
  try { res = await fetchPlus('/api/v1/content/manifest'); } catch { throw new PackError('network'); }
  if (res.status === 401 || res.status === 403) throw new PackError('locked');
  if (!res.ok) throw new PackError('network');
  const manifest: ContentManifest = contentManifest.parse(await res.json());
  const cache = await caches.open(PLUS_CACHE);
  let done = 0;
  onProgress?.(0, manifest.levels.length);
  for (const l of manifest.levels) {
    const url = levelUrl(l.gameId, l.levelId);
    let r: Response;
    try { r = await fetchPlus(url); } catch { throw new PackError('network'); }
    if (r.status === 401 || r.status === 403) throw new PackError('locked');
    if (!r.ok) throw new PackError('network');
    try { await cache.put(url, r); } catch { throw new PackError('storage'); }
    onProgress?.(++done, manifest.levels.length);
  }
  const status = { version: manifest.version, levels: manifest.levels.length, at: Date.now() };
  try { localStorage.setItem(PACK_KEY, JSON.stringify(status)); } catch { /* the cache is what counts */ }
  return status;
}

/** Forget every plus level on this device (also those cached by playing). */
export async function deletePack(): Promise<void> {
  try { localStorage.removeItem(PACK_KEY); } catch { /* nothing to remove */ }
  if (typeof caches !== 'undefined') await caches.delete(PLUS_CACHE).catch(() => false);
}
