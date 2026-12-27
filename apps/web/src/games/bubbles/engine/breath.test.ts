import { describe, expect, it } from 'vitest';
import { bestShot, botMove } from './bot';
import { configForEndless, configFromLevel } from './config';
import { AGAIN_STEPS, BREATH, COLS, FLY, LONG, MAX_COMBO, POINTS, SHOOT, STONE, aimAt, createGame, fire, hold, load, newSweep, sweep, tick } from './game';
import { BREATH_AT, LEVELS } from './levels';
import type { GameConfig, GameEvent, GameState } from './types';

/** The long breath (D-283): six gone with one shot leave one on the leaf, and the child chooses when to blow it. */

function game(layout: string[], over: Partial<GameConfig> = {}, goal: GameConfig['goal'] = { kind: 'clear' }): GameState {
  const def = { id: 'test', unit: 1 as const, index: 1, title: { ro: '', en: '' }, layout, goal, shots: 20, spare: 5, par: 100, preview: 'full' as const, breath: BREATH_AT };
  return createGame({ ...configFromLevel(def, 7), ...over });
}
const of = <K extends GameEvent['type']>(events: GameEvent[], type: K) => events.filter((e): e is Extract<GameEvent, { type: K }> => e.type === type);
const step = (s: GameState, n = 1): GameEvent[] => { const seen: GameEvent[] = []; for (let i = 0; i < n; i++) for (const e of tick(s)) seen.push({ ...e }); return seen; };
/** Blows what he has in his mouth and steps until it is over. */
function blow(s: GameState, angle = 0): GameEvent[] {
  const seen: GameEvent[] = [];
  aimAt(s, angle);
  fire(s);
  do seen.push(...step(s)); while (s.shot.on);
  return seen;
}
/** `n` taps on the leaf, each a tap of its own. */
function take(s: GameState, n: number): GameEvent[] { const seen: GameEvent[] = []; for (let i = 0; i < n; i++) { if (i) step(s, AGAIN_STEPS); load(s); seen.push(...step(s)); } return seen; }
const left = (s: GameState) => s.grid.filter(Boolean).length;
/** Under the frog's straight aim: `n` of a colour that all go with one more. */
const FIVE = ['....aa....', '...aaa....'].map((r, i) => (i ? r.slice(0, 9) : r));
const WALL = ['bbccbbccbb', 'ccbbccbbc', 'bbccbbccbb'];

describe('a long breath is kept', () => {
  it('when six bubbles or more go with one shot, those that fall counted too; five leave none', () => {
    const s = game([...FIVE, 'b.........', 'b........']);
    s.cur = 1;
    const seen = blow(s);
    expect(of(seen, 'burst')[0]!.popped + of(seen, 'burst')[0]!.dropped).toBeGreaterThanOrEqual(6);
    expect(of(seen, 'breath')).toEqual([{ type: 'breath', n: 1 }]);
    expect(s.breaths).toBe(1);
    const few = game(['...baab...', '...aa....']);
    few.cur = 1;
    const five = blow(few);
    expect(of(five, 'burst')[0]!.popped).toBe(5);
    expect(few.breaths).toBe(0);
  });

  it('and never more than two', () => {
    const s = game([...FIVE, 'b.........']);
    s.cur = 1;
    s.breaths = LONG.most;
    expect(of(blow(s), 'breath')).toEqual([]);
    expect(s.breaths).toBe(2);
  });

  it('not before the last level of unit 1, where the card says it; after it everywhere, and at every pace', () => {
    expect(LEVELS.filter((l) => !configFromLevel(l).breathAt).map((l) => l.id)).toEqual(['u1-1', 'u1-2', 'u1-3', 'u1-4', 'u1-5', 'u1-6', 'u1-7']);
    // (endless asks for more: there large hauls are many, and the breaths did a third of the work)
    expect((['calm', 'classic', 'turbo'] as const).map((pace) => configForEndless(pace, 1).breathAt)).toEqual([10, 10, 12]);
    const s = game(FIVE, { breathAt: 0 });
    s.cur = 1;
    blow(s);
    expect(s.breaths).toBe(0);
  });

  it('a long breath makes no other', () => {
    const s = game(WALL);
    s.breaths = 2;
    take(s, 2);
    const seen = blow(s);
    expect(of(seen, 'swept')[0]!.carried).toBeGreaterThanOrEqual(BREATH_AT);
    expect(of(seen, 'breath')).toEqual([]);
    expect(s.breaths).toBe(0);
  });
});

