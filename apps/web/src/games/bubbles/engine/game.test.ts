import { describe, expect, it, vi } from 'vitest';
import { botMove } from './bot';
import { configForEndless, configFromLevel } from './config';
import {
  AIM_MAX, BOOST_SHOTS, COLS, FIELD, FLY, LIMIT_ROW, MAX_COMBO, MORE_SHOTS, NB, PAINT, PAINT_STREAK, POINTS, R, RAINBOW, ROW_H, SHOOT, SPLASH, STEP_MS, STONE, THANKS,
  aimAt, aimToward, applyBoosts, around, cellX, cellY, colorsNow, createGame, fire, goalMet, isShort, lowestRow, missLimit, multiplier,
  newTrace, nudge, pathPoint, previewOf, rowLen, swap, tick, trace, turn,
} from './game';
import { LEVELS } from './levels';
import { XP, adventureStars, endlessStars, goalProgress, outcomeOf, xpFor } from './scoring';
import type { GameConfig, GameEvent, GameState } from './types';

// (some of these play dozens of shots: a moment on a busy machine)
vi.setConfig({ testTimeout: 60_000 });

/** A level made for a test: its cluster in signs, twenty shots, and whatever else the test sets. */
function game(layout: string[], over: Partial<GameConfig> = {}): GameState {
  const def = { id: 'test', unit: 1 as const, index: 1, title: { ro: '', en: '' }, layout, goal: { kind: 'clear' as const }, shots: 20, spare: 5, par: 100, preview: 'full' as const };
  return createGame({ ...configFromLevel(def, 7), ...over });
}
const at = (r: number, c: number) => r * COLS + c;
const T = newTrace();

/** The aim that lands a bubble in place (r, c): the middle of the angles that do. */
function angleFor(s: GameState, r: number, c: number): number {
  let from = NaN;
  let to = NaN;
  for (let a = -AIM_MAX; a <= AIM_MAX; a += 0.004) {
    trace(s, a, T);
    if (T.r === r && T.c === c) { if (Number.isNaN(from)) from = a; to = a; } else if (!Number.isNaN(from)) break;
  }
  if (Number.isNaN(from)) throw new Error(`no shot lands in ${r}, ${c}`);
  return (from + to) / 2;
}

/** Blows the bubble at an angle and steps until it has landed; what happened on the way. */
function shootAt(s: GameState, angle: number): GameEvent[] {
  const seen: GameEvent[] = [];
  aimAt(s, angle);
  fire(s);
  for (let i = 0; i < 600; i++) {
    for (const e of tick(s)) seen.push({ ...e });
    if (!s.shot.on && i > 0) break;
  }
  return seen;
}
/** Blows a bubble of `kind` into place (r, c). */
function put(s: GameState, kind: number, r: number, c: number): GameEvent[] {
  s.cur = kind;
  return shootAt(s, angleFor(s, r, c));
}
const kinds = (events: GameEvent[], type: 'pop' | 'drop') => of(events, type).map((e) => e.kind).sort((a, b) => a - b);
const of = <K extends GameEvent['type']>(events: GameEvent[], type: K) => events.filter((e): e is Extract<GameEvent, { type: K }> => e.type === type);

it('a bubble asked for just before the last one lands goes as soon as it has, once the flight is longer than a double tap (D-243)', () => {
  const s = game(['a.........']);
  // (off both walls: a flight of more than half a second)
  aimAt(s, 1.2);
  fire(s); tick(s);
  for (let i = 0; i < 8; i++) tick(s);
  fire(s); tick(s); // the second half of a double tap
  while (s.shot.len - s.shot.at > 1) tick(s);
  expect(s.step - s.firedAt).toBeGreaterThan(24);
  expect(s.shot.on).toBe(true);
  fire(s);
  for (let i = 0; i < 20; i++) tick(s);
  expect(s.fired).toBe(2);
});

it('a second tap up to 0.3 s after the first, with the bubble still on its way, blows no second one, whatever the aim and the level (D-243)', () => {
  const two: string[] = [];
  let taps = 0;
  for (const l of LEVELS) for (let aim = -1.2; aim <= 1.2; aim += 0.3) for (const gap of [6, 9, 12, 15, 18]) {
    const s = createGame(configFromLevel(l));
    aimAt(s, aim);
    fire(s);
    for (let i = 0; i < gap; i++) tick(s);
    if (!s.shot.on) continue;
    taps++;
    fire(s);
    for (let i = 0; i < 60; i++) tick(s);
    if (s.fired !== 1) two.push(`${l.id} ${aim.toFixed(1)} ${gap}`);
  }
  expect(taps).toBeGreaterThan(500);
  expect(two).toEqual([]);
});

