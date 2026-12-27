import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const HERE = '2026-01-02T00:00:00.000Z', NEXT = '2026-01-03T00:00:00.000Z', PAST = '2026-01-01T00:00:00.000Z';
type Found = { now: string; host?: string; full?: boolean; coming?: true };
/** The worker as the page knows it: `says` answers each question. */
function worker(says: (ask: { ask: string }, tell: (f: Found) => void) => void) {
  const asked: string[] = [];
  const known = { now: false };
  const active = { postMessage: (m: { ask: string }, [port]: MessagePort[]) => { asked.push(m.ask); says(m, (f) => port!.postMessage(f)); } };
  const heard = new Set<(e: MessageEvent) => void>();
  const registration = { active, installing: null, update: async () => {} };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: {
    controller: active, ready: Promise.resolve(registration), register: vi.fn(() => (known.now ? new Promise(() => {}) : Promise.resolve(registration))), getRegistration: async () => (known.now ? registration : undefined),
    addEventListener: (_: string, f: (e: MessageEvent) => void) => heard.add(f), removeEventListener: (_: string, f: (e: MessageEvent) => void) => heard.delete(f),
  } });
  return { asked, active, known, tell: (f: Found) => heard.forEach((h) => h({ data: f } as MessageEvent)) };
}
async function load() {
  vi.resetModules();
  const quiet = { now: true };
  vi.doMock('@/platform/version/quiet', () => ({ isQuiet: () => quiet.now, watchHands: () => {} }));
  const copy = await import('./copy');
  const reload = vi.spyOn(copy.page, 'reload').mockImplementation(() => {});
  return { ...copy, quiet, reload };
}
const hears = () => ({ ready: vi.fn(), newer: vi.fn(), not: vi.fn() });
const ends: (() => void)[] = [];

beforeEach(() => { document.head.innerHTML = `<meta name="poiana-build" content="${HERE}">`; history.replaceState({ idx: 3 }, ''); });
afterEach(() => { ends.splice(0).forEach((f) => f()); vi.useRealTimers(); vi.restoreAllMocks(); vi.doUnmock('@/platform/version/quiet'); document.head.innerHTML = '';
  // @ts-expect-error test cleanup
  delete navigator.serviceWorker; });

describe('an opening', () => {
  it('goes on when it is the newest, when there is no worker, and with no internet asks nobody', async () => {
    const p = await load();
    expect(await p.openNewest()).toBe(false);
    const w = worker((_, tell) => tell({ now: HERE, host: HERE }));
    expect(await p.openNewest()).toBe(false);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(await p.openNewest()).toBe(false);
    expect(w.asked).toEqual(['newest']);
    expect(p.reload).not.toHaveBeenCalled();
  });

  it('gives way to a newer version, once: if the page that comes is not that one, it stays', async () => {
    worker((_, tell) => { tell({ now: HERE, coming: true }); tell({ now: NEXT, host: NEXT }); });
    const p = await load();
    expect(await p.openNewest()).toBe(true);
    expect(p.reload).toHaveBeenCalledOnce();
    expect(history.state).toEqual({ idx: 3, poianaVersion: NEXT, poianaTop: 0 });   // (the router's own keys stay)
    const again = await load();
    expect(await again.openNewest()).toBe(false);
    expect(again.reload).not.toHaveBeenCalled();
  });

  it('with no room for the newest, it is the newest from the host while there is internet, once', async () => {
    worker((_, tell) => tell({ now: HERE, host: NEXT, full: true }));
    const p = await load();
    expect(await p.openNewest()).toBe(true);
    expect(await (await load()).openNewest()).toBe(false);
    expect(history.state).toMatchObject({ poianaVersion: NEXT });
  });

  it('never goes back to an older one', async () => {
    worker((_, tell) => tell({ now: PAST, host: PAST }));
    expect(await (await load()).openNewest()).toBe(false);
  });

  it('waits two seconds and a half for a word, six in all for a version on its way', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const p = await load();
    worker(() => {});
    const done = vi.fn();
    void p.openNewest().then(done);
    await vi.advanceTimersByTimeAsync(2400);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(done).toHaveBeenCalledWith(false);
  });
});

