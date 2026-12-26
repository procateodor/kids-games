import { LIST, copies, isPage } from './copies';

/**
 * The service worker (D-279). It answers from the copy of the app that is whole on the device, at once and whatever the
 * net is like, and looks for a newer one behind each opening; the page (platform/offline/copy.ts) waits for that look a
 * moment under its loading picture and starts again when something newer has come. The worker itself hardly ever changes
 * and knows no version: that is all data (copies.ts), so a new worker may take over at once, whatever is open.
 */
// The few parts of a worker's own world used here (TypeScript has them in a library that cannot stand beside the page's).
interface Late extends Event { waitUntil(p: Promise<unknown>): void }
interface Asked extends Late { request: Request; respondWith(r: Promise<Response>): void }
interface Window { id: string; url: string; postMessage(m: unknown): void }
interface Heard extends Late { data?: { ask?: string; build?: string; within?: number; type?: string } | null; source: Window | null; ports: readonly MessagePort[] }
interface Scope {
  registration: { scope: string; active: unknown };
  clients: { claim(): Promise<void>; matchAll(o: { type: 'window'; includeUncontrolled: true }): Promise<Window[]> };
  skipWaiting(): Promise<void>;
  addEventListener(type: 'install' | 'activate', on: (e: Late) => void): void;
  addEventListener(type: 'fetch', on: (e: Asked) => void): void;
  addEventListener(type: 'message', on: (e: Heard) => void): void;
}
const sw = self as unknown as Scope;
const SCOPE = sw.registration.scope;
/** Filled as the voice is asked for, and by the page (platform/audio/voicePack.ts). */
const VOICE = 'poiana-voice-en-v1';
/** With no room for a newer copy the page comes from the net, unless it takes longer than this. */
const NET_MS = 3000;

const windows = async () => (await sw.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((w) => w.url.startsWith(SCOPE));
const kept = copies({
  scope: SCOPE, caches, clock: Date.now,
  free: async () => { try { const { quota = 0, usage = 0 } = await navigator.storage.estimate(); return quota - usage; } catch { return 0; } },
  fetch: (url, init) => fetch(url, init),
  windows: async () => (await windows()).map((w) => w.id),
  tell: (now) => void windows().then((all) => all.forEach((w) => w.postMessage({ now }))),
});
/** The worker before this one kept its copy in a cache of this name; its pages are still about while it is there. */
const before = async () => (await caches.keys()).some((k) => k.includes('-precache-') && k.includes(SCOPE));

/**
 * Whether a page of the version before may be in the middle of something. Its own code loads it again when a worker found
 * long after its start takes over, wherever the child is. Only Chrome says at which address a page is now, and not where
 * it began; elsewhere the new worker waits until the old pages are closed, or until their own key is pressed.
 */
async function mayPlay(): Promise<boolean> {
  if (!(await before())) return false;
  const open = await windows();
  return open.length > 0 && (!('userAgentData' in navigator) || open.some((w) => /^(joaca|cont|cine|jocuri\/(in-doi|profil))/.test(w.url.slice(SCOPE.length))));
}

sw.addEventListener('install', (e) => e.waitUntil((async () => {
  await kept.look();
  // an active worker always has a copy to open; without one the next opening tries again, and goes on from what has come
  if (!(await kept.told()).now && !(await before())) throw new Error('the copy is not whole yet');
  if (!(await mayPlay())) await sw.skipWaiting();
})()));
sw.addEventListener('activate', (e) => e.waitUntil(sw.clients.claim()));

/** Our own page from the net, or nothing: a sign-in page, an error or a wait too long is not one. */
async function fromNet(): Promise<Response | undefined> {
  try {
    const res = await fetch(SCOPE, { cache: 'no-cache', credentials: 'same-origin', signal: AbortSignal.timeout(NET_MS) });
    const html = res.ok ? await res.text() : '';
    return isPage(html) ? new Response(html, { headers: res.headers }) : undefined;
  } catch { return undefined; }
}

async function page(request: Request): Promise<Response> {
  const { now, full } = await kept.told();
  return ((!now || full) && navigator.onLine ? await fromNet() : undefined) ?? await kept.page() ?? fetch(request);
}

async function file(request: Request, path: string): Promise<Response> {
  if (path.startsWith('audio/voice/en/')) {
    const cache = await caches.open(VOICE);
    const hit = await cache.match(request);
    if (hit) return hit;
    const res = await fetch(request);
    if (res.ok) await cache.put(request, res.clone()).catch(() => {});
    return res;
  }
  return await kept.file(path).catch(() => undefined) ?? fetch(request);
}

sw.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !(url.origin + url.pathname).startsWith(SCOPE)) return;
  const path = url.pathname.slice(new URL(SCOPE).pathname.length);
  if (/^api\//.test(path) || path === LIST || path === 'sw.js') return;
  if (request.mode !== 'navigate') { e.respondWith(file(request, path)); return; }
  // (a file opened by its address, and the way out of a copy that does not work, ?sw=off)
  if (/^(audio|icons)\//.test(path)) return;
  if (url.searchParams.get('sw') === 'off') { e.respondWith((async () => await fromNet() ?? await kept.page() ?? fetch(request))()); return; }
  e.respondWith(page(request).catch(() => fetch(request)));
  if (navigator.onLine) e.waitUntil(kept.look().catch(() => {})); // (a page whose own code is broken gets the next version all the same)
});

sw.addEventListener('message', (e) => {
  const { data, source, ports: [port] } = e;
  if (data?.type === 'SKIP_WAITING') void sw.skipWaiting(); // („Actualizează”, on a page of the version before)
  if (data?.ask === 'newest') e.waitUntil(kept.look(() => port?.postMessage({ coming: true }), data.within).then((found) => port?.postMessage(found), () => port?.postMessage({ now: '' })));
  if (data?.ask === 'here' && source && data.build) e.waitUntil(kept.here(source.id, data.build).then(async () => port?.postMessage({ now: (await kept.told()).now })).catch(() => {}));
});
