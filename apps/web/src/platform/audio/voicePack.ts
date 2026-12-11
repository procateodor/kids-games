import type { Locale } from '@poiana/shared';
import manifestJson from '@/content/audio-manifest.json';

/** The runtime cache of the English voice; the service worker's route reads it cache-first (doc 09 §3.8, doc 11 §A.2). */
export const VOICE_PACK_CACHE = 'poiana-voice-en-v1';
const PARALLEL = 4;

type Entry = { file: string; bytes: number };
type Manifest = { voice?: Partial<Record<Locale, Record<string, Entry>>> };

const complete = new Set<Locale>();
const running = new Map<Locale, Promise<boolean>>();

/** True once every file of the locale's voice block is in its cache, in this session. */
export const voicePackComplete = (locale: Locale): boolean => complete.has(locale);

/**
 * Fills the English voice cache in idle time: fetches every file of `manifest.voice.en` that is missing from the
 * cache or whose cached length differs from the manifest's `bytes`, four at a time. Never rejects; play never waits
 * for it. Romanian is precached by the service worker and needs no pack.
 */
export function warmVoicePack(locale: Locale, manifest: Manifest = manifestJson as Manifest, base = import.meta.env.BASE_URL): Promise<boolean> {
  if (locale !== 'en') return Promise.resolve(true);
  const block = manifest.voice?.[locale];
  if (!block || typeof caches === 'undefined' || typeof fetch === 'undefined') return Promise.resolve(false);
  const existing = running.get(locale);
  if (existing) return existing;
  const job = (async () => {
    try {
      const cache = await caches.open(VOICE_PACK_CACHE);
      const entries = Object.values(block);
      const todo: Entry[] = [];
      for (const e of entries) {
        const hit = await cache.match(base + 'audio/' + e.file);
        const length = hit ? (await hit.clone().arrayBuffer()).byteLength : -1;
        if (length !== e.bytes) todo.push(e);
      }
      let ok = true;
      let next = 0;
      const worker = async () => {
        while (next < todo.length) {
          const e = todo[next++]!;
          const url = base + 'audio/' + e.file;
          try {
            const res = await fetch(url);
            if (res.ok) await cache.put(url, res); else ok = false;
          } catch { ok = false; }
        }
      };
      await Promise.all(Array.from({ length: Math.min(PARALLEL, todo.length) }, worker));
      if (ok) complete.add(locale);
      return ok;
    } catch {
      return false;
    } finally {
      running.delete(locale);
    }
  })();
  running.set(locale, job);
  return job;
}

/** Runs `warmVoicePack` when the browser is idle (or after a second). */
export function warmVoicePackWhenIdle(locale: Locale): void {
  if (locale !== 'en') return;
  const run = () => void warmVoicePack(locale);
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 5000 }); else setTimeout(run, 1000);
}
