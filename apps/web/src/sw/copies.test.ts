import { describe, expect, it, vi } from 'vitest';
import { digestOf, isKept } from '../../build/offlineCopy';
import { COPIES, copies, digest, isPage, type List } from './copies';

const SCOPE = 'https://x.test/kids-games/';
const OLD = `workbox-precache-v2-${SCOPE}`;
const page = (build: string) => `<!doctype html><html><head><meta name="poiana-build" content="${build}"></head><body>${build}</body></html>\n`;

/** The device: a Cache Storage that may run out of room. */
function device(room = { left: Infinity }) {
  const all = new Map<string, Map<string, { body: string; type: string }>>();
  const url = (k: RequestInfo | URL) => new URL(typeof k === 'string' ? k : k instanceof URL ? k.href : k.url).href;
  const cache = (name: string) => {
    const at = all.get(name)!;
    return {
      async match(k: RequestInfo, o?: CacheQueryOptions) {
        const want = url(k);
        const hit = o?.ignoreSearch ? [...at].find(([u]) => u.split('?')[0] === want.split('?')[0])?.[1] : at.get(want);
        return hit && new Response(hit.body, { headers: { 'content-type': hit.type } });
      },
      async put(k: RequestInfo, r: Response) {
        const body = await r.text();
        if (room.left < body.length) throw new DOMException('full', 'QuotaExceededError');
        room.left -= body.length;
        at.set(url(k), { body, type: r.headers.get('content-type') ?? '' });
      },
      async keys() { return [...at.keys()].map((u) => ({ url: u })); },
      async delete(k: RequestInfo) { room.left += at.get(url(k))?.body.length ?? 0; return at.delete(url(k)); },
    };
  };
  const storage = {
    async open(name: string) { if (!all.has(name)) all.set(name, new Map()); return cache(name); },
    async keys() { return [...all.keys()]; },
    async delete(name: string) { return all.delete(name); },
  } as unknown as CacheStorage;
  return { storage, room, all, files: () => [...(all.get(COPIES)?.keys() ?? [])].map((u) => u.slice(SCOPE.length)).filter((u) => !u.startsWith('?')).sort() };
}

type Files = Record<string, string>;
const build = (name: string, files: Files) => {
  const list: List = { build: name, files: { 'index.html': '', ...Object.fromEntries(Object.entries(files).map(([p, b]) => [p, digestOf(Buffer.from(b))])) } };
  return { name, files: { ...files, 'index.html': page(name), 'offline.json': JSON.stringify(list) } as Files };
};
type Build = ReturnType<typeof build>;
const shared = { 'assets/font-AAAAAAAA.woff2': 'font', 'audio/tap.mp3': 'tap' };
const ONE = build('2026-01-01T00:00:00.000Z', { ...shared, 'assets/index-11111111.js': 'one' });
const TWO = build('2026-01-02T00:00:00.000Z', { ...shared, 'assets/index-22222222.js': 'two' });
const THREE = build('2026-01-03T00:00:00.000Z', { ...shared, 'assets/index-33333333.js': 'three' });

/** The worker on a device, beside a host whose build and faults change under it. */
function phone(first: Build, dev = device()) {
  const host = { now: first, answer: (_path: string): Response | Promise<Response> | null => null, asked: [] as string[] };
  let clock = 0;
  const windows = ['w1'];
  const told: string[] = [];
  const boot = () => copies({
    scope: SCOPE, caches: dev.storage, clock: () => clock, free: async () => dev.room.left, windows: async () => windows, tell: (now) => told.push(now),
    fetch: async (u, init) => {
      const path = u.slice(SCOPE.length).split('?')[0]!;
      host.asked.push(path);
      const cut = new Promise<never>((_, no) => { init?.signal?.addEventListener('abort', () => no(new DOMException('cut', 'AbortError'))); });
      const odd = await Promise.race([host.answer(path), cut]);
      if (odd) return odd;
      const body = host.now.files[path];
      return body === undefined ? new Response('<html>404</html>', { status: 404 }) : new Response(body, { headers: { 'content-type': 'text/x', 'content-encoding': 'gzip' } });
    },
  });
  return { host, dev, windows, told, boot, kept: boot(), later: (ms: number) => { clock += ms; } };
}
const textOf = async (r: Response | undefined) => r?.text();
const portal = () => new Response('<html><h1>Hotel Wi-Fi</h1></html>', { status: 200 });

