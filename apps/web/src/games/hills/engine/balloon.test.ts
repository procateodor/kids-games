import { describe, expect, it } from 'vitest';
import { rand, randInt } from '../../kit/rng';
import { botDrive } from './bot';
import { configForEndless, configFromLevel } from './config';
import { BALLOON, CATCH, LANDED, POWER_MS, RAINBOW, RIDE, createGame, groundAt, setPedal, softGround, tick, upsideDown } from './game';
import { LEVELS } from './levels';
import type { GameState, HillsEvent } from './types';

const DIFFS = ['calm', 'classic', 'turbo'] as const;
const go = (s: GameState): HillsEvent[] => { setPedal(s, botDrive(s)); return tick(s); };
/** A drive some seconds old with balloons right at the car. */
function lifted(d: (typeof DIFFS)[number], seed: number, after = 6000): GameState {
  const s = createGame(configForEndless(d, seed));
  while (s.timeMs < after && s.status === 'playing') go(s);
  s.items.push({ id: 9999, kind: 'power', power: 'balloon', x: s.x, y: s.y, bornMs: 0 });
  go(s);
  return s;
}
const height = (s: GameState) => softGround(s.land, s.x) - RIDE - s.y;

describe('the balloons (D-253)', () => {
  // (a test for each pace: the bot's sixty drives up to the balloons, in one, ran out of its time on a busy machine)
  it.each(DIFFS)('carry the car level over any land at the pace %s, whatever the pedals do, and set it down on its wheels', (d) => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = lifted(d, seed);
      const dice = { rng: seed * 131 };
      const from = s.x;
      while (s.power.balloon) {
        if (s.tick % 25 === 0) setPedal(s, (randInt(dice, 3) - 1) as -1 | 0 | 1);
        tick(s);
        expect(s.status, `${d} ${seed}`).toBe('playing');
        if (s.power.balloon - s.timeMs < POWER_MS.balloon - 1500) {
          expect(Math.abs(Math.sin(s.a)), `${d} ${seed}`).toBeLessThan(0.45);
          expect(s.roof).toBe(false);
        }
      }
      expect(s.x - from).toBeGreaterThan(BALLOON.pace * 6);
      expect(groundAt(s.land, s.x) - s.y).toBeLessThan(2.4);
      // whatever is held as it lands, nothing is lost for a while
      for (let i = 0; i < 80; i++) { if (rand(dice) < 0.05) setPedal(s, 1); tick(s); }
      expect(s.status).toBe('playing');
    }
  });

  it('gas is up and brake is down, and a car on its back is turned over by them', () => {
    const at: Record<string, number> = {};
    for (const pedal of [1, 0, -1] as const) {
      const s = lifted('calm', 3);
      for (let i = 0; i < 200; i++) { setPedal(s, pedal); tick(s); }
      at[pedal] = height(s);
    }
    expect(at[1]! - at[0]!).toBeGreaterThan(0.7);
    expect(at[0]! - at[-1]!).toBeGreaterThan(0.7);
    expect(at[-1]!).toBeGreaterThan(0.2);
    const s = lifted('calm', 3);
    s.a = Math.PI;
    expect(upsideDown(s)).toBe(true);
    for (let i = 0; i < 90; i++) tick(s);
    expect(upsideDown(s)).toBe(false);
  });

  it('have acorns in the air in reach of the pedals, most of them gathered by one who goes after them', () => {
    let hung = 0; let got = 0;
    for (const d of DIFFS) for (let seed = 1; seed <= 8; seed++) {
      const s = lifted(d, seed);
      const sky = new Set<number>();
      while (s.power.balloon) {
        // (what lies on a cloud is not the balloons' own: that waits for a leap of two turns)
        for (const it of s.items) if (it.kind === 'acorn' && it.high !== 2 && softGround(s.land, it.x) - it.y > RIDE + 0.8 && it.x > s.x + 5) {
          if (!sky.has(it.id)) { sky.add(it.id); const h = softGround(s.land, it.x) - RIDE - it.y; expect(Math.abs(h - BALLOON.up)).toBeLessThan(BALLOON.reach + 0.4); }
        }
        const had = new Set(s.items.map((it) => it.id));
        go(s);
        const has = new Set(s.items.map((it) => it.id));
        for (const id of had) if (!has.has(id) && sky.has(id)) got++;
      }
      hung += sky.size;
      expect(s.sky).toBeNull();
    }
    expect(got / hung).toBeGreaterThan(0.7);
  });

  it('keep a shield whole while they fly, and set the car down firm on its wheels with nothing to lose for a moment', () => {
    const s = createGame(configForEndless('classic', 4));
    while (s.timeMs < 5000) go(s);
    s.power.shield = s.timeMs + 5000; s.powerFrom.shield = s.timeMs;
    s.items.push({ id: 9999, kind: 'power', power: 'balloon', x: s.x, y: s.y, bornMs: 0 });
    go(s);
    const left = s.power.shield - s.timeMs;
    while (s.power.balloon) { s.items = s.items.filter((it) => it.power !== 'shield'); go(s); }
    expect(s.power.shield - s.timeMs).toBeGreaterThan(left - 60);
    // on its roof as the balloons let go: not lost before the mercy is over
    const down = s.timeMs;
    s.power.shield = 0; s.spare = 0;
    while (s.status === 'playing' && s.timeMs < down + 8000) { s.a = Math.PI; s.w = 0; s.y = groundAt(s.land, s.x) - 0.6; s.vx = s.vy = 0; tick(s); }
    expect(s.status).toBe('lost');
    expect(s.timeMs - down).toBeGreaterThanOrEqual(LANDED.safe - 40);
  });

  it('after them a heavy foot on the gas does not tip the car over for as long as it is steadied', () => {
    // the same car on the same land, with the gas held: how far its nose comes up in the time it is steadied
    const nose = (steadied: boolean) => {
      let most = 0;
      for (let seed = 1; seed <= 8; seed++) {
        const s = lifted('turbo', seed);
        while (s.power.balloon) go(s);
        if (!steadied) s.steadyUntilMs = 0;
        for (let i = 0; i < 200; i++) { setPedal(s, 1); tick(s); most += Math.max(0, -Math.sin(s.a)); }
      }
      return most;
    };
    expect(nose(true)).toBeLessThan(nose(false) * 0.95);
  });

  it('let the driver reach further for the acorns in the air than on the land', () => {
    const taken = (balloon: boolean) => {
      const s = createGame(configForEndless('calm', 3));
      while (s.timeMs < 5000) go(s);
      if (balloon) { s.power.balloon = s.timeMs + 5000; s.powerFrom.balloon = s.timeMs; }
      s.power.magnet = 0;
      s.items = [{ id: 9998, kind: 'acorn', x: s.x, y: s.y - CATCH - 0.3, bornMs: 0 }];
      return tick(s).some((e) => e.type === 'acorn');
    };
    expect([taken(false), taken(true)]).toEqual([false, true]);
  });

  it('are taught by the first drive that has them', () => {
    const first = LEVELS.find((l) => l.powerUps?.includes('balloon'))!;
    expect(first.powerUps).toEqual(['balloon']);
    expect(first.tip!.ro).toContain('Baloanele');
    const s = createGame(configFromLevel(first));
    while (!s.powerUpsUsed && s.status === 'playing') go(s);
    expect(s.power.balloon).toBeGreaterThan(s.timeMs);
  });
});

