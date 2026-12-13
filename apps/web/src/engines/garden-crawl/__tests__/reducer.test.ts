import { describe as group, expect, it } from 'vitest';
import logic, { startBody, type CrawlAction, type CrawlState } from '../logic';
import type { CrawlConfig, Direction } from '../schema';
import type { LevelEnvelope } from '@/engine-kit/types';

const base: CrawlConfig = {
  theme: 'meadow-morning', cols: 6, rows: 4, rocks: [], decoys: [], items: [],
  start: { col: 1, row: 1, dir: 'right', length: 2 },
  targets: [{ col: 3, row: 1, label: '1' }, { col: 3, row: 3, label: '2' }],
  speed: 'slow', hearts: 0, grow: true,
};
const run = (config: CrawlConfig, actions: CrawlAction[], from = logic.init(config)) =>
  actions.reduce<{ s: CrawlState; types: string[] }>((acc, a) => {
    const step = logic.reduce(acc.s, a, config);
    return { s: step.state, types: [...acc.types, ...step.events.map((e) => e.type)] };
  }, { s: from, types: [] });
const tick = (dir?: Direction): CrawlAction => ({ type: 'tick', dir });

group('garden-crawl reducer', () => {
  it('starts with her body behind her head and waits for an arrow', () => {
    expect(startBody(base)).toEqual([{ col: 1, row: 1 }, { col: 0, row: 1 }]);
    const s = logic.init(base);
    expect(logic.reduce(s, tick(), base).events).toEqual([]);
    expect(logic.reduce(s, tick('left'), base).events).toEqual([]); // never straight back into her neck
  });

  it('crawls, eats the leaves in order, grows and wins', () => {
    const r = run(base, [tick('right'), tick(), tick('down'), tick()]);
    expect(r.types).toContain('crawl/eat');
    expect(r.s.status).toBe('won');
    expect(r.types.at(-1)).toBe('crawl/finish');
    expect(logic.evaluate(r.s, base).solved).toBe(true);
    expect(r.s.body.length).toBe(3); // she grows on the step after a leaf; the last leaf ends the level first
  });

  it('ignores a turn straight back while moving', () => {
    const r = run(base, [tick('right'), tick('left')]);
    expect(r.s.dir).toBe('right');
    expect(r.s.body[0]).toEqual({ col: 3, row: 1 });
  });

  it('a bump without a heart curls her back to the start and keeps the eaten leaves', () => {
    const r = run(base, [tick('right'), tick(), tick(), tick(), tick()]);
    expect(r.types).toContain('crawl/curl');
    expect(r.types).toContain('feedback/retry');
    expect(r.s.status).toBe('stopped');
    expect(r.s.next).toBe(1);
    expect(r.s.body[0]).toEqual({ col: 1, row: 1 });
  });

  it('a heart is a shield: the bump only stops her where she is', () => {
    const config = { ...base, hearts: 1 };
    const r = run(config, [tick('right'), tick(), tick(), tick(), tick()]);
    expect(r.types).not.toContain('crawl/curl');
    expect(r.s.hearts).toBe(0);
    expect(r.s.body[0]).toEqual({ col: 5, row: 1 });
  });

  it('a later leaf waits its turn like a decoy', () => {
    const config: CrawlConfig = { ...base, targets: [{ col: 1, row: 3, label: '1' }, { col: 3, row: 1, label: '2' }] };
    const r = run(config, [tick('right'), tick()]);
    expect(r.types).toContain('crawl/bump');
    expect(r.s.next).toBe(0);
  });

  it('power-ups: heart, snail, scissors and a gift with its fixed surprise', () => {
    const config: CrawlConfig = {
      ...base, cols: 8, start: { col: 0, row: 0, dir: 'right', length: 4 }, targets: [{ col: 7, row: 3, label: '1' }],
      items: [{ col: 4, row: 0, kind: 'heart' }, { col: 5, row: 0, kind: 'snail' }, { col: 6, row: 0, kind: 'scissors' }, { col: 7, row: 0, kind: 'gift', gift: 'rainbow' }],
      hearts: 0,
    };
    const r = run(config, [tick('right'), tick(), tick(), tick(), tick(), tick(), tick()]);
    expect(r.s.hearts).toBe(1);
    expect(r.s.slow).toBeGreaterThan(0);
    expect(r.s.body.length).toBe(2);
    expect(r.s.rainbow).toBeGreaterThan(0);
    expect(r.types).toContain('crawl/gift');
  });
});

