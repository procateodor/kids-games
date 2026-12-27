import { describe, expect, it } from 'vitest';
import { rand, type HasRng } from '../../kit/rng';
import { BLOCKS_LEVEL_COUNT } from '../count';
import { botMove, botPlan, type Move } from './bot';
import { ENDLESS, configForEndless, configFromLevel, readPlot } from './config';
import { advance, createGame, place } from './game';
import { LEVELS, UNITS, levelById, weedsOf } from './levels';
import { N, bits, fits, wouldPick } from './plot';
import { adventureStars, endlessStars } from './scoring';
import { shapeAt } from './shapes';
import { SUN, WEED, type GameConfig, type GameState } from './types';

/** A run played by `choose` one patch at a time, for at most `cap` patches. */
function play(cfg: GameConfig, choose: (s: GameState) => Move | null, cap = 400): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.placed < cap) {
    const m = choose(s);
    if (!m) break;
    place(s, m.slot, m.x, m.y);
  }
  return s;
}

/** The bot, planting the tray by its plan for the whole tray (as `?bot=1` does one patch at a time). */
const bot = (cfg: GameConfig, cap = 400): GameState => {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.placed < cap) {
    const plan = botPlan(s);
    if (!plan.length) break;
    for (const m of plan) { if (s.status !== 'playing') break; place(s, m.slot, m.x, m.y); }
  }
  return s;
};

/** A gardener who does not think: the first patch of the tray, at the first place it fits, reading the plot from the top left. */
function firstFit(s: GameState): Move | null {
  for (let slot = 0; slot < s.tray.length; slot++) {
    const p = s.tray[slot];
    if (!p) continue;
    const shape = shapeAt(p.shape);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(s.rows, shape, x, y)) return { slot, x, y };
  }
  return null;
}

/** A gardener who presses at random: any patch, anywhere it fits. */
const atRandom = (r: HasRng) => (s: GameState): Move | null => {
  const all: Move[] = [];
  for (let slot = 0; slot < s.tray.length; slot++) {
    const p = s.tray[slot];
    if (!p) continue;
    const shape = shapeAt(p.shape);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(s.rows, shape, x, y)) all.push({ slot, x, y });
  }
  return all.length ? all[Math.floor(rand(r) * all.length)]! : null;
};

/**
 * A child who looks at one patch at a time: the place that completes a bed or lies snug against what is there (weeds'
 * rows and columns a little dearer), by a wavering eye, and one time in seven anywhere at all.
 */
const oneAtATime = (r: HasRng) => (s: GameState): Move | null => {
  if (rand(r) < 0.15) return atRandom(r)(s);
  let best: Move | null = null;
  let most = -Infinity;
  for (let slot = 0; slot < s.tray.length; slot++) {
    const p = s.tray[slot];
    if (!p) continue;
    const shape = shapeAt(p.shape);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!fits(s.rows, shape, x, y)) continue;
      let v = shape.size * 1.5 + bits(wouldPick(s.rows, shape, x, y)) * 30 + rand(r) * 6;
      // (the watering can goes where the most stands, weeds first)
      if (shape.family === 'can') { v = rand(r) * 6; for (const [cx, cy] of shape.cells) v += s.cells[(y + cy) * N + x + cx] === WEED ? 12 : s.rows[y + cy]! & (1 << (x + cx)) ? 3 : 0; }
      else for (const [cx, cy] of shape.cells) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + cx + dx;
          const ny = y + cy + dy;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N || s.rows[ny]! & (1 << nx)) v++;
        }
        for (let i = 0; i < N; i++) v += 2 * (Number(s.cells[(y + cy) * N + i] === WEED) + Number(s.cells[i * N + x + cx] === WEED));
      }
      if (v > most) { most = v; best = { slot, x, y }; }
    }
  }
  return best;
};

/** The seeds the bot is tried on besides each level's own (the one a child always plays). */
const SEEDS = [1, 2, 4, 5] as const;

