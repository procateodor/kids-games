import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openPage, playOnce, tell, toFront } from '@/test/pages';

/** When the games ask who plays: the rule, and the mark of the last time somebody was here, over days, tabs and clocks. */
const WHO = 'poiana.who.v1';
const MIN = 60_000, HOUR = 60 * MIN;
const START = new Date(2027, 0, 13, 17, 0).getTime();
const stops: Array<() => void> = [];
let hidden = false;
const list = () => JSON.parse(localStorage.getItem(WHO)!) as { now: string; at?: number; kids: unknown[] };
const later = (ms: number) => vi.setSystemTime(Date.now() + ms);
const press = () => window.dispatchEvent(new Event('pointerdown'));
/** The address is a page of the games. */
const at = (path: string) => window.history.replaceState(null, '', path);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: START });
  hidden = false;
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  at('/jocuri/');
});
afterEach(() => { stops.splice(0).forEach((s) => s()); vi.useRealTimers(); vi.restoreAllMocks(); at('/'); });

/** A page of the app from its load; `asked` counts how often an open page went to ask. */
async function open() {
  const p = await openPage();
  const { asks, wanted } = await import('@/platform/storage/turn');
  const page = { ...p, asks, wanted, asked: 0, atStart: asks() };
  stops.push(p.follow.startFollowing(() => { page.asked++; }));
  return page;
}
async function two() {
  const p = await open();
  const kid = p.family.addKid('oac') as { id: string };
  return { p, id: kid.id };
}

