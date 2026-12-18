import { describe as group, expect, it } from 'vitest';
import type { LevelEnvelope } from '@/engine-kit/types';
import logic, { bugCell, bugFacing, burrowAt, type CrawlAction, type CrawlState } from '../logic';
import type { CrawlConfig, Direction } from '../schema';

/* The twists of D-120: ladybugs on patrol, burrows that join two holes, buds that open after a leaf. */
const base: CrawlConfig = {
  theme: 'meadow-morning', cols: 8, rows: 5, rocks: [], decoys: [], items: [],
  start: { col: 1, row: 2, dir: 'right', length: 2 },
  targets: [{ col: 6, row: 2, label: '1' }, { col: 6, row: 4, label: '2' }],
  speed: 'slow', hearts: 0, grow: false,
};
const tick = (dir?: Direction): CrawlAction => ({ type: 'tick', dir });
const run = (config: CrawlConfig, actions: CrawlAction[], from = logic.init(config)) =>
  actions.reduce<{ s: CrawlState; types: string[]; events: Array<{ type: string }> }>((acc, a) => {
    const step = logic.reduce(acc.s, a, config);
    return { s: step.state, types: [...acc.types, ...step.events.map((e) => e.type)], events: [...acc.events, ...step.events] };
  }, { s: from, types: [], events: [] });
const band = (ageBand: '3-6' | '7-10') => ({ ageBand }) as LevelEnvelope;

group('garden-crawl: ladybugs', () => {
  const there = { route: [{ col: 4, row: 0 }, { col: 4, row: 1 }, { col: 4, row: 2 }] };
  const round = { route: [{ col: 2, row: 0 }, { col: 3, row: 0 }, { col: 3, row: 1 }, { col: 2, row: 1 }], loop: true };

  it('walks there and back, or round a loop, and faces where she goes', () => {
    expect([0, 1, 2, 3, 4, 5].map((p) => bugCell(there, p).row)).toEqual([0, 1, 2, 1, 0, 1]);
    expect([0, 1, 2, 3, 4].map((p) => bugCell(round, p))).toEqual([...round.route, round.route[0]]);
    expect([0, 2].map((p) => bugFacing(there, p))).toEqual(['down', 'up']);
    expect([0, 1, 2, 3].map((p) => bugFacing(round, p))).toEqual(['right', 'down', 'left', 'up']);
  });

  it('takes one step for each of Ilinca’s, none while she waits or bumps', () => {
    const config = { ...base, bugs: [there] };
    const s = logic.init(config);
    expect(s.bugs).toEqual([0]);
    expect(logic.reduce(s, tick(), config).state.bugs).toEqual([0]);         // waiting: nothing moves
    const r = run(config, [tick('right'), tick()]);
    expect(r.s.bugs).toEqual([2]);
  });

  it('is a soft obstacle: a bump is a gentle retry with her own line, a heart turns it into a notice', () => {
    const config = { ...base, bugs: [{ route: [{ col: 2, row: 2 }, { col: 2, row: 3 }] }] };
    const curled = run(config, [tick('right')]);
    expect(curled.events.find((e) => e.type === 'crawl/bump')).toMatchObject({ into: 'bug', shielded: false });
    expect(curled.events.find((e) => e.type === 'feedback/retry')).toMatchObject({ reason: 'bug', voice: 'grd.bug' });
    const shielded = run({ ...config, hearts: 1 }, [tick('right')]);
    expect(shielded.events.find((e) => e.type === 'feedback/notice')).toMatchObject({ voice: 'grd.bug' });
    expect(shielded.s.bugs).toEqual([0]);
  });

  it('waits while Ilinca is on the cell she would walk onto', () => {
    // the ladybug walks down column 3 from row 0; Ilinca crosses (3,1) on row 1 just before the ladybug wants it
    const config: CrawlConfig = { ...base, start: { col: 2, row: 1, dir: 'right', length: 2 }, targets: [{ col: 7, row: 1, label: '1' }], bugs: [{ route: [{ col: 3, row: 0 }, { col: 3, row: 1 }, { col: 3, row: 2 }] }] };
    const phases = run(config, [tick('right')]).s.bugs;
    expect(phases).toEqual([0]);                                         // her head is on (3,1)
    expect(run(config, [tick('right'), tick()]).s.bugs).toEqual([0]);    // her tail still is
    expect(run(config, [tick('right'), tick(), tick()]).s.bugs).toEqual([1]);
  });

  it('the solver waits for a ladybug or goes round her, and the script replays to a win', () => {
    const config: CrawlConfig = { ...base, bugs: [{ route: [{ col: 4, row: 1 }, { col: 4, row: 2 }, { col: 4, row: 3 }] }] };
    const solved = logic.solve(config);
    expect(solved.solvable).toBe(true);
    expect(run(config, solved.script).s.status).toBe('won');
  });
});

