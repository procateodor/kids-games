import { beforeEach, describe, expect, it, vi } from 'vitest';
import { at, inBucharestTime, win } from '@/platform/gamification/__tests__/helpers';

inBucharestTime();
const KEY = 'poiana.gamification.v1';
/** One browser tab: its own copy of the app's modules (React's too), the same localStorage. */
const tab = async () => {
  vi.resetModules();
  const rtl = await import('@testing-library/react');
  const g = await import('@/platform/gamification');
  return { rtl, g, store: g.useGamificationStore };
};
const saved = () => JSON.parse(localStorage.getItem(KEY)!).state.data;
const day = { xp: { total: 120 }, games: { sarpele: { levels: { 'u1-l3': { stars: 3 } } } } };
type Tab = Awaited<ReturnType<typeof tab>>;
const playIn = (t: Tab) => { for (const levelId of ['u1-l1', 'u1-l2', 'u1-l3']) t.store.getState().recordOutcome(win({ levelId, stars: 3, xp: 25 }), { now: at('2026-12-14T17:00') }); };

describe('the app open in two tabs', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'], now: at('2026-12-14T19:00') }); return () => { vi.useRealTimers(); }; });

  it('an older tab, looked at again after a day played in the other, keeps that day', async () => {
    const morning = await tab();
    const page = morning.rtl.renderHook(() => morning.g.useGamificationSync());
    const playing = await tab();
    playIn(playing);
    expect(saved()).toMatchObject(day);
    morning.rtl.act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(saved()).toMatchObject(day);
    expect(morning.store.getState().data).toMatchObject(day);
    page.unmount();
  });

  it('a level finished in the older tab adds to what the other one wrote', async () => {
    const morning = await tab();
    const playing = await tab();
    playIn(playing);
    // what a browser sends to the other pages of the same address when one of them writes
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: localStorage.getItem(KEY) }));
    morning.store.getState().recordOutcome(win({ levelId: 'u1-l4', stars: 1, xp: 10 }), { now: at('2026-12-14T19:00') });
    expect(saved()).toMatchObject({ ...day, xp: { total: 140 } });
  });

  it('with the storage full, what could not be written is not taken back by the older record', async () => {
    const t = await tab();
    t.store.getState().recordOutcome(win({ xp: 25 }), { now: at('2026-12-14T17:00') });
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    t.store.getState().recordOutcome(win({ levelId: 'u1-l2', xp: 25 }), { now: at('2026-12-14T17:05') });
    const xp = t.store.getState().data.xp.total;
    const page = t.rtl.renderHook(() => t.g.useGamificationSync());
    expect(t.store.getState().data.xp.total).toBe(xp);
    full.mockRestore();
    page.unmount();
  });
});

it('the storage emptied behind an open page: what the page still knows is written again', async () => {
  localStorage.clear();
  const t = await tab();
  t.store.getState().recordOutcome(win({ xp: 25 }), { now: at('2026-12-14T17:00') });
  const xp = t.store.getState().data.xp.total;
  localStorage.clear();
  const page = t.rtl.renderHook(() => t.g.useGamificationSync());
  expect(t.store.getState().data.xp.total).toBe(xp);
  page.unmount();
});
