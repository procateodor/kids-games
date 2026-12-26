import { describe, expect, it } from 'vitest';
import { BRICKS_LEVEL_COUNT } from '../count';
import { botMove } from './bot';
import { ENDLESS, configForEndless, configFromLevel, parScore, wallWorth } from './config';
import { DANGER_ROW, GRID, createGame, lowestRow, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars } from './scoring';
import type { GameConfig, GameState } from './types';
import { isFeast, waveLayout } from './waves';

/** The bot at the paddle, for at most ten minutes. */
function play(cfg: GameConfig, maxMs = 600_000): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.timeMs < maxMs) { botMove(s); tick(s); }
  return s;
}

describe('the adventure', () => {
  it('has the number of walls the landing page counts', () => {
    expect(LEVELS).toHaveLength(BRICKS_LEVEL_COUNT);
  });

  it('is three units of eight, the last of each its boss', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
    }
  });

  it('has unique ids, found by id, with a title in both languages', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(0); expect(l.tip.en.length).toBeGreaterThan(0); }
    }
  });

  it('draws every wall ten signs wide, in known signs, well above the paddle', () => {
    for (const l of LEVELS) {
      for (const row of l.layout) expect(row, l.id).toMatch(/^[.a-fTS*WMLNCK]{10}$/);
      expect(l.top + l.layout.length, l.id).toBeLessThanOrEqual(DANGER_ROW - 5);
      expect(wallWorth(l.layout)).toBeGreaterThan(0);
      expect(parScore(l.layout) % 10).toBe(0);
    }
  });

  it('teaches one thing at a time: the first wall is plain blocks, stones wait for unit 2, sinking walls for unit 3', () => {
    expect(LEVELS[0]!.layout.join('')).toMatch(/^[.a-f]+$/);
    for (const l of LEVELS) {
      if (l.unit === 1) expect(l.layout.join(''), l.id).not.toContain('S');
      expect(!!l.sinkSec, l.id).toBe(l.unit === 3);
    }
  });

  it('tells of the kite where it first hangs, before the walls that come down ask for it', () => {
    const kite = LEVELS.filter((l) => l.layout.join('').includes('K'));
    expect(kite[0]!.unit).toBe(2);
    expect(kite[0]!.tip!.ro).toContain('zmeu');
    expect(kite.some((l) => l.unit === 3)).toBe(true);
  });

  it('ends each unit with a feast: its last wall hides the comet, which is first told of in unit 2', () => {
    const comet = LEVELS.filter((l) => l.layout.join('').includes('C'));
    expect(comet.map((l) => l.id)).toEqual(expect.arrayContaining(['u1-8', 'u2-8', 'u3-8']));
    expect(comet.find((l) => l.unit === 2)!.tip!.ro).toContain('cometă');
    // one in a wall, and never early: the first gifts are learnt one at a time
    for (const l of comet) expect(l.layout.join('').split('C'), l.id).toHaveLength(2);
    expect(comet.some((l) => l.unit === 1 && l.id !== 'u1-8')).toBe(false);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot brings it down with all three stars', (_id, def) => {
    const s = play(configFromLevel(def));
    expect(s.status).toBe('won');
    expect(s.left).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // a wall is a couple of minutes at most, never a slog
    expect(s.timeMs).toBeLessThan(180_000);
  });
});

describe('endless', () => {
  it('a wall that is a frame is closed at its foot as at its top', () => {
    let frames = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const rows = waveLayout({ rng: seed * 7919 }, 2 + (seed % 12));
      const inner = rows.slice(1, -1);
      if (rows[0]!.includes('.') || !inner.length || !inner.every((row) => /^[^.]\.{3}[^.]{2}\.{3}[^.]$/.test(row))) continue;
      frames++;
      expect(rows.at(-1)).not.toContain('.');
    }
    expect(frames).toBeGreaterThan(3);
  });

  it('builds walls that mirror, hold a gift and a golden block, and never shut a block in', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const wave of [1, 2, 3, 5, 8, 9, 14]) {
        const rows = waveLayout({ rng: seed * 7919 }, wave);
        expect(rows.length).toBeGreaterThanOrEqual(3);
        expect(rows.length).toBeLessThanOrEqual(8);
        for (const row of rows) {
          expect(row).toMatch(isFeast(wave) ? /^[.a-f*?C]{10}$/ : /^[.a-fTS*?]{10}$/);
          expect(row).toBe([...row].reverse().join(''));
        }
        const all = rows.join('');
        expect(all).toContain('?');
        expect(all).toContain('*');
        // no stone touches another, not even at a corner
        rows.forEach((row, r) => [...row].forEach((sign, c) => {
          if (sign !== 'S') return;
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            if ((dr || dc) && rows[r + dr]?.[c + dc] === 'S') throw new Error(`stones touch in wave ${wave}, seed ${seed}:\n${rows.join('\n')}`);
          }
        }));
      }
    }
  });

  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot plays three minutes, wall after wall, past the first star', (d) => {
    for (const seed of [1, 2, 3]) {
      const s = play(configForEndless(d, seed), 180_000);
      expect(s.status).toBe('playing');
      expect(s.wave).toBeGreaterThan(1);
      expect(s.score).toBeGreaterThanOrEqual(ENDLESS[d].starsAt![0]);
      expect(lowestRow(s)).toBeLessThan(GRID.rows);
    }
  });

  it('is the same run from the same seed', () => {
    const a = play(configForEndless('classic', 42), 60_000);
    const b = play(configForEndless('classic', 42), 60_000);
    expect([a.score, a.wave, a.broken, a.rng]).toEqual([b.score, b.wave, b.broken, b.rng]);
  });
});
