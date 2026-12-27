import { afterEach, describe, expect, it, vi } from 'vitest';
import { openPage, playOnce, runsOf, tell, toFront, type Page } from '@/test/pages';

const GAME = 'poiana.gamification.v1';
const stops: Array<() => void> = [];
const tab = async (): Promise<Page> => { const p = await openPage(); stops.push(p.follow.startFollowing()); return p; };
const at = (path: string) => window.history.replaceState(null, '', path);
afterEach(() => { stops.splice(0).forEach((stop) => stop()); at('/'); });
/** The game's own marks on the page (Overlays.tsx, Duo.tsx): a run that goes on, or a card that comes before or after one. */
const RUN = '<div data-game="sarpele"></div>';
const CARD = '<div data-game="sarpele"><div data-rest="result"><button>Mai încearcă</button></div></div>';
afterEach(() => { document.body.innerHTML = ''; });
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

  it('a page that slept reads every record again as it comes back, a store that joined later too (the child’s character)', async () => {
    const a = await tab();
    const rehydrate = vi.fn();
    const getItem = (name: string) => JSON.parse(localStorage.getItem(name) ?? 'null') as { version: number } | null;
    a.keepTogether({ persist: { getOptions: () => ({ name: a.keyOf('poiana.avatar.v1'), version: 1, storage: { getItem } }), rehydrate } });
    toFront(); tell('poiana.avatar.v1');
    expect(rehydrate).not.toHaveBeenCalled();          // nothing is kept: what the page knows stays
    localStorage.setItem('poiana.avatar.v1', JSON.stringify({ state: { look: 2 }, version: 1 }));
    toFront();
    expect(rehydrate).toHaveBeenCalledOnce();
    tell('poiana.avatar.v1');
    expect(rehydrate).toHaveBeenCalledTimes(2);
  });
});

