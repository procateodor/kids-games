import { BUILD } from '@/platform/version/build';
import { isQuiet, watchHands } from '@/platform/version/quiet';

/**
 * The page's side of the copy kept for offline (D-279; the worker's is src/sw). Opening: the page came at once from the copy
 * there is; while it starts, under its loading picture, it asks whether there is a newer one, and starts again in it before
 * anything is drawn. Open for long: it asks again when it comes back to the front, when the internet does, and every half
 * hour, and moves on its own at a moment when nothing is going on (version/quiet.ts).
 */

/** `now`: the version that opens. `host`: the build the host has, when it answered. `full`: no room for that one here. */
interface Found { now: string; host?: string; full?: boolean; coming?: true }

/** With no answer by then the copy opens. */
const ANSWER_MS = 2500;
/** A newer version is on its way: so long is it worth waiting for before anything is shown. */
const WHOLE_MS = 6000;
const EVERY_MS = 30 * 60_000;
/** What had no answer or was cut in the middle is asked for again, each time later: a phone says „online” before its line carries. */
const AGAIN_MS = 5000;
const GAP_MS = 5000;

/**
 * The version this page was loaded again for, kept in its place in the history, which outlives the reload (as
 * app/preloadReload.ts does; sessionStorage stays empty). If the page is not that version all the same, it stays as it is.
 */
const MARK = 'poianaVersion';
/** How far down the page was: the browser puts it back before the app has drawn anything to scroll. */
const TOP = 'poianaTop';
const read = (): Record<string, unknown> => { const s: unknown = typeof history === 'undefined' ? null : history.state; return s && typeof s === 'object' ? (s as Record<string, unknown>) : {}; };
let tried = read()[MARK];

/** What the page would be if it were loaded again: the copy, or with no room for the newest one the host's own (sw.ts). */
const next = (f: Found | null): string => (f?.full ? f.host : f?.now) ?? '';
const isNewer = (f: Found | null): boolean => next(f) > BUILD && next(f) !== tried;

/** (apart, so tests can stand in for the browser) */
export const page = { reload: () => { location.reload(); } };
function move(to: string): boolean {
  try { history.replaceState({ ...read(), [MARK]: to, [TOP]: window.scrollY }, ''); } catch { return false; }
  tried = to;
  page.reload();
  return true;
}

/** Once, with the page drawn: to where it was before it was loaded again. */
function toPlace(): void {
  const { [TOP]: top, ...rest } = read();
  if (typeof top !== 'number') return;
  try { history.replaceState(rest, ''); } catch { return; }
  let left = 30;                                       // (frames: a list may come a moment after the page)
  const go = () => { window.scrollTo({ top, behavior: 'instant' }); if (window.scrollY < top - 1 && left--) requestAnimationFrame(go); };
  if (top) go();
}

function ask(worker: ServiceWorker, what: object, onComing?: () => void): Promise<Found> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => { const f = e.data as Found; if (f.coming) onComing?.(); else { resolve(f); port1.close(); } };
    worker.postMessage(what, [port2]);
  });
}

/** At an opening: whether the page is being loaded again in a newer version, so that nothing of this one is drawn. */
export async function openNewest(): Promise<boolean> {
  const worker = typeof navigator === 'undefined' ? undefined : navigator.serviceWorker?.controller;
  if (!worker || BUILD === 'dev' || navigator.onLine === false) return false;
  const began = performance.now();
  const found = await new Promise<Found | null>((resolve) => {
    let timer = setTimeout(resolve, ANSWER_MS, null);
    const coming = () => { clearTimeout(timer); timer = setTimeout(resolve, WHOLE_MS - (performance.now() - began), null); };
    // (the worker began to look as it answered with this page)
    ask(worker, { ask: 'newest', within: 5000 }, coming).then((f) => { clearTimeout(timer); resolve(f); }, () => resolve(null));
  });
  return isNewer(found) && move(next(found));
}

interface Hears {
  /** The app is whole on the device. */
  ready(): void;
  /** A newer version is, and waits for a quiet moment. */
  newer(): void;
  /** It cannot be: the browser has no worker for us, or the device no room. */
  not(): void;
}
let registration: ServiceWorkerRegistration | undefined;
let hears: Hears | undefined;
let waiting: string | undefined;
let clock: ReturnType<typeof setInterval> | undefined;

