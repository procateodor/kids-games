import { describe, expect, it } from 'vitest';
import { HEART_REFILL_COST, HEART_REGEN_MS, MAX_HEARTS, MAX_LEVEL_HELP } from '../constants';
import { applyOutcome, buyHeartRefill } from '../engine';
import { fullHeartsAt, gainHeart, loseHeart, nextHeartAt, normalizeHearts } from '../hearts';
import { parseData } from '../schema';
import { selectHearts, selectLevelHelp } from '../selectors';
import { emptyData } from '../state';
import type { GamificationData } from '../types';
import { at, loss, run, inBucharestTime } from './helpers';

inBucharestTime();
const T = at('2026-12-18T10:00');
const MIN = 60_000;

describe('hearts', () => {
  it('losing from full starts the refill clock; one comes back every 30 minutes', () => {
    const h = loseHeart({ count: 5, regenFrom: null }, T);
    expect(h).toEqual({ count: 4, regenFrom: T });
    expect(nextHeartAt(h)).toBe(T + 30 * MIN);
    expect(normalizeHearts(h, T + 29 * MIN).count).toBe(4);
    expect(normalizeHearts(h, T + 30 * MIN)).toEqual({ count: 5, regenFrom: null });
  });

  it('keeps the partial period when several hearts are missing', () => {
    const h = { count: 1, regenFrom: T };
    const n = normalizeHearts(h, T + 75 * MIN);                        // two periods and a half
    expect(n).toEqual({ count: 3, regenFrom: T + 60 * MIN });
    expect(nextHeartAt(n)).toBe(T + 90 * MIN);
    expect(fullHeartsAt(n)).toBe(T + 120 * MIN);
    expect(normalizeHearts(h, T + 10 * 60 * MIN)).toEqual({ count: MAX_HEARTS, regenFrom: null });
  });

  it('losing below full keeps the running period', () => {
    const h = loseHeart({ count: 3, regenFrom: T }, T + 10 * MIN);
    expect(h).toEqual({ count: 2, regenFrom: T });
    expect(loseHeart({ count: 0, regenFrom: T }, T)).toEqual({ count: 0, regenFrom: T });
  });

  it('a clock set back restarts the period instead of stalling', () => {
    expect(normalizeHearts({ count: 2, regenFrom: T }, T - 60 * MIN)).toEqual({ count: 2, regenFrom: T - 60 * MIN });
  });

  it('a missing period start on a non-full count starts now', () => {
    expect(normalizeHearts({ count: 2, regenFrom: null }, T)).toEqual({ count: 2, regenFrom: T });
  });

  it('gaining to full clears the clock', () => {
    expect(gainHeart({ count: 4, regenFrom: T })).toEqual({ count: 5, regenFrom: null });
    expect(gainHeart({ count: 2, regenFrom: T })).toEqual({ count: 3, regenFrom: T });
  });

  it('a lost adventure level costs a heart; at 0 adventure locks until one comes back', () => {
    let d = applyOutcome(emptyData(), loss(), T).data;  // (the level's first loss is free, D-241)
    for (let i = 0; i < MAX_HEARTS; i++) d = applyOutcome(d, loss(), T + i * MIN).data;
    const v = selectHearts(d, T + 5 * MIN);
    expect(v).toMatchObject({ hearts: 0, adventureLocked: true, nextHeartAt: T + HEART_REGEN_MS });
    const sixth = applyOutcome(d, loss(), T + 6 * MIN);
    expect(sixth.summary.hearts).toMatchObject({ lost: 0, count: 0 });
    expect(selectHearts(d, T + HEART_REGEN_MS)).toMatchObject({ hearts: 1, adventureLocked: false });
  });

  it('the first loss at a level costs none, once and for good; the next ones cost one each (D-241)', () => {
    const cost = (d: GamificationData, o: Parameters<typeof applyOutcome>[1]) => { const r = applyOutcome(d, o, T); return { d: r.data, lost: r.summary.hearts.lost }; };
    const one = cost(emptyData(), loss({ levelId: 'u1-1' }));
    expect(one.lost).toBe(0);
    const won = cost(one.d, { ...loss({ levelId: 'u1-1' }), won: true, stars: 2 });
    expect(cost(won.d, loss({ levelId: 'u1-1' })).lost).toBe(1);  // won since: it has still been lost once
    expect(cost(one.d, loss({ levelId: 'u1-1' })).lost).toBe(1);
    expect(cost(one.d, loss({ levelId: 'u1-2' })).lost).toBe(0);  // another level, its own first
    // a level won at the first try has not been lost yet
    expect(cost(cost(emptyData(), { ...loss({ levelId: 'u1-3' }), won: true, stars: 3 }).d, loss({ levelId: 'u1-3' })).lost).toBe(0);
    // kept, and read back
    expect(parseData(JSON.parse(JSON.stringify(one.d))).games).toEqual(one.d.games);
    expect(parseData({ games: { g: { levels: { a: { stars: 1, bestScore: 1, completed: true, plays: 2, lost: 'x' } }, endlessBest: {} } } }).games.g!.levels.a).toMatchObject({ stars: 1, completed: true, plays: 2 });
  });

  it('a level lost keeps the help its next run begins with: a step more each time, never past the last, gone with a win (D-206, D-246)', () => {
    const lose = (d: GamificationData, levelId = 'u1-1') => applyOutcome(d, loss({ levelId }), T).data;
    const help = (d: GamificationData, levelId = 'u1-1', game = loss().gameId) => selectLevelHelp(d, game, levelId);
    let d = emptyData();
    const seen = [help(d)];
    for (let i = 0; i < 5; i++) { d = lose(d); seen.push(help(d)); }
    expect(seen).toEqual([0, 1, 2, 3, MAX_LEVEL_HELP, MAX_LEVEL_HELP]);
    // its own level's and its own game's only
    expect(help(d, 'u1-2')).toBe(0);
    expect(help(d, 'u1-1', 'another')).toBe(0);
    // kept, and read back
    expect(help(parseData(JSON.parse(JSON.stringify(d))))).toBe(3);
    const won = applyOutcome(d, { ...loss({ levelId: 'u1-1' }), won: true, stars: 2 }, T).data;
    expect(won.games[loss().gameId]!.levels['u1-1']).toEqual({ stars: 2, bestScore: expect.any(Number), completed: true, plays: 6, lost: true });
    // won since, it has still been lost once: the next loss costs a heart, and brings the first step of help
    const again = applyOutcome(won, loss({ levelId: 'u1-1' }), T);
    expect([again.summary.hearts.lost, help(again.data)]).toEqual([1, 1]);
  });

  it('reads a damaged help as none, and keeps the rest of the level’s record', () => {
    for (const help of ['2', -1, 0, 1.5, 4, null, true, {}]) {
      const l = parseData({ games: { g: { levels: { a: { stars: 1, bestScore: 5, completed: true, plays: 2, lost: true, help } }, endlessBest: {} } } }).games.g!.levels.a!;
      expect(l).toMatchObject({ stars: 1, bestScore: 5, completed: true, plays: 2, lost: true });
      expect(l.help).toBeUndefined();
    }
  });

  it('leaves `lost` as an older version of the site reads it, so that the first loss is not free twice there', () => {
    const d = [1, 2, 3].reduce((x) => applyOutcome(x, loss({ levelId: 'u1-1' }), T).data, emptyData());
    expect(d.games[loss().gameId]!.levels['u1-1']!.lost).toBe(true);
  });

  it('a practice run over the threshold gives one back (caller sets the threshold)', () => {
    const d: GamificationData = { ...emptyData(), hearts: { count: 2, regenFrom: T } };
    expect(applyOutcome(d, run({ score: 49 }), T).summary.hearts).toMatchObject({ gained: 0, count: 2 });
    expect(applyOutcome(d, run({ score: 50 }), T).summary.hearts).toMatchObject({ gained: 1, count: 3, nextHeartAt: T + HEART_REGEN_MS });
    expect(applyOutcome(d, run({ score: 50 }), T, { practiceMinScore: 200 }).summary.hearts.gained).toBe(0);
    expect(applyOutcome(emptyData(), run({ score: 500 }), T).summary.hearts.gained).toBe(0);  // already full
  });

  it('a refill costs 350 gems, only when not full', () => {
    const low: GamificationData = { ...emptyData(), gems: HEART_REFILL_COST, hearts: { count: 1, regenFrom: T } };
    const r = buyHeartRefill(low, T);
    expect(r.ok && r.data).toMatchObject({ gems: 0, hearts: { count: 5, regenFrom: null } });
    expect(buyHeartRefill({ ...low, gems: HEART_REFILL_COST - 1 }, T)).toEqual({ ok: false, reason: 'not-enough-gems' });
    expect(buyHeartRefill({ ...emptyData(), gems: 1000 }, T)).toEqual({ ok: false, reason: 'hearts-full' });
    // hearts that came back with time count before the guard
    expect(buyHeartRefill({ ...low, hearts: { count: 4, regenFrom: T } }, T + HEART_REGEN_MS)).toEqual({ ok: false, reason: 'hearts-full' });
  });

  it('the hearts view offers a refill only when affordable', () => {
    const d: GamificationData = { ...emptyData(), gems: 400, hearts: { count: 3, regenFrom: T } };
    expect(selectHearts(d, T)).toMatchObject({ canBuyRefill: true, refillCost: 350, max: 5 });
    expect(selectHearts({ ...d, gems: 10 }, T).canBuyRefill).toBe(false);
  });
});