describe('two tabs and a deletion', () => {
  it('all of it deleted in one tab: the other one, of the first child, brings nothing back', async () => {
    const here = await tab();
    playOnce(here); playOnce(here);
    const beside = await tab();
    expect(here.family.removeAll()).toBeNull();
    for (const key of [GAME, 'poiana.who.v1', 'poiana.settings.v1']) tell(key);
    toFront(); await new Promise((r) => setTimeout(r, 0));
    beside.game.getState().sync(); playOnce(beside);
    // (at once as it comes to the front; told by the other tab, only after that one has gone: D-281)
    expect(beside.loads).toEqual(['again']);
    await vi.waitFor(() => expect(beside.loads).toHaveLength(2), { timeout: 2000 });
    expect([runsOf(''), beside.loads]).toEqual([0, ['again', 'again']]);
    const next = await tab();
    expect([next.game.getState().data.stats.runs, next.family.family().kids.length]).toEqual([0, 1]);
  });

  it('the progress of a child deleted from another’s page: their own page, still open, takes it so', async () => {
    const theirs = await tab();
    playOnce(theirs); theirs.hub.getState().toggleFavourite('sarpele'); theirs.hub.getState().notePlayed('sarpele', 5);
    await theirs.family.play(kidOf(theirs));
    const adult = await tab();
    playOnce(adult);
    const { deleteProgress } = await import('@/ui/deleteProgress');
    deleteProgress('');
    tell(GAME); tell('poiana.hub.v1');
    expect(theirs.game.getState().data.stats.runs).toBe(0);
    expect(theirs.hub.getState()).toMatchObject({ favourites: ['sarpele'], played: {} });
    playOnce(theirs);
    expect([runsOf(''), adult.game.getState().data.stats.runs]).toEqual([1, 1]);
  });

  it('a page that would make way for another child stays while its last run is only in its memory, and says why', async () => {
    const page = await tab();
    const id = kidOf(page);
    const other = await tab();
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) { if (k === GAME) throw new DOMException('full', 'QuotaExceededError'); real.call(this, k, v); });
    playOnce(page);
    await other.family.play(id);
    toFront();
    await vi.waitFor(() => expect(page.toasts.getState().queue.map((t) => t.id)).toEqual(['stay']));
    expect([page.loads, page.game.getState().data.stats.runs]).toEqual([[], 1]);
    spy.mockRestore();
    toFront();
    await vi.waitFor(() => expect(page.loads).toEqual(['again']));
    expect(runsOf('')).toBe(1);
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

  it('a word about one child’s record is not the other’s: nothing is taken from it, nothing written into it', async () => {
    const first = await tab();
    playOnce(first); playOnce(first);
    first.hub.getState().toggleFavourite('sarpele');
    const id = kidOf(first);
    await first.family.play(id);
    const second = await tab();
    const before = { ...localStorage };
    for (const key of [GAME, 'poiana.hub.v1', 'poiana.settings.v1', 'poiana.progress.v1']) tell(key);
    expect(second.game.getState().data.stats.runs).toBe(0);
    expect(second.hub.getState().favourites).toEqual([]);
    expect({ ...localStorage }).toEqual(before);
    // and the other way round
    playOnce(second); tell(`${GAME}@${id}`);
    expect(first.game.getState().data.stats.runs).toBe(2);
    expect([runsOf(''), runsOf(id)]).toEqual([2, 1]);
  });

  it('a run open in one tab while the other switches the child and the adult signs out: its result is the child’s who played it', async () => {
    const { deviceAccounts } = await import('@/platform/account/device');
    deviceAccounts.trial();
    const playing = await tab();
    const id = kidOf(playing);
    at('/joaca/sarpele/nivel/u1-1');
    const other = await tab();
    await other.family.play(id); tell('poiana.who.v1');
    await deviceAccounts.signOut(); tell('poiana.account.v1');
    toFront();                                         // (the player looked away for a moment)
    playOnce(playing); tell(GAME);
    expect([runsOf(''), runsOf(id)]).toEqual([1, 0]);
    expect(playing.loads).toEqual([]);                 // and the game was not taken from under them
    const next = await tab();
    expect([next.who, next.game.getState().data.stats.runs]).toEqual([id, 0]);
  });

  it('what time did is written for the child of the page: right after a switch, and on the page about to go', async () => {
    const first = await tab();
    playOnce(first);
    const id = kidOf(first);
    await first.family.play(id);                       // (the new page has not come yet)
    const theirs = (runs: number) => localStorage.setItem(`${GAME}@${id}`, JSON.stringify({ state: { data: { stats: { runs } } }, version: first.game.persist.getOptions().version }));
    theirs(4);
    const syncOf = async (p: Page) => {
      const [{ renderHook }, { useGamificationSync }] = await Promise.all([import('@testing-library/react'), import('@/platform/gamification/hooks')]);
      renderHook(() => useGamificationSync()).unmount();
      return p.game.getState().data.stats.runs;
    };
    expect(await syncOf(first)).toBe(1);
    const second = await tab();
    expect(await syncOf(second)).toBe(4);
    theirs(6);                                         // (played in another tab, while this one slept)
    expect(await syncOf(second)).toBe(6);
    expect([runsOf(''), runsOf(id)]).toEqual([1, 6]);
  });

  it('a tab left with the child of before makes way as it comes back, but not in the middle of a game', async () => {
    const a = await tab();
    await a.family.play(kidOf(a));
    a.loads.length = 0;
    at('/joaca/sarpele/nivel/u1-1');
    document.body.innerHTML = RUN;
    toFront();
    await new Promise((r) => setTimeout(r, 20));
    expect(a.loads).toEqual([]);
    at('/jocuri/');
    toFront();
    await vi.waitFor(() => expect(a.loads).toEqual(['again']));
  });

  it('a tab left on a result does too: nothing is under way there', async () => {
    const a = await tab();
    await a.family.play(kidOf(a));
    a.loads.length = 0;
    at('/joaca/sarpele/nivel/u1-1');
    document.body.innerHTML = CARD;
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
