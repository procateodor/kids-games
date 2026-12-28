import { describe, expect, it } from 'vitest';
import { LONG_RING_FROM } from '../constants';
import { applyOutcome, claimQuest, dressed, normalize } from '../engine';
import { QUEST_POOL, chestGems, contribution, dailyQuests, type QuestDef, type QuestKind } from '../quests';
import { selectQuests } from '../selectors';
import { emptyData } from '../state';
import { addDays } from '../time';
import type { GamificationData, Outcome } from '../types';
import { at, run, inBucharestTime, win } from './helpers';

inBucharestTime();

/** An outcome that fills every kind at once. */
const big = (): Outcome => win({ stars: 3, xp: 100, foodEaten: 200, maxLength: 60, durationMs: 20 * 60_000, powerUpsUsed: 5, maxCombo: 9 });
/** Three adventure wins (as many as a quest asks for) and an endless run (food counts only in endless). */
const both = (d: GamificationData, now: number) => {
  const changes = [];
  for (const o of [big(), big(), big(), { ...big(), mode: 'endless' as const, levelId: undefined, won: false, stars: 0 as const }]) {
    const r = applyOutcome(d, o, now);
    d = r.data;
    changes.push(...r.summary.quests);
  }
  return { data: d, changes };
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

  it('tomorrow brings new ones, as the page says: no kind two days running, in a year', () => {
    for (let i = 0; i < 365; i++) {
      const today = dailyQuests(addDays('2026-12-24', i)).map((q) => q.kind);
      const tomorrow = dailyQuests(addDays('2026-12-24', i + 1)).map((q) => q.kind);
      expect([i, tomorrow.filter((k) => today.includes(k))]).toEqual([i, []]);
    }
  });

  it('every day has two for a child of any game and any age (no endless run, no power, no snake)', () => {
    for (let i = 0; i < 365; i++) {
      const kinds = dailyQuests(addDays(LONG_RING_FROM, i)).map((q) => q.kind);
      expect([i, kinds.filter((k) => ['length', 'food', 'powerUps', 'combo'].includes(k)).length <= 1]).toEqual([i, true]);
      // (minutes alone would be a long one for them)
      expect(kinds.some((k) => !['length', 'food', 'powerUps', 'combo', 'playMs'].includes(k))).toBe(true);
    }
  });

  it('the days before the longer ring keep the quests they had, so chests left closed still count', () => {
    expect(dailyQuests('2026-12-26').map((q) => q.kind)).toEqual(['combo', 'perfectLevels', 'powerUps']);
    expect(dailyQuests('2026-12-27').map((q) => q.kind)).toEqual(['xp', 'length', 'wins']);
    expect(dailyQuests(LONG_RING_FROM).map((q) => q.kind)).toEqual(['combo', 'newLevels', 'perfectLevels']);
  });

  it('a kind comes back on the fourth or the fifth day', () => {
    const days = Array.from({ length: 60 }, (_, i) => dailyQuests(addDays(LONG_RING_FROM, i)).map((q) => q.kind));
    for (const kind of new Set(days.flat())) {
      const on = days.flatMap((d, i) => (d.includes(kind) ? [i] : []));
      for (let i = 1; i < on.length; i++) expect([kind, on[i]! - on[i - 1]! >= 4 && on[i]! - on[i - 1]! <= 5]).toEqual([kind, true]);
    }
  });

  it('every size of the pool still comes, and a day before the count or no day at all is no trouble', () => {
    const ids = new Set(Array.from({ length: 120 }, (_, i) => dailyQuests(addDays('2026-12-24', i))).flat().map((q) => q.id));
    expect(ids.size).toBe(QUEST_POOL.length);
    for (const day of ['2015-01-01', '']) expect(dailyQuests(day)).toHaveLength(3);
  });

  it('every kind is reachable over a month', () => {
    const kinds = new Set<QuestKind>();
    for (let i = 0; i < 60; i++) for (const q of dailyQuests(addDays(LONG_RING_FROM, i))) kinds.add(q.kind);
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

  it('the kinds of D-255: different games, stars, a level new or won again, and the character changed', () => {
    // the first day from `LONG_RING_FROM` that asks for a kind, as a clear record
    const dayOf = (kind: QuestKind) => at(`${Array.from({ length: 5 }, (_, i) => addDays(LONG_RING_FROM, i)).find((d) => dailyQuests(d).some((q) => q.kind === kind))}T10:00`);
    const done = (d: GamificationData, kind: QuestKind, now: number) => selectQuests(d, now).find((q) => q.kind === kind)!.progress;
    const play = (d: GamificationData, now: number, ...os: Outcome[]) => os.reduce((x, o) => applyOutcome(x, o, now).data, d);
    let now = dayOf('games');
    expect(done(play(emptyData(), now, run(), run(), win()), 'games', now)).toBe(1);
    expect(done(play(emptyData(), now, run(), run({ gameId: 'racheta' })), 'games', now)).toBe(2);
    now = dayOf('stars');
    expect(done(play(emptyData(), now, win({ stars: 2 }), win({ stars: 3 }), run({ won: true, stars: 3 })), 'stars', now)).toBe(5);
    const won = play(emptyData(), at('2026-12-28T09:00'), win());
    now = dayOf('newLevels');
    expect(done(play(won, now, win()), 'newLevels', now) - done(won, 'newLevels', now)).toBe(0);
    expect(done(play(emptyData(), now, win()), 'newLevels', now)).toBe(1);
    now = dayOf('replay');
    expect(done(play(emptyData(), now, win()), 'replay', now)).toBe(0);
    expect(done(play(emptyData(), now, win(), win()), 'replay', now)).toBe(1);
    now = dayOf('dress');
    expect(done(play(emptyData(), now, big()), 'dress', now)).toBe(0);
    const d = dressed(emptyData(), now);
    expect(done(d, 'dress', now)).toBe(1);
    expect(claimQuest(d, 'dress-1', now).ok).toBe(true);
    // a day that does not ask for it, or the same day again: nothing changes
    expect(dressed(d, now).quests).toBe(d.quests);
    expect(dressed(emptyData(), dayOf('games')).quests.progress).toEqual({});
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

  it('a chest left unopened gives its gems by itself when the next day comes, once; an open one and an unfinished quest give nothing', () => {
    const night = at('2026-12-18T23:00'), morning = at('2026-12-19T08:00');
    const [a, b, c] = dailyQuests('2026-12-18') as [QuestDef, QuestDef, QuestDef];
    const all = both(emptyData(), night).data;
    expect(normalize(all, night).events.chestsLeft).toBe(0);
    const opened = claimQuest(all, a.id, night);
    if (!opened.ok) throw new Error('not opened');
    const left = chestGems('2026-12-18', b) + chestGems('2026-12-18', c);
    const next = normalize(opened.data, morning);
    expect(next.events.chestsLeft).toBe(left);
    expect(next.data.gems).toBe(opened.data.gems + left);
    expect(normalize(next.data, morning).events.chestsLeft).toBe(0);
    const half = { ...emptyData(), quests: { day: '2026-12-18', progress: { [b.id]: b.target - 1 }, claimed: [] } };
    expect(normalize(half, morning).data.gems).toBe(0);
    // days away, or never played
    expect(normalize(opened.data, at('2027-01-20T08:00')).events.chestsLeft).toBe(left);
    expect(normalize(emptyData(), morning).events.chestsLeft).toBe(0);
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

describe('the larger XP quest, on whatever day the update comes (D-290)', () => {
  /** What the copy from before the change has in a day's record: the same quests, but for the size of one. */
  const before = (day: string, xp: number, claimed = false): GamificationData => {
    const old = dailyQuests(day).map((q) => (q.id === 'xp-80' ? QUEST_POOL.find((x) => x.id === 'xp-50')! : q));
    const big = old.find((q) => q.id === 'xp-50');
    return { ...emptyData(), quests: { day, progress: big ? { [big.id]: Math.min(50, xp) } : {}, claimed: big && claimed ? [big.id] : [] } };
  };
  const seen = (d: GamificationData, day: string) => selectQuests(d, at(`${day}T18:00`)).filter((q) => q.kind === 'xp').map((q) => [q.id, q.progress, q.done, q.claimed]);
  /** The first day that has the new one: 30, 31 December and 1 January have none of their own to change. */
  const FIRST = '2027-01-12';

  it.each(['2026-12-30', FIRST])('%s: what is under way or won stays that day’s, and is paid once', (day) => {
    const now = at(`${day}T18:00`);
    expect(seen(before(day, 30), day)).toEqual([['xp-50', 30, false, false]]);
    expect(seen(before(day, 50), day)).toEqual([['xp-50', 50, true, false]]);
    const opened = claimQuest(before(day, 50), 'xp-50', now);
    expect(opened.ok).toBe(true);
    for (const d of [before(day, 50, true), (opened as { data: GamificationData }).data]) {
      expect(seen(d, day)).toEqual([['xp-50', 50, true, true]]);
      const more = applyOutcome(d, win({ xp: 200 }), now).data;
      expect(seen(more, day)).toEqual([['xp-50', 50, true, true]]);
      for (const id of ['xp-50', 'xp-80']) expect(claimQuest(more, id, now).ok).toBe(false);
    }
  });

  it.each(['2026-12-30', '2026-12-31', '2027-01-01', FIRST])('%s: a chest left unopened is the child’s the day after, once', (day) => {
    const next = addDays(day, 1);
    const chest = (d: GamificationData) => { const r = normalize(d, at(`${next}T09:00`)); return [r.events.chestsLeft, normalize(r.data, at(`${next}T10:00`)).events.chestsLeft]; };
    const has = dailyQuests(day).some((q) => q.kind === 'xp');
    const gems = has ? chestGems(day, QUEST_POOL.find((q) => q.id === 'xp-50')!) : 0;
    expect(chest(before(day, 50))).toEqual([gems, 0]);
    expect(chest(before(day, 50, true))).toEqual([0, 0]);
    expect(chest(before(day, 40))).toEqual([0, 0]);
  });

  it('a day begun with the new one, or not begun, has the new one, also when the old copy plays on after it', () => {
    expect(seen(emptyData(), FIRST)).toEqual([['xp-80', 0, false, false]]);
    const d = applyOutcome(emptyData(), win({ xp: 90 }), at(`${FIRST}T10:00`)).data;
    expect(seen(d, FIRST)).toEqual([['xp-80', 80, true, false]]);
    const both = (quests: Partial<GamificationData['quests']>) => seen({ ...d, quests: { ...d.quests, ...quests } }, FIRST)[0]![0];
    expect(both({ progress: { 'xp-80': 60, 'xp-50': 20 } })).toBe('xp-80');
    expect(both({ progress: { 'xp-80': 60, 'xp-50': 50 } })).toBe('xp-50');
    expect(both({ progress: { 'xp-80': 80, 'xp-50': 50 }, claimed: ['xp-50'] })).toBe('xp-50');
    expect(both({ progress: { 'xp-80': 80, 'xp-50': 50 }, claimed: ['xp-80'] })).toBe('xp-80');
  });
});
