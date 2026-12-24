import { describe, expect, it } from 'vitest';
import { chances } from '../../kit/help';
import { rand } from '../../kit/rng';
import { HILLS_LEVEL_COUNT } from '../count';
import { botDrive } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { applyBoosts, createGame, lieAt, setPedal, steady as steadyCar, tick } from './game';
import { LEVELS, UNITS, levelById } from './levels';
import { adventureStars, secondStar } from './scoring';
import type { GameConfig, GameState } from './types';

/** A drive with `pedal` deciding each step, for at most `maxMs`. Also counts the steps the body touched the land. */
function driven(cfg: GameConfig, pedal: (s: GameState) => -1 | 0 | 1, maxMs = 10 * 60_000): GameState & { touched: number } {
  const s = createGame(cfg) as GameState & { touched: number };
  s.touched = 0;
  while (s.status === 'playing' && s.timeMs < maxMs) {
    setPedal(s, pedal(s));
    tick(s);
    if (s.hull) s.touched++;
  }
  return s;
}
/** A child who holds the gas from the start to the end and does nothing else. */
const gasOnly = () => 1 as const;

describe('the adventure', () => {
  it('has the number of drives the landing page counts', () => {
    expect(LEVELS).toHaveLength(HILLS_LEVEL_COUNT);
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

  it('grows: the hills are small in the first unit and never get smaller from one unit to the next', () => {
    const sizes = (u: number) => LEVELS.filter((l) => l.unit === u).map((l) => l.course.size);
    expect(Math.max(...sizes(1))).toBeLessThanOrEqual(1.1);
    expect(Math.min(...sizes(2))).toBeGreaterThanOrEqual(Math.max(...sizes(1)));
    expect(Math.min(...sizes(3))).toBeGreaterThanOrEqual(Math.max(...sizes(2)) - 0.1);
    for (const l of LEVELS) expect(l.course.size, l.id).toBeLessThanOrEqual(2);
  });

  it('starts gently: no ramps in the first three drives, and no mud or arrows in the whole first unit', () => {
    for (const l of LEVELS.filter((x) => x.unit === 1)) {
      if (l.index <= 3) expect(l.course.shapes).not.toContain('ramp');
      expect(l.course.mud ?? 0).toBe(0);
      expect(l.course.boost ?? 0).toBe(0);
    }
  });

  it('no drive can be finished with the gas held down from the start to the end: the nose comes up and the car goes over (D-154)', () => {
    for (const def of LEVELS) {
      const s = driven(configFromLevel(def), gasOnly);
      expect(s.status, def.id).toBe('lost');
      expect(s.cause, def.id).toBe('flip');
    }
  });

  it('easing off when the nose comes up, and letting go in the air, is enough for the hills and the forest; the mountain asks for the brake too', () => {
    const ease = (s: GameState) => (!(s.g0 || s.g1) ? 0 : s.a - lieAt(s.land, s.x) < -0.2 ? 0 : 1);
    const won = (unit: number) => LEVELS.filter((l) => l.unit === unit).filter((def) => driven(configFromLevel(def), ease, 4 * 60_000).status === 'won').length;
    expect(won(1)).toBe(8);
    expect(won(2)).toBeGreaterThanOrEqual(7);
    expect(won(3)).toBeLessThanOrEqual(6);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the autopilot finishes it with all three stars', (_id, def) => {
    const s = driven(configFromLevel(def), botDrive);
    expect(s.status).toBe('won');
    expect(s.hurt).toBe(0);
    // it never so much as touches the land with the car's body
    expect(s.touched).toBe(0);
    expect(adventureStars(s)).toBe(3);
    // the second star asks for points, with as much room in the first unit (a child may miss a third of them, D-205) and less later on, where nobody missed it. It never asks for a number
    // of acorns: they hang where the car passes, so everyone who finished had them, a star for nothing
    if (def.goal.kind === 'acorns' || def.goal.kind === 'flag') { expect(def.par.score).toBeGreaterThan(0); expect(s.score).toBeGreaterThanOrEqual(def.par.score * (def.unit === 1 ? 1.4 : 1.15)); }
    // where the goal is points or jumps, more points only say that the drive was longer: there it is for never turning over
    else expect(def.par.score).toBe(0);
    // nor the third for the autopilot's own pace: a child may take a third longer
    expect(s.timeMs).toBeLessThanOrEqual((def.par.seconds * 1000) / 1.33);
    // a drive is a minute or so, never a slog
    expect(s.timeMs).toBeLessThan(90_000);
    if (def.timeLimitSec) {
      expect(def.timeLimitSec).toBeGreaterThan(def.par.seconds);
      expect(s.timeMs).toBeLessThan(def.timeLimitSec * 1000 * 0.7);
    }
  }, 30_000);
});

/** A child who eases off when the nose comes up, turns the car to the land in the air, and goes no faster than `most`; the hands are `late` steps behind; `rests`: the share of the time the finger is off the gas, `every` so many steps anew. */
function steady(most: number, late: number, rests = 0, every = 60, dice = { rng: 7 }) {
  const held: (-1 | 0 | 1)[] = [];
  let idle = false;
  return (s: GameState): -1 | 0 | 1 => {
    if (rests && s.tick % every === 0) idle = rand(dice) < rests;
    const air = !s.g0 && !s.g1;
    const off = lieAt(s.land, s.x + (air ? s.vx * 0.4 : 0)) - s.a;
    const soon = off - s.w * 0.12;
    held.push(air ? (soon < -0.35 ? 1 : soon > 0.35 ? -1 : 0) : off > 0.6 ? -1 : off > 0.3 || s.vx > most || idle ? 0 : 1);
    return held.length > late ? held.shift()! : held[0]!;
  };
}

describe('what a child meets', () => {
  it('the second star can be missed: a drive that stops and goes loses its rows of acorns, and a steady one keeps it', () => {
    const roads = LEVELS.filter((l) => l.unit === 1 && l.goal.kind === 'flag' && !l.timeLimitSec);
    const hands = [() => steady(5, 5, 0.5, 45), () => steady(4, 5, 0.4), () => steady(4, 3, 0.5)];
    const without = hands.flatMap((hand) => roads.map((l) => driven(configFromLevel(l), hand(), 5 * 60_000)).filter((s) => s.status === 'won' && !secondStar(s)));
    expect(without.length).toBeGreaterThanOrEqual(4);
    for (const l of roads) expect(secondStar(driven(configFromLevel(l), steady(7, 5))), l.id).toBe(true);
  });

  it('help after losing over and over is help: a small child who tipped over on nearly every drive of the forest finishes most of them with all of it', () => {
    const drives = LEVELS.filter((l) => l.unit === 2);
    const wins = (help: number) => {
      let won = 0;
      for (const l of drives) for (let child = 1; child <= 5; child++) {
        // hands a fifth of a second late, off the gas a third of the time, and twice in ten seconds stuck on a pedal
        const dice = { rng: child * 7919 };
        const hand = steady(6, 11, 0.35, 45, dice);
        let stuck = 0;
        const small = (s: GameState): -1 | 0 | 1 => { const p = hand(s); if (stuck > 0) { stuck--; return s.pedal; } if (rand(dice) < 0.2 / 60) stuck = 30; return p; };
        const s = createGame(configFromLevel(l));
        applyBoosts(s, chances(1 + help));
        steadyCar(s, help);
        while (s.status === 'playing' && s.timeMs < 180_000) { setPedal(s, small(s)); tick(s); }
        if (s.status === 'won') won++;
      }
      return won / (drives.length * 5);
    };
    const [none, first, all] = [0, 1, 3].map(wins) as [number, number, number];
    expect(none).toBeLessThan(0.5);
    expect(first).toBeGreaterThanOrEqual(none);
    expect(all).toBeGreaterThanOrEqual(0.7);
  }, 60_000);

  it.each(['u2-3', 'u3-4'])('%s: a flight off a ramp counts as a jump, at a careful pace too', (id) => {
    const def = levelById(id)!;
    for (const most of [6, 7, 9]) {
      const cfg = configFromLevel(def);
      const s = driven(cfg, steady(most, 5), 3 * 60_000);
      expect(s.status, `at ${most}`).toBe('won');
      expect(s.timeMs, `at ${most}`).toBeLessThanOrEqual(def.par.seconds * 1000);
    }
  });
});

describe('endless', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: the hills grow, and never past what the car can climb', (d) => {
    expect(ENDLESS[d].grow).toBeGreaterThan(0);
    expect(ENDLESS[d].sizeMax).toBeGreaterThan(ENDLESS[d].course.size);
    expect(ENDLESS[d].sizeMax).toBeLessThanOrEqual(2);
  });

  it.each(['calm', 'classic', 'turbo'] as const)('%s: the autopilot drives three minutes without a shield and is past the first star after one', (d) => {
    for (const seed of [1, 2, 3]) {
      let atMinute = -1;
      const s = driven(configForEndless(d, seed), (g) => { if (atMinute < 0 && g.timeMs >= 60_000) atMinute = g.score; return botDrive(g); }, 180_000);
      expect(atMinute).toBeGreaterThanOrEqual(s.cfg.starsAt![0]);
      expect(s.status).toBe('playing');
      expect(s.hurt).toBe(0);
    }
  }, 60_000);

  it('classic and turbo end a drive that only holds the gas', () => {
    for (const d of ['classic', 'turbo'] as const) for (const seed of [1, 2, 3]) {
      const s = driven(configForEndless(d, seed), gasOnly, 6 * 60_000);
      expect(s.status, `${d} #${seed}`).toBe('lost');
    }
  }, 30_000);
});
