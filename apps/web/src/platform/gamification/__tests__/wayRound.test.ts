import { describe, expect, it } from 'vitest';
import { SKIP_AFTER } from '../constants';
import { applyOutcome } from '../engine';
import { canSkip, gameRecord, levelStatus, nextLevel, noteTry, skipLevel } from '../records';
import { parseData } from '../schema';
import { emptyData } from '../state';
import type { GamificationData, UnitLayout } from '../types';
import { at, inBucharestTime, loss, win } from './helpers';

inBucharestTime();
const NOW = at('2026-12-18T10:00');
const GAME = 'sarpele';
const UNITS: UnitLayout[] = [{ id: 'u1', levels: ['u1-l1', 'u1-l2', 'u1-boss'] }, { id: 'u2', levels: ['u2-l1', 'u2-l2'] }];
const rec = (d: GamificationData) => gameRecord(d, GAME);
const lose = (d: GamificationData, times: number, levelId = 'u1-l1') => { for (let i = 0; i < times; i++) d = applyOutcome(d, loss({ levelId }), NOW).data; return d; };

describe('the way round a level (D-274)', () => {
  it('is offered from the fourth try without a win on, and not before', () => {
    expect(canSkip(rec(emptyData()), 'u1-l1')).toBe(false);
    expect(canSkip(rec(lose(emptyData(), SKIP_AFTER - 1)), 'u1-l1')).toBe(false);
    const d = lose(emptyData(), SKIP_AFTER);
    expect(canSkip(rec(d), 'u1-l1')).toBe(true);
    // refused where it is not offered: nothing changes
    const early = lose(emptyData(), 1);
    expect(skipLevel(early, GAME, 'u1-l1')).toBe(early);
  });

  it('opens the next level and nothing else: no star, no XP, no gem, no quest', () => {
    const before = lose(emptyData(), SKIP_AFTER);
    const d = skipLevel(before, GAME, 'u1-l1');
    expect({ ...d, games: before.games }).toEqual(before);
    expect(rec(d).levels['u1-l1']).toMatchObject({ stars: 0, completed: false, skipped: true });
    expect(levelStatus(rec(d), UNITS, 'u1-l1')).toBe('unlocked');
    expect(levelStatus(rec(d), UNITS, 'u1-l2')).toBe('unlocked');
    expect(levelStatus(rec(d), UNITS, 'u1-boss')).toBe('locked');
    expect(nextLevel(rec(d), UNITS)).toBe('u1-l2');
    // once is enough
    expect(canSkip(rec(d), 'u1-l1')).toBe(false);
  });

  it('comes back to it only when the rest of the way is done', () => {
    let d = skipLevel(lose(emptyData(), SKIP_AFTER), GAME, 'u1-l1');
    for (const levelId of ['u1-l2', 'u1-boss', 'u2-l1', 'u2-l2']) d = applyOutcome(d, win({ levelId }), NOW).data;
    expect(nextLevel(rec(d), UNITS)).toBe('u1-l1');
    d = applyOutcome(d, win({ levelId: 'u1-l1' }), NOW).data;
    expect(nextLevel(rec(d), UNITS)).toBeNull();
  });

  it('a skipped level can still be lost and won: a win is a whole win and clears the way round', () => {
    let d = lose(skipLevel(lose(emptyData(), SKIP_AFTER), GAME, 'u1-l1'), 1);
    expect(rec(d).levels['u1-l1']).toMatchObject({ skipped: true, tries: SKIP_AFTER + 1 });
    const fresh = applyOutcome(emptyData(), win({ levelId: 'u1-l1', stars: 3 }), NOW);
    const r = applyOutcome(d, win({ levelId: 'u1-l1', stars: 3 }), NOW);
    d = r.data;
    expect(r.summary.xp).toEqual(fresh.summary.xp);
    expect(rec(d).levels['u1-l1']).toMatchObject({ completed: true, stars: 3 });
    for (const gone of ['help', 'tries', 'skipped']) expect(rec(d).levels['u1-l1']).not.toHaveProperty(gone);
  });

  it('a level left without a win in a game that cannot be lost is a try, and a won one is not', () => {
    let d = emptyData();
    for (let i = 0; i < SKIP_AFTER; i++) d = noteTry(d, GAME, 'u1-l1');
    expect(canSkip(rec(d), 'u1-l1')).toBe(true);
    d = applyOutcome(d, win({ levelId: 'u1-l1' }), NOW).data;
    expect(noteTry(d, GAME, 'u1-l1')).toBe(d);
  });

  it('is kept over a reload, and damaged values are dropped', () => {
    const d = skipLevel(lose(emptyData(), SKIP_AFTER), GAME, 'u1-l1');
    expect(rec(parseData(JSON.parse(JSON.stringify(d)))).levels['u1-l1']).toEqual(rec(d).levels['u1-l1']);
    const bad = JSON.parse(JSON.stringify(d)) as { games: Record<string, { levels: Record<string, Record<string, unknown>> }> };
    Object.assign(bad.games[GAME]!.levels['u1-l1']!, { tries: 'many', skipped: 7 });
    const back = rec(parseData(bad)).levels['u1-l1']!;
    expect(back.tries).toBeUndefined();
    expect(back.skipped).toBeUndefined();
    expect(back.plays).toBe(SKIP_AFTER);
  });
});
