import { describe, expect, it, vi } from 'vitest';
import { HOWMANY_LEVEL_COUNT } from '../count';
import { botMove, seen } from './bot';
import { configFromLevel } from './config';
import { GIVE_MAX, JOIN_MAX, POOL_MAX, TAP_MAX } from './deal';
import { MAX_ENCORES, POINTS, createGame, current, tick } from './game';
import { LEVELS, RANGES, UNITS, UNIT_COUNT, levelById } from './levels';
import { adventureStars, outcomeOf } from './scoring';
import { KINDS, KIND_OF, THINGS, TINTS, type GameState, type Kind, type LevelDef, type Task } from './types';

// the bot plays all 64 levels here, most of them on several seeds: more than vitest's five seconds on a busy machine
vi.setConfig({ testTimeout: 120_000 });

/** The bot at the table, for at most half an hour of the game's own time. */
function play(def: LevelDef, seed?: number, careless = false): GameState {
  const s = createGame(configFromLevel(def, seed));
  while (s.status === 'playing' && s.timeMs < 1_800_000) { botMove(s, careless); tick(s); }
  return s;
}
const dealt = (def: LevelDef, seed: number): Task[] => createGame(configFromLevel(def, seed)).queue;
const SEEDS = [1, 77, 4242, 987654];