describe('he takes it from the leaf', () => {
  it('one, then the second joined to it, then both put back; with none there nothing happens', () => {
    const s = game(WALL);
    expect(take(s, 1)).toEqual([]);
    s.breaths = 2;
    expect(take(s, 3)).toEqual([{ type: 'load', n: 1 }, { type: 'load', n: 2 }, { type: 'load', n: 0 }]);
    expect([s.breaths, s.loaded]).toEqual([2, 0]);
    // and an ordinary bubble goes after that
    expect(of(blow(s), 'shoot')).toHaveLength(1);
  });

  it('a double tap is one tap: the second half neither puts it back nor joins the other', () => {
    for (const breaths of [1, 2]) {
      const s = game(WALL);
      s.breaths = breaths;
      load(s); step(s, 8);
      load(s); step(s, 8);
      expect(s.loaded).toBe(1);
      // (after 350 ms it is a tap of its own)
      step(s, AGAIN_STEPS - 16 + 1);
      load(s); step(s);
      expect(s.loaded).toBe(breaths === 1 ? 0 : 2);
    }
    // the second breath can be taken as soon as the first is blown
    const s = game(WALL);
    s.breaths = 2;
    load(s); step(s, 2); fire(s); step(s, 2);
    load(s); step(s);
    expect([s.breaths, s.loaded]).toEqual([1, 1]);
  });

  it('a finger that slides off the leaf has it, and brings it back; after the last bubble he keeps it', () => {
    const s = game(WALL);
    s.breaths = 1;
    load(s); hold(s, 1); step(s);
    expect(s.loaded).toBe(1);
    hold(s, 0); step(s);
    expect([s.breaths, s.loaded]).toEqual([1, 0]);
    hold(s, 2); step(s);
    expect(s.loaded).toBe(1);
    s.shotsLeft = 0;
    hold(s, 0); step(s);
    expect(s.loaded).toBe(1);
  });

  it('one of two leaves the other there', () => {
    const s = game(WALL);
    s.breaths = 2;
    take(s, 1);
    blow(s);
    expect([s.breaths, s.loaded]).toEqual([1, 0]);
  });
});

