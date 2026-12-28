import { afterEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY, STORAGE_VERSION } from '../constants';
import { parseData } from '../schema';
import { selectDailyGoal } from '../selectors';
import { emptyData } from '../state';
import { useGamificationStore } from '../store';
import { at, run, inBucharestTime } from './helpers';

inBucharestTime();

const store = () => useGamificationStore.getState();
const save = (state: unknown, version = 1) => localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, version }));

afterEach(() => {
  store().reset();
  localStorage.clear();
});

describe('parseData (stored data → valid data)', () => {
  it('empty, null and non-objects give the defaults', () => {
    for (const raw of [undefined, null, 42, 'x', [], {}]) expect(parseData(raw)).toEqual(emptyData());
  });

  it('a valid save round-trips', () => {
    const { data } = (() => {
      let d = emptyData();
      d = { ...d, gems: 120, dailyGoal: 30, streak: { ...d.streak, current: 4, longest: 9, coveredThrough: '2026-12-17', freezes: 1, activeDays: ['2026-12-17'] } };
      return { data: d };
    })();
    expect(parseData(JSON.parse(JSON.stringify(data)))).toEqual(data);
  });

  it('a save from before the album opens with an empty one; each sticker is kept once, and only an id is one', () => {
    const { stickers: _, ...before } = { ...emptyData(), gems: 70 };
    expect(parseData(JSON.parse(JSON.stringify(before)))).toEqual({ ...emptyData(), gems: 70 });
    expect(parseData({ ...before, stickers: ['sarpele/mere', 4, 'sarpele/mere', '<b>', 'joc-nou/ceva'] }).stickers).toEqual(['sarpele/mere', 'joc-nou/ceva']);
    expect(parseData({ ...before, stickers: 'x' })).toMatchObject({ gems: 70, stickers: [] });
  });

  it('bad fields fall back one by one, keeping the good ones', () => {
    const d = parseData({
      xp: { total: 50, byDay: { '2026-12-18': 10 } },
      gems: -3,
      dailyGoal: 25,
      hearts: { count: 9, regenFrom: 'soon' },
      streak: { current: 3, longest: 2, coveredThrough: 'yesterday', freezes: 5, activeDays: ['2026-12-17', 7, 'x'] },
      league: { weekStart: '2026-12-14', tier: 99, pending: { nonsense: true } },
      games: { sarpele: { levels: { a: { stars: 5, bestScore: 10, completed: 'yes' } }, endlessBest: { normal: 40 } } },
      quests: 'none',
    });
    expect(d.xp).toEqual({ total: 50, byDay: { '2026-12-18': 10 } });
    expect(d.gems).toBe(0);
    expect(d.dailyGoal).toBe(20);
    expect(d.hearts).toEqual({ count: 5, regenFrom: null });
    // no covered day: the streak cannot continue
    expect(d.streak).toMatchObject({ current: 0, longest: 2, coveredThrough: null, freezes: 0, activeDays: ['2026-12-17'] });
    expect(d.league).toEqual({ weekStart: '2026-12-14', tier: 0, pending: null });
    expect(d.games.sarpele).toEqual({ levels: { a: { stars: 0, bestScore: 10, completed: false, plays: 0 } }, endlessBest: { normal: 40 } });
    expect(d.quests).toEqual(emptyData().quests);
  });

  it('a longest shorter than the current is repaired', () => {
    expect(parseData({ streak: { current: 5, longest: 2, coveredThrough: '2026-12-17' } }).streak).toMatchObject({ current: 5, longest: 5 });
  });
});

describe('the persisted store', () => {
  it('writes under the documented key', () => {
    store().recordOutcome(run({ xp: 12 }), { now: at('2026-12-18T10:00') });
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(STORAGE_KEY).toBe('poiana.gamification.v1');
    expect(saved).toMatchObject({ version: STORAGE_VERSION, state: { data: { xp: { total: 12 } } } });
    expect(Object.keys(saved.state)).toEqual(['data']);
  });

  it('rehydrates a partly broken save with defaults where needed', async () => {
    save({ data: { xp: { total: 77, byDay: {} }, gems: 'lots', hearts: null } });
    await useGamificationStore.persist.rehydrate();
    expect(store().data).toMatchObject({ xp: { total: 77 }, gems: 0, hearts: { count: 5, regenFrom: null } });
  });

  it('an older or unknown version goes through the same schema', async () => {
    save({ data: { gems: 40 } }, 0);
    await useGamificationStore.persist.rehydrate();
    expect(store().data.gems).toBe(40);
    save({ something: 'else' }, 0);
    await useGamificationStore.persist.rehydrate();
    expect(store().data).toEqual(emptyData());
  });

  it('unreadable JSON starts from defaults and keeps a .corrupt copy', async () => {
    store().recordOutcome(run({ xp: 12 }), { now: at('2026-12-18T10:00') });
    localStorage.setItem(STORAGE_KEY, '{not json');
    await useGamificationStore.persist.rehydrate();
    expect(store().data).toEqual(emptyData());
    expect(localStorage.getItem(`${STORAGE_KEY}.corrupt`)).toBe('{not json');
  });

  it('actions: sync, buying, claiming and acknowledging go through the engine', () => {
    const now = at('2026-12-18T10:00');
    useGamificationStore.setState({ data: { ...emptyData(), gems: 1000, hearts: { count: 1, regenFrom: now } } });
    expect(store().buyHeartRefill(now)).toEqual({ ok: true });
    expect(store().buyHeartRefill(now)).toEqual({ ok: false, reason: 'hearts-full' });
    expect(store().buyStreakFreeze(now)).toEqual({ ok: true });
    expect(store().data.gems).toBe(1000 - 350 - 200);
    expect(store().claimQuest('xp-30', now).ok).toBe(false);
    expect(store().sync(now)).toEqual({ freezesUsed: 0, streakLost: 0, leagueResult: null, chestsLeft: 0 });
    store().setDailyGoal(150, now);
    expect(selectDailyGoal(store().data, now).goal).toBe(150);
    store().acknowledgeLeagueResult();
    expect(store().data.league.pending).toBeNull();
  });
});