describe('a page that stays open', () => {
  const follow = async (p: Awaited<ReturnType<typeof load>>) => { const on = hears(); ends.push(p.followCopy(on)); await vi.waitFor(() => expect(on.ready).toHaveBeenCalled()); return on; };

  it('says who it is, asks again when it comes back to the front, and moves when nothing is going on', async () => {
    let now = HERE;
    const w = worker((_, tell) => tell({ now, host: now }));
    const p = await load();
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    const on = await follow(p);
    expect(w.asked).toEqual(['here']);
    p.quiet.now = false;
    now = NEXT;
    vi.advanceTimersByTime(60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(on.newer).toHaveBeenCalled());
    vi.advanceTimersByTime(10_000);
    expect(p.reload).not.toHaveBeenCalled();
    p.quiet.now = true;
    vi.advanceTimersByTime(1000);
    expect(p.reload).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(60_000);
    expect(p.reload).toHaveBeenCalledOnce();
  });

  it('goes softly when it moves by itself: the page fades first, a hand meanwhile brings it back, and with motion off it goes at once', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
    const root = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'root' }));
    const fades: { onfinish?: () => void; cancel: ReturnType<typeof vi.fn> }[] = [];
    root.animate = vi.fn(() => { const a = { cancel: vi.fn() }; fades.push(a); return a as unknown as Animation; });
    try {
      const p = await load();
      const w = worker((_, tell) => tell({ now: HERE, host: HERE }));
      ends.push(p.followCopy(hears()));
      w.tell({ now: NEXT, host: NEXT });
      await vi.advanceTimersByTimeAsync(2100);
      expect(fades).toHaveLength(1);
      expect(p.reload).not.toHaveBeenCalled();
      p.quiet.now = false;
      fades[0]!.onfinish!();
      expect(fades[0]!.cancel).toHaveBeenCalledOnce();
      expect(p.reload).not.toHaveBeenCalled();
      p.quiet.now = true;
      await vi.advanceTimersByTimeAsync(1000);
      expect(fades).toHaveLength(2);
      fades[1]!.onfinish!();
      expect(p.reload).toHaveBeenCalledOnce();
      expect(fades[1]!.cancel).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(4000);
      expect(fades[1]!.cancel).toHaveBeenCalledOnce();

      document.documentElement.dataset.reducedMotion = 'true';
      history.replaceState({ idx: 3 }, '');
      const q = await load();
      ends.push(q.followCopy(hears()));
      w.tell({ now: NEXT, host: NEXT });
      await vi.advanceTimersByTimeAsync(1000);
      expect(q.reload).toHaveBeenCalledOnce();
      expect(fades).toHaveLength(2);
    } finally { root.remove(); delete document.documentElement.dataset.reducedMotion; }
  });

  it('the internet coming back just after a look is heard at the end of the gap', async () => {
    let now = HERE;
    const w = worker((_, tell) => tell({ now, host: now }));
    const p = await load();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    const on = hears();
    ends.push(p.followCopy(on));
    await vi.advanceTimersByTimeAsync(1000);
    now = NEXT;
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('pageshow'));
    expect(w.asked).toEqual(['here']);
    await vi.advanceTimersByTimeAsync(6000);
    expect(w.asked).toEqual(['here', 'newest']);
    expect(p.reload).toHaveBeenCalledOnce();
  });

  it('a line that carries only some seconds after it says „online” is not given up for half an hour', async () => {
    let found: Found = { now: HERE };                  // (the host did not answer)
    const w = worker((_, tell) => tell(found));
    const p = await load();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    ends.push(p.followCopy(hears()));
    await vi.advanceTimersByTimeAsync(6000);
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(100);
    expect(w.asked).toEqual(['here', 'newest']);
    found = { now: NEXT, host: NEXT };
    await vi.advanceTimersByTimeAsync(6000);
    expect(p.reload).toHaveBeenCalledOnce();
  });

  it('comes back to where it was down the page, once', async () => {
    worker((_, tell) => tell({ now: HERE }));
    const to = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(480);
    history.replaceState({ idx: 3, poianaVersion: HERE, poianaTop: 480 }, '');
    await follow(await load());
    expect(to).toHaveBeenCalledWith({ top: 480, behavior: 'instant' });
    expect(history.state).toEqual({ idx: 3, poianaVersion: HERE });
  });

  it('a worker already there is asked even while the browser is stuck looking for a newer worker', async () => {
    let now = HERE;
    const w = worker((_, tell) => tell({ now, host: now }));
    w.known.now = true;
    const p = await load();
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    const on = await follow(p);
    now = NEXT;
    vi.advanceTimersByTime(60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(on.newer).toHaveBeenCalled());
    expect(w.asked).toEqual(['here', 'newest']);
  });

  it('hears of a version another window brought', async () => {
    const w = worker((_, tell) => tell({ now: HERE }));
    const p = await load();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await follow(p);
    w.tell({ now: NEXT });
    vi.advanceTimersByTime(1000);
    expect(p.reload).toHaveBeenCalledOnce();
  });

  it('what was cut is asked for again, soon and then less often', async () => {
    const w = worker((m, tell) => tell(m.ask === 'here' ? { now: HERE } : { now: HERE, host: NEXT }));
    const p = await load();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    ends.push(p.followCopy(hears()));
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    void p.look();
    await vi.waitFor(() => expect(vi.getTimerCount()).toBeGreaterThan(0), { timeout: 1000 });
    const before = w.asked.length;
    await vi.advanceTimersByTimeAsync(5000);
    expect(w.asked.length).toBe(before + 1);
    await vi.advanceTimersByTimeAsync(9000);
    expect(w.asked.length).toBe(before + 1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(w.asked.length).toBe(before + 2);
  });

  it('a browser without a worker, or one that refuses it, says so', async () => {
    const p = await load();
    const on = hears();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    ends.push(p.followCopy(on));
    await vi.waitFor(() => expect(on.not).toHaveBeenCalled());
    expect(await p.look()).toBeNull();
  });
});
