/**
 * The copies of the app that are kept for offline (D-279). A version is data, not a worker: `offline.json` names every
 * file of a build and the first letters of its digest. Its files come first, each checked, then its list, then one record
 * that says which version is served. Until that last write the version before is the one that opens, so a download that was
 * cut, refused or out of room changes nothing, and goes on later from what is here. A file two versions share is kept once.
 */
export const COPIES = 'poiana-app-v1';
export const LIST = 'offline.json';
export const PAGE = 'index.html';

/** A build: its name (the time it was made) and its files with their digests; the page has none, it is known by its mark. */
export interface List { build: string; files: Record<string, string> }
interface Told {
  /** The version that opens; '' before the first is whole. */
  now: string;
  /** Older ones, the latest first, for windows still open with them. */
  before: string[];
  /** The one being fetched. */
  coming?: string;
  /** The one there was no room for, when, and how much was free then. */
  full?: { build: string; at: number; free: number };
  /** An older build than ours offered by the host, and since when. */
  older?: { build: string; at: number };
  /** The windows that said which version they are. */
  open?: Record<string, string>;
}
/** `host`: the build the host has now, when it answered. */
export interface Found { now: string; host?: string; full?: boolean }

export interface World {
  scope: string;
  caches: CacheStorage;
  fetch(url: string, init?: RequestInit): Promise<Response>;
  clock(): number;
  /** Bytes free for this site, as the browser counts them; 0 when it does not say. */
  free(): Promise<number>;
  /** The windows of the app that are open, by id. */
  windows(): Promise<string[]>;
  /** A new version is whole and opens from now on. */
  tell(now: string): void;
}

const ASIDE = 6;                                       // files at a time
const LIST_MS = 10_000;
const FILE_MS = 60_000;
/** A look that has heard nothing for so long, for the list and then for a file, gives way to a new one: the line it began on may be gone. */
const DEAF_MS = 2000;
const STUCK_MS = 15_000;
/** An older build is a host's cache that has not heard yet (ten minutes); past this it is a step back on purpose. */
const BACK_MS = 20 * 60_000;
const FULL_MS = 6 * 3_600_000;
/** So much more free than when there was no room: worth trying again before that. (Chrome may name one round number whatever is free.) */
const MORE = 2_000_000;
const HASHED = /^assets\/.+-[\w-]{8}\.\w+$/;
/** The precache of the worker before this one: its pages and its offline copy live there until ours is whole. */
const OLD = /-precache-/;

const isList = (v: unknown): v is List => {
  const { build, files } = (v ?? {}) as Partial<List>;
  return typeof build === 'string' && !!build && !!files && typeof files === 'object' && PAGE in files && Object.values(files).every((d) => typeof d === 'string');
};
export const digest = async (bytes: ArrayBuffer): Promise<string> =>
  btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0, 9))).replaceAll('+', '-').replaceAll('/', '_');
/** Whether this is our page, whole, and of this build when one is named: a hotel's sign-in page answers 200 too. */
export const isPage = (html: string, build = ''): boolean => html.includes(`name="poiana-build" content="${build}`) && /<\/html>\s*$/.test(html);

class NoRoom extends Error {}
/** (AbortSignal.any is younger than the oldest Safari we serve) */
function within(stop: AbortSignal, ms: number): AbortSignal {
  const c = new AbortController();
  const end = () => c.abort();
  if (stop.aborted) end(); else stop.addEventListener('abort', end, { once: true });
  setTimeout(end, ms);
  return c.signal;
}

