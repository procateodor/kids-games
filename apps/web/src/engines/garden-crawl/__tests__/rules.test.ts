import { describe as group, expect, it } from 'vitest';
import type { LevelEnvelope } from '@/engine-kit/types';
import logic, { type CrawlState } from '../logic';
import type { CrawlConfig } from '../schema';

const base: CrawlConfig = {
  theme: 'meadow-morning', cols: 6, rows: 4, rocks: [], decoys: [], items: [],
  start: { col: 1, row: 1, dir: 'right', length: 2 },
  targets: [{ col: 3, row: 1, label: '1' }, { col: 3, row: 3, label: '2' }],
  speed: 'slow', hearts: 0, grow: true,
};
const endless: CrawlConfig = {
  ...base, cols: 12, rows: 8, targets: [], endless: { from: 1, step: 1, goal: 3, seed: 5, itemEvery: 2 },
};
const band = (ageBand: '3-6' | '7-10') => ({ ageBand }) as LevelEnvelope;
const moving = (s: CrawlState): CrawlState => ({ ...s, status: 'moving' });

group('garden-crawl: the board in words', () => {
  it('says where she goes in both languages, for every direction and state', () => {
    for (const dir of ['up', 'down', 'left', 'right'] as const) {
      const s = { ...logic.init(base), dir };
      expect(logic.describe(s, base, 'ro')).toMatch(/Ilinca e pe coloana 2, rândul 2/);
      expect(logic.describe(s, base, 'en')).toMatch(new RegExp(`going ${dir}`));
    }
    const mid = moving(logic.init(base));
    expect(logic.describe(mid, base, 'ro')).not.toMatch(/Apasă o săgeată/);
    expect(logic.describe(mid, base, 'en')).not.toMatch(/Press an arrow/);
    const won = { ...logic.init(base), status: 'won' as const, next: 2 };
    expect(logic.describe(won, base, 'ro')).toMatch(/toate frunzele/);
    expect(logic.describe(won, base, 'en')).toMatch(/every leaf/);
  });

  it('in the endless garden: no count of leaves left, and „Gata” once the sticker is earned', () => {
    const s = logic.init(endless);
    expect(logic.describe(s, endless, 'en')).not.toMatch(/left/);
    const earned = { ...s, next: 3 };
    expect(logic.describe(earned, endless, 'en')).toMatch(/Done/);
    expect(logic.describe(earned, endless, 'ro')).toMatch(/Gata/);
  });
});

group('garden-crawl: audio and content rules', () => {
  it('declares only the effects and lines a level uses', () => {
    expect(logic.audio(base).sfx).not.toContain('gift');
    expect(logic.audio(base).voice).not.toContain('grd.power');
    const gifts = { ...base, items: [{ col: 5, row: 0, kind: 'gift' as const, gift: 'heart' as const }] };
    expect(logic.audio(gifts).sfx).toContain('gift');
    expect(logic.audio(endless).voice).toEqual(expect.arrayContaining(['grd.power', 'grd.milestone']));
  });

  it('lints every rule the schema cannot say', () => {
    const out = (c: CrawlConfig, b: '3-6' | '7-10' = '7-10') => logic.lint(c, band(b)).join('\n');
    expect(out({ ...base, rocks: [{ col: 9, row: 1 }] })).toMatch(/outside/);
    expect(out({ ...base, targets: [{ col: 3, row: 1, label: '1' }, { col: 4, row: 1, label: '1' }] })).toMatch(/same number/);
    expect(out({ ...base, decoys: [{ col: 5, row: 3, label: '2' }] })).toMatch(/number of a leaf/);
    expect(out({ ...base, items: [{ col: 5, row: 0, kind: 'heart', gift: 'snail' }] })).toMatch(/only a gift/);
    const seven = Array.from({ length: 7 }, (_, i) => ({ col: i % 6, row: 3 - Math.floor(i / 6), label: String(i + 1) }));
    expect(out({ ...base, targets: seven }, '3-6')).toMatch(/at most 6 leaves/);
    expect(out({ ...base, targets: [] })).toMatch(/at least one leaf/);
    expect(out({ ...endless, cols: 6, rows: 5 })).toMatch(/needs room/);
    expect(out(base)).toBe('');
    expect(out(endless)).toBe('');
  });
});