describe('the path', () => {
  it('asks something new at each step wherever the numbers allow it (D-207)', () => {
    const asked = (t: Task): string => JSON.stringify([t.form, t.n, t.groups.map((g) => g.n), t.groups.length ? [] : t.cards]);
    for (const def of LEVELS) {
      for (const seed of SEEDS) {
        const q = dealt(def, seed);
        for (let i = 1; i < q.length; i++) expect(q[i]!.n === q[i - 1]!.n && q[i]!.form === q[i - 1]!.form && def.hi > def.lo && q[i]!.kind !== 'compare', `${def.id} step ${i + 1}`).toBe(false);
        // a range of five numbers or more never needs the same question twice in a level of one form or more
        if (def.hi - def.lo >= 6) expect(new Set(q.map(asked)).size, def.id).toBe(q.length);
      }
    }
  });

  it('has the number of levels the landing page counts: eight units of eight, the last of each its party', () => {
    expect(LEVELS).toHaveLength(HOWMANY_LEVEL_COUNT);
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(UNITS).toHaveLength(UNIT_COUNT);
    expect(RANGES).toHaveLength(UNIT_COUNT);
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
      expect(l.title.ro.length, l.id).toBeGreaterThan(0);
      expect(l.title.en.length, l.id).toBeGreaterThan(0);
      // every level but the parties says what is its own
      if (!l.boss) { expect(l.tip?.ro, l.id).toBeTruthy(); expect(l.tip?.en, l.id).toBeTruthy(); }
      // a level that introduces a kind always says how
      if (l.intro) expect(l.tip, l.id).toBeDefined();
      expect(l.cards, l.id).toBeGreaterThanOrEqual(2);
      expect(l.cards, l.id).toBeLessThanOrEqual(4);
      expect(l.misses, l.id).toBeGreaterThanOrEqual(2);
      expect(l.slips, l.id).toBeGreaterThanOrEqual(1);
      // English names use English quotation marks and apostrophes, never the Romanian ones
      expect(l.title.en + (l.tip?.en ?? ''), l.id).not.toMatch(/[„”]\w/);
    }
  });

  it('keeps every level inside its unit\'s numbers: to 3, to 5, to 5, to 7, to 10, to 10, 10 to 15, to 20', () => {
    expect(RANGES).toEqual([[1, 3], [1, 5], [1, 5], [1, 7], [1, 10], [1, 10], [10, 15], [1, 20]]);
    for (const l of LEVELS) {
      const [lo, hi] = RANGES[l.unit - 1]!;
      expect(l.lo, l.id).toBeGreaterThanOrEqual(lo);
      expect(l.hi, l.id).toBeLessThanOrEqual(hi);
      expect(l.hi, l.id).toBeGreaterThan(l.lo);
    }
  });

  it('introduces the eight kinds one at a time, in order, each with a level of its own that shows how', () => {
    const firstOf = (k: Kind) => LEVELS.findIndex((l) => l.forms.some((f) => KIND_OF[f] === k));
    const firsts = KINDS.map(firstOf);
    expect(firsts.every((i) => i >= 0)).toBe(true);
    expect([...firsts].sort((a, b) => a - b)).toEqual(firsts);
    KINDS.forEach((k, i) => {
      const l = LEVELS[firsts[i]!]!;
      // the level a kind first appears in holds nothing else, names the kind as its own, and has a tip
      expect(l.intro, `${k} in ${l.id}`).toBe(k);
      expect(new Set(l.forms.map((f) => KIND_OF[f])), l.id).toEqual(new Set([k]));
      expect(l.tip, l.id).toBeDefined();
    });
    // where they begin: two kinds in the first unit, then one or two a unit; a sum is written with signs in the last unit only
    expect(KINDS.map((k) => LEVELS[firstOf(k)]!.unit)).toEqual([1, 1, 2, 3, 3, 4, 5, 6]);
    expect(LEVELS.filter((l) => l.forms.includes('sum')).every((l) => l.unit === 8)).toBe(true);
    expect(LEVELS.filter((l) => l.unit === 8).some((l) => l.forms.includes('sum'))).toBe(true);
    // unit 1 is tapping and choosing only, with numbers to three; the very first level: four groups of one or two
    for (const l of LEVELS.filter((x) => x.unit === 1)) expect(l.forms.every((f) => KIND_OF[f] === 'count' || f === 'howmany'), l.id).toBe(true);
    expect(LEVELS[0]).toMatchObject({ forms: ['count', 'count', 'count', 'count'], lo: 1, hi: 2, intro: 'count' });
  });

  it('grows unit by unit: the party is the longest of its unit, and nothing gets finer and then coarser again', () => {
    for (let n = 1; n <= UNIT_COUNT; n++) {
      const own = LEVELS.filter((l) => l.unit === n);
      for (const l of own.slice(0, 7)) expect(own[7]!.forms.length, l.id).toBeGreaterThan(l.forms.length);
      if (n < 5) continue;
      for (let k = 4; k < 8; k++) expect(own[k]!.cards, own[k]!.id).toBeGreaterThanOrEqual(own[k - 1]!.cards);
    }
    // no level is long: a small child's attention is short
    for (const l of LEVELS) { expect(l.forms.length, l.id).toBeGreaterThanOrEqual(4); expect(l.forms.length, l.id).toBeLessThanOrEqual(11); }
    for (const l of LEVELS.filter((x) => x.unit === 1)) expect(l.forms.length, l.id).toBeLessThanOrEqual(6);
  });

  it('gives no level the feel of the two before it: each but the parties brings an idea they do not have', () => {
    /** What a child notices of a level: what is asked, how the things lie, and the story the numbers tell. */
    const ideas = (l: LevelDef): string[] => {
      const all: string[] = [...new Set(l.forms)];
      all.push(`lay ${l.lay ?? (l.spread >= 2 && l.forms.some((f) => f !== 'moreNum' && f !== 'fewerNum') ? (l.spread === 3 ? 'sizes' : 'scatter') : l.spread === 1 ? 'dice' : 'line')}`);
      for (const k of ['day', 'run', 'chain', 'echo', 'twin', 'fine'] as const) if (l[k]) all.push(k);
      return all;
    };
    LEVELS.forEach((l, i) => {
      if (l.boss || i < 2) return;
      const known = new Set([...ideas(LEVELS[i - 1]!), ...ideas(LEVELS[i - 2]!)]);
      expect(ideas(l).filter((x) => !known.has(x)).length, `${l.id} ${l.title.ro}`).toBeGreaterThan(0);
    });
    // a story of the numbers comes back only after five other levels, and no two levels are the same one twice
    for (const k of ['day', 'run', 'chain', 'echo', 'twin'] as const) {
      const at = LEVELS.flatMap((l, i) => (l[k] ? [i] : []));
      for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!, `${k} in ${LEVELS[at[i]!]!.id}`).toBeGreaterThan(5);
    }
    expect(new Set(LEVELS.map((l) => JSON.stringify([ideas(l), l.lo, l.hi]))).size).toBe(LEVELS.length);
    for (const loc of ['ro', 'en'] as const) expect(new Set(LEVELS.map((l) => l.title[loc])).size, loc).toBe(LEVELS.length);
  });

  it('gives every built level a name of its own, short enough for a phone’s bar', () => {
    const built = LEVELS.filter((x) => x.unit > 4);
    for (const l of built) for (const loc of ['ro', 'en'] as const) expect(l.title[loc].length, `${l.id} ${l.title[loc]}`).toBeLessThanOrEqual(30);
    for (const loc of ['ro', 'en'] as const) expect(new Set(LEVELS.map((l) => l.title[loc])).size, loc).toBeGreaterThanOrEqual(LEVELS.length - 1);
    // and each but the party says something to a child who has come this far
    for (const l of built) expect(!!l.tip, l.id).toBe(!l.boss);
  });
});

