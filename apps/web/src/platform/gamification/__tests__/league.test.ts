import { describe, expect, it } from 'vitest';
import { LEAGUE_PROMOTION_GEMS, LEAGUE_SIZE } from '../constants';
import { acknowledgeLeagueResult, applyOutcome, normalize } from '../engine';
import { RIVALS, TOP_TIER, rivalXpAt, rivalsFor, rolloverLeague, standings, zoneOf } from '../league';
import { selectLeague } from '../selectors';
import { emptyData } from '../state';
import { addDays, startOfDayMs } from '../time';
import type { GamificationData } from '../types';
import { at, run, inBucharestTime } from './helpers';

inBucharestTime();
const WEEK = '2026-12-07';                                              // a Monday
const NEXT = '2026-12-14';

const inLeague = (tier: number, xpByDay: Record<string, number>, weekStart = WEEK): GamificationData => ({
  ...emptyData(),
  xp: { total: Object.values(xpByDay).reduce((a, b) => a + b, 0), byDay: xpByDay },
  league: { weekStart, tier, pending: null },
});

describe('league', () => {
  it('14 distinct fictional rivals, the same on every call for a week and tier', () => {
    const a = rivalsFor(WEEK, 2);
    expect(a).toHaveLength(LEAGUE_SIZE - 1);
    expect(new Set(a.map((r) => r.id)).size).toBe(LEAGUE_SIZE - 1);
    expect(rivalsFor(WEEK, 2)).toEqual(a);
    expect(rivalsFor(NEXT, 2)).not.toEqual(a);
    expect(rivalsFor(WEEK, 3)).not.toEqual(a);
    for (const r of a) expect(RIVALS.map((x) => x.id)).toContain(r.id);
  });

  it('higher tiers have stronger rivals on average', () => {
    const avg = (tier: number) => {
      let sum = 0;
      for (let w = 0; w < 8; w++) sum += rivalsFor(addDays(WEEK, 7 * w), tier).reduce((n, r) => n + r.total, 0);
      return sum;
    };
    expect(avg(TOP_TIER)).toBeGreaterThan(avg(0) * 3);
  });

  it('rival XP grows monotonically over the week and ends at its total', () => {
    for (const p of rivalsFor(WEEK, 0)) {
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
    const order = (when: number) => standings(WEEK, 0, 0, when).filter((r) => !r.isPlayer).map((r) => r.id).join();
    const orders = new Set([1, 2, 3, 4, 5, 6].map((d) => order(startOfDayMs(addDays(WEEK, d)) + 12 * 3_600_000)));
    expect(orders.size).toBeGreaterThan(1);
  });

  it('table: 15 rows, sorted, the player wins ties, zones by tier', () => {
    const rows = standings(WEEK, 3, 0, at('2026-12-07T00:00'));         // everyone at 0
    expect(rows).toHaveLength(LEAGUE_SIZE);
    expect(rows[0]).toMatchObject({ isPlayer: true, rank: 1, zone: 'promote' });
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1]!.xp).toBeGreaterThanOrEqual(rows[i]!.xp);
    expect(rows.map((r) => r.zone)).toEqual([...Array(5).fill('promote'), ...Array(5).fill('safe'), ...Array(5).fill('demote')]);
    expect(zoneOf(1, TOP_TIER)).toBe('safe');
    expect(zoneOf(15, 0)).toBe('safe');
  });

  it('promotes the top 5 at the week’s end, with gems, shown once', () => {
    const d = inLeague(3, { '2026-12-09': 100_000 });
    const n = normalize(d, at('2026-12-14T00:00'));
    expect(n.events.leagueResult).toMatchObject({ weekStart: WEEK, rank: 1, fromTier: 3, toTier: 4, outcome: 'promoted', gems: LEAGUE_PROMOTION_GEMS });
    expect(n.data.league).toMatchObject({ weekStart: NEXT, tier: 4 });
    expect(n.data.gems).toBe(LEAGUE_PROMOTION_GEMS);
    expect(selectLeague(n.data, at('2026-12-14T10:00')).pending?.outcome).toBe('promoted');
    // idempotent: syncing again changes nothing
    expect(normalize(n.data, at('2026-12-14T10:00')).events.leagueResult).toBeNull();
    expect(acknowledgeLeagueResult(n.data).league.pending).toBeNull();
  });

  it('demotes the bottom 5, but never below Bronze', () => {
    const low = { '2026-12-08': 1 };
    expect(normalize(inLeague(3, low), at('2026-12-15T09:00')).events.leagueResult).toMatchObject({ rank: 15, toTier: 2, outcome: 'demoted', gems: 0 });
    expect(normalize(inLeague(0, low), at('2026-12-15T09:00')).events.leagueResult).toMatchObject({ rank: 15, toTier: 0, outcome: 'stayed' });
  });

  it('never promotes above Diamond', () => {
    const r = normalize(inLeague(TOP_TIER, { '2026-12-08': 100_000 }), at('2026-12-15T09:00')).events.leagueResult;
    expect(r).toMatchObject({ rank: 1, toTier: TOP_TIER, outcome: 'stayed', gems: 0 });
  });

  it('a week without XP is not ranked; the first visit just joins this week', () => {
    expect(normalize(inLeague(3, {}), at('2026-12-15T09:00')).data.league).toEqual({ weekStart: NEXT, tier: 3, pending: null });
    expect(rolloverLeague(emptyData(), at('2026-12-15T09:00'))).toEqual({ league: { weekStart: NEXT, tier: 0, pending: null }, result: null });
  });

  it('only the player’s XP of that week counts', () => {
    const d = inLeague(2, { '2026-12-06': 100_000, '2026-12-14': 100_000 });   // the Sunday before and the Monday after
    expect(normalize(d, at('2026-12-15T09:00')).events.leagueResult).toBeNull();
  });

  it('is reproducible: the same data and time give the same table', () => {
    const d = inLeague(1, { '2026-12-08': 40 });
    expect(selectLeague(d, at('2026-12-10T15:00'))).toEqual(selectLeague(d, at('2026-12-10T15:00')));
  });

  it('a played outcome reports the rank before and after', () => {
    const now = at('2026-12-10T21:00');
    const d = inLeague(0, {});
    const r = applyOutcome(d, run({ xp: 5000 }), now);
    expect(r.summary.league.rankAfter).toBe(1);
    expect(r.summary.league.rankBefore).toBeGreaterThan(1);
    expect(selectLeague(r.data, now)).toMatchObject({ playerRank: 1, playerXp: 5000, tierId: 'bronze', endsAt: startOfDayMs(NEXT) });
  });

  it('the week containing the spring DST change still closes on Monday', () => {
    const d = inLeague(1, { '2026-03-29': 100_000 }, '2026-03-23');
    expect(normalize(d, at('2026-03-29T23:59')).events.leagueResult).toBeNull();
    expect(normalize(d, at('2026-03-30T00:00')).events.leagueResult).toMatchObject({ outcome: 'promoted' });
  });
});