describe('the copy of a version', () => {
  it('opens once it is whole; a newer one takes its place, and what is the same is not asked for again', async () => {
    const p = phone(ONE);
    expect(await p.kept.look()).toEqual({ now: ONE.name, host: ONE.name });
    expect(await textOf(await p.kept.page())).toBe(page(ONE.name));
    p.host.now = TWO;
    p.host.asked = [];
    const coming = vi.fn();
    expect(await p.kept.look(coming)).toEqual({ now: TWO.name, host: TWO.name });
    expect(coming).toHaveBeenCalledOnce();
    expect(p.host.asked.sort()).toEqual(['assets/index-22222222.js', 'index.html', 'offline.json']);
    expect(await textOf(await p.kept.page())).toBe(page(TWO.name));
    expect(p.told).toEqual([ONE.name, TWO.name]);
  });

  it.each([
    ['nothing answers', () => Promise.reject(new TypeError('net'))],
    ['a sign-in page answers 200', portal],
    ['the host is down', () => new Response('503', { status: 503 })],
    ['the answer is cut', () => new Response(TWO.files['offline.json']!.slice(0, 40))],
  ])('stays as it is when %s, for the list and for a file alike', async (_, answer) => {
    const p = phone(ONE);
    await p.kept.look();
    p.host.now = TWO;
    p.host.answer = answer;
    expect((await p.kept.look()).now).toBe(ONE.name);
    p.host.answer = (path) => (/index-2/.test(path) ? answer() : null);
    expect(await p.kept.look()).toEqual({ now: ONE.name, host: TWO.name });
    expect(await textOf(await p.kept.page())).toBe(page(ONE.name));
    expect(await textOf(await p.kept.file('assets/index-11111111.js'))).toBe('one');
    // and goes on from what came, in a worker that was stopped in between
    p.host.answer = () => null;
    p.host.asked = [];
    expect((await p.boot().look()).now).toBe(TWO.name);
    expect(p.host.asked).not.toContain('assets/font-AAAAAAAA.woff2');
  });

  it('never keeps a page of another build, nor a stale file under a new list', async () => {
    const p = phone(ONE);
    await p.kept.look();
    p.host.now = TWO;
    p.host.answer = (path) => (path === 'index.html' ? new Response(page(ONE.name)) : null);
    expect((await p.kept.look()).now).toBe(ONE.name);
    p.host.answer = () => null;
    p.host.now = build('2026-01-04T00:00:00.000Z', { 'audio/tap.mp3': 'new tap' });
    p.host.answer = (path) => (path === 'audio/tap.mp3' ? new Response('tap') : null);
    expect((await p.kept.look()).now).toBe(ONE.name);
  });

  it('a file the browser lost comes back at the next look', async () => {
    const p = phone(ONE);
    await p.kept.look();
    const at = p.dev.all.get(COPIES)!;
    for (const k of at.keys()) if (k.includes('font')) at.delete(k);
    await p.kept.look();
    expect(await textOf(await p.kept.file('assets/font-AAAAAAAA.woff2'))).toBe('font');
  });

  it('one look at a time, and a young answer will do where it is asked for', async () => {
    const p = phone(ONE);
    await Promise.all([p.kept.look(), p.kept.look()]);
    await p.kept.look(undefined, 5000);
    expect(p.host.asked.filter((a) => a === 'offline.json')).toHaveLength(1);
    p.later(6000);
    await p.kept.look(undefined, 5000);
    expect(p.host.asked.filter((a) => a === 'offline.json')).toHaveLength(2);
  });
});

describe('a look on a line that has gone', () => {
  it('gives way to the next opening, for the list and in the middle of the files', async () => {
    const p = phone(ONE);
    await p.kept.look();
    p.host.now = TWO;
    p.host.answer = () => new Promise(() => {});
    const first = p.kept.look();
    await vi.waitFor(() => expect(p.host.asked.filter((a) => a === 'offline.json')).toHaveLength(2));
    p.host.answer = (path) => (/index-2/.test(path) ? new Promise(() => {}) : null);
    p.later(3000);
    const coming = vi.fn();
    const second = p.kept.look(coming, 5000);
    await vi.waitFor(() => expect(p.host.asked).toContain('assets/index-22222222.js'));
    expect(coming).toHaveBeenCalledOnce();
    p.host.answer = () => null;
    p.later(3000);
    p.host.asked = [];
    void p.kept.look();                                // (files may take their time)
    await Promise.resolve();
    expect(p.host.asked).toEqual([]);
    p.later(16_000);
    expect((await p.kept.look()).now).toBe(TWO.name);
    expect((await first).now).toBe(ONE.name);
    expect((await second).now).toBe(ONE.name);
  });
});

describe('no room for the newer version', () => {
  it('the copy there is stays whole and gets its room back; asked again only for another build or some hours later', async () => {
    const p = phone(ONE);
    await p.kept.look();
    const before = p.dev.files();
    p.dev.room.left = 20 + TWO.files['offline.json']!.length;
    p.host.now = TWO;
    expect(await p.kept.look()).toEqual({ now: ONE.name, host: TWO.name, full: true });
    expect(p.dev.files()).toEqual(before);
    p.dev.room.left += 1000;
    p.host.asked = [];
    expect(await p.kept.look()).toEqual({ now: ONE.name, host: TWO.name, full: true });
    expect(p.host.asked).toEqual(['offline.json']);
    expect((await p.kept.told()).full?.build).toBe(TWO.name);
    p.later(7 * 3_600_000);
    p.dev.room.left = Infinity;
    expect(await p.kept.look()).toEqual({ now: TWO.name, host: TWO.name });
    expect((await p.kept.told()).full).toBeUndefined();
  });
  it('is tried again as soon as there is clearly more room', async () => {
    const p = phone(ONE);
    await p.kept.look();
    p.dev.room.left = 20 + TWO.files['offline.json']!.length;
    p.host.now = TWO;
    expect((await p.kept.look()).full).toBe(true);
    p.dev.room.left += 3_000_000;
    expect(await p.kept.look()).toEqual({ now: TWO.name, host: TWO.name });
  });
});

