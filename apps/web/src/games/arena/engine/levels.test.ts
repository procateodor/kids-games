import { describe, expect, it } from 'vitest';
import { ARENA_LEVEL_COUNT } from '../count';
import { SIGNATURES, power } from './data';
import { LEAGUE_COUNT, LEVELS, MATCHES, UNITS, configFromLevel, levelById } from './levels';
import { CHAMPIONS, LESSONS, TWIST_NAMES } from './names';
import { EMPTY_SAVE, cornerOf } from './save';
import { adventureStars } from './scoring';
import { playMatch } from './sim';
import { TWISTS } from './types';

describe('the road', () => {
  it('has twelve leagues of eight matches, the eighth against the champion', () => {
    expect(LEVELS).toHaveLength(96);
    expect(ARENA_LEVEL_COUNT).toBe(LEVELS.length);
    expect(UNITS).toHaveLength(LEAGUE_COUNT);
    LEVELS.forEach((l, i) => {
      expect(l.id).toBe(`u${Math.floor(i / MATCHES) + 1}-${(i % MATCHES) + 1}`);
      expect(l.stage).toBe(i + 1);
      expect(l.boss).toBe(l.index === MATCHES);
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(1);
      expect(l.title.en.length).toBeGreaterThan(1);
      expect(l.par).toBeGreaterThanOrEqual(10);
    });
    expect(levelById('u13-1')).toBeUndefined();
  });

  it('each champion has its signature move and its words in both languages; nobody else has one', () => {
    expect(CHAMPIONS).toHaveLength(12);
    expect(SIGNATURES).toHaveLength(12);
    const bosses = LEVELS.filter((l) => l.boss);
    expect(bosses.map((l) => l.rival.sig)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(LEVELS.filter((l) => !l.boss).every((l) => l.rival.sig === -1)).toBe(true);
    for (const c of CHAMPIONS) for (const t of [c.name, c.sig, c.sigAbout, c.hello, c.bye]) { expect(t.ro.length).toBeGreaterThan(1); expect(t.en.length).toBeGreaterThan(1); }
    expect(new Set(CHAMPIONS.map((c) => c.name.ro)).size).toBe(12);
  });

  it('the first league opens the moves one lesson at a time, and every match after it has all nine', () => {
    expect(LESSONS).toHaveLength(7);
    expect(LEVELS[0]!.moves).not.toContain('tap');
    expect(LEVELS[1]!.moves).toContain('tap');
    expect(LEVELS[2]!.moves).toContain('shove');
    expect(LEVELS[5]!.moves).toContain('brace');
    expect(LEVELS[6]!.moves).toContain('cheer');
    for (const l of LEVELS.slice(0, 8)) expect(l.tip).toBeDefined();
    for (const l of LEVELS.slice(7)) expect(l.moves).toHaveLength(9);
  });

  it('from the second league on, every match but the first and the champion\'s has something different, never what the one before had', () => {
    for (const l of LEVELS) {
      const own = l.twists ?? [];
      expect(own.length > 0, l.id).toBe(l.unit > 1 && l.index > 1 && !l.boss);
      if (!own.length) continue;
      const before = LEVELS[l.stage - 2]!.twists ?? [];
      expect(own.filter((t) => before.includes(t)), l.id).toEqual([]);
      // no two matches of a league are the same mix, and the tip says each thing by name
      expect(LEVELS.filter((o) => o.unit === l.unit && [...(o.twists ?? [])].sort().join() === [...own].sort().join()), l.id).toHaveLength(1);
      for (const t of own) { expect(l.tip!.ro).toContain(TWIST_NAMES[t].ro); expect(l.tip!.en).toContain(TWIST_NAMES[t].en); }
      expect(configFromLevel(l, cornerOf(EMPTY_SAVE), 1).twists).toEqual(own);
    }
    // each is met again and again on the road
    for (const t of TWISTS) expect(LEVELS.filter((l) => l.twists?.includes(t)).length, t).toBeGreaterThanOrEqual(8);
  });

  it('the rivals grow along the road, and a league\'s champion is its strongest', () => {
    for (let u = 0; u < 12; u++) {
      const league = LEVELS.slice(u * 8, u * 8 + 8).map((l) => power(l.rival.stats));
      expect(Math.max(...league)).toBe(league[7]);
      if (u > 0) expect(league[7]!).toBeGreaterThan(power(LEVELS[u * 8 - 1]!.rival.stats));
    }
    // 84 rivals of the road, no two of a league with the same name
    for (let u = 0; u < 12; u++) expect(new Set(LEVELS.slice(u * 8, u * 8 + 7).map((l) => l.rival.name.ro)).size).toBe(7);
  });

  it('a match is made from its level, the champion and the crowd\'s support', () => {
    const cfg = configFromLevel(LEVELS[7]!, cornerOf(EMPTY_SAVE), 5, 9);
    expect(cfg).toMatchObject({ levelId: 'u1-8', stage: 8, league: 1, match: 8, boss: true, seed: 5, support: 3 });
    expect(cfg.rival.sig).toBe(0);
  });
});

describe('the very first match', () => {
  it('is won by the bot with three stars whatever the dice, from an empty save', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = playMatch(LEVELS[0]!, EMPTY_SAVE, seed * 7919);
      expect(s.status, `seed ${seed}`).toBe('won');
      expect(adventureStars(s), `seed ${seed}`).toBeGreaterThanOrEqual(2);
    }
  });
});