describe('the honeycomb', () => {
  it('holds ten bubbles in a long row and nine, half a bubble in, in the rows between', () => {
    expect([isShort(0, 0), isShort(0, 1), isShort(1, 0), isShort(1, 1)]).toEqual([false, true, true, false]);
    expect([rowLen(0, 0), rowLen(0, 1), rowLen(1, 0)]).toEqual([10, 9, 9]);
    const s = game(['a.........']);
    expect([cellX(s, 0, 0), cellX(s, 1, 0), cellX(s, 0, 9), cellX(s, 1, 8)]).toEqual([0.5, 1, 9.5, 9]);
    expect(cellY(s, 0)).toBe(R);
    expect(cellY(s, 2)).toBeCloseTo(R + 2 * ROW_H);
  });

  it('gives a bubble six neighbours in the middle and fewer at the edges', () => {
    const list = (i: number) => NB.slice(0, around(0, i)).sort((a, b) => a - b);
    expect(list(at(0, 0))).toEqual([at(0, 1), at(1, 0)]);
    expect(list(at(1, 0))).toEqual([at(0, 0), at(0, 1), at(1, 1), at(2, 0), at(2, 1)]);
    expect(list(at(2, 4))).toEqual([at(1, 3), at(1, 4), at(2, 3), at(2, 5), at(3, 3), at(3, 4)]);
    expect(list(at(1, 8))).toEqual([at(0, 8), at(0, 9), at(1, 7), at(2, 8), at(2, 9)]);
    expect(list(at(2, 9))).toEqual([at(1, 8), at(2, 8), at(3, 8)]);
    // after an endless row has come in, the long and short rows have changed places
    expect(NB.slice(0, around(1, at(0, 0))).sort((a, b) => a - b)).toEqual([at(0, 1), at(1, 0), at(1, 1)]);
  });

  it('hangs a cluster from its signs and counts what must go (stones do not count)', () => {
    const s = game(['aabbccddee', ' fRSBF....']);
    expect(s.grid.slice(0, 10)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    expect(s.grid.slice(10, 15)).toEqual([6, RAINBOW, STONE, SPLASH, FLY]);
    expect(s.total).toBe(14);
    expect(s.left).toBe(14);
    expect(s.fliesTotal).toBe(1);
    expect(lowestRow(s.grid)).toBe(1);
    expect(s.shotsLeft).toBe(20);
  });
});

describe('the aim', () => {
  it('never leans so far that a shot would not climb', () => {
    const s = game(['a.........']);
    aimAt(s, 3);
    expect(s.aim).toBe(AIM_MAX);
    aimAt(s, -3);
    expect(s.aim).toBe(-AIM_MAX);
    expect(AIM_MAX).toBeLessThan(Math.PI / 2);
  });

  it('points at a place above the frog, and follows a thumb across the field below him', () => {
    const s = game(['a.........']);
    aimToward(s, SHOOT.x, 2);
    expect(s.aim).toBeCloseTo(0);
    aimToward(s, SHOOT.x + 3, SHOOT.y - 3);
    expect(s.aim).toBeCloseTo(Math.PI / 4);
    aimToward(s, 0, SHOOT.y + 1);
    expect(s.aim).toBeCloseTo(-AIM_MAX);
    aimToward(s, FIELD.w * 0.75, FIELD.h);
    expect(s.aim).toBeCloseTo(AIM_MAX / 2);
  });

  it('turns under a held key, slowly at first and then faster, and by one small step at a tap', () => {
    const s = game(['a.........']);
    nudge(s, 1);
    const tap = s.aim;
    expect(tap).toBeGreaterThan(0);
    expect(tap).toBeLessThan(0.02);
    turn(s, 1);
    for (let i = 0; i < 10; i++) tick(s);
    const early = s.aim - tap;
    for (let i = 0; i < 10; i++) tick(s);
    for (let i = 0; i < 10; i++) tick(s);
    const before = s.aim;
    for (let i = 0; i < 10; i++) tick(s);
    expect(s.aim - before).toBeGreaterThan(early * 2);
    turn(s, 0);
    const still = s.aim;
    tick(s);
    expect(s.aim).toBe(still);
    turn(s, -5);
    expect(s.input.turn).toBe(-1);
    for (let i = 0; i < 400; i++) tick(s);
    expect(s.aim).toBe(-AIM_MAX);
  });
});

describe('a shot', () => {
  it('goes straight up to the top row when nothing is in its way', () => {
    const s = game(['a.........']);
    trace(s, 0, T);
    expect(T.bounces).toBe(0);
    expect(T.r).toBe(0);
    expect([4, 5]).toContain(T.c);
    expect(T.pts.slice(0, 2)).toEqual([SHOOT.x, SHOOT.y]);
  });

  it('bounces off the side walls and still lands in a free place beside the cluster or at the top', () => {
    const s = game(['a.........']);
    trace(s, 1.25, T);
    expect(T.bounces).toBeGreaterThanOrEqual(1);
    expect(T.pts[2]).toBeCloseTo(FIELD.w - R);
    for (let i = 0; i < T.n; i++) {
      expect(T.pts[i * 2]!).toBeGreaterThanOrEqual(R - 1e-9);
      expect(T.pts[i * 2]!).toBeLessThanOrEqual(FIELD.w - R + 1e-9);
      if (i > 0 && i < T.n - 1) expect(T.pts[i * 2 + 1]!).toBeLessThan(T.pts[i * 2 - 1]!);
    }
    expect(T.r).toBeGreaterThanOrEqual(0);
    expect(s.grid[at(T.r, T.c)]).toBe(0);
  });

  it('stops at the first bubble it touches and never passes through one', () => {
    const s = game(['..........', ' .........', 'aaaaaaaaaa']);
    for (let a = -AIM_MAX; a <= AIM_MAX; a += 0.05) {
      trace(s, a, T);
      expect(T.r, `angle ${a}`).toBe(3);
    }
  });

  it('slips through a gap one bubble wide', () => {
    const s = game(['..........', ' .........', 'aaaa.aaaaa']);
    trace(s, Math.atan2(4.5 - SHOOT.x, SHOOT.y - cellY(s, 2)), T);
    expect(T.r).toBeLessThan(2);
  });

  it('crosses the field in under half a second and reports its bounces and its landing', () => {
    const s = game(['a.........']);
    const before = s.step;
    const seen = shootAt(s, 0);
    expect((s.step - before) * STEP_MS).toBeLessThan(500);
    expect(seen.map((e) => e.type)).toEqual(['shoot', 'land', 'miss']);
    const banked = shootAt(s, 1.25);
    expect(of(banked, 'bounce').length).toBeGreaterThanOrEqual(1);
    expect(of(banked, 'bounce')[0]!.x).toBeCloseTo(FIELD.w - R);
    expect(s.fired).toBe(2);
    expect(s.shotsLeft).toBe(18);
  });

  it('is one at a time: a second press while it flies does nothing', () => {
    const s = game(['a.........']);
    fire(s);
    tick(s);
    expect(s.shot.on).toBe(true);
    fire(s);
    tick(s);
    expect(s.fired).toBe(1);
  });

  it('is found along its path by how far it has flown', () => {
    const p = { x: 0, y: 0 };
    const pts = [0, 0, 3, 0, 3, 4];
    pathPoint(pts, 3, 1.5, p);
    expect(p).toEqual({ x: 1.5, y: 0 });
    pathPoint(pts, 3, 5, p);
    expect(p).toEqual({ x: 3, y: 2 });
    pathPoint(pts, 3, 99, p);
    expect(p).toEqual({ x: 3, y: 4 });
    pathPoint(pts, 3, -1, p);
    expect(p).toEqual({ x: 0, y: 0 });
  });
});

describe('popping', () => {
  it('pops three of a colour that touch, and a cleared cluster wins the level with a bonus for the shots left', () => {
    const s = game(['.aa.......']);
    const seen = put(s, 1, 0, 3);
    expect(of(seen, 'pop')).toHaveLength(3);
    expect(of(seen, 'burst')[0]).toMatchObject({ popped: 3, dropped: 0, points: 3 * POINTS.pop, combo: 1 });
    expect(s.left).toBe(0);
    expect(s.status).toBe('won');
    expect(of(seen, 'won')[0]!.bonus).toBe(19 * POINTS.shotLeft);
    expect(s.score).toBe(3 * POINTS.pop + 19 * POINTS.shotLeft);
    expect(tick(s)).toHaveLength(0);
  });

  it('leaves two of a colour hanging, and a bubble of another colour beside them', () => {
    const s = game(['.aa..bb...']);
    const seen = put(s, 3, 0, 3);
    expect(of(seen, 'pop')).toHaveLength(0);
    expect(of(seen, 'miss')).toHaveLength(1);
    expect(s.grid[at(0, 3)]).toBe(3);
    expect(s.left).toBe(5);
    expect(s.status).toBe('playing');
  });

  it('drops whatever no longer hangs from the top, for more points than a pop', () => {
    const s = game(['.aa....cc.', ' .b.......', '.bb.......']);
    const seen = put(s, 1, 0, 3);
    expect(of(seen, 'pop')).toHaveLength(3);
    expect(of(seen, 'drop')).toHaveLength(3);
    expect(of(seen, 'burst')[0]).toMatchObject({ popped: 3, dropped: 3, points: 3 * POINTS.pop + 3 * POINTS.drop });
    expect(s.popped).toBe(3);
    expect(s.dropped).toBe(3);
    expect(s.left).toBe(2);
  });

  it('counts a rainbow bubble in the cluster as any colour', () => {
    const s = game(['.aR....cc.']);
    const seen = put(s, 1, 0, 3);
    expect(kinds(seen, 'pop')).toEqual([1, 1, RAINBOW]);
  });

  it('lets a rainbow bubble blown pop every colour it lands beside', () => {
    const s = game(['.aa.bb.cc.']);
    const seen = put(s, RAINBOW, 0, 3);
    expect(of(seen, 'pop')).toHaveLength(5);
    expect(s.left).toBe(2);
    // beside one bubble only it pops nothing
    const t = game(['.a.....cc.']);
    expect(of(put(t, RAINBOW, 0, 2), 'pop')).toHaveLength(0);
  });

  it('never pops a stone: it only falls with what it hangs from', () => {
    const s = game(['.aa....cc.', ' S........']);
    expect(s.total).toBe(4);
    const seen = put(s, 1, 0, 3);
    expect(of(seen, 'pop')).toHaveLength(3);
    expect(kinds(seen, 'drop')).toEqual([STONE]);
    // a stone blown (it never is in play) pops nothing either
    expect(of(put(s, STONE, 0, 6), 'miss')).toHaveLength(1);
  });

  it('pops everything round a splash bubble but stones, when a shot lands beside it', () => {
    const s = game(['.aBS...cc.', ' .b.......']);
    const seen = put(s, 3, 1, 2);
    expect(kinds(seen, 'pop')).toEqual([1, 2, 3, SPLASH]);
    expect(s.grid[at(0, 3)]).toBe(STONE);
    expect(s.left).toBe(2);
  });

  it('pops a splash bubble blown, with what it lands against, and sets off the next one in a chain', () => {
    const s = game(['.ab.Bd..cc']);
    const seen = put(s, SPLASH, 0, 3);
    // the splash and b beside it, then the splash bubble in the cluster it touched, and d beside that
    expect(kinds(seen, 'pop')).toEqual([2, 4, SPLASH, SPLASH]);
    expect(s.grid[at(0, 1)]).toBe(1);
  });

  it('a paint bubble paints all it touches the colour that takes the most with it, and pops them', () => {
    // beside place 4: one a on its left, b with two more b behind it on its right, a stone under it
    const s = game(['..ca.bbb..', ' ...S.....']);
    const seen = put(s, PAINT, 0, 4);
    expect(of(seen, 'paint').map((e) => e.kind)).toEqual([2, 2, 2]);
    expect(of(seen, 'paint').map((e) => e.first)).toEqual([true, false, false]);
    // the a turned b and went too; c, which it did not touch, stays, and so does the stone's place in the rules
    expect(kinds(seen, 'pop')).toEqual([2, 2, 2, 2, 2]);
    expect(s.grid[at(0, 2)]).toBe(3);
    expect(s.powerUpsUsed).toBe(1);
  });

  it('a paint bubble is never wasted: it pops with a single bubble it touches, and one that touches none stays, any colour', () => {
    const s = game(['.a......cc']);
    const one = put(s, PAINT, 0, 2);
    expect(kinds(one, 'pop')).toEqual([1, 1]);
    put(s, PAINT, 0, 5);
    expect(s.grid[at(0, 5)]).toBe(RAINBOW);
    expect(s.grid).not.toContain(PAINT);
  });

  it('frees a firefly when a pop touches its bubble', () => {
    const s = game(['.aa....cc.', ' .F.......']);
    const seen = put(s, 1, 0, 3);
    expect(of(seen, 'fly')).toHaveLength(1);
    expect(s.flies).toBe(1);
    expect(of(seen, 'burst')[0]).toMatchObject({ flies: 1, points: 3 * POINTS.pop + POINTS.fly });
  });

  it('frees a firefly when its bubble falls', () => {
    const s = game(['.aa....cc.', ' .b.......', '.F........']);
    const seen = put(s, 1, 0, 3);
    expect(kinds(seen, 'drop')).toEqual([2, FLY]);
    expect(s.flies).toBe(1);
    expect(of(seen, 'burst')[0]!.points).toBe(3 * POINTS.pop + POINTS.drop + POINTS.fly);
  });

  it('multiplies the points of popping shots in a row, up to five times, and a miss starts over', () => {
    const s = game(['eeeeeeeeee']);
    const points: number[] = [];
    for (let i = 0; i < 7; i++) {
      // a pair hung under the top row, and the third blown beside it
      s.grid[at(1, 0)] = 1; s.grid[at(1, 1)] = 1;
      points.push(of(put(s, 1, 1, 2), 'burst')[0]!.points);
      expect(s.combo).toBe(i + 1);
    }
    expect(multiplier(s)).toBe(MAX_COMBO);
    expect(s.maxCombo).toBe(7);
    // (three bubbles, 30 points: twice, three times… and never more than five times)
    expect(points).toEqual([30, 60, 90, 120, 150, 150, 150]);
    const miss = put(s, 4, 1, 0);
    expect(of(miss, 'miss')).toHaveLength(1);
    expect(s.combo).toBe(0);
    expect(multiplier(s)).toBe(1);
  });
});

describe('the frog’s bubbles', () => {
  it('are only of colours that still hang', () => {
    const s = game(['.aa..bb...']);
    s.next = 1;
    put(s, 1, 0, 3);
    expect(s.cur).toBe(2);
    expect(s.next).toBe(2);
    for (let seed = 1; seed < 30; seed++) {
      const t = createGame({ ...s.cfg, seed, layout: ['.cc.......'] });
      expect([t.cur, t.next]).toEqual([3, 3]);
    }
  });

  it('change places at a swap, even while a shot flies', () => {
    const s = game(['.aa..bb...']);
    s.cur = 1; s.next = 2;
    swap(s);
    expect(tick(s).map((e) => e.type)).toEqual(['swap']);
    expect([s.cur, s.next]).toEqual([2, 1]);
    fire(s);
    tick(s);
    const waiting = [s.cur, s.next];
    swap(s);
    tick(s);
    expect([s.cur, s.next]).toEqual(waiting.reverse());
  });

  it('include a rainbow or a splash bubble every so often where the level says so', () => {
    const s = game(['.aa..bb...'], { rainbowEvery: 2, splashEvery: 3 });
    const dealt = [s.cur, s.next];
    for (let i = 0; i < 4; i++) { shootAt(s, 1.2); dealt.push(s.next); }
    expect(dealt[1]).toBe(RAINBOW);
    expect(dealt[2]).toBe(SPLASH);
    expect(dealt[3]).toBe(RAINBOW);
    expect(dealt[5]).toBe(RAINBOW);
    const p = game(['.aa..bb...'], { paintEvery: 3 });
    const hand = [p.cur, p.next];
    for (let i = 0; i < 4; i++) { shootAt(p, 1.2); hand.push(p.next); }
    expect(hand.map((k) => k === PAINT)).toEqual([false, false, true, false, false, true]);
  });
});

describe('a level', () => {
  it('is lost, gently, when the shots run out', () => {
    const s = game(['.aa..bb...'], { shots: 2 });
    put(s, 3, 0, 8);
    expect(s.status).toBe('playing');
    const seen = put(s, 3, 0, 9);
    expect(of(seen, 'lost')[0]).toEqual({ type: 'lost', cause: 'shots' });
    expect(s.status).toBe('lost');
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'shots' });
  });

  it('is won by the last shot if that shot meets the goal', () => {
    const s = game(['.aa.......'], { shots: 1 });
    put(s, 1, 0, 3);
    expect(s.status).toBe('won');
  });

  it('asks for fireflies or for points where it says so', () => {
    const flies = game(['.aa....cc.', ' .F.......'], { goal: { kind: 'flies', n: 1 } });
    expect(goalProgress(flies)).toEqual({ value: 0, max: 1 });
    put(flies, 1, 0, 3);
    expect(flies.status).toBe('won');
    expect(goalProgress(flies)).toEqual({ value: 1, max: 1 });
    const score = game(['.aa....cc.', ' .b.......'], { goal: { kind: 'score', n: 50 } });
    expect(goalMet(score)).toBe(false);
    put(score, 1, 0, 3);
    expect(score.status).toBe('won');
    expect(goalProgress(score)).toEqual({ value: 50, max: 50 });
    const clear = game(['.aa....cc.']);
    put(clear, 1, 0, 3);
    expect(goalProgress(clear)).toEqual({ value: 2, max: 4 });
    expect(goalProgress(createGame(configForEndless('calm', 1)))).toBeNull();
  });

  it('brings the ceiling down a row every few shots, with a warning one shot before', () => {
    const s = game(['.aa..bb...'], { sinkEvery: 2 });
    const first = put(s, 3, 0, 9);
    expect(of(first, 'warn')).toHaveLength(1);
    expect(s.ceiling).toBe(0);
    const second = put(s, 3, 0, 0);
    expect(of(second, 'sink')[0]).toEqual({ type: 'sink', danger: false });
    expect(s.ceiling).toBe(1);
    expect(cellY(s, 0)).toBeCloseTo(R + ROW_H);
    // the shot's way stops at the lowered ceiling
    trace(s, 0.3, T);
    expect(T.pts[T.n * 2 - 1]).toBeCloseTo(R + ROW_H);
  });

  /** A string of bubbles from the top down to one row above the line, no two alike touching. */
  const chain = Array.from({ length: LIMIT_ROW }, (_, r) => (r % 2 ? ' ....b....' : '....a.....'));
  const stone = (s: GameState, angle: number) => { s.cur = STONE; return shootAt(s, angle); };

  it('is lost when the cluster reaches the line above the frog', () => {
    const s = game(chain, { sinkEvery: 1 });
    expect(lowestRow(s.grid)).toBe(LIMIT_ROW - 1);
    const seen = stone(s, 1.3);
    expect(of(seen, 'sink')[0]!.danger).toBe(true);
    expect(of(seen, 'lost')[0]).toEqual({ type: 'lost', cause: 'line' });
    expect(outcomeOf(s).cause).toBe('line');
  });

  it('forgives the first crossing with one more chance: the two lowest rows pop instead', () => {
    const s = game(chain, { sinkEvery: 1 });
    applyBoosts(s, ['chance']);
    const seen = stone(s, 1.3);
    expect(of(seen, 'chance')).toHaveLength(1);
    // (the chain's last two, and the stone that landed beside them)
    expect(of(seen, 'pop').length).toBeGreaterThanOrEqual(2);
    expect(s.status).toBe('playing');
    expect(s.boost.chance).toBe(0);
    expect(lowestRow(s.grid) + s.ceiling).toBeLessThan(LIMIT_ROW);
    // the second crossing is not forgiven
    stone(s, 1.3);
    stone(s, -1.3);
    expect(s.status).toBe('lost');
  });
});