group('garden-crawl solver and lint', () => {
  it('solves a level with a rock in the way, and the script replays to a win', () => {
    const config: CrawlConfig = { ...base, cols: 7, rows: 5, rocks: [{ col: 2, row: 1 }], targets: [{ col: 5, row: 1, label: '1' }, { col: 1, row: 4, label: '2' }] };
    const result = logic.solve(config);
    expect(result.solvable).toBe(true);
    expect(run(config, result.script).s.status).toBe('won');
  });

  it('reports an unreachable leaf', () => {
    const config: CrawlConfig = { ...base, rocks: [{ col: 4, row: 0 }, { col: 5, row: 1 }, { col: 4, row: 2 }], targets: [{ col: 5, row: 0, label: '1' }] };
    expect(logic.solve(config).solvable).toBe(false);
  });

  it('flags overlaps, a gift without a surprise and a brisk 3–6 level', () => {
    const config: CrawlConfig = { ...base, speed: 'brisk', rocks: [{ col: 3, row: 1 }], items: [{ col: 4, row: 2, kind: 'gift' }] };
    const out = logic.lint(config, { ageBand: '3-6' } as LevelEnvelope);
    expect(out.join('\n')).toMatch(/on top of/);
    expect(out.join('\n')).toMatch(/gift without/);
    expect(out.join('\n')).toMatch(/never brisk/);
  });

  it('describes the board in both languages', () => {
    const s = logic.init(base);
    expect(logic.describe(s, base, 'ro')).toMatch(/Următoarea frunză: 1/);
    expect(logic.describe(s, base, 'en')).toMatch(/Press an arrow/);
  });
});

const endless: CrawlConfig = {
  theme: 'meadow-noon', cols: 18, rows: 11, rocks: [{ col: 8, row: 5 }], decoys: [], items: [], targets: [],
  start: { col: 2, row: 5, dir: 'right', length: 3 }, speed: 'slow', hearts: 1, grow: true,
  endless: { from: 1, step: 1, goal: 10, seed: 1234, itemEvery: 4 },
};

group('garden-crawl endless garden', () => {
  it('grows one leaf at a time, the same for the same seed, on a free cell away from her head', () => {
    const a = logic.init(endless);
    const b = logic.init(endless);
    expect(a.leaf).toEqual(b.leaf);
    expect(a.leaf!.label).toBe('1');
    const head = a.body[0]!;
    expect(Math.abs(a.leaf!.col - head.col) + Math.abs(a.leaf!.row - head.row)).toBeGreaterThanOrEqual(3);
    expect(logic.init({ ...endless, endless: { ...endless.endless!, seed: 99 } }).leaf).not.toEqual(a.leaf);
  });

  it('counts on as far as she goes, celebrates every ten, grows power-ups, and never ends on its own', () => {
    const solved = logic.solve({ ...endless, endless: { ...endless.endless!, goal: 21 } });
    expect(solved.solvable).toBe(true);
    let s = logic.init(endless);
    const types: string[] = [];
    const labels: string[] = [];
    let items = 0;
    for (const a of solved.script.filter((x) => x.type === 'tick')) {
      const step = logic.reduce(s, a, endless);
      step.events.forEach((e) => { types.push(e.type); if (e.type === 'crawl/eat') labels.push(e.label); });
      s = step.state;
      items = Math.max(items, s.extra.length);
    }
    expect(labels.slice(0, 12)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    expect(types.filter((t) => t === 'crawl/milestone')).toHaveLength(2);
    expect(items).toBeGreaterThan(0);
    expect(s.status).not.toBe('won');
    expect(logic.evaluate(s, endless).solved).toBe(false);
  });

  it('„Gata!” ends it only once the sticker is earned', () => {
    const s = logic.init(endless);
    expect(logic.reduce(s, { type: 'finish' }, endless).events).toEqual([]);
    const later = { ...s, next: 10 };
    const done = logic.reduce(later, { type: 'finish' }, endless);
    expect(done.state.status).toBe('won');
    expect(logic.evaluate(done.state, endless).solved).toBe(true);
  });

  it('a bump without a heart shrinks her back to the start, and the counting carries on', () => {
    const s = { ...logic.init(endless), hearts: 0, next: 7, body: [{ col: 17, row: 0 }, { col: 16, row: 0 }, { col: 15, row: 0 }, { col: 14, row: 0 }], status: 'moving' as const };
    const r = logic.reduce(s, tick(), endless);
    expect(r.events.map((e) => e.type)).toContain('crawl/curl');
    expect(r.state.body).toHaveLength(3);
    expect(r.state.next).toBe(7);
  });

  it('counts in steps (in fives from five) and lints the board', () => {
    const fives = { ...endless, endless: { ...endless.endless!, from: 5, step: 5 } };
    expect(logic.init(fives).leaf!.label).toBe('5');
    expect(logic.lint({ ...endless, targets: [{ col: 1, row: 1, label: '1' }] }, { ageBand: '3-6' } as LevelEnvelope).join()).toMatch(/grows its own/);
    expect(logic.lint({ ...base, cols: 14 }, { ageBand: '3-6' } as LevelEnvelope).join()).toMatch(/at most 12/);
    expect(logic.solve(endless).script.at(-1)).toEqual({ type: 'finish' });
  });
});