describe('the long breath', () => {
  it('costs no bubble, no row and no step of the ceiling, and leaves the bubbles in hand as they were', () => {
    const s = game(WALL, { sinkEvery: 1 });
    s.breaths = 1; s.cur = 2; s.next = 3;
    take(s, 1);
    const seen = blow(s);
    expect([s.shotsLeft, s.fired, s.sinceSink, s.ceiling, s.cur, s.next]).toEqual([20, 0, 0, 0, 2, 3]);
    expect(of(seen, 'miss')).toEqual([]);
    const e = createGame(configForEndless('classic', 3));
    e.breaths = 1;
    take(e, 1);
    blow(e);
    expect([e.fired, e.misses, e.rowsIn]).toEqual([0, 0, 0]);
  });

  it('takes what it touches, stones too, and what then hangs from nothing falls: all that the rims showed, and nothing else', () => {
    const w = newSweep();
    let stones = 0;
    let loose = 0;
    for (const id of ['u1-8', 'u2-4', 'u3-6', 'u3-8']) for (const big of [1, 2]) for (const angle of [-1.2, -0.7, -0.3, 0, 0.25, 0.6, 0.9]) {
      const s = createGame(configFromLevel(LEVELS.find((l) => l.id === id)!));
      s.breaths = big;
      take(s, big);
      sweep(s, angle, big, w);
      const gone = new Set([...w.cells.slice(0, w.nc), ...w.loose.slice(0, w.nl)]);
      const kept = s.grid.map((k, i) => (gone.has(i) ? 0 : k));
      stones += [...gone].filter((i) => s.grid[i] === STONE).length;
      loose += w.nl;
      expect(gone.size).toBe(w.nc + w.nl);
      const seen = blow(s, angle);
      expect(of(seen, 'gather')).toHaveLength(w.nc);
      expect(of(seen, 'drop')).toHaveLength(w.nl);
      expect(s.grid.slice(0, kept.length)).toEqual(kept);
      expect(s.shot.big).toBe(big);
    }
    expect(stones).toBeGreaterThan(5);
    expect(loose).toBeGreaterThan(5);
  });

  it('two joined take more than one, and one goes only so far: a third of the pond at most', () => {
    const one = newSweep();
    const two = newSweep();
    for (const l of LEVELS.slice(7)) {
      const s = createGame(configFromLevel(l));
      let [a, b] = [0, 0];
      for (let angle = -0.8; angle <= 0.8; angle += 0.1) { a += sweep(s, angle, 1, one).nc; b += sweep(s, angle, 2, two).nc; }
      expect(b, l.id).toBeGreaterThan(a * 1.3);
    }
    const s = game(Array.from({ length: 11 }, (_, r) => (r % 2 ? 'b'.repeat(9) : 'c'.repeat(10))));
    expect(sweep(s, 0, 1, one).len - one.touch).toBeCloseTo(LONG.far[1], 0);
    expect(one.nc).toBeLessThan(left(s) / 3);
  });

  it('it is worth waiting for: two joined take at least a tenth more than the same two one after the other', () => {
    // (a child's hand: a little beside the best aim, to either side)
    const w = newSweep();
    const best = (s: GameState, big: number) => { let [most, at] = [-1, 0]; for (let a = -LONG.aim; a <= LONG.aim; a += 0.05) { const n = sweep(s, a, big, w).nc + w.nl; if (n > most) { most = n; at = a; } } return at; };
    const take = (s: GameState, a: number, big: number) => { sweep(s, a, big, w); for (let i = 0; i < w.nc; i++) s.grid[w.cells[i]!] = 0; for (let i = 0; i < w.nl; i++) s.grid[w.loose[i]!] = 0; return w.nc + w.nl; };
    let [singles, joined] = [0, 0];
    for (const l of LEVELS.slice(7)) for (const off of [-0.05, 0.05]) {
      const s = createGame(configFromLevel(l));
      const whole = s.grid.slice();
      joined += take(s, best(s, 2) + off, 2);
      s.grid = whole;
      singles += take(s, best(s, 1) + off, 1);
      singles += take(s, best(s, 1) - off, 1);
    }
    expect(joined / singles).toBeGreaterThan(1.1);
  });

  it('a splash bubble it touches brings those round it, but no stone: that one only falls', () => {
    const w = newSweep();
    // (beside the way: the breath itself comes to the splash alone)
    const s = game(['...cB.....', '...S.....']);
    sweep(s, 0, 1, w);
    expect(w.cells.slice(0, w.nc)).toEqual([4, 3]);
    expect(w.loose.slice(0, w.nl)).toEqual([COLS + 3]);
    s.grid[4] = 1;
    sweep(s, 0, 1, w);
    expect(w.cells.slice(0, w.nc)).toEqual([4]);
  });

  it('frees the fireflies it comes to, wins the goal with them, and clears the pond in endless', () => {
    const s = game(['bbccFFbbcc'], {}, { kind: 'flies', n: 2 });
    s.breaths = 2;
    take(s, 2);
    const seen = blow(s);
    expect(of(seen, 'fly')).toHaveLength(2);
    expect(s.status).toBe('won');
    const e = createGame(configForEndless('calm', 3));
    e.grid.fill(0); e.grid[4] = 1; e.grid[5] = 2;
    e.breaths = 1;
    take(e, 1);
    expect(of(blow(e), 'cleared')).toHaveLength(1);
    expect(left(e)).toBeGreaterThan(9);
  });

  it('is one more good shot in a row, and all it takes counts as what falls', () => {
    const s = game(WALL);
    s.breaths = 1; s.combo = 1;
    take(s, 1);
    const [e] = of(blow(s), 'swept');
    expect(s.combo).toBe(2);
    expect(MAX_COMBO).toBeGreaterThan(2);
    expect(e!.points).toBe((e!.carried + e!.dropped) * POINTS.drop * 2);
    expect(s.score).toBe(e!.points);
  });

  it('comes back to the leaf when it met nothing', () => {
    const s = game(['b.........']);
    s.breaths = 2;
    take(s, 1);
    const [e] = of(blow(s, 0.3), 'swept');
    expect(e!.carried).toBe(0);
    expect([s.breaths, s.combo, s.score]).toEqual([2, 0, 0]);
  });

  it('a double tap is one long breath and no bubble after it', () => {
    const s = game(WALL);
    s.breaths = 1;
    take(s, 1);
    fire(s); step(s, 6);
    fire(s);
    do step(s); while (s.shot.on);
    step(s, 30);
    expect(s.fired).toBe(0);
  });

  it('starts where a bubble does and never leaves the pond', () => {
    const w = newSweep();
    const s = createGame(configFromLevel(LEVELS.find((l) => l.id === 'u2-1')!));
    for (const big of [1, 2]) for (let a = -1.3; a <= 1.3; a += 0.1) {
      sweep(s, a, big, w);
      expect([w.pts[0], w.pts[1]]).toEqual([SHOOT.x, SHOOT.y]);
      for (let i = 0; i < w.n; i++) { expect(w.pts[i * 2]).toBeGreaterThanOrEqual(LONG.r[big]! - 0.01); expect(w.pts[i * 2]).toBeLessThanOrEqual(COLS - LONG.r[big]! + 0.01); }
    }
  });
});