describe('an older build offered by the host', () => {
  it('is a cache that has not heard yet, unless it is still there after twenty minutes: then it was meant', async () => {
    const p = phone(TWO);
    await p.kept.look();
    p.host.now = ONE;
    expect(await p.kept.look()).toEqual({ now: TWO.name, host: TWO.name });
    p.later(5 * 60_000);
    expect((await p.kept.look()).now).toBe(TWO.name);
    p.host.now = TWO;
    await p.kept.look();
    p.host.now = ONE;
    p.later(20 * 60_000);
    expect((await p.kept.look()).now).toBe(TWO.name);
    p.later(20 * 60_000);
    expect((await p.kept.look()).now).toBe(ONE.name);
  });
});

describe('windows still open with an older version', () => {
  it('find their own files, however many publishes later; when the last has gone, so do the files', async () => {
    const p = phone(ONE);
    await p.kept.look();
    await p.kept.here('w1', ONE.name);
    p.windows.push('w2');
    for (const b of [TWO, THREE, build('2026-01-04T00:00:00.000Z', shared)]) { p.host.now = b; await p.kept.look(); await p.kept.here('w2', b.name); }
    expect(await textOf(await p.kept.file('assets/index-11111111.js'))).toBe('one');
    expect(await p.kept.file('assets/index-22222222.js')).toBeUndefined();
    p.windows.splice(0, 1);
    await p.kept.here('w2', p.host.now.name);
    expect(await p.kept.file('assets/index-11111111.js')).toBeUndefined();
    expect(p.dev.files().map((f) => f.split('?')[0])).toEqual(['assets/font-AAAAAAAA.woff2', 'audio/tap.mp3', 'index.html']);
  });

  it('a window that has not said who it is holds the version just before', async () => {
    const p = phone(ONE);
    await p.kept.look();
    p.windows.push('w2');
    p.host.now = TWO;
    await p.kept.look();
    await p.kept.here('w2', TWO.name);
    expect(await textOf(await p.kept.file('assets/index-11111111.js'))).toBe('one');
  });
});

describe('from the worker before this one', () => {
  const old = async () => {
    const p = phone(ONE);
    const was = await p.dev.storage.open(OLD);
    await was.put(`${SCOPE}index.html?__WB_REVISION__=a`, new Response('<html>old page</html>'));
    await was.put(`${SCOPE}assets/old-00000000.js`, new Response('old chunk'));
    await was.put(`${SCOPE}audio/tap.mp3?__WB_REVISION__=b`, new Response('tap'));
    await was.put(`${SCOPE}index.html?__WB_REVISION__=c`, new Response('<html>half of a next one</html>'));
    return p;
  };
  it('its copy opens until ours is whole; its files are used where they are the same', async () => {
    const p = await old();
    expect(await textOf(await p.kept.page())).toBe('<html>old page</html>');
    await p.kept.look();
    expect(p.host.asked).not.toContain('audio/tap.mp3');
    expect(await textOf(await p.kept.page())).toBe(page(ONE.name));
  });
  it('its pages find their chunks for as long as one is open; then its cache goes', async () => {
    const p = await old();
    await p.kept.look();
    p.windows.push('w2');
    await p.kept.here('w1', ONE.name);
    expect(await textOf(await p.kept.file('assets/old-00000000.js'))).toBe('old chunk');
    p.windows.pop();
    await p.kept.here('w1', ONE.name);
    expect(await p.kept.file('assets/old-00000000.js')).toBeUndefined();
    expect(await p.dev.storage.keys()).toEqual([COPIES]);
  });
});

it('the build and the worker count a digest the same way; the lists hold what the app needs and no more', async () => {
  const bytes = Buffer.from('Țup și Martinel');
  expect(await digest(new Uint8Array(bytes).buffer)).toBe(digestOf(bytes));
  expect(isPage(page('b1'), 'b1"')).toBe(true);
  expect([isPage(page('b1').slice(0, 90), 'b1"'), isPage(page('b2'), 'b1"'), isPage('<html>Hotel</html>')]).toEqual([false, false, false]);
  expect(['index.html', 'assets/a-12345678.js', 'icons/favicon.svg', 'manifest.webmanifest'].every(isKept)).toBe(true);
  expect(['sw.js', 'offline.json', 'importmap.json', 'csp.json', 'og/x.png', 'assets/admin-1.js', 'assets/reporting-1.js', 'audio/voice/en/a.mp3', 'assets/a.js.br', '_headers'].some(isKept)).toBe(false);
});
