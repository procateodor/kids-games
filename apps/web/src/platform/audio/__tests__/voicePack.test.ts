import { afterEach, describe, expect, it, vi } from 'vitest';

/** Doc 09 §11 item 18, with fetch and Cache Storage mocked. */
const manifest = (n: number) => ({
  voice: { en: Object.fromEntries(Array.from({ length: n }, (_, i) => [`l${i}`, { file: `voice/en/l${i}.mp3`, bytes: 10 }])) },
});

function mockCache(initial: Record<string, number>) {
  const store = new Map<string, number>(Object.entries(initial));
  const cache = {
    match: vi.fn(async (url: string) => (store.has(url) ? { clone: () => ({ arrayBuffer: async () => new ArrayBuffer(store.get(url)!) }) } : undefined)),
    put: vi.fn(async (url: string) => { store.set(url, 10); }),
  };
  vi.stubGlobal('caches', { open: vi.fn(async () => cache) });
  return { cache, store };
}

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('warmVoicePack', () => {
  it('fetches only missing or changed files, at most four at a time', async () => {
    const { cache } = mockCache({ '/audio/voice/en/l0.mp3': 10, '/audio/voice/en/l1.mp3': 7 });
    let inFlight = 0, peak = 0;
    const fetchMock = vi.fn(async () => {
      inFlight++; peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return { ok: true } as Response;
    });
    vi.stubGlobal('fetch', fetchMock);
    const { warmVoicePack, voicePackComplete } = await import('../voicePack');
    await expect(warmVoicePack('en', manifest(10), '/')).resolves.toBe(true);
    const urls = fetchMock.mock.calls.map((c) => (c as unknown[])[0]);
    expect(urls).not.toContain('/audio/voice/en/l0.mp3');
    expect(urls).toContain('/audio/voice/en/l1.mp3');          // cached length differs from bytes
    expect(urls).toHaveLength(9);
    expect(peak).toBeLessThanOrEqual(4);
    expect(cache.put).toHaveBeenCalledTimes(9);
    expect(voicePackComplete('en')).toBe(true);
  });

  it('a failed fetch does not reject', async () => {
    mockCache({});
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    const { warmVoicePack, voicePackComplete } = await import('../voicePack');
    await expect(warmVoicePack('en', manifest(3), '/')).resolves.toBe(false);
    expect(voicePackComplete('en')).toBe(false);
  });

  it('does nothing for Romanian or without an English block', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    mockCache({});
    const { warmVoicePack } = await import('../voicePack');
    await warmVoicePack('ro', manifest(3), '/');
    await expect(warmVoicePack('en', { voice: {} }, '/')).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