function hear(f: Found | null): void {
  if (f?.now) hears?.ready(); else if (f?.full) hears?.not();
  if (!isNewer(f)) return;
  waiting = next(f);
  hears?.newer();
  clock ??= setInterval(() => { if (waiting && isQuiet()) goSoftly(); }, 1000);
}
/** How long the page takes to go when it moves by itself. */
const GOES_MS = 240;
let going: Animation | undefined;
/**
 * By itself, at a quiet moment: the page fades to its own ground, where the leaf of the loading picture comes, instead of being
 * gone from one frame to the next. A hand on it meanwhile, and it is back and stays for now. With motion off it goes at once.
 */
function goSoftly(): void {
  if (going) return;
  const now = () => { clearInterval(clock); clock = undefined; moveNow(); };
  const root = document.getElementById('root');
  const still = document.documentElement.dataset.reducedMotion === 'true' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!root?.animate || still || document.hidden) { now(); return; }
  going = root.animate({ opacity: [1, 0] }, { duration: GOES_MS, easing: 'ease-in', fill: 'forwards' });
  const back = () => { going?.cancel(); going = undefined; };
  going.onfinish = () => {
    if (!clock || !isQuiet()) { back(); return; }
    now();
    // (the browser did not load it again after all: the page is not left empty)
    setTimeout(back, 4000);
  };
}
/** Moves to the version that waits: at a quiet moment, or when a grown-up asks for it. */
export function moveNow(): void { if (waiting) move(waiting); else page.reload(); }

const sw = () => `${import.meta.env.BASE_URL}sw.js`;
let asked = 0;
let again: ReturnType<typeof setTimeout> | undefined;
let wait = AGAIN_MS;
function lookLater(): void { clearTimeout(again); again = setTimeout(() => void look(), wait); wait = Math.min(wait * 2, EVERY_MS); }
async function register(): Promise<ServiceWorkerRegistration> {
  const r = registration = await navigator.serviceWorker.register(sw(), { updateViaCache: 'none' });
  // (a first copy that did not come whole: the browser lets that worker go, and nobody would ask again)
  r.installing?.addEventListener('statechange', (e) => { if ((e.target as ServiceWorker).state === 'redundant' && !r.active) lookLater(); });
  return r;
}
/** Asks for a newer version now. `null`: no answer could be had. */
export async function look(onComing?: () => void): Promise<'latest' | 'newer' | null> {
  if (!registration) return null;
  asked = Date.now();
  clearTimeout(again);
  if (!registration.active && !registration.installing) await register().catch(lookLater);
  if (!registration.active) return null;
  void registration.update().catch(() => {});
  const f = await ask(registration.active, { ask: 'newest' }, onComing);
  hear(f);
  if (f.host ? f.host !== f.now && !f.full : navigator.onLine !== false) lookLater(); else wait = AGAIN_MS;
  return isNewer(f) || waiting ? 'newer' : f.host ? 'latest' : null;
}

/** Registers the worker and goes on listening for as long as the page is open. */
export function followCopy(on: Hears): () => void {
  hears = on;
  const { serviceWorker } = navigator;
  toPlace();
  watchHands();
  const heard = (e: MessageEvent) => hear(e.data as Found);
  // a page that slept through a publish; one whose internet is back
  // (several of these come together; one that comes just after a look is heard at the end of the gap, it may bring the net)
  let later: ReturnType<typeof setTimeout> | undefined;
  const back = () => {
    if (document.hidden || navigator.onLine === false) return;
    clearTimeout(later);
    wait = AGAIN_MS;
    const gap = GAP_MS - Math.abs(Date.now() - asked);
    if (gap > 0) later = setTimeout(back, gap); else void look();
  };
  const timer = setInterval(() => { if (navigator.onLine !== false) void look(); }, EVERY_MS);
  serviceWorker?.addEventListener('message', heard);
  document.addEventListener('visibilitychange', back);
  window.addEventListener('pageshow', back);
  window.addEventListener('online', back);
  void (async () => {
    try {
      if (!serviceWorker) throw new Error('no worker in this browser');
      // (the browser takes these one by one: behind a check of the worker that hangs on a dead line, this one would hang too)
      const known = await serviceWorker.getRegistration();
      if (known?.active) { registration = known; void register().catch(() => {}); } else await register();
      asked = Date.now();
      // who this window is: versions no window has any more are let go
      hear(await ask((await serviceWorker.ready).active!, { ask: 'here', build: BUILD }));
    } catch (error) {
      console.warn('Service worker registration failed', error);
      on.not();
    }
  })();
  return () => {
    if (hears === on) hears = undefined;
    clearInterval(timer);
    clearTimeout(again);
    clearTimeout(later);
    clearInterval(clock);
    clock = undefined;
    serviceWorker?.removeEventListener('message', heard);
    document.removeEventListener('visibilitychange', back);
    window.removeEventListener('pageshow', back);
    window.removeEventListener('online', back);
  };
}
