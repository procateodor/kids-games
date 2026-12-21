import { afterEach, describe, expect, it } from 'vitest';
import { BOOST_PRICES, STORAGE_KEY, STORAGE_VERSION } from '../constants';
import { buyBoost, takeBoosts } from '../engine';
import { parseData } from '../schema';
import { selectBoostShop, selectBoosts } from '../selectors';
import { emptyData } from '../state';
import { useGamificationStore } from '../store';
import { at, inBucharestTime, run } from './helpers';

/* The boosts of the endless runs (D-174): bought with gems, kept until a run of the game starts, used up by it. */

inBucharestTime();

const NOW = at('2026-12-18T10:00');
const store = () => useGamificationStore.getState();
const rich = (gems: number) => ({ ...emptyData(), gems });

afterEach(() => {
  store().reset();
  localStorage.clear();
});

describe('buyBoost', () => {
  it('cannot buy without the gems, and nothing changes', () => {
    const d = rich(BOOST_PRICES.shield - 1);
    expect(buyBoost(d, 'autostrada', 'shield', NOW)).toEqual({ ok: false, reason: 'not-enough-gems' });
    expect(d.gems).toBe(BOOST_PRICES.shield - 1);
    expect(d.boosts).toEqual({});
  });

  it('takes the price once and keeps the boost for that game', () => {
    const r = buyBoost(rich(200), 'autostrada', 'shield', NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.gems).toBe(200 - BOOST_PRICES.shield);
    expect(r.data.boosts).toEqual({ autostrada: ['shield'] });
    expect(selectBoosts(r.data, 'autostrada')).toEqual(['shield']);
    expect(selectBoosts(r.data, 'sarpele')).toEqual([]);
  });

  it('sells one of each kind per run: a second of the same is refused and costs nothing', () => {
    const first = buyBoost(rich(500), 'autostrada', 'magnet', NOW);
    if (!first.ok) throw new Error('first buy failed');
    expect(buyBoost(first.data, 'autostrada', 'magnet', NOW)).toEqual({ ok: false, reason: 'boost-ready' });
    // another kind, or the same kind for another game, is a purchase of its own
    const second = buyBoost(first.data, 'autostrada', 'chance', NOW);
    const third = second.ok ? buyBoost(second.data, 'bolidul', 'magnet', NOW) : second;
    if (!third.ok) throw new Error('later buys failed');
    expect(third.data.gems).toBe(500 - 2 * BOOST_PRICES.magnet - BOOST_PRICES.chance);
    expect(third.data.boosts).toEqual({ autostrada: ['magnet', 'chance'], bolidul: ['magnet'] });
  });

  it('refuses a kind that is not sold, or no game', () => {
    expect(buyBoost(rich(999), 'autostrada', 'rocket-fuel', NOW)).toEqual({ ok: false, reason: 'unknown-boost' });
    expect(buyBoost(rich(999), '', 'shield', NOW)).toEqual({ ok: false, reason: 'unknown-boost' });
  });
});

describe('takeBoosts', () => {
  const bought = { ...rich(0), boosts: { autostrada: ['shield', 'time'] as ('shield' | 'time')[], sarpele: ['chance' as const] } };

  it('a run takes what was bought for its game, and the next run finds none', () => {
    const first = takeBoosts(bought, 'autostrada');
    expect(first.boosts).toEqual(['shield', 'time']);
    expect(first.data.boosts).toEqual({ sarpele: ['chance'] });
    const second = takeBoosts(first.data, 'autostrada');
    expect(second.boosts).toEqual([]);
    expect(second.data).toBe(first.data);
  });

  it('takes only the kinds the run offers; the rest waits for a run that offers them', () => {
    const r = takeBoosts(bought, 'autostrada', ['shield', 'magnet']);
    expect(r.boosts).toEqual(['shield']);
    expect(r.data.boosts.autostrada).toEqual(['time']);
  });

  it('the store: a run abandoned before its start keeps the boost, a started one uses it up', () => {
    store().recordOutcome(run({ xp: 1 }), { now: NOW });
    useGamificationStore.setState((s) => ({ data: { ...s.data, gems: 300 } }));
    expect(store().buyBoost('autostrada', 'shield', NOW)).toEqual({ ok: true });
    expect(store().data.gems).toBe(300 - BOOST_PRICES.shield);
    // the start panel closed without a start: nothing is taken, the boost is still there
    expect(selectBoosts(store().data, 'autostrada')).toEqual(['shield']);
    expect(store().takeBoosts('autostrada', ['shield'])).toEqual(['shield']);
    expect(store().takeBoosts('autostrada', ['shield'])).toEqual([]);
    expect(store().data.gems).toBe(300 - BOOST_PRICES.shield);
    // and it was saved with the rest
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).state.data.boosts).toEqual({});
  });
});

describe('selectBoostShop', () => {
  it('says the price, whether each is ready, and how many gems are missing', () => {
    const d = { ...rich(50), boosts: { autostrada: ['shield' as const] } };
    const v = selectBoostShop(d, 'autostrada', ['shield', 'magnet', 'chance', 'nonsense'], NOW);
    expect(v.gems).toBe(50);
    expect(v.items).toEqual([
      { kind: 'shield', price: BOOST_PRICES.shield, ready: true, canBuy: false, short: 0 },
      { kind: 'magnet', price: BOOST_PRICES.magnet, ready: false, canBuy: true, short: 0 },
      { kind: 'chance', price: BOOST_PRICES.chance, ready: false, canBuy: false, short: BOOST_PRICES.chance - 50 },
    ]);
  });
});

describe('saved boosts', () => {
  it('a record saved before boosts existed (version 1) loads whole, with none bought', async () => {
    const old = { ...emptyData(), gems: 123, xp: { total: 40, byDay: {} } } as Record<string, unknown>;
    delete old.boosts;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { data: old }, version: 1 }));
    await useGamificationStore.persist.rehydrate();
    expect(store().data).toEqual({ ...emptyData(), gems: 123, xp: { total: 40, byDay: {} }, boosts: {} });
  });

  it('is written under the current version and read back', async () => {
    useGamificationStore.setState({ data: { ...rich(100), boosts: { peticele: ['seedling'] } } });
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.version).toBe(STORAGE_VERSION);
    store().reset();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    await useGamificationStore.persist.rehydrate();
    expect(store().data.boosts).toEqual({ peticele: ['seedling'] });
  });

  it('a kind no longer sold, a repeat or a bad list is dropped on its own', () => {
    expect(parseData({ boosts: { a: ['shield', 'shield', 'warp', 3], b: 'magnet', c: [] } }).boosts).toEqual({ a: ['shield'] });
    expect(parseData({ boosts: 'lots' }).boosts).toEqual({});
  });
});