describe('the adventure', () => {
  it('has the number of plots the landing page counts', () => {
    expect(LEVELS).toHaveLength(BLOCKS_LEVEL_COUNT);
  });

  it('is three units of eight, the last of each its boss', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
    }
  });

  it('has unique ids, found by id, with a title in both languages, and a tip where a unit starts', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(0); expect(l.tip.en.length).toBeGreaterThan(0); }
      if (l.index === 1) expect(l.tip, l.id).toBeDefined();
    }
  });

  it('each unit brings its idea: beds with small patches, then weeds and counted patches, then large patches and scores', () => {
    const of = (u: number) => LEVELS.filter((l) => l.unit === u);
    for (const l of of(1)) { expect(l.goal.kind).toBe('beds'); expect(l.mix.big ?? 0).toBe(0); expect(weedsOf(l)).toBe(0); }
    for (const l of of(2)) { expect(l.goal.kind).toBe('weeds'); expect(l.mix.big ?? 0).toBe(0); }
    expect(of(2).filter((l) => l.budget).length).toBeGreaterThanOrEqual(6);
    for (const l of of(3)) expect(l.mix.big ?? 0, l.id).toBeGreaterThan(0);
    expect(of(3).some((l) => l.goal.kind === 'score')).toBe(true);
  });

  it('every plot is eight by eight, and weeds stand only where the goal is to pull them out', () => {
    for (const l of LEVELS) {
      if (!l.plot) continue;
      expect(l.plot, l.id).toHaveLength(N);
      for (const line of l.plot) expect(line, l.id).toMatch(/^[.#s1-7]{8}$/);
      if (weedsOf(l)) expect(l.goal.kind, l.id).toBe('weeds');
      // and no bed starts full
      const cells = readPlot(l.plot);
      for (let y = 0; y < N; y++) expect(cells.slice(y * N, y * N + N).every((c) => c !== 0), `${l.id} row ${y}`).toBe(false);
    }
  });

  it('no plot is won by doing nothing', () => {
    for (const def of LEVELS) {
      const s = createGame(configFromLevel(def));
      for (let i = 0; i < 60 * 60 * 5; i++) advance(s);
      expect(s.status, def.id).toBe('playing');
      expect(adventureStars(s)).toBe(0);
    }
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: the bot finishes it with all three stars, on its own seed and on others', (_id, def) => {
    for (const seed of [undefined, ...SEEDS]) {
      const s = bot(configFromLevel(def, seed));
      expect(s.status, `seed ${seed}`).toBe('won');
      expect(adventureStars(s), `seed ${seed}: ${s.placed} patches, ${s.score} points, chain ${s.maxChain}`).toBe(3);
    }
    // the second star leaves a child room: playing only to finish, the bot needs at most about seven tenths of the
    // par's patches on the level's own seed (the pars were set from its median over many seeds, D-164)
    const quick = bot({ ...configFromLevel(def), par: def.par.chain !== undefined ? { ...def.par, chain: 0 } : { ...def.par, score: 0 } });
    expect(quick.status).toBe('won');
    expect(quick.placed, 'patches').toBeLessThanOrEqual(Math.ceil(def.par.patches * 0.75));
  });

  it('planting every patch at the first place it fits three-stars few plots, and wins no boss', () => {
    const threeStars: string[] = [];
    for (const def of LEVELS) {
      const s = play(configFromLevel(def), firstFit);
      if (adventureStars(s) === 3) threeStars.push(def.id);
      if (def.boss) expect(s.status, def.id).toBe('lost');
    }
    expect(threeStars.length, threeStars.join(' ')).toBeLessThanOrEqual(5);
  });

  it('planting at random three-stars almost nothing, and wins no boss', () => {
    let threeStars = 0;
    for (const def of LEVELS) {
      for (const k of [1, 2, 3]) {
        const s = play(configFromLevel(def), atRandom({ rng: k * 7919 + def.index }));
        if (adventureStars(s) === 3) threeStars++;
        if (def.boss) expect(s.status, `${def.id} #${k}`).toBe('lost');
      }
    }
    expect(threeStars).toBeLessThanOrEqual(3);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('%s deals itself no worse than chance would, to a child who looks at one patch at a time', (_id, def) => {
    // each level deals the same patches on every try, so a seed that deals badly is a wall however often one tries
    // (D-210: The Ruffled Garden, The Nest of Weeds and Weeds Everywhere were won a quarter less often than on other seeds)
    const wins = (seed?: number) => {
      let won = 0;
      for (let k = 0; k < 40; k++) if (play(configFromLevel(def, seed), oneAtATime({ rng: k * 31 + 7 })).status === 'won') won++;
      return won / 40;
    };
    const own = wins();
    expect(own).toBeGreaterThanOrEqual(0.4);
    // no worse than the middle one of five other seeds: so, than three of them (the rest need not be played)
    const others: number[] = [];
    const near = () => others.filter((w) => own >= w - 0.1).length;
    for (const seed of [11, 12, 13, 14, 15]) if (near() < 3) others.push(wins(seed));
    expect(near(), `${own} beside ${others.join(' ')}`).toBeGreaterThanOrEqual(3);
  }, 30_000);

  it.each(LEVELS.filter((l) => l.unit === 1).map((l) => [l.id, l] as const))('%s: the first unit is generous: a child who looks at one patch at a time has the second star most times', (_id, def) => {
    let stars = 0;
    for (let k = 0; k < 100; k++) { const s = play(configFromLevel(def), oneAtATime({ rng: k * 101 + 13 })); if (s.status === 'won' && s.placed <= def.par.patches) stars++; }
    expect(stars / 100).toBeGreaterThanOrEqual(0.6);
  });

  it('the bot thinks quickly enough for a step of the loop', () => {
    // the quickest of three rounds of ten moves. The bot drives only the autopilot (`?bot=1`) and these tests, never a
    // child's game; this guards that a level's run in the tests stays quick. Alone it takes under 40 ms a move, beside
    // the other suites about 47, and on a shared CI runner it has been seen at 128 (D-164). The limit sits well above
    // that: it catches a search that has gone an order of magnitude slower, not a busy machine
    let best = Infinity;
    for (let round = 0; round < 3; round++) {
      const s = createGame(configFromLevel(levelById('u3-8')!));
      const t0 = performance.now();
      for (let i = 0; i < 10; i++) botMove(s);
      best = Math.min(best, (performance.now() - t0) / 10);
    }
    expect(best).toBeLessThan(300);
  });
});

describe('the sunflower in the levels (D-283)', () => {
  /** A child's run, one patch at a time, and after how many patches a sunflower first sowed and first grew (0: never). */
  const seen = (cfg: GameConfig, k: number) => {
    const choose = oneAtATime({ rng: k * 31 + 7 });
    const s = createGame(cfg);
    let sowed = 0;
    let grew = 0;
    while (s.status === 'playing') {
      const m = choose(s);
      if (!m) break;
      for (const e of place(s, m.slot, m.x, m.y)) {
        if (e.type === 'pick' && e.waves.length > 1) sowed ||= s.placed;
        if (e.type === 'sun') grew ||= s.placed;
      }
    }
    return { s, sowed, grew };
  };
  // (the first weed, five patches long, is about the weeds)
  const WITH = LEVELS.filter((l) => l.sun && l.id !== 'u2-1');

  it('one stands from the start in every level from the one that teaches it on, but where the first weeds are taught; and in „The Long Chain” two in one column', () => {
    expect(WITH).toHaveLength(20);
    for (const l of LEVELS) expect(createGame(configFromLevel(l)).cells.filter((c) => c === SUN), l.id).toHaveLength(l.id === 'u3-5' ? 2 : WITH.includes(l) ? 1 : 0);
  });

  it.each(WITH.map((l) => [l.id, l] as const))('%s: a child who looks at one patch at a time sees one sow, two times in three and more', (_id, def) => {
    let sowed = 0;
    for (let k = 0; k < 40; k++) if (seen(configFromLevel(def), k).sowed) sowed++;
    expect(sowed / 40).toBeGreaterThanOrEqual(0.66);
  });

  it('the level that teaches it shows both at once: the first tray has the patch that makes one, the standing one sows early, and the level goes on after them', () => {
    const def = levelById('u1-4')!;
    expect(createGame(configFromLevel(def)).tray.map((p) => shapeAt(p!.shape).id)).toContain('square-2');
    let both = 0;
    for (let k = 0; k < 40; k++) { const r = seen(configFromLevel(def), k); if (r.sowed && r.sowed <= 5 && r.grew && r.grew <= r.s.placed - 5) both++; }
    expect(both / 40).toBeGreaterThanOrEqual(0.85);
  });

  it('in „The Long Chain” one sets the other off, before the eyes of two children in three', () => {
    let two = 0;
    for (let k = 0; k < 40; k++) {
      const s = createGame(configFromLevel(levelById('u3-5')!));
      const choose = oneAtATime({ rng: k * 31 + 7 });
      let chain = false;
      while (s.status === 'playing') {
        const m = choose(s);
        if (!m) break;
        for (const e of place(s, m.slot, m.x, m.y)) if (e.type === 'pick' && e.waves.length > 2) chain = true;
      }
      if (chain) two++;
    }
    expect(two / 40).toBeGreaterThanOrEqual(0.66);
  });

  it('and does not make the garden win itself: planting at random wins about one run in six, nearly all in the first unit', () => {
    let won = 0;
    let late = 0;
    for (const def of LEVELS) for (let k = 0; k < 30; k++) {
      if (play(configFromLevel(def), atRandom({ rng: k * 31 + 7 })).status !== 'won') continue;
      won++;
      if (def.unit > 1) late++;
    }
    expect(won / (30 * LEVELS.length)).toBeLessThan(0.19);
    expect(late / (30 * 16)).toBeLessThan(0.1);
  });
});

describe('the dewdrop', () => {
  it('is met in u2-5, with a tip, where two weeds stand close enough for one can, then again in plots of many weeds', () => {
    expect(LEVELS.filter((l) => l.dew).map((l) => l.id)).toEqual(['u2-5', 'u2-8', 'u3-4', 'u3-8']);
    expect(levelById('u2-5')!.tip!.en).toContain('dewdrop');
    for (const l of LEVELS) if (l.dew) { expect(l.goal.kind).toBe('weeds'); expect(Math.max(...l.dew)).toBeLessThan(N); }
  });
});

describe('endless', () => {
  it('calm deals small patches only, turbo large ones and weeds; the stars ask for more as it gets harder', () => {
    expect(ENDLESS.calm.mix.big ?? 0).toBe(0);
    expect(ENDLESS.calm.weeds).toBe(0);
    expect(ENDLESS.turbo.mix.big ?? 0).toBeGreaterThan(ENDLESS.classic.mix.big ?? 0);
    expect(ENDLESS.turbo.weeds).toBeGreaterThan(0);
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const at = ENDLESS[d].starsAt!;
      expect(at[0]).toBeLessThan(at[1]);
      expect(at[1]).toBeLessThan(at[2]);
    }
    expect(ENDLESS.turbo.starsAt![2]).toBeGreaterThanOrEqual(ENDLESS.calm.starsAt![2]);
  });

  it('calm grows very slowly, so that the run of a child who looks at one patch at a time comes to an end', () => {
    const runs = Array.from({ length: 21 }, (_, k) => play(configForEndless('calm', k * 77 + 5), oneAtATime({ rng: k * 31 + 7 }), 2000).placed).sort((a, b) => a - b);
    expect(runs[10]).toBeGreaterThan(60);
    expect(runs.at(-1)).toBeLessThan(600);
  });

  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot plants on and on and earns all three stars; a gardener who does not think, or presses at random, does not', (d) => {
    for (const seed of [1, 2]) {
      const s = bot(configForEndless(d, seed), 150);
      expect(s.status, `${d} #${seed}`).toBe('playing');
      expect(endlessStars(s)).toBe(3);
    }
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      expect(endlessStars(play(configForEndless(d, seed), firstFit, 2000)), `first fit ${d} #${seed}`).toBeLessThan(3);
      expect(endlessStars(play(configForEndless(d, seed), atRandom({ rng: seed }), 2000)), `random ${d} #${seed}`).toBeLessThan(2);
    }
  }, 30_000);
});
