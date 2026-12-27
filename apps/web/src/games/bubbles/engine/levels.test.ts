import { describe, expect, it, vi } from 'vitest';
import { BUBBLES_LEVEL_COUNT } from '../count';
import { botMove } from './bot';
import { ENDLESS, colorsIn, configForEndless, configFromLevel } from './config';
import { COLS, LIMIT_ROW, NB, around, createGame, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars, endlessStars } from './scoring';
import type { GameConfig, GameState } from './types';

// whole runs are played here: they take a moment on a busy machine
vi.setConfig({ testTimeout: 120_000 });

/** The bot at the frog's side (careful, or clumsy as a small child), for at most ten minutes. */
function play(cfg: GameConfig, careful = true, maxMs = 600_000): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.timeMs < maxMs) { botMove(s, careful); tick(s); }
  return s;
}

describe('the adventure', () => {
  it('has the number of levels the landing page counts', () => {
    expect(LEVELS).toHaveLength(BUBBLES_LEVEL_COUNT);
  });

  it('is three units of eight, the last of each its boss', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((i) => `u${u.unit}-${i}`));
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
      expect(u.title.ro && u.title.en && u.about.ro && u.about.en).toBeTruthy();
    }
  });

  it('has unique ids, found by id, with a title in both languages and a tip wherever something is new', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    expect(levelById('nope')).toBeUndefined();
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(0); expect(l.tip.en.length).toBeGreaterThan(0); }
      if (l.unit === 1 || l.index === 1 || l.boss) expect(l.tip, l.id).toBeDefined();
    }
  });

  it('draws every cluster in known signs, ten to a long row and nine to a short one, hanging from the top and well above the frog', () => {
    for (const l of LEVELS) {
      l.layout.forEach((row, r) => expect(row, `${l.id} row ${r}`).toMatch(r % 2 ? /^ [.a-fRSBF]{9}$/ : /^[.a-fRSBF]{10}$/));
      expect(l.layout.length, l.id).toBeLessThanOrEqual(LIMIT_ROW - 3);
      // every bubble is joined to the top row
      const s = createGame(configFromLevel(l));
      const seen = new Set<number>();
      const todo: number[] = [];
      for (let c = 0; c < COLS; c++) if (s.grid[c]) { seen.add(c); todo.push(c); }
      while (todo.length) {
        const p = todo.pop()!;
        for (const q of NB.slice(0, around(0, p))) if (s.grid[q] && !seen.has(q)) { seen.add(q); todo.push(q); }
      }
      expect(seen.size, l.id).toBe(s.grid.filter(Boolean).length);
    }
  });

  it('teaches one thing at a time', () => {
    expect(LEVELS[0]!.layout.join('')).toMatch(/^[.a]*[.ab]*$/);
    expect(LEVELS.filter((l) => l.unit === 1).every((l) => colorsIn(l.layout) <= 3)).toBe(true);
    expect(Math.max(...LEVELS.filter((l) => l.unit === 2).map((l) => colorsIn(l.layout)))).toBe(5);
    expect(colorsIn(levelById('u3-1')!.layout)).toBe(6);
    for (const l of LEVELS) {
      // stones, rainbows and splashes wait for unit 2, a ceiling that comes down for unit 3; unit 1 shows the whole way
      if (l.unit === 1) {
        expect(l.layout.join(''), l.id).not.toMatch(/[RSB]/);
        expect(l.rainbowEvery ?? l.splashEvery ?? l.paintEvery, l.id).toBeUndefined();
        expect(l.preview, l.id).toBe('full');
      }
      if (l.unit < 3) expect(l.sinkEvery, l.id).toBeUndefined();
      if (l.unit === 3 && l.index > 1) expect(l.preview, l.id).toBe('short');
      if (l.goal.kind === 'flies') expect(l.layout.join('').split('F').length - 1, l.id).toBeGreaterThanOrEqual(l.goal.n);
    }
    // the paint bubble is met in unit 3, with a tip in the first level that has it
    expect(LEVELS.filter((l) => l.paintEvery).map((l) => l.id)).toEqual(['u3-6', 'u3-7', 'u3-8']);
    expect(levelById('u3-6')!.tip!.en).toContain('paint bubble');
    expect(LEVELS.filter((l) => l.sinkEvery).map((l) => l.id)).toEqual(['u3-3', 'u3-4', 'u3-5', 'u3-6', 'u3-7', 'u3-8']);
  });

  it('gives shots to spare, more than a bubble for each one hanging in unit 1', () => {
    for (const l of LEVELS) {
      const bubbles = l.layout.join('').replace(/[. ]/g, '').length;
      expect(l.spare, l.id).toBeLessThan(l.shots);
      expect(l.par % 50, l.id).toBe(0);
      if (l.unit === 1) expect(l.shots, l.id).toBeGreaterThanOrEqual(Math.min(bubbles, 22));
      if (l.goal.kind === 'score') expect(l.par, l.id).toBeGreaterThan(l.goal.n);
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot clears it with all three stars', (_id, def) => {
    const s = play(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBe(3);
    // and with other bubbles in hand it still wins
    expect(play(configFromLevel(def, 1)).status).toBe('won');
  });

  it.each([1, 2, 3] as const)('unit %i forgives a clumsy player: unit 1 is won every time, the others most times', (unit) => {
    // (seven runs of each: with three, one unlucky run more is a level „too hard”)
    const seeds = unit === 1 ? [undefined, 1, 2, 3] : [undefined, 1, 2, 3, 4, 5, 6];
    let won = 0;
    let runs = 0;
    for (const def of LEVELS.filter((l) => l.unit === unit)) {
      const wins = seeds.filter((seed) => play(configFromLevel(def, seed), false).status === 'won').length;
      if (unit === 1) expect(wins, def.id).toBe(seeds.length);
      else expect(wins, def.id).toBeGreaterThanOrEqual(5);
      won += wins; runs += seeds.length;
    }
    expect(won / runs).toBeGreaterThan(0.75);
  });

  describe('unit 2 opens no harder than a clumsy player can follow', () => {
    // (a run counted from another shot has other whims, on the same bubbles: the level a child meets)
    const FIRST = ['u2-1', 'u2-3', 'u2-4', 'u2-6'];
    const won = new Map<string, number>();
    it.each(FIRST)('%s, played twenty times', (id) => {
      let n = 0;
      for (let k = 0; k < 20; k++) {
        const s = createGame(configFromLevel(levelById(id)!));
        s.fired = k * 1000;
        while (s.status === 'playing') { botMove(s, false); tick(s); }
        if (s.status === 'won') n++;
      }
      won.set(id, n);
      expect(n).toBeGreaterThan(0);
    }, 30_000);
    it('four in five of them are won at the first try', () => {
      expect(won.size).toBe(FIRST.length);
      expect([...won.values()].reduce((a, b) => a + b, 0) / (FIRST.length * 20)).toBeGreaterThanOrEqual(0.8);
    });
  });

  it('plays the same level the same way every time', () => {
    const a = play(configFromLevel(levelById('u2-8')!));
    const b = play(configFromLevel(levelById('u2-8')!));
    expect([a.score, a.fired, a.step, a.maxCombo]).toEqual([b.score, b.fired, b.step, b.maxCombo]);
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot plays two minutes and passes every star', (difficulty) => {
    const s = play(configForEndless(difficulty, 7), true, 120_000);
    expect(s.status).toBe('playing');
    expect(endlessStars(s)).toBe(3);
    expect(s.clears).toBeGreaterThan(0);
  });

  it('calm: a clumsy player lasts two minutes and reaches the first star', () => {
    for (const seed of [1, 2]) {
      const s = play(configForEndless('calm', seed), false, 120_000);
      expect(s.status, `seed ${seed}`).toBe('playing');
      expect(endlessStars(s), `seed ${seed}`).toBeGreaterThanOrEqual(1);
    }
  });

  it('gets harder by difficulty: more colours and rows, fewer misses before a new row, higher star marks', () => {
    const order = [ENDLESS.calm, ENDLESS.classic, ENDLESS.turbo];
    for (let i = 1; i < order.length; i++) {
      expect(order[i]!.colors).toBeGreaterThan(order[i - 1]!.colors);
      expect(order[i]!.rows).toBeGreaterThan(order[i - 1]!.rows);
      expect(order[i]!.missLimit[0]).toBeLessThan(order[i - 1]!.missLimit[0]);
      expect(order[i]!.starsAt![0]).toBeGreaterThan(order[i - 1]!.starsAt![0]);
    }
    expect(ENDLESS.calm.preview).toBe('full');
  });

  it('gives the same run for the same seed and another for another', () => {
    const sig = (s: GameState) => [s.score, s.fired, s.step, s.clears, s.rowsIn, ...s.grid].join(',');
    const a = play(configForEndless('classic', 42), true, 30_000);
    expect(sig(play(configForEndless('classic', 42), true, 30_000))).toBe(sig(a));
    expect(sig(play(configForEndless('classic', 43), true, 30_000))).not.toBe(sig(a));
  });
});

describe('the bot', () => {
  it('waits while a shot flies and does nothing once the run is over', () => {
    const s = createGame(configFromLevel(levelById('u1-1')!));
    while (!s.shot.on) { botMove(s); tick(s); }
    const aim = s.aim;
    botMove(s);
    expect(s.aim).toBe(aim);
    expect(s.input.fire).toBe(false);
    const done = play(configFromLevel(levelById('u1-1')!));
    botMove(done);
    expect(done.input.fire).toBe(false);
  });

  it('swaps when the waiting bubble pops something and the one in hand does not', () => {
    const s = createGame({ ...configFromLevel(levelById('u1-1')!), layout: ['.aa....bb.'] });
    s.cur = 3; s.next = 1;
    let swapped = false;
    while (s.status === 'playing' && s.fired < 1) { botMove(s); for (const e of tick(s)) if (e.type === 'swap') swapped = true; }
    expect(swapped).toBe(true);
    while (s.shot.on) tick(s);
    expect(s.popped).toBe(3);
  });
});