describe('what is dealt', () => {
  it('can be answered from the picture, stays inside the unit\'s numbers, and never offers the same card twice', () => {
    for (const l of LEVELS) {
      const [lo, hi] = RANGES[l.unit - 1]!;
      for (const seed of SEEDS) {
        const queue = dealt(l, seed);
        expect(queue.map((t) => t.form), l.id).toEqual(l.forms);
        queue.forEach((t, i) => {
          const where = `${l.id} seed ${seed} task ${i} (${t.form})`;
          expect(t.kind, where).toBe(KIND_OF[t.form]);
          // the number the task is about is one of the level's own
          // (where the empty places are asked, that is how many the box holds)
          const own = t.form === 'empty' ? t.boxes * 10 - t.n : t.n;
          expect(own, where).toBeGreaterThanOrEqual(Math.min(l.lo, t.kind === 'join' ? 2 : l.lo));
          expect(own, where).toBeLessThanOrEqual(l.hi);
          expect(t.n, where).toBeGreaterThanOrEqual(lo);
          expect(t.n, where).toBeLessThanOrEqual(hi);
          // what the picture shows gives the answer
          expect(seen(t), where).toBe(t.answer);
          // the cards: 2 to 4, all different, the right one among them, all inside the unit's range
          if (t.cards.length) {
            expect(new Set(t.cards).size, where).toBe(t.cards.length);
            expect(t.cards.length, where).toBeGreaterThanOrEqual(2);
            expect(t.cards.length, where).toBeLessThanOrEqual(4);
            for (const c of t.cards) { expect(c, where).toBeGreaterThanOrEqual(lo); expect(c, where).toBeLessThanOrEqual(hi); }
            if (t.kind === 'compare') { expect(t.cards).toHaveLength(2); expect(t.cards[t.answer], where).toBe(t.n); }
            else { expect(t.cards, where).toContain(t.answer); expect(t.cards.length, where).toBeLessThanOrEqual(l.cards); }
          } else expect(['count', 'give', 'more', 'fewer', 'find', 'fill'], where).toContain(t.form);
          // no group to count is ever larger than the unit's top number, and none is empty (the spare things beside
          // the basket are not a number anyone is asked: there are always a few more of them than the card wants)
          for (const g of t.groups) {
            expect(g.n, where).toBeGreaterThanOrEqual(1);
            if (t.form !== 'give') expect(g.n, where).toBeLessThanOrEqual(hi);
            expect(g.tints, where).toHaveLength(g.n);
            expect(g.sizes, where).toHaveLength(g.n);
            expect(g.what, where).toBeLessThan(THINGS.length);
            for (const c of g.tints) expect(c, where).toBeLessThan(TINTS);
            if (g.lay === 'dice') expect(g.n, where).toBeLessThanOrEqual(6);
          }
          if (t.kind === 'count') expect(t.n, where).toBeLessThanOrEqual(TAP_MAX);
          if (t.form === 'give') {
            expect(t.n, where).toBeLessThanOrEqual(GIVE_MAX);
            // more lie about than are asked for, and never more than a hand can sort out
            expect(t.groups[0]!.n, where).toBeGreaterThan(t.n);
            expect(t.groups[0]!.n, where).toBeLessThanOrEqual(POOL_MAX);
          }
          if (t.kind === 'compare' && t.groups.length) {
            expect(t.groups[0]!.n, where).not.toBe(t.groups[1]!.n);
            if (!l.fine && l.hi - l.lo >= 2) expect(Math.abs(t.groups[0]!.n - t.groups[1]!.n), where).toBeGreaterThanOrEqual(2);
          }
          if (t.kind === 'next') {
            expect(t.row.length, where).toBeGreaterThanOrEqual(3);
            t.row.forEach((v, k) => { expect(v, where).toBe(t.row[0]! + k); expect(v, where).toBeGreaterThanOrEqual(lo); expect(v, where).toBeLessThanOrEqual(hi); });
            expect(t.hole, where).toBe(t.form === 'next' ? t.row.length - 1 : Math.min(t.hole, t.row.length - 2));
            // the cards never repeat a number the row already shows
            for (const c of t.cards) if (c !== t.answer) expect(t.row, where).not.toContain(c);
          } else expect(t.hole, where).toBe(-1);
          if (t.kind === 'frame') expect(t.boxes, where).toBe(l.hi > 10 ? 2 : 1);
          if (t.kind === 'join') {
            // two parts to ten, or a full ten and some more
            const [a, b] = [t.groups[0]!.n, t.groups[1]!.n];
            expect(a + b <= JOIN_MAX || a === JOIN_MAX, where).toBe(true);
            expect(t.groups[0]!.tints[0], where).not.toBe(t.groups[1]!.tints[0]);
          }
          // one task is shown how, in a level that introduces its kind, and only the first of that kind
          expect(t.guide, where).toBe(l.intro === t.kind && queue.findIndex((q) => q.kind === t.kind) === i);
          expect(t.easy, where).toBe(false);
        });
        // neither the number nor the thing comes twice running (a chain is the same flock from start to end)
        for (let i = 1; i < queue.length && !l.chain; i++) {
          expect(queue[i]!.what, `${l.id} seed ${seed}`).not.toBe(queue[i - 1]!.what);
        }
      }
    }
  });

  it('mixes sizes and colours only late, and then makes the fewer ones the large ones', () => {
    for (const l of LEVELS) {
      for (const t of dealt(l, 5)) {
        for (const g of t.groups) {
          const plain = new Set(g.sizes).size <= 1;
          if (l.spread < 3) expect(plain, l.id).toBe(true);
        }
      }
    }
    const big = levelById('u4-5')!;
    let trapped = 0;
    for (const seed of SEEDS) {
      for (const t of dealt(big, seed)) {
        if (t.form !== 'more' && t.form !== 'fewer') continue;
        const [a, b] = t.groups as [Task['groups'][number], Task['groups'][number]];
        const few = a.n < b.n ? a : b;
        const many = a.n < b.n ? b : a;
        expect(few.sizes.every((x) => x === 2)).toBe(true);
        expect(many.sizes.every((x) => x === 0)).toBe(true);
        trapped++;
      }
    }
    expect(trapped).toBeGreaterThan(0);
  });

  it('tells the level\'s own story of numbers: a day, a run, a chain, just as many, twins', () => {
    const story = (k: 'day' | 'run' | 'chain' | 'echo' | 'twin'): LevelDef[] => { const own = LEVELS.filter((l) => l[k]); expect(own.length, k).toBeGreaterThan(0); return own; };
    for (const seed of SEEDS) {
      for (const l of story('day')) for (const t of dealt(l, seed)) if (t.form !== 'empty') expect(t.n, l.id).toBe(l.day);
      for (const l of story('run')) {
        const n = dealt(l, seed).map((t) => t.n);
        if (l.from) expect(n[0], l.id).toBe(l.from);
        for (let i = 1; i < n.length; i++) expect(Math.abs(n[i]! - n[i - 1]!), `${l.id} ${n}`).toBe(1);
      }
      for (const l of story('chain')) {
        const q = dealt(l, seed);
        let left = l.from!;
        for (const t of q) {
          // each begins with what the one before left, the same things in the same colour
          expect(t.groups[0]!.n, l.id).toBe(left);
          expect([t.what, t.groups[0]!.tints[0]], l.id).toEqual([q[0]!.what, q[0]!.groups[0]!.tints[0]]);
          left = t.n;
        }
      }
      for (const l of story('echo')) dealt(l, seed).forEach((t, i, q) => {
        expect(!!t.echo, l.id).toBe(i % 2 === 1);
        if (t.echo) { expect(t.n, l.id).toBe(q[i - 1]!.n); expect(['give', 'fill']).toContain(t.form); }
      });
      for (const l of story('twin')) for (const t of dealt(l, seed)) if (t.kind === 'join') expect(t.groups[0]!.n, l.id).toBe(t.groups[1]!.n);
      for (const l of LEVELS.filter((x) => x.things)) for (const t of dealt(l, seed)) for (const g of t.groups) expect(l.things, l.id).toContain(g.what);
    }
  });

  it('keeps „just as many” right after the count it speaks of, whatever is brought back for practice', () => {
    for (const l of LEVELS.filter((x) => x.echo)) {
      const s = play(l, 5, true);
      expect(s.encores).toBeGreaterThan(0);
      s.queue.forEach((t, i) => { if (t.echo) { expect(s.queue[i - 1]!.n, `${l.id} ${i}`).toBe(t.n); expect(s.queue[i - 1]!.easy, `${l.id} ${i}`).toBe(false); } });
      expect(s.queue.some((t) => t.easy && t.echo)).toBe(false);
    }
  });

  it('is the same level from the same seed, and another round from another', () => {
    for (const id of ['u1-1', 'u3-8', 'u6-5', 'u8-8']) {
      const def = levelById(id)!;
      expect(dealt(def, 42)).toEqual(dealt(def, 42));
      expect(new Set([1, 2, 3, 4, 5, 6].map((seed) => JSON.stringify(dealt(def, seed)))).size, id).toBeGreaterThan(3);
      const a = play(def, 42);
      const b = play(def, 42);
      expect([a.score, a.step, a.rng, a.rev]).toEqual([b.score, b.step, b.rng, b.rev]);
      // a careless run is the same too: what is brought back comes from the seed and the tries
      const c = play(def, 42, true);
      const d = play(def, 42, true);
      expect([c.score, c.step, c.rng, JSON.stringify(c.queue)]).toEqual([d.score, d.step, d.rng, JSON.stringify(d.queue)]);
    }
  });
});