group('garden-crawl: burrows', () => {
  const burrows = [{ a: { col: 3, row: 2 }, b: { col: 5, row: 4 } }];

  it('finds the other hole of a burrow', () => {
    const config = { ...base, burrows };
    expect(burrowAt(config, { col: 3, row: 2 })).toEqual({ index: 0, to: { col: 5, row: 4 } });
    expect(burrowAt(config, { col: 5, row: 4 })).toEqual({ index: 0, to: { col: 3, row: 2 } });
    expect(burrowAt(config, { col: 0, row: 0 })).toBeNull();
    expect(burrowAt(base, { col: 3, row: 2 })).toBeNull();
  });

  it('into one hole, out of the other, going on the same way; the body follows through', () => {
    const config: CrawlConfig = { ...base, burrows, targets: [{ col: 7, row: 4, label: '1' }] };
    const r = run(config, [tick('right'), tick()]);
    expect(r.events.find((e) => e.type === 'crawl/burrow')).toMatchObject({ from: { col: 3, row: 2 }, to: { col: 5, row: 4 } });
    expect(r.s.body).toEqual([{ col: 5, row: 4 }, { col: 2, row: 2 }]);
    const on = run(config, [tick()], r.s);
    expect(on.s.body).toEqual([{ col: 6, row: 4 }, { col: 5, row: 4 }]);
    expect(run(config, [tick()], on.s).s.status).toBe('won');
  });

  it('a hole whose other end is blocked is a bump, and so is a hole she is lying in', () => {
    const config: CrawlConfig = { ...base, burrows, targets: [{ col: 0, row: 0, label: '1' }] };
    // her own body on the far hole
    const s: CrawlState = { ...logic.init(config), status: 'moving', dir: 'right', body: [{ col: 2, row: 2 }, { col: 2, row: 3 }, { col: 3, row: 3 }, { col: 4, row: 3 }, { col: 4, row: 4 }, { col: 5, row: 4 }, { col: 6, row: 4 }] };
    expect(logic.reduce(s, tick(), config).events[0]).toMatchObject({ type: 'crawl/bump', into: 'self' });
    // her own body in the near hole
    const lying: CrawlState = { ...logic.init(config), status: 'moving', dir: 'down', body: [{ col: 3, row: 1 }, { col: 4, row: 1 }, { col: 4, row: 2 }, { col: 3, row: 2 }, { col: 2, row: 2 }] };
    expect(logic.reduce(lying, tick(), config).events[0]).toMatchObject({ type: 'crawl/bump', into: 'self' });
  });

  it('the solver uses a burrow when it is the shorter way', () => {
    const config: CrawlConfig = { ...base, cols: 12, rows: 6, start: { col: 1, row: 0, dir: 'right', length: 2 }, burrows: [{ a: { col: 3, row: 0 }, b: { col: 9, row: 5 } }], targets: [{ col: 11, row: 5, label: '1' }] };
    const solved = logic.solve(config);
    expect(solved.solvable).toBe(true);
    expect(solved.facts.steps).toBe(4);
    expect(run(config, solved.script).types).toContain('crawl/burrow');
  });

  it('the endless garden never grows a leaf on a hole, a bud or a ladybug’s path', () => {
    const config: CrawlConfig = {
      ...base, cols: 12, rows: 8, targets: [], endless: { from: 1, step: 1, goal: 3, seed: 9, itemEvery: 2 },
      burrows: [{ a: { col: 5, row: 5 }, b: { col: 9, row: 1 } }], buds: [{ col: 7, row: 7, after: 1 }], bugs: [{ route: [{ col: 10, row: 5 }, { col: 10, row: 6 }] }],
    };
    expect(logic.lint(config, band('7-10'))).toEqual([]);
    const solved = logic.solve(config);
    expect(solved.solvable).toBe(true);
    let s = logic.init(config);
    const kept = ['5,5', '9,1', '7,7', '10,5', '10,6'];
    for (const a of solved.script) {
      s = logic.reduce(s, a, config).state;
      if (s.leaf) expect(kept).not.toContain(`${s.leaf.col},${s.leaf.row}`);
      for (const it of s.extra) expect(kept).not.toContain(`${it.col},${it.row}`);
    }
  });
});

