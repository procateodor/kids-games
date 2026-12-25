import { afterEach, expect, it } from 'vitest';
import { STORAGE_KEY } from '../constants';
import { spendGems } from '../engine';
import { emptyData } from '../state';
import { useGamificationStore } from '../store';
import { at, inBucharestTime } from './helpers';

/* Gems paid for something kept outside this record: a piece of the child's wardrobe. */

inBucharestTime();
const NOW = at('2026-12-18T10:00');
const store = () => useGamificationStore.getState();
afterEach(() => { store().reset(); localStorage.clear(); });

it('takes the price, and only that', () => {
  const r = spendGems({ ...emptyData(), gems: 100 }, 60, NOW);
  expect(r.ok && r.data.gems).toBe(40);
  expect(spendGems({ ...emptyData(), gems: 60 }, 60, NOW).ok).toBe(true);
});

it('refuses when short, and a price that is not a whole number of gems', () => {
  for (const [gems, price] of [[59, 60], [100, 0], [100, -5], [100, 1.5], [100, NaN]] as const) {
    expect(spendGems({ ...emptyData(), gems }, price, NOW)).toEqual({ ok: false, reason: 'not-enough-gems' });
  }
});

it('is one write to the device, in the format it already has', () => {
  useGamificationStore.setState({ data: { ...emptyData(), gems: 100 } });
  let writes = 0;
  const stop = useGamificationStore.subscribe(() => { writes += 1; });
  expect(store().spendGems(60, NOW)).toEqual({ ok: true });
  expect(store().spendGems(60, NOW)).toEqual({ ok: false, reason: 'not-enough-gems' });
  stop();
  expect(writes).toBe(1);
  const kept = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as { state: { data: object } };
  expect(Object.keys(kept.state.data).sort()).toEqual(Object.keys(emptyData()).sort());
  expect(kept.state.data).toMatchObject({ gems: 40 });
});
