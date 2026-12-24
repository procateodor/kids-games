import { describe, expect, it } from 'vitest';
import { LEAGUE_PROMOTION_GEMS, LEAGUE_SIZE, MATCHED_FROM } from '../constants';
import { acknowledgeLeagueResult, applyOutcome, normalize } from '../engine';
import { RIVALS, TOP_TIER, rivalXpAt, rivalsFor, rolloverLeague, standings, usualWeek, zoneOf } from '../league';
import { rng } from '../random';
import { parseData } from '../schema';
import { selectLeague } from '../selectors';
import { emptyData } from '../state';
import { addDays, startOfDayMs } from '../time';
import type { GamificationData } from '../types';
import { at, run, inBucharestTime } from './helpers';

inBucharestTime();
const WEEK = '2027-02-01';                                              // a Monday
const NEXT = '2027-02-08';

const inLeague = (tier: number, xpByDay: Record<string, number>, weekStart = WEEK): GamificationData => ({
  ...emptyData(),
  xp: { total: Object.values(xpByDay).reduce((a, b) => a + b, 0), byDay: xpByDay },
  league: { weekStart, tier, pending: null },
});

describe('league', () => {
  it('14 distinct fictional rivals, the same on every call for a week and tier', () => {
    const a = rivalsFor(WEEK, 2, 500);
    expect(a).toHaveLength(LEAGUE_SIZE - 1);
    expect(new Set(a.map((r) => r.id)).size).toBe(LEAGUE_SIZE - 1);
    expect(rivalsFor(WEEK, 2, 500)).toEqual(a);
    expect(rivalsFor(NEXT, 2, 500)).not.toEqual(a);
    expect(rivalsFor(WEEK, 3, 500)).not.toEqual(a);
    for (const r of a) expect(RIVALS.map((x) => x.id)).toContain(r.id);
  });

  it('a tier is a mark of how far one has come: its rivals are as strong as the child, not stronger', () => {
    const sum = (tier: number) => rivalsFor(WEEK, tier, 500).reduce((n, r) => n + r.total, 0);
    expect(sum(TOP_TIER) / sum(0)).toBeGreaterThan(0.9);
    expect(sum(TOP_TIER) / sum(0)).toBeLessThan(1.1);
  });

  it('rival XP grows monotonically over the week and ends at its total', () => {
    for (const p of rivalsFor(WEEK, 0, 500)) {
      let last = -1;
      for (let h = 0; h <= 7 * 24; h += 3) {
        const xp = rivalXpAt(p, WEEK, startOfDayMs(WEEK) + h * 3_600_000);
        expect(xp).toBeGreaterThanOrEqual(last);
        last = xp;
      }
      expect(rivalXpAt(p, WEEK, startOfDayMs(NEXT))).toBe(p.total);
      expect(rivalXpAt(p, WEEK, startOfDayMs(WEEK) - 1)).toBe(0);
    }
  });

  it('the order of rivals changes during the week', () => {
    const order = (when: number) => standings(inLeague(0, {}), WEEK, when).filter((r) => !r.isPlayer).map((r) => r.id).join();
    const orders = new Set([1, 2, 3, 4, 5, 6].map((d) => order(startOfDayMs(addDays(WEEK, d)) + 12 * 3_600_000)));
    expect(orders.size).toBeGreaterThan(1);
  });

  it('table: 15 rows, sorted, the player wins ties, zones by tier', () => {
    const rows = standings(inLeague(3, {}), WEEK, at('2027-02-01T00:00'));         // everyone at 0
    expect(rows).toHaveLength(LEAGUE_SIZE);
    expect(rows[0]).toMatchObject({ isPlayer: true, rank: 1, zone: 'promote' });
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1]!.xp).toBeGreaterThanOrEqual(rows[i]!.xp);
    expect(rows.map((r) => r.zone)).toEqual([...Array(5).fill('promote'), ...Array(10).fill('safe')]);
    expect(zoneOf(1, TOP_TIER)).toBe('safe');
    for (let tier = 0; tier <= TOP_TIER; tier++) expect(zoneOf(15, tier)).toBe('safe');
  });

  it('promotes the top 5 at the week’s end, with gems, shown once', () => {
    const d = inLeague(3, { '2027-02-03': 100_000 });
    const n = normalize(d, at('2027-02-08T00:00'));
    expect(n.events.leagueResult).toMatchObject({ weekStart: WEEK, rank: 1, fromTier: 3, toTier: 4, outcome: 'promoted', gems: LEAGUE_PROMOTION_GEMS });
    expect(n.data.league).toMatchObject({ weekStart: NEXT, tier: 4 });
    expect(n.data.gems).toBe(LEAGUE_PROMOTION_GEMS);
    expect(selectLeague(n.data, at('2027-02-08T10:00')).pending?.outcome).toBe('promoted');
    // idempotent: syncing again changes nothing
    expect(normalize(n.data, at('2027-02-08T10:00')).events.leagueResult).toBeNull();
    expect(acknowledgeLeagueResult(n.data).league.pending).toBeNull();
  });

  it('nobody goes down: the last place stays in its league, in every tier', () => {
    for (let tier = 0; tier <= TOP_TIER; tier++) {
      const n = normalize(inLeague(tier, { '2027-02-02': 1 }), at('2027-02-09T09:00'));
      expect(n.events.leagueResult).toMatchObject({ rank: 15, fromTier: tier, toTier: tier, outcome: 'stayed', gems: 0 });
      expect(n.data.league.tier).toBe(tier);
    }
  });

  it('a step down stored before the update is read as staying, in the league the child is in', () => {
    const d = { ...inLeague(1, {}), league: { weekStart: WEEK, tier: 1, pending: { weekStart: '2027-01-25', rank: 13, xp: 50, fromTier: 2, toTier: 1, outcome: 'demoted', gems: 0 } } };
    expect(parseData(JSON.parse(JSON.stringify(d))).league).toMatchObject({ tier: 1, pending: { rank: 13, toTier: 1, outcome: 'stayed' } });
  });

  it('never promotes above Diamond', () => {
    const r = normalize(inLeague(TOP_TIER, { '2027-02-02': 100_000 }), at('2027-02-09T09:00')).events.leagueResult;
    expect(r).toMatchObject({ rank: 1, toTier: TOP_TIER, outcome: 'stayed', gems: 0 });
  });

  it('a week without XP is not ranked; the first visit just joins this week', () => {
    expect(normalize(inLeague(3, {}), at('2027-02-09T09:00')).data.league).toEqual({ weekStart: NEXT, tier: 3, pending: null });
    expect(rolloverLeague(emptyData(), at('2027-02-09T09:00'))).toEqual({ league: { weekStart: NEXT, tier: 0, pending: null }, result: null });
  });

  it('only the player’s XP of that week counts', () => {
    const d = inLeague(2, { '2027-01-31': 100_000, '2027-02-08': 100_000 });   // the Sunday before and the Monday after
    expect(normalize(d, at('2027-02-09T09:00')).events.leagueResult).toBeNull();
  });

  it('is reproducible: the same data and time give the same table', () => {
    const d = inLeague(1, { '2027-02-02': 40 });
    expect(selectLeague(d, at('2027-02-04T15:00'))).toEqual(selectLeague(d, at('2027-02-04T15:00')));
  });

  it('a played outcome reports the rank before and after', () => {
    const now = at('2027-02-04T21:00');
    const d = inLeague(0, {});
    const r = applyOutcome(d, run({ xp: 5000 }), now);
    expect(r.summary.league.rankAfter).toBe(1);
    expect(r.summary.league.rankBefore).toBeGreaterThan(1);
    expect(selectLeague(r.data, now)).toMatchObject({ playerRank: 1, playerXp: 5000, tierId: 'bronze', endsAt: startOfDayMs(NEXT) });
  });

  it('the week containing the spring DST change still closes on Monday', () => {
    const d = inLeague(1, { '2027-03-28': 100_000 }, '2027-03-22');
    expect(normalize(d, at('2027-03-28T23:59')).events.leagueResult).toBeNull();
    expect(normalize(d, at('2027-03-29T00:00')).events.leagueResult).toMatchObject({ outcome: 'promoted' });
  });
});

