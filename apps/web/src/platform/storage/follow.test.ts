import { afterEach, describe, expect, it, vi } from 'vitest';
import { openPage, playOnce, runsOf, tell, toFront, type Page } from '@/test/pages';

const GAME = 'poiana.gamification.v1';
const stops: Array<() => void> = [];
const tab = async (): Promise<Page> => { const p = await openPage(); stops.push(p.follow.startFollowing()); return p; };
const at = (path: string) => window.history.replaceState(null, '', path);
afterEach(() => { stops.splice(0).forEach((stop) => stop()); at('/'); });
const kidOf = (p: Page) => (p.family.addKid('mimi') as { id: string }).id;

describe('two tabs, one child', () => {
  it('neither writes over the other’s runs', async () => {
    const a = await tab();
    const b = await tab();
    playOnce(a); tell(GAME);
    playOnce(b); tell(GAME);
    playOnce(a); tell(GAME);
    expect([a.game.getState().data.stats.runs, b.game.getState().data.stats.runs, runsOf('')]).toEqual([3, 3, 3]);
  });

  it('a tab that slept reads before it writes: on its way back the record is the device’s, not the morning’s', async () => {
    const a = await tab();
    const b = await tab();
    playOnce(b); playOnce(b);                          // (asleep, `a` heard nothing)
    // the hub's own listener writes the record as the page comes back (useGamificationSync)
    const sync = () => { a.game.getState().sync(); };
    document.addEventListener('visibilitychange', sync);
    toFront();
    document.removeEventListener('visibilitychange', sync);
    expect(runsOf('')).toBe(2);
    expect(a.game.getState().data.stats.runs).toBe(2);
  });

  it('takes the look and the language from the other tab too', async () => {
    const a = await tab();
    const b = await tab();
    b.settings.getState().set('locale', 'en');
    tell('poiana.settings.v1');
    expect(a.settings.getState().locale).toBe('en');
  });

  it('a page that could not write keeps what it holds: nothing older is read over it', async () => {
    const a = await tab();
    playOnce(a);
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    playOnce(a);
    spy.mockRestore();
    toFront(); tell(GAME);
    expect(a.game.getState().data.stats.runs).toBe(2);
    playOnce(a);
    expect(runsOf('')).toBe(3);
  });

  it('leaves a record of another version of the app alone, so two versions never convert it back and forth', async () => {
    const a = await tab();
    playOnce(a);
    const raw = JSON.stringify({ state: { data: { stats: { runs: 9 } } }, version: 99 });
    localStorage.setItem(GAME, raw);
    tell(GAME);
    expect(localStorage.getItem(GAME)).toBe(raw);
    expect(a.game.getState().data.stats.runs).toBe(1);
  });

  it('follows a store that joins later (the child’s character)', async () => {
    const a = await tab();
    const rehydrate = vi.fn();
    const store = { getState: () => ({ look: 1 }), persist: { getOptions: () => ({ name: a.keyOf('poiana.avatar.v1'), version: 1, partialize: (s: unknown) => s }), rehydrate } };
    a.follow.follow(store);
    localStorage.setItem('poiana.avatar.v1', JSON.stringify({ state: { look: 1 }, version: 1 }));
    tell('poiana.avatar.v1');
    expect(rehydrate).not.toHaveBeenCalled();          // the same as here: nothing to read
    localStorage.setItem('poiana.avatar.v1', JSON.stringify({ state: { look: 2 }, version: 1 }));
    tell('poiana.avatar.v1');
    expect(rehydrate).toHaveBeenCalledOnce();
  });
});

describe('two tabs, two children', () => {
  it('each writes its own child’s record, whoever’s turn it is on the device', async () => {
    const a = await tab();
    const id = kidOf(a);
    await a.family.play(id);
    const b = await tab();
    playOnce(b); tell(`${GAME}@${id}`);
    playOnce(a); playOnce(a); tell(GAME);              // the run `a` was in the middle of ends in the record of who began it
    expect([runsOf(''), runsOf(id)]).toEqual([2, 1]);
    expect([a.game.getState().data.stats.runs, b.game.getState().data.stats.runs]).toEqual([2, 1]);
  });

  it('a tab left with the child of before makes way as it comes back, but not in the middle of a game', async () => {
    const a = await tab();
    await a.family.play(kidOf(a));
    a.loads.length = 0;
    at('/joaca/sarpele/nivel/u1-1');
    toFront();
    await Promise.resolve();
    expect(a.loads).toEqual([]);
    at('/jocuri/');
    toFront();
    await vi.waitFor(() => expect(a.loads).toEqual(['again']));
  });

  it('so does a page the browser had kept whole behind its back key', async () => {
    const a = await tab();
    await a.family.play(kidOf(a));
    a.loads.length = 0;
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    await vi.waitFor(() => expect(a.loads).toEqual(['again']));
  });

  it('stays, with its own child, when no page could come in its place', async () => {
    const a = await tab();
    await a.family.play(kidOf(a));
    a.loads.length = 0;
    a.family.page.can = async () => false;
    toFront();
    await Promise.resolve();
    expect(a.loads).toEqual([]);
    playOnce(a);
    expect(runsOf('')).toBe(1);
  });

  it('a child taken off in one tab keeps nothing more in the other', async () => {
    const a = await tab();
    const id = kidOf(a);
    await a.family.play(id);
    const b = await tab();
    playOnce(b);
    const c = await tab();
    c.family.removeKid(id);
    tell('poiana.who.v1');
    playOnce(b);
    expect(runsOf(id)).toBe(0);
    expect(localStorage.getItem(`${GAME}@${id}`)).toBeNull();
    await vi.waitFor(() => expect(b.loads).toEqual(['again']));
  });
});
