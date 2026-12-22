import { describe, expect, it, vi } from 'vitest';
import { TIDY_LEVEL_COUNT } from '../count';
import { botMove } from './bot';
import { cleanScore, configFromLevel, levelThings, parScore } from './config';
import { accepts, createGame, matches, rightBin, tick } from './game';
import { LEVELS, PLANS, UNITS, UNIT_COUNT, levelById } from './levels';
import { adventureStars, outcomeOf } from './scoring';
import type { Bin, GameState, LevelDef, Thing } from './types';

// the bot plays all 64 levels here, some on several seeds: more than vitest's five seconds on a busy machine
vi.setConfig({ testTimeout: 120_000 });

/** The bot at the table, for at most twenty minutes; `seen` is told of every round as it is dealt. */
function play(def: LevelDef, seed?: number, seen?: (s: GameState) => void): GameState {
  const s = createGame(configFromLevel(def, seed));
  seen?.(s);
  while (s.status === 'playing' && s.timeMs < 1_200_000) {
    botMove(s);
    for (const e of tick(s)) if (e.type === 'deal') seen?.(s);
  }
  return s;
}
const signOf = (b: Bin) => JSON.stringify({ ...b.rule, count: 0 });

describe('the path', () => {
  it('has the number of levels the landing page counts: eight units of eight, the last of each its boss', () => {
    expect(LEVELS).toHaveLength(TIDY_LEVEL_COUNT);
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(UNITS).toHaveLength(UNIT_COUNT);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.map((l) => l.id)).toEqual(own.map((l) => `u${u.unit}-${l.index}`));
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
      expect(u.title.ro && u.title.en && u.about.ro && u.about.en).toBeTruthy();
    }
  });

  it('has unique ids, found by id, a name in both languages, and a tip wherever something new appears', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    expect(levelById('nope')).toBeUndefined();
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      // the taught units: every level but the bosses of units 2 to 4; the built ones: their first
      if (l.unit <= 4 ? !l.boss || l.unit === 1 : l.index === 1) { expect(l.tip?.ro, l.id).toBeTruthy(); expect(l.tip?.en, l.id).toBeTruthy(); }
      expect(l.misses, l.id).toBeGreaterThanOrEqual(0);
      expect(l.misses, l.id).toBeLessThanOrEqual(2);
    }
  });

  it('teaches one thing at a time: unit 1 is one attribute on the table; the shelf waits for unit 3, gold for unit 4', () => {
    for (const l of LEVELS) {
      for (const d of l.rounds) {
        if (l.unit === 1) expect(d.by.length === 1 && !d.other && !d.count && !d.same && !d.vary, l.id).toBe(true);
        if (l.unit < 3) expect(d.shelf, l.id).toBeUndefined();
        if (l.unit === 3) expect(d.shelf, l.id).toBeGreaterThan(0);
        if (l.unit < 4) expect(d.golden, l.id).toBeUndefined();
      }
    }
    // the very first level: two colours, four toys
    expect(LEVELS[0]!.rounds[0]).toEqual({ by: ['hue'], bins: 2, things: 4 });
    expect(LEVELS[2]!.rounds[0]!.fixed).toEqual([0, 1]);
  });

  it('builds units 5 to 8 from their numbers: each level at least as big as the one before, the boss the largest, the shelf ever quicker', () => {
    expect(PLANS).toHaveLength(4);
    PLANS.forEach((p, i) => {
      const own = LEVELS.filter((l) => l.unit === 5 + i);
      const totals = own.map(levelThings);
      for (let k = 1; k < 8; k++) expect(totals[k]!, own[k]!.id).toBeGreaterThanOrEqual(totals[k - 1]!);
      expect(totals[7]!).toBeGreaterThan(totals[6]!);
      expect(totals[7]!).toBeGreaterThan(totals[0]!);
      const paces = own.map((l) => l.rounds.find((d) => d.shelf)?.shelf ?? 0);
      if (p.shelfEvery) {
        for (let k = 1; k < 8; k++) { expect(paces[k]!).toBeGreaterThan(0); expect(paces[k]!).toBeLessThanOrEqual(paces[k - 1]!); }
        expect(paces[7]!).toBeLessThan(paces[0]!);
        expect(Math.min(...paces)).toBeGreaterThanOrEqual(9);
      } else expect(paces.every((x) => x === 0)).toBe(true);
      // every idea of the plan turns up somewhere in the unit
      expect(own.some((l) => l.rounds.some((d) => d.same))).toBe(p.ideas.includes('again'));
      expect(own.some((l) => l.rounds.some((d) => d.count))).toBe(p.ideas.includes('count'));
    });
  });

  it('names a built level from what it holds, in both languages, with Romanian counts', () => {
    const l = levelById('u5-1')!;
    expect(l.title).toEqual({ ro: 'Culori și feluri · 16 lucruri', en: 'Colours and kinds · 16 things' });
    expect(levelById('u6-1')!.title.ro).toBe('Culori și feluri, pe raft · 16 lucruri');
    expect(levelById('u6-1')!.title.en).toBe('Colours and kinds, on the shelf · 16 things');
    for (const b of LEVELS.filter((x) => x.unit > 4)) {
      const n = levelThings(b);
      expect(b.title.ro, b.id).toContain(n % 100 >= 20 || n % 100 === 0 ? `${n} de lucruri` : `${n} lucruri`);
      expect(b.title.en, b.id).toContain(`${n} things`);
    }
    expect(levelById('u8-8')!.title.ro).toMatch(/și altele · \d+ de lucruri$/);
  });

  it('deals every round so that it can be sorted: 2 to 4 containers, at most 12 things, one home for each thing', () => {
    for (const l of LEVELS) {
      for (const seed of [1, 77, 4242]) {
        let rounds = 0;
        const s = play(l, seed, (st) => {
          rounds++;
          const where = `${l.id} seed ${seed} round ${st.round}`;
          expect(st.bins.length, where).toBeGreaterThanOrEqual(2);
          expect(st.bins.length, where).toBeLessThanOrEqual(4);
          expect(st.things.length, where).toBeLessThanOrEqual(12);
          expect(st.things.length, where).toBeGreaterThanOrEqual(4);
          expect(st.things.map((t) => t.slot).sort((a, b) => a - b), where).toEqual(st.things.map((_, i) => i));
          const others = st.bins.filter((b) => b.rule.other);
          expect(others.length, where).toBeLessThanOrEqual(1);
          if (others.length) expect(st.bins[st.bins.length - 1]!.rule.other, where).toBe(true);
          // signs that count ask, together, for exactly the things there are
          const counting = st.bins.filter((b) => b.rule.count > 0);
          if (counting.length) expect(counting.reduce((n, b) => n + b.rule.count, 0), where).toBe(st.things.length);
          for (const t of st.things) {
            expect(rightBin(st, t), where).toBeGreaterThanOrEqual(0);
            // a thing fits one sign only (two containers may carry the same sign where they count)
            const signs = new Set(st.bins.filter((b) => !b.rule.other && matches(t, b.rule)).map(signOf));
            expect(signs.size, where).toBeLessThanOrEqual(1);
            if (others.length) expect(accepts(st, t, others[0]!), where).toBe(signs.size === 0);
          }
          // every container gets something, and the basket gets its odd ones
          for (const b of st.bins) expect(st.things.some((t: Thing) => accepts(st, t, b)), where).toBe(true);
        });
        expect(rounds, l.id).toBe(l.rounds.length);
        expect(s.status, l.id).toBe('won');
      }
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot puts everything away with all three stars', (_id, def) => {
    const s = play(def);
    expect(s.status).toBe('won');
    expect(s.sorted).toBe(levelThings(def));
    expect(s.misses).toBe(0);
    expect(s.score).toBeGreaterThanOrEqual(cleanScore(def));
    expect(s.score).toBeGreaterThanOrEqual(parScore(def));
    expect(adventureStars(s)).toBe(3);
    const o = outcomeOf(s);
    expect(o).toMatchObject({ mode: 'adventure', levelId: def.id, won: true, stars: 3, xp: 25, foodEaten: s.sorted });
    // a level is a few minutes at most, even at the bot's unhurried pace
    expect(s.timeMs).toBeLessThan((def.unit <= 2 ? 150 : 420) * 1000);
  });

  it('gives three stars on other seeds too: a sample of every unit, three seeds each', () => {
    for (const l of LEVELS.filter((x) => x.index === 2 || x.index === 5 || x.index === 8)) {
      for (const seed of [3, 1001, 987654]) expect(adventureStars(play(l, seed)), `${l.id} seed ${seed}`).toBe(3);
    }
  });

  it('is the same run from the same seed, and another picture from another', () => {
    const def = levelById('u4-8')!;
    const a = play(def, 42);
    const b = play(def, 42);
    expect([a.score, a.step, a.rng, a.golden]).toEqual([b.score, b.step, b.rng, b.golden]);
    const looks = (seed: number) => { const s = createGame(configFromLevel(levelById('u1-5')!, seed)); return JSON.stringify([s.bins.map((x) => x.rule), s.things.map((t) => [t.hue, t.shape, t.slot])]); };
    expect(looks(1)).toBe(looks(1));
    expect(new Set([1, 2, 3, 4, 5].map(looks)).size).toBeGreaterThan(3);
  });

  it('asks a par a child can reach with a slip, and never more than a clean run gives', () => {
    for (const l of LEVELS) {
      expect(parScore(l) % 10).toBe(0);
      expect(parScore(l)).toBeLessThan(cleanScore(l));
      expect(parScore(l)).toBeGreaterThan(cleanScore(l) / 2);
    }
    expect(parScore(LEVELS[0]!)).toBe(300);
  });
});
