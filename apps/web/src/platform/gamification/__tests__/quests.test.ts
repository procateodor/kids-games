import { describe, expect, it } from 'vitest';
import { applyOutcome, claimQuest } from '../engine';
import { QUEST_POOL, chestGems, contribution, dailyQuests, type QuestKind } from '../quests';
import { selectQuests } from '../selectors';
import { emptyData } from '../state';
import { addDays } from '../time';
import type { GamificationData, Outcome } from '../types';
import { at, run, inBucharestTime, win } from './helpers';

inBucharestTime();

/** An outcome that fills every kind at once. */
const big = (): Outcome => win({ stars: 3, xp: 100, foodEaten: 200, maxLength: 60, durationMs: 20 * 60_000, powerUpsUsed: 5, maxCombo: 9 });
/** An adventure win and an endless run (food counts only in endless). */
const both = (d: GamificationData, now: number) => {
  const a = applyOutcome(d, big(), now);
  const b = applyOutcome(a.data, { ...big(), mode: 'endless', levelId: undefined, won: false, stars: 0 }, now);
  return { data: b.data, changes: [...a.summary.quests, ...b.summary.quests] };
};

describe('daily quests', () => {
  it('three per day, of different kinds, the same all day', () => {
    const a = dailyQuests('2026-12-18');
    expect(a).toHaveLength(3);
    expect(new Set(a.map((q) => q.kind)).size).toBe(3);
    expect(dailyQuests('2026-12-18')).toEqual(a);
    for (const q of a) expect(QUEST_POOL).toContain(q);
  });

  it('changes from day to day (not the same set every day)', () => {
    const sets = new Set(Array.from({ length: 14 }, (_, i) => dailyQuests(addDays('2026-12-01', i)).map((q) => q.id).sort().join()));
    expect(sets.size).toBeGreaterThan(5);
  });

  it('every kind is reachable over a month', () => {
    const kinds = new Set<QuestKind>();
    for (let i = 0; i < 60; i++) for (const q of dailyQuests(addDays('2026-11-01', i))) kinds.add(q.kind);
    expect(kinds.size).toBe(new Set(QUEST_POOL.map((q) => q.kind)).size);
  });

  it('chests are deterministic and inside their range', () => {
    for (const q of QUEST_POOL) {
      const g = chestGems('2026-12-18', q);
      expect(g).toBe(chestGems('2026-12-18', q));
      expect(g).toBeGreaterThanOrEqual(q.chest[0]);
      expect(g).toBeLessThanOrEqual(q.chest[1]);
    }
  });

  it('contributions: sums vs. best single run; food only in endless', () => {
    expect(contribution('food', win({ foodEaten: 30 }), 0)).toBe(0);
    expect(contribution('food', run({ foodEaten: 30 }), 0)).toBe(30);
    expect(contribution('perfectLevels', win({ stars: 3 }), 0)).toBe(1);
    expect(contribution('perfectLevels', win({ stars: 2 }), 0)).toBe(0);
    expect(contribution('xp', win(), 42)).toBe(42);
    expect(contribution('combo', run({ maxCombo: undefined }), 0)).toBe(0);
  });

  it('progress accumulates, caps at the target and reports completion once', () => {
    const now = at('2026-12-18T10:00');
    const r1 = both(emptyData(), now);
    const ids = dailyQuests('2026-12-18').map((q) => q.id);
    expect([...new Set(r1.changes.map((q) => q.id))].sort()).toEqual(ids.slice().sort());
    for (const q of r1.changes) expect(q.to).toBeGreaterThan(q.from);
    expect(r1.changes.filter((q) => q.completed).map((q) => q.id).sort()).toEqual(ids.slice().sort());
    const r2 = both(r1.data, now);
    expect(r2.changes).toEqual([]);                                     // already full
    expect(selectQuests(r2.data, now).every((q) => q.done && !q.claimed)).toBe(true);
  });

  it('partial progress over several runs', () => {
    const now = at('2026-12-18T10:00');
    let d: GamificationData = emptyData();
    const small = run({ xp: 1, foodEaten: 1, durationMs: 1000, powerUpsUsed: 1, maxCombo: 1, maxLength: 3, score: 0 });
    d = applyOutcome(d, small, now).data;
    d = applyOutcome(d, small, now).data;
    for (const q of selectQuests(d, now)) {
      const additive = !['combo', 'length'].includes(q.kind);
      const per = contribution(q.kind, small, 1);
      expect(q.progress).toBe(Math.min(q.target, additive ? per * 2 : per));
    }
  });

  it('a new day starts with fresh quests', () => {
    const r = both(emptyData(), at('2026-12-18T23:00'));
    const tomorrow = selectQuests(r.data, at('2026-12-19T08:00'));
    expect(tomorrow.every((q) => q.progress === 0 && !q.claimed)).toBe(true);
    expect(tomorrow.map((q) => q.id)).toEqual(dailyQuests('2026-12-19').map((q) => q.id));
  });

  it('claiming: only today’s finished quests, once, for the chest’s gems', () => {
    const now = at('2026-12-18T10:00');
    const [first] = dailyQuests('2026-12-18');
    expect(claimQuest(emptyData(), first!.id, now)).toEqual({ ok: false, reason: 'quest-not-done' });
    const other = QUEST_POOL.find((q) => !dailyQuests('2026-12-18').includes(q))!;
    expect(claimQuest(emptyData(), other.id, now)).toEqual({ ok: false, reason: 'unknown-quest' });
    const d = both(emptyData(), now).data;
    const c = claimQuest(d, first!.id, now);
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(c.gems).toBe(chestGems('2026-12-18', first!));
    expect(c.data.gems).toBe(d.gems + c.gems!);
    expect(claimQuest(c.data, first!.id, now)).toEqual({ ok: false, reason: 'already-claimed' });
    expect(selectQuests(c.data, now).find((q) => q.id === first!.id)!.claimed).toBe(true);
  });
});