export function copies(world: World) {
  const { scope, clock } = world;
  const open = () => world.caches.open(COPIES);
  const TOLD = `${scope}?told`;
  const listAt = (build: string) => `${scope}?list=${build}`;
  const fileAt = (path: string, d: string, build: string) => `${scope}${path}?is=${d || build}`;
  const put = async (key: string, res: Response) => {
    try { await (await open()).put(key, res); } catch (e) { throw (e as Error | null)?.name === 'QuotaExceededError' ? new NoRoom() : e; }
  };

  async function told(): Promise<Told> {
    try { return { now: '', before: [], ...(await (await (await open()).match(TOLD))?.json() as Partial<Told> | undefined) }; } catch { return { now: '', before: [] }; }
  }
  /** One change of the record at a time, each made on what is there then: a window may speak while a download ends. */
  let queue: Promise<unknown> = Promise.resolve();
  function say(change: (t: Told) => Told): Promise<Told> {
    const done = queue.then(async () => {
      const t = await told();
      const next = change(t);
      if (JSON.stringify(next) !== JSON.stringify(t)) await put(TOLD, new Response(JSON.stringify(next)));
      return next;
    });
    queue = done.catch(() => {});
    return done;
  }

  const lists = new Map<string, List>();               // (a build's list never changes)
  async function listOf(build: string): Promise<List | undefined> {
    if (!build) return undefined;
    let list = lists.get(build);
    if (!list) {
      try { const v: unknown = await (await (await open()).match(listAt(build)))?.json(); if (isList(v)) lists.set(build, list = v); } catch { /* as if it were not there */ }
    }
    return list;
  }

  /** The bytes with their kind: what a stored answer needs, without the marks of how it travelled. */
  function plain(body: BodyInit, from: Response): Response {
    const headers = new Headers(from.headers);
    for (const h of ['content-encoding', 'content-length', 'transfer-encoding']) headers.delete(h);
    return new Response(body, { headers });
  }

  async function oldCaches(): Promise<Cache[]> {
    try { return await Promise.all((await world.caches.keys()).filter((k) => OLD.test(k) && k.includes(scope)).map((k) => world.caches.open(k))); } catch { return []; }
  }
  // (its first entry of a name is the version in use; one that was still coming stands after it)
  async function old(path: string): Promise<Response | undefined> {
    for (const c of await oldCaches()) { const hit = await c.match(scope + path, { ignoreSearch: true }); if (hit) return hit; }
    return undefined;
  }

  async function bring(path: string, d: string, build: string, inOld: ReadonlySet<string>, stop: AbortSignal): Promise<void> {
    const good = async (res: Response): Promise<Response | null> => {
      if (!res.ok) return null;
      if (!d) { const html = await res.text(); return isPage(html, `${build}"`) ? plain(html, res) : null; }
      const bytes = await res.arrayBuffer();
      return (await digest(bytes)) === d ? plain(bytes, res) : null;
    };
    const key = fileAt(path, d, build);
    const here = d && inOld.has(path) ? await old(path) : undefined;
    let file = here && await good(here);
    const signal = within(stop, FILE_MS);
    // a name that changes with its content may come from the browser's own store; any other goes past every cache there is
    if (!file && HASHED.test(path)) file = await good(await world.fetch(scope + path, { credentials: 'same-origin', signal }));
    if (!file) file = await good(await world.fetch(key, { credentials: 'same-origin', cache: 'reload', signal }));
    if (!file) throw new Error(`not ours: ${path}`);
    await put(key, file);
  }

  /** Every file of the list on the device; what is here already is not asked for again. */
  async function fill(list: List, stop: AbortController, stir: () => void): Promise<void> {
    const have = new Set((await (await open()).keys()).map((r) => r.url));
    const todo = Object.entries(list.files).filter(([path, d]) => !have.has(new URL(fileAt(path, d, list.build)).href));
    // (by name first: asking the old cache for each file took longer than fetching it)
    const inOld = new Set<string>();
    if (todo.length) for (const c of await oldCaches()) for (const r of await c.keys()) inOld.add(r.url.split('?')[0]!.slice(scope.length));
    const hand = async () => {
      for (let next = todo.shift(); next && !stop.signal.aborted; next = todo.shift()) { await bring(next[0], next[1], list.build, inOld, stop.signal); stir(); }
    };
    try { await Promise.all(Array.from({ length: ASIDE }, hand)); } catch (e) { stop.abort(); throw e; }
    if (stop.signal.aborted) throw new Error('stopped');
  }

  /** Lets go of every file, list and window that no kept version needs. */
  async function tidy(t: Told): Promise<void> {
    const cache = await open();
    const keep = new Set([TOLD]);
    for (const build of [t.now, ...t.before, t.coming ?? '']) {
      const list = await listOf(build);
      if (!list) continue;
      keep.add(listAt(build));
      for (const [path, d] of Object.entries(list.files)) keep.add(new URL(fileAt(path, d, build)).href);
    }
    for (const r of await cache.keys()) if (!keep.has(r.url)) await cache.delete(r);
  }

  async function hosted(stop: AbortSignal): Promise<List | null> {
    try {
      const res = await world.fetch(scope + LIST, { credentials: 'same-origin', cache: 'no-cache', signal: within(stop, LIST_MS) });
      const v: unknown = res.ok ? await res.json() : null;
      return isList(v) ? v : null;
    } catch { return null; }
  }

  async function look(stop: AbortController, stir: () => void, onComing: () => void): Promise<Found> {
    const list = await hosted(stop.signal);
    stir();
    const { now, older, full } = await told();
    if (!list) return { now };
    const host = list.build;
    if (host < now) {
      if (older?.build !== host) await say((t) => ({ ...t, older: { build: host, at: clock() } }));
      if (older?.build !== host || clock() - older.at < BACK_MS) return { now, host: now };
    }
    if (full?.build === host && clock() - full.at < FULL_MS && await world.free() < full.free + MORE) return { now, host, full: true };
    lists.set(host, list);
    try {
      if (host !== now) {
        onComing();
        await put(listAt(host), new Response(JSON.stringify(list)));
        await say((t) => ({ ...t, coming: host }));
      }
      await fill(list, stop, stir);                                // (the version in use too: a file the browser has lost comes back)
      await say((t) => ({
        now: host, open: t.open,
        before: host === now ? t.before : [now, ...t.before].filter((b, i, all) => b && b !== host && all.indexOf(b) === i),
      }));
    } catch (e) {
      if (!(e instanceof NoRoom) || host === now) return { now, host };
      // no room: the copy there is stays, and gets back what this one took; the pages come from the net (sw.ts)
      const t: Told = { ...await told(), coming: undefined };
      await tidy(t).catch(() => {});
      const none = { build: host, at: clock(), free: await world.free() };
      await say((was) => ({ ...was, coming: undefined, full: none })).catch(() => {});
      return { now, host, full: true };
    }
    if (host !== now) world.tell(host);
    return { now: host, host };
  }

  interface Going { found: Promise<Found>; stop: AbortController; coming: boolean; stirred: number; heard: Set<() => void> }
  let going: Going | null = null;
  let last: { found: Found; at: number } | null = null;
  return {
    told,
    /**
     * Asks the host for a newer version and brings it whole. One look at a time; `within`: an answer this young will do.
     * `coming` is called once something newer is on its way.
     */
    look(coming?: () => void, within = 0): Promise<Found> {
      const deaf = going && clock() - going.stirred > (going.coming ? STUCK_MS : DEAF_MS);
      if (deaf) { going!.stop.abort(); going = null; }
      if (!going) {
        if (!deaf && last && clock() - last.at < within) return Promise.resolve(last.found);
        const heard = new Set<() => void>();
        const stop = new AbortController();
        const mine: Going = going = {
          coming: false, heard, stop, stirred: clock(),
          found: look(stop, () => { mine.stirred = clock(); }, () => { mine.coming = true; heard.forEach((f) => f()); })
            .then((found) => { if (going === mine) last = { found, at: clock() }; return found; }).finally(() => { if (going === mine) going = null; }),
        };
      }
      if (coming) { if (going.coming) coming(); else going.heard.add(coming); }
      return going.found;
    },
    /** The page of the version in use, or of the worker before this one. */
    async page(): Promise<Response | undefined> {
      const { now } = await told();
      return (now ? await (await open()).match(fileAt(PAGE, '', now)) : undefined) ?? old(PAGE);
    },
    /** A file by its name: of the version in use, of one that a window still has, or of the worker before. */
    async file(path: string): Promise<Response | undefined> {
      const t = await told();
      for (const build of [t.now, ...t.before]) {
        const d = (await listOf(build))?.files[path];
        if (d === undefined) continue;
        const hit = await (await open()).match(fileAt(path, d, build));
        if (hit) return hit;
      }
      return old(path);
    },
    /** A window says which version it is; versions no window has any more go. */
    async here(id: string, build: string): Promise<void> {
      const ids = await world.windows();
      let had = 0;
      let alone = false;
      const t = await say((was) => {
        const open = Object.fromEntries(Object.entries({ ...was.open, [id]: build }).filter(([w]) => ids.includes(w)));
        had = was.before.length;
        alone = !!was.now && build === was.now && ids.every((w) => w === id);
        // (with other windows about, the version just before stays whatever they said: one may be opening this moment)
        return { ...was, open, before: alone ? [] : was.before.filter((b, i) => i === 0 || Object.values(open).includes(b)) };
      });
      if (alone) for (const k of await world.caches.keys()) if (OLD.test(k) && k.includes(scope)) await world.caches.delete(k);
      if (t.before.length < had && !going) await tidy(t);
    },
  };
}
export type Copies = ReturnType<typeof copies>;