describe('the rainbow hill (D-253)', () => {
  it('stands in every long run, in one smooth arch any car gets up from standing still, and is told of once', () => {
    for (const d of DIFFS) {
      const s = createGame(configForEndless(d, 5));
      let told = 0; let seen = 0; let last = 0;
      while (s.x < 520 && s.timeMs < 200_000) {
        s.power.shield = 1e9;
        for (const e of go(s)) if (e.type === 'rainbow') told++;
        const r = s.rainbow;
        if (!r || r.x0 === last || r.x0 < s.land.x0) continue;
        last = r.x0;
        seen++;
        let top = Infinity;
        for (let x = r.x0; x < r.x1; x += 0.25) {
          expect(Math.abs(groundAt(s.land, x + 0.25) - groundAt(s.land, x)) / 0.25).toBeLessThan(0.4);
          top = Math.min(top, groundAt(s.land, x));
        }
        expect(groundAt(s.land, r.x0) - top).toBeCloseTo(RAINBOW.tall, 1);
        expect(s.items.filter((it) => it.x > r.x0 && it.x < r.x1).length).toBeGreaterThanOrEqual(RAINBOW.acorns);
      }
      expect(seen, d).toBeGreaterThanOrEqual(2);
      expect(told, d).toBeGreaterThanOrEqual(seen - 1);
      expect(told).toBeLessThanOrEqual(seen);
    }
    for (const l of LEVELS) expect(createGame(configFromLevel(l)).rainbow).toBeNull();
  });
});