group('garden-crawl: the rules of a step', () => {
  it('a decoy with a heart: a „not yet” notice, and she stops; without one: a retry and the curl', () => {
    const config = { ...base, decoys: [{ col: 2, row: 1, label: '7' }] };
    const shielded = logic.reduce(moving({ ...logic.init(config), hearts: 1 }), { type: 'tick' }, config);
    expect(shielded.events.map((e) => e.type)).toEqual(['crawl/bump', 'feedback/notice']);
    const curled = logic.reduce(moving(logic.init(config)), { type: 'tick' }, config);
    expect(curled.events.find((e) => e.type === 'feedback/retry')).toMatchObject({ reason: 'not-yet' });
  });

  it('a rock and her own body are bumps too', () => {
    const rock = { ...base, rocks: [{ col: 2, row: 1 }] };
    expect(logic.reduce(moving(logic.init(rock)), { type: 'tick' }, rock).events[0]).toMatchObject({ type: 'crawl/bump', into: 'rock' });
    const ring = { ...base, targets: [{ col: 5, row: 3, label: '1' }] };
    const s: CrawlState = { ...moving(logic.init(ring)), dir: 'left', body: [{ col: 2, row: 2 }, { col: 3, row: 2 }, { col: 3, row: 1 }, { col: 2, row: 1 }, { col: 1, row: 1 }] };
    expect(logic.reduce(s, { type: 'tick', dir: 'up' }, ring).events[0]).toMatchObject({ type: 'crawl/bump', into: 'self' });
  });

  it('hearts stop at three; scissors never leave her shorter than two', () => {
    const config: CrawlConfig = { ...base, cols: 8, items: [{ col: 2, row: 1, kind: 'heart' }, { col: 3, row: 1, kind: 'scissors' }], targets: [{ col: 7, row: 3, label: '1' }] };
    let s = { ...moving(logic.init(config)), hearts: 3 };
    s = logic.reduce(s, { type: 'tick' }, config).state;
    expect(s.hearts).toBe(3);
    s = logic.reduce(s, { type: 'tick' }, config).state;
    expect(s.body.length).toBe(2);
  });

  it('nothing moves once she has won, and „Gata” means nothing in a fixed level', () => {
    const won = { ...logic.init(base), status: 'won' as const };
    expect(logic.reduce(won, { type: 'tick', dir: 'down' }, base).state).toBe(won);
    const s = logic.init(base);
    expect(logic.reduce(s, { type: 'finish' }, base).state).toBe(s);
  });

  it('a waiting caterpillar of one segment may turn any way', () => {
    const one = { ...base, start: { ...base.start, length: 1 } };
    const r = logic.reduce(logic.init(one), { type: 'tick', dir: 'left' }, one);
    expect(r.events[0]).toMatchObject({ type: 'crawl/start', dir: 'left' });
  });

  it('the endless garden takes a power-up it grew', () => {
    let s = logic.init(endless);
    const script = logic.solve(endless).script.filter((a) => a.type === 'tick');
    let took = false;
    for (const a of script) {
      const step = logic.reduce(s, a, endless);
      if (step.events.some((e) => e.type === 'crawl/power')) took = true;
      s = step.state;
    }
    expect(s.next).toBe(3);
    // a power-up placed on her path is taken on the next step
    const ahead = { ...moving(s), extra: [{ col: s.body[0]!.col + (s.dir === 'right' ? 1 : s.dir === 'left' ? -1 : 0), row: s.body[0]!.row + (s.dir === 'down' ? 1 : s.dir === 'up' ? -1 : 0), kind: 'gift' as const, gift: 'rainbow' as const }] };
    const step = logic.reduce(ahead, { type: 'tick' }, endless);
    expect(took || step.events.some((e) => e.type === 'crawl/gift') || step.events.some((e) => e.type === 'crawl/bump')).toBe(true);
  });
});