describe('the bot', () => {
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: finishes with all three stars', (_id, def) => {
    const s = play(def);
    expect(s.status).toBe('won');
    expect(s.misses).toBe(0);
    expect(s.done).toBe(def.forms.length);
    expect(s.firsts).toBe(def.forms.length);
    expect(s.queue).toHaveLength(def.forms.length);
    expect(s.score).toBe(def.forms.length * POINTS.first);
    expect(adventureStars(s)).toBe(3);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', levelId: def.id, won: true, stars: 3, xp: 25, foodEaten: def.forms.length, maxCombo: def.forms.length });
    // a level is a few minutes at most, even at the bot's unhurried pace
    expect(s.timeMs).toBeLessThan(180_000);
  });

  it('gives three stars on other seeds too: three levels of every unit, three seeds each', () => {
    for (const l of LEVELS.filter((x) => x.index === 2 || x.index === 5 || x.index === 8)) {
      for (const seed of [3, 1001, 987654]) expect(adventureStars(play(l, seed)), `${l.id} seed ${seed}`).toBe(3);
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: a careless player (first wrong, then right) still finishes, with one star', (_id, def) => {
    const s = play(def, undefined, true);
    expect(s.status).toBe('won');
    expect(s.done).toBe(def.forms.length);
    // every task that can go wrong went wrong once (tapping to count cannot)
    const risky = def.forms.filter((f) => f !== 'count').length;
    expect(s.misses).toBeGreaterThanOrEqual(risky);
    expect(s.encores).toBe(Math.min(MAX_ENCORES, risky));
    expect(s.queue).toHaveLength(def.forms.length + s.encores);
    // the level still ends in a win; what was lost is a star's worth of care, nothing else
    const o = outcomeOf(s);
    expect(o.won).toBe(true);
    expect(o.stars).toBeGreaterThanOrEqual(1);
    if (risky > def.misses) expect(o.stars).toBe(1);
    expect(o.xp).toBe(10 + 5 * o.stars);
    expect(o.score).toBeGreaterThan(0);
  });

  it('reads the answer off the picture for every form', () => {
    const forms = new Set<string>();
    for (const l of LEVELS) for (const t of dealt(l, 9)) { forms.add(t.form); expect(seen(t), `${l.id} ${t.form}`).toBe(t.answer); }
    expect(forms.size).toBe(Object.keys(KIND_OF).length);
    // a finished level leaves the bot nothing to do
    const s = play(levelById('u1-1')!);
    const rev = s.rev;
    botMove(s);
    expect(s.rev).toBe(rev);
    expect(current(s)).toBe(s.queue[s.queue.length - 1]);
  });
});