describe('when the games ask who plays', () => {
  it('one child: never, and nothing is written for it', async () => {
    const p = await open();
    press(); playOnce(p); later(26 * HOUR); toFront(); press();
    expect([p.asks(), p.asked, (await open()).atStart, localStorage.getItem(WHO)]).toEqual([false, 0, false, null]);
  });

  it('a second child is added: whoever was playing goes on, unasked', async () => {
    const { p } = await two();
    expect([p.asks(), (await open()).atStart]).toEqual([false, false]);
  });

  it('the first opening of a day asks, once: chosen, it is not asked again for the pages after, a reload or an update', async () => {
    await two();
    later(20 * HOUR);
    const p = await open();
    expect(p.atStart).toBe(true);
    press(); p.game.getState().sync();
    expect(p.asks()).toBe(true);                       // a press is not an answer
    expect(await p.family.play('', '/jocuri/misiuni/')).toBe('here');
    expect(p.asks()).toBe(false);
    later(5 * MIN);
    expect((await open()).atStart).toBe(false);
  });

  it('a list from before there was a mark asks once', async () => {
    localStorage.setItem(WHO, JSON.stringify({ v: 1, now: '', kids: [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }] }));
    const p = await open();
    expect(p.atStart).toBe(true);
    await p.family.play('');
    expect((await open()).atStart).toBe(false);
  });

  it('another child chosen: their page comes at the address that was asked for, and does not ask again', async () => {
    const { id } = await two();
    later(20 * HOUR);
    const p = await open();
    expect(await p.family.play(id, '/joaca/sarpele/nivel/u1-1')).toBe('away');
    expect(p.loads).toEqual(['joaca/sarpele/nivel/u1-1']);
    const q = await open();
    expect([q.who, q.atStart]).toEqual([id, false]);
  });

  it('while somebody plays it never comes, however long; a short time away neither; half an hour does', async () => {
    const { p } = await two();
    for (let i = 0; i < 12; i++) { later(10 * MIN); press(); }
    expect([p.asks(), (await open()).atStart]).toEqual([false, false]);
    later(29 * MIN);
    expect((await open()).atStart).toBe(false);
    later(31 * MIN);
    expect((await open()).atStart).toBe(true);
  });

  it('midnight is nothing by itself: the same visit goes on', async () => {
    const { p } = await two();
    while (new Date().getHours() !== 0) { later(5 * MIN); press(); }
    expect([p.asks(), (await open()).atStart]).toEqual([false, false]);
  });

  it('a game played with a controller, without a key or a finger, counts as being here', async () => {
    const { p } = await two();
    later(20 * MIN); playOnce(p);
    later(20 * MIN);
    expect(p.asks()).toBe(false);
  });

  it('class mode: never', async () => {
    const { p } = await two();
    p.settings.getState().set('classroomMode', true);
    later(20 * HOUR); toFront();
    expect([p.asks(), p.asked, (await open()).atStart]).toEqual([false, 0, false]);
  });

  it('a clock set back or forward asks once and then goes on from the new time', async () => {
    for (const by of [-30 * 24 * HOUR, 400 * 24 * HOUR]) {
      localStorage.clear();
      await two();
      later(by);
      const p = await open();
      expect(p.atStart).toBe(true);
      await p.family.play('');
      expect((await open()).atStart).toBe(false);
    }
    // a clock that is put right by a few minutes is no reason
    await two(); later(-5 * MIN);
    expect((await open()).atStart).toBe(false);
  });

  it('a page that only comes back to the front asks too, but in a game it waits until the game is left', async () => {
    const { p } = await two();
    hidden = true; toFront(); later(20 * MIN); hidden = false; toFront();
    expect(p.asked).toBe(0);
    later(20 * HOUR); toFront();
    expect(p.asked).toBe(1);
    at('/joaca/sarpele/nivel/u1-1'); toFront(); press(); playOnce(p);
    expect([p.asked, p.asks()]).toEqual([1, true]);    // (the router asks on the way out: router.tsx)
  });

  it('two tabs: what is answered or played in one counts in the other', async () => {
    const { p: a, id } = await two();
    const b = await open();
    later(20 * HOUR);
    expect([a.asks(), b.asks()]).toEqual([true, true]);
    expect(await b.family.play('')).toBe('here');
    tell(WHO); toFront();
    expect([a.asked, a.asks(), a.loads]).toEqual([0, false, []]);
    // long in one, then back to the other
    for (let i = 0; i < 5; i++) { later(12 * MIN); await b.family.play(''); }
    toFront();
    expect([a.asked, a.asks()]).toEqual([0, false]);
    // the other child, chosen in one: the other tab makes way for them, and nobody is asked again
    later(20 * HOUR);
    await b.family.play(id);
    toFront(); await vi.waitFor(() => expect(a.loads).toEqual(['again']));
    expect(a.asked).toBe(0);
  });

  it('a device with no room left: the child who is marked goes in, and is not asked again on that page', async () => {
    await two();
    later(20 * HOUR);
    const p = await open();
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) { if (k === WHO) throw new DOMException('full', 'QuotaExceededError'); real.call(this, k, v); });
    expect([await p.family.play(''), p.asks()]).toEqual(['here', false]);
  });

  it('a list of a newer version keeps all it has beside the turn and the time', async () => {
    const newer = { v: 2, now: '', kids: [{ id: '', face: 'tup', age: 1 }, { id: 'abc234', face: 'oac' }], more: { a: 1 } };
    localStorage.setItem(WHO, JSON.stringify(newer));
    const p = await open();
    await p.family.play('');
    expect(list()).toEqual({ ...newer, at: START });
  });

  it('the page to go on to is one of the games, and nothing else', async () => {
    const { wanted } = await open();
    const to = (spre: string) => wanted(new URLSearchParams({ spre }).toString());
    expect(['/jocuri', '/jocuri/', '/jocuri/clasament/?a=1', '/joaca/sarpele/nivel/u1-1'].map(to)).toEqual(['/jocuri', '/jocuri/', '/jocuri/clasament/?a=1', '/joaca/sarpele/nivel/u1-1']);
    expect(['', '/', '/cont', '//rau.test', 'https://rau.test/jocuri/', 'javascript:0', '/jocurile'].map(to)).toEqual(Array(7).fill(null));
  });
});