describe('one more chance and the fireflies', () => {
  it('frees a firefly whose bubble it pops, which can be the one the level asked for', () => {
    const rows: string[] = Array.from({ length: LIMIT_ROW }, (_, r) => (r % 2 ? ' ....b....' : '....a.....'));
    rows[LIMIT_ROW - 1] = '....F.....';
    const s = game(rows, { sinkEvery: 1, goal: { kind: 'flies', n: 1 } });
    applyBoosts(s, ['chance']);
    s.cur = STONE;
    const seen = shootAt(s, 1.3);
    expect(of(seen, 'fly')).toHaveLength(1);
    expect(s.flies).toBe(1);
    expect(s.status).toBe('won');
  });
});

describe('the stars', () => {
  it('are one for the goal, one for the par score and one for the shots left over', () => {
    const s = game(['.aa.......'], { par: { score: 200, shots: 19 } });
    put(s, 1, 0, 3);
    expect(adventureStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(XP.base + 3 * XP.perStar);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', levelId: 'test', won: true, stars: 3, score: 220, foodEaten: 3, maxCombo: 1 });
    const slow = game(['.aa.......'], { goal: { kind: 'score', n: 30 }, par: { score: 500, shots: 19 } });
    put(slow, 2, 0, 9);
    put(slow, 1, 0, 3);
    expect(adventureStars(slow)).toBe(1);
    const lost = game(['.aa.......'], { shots: 1 });
    put(lost, 2, 0, 9);
    expect(adventureStars(lost)).toBe(0);
  });
});

describe('the endless pond', () => {
  it('starts with the rows and colours of its difficulty, only colours in the top row', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 5));
      expect(lowestRow(s.grid)).toBe(s.cfg.rows - 1);
      for (let c = 0; c < COLS; c++) expect(s.grid[c]).toBeGreaterThanOrEqual(1);
      for (let c = 0; c < COLS; c++) expect(s.grid[c]).toBeLessThanOrEqual(s.cfg.colors);
      expect(s.shotsLeft).toBe(0);
      expect(colorsNow(s)).toBe(s.cfg.colors);
    }
    const calm = createGame(configForEndless('calm', 5));
    expect(calm.grid).not.toContain(STONE);
  });

  it('pushes a new row in from the top after enough shots that pop nothing', () => {
    const s = createGame(configForEndless('calm', 5));
    s.grid.fill(0);
    s.grid[at(0, 0)] = 1;
    const limit = missLimit(s);
    expect(limit).toBe(7);
    for (let i = 0; i < limit - 1; i++) {
      const seen = put(s, STONE, 0, 9 - i);
      expect(of(seen, 'miss')[0]!.left).toBe(limit - 1 - i);
      expect(s.rowsIn).toBe(0);
    }
    const seen = put(s, STONE, 0, 2);
    expect(of(seen, 'sink')).toHaveLength(1);
    expect(s.rowsIn).toBe(1);
    expect(s.misses).toBe(0);
    expect(s.parity).toBe(1);
    // everything moved down a row, and the new top row is all colours
    expect(s.grid[at(1, 0)]).toBe(1);
    for (let c = 0; c < rowLen(1, 0); c++) expect(s.grid[c]).toBeGreaterThanOrEqual(1);
    expect(s.grid[at(0, 9)]).toBe(0);
    expect(s.status).toBe('playing');
  });

  it('waits for fewer misses as the run goes, and for two more while the slower-rows boost lasts', () => {
    const s = createGame(configForEndless('classic', 5));
    expect(missLimit(s)).toBe(6);
    s.fired = 60;
    expect(missLimit(s)).toBe(5);
    s.fired = 5000;
    expect(missLimit(s)).toBe(4);
    applyBoosts(s, ['slow']);
    expect(missLimit(s)).toBe(6);
  });

  it('pays a bonus for a pond cleared and hangs a new, bigger cluster with more colours', () => {
    const s = createGame(configForEndless('calm', 5));
    s.grid.fill(0);
    s.grid[at(0, 1)] = 1; s.grid[at(0, 2)] = 1;
    const seen = put(s, 1, 0, 3);
    expect(of(seen, 'cleared')[0]!.bonus).toBe(POINTS.clear);
    expect(s.clears).toBe(1);
    expect(s.score).toBe(3 * POINTS.pop + POINTS.clear);
    expect(s.left).toBeGreaterThan(30);
    expect(s.status).toBe('playing');
    expect(colorsNow(s)).toBe(4);
    s.clears = 40;
    expect(colorsNow(s)).toBe(s.cfg.maxColors);
  });

  it('gives a paint bubble for five in a row that pop something, in the hand after a plain one', () => {
    const s = createGame(configForEndless('calm', 5));
    const hung = () => { s.grid.fill(0); for (const c of [1, 2, 8, 9]) s.grid[at(0, c)] = 1; };
    for (let i = 1; i <= PAINT_STREAK; i++) {
      hung();
      s.next = 2;
      const seen = put(s, 1, 0, 3);
      expect(of(seen, 'earned'), `shot ${i}`).toHaveLength(i === PAINT_STREAK ? 1 : 0);
      if (i < PAINT_STREAK) expect([s.cur, s.next, s.paints]).not.toContain(PAINT);
    }
    for (let i = 0; i < 3 && s.cur !== PAINT; i++) { hung(); s.combo = 0; put(s, 1, 0, 3); }
    expect(s.cur).toBe(PAINT);
    // never in a level
    const level = game(['.aa....cc.']);
    level.combo = PAINT_STREAK - 1;
    expect(of(put(level, 1, 0, 3), 'earned')).toHaveLength(0);
  });

  it('every fifth firefly set free brings them all back to carry off the lowest two rows, never the top one', () => {
    const s = createGame(configForEndless('calm', 5));
    const hang = (rows: string[]) => { const g = game(rows); s.grid.splice(0, s.grid.length, ...g.grid); };
    hang(['.aa...bcb.', ' .F...cbc.', '......bcb.', ' .....cSc.']);
    s.flies = THANKS - 2;
    expect(of(put(s, 1, 0, 3), 'thanks')).toHaveLength(0);
    hang(['.aa...bcb.', ' .F...cbc.', '......bcb.', ' .....cSc.']);
    const score = s.score;
    const seen = put(s, 1, 0, 3);
    expect(of(seen, 'thanks')).toHaveLength(6);
    expect(of(seen, 'thanks').map((e) => e.n)).toEqual([0, 0, 0, 0, 0, 6]);
    expect(s.score).toBe(score + of(seen, 'burst')[0]!.points + 6 * POINTS.pop);
    expect(lowestRow(s.grid)).toBe(1);
    // with only the top row hanging they leave it to the player
    hang(['.aa...bcb.']);
    s.flies = 2 * THANKS;
    s.grid[at(0, 0)] = FLY;
    expect(of(put(s, 1, 0, 3), 'thanks')).toHaveLength(0);
    expect(s.grid[at(0, 7)]).toBe(3);
  });

  it('ends when a bubble crosses the line above the frog', () => {
    const s = createGame(configForEndless('turbo', 5));
    while (s.status === 'playing' && s.fired < 400) { s.cur = STONE; shootAt(s, s.fired % 2 ? 0.2 : -0.2); }
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('line');
    expect(lowestRow(s.grid)).toBeGreaterThanOrEqual(LIMIT_ROW);
  });

  it('gives a star at each score mark, a new best as its win, and XP by the score', () => {
    const s = createGame(configForEndless('calm', 5));
    expect(endlessStars(s)).toBe(0);
    s.score = 4000;
    expect(endlessStars(s)).toBe(2);
    s.score = 10000;
    expect(endlessStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(XP.endlessCap);
    s.score = 120;
    expect(xpFor(s, 0)).toBe(12);
    expect(outcomeOf(s, 100)).toMatchObject({ mode: 'endless', difficulty: 'calm', won: true, newBest: true });
    expect(outcomeOf(s, 500)).toMatchObject({ won: false, newBest: false });
  });
});