describe('rivals as strong as the child', () => {
  const MIDWEEK = at('2027-02-04T15:00');
  /** XP on the Wednesday of each of the weeks before WEEK, the last one first. */
  const past = (...weeks: number[]) => Object.fromEntries(weeks.map((xp, i) => [addDays(WEEK, -7 * (i + 1) + 2), xp]).filter(([, xp]) => xp));
  const usual = (...weeks: number[]) => usualWeek(inLeague(0, past(...weeks)), WEEK);
  const rivals = (d: GamificationData, now: number) => Object.fromEntries(selectLeague(d, now).rows.filter((r) => !r.isPlayer).map((r) => [r.id, r.xp]));

  it('playing this week changes none of them, and none ever goes back', () => {
    let d = inLeague(4, past(700, 650, 800));
    const alone = d;
    let before = rivals(d, startOfDayMs(WEEK));
    for (let h = 0; h < 7 * 24; h += 5) {
      const now = startOfDayMs(WEEK) + h * 3_600_000;
      d = applyOutcome(d, run({ xp: 50 }), now).data;
      const after = rivals(d, now);
      expect(after).toEqual(rivals(alone, now));
      for (const id of Object.keys(after)) expect(after[id]).toBeGreaterThanOrEqual(before[id]!);
      before = after;
    }
  });

  it('the usual week is the middle one: neither one great week nor one tiny one sets it', () => {
    expect(usual(500, 520, 480, 510)).toBe(500);
    expect(usual(5000, 520, 480, 510)).toBe(510);
    expect(usual(10, 520, 480, 510)).toBe(480);
    expect(usual(5000, 500)).toBe(500);
    expect(usual(3)).toBe(40);                                           // very little play: not less than a level or two
  });

  it('a first week, or one after four weeks away, starts with easy rivals; after a shorter rest they are a little easier', () => {
    expect(usual()).toBeNull();
    expect(usual(0, 0, 0, 0, 900)).toBeNull();
    expect(usual(0, 1000)).toBe(900);
    expect(usual(0, 0, 1000)).toBeCloseTo(810);
    const best = (d: GamificationData) => Math.max(...rivalsFor(WEEK, 0, usualWeek(d, WEEK)).map((r) => r.total));
    expect(best(inLeague(0, {}))).toBeLessThan(260);
    expect(selectLeague(inLeague(0, {}), MIDWEEK).matched).toBe(false);
    expect(selectLeague(inLeague(0, past(300)), MIDWEEK).matched).toBe(true);
  });

  it('the four weeks are there all week long, and a week settled after a long absence is the one that was played', () => {
    const d = inLeague(2, { ...past(900, 900, 200, 200), [addDays(WEEK, 1)]: 600 });
    const sunday = startOfDayMs(addDays(WEEK, 6)) + 23 * 3_600_000;
    const seen = normalize(d, sunday).data;
    expect(usualWeek(seen, WEEK)).toBe(200);
    expect(rivals(seen, sunday)).toEqual(rivals(d, sunday));
    const inTime = normalize(d, at('2027-02-08T09:00')).events.leagueResult;
    expect(inTime?.rank).toBeGreaterThan(0);
    expect(normalize(seen, at('2027-05-20T09:00')).events.leagueResult).toEqual(inTime);
  });

  it('with the clock set back a day the table is the same one, earlier', () => {
    const d = inLeague(2, past(400, 500));
    const then = rivals(d, at('2027-02-03T15:00'));
    expect(rivals(normalize(d, MIDWEEK).data, at('2027-02-03T15:00'))).toEqual(then);
  });

  it('the week the update finds in progress keeps the table it began with', () => {
    const last = addDays(MATCHED_FROM, -7);
    const totals = rivalsFor(last, 1, null).map((r) => r.total);
    expect(rivalsFor(last, 1, 2000).map((r) => r.total)).toEqual(totals);
    expect(totals).toEqual([33, 236, 182, 311, 144, 122, 137, 42, 299, 39, 115, 192, 121, 93]);
    expect(rivalsFor(MATCHED_FROM, 1, 2000).map((r) => r.total)).not.toEqual(rivalsFor(MATCHED_FROM, 1, null).map((r) => r.total));
  });

  /** 26 weeks for twenty children who play on `days` of the week and earn about `xp` on each, more or less by `spread`. */
  function season(xp: number, days: number[], spread: number) {
    const later: number[] = [];
    let last = 0;
    for (let child = 0; child < 20; child++) {
      const r = rng(`child:${child}`);
      const start = addDays('2027-01-04', 7 * child);
      let d = emptyData();
      let row = 0;
      for (let week = 0; week <= 26; week++) {
        const monday = addDays(start, 7 * week);
        const n = normalize(d, startOfDayMs(monday));
        d = n.data;
        const rank = n.events.leagueResult?.rank;
        if (rank) {
          if (week > 4) later.push(rank);
          row = rank === LEAGUE_SIZE ? row + 1 : 0;
          last = Math.max(last, row);
        }
        const byDay = { ...d.xp.byDay };
        for (const day of days) byDay[addDays(monday, day)] = Math.round(xp * (1 + spread * (2 * r() - 1)));
        d = { ...d, xp: { ...d.xp, byDay } };
      }
    }
    const share = (upTo: number) => later.filter((rank) => rank <= upTo).length / later.length;
    return { first: share(1), top5: share(5), lastInARow: last, weeks: later.length };
  }

  it('whoever plays has a fair week: first about one week in four, in the top five about half the weeks, never last for long', () => {
    const everyDay = season(200, [0, 1, 2, 3, 4, 5, 6], 0.5);
    const strong = season(430, [0, 1, 2, 3, 4, 5, 6], 0.5);
    const light = season(40, [1, 3, 5], 0.6);
    const saturdays = season(170, [5], 0.5);
    for (const s of [everyDay, strong]) {
      expect(s.weeks).toBe(20 * 22);
      expect(s.first).toBeGreaterThan(0.15);
      expect(s.first).toBeLessThan(0.3);
    }
    for (const s of [light, saturdays]) {
      expect(s.first).toBeGreaterThan(0.15);
      expect(s.first).toBeLessThan(0.45);
    }
    for (const s of [everyDay, strong, light, saturdays]) {
      expect(s.top5).toBeGreaterThan(0.42);
      expect(s.top5).toBeLessThan(0.65);
      expect(s.lastInARow).toBeLessThanOrEqual(2);
    }
  });
});