group('garden-crawl: buds', () => {
  const buds = [{ col: 6, row: 3, after: 1 }];

  it('a closed bud is a gentle bump with its own line; eating the leaf before it opens it', () => {
    const config: CrawlConfig = { ...base, buds, targets: [{ col: 6, row: 2, label: '1' }, { col: 6, row: 4, label: '2' }] };
    // before the first leaf: from (6,1) down into (6,2) is the leaf, so try the bud from the side instead
    const early: CrawlState = { ...logic.init(config), status: 'moving', dir: 'right', body: [{ col: 5, row: 3 }, { col: 4, row: 3 }] };
    const bumped = logic.reduce(early, tick(), config);
    expect(bumped.events.find((e) => e.type === 'feedback/retry')).toMatchObject({ reason: 'bud', voice: 'grd.bud' });
    const shielded = logic.reduce({ ...early, hearts: 1 }, tick(), config);
    expect(shielded.events.find((e) => e.type === 'feedback/notice')).toMatchObject({ reason: 'bud' });
    const r = run(config, [tick('right'), tick(), tick(), tick(), tick()]);
    expect(r.types).toContain('crawl/bloom');
    expect(r.types.indexOf('crawl/bloom')).toBeGreaterThan(r.types.indexOf('crawl/eat'));
    const on = run(config, [tick('down'), tick()], r.s);
    expect(on.s.status).toBe('won');
  });

  it('the solver eats the leaf before the bud first', () => {
    const config: CrawlConfig = {
      ...base, rocks: [{ col: 5, row: 0 }, { col: 5, row: 1 }, { col: 5, row: 3 }, { col: 5, row: 4 }], buds: [{ col: 5, row: 2, after: 1 }],
      targets: [{ col: 3, row: 0, label: '1' }, { col: 7, row: 2, label: '2' }],
    };
    const solved = logic.solve(config);
    expect(solved.solvable).toBe(true);
    expect(run(config, solved.script).s.status).toBe('won');
    // with the bud waiting for the second leaf, the far side cannot be reached
    expect(logic.solve({ ...config, buds: [{ col: 5, row: 2, after: 2 }] }).solvable).toBe(false);
  });
});

group('garden-crawl: the twists in words, sounds and rules', () => {
  const config: CrawlConfig = {
    ...base, bugs: [{ route: [{ col: 4, row: 0 }, { col: 4, row: 1 }] }], burrows: [{ a: { col: 2, row: 4 }, b: { col: 7, row: 0 } }],
    buds: [{ col: 3, row: 3, after: 1 }],
  };

  it('describes ladybugs, closed buds and burrows in both languages', () => {
    const s = logic.init(config);
    expect(logic.describe(s, config, 'en')).toMatch(/A ladybug is in column 5, row 1\..*closed flower in column 4, row 4 opens after leaf 1\..*burrow joins column 3, row 5 and column 8, row 1/);
    expect(logic.describe(s, config, 'ro')).toMatch(/O buburuză e pe coloana 5, rândul 1\..*floare închisă, pe coloana 4, rândul 4, se deschide după frunza 1\..*vizuină leagă coloana 3, rândul 5 de coloana 8, rândul 1/);
    expect(logic.describe({ ...s, next: 1 }, config, 'en')).not.toMatch(/closed flower/);
    const endless: CrawlConfig = { ...config, cols: 12, rows: 8, targets: [], endless: { from: 10, step: 10, goal: 5, seed: 3, itemEvery: 3 }, buds: [{ col: 3, row: 3, after: 2 }] };
    expect(logic.describe(logic.init(endless), endless, 'en')).toMatch(/opens after leaf 20/);
  });

  it('declares the lines its twists speak', () => {
    expect(logic.audio(config).voice).toEqual(expect.arrayContaining(['grd.bug', 'grd.bud', 'grd.bloom', 'grd.burrow']));
    expect(logic.audio(base).voice).not.toEqual(expect.arrayContaining(['grd.bug']));
    expect(logic.anchorPattern.test('bug:0') && logic.anchorPattern.test('burrow:1') && logic.anchorPattern.test('bud:0')).toBe(true);
  });

  it('lints paths that jump, twists on top of things, and buds that open too late', () => {
    const out = (c: CrawlConfig) => logic.lint(c, band('7-10')).join('\n');
    expect(out(config)).toBe('');
    expect(out({ ...config, bugs: [{ route: [{ col: 4, row: 0 }, { col: 4, row: 2 }] }] })).toMatch(/not neighbours/);
    expect(out({ ...config, bugs: [{ route: [{ col: 4, row: 0 }, { col: 4, row: 1 }, { col: 5, row: 1 }], loop: true }] })).toMatch(/not neighbours/);
    expect(out({ ...config, bugs: [{ route: [{ col: 4, row: 0 }, { col: 4, row: 1 }, { col: 5, row: 1 }, { col: 5, row: 0 }], loop: true }] })).toBe('');
    expect(out({ ...config, burrows: [{ a: { col: 6, row: 2 }, b: { col: 7, row: 0 } }] })).toMatch(/on top of leaf 1/);
    expect(out({ ...config, buds: [{ col: 1, row: 2, after: 1 }] })).toMatch(/on top of Ilinca/);
    expect(out({ ...config, buds: [{ col: 3, row: 3, after: 2 }] })).toMatch(/too late/);
  });
});

group('garden-crawl: the endless garden’s record', () => {
  it('keeps how many leaves she ate in the endless garden, nothing in a fixed level', () => {
    const endless: CrawlConfig = { ...base, cols: 12, rows: 8, targets: [], endless: { from: 2, step: 2, goal: 5, seed: 4, itemEvery: 3 } };
    expect(logic.record!({ ...logic.init(endless), next: 7 }, endless)).toBe(7);
    expect(logic.record!(logic.init(base), base)).toBeUndefined();
  });
});