describe('the boosts', () => {
  it('a chance fills the frog’s bubbles up again when a level runs out of them', () => {
    const s = game(['.aa....cc.'], { shots: 1, par: { score: 0, shots: 2 } });
    applyBoosts(s, ['chance']);
    const seen = put(s, STONE, 0, 9);
    expect(of(seen, 'chance')).toHaveLength(1);
    expect([s.status, s.shotsLeft, s.boost.chance]).toEqual(['playing', MORE_SHOTS, 0]);
    // the level can be won with them, but no bubbles were spared
    put(s, 1, 0, 3);
    put(s, 3, 0, 6);
    expect(s.status).toBe('won');
    expect(s.shotsLeft).toBeGreaterThanOrEqual(2);
    expect(adventureStars(s)).toBe(2);
    const none = game(['.aa....cc.'], { shots: 1 });
    put(none, STONE, 0, 9);
    expect([none.status, none.cause]).toEqual(['lost', 'shots']);
  });

  it('show the whole way, double the first shots’ points and are counted', () => {
    const s = game(['.aa....cc.'], { preview: 'short' });
    expect(previewOf(s)).toBe('short');
    applyBoosts(s, ['hints', 'double']);
    expect(previewOf(s)).toBe('full');
    expect(s.powerUpsUsed).toBe(2);
    expect(s.boost.double).toBe(BOOST_SHOTS.double);
    const seen = put(s, 1, 0, 3);
    expect(of(seen, 'burst')[0]!.points).toBe(2 * 3 * POINTS.pop);
    expect(s.boost.double).toBe(BOOST_SHOTS.double - 1);
  });
});

describe('a run', () => {
  it('is the same for the same seed and the same play', () => {
    const run = (seed: number) => {
      const s = createGame(configForEndless('classic', seed));
      while (s.status === 'playing' && s.fired < 40) { botMove(s); tick(s); }
      return [s.score, s.fired, s.step, s.left, s.cur, s.next, ...s.grid].join(',');
    };
    expect(run(11)).toBe(run(11));
    expect(run(11)).not.toBe(run(12));
  });

  it('hands back the same list of events each step', () => {
    const s = game(['.aa.......']);
    expect(tick(s)).toBe(tick(s));
  });
});