describe('with the last bubble gone', () => {
  it('a long breath on the leaf is still his: he takes it up himself, and the level is lost only after it', () => {
    const s = game(WALL, { shots: 1 });
    s.breaths = 1; s.cur = 4;
    const seen = blow(s);
    expect(s.status).toBe('playing');
    expect(of(seen, 'load')).toEqual([{ type: 'load', n: 1 }]);
    expect([s.shotsLeft, s.loaded]).toEqual([0, 1]);
    // (there is no bubble to put it back for)
    expect(take(s, 1)).toEqual([]);
    expect(s.loaded).toBe(1);
    const last = blow(s);
    expect(of(last, 'breathe')).toHaveLength(1);
    expect(s.status).toBe('lost');
  });

  it('or won by it', () => {
    const s = game(['...bbcc...'], { shots: 1 });
    s.breaths = 2; s.cur = 4;
    blow(s, 0);
    // (he took the first one up himself; a tap after that joins the second)
    step(s, AGAIN_STEPS);
    take(s, 1);
    expect(s.loaded).toBe(2);
    blow(s);
    expect([s.status, s.shotsLeft]).toEqual(['won', 0]);
  });

  it('one more chance from the shop waits until the breaths are gone', () => {
    const s = game(WALL, { shots: 1 });
    s.boost.chance = 1; s.breaths = 1; s.cur = 4;
    expect(of(blow(s), 'chance')).toEqual([]);
    expect(of(blow(s), 'chance')).toHaveLength(1);
    expect(s.shotsLeft).toBeGreaterThan(0);
  });
});

it('no level is lost by playing with it, and the same run is the same again', () => {
  const run = (careful: boolean) => {
    const s = createGame(configForEndless('classic', 11));
    let blown = 0;
    for (let i = 0; i < 60 * 60; i++) { botMove(s, careful); for (const e of tick(s)) if (e.type === 'breathe') blown++; }
    return [s.score, blown, ...s.grid];
  };
  const [a, b] = [run(true), run(true)];
  expect(a).toEqual(b);
  expect(a[1]).toBeGreaterThan(1);
});

it('the friend has no ordinary shot to show while a long breath is taken up; it is never a bubble that hangs', () => {
  const s = game(WALL);
  expect(bestShot(s)).not.toBeNull();
  s.breaths = 1;
  take(s, 1);
  const seen = blow(s);
  expect(of(seen, 'breathe')).toEqual([{ type: 'breathe', big: 1 }]);
  expect(s.grid.includes(BREATH)).toBe(false);
  expect(FLY).not.toBe(BREATH);
});
