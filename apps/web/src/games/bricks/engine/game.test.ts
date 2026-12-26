import { describe, expect, it } from 'vitest';
import { configForEndless, configFromLevel } from './config';
import { BALL_R, BOOSTS, FIELD, GRID, MAX_BALLS, PADDLE, POINTS, POWER_STEPS, aimAt, applyBoosts, buildWall, createGame, hold, multiplier, paddleWidth, serve, tick } from './game';
import { LEVELS } from './levels';
import { adventureStars, endlessStars, goalProgress, outcomeOf, xpFor } from './scoring';
import type { GameConfig, GameEvent, GameState } from './types';

const level = (wall: string[], over: Partial<GameConfig> = {}): GameConfig => ({ ...configFromLevel({ ...LEVELS[0]!, layout: wall, top: 2 }, 5), ...over });
/** Steps until `done`, gathering what happened. */
function run(s: GameState, done: (s: GameState, ev: readonly GameEvent[]) => boolean, max = 60 * 60): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < max && s.status === 'playing'; i++) {
    const ev = tick(s);
    all.push(...ev);
    if (done(s, ev)) break;
  }
  return all;
}
/** A ball in flight at a place, heading a way. */
function fly(s: GameState, x: number, y: number, dx: number, dy: number, speed = 6): void {
  const len = Math.hypot(dx, dy);
  s.balls = [{ x, y, px: x, py: y, dx: dx / len, dy: dy / len, speed, stuck: false }];
}

describe('the serve and the paddle', () => {
  it('starts with the ball on the paddle, which follows it, and serves itself after a moment', () => {
    const s = createGame(level(['aaaaaaaaaa']));
    expect(s.balls).toHaveLength(1);
    expect(s.balls[0]!.stuck).toBe(true);
    aimAt(s, 2);
    tick(s);
    expect(s.paddle.x).toBe(2);
    expect(s.balls[0]!.x).toBe(2);
    const ev = run(s, (_s, e) => e.some((x) => x.type === 'serve'), 200);
    expect(ev.some((e) => e.type === 'serve')).toBe(true);
    expect(s.balls[0]!.stuck).toBe(false);
    expect(s.balls[0]!.dy).toBeLessThan(0);
  });

  it('the waiting ball lies on the paddle between two steps too, however fast it is moved', () => {
    const s = createGame(level(['aaaaaaaaaa']));
    for (const [to, dir] of [[2, 0], [8, 0], [null, -1], [null, -1], [null, 0]] as const) {
      if (to === null) hold(s, dir); else aimAt(s, to);
      tick(s);
      expect(s.balls[0]!.stuck).toBe(true);
      expect(s.balls[0]!.px).toBe(s.paddle.px);
      expect(s.balls[0]!.x).toBe(s.paddle.x);
    }
  });

  it('serves at once when asked', () => {
    const s = createGame(level(['aaaaaaaaaa']));
    serve(s);
    expect(tick(s).some((e) => e.type === 'serve')).toBe(true);
  });

  it('keeps the paddle inside the field, under a finger or a held key', () => {
    const s = createGame(level(['aaaaaaaaaa']));
    aimAt(s, -5); tick(s);
    expect(s.paddle.x).toBeCloseTo(s.paddle.w / 2);
    aimAt(s, 99); tick(s);
    expect(s.paddle.x).toBeCloseTo(FIELD.w - s.paddle.w / 2);
    hold(s, -1);
    expect(s.input.target).toBeNull();
    const before = s.paddle.x;
    tick(s);
    expect(s.paddle.x).toBeCloseTo(before - PADDLE.speed / 60);
    hold(s, 0); tick(s);
    expect(s.paddle.x).toBeCloseTo(before - PADDLE.speed / 60);
  });

  it('sends the ball towards the side of the paddle it lands on, and straight up from near the middle', () => {
    for (const [off, sign] of [[-0.8, -1], [0.8, 1]] as const) {
      const s = createGame(level(['aaaaaaaaaa']));
      s.serveIn = 1e9;
      fly(s, 5 + off, PADDLE.y - 0.6, 0.0001 * sign, 1);
      aimAt(s, 5);
      const ev = run(s, (_s, e) => e.some((x) => x.type === 'paddle'), 60);
      expect(ev.some((e) => e.type === 'paddle')).toBe(true);
      expect(Math.sign(s.balls[0]!.dx)).toBe(sign);
      expect(s.balls[0]!.dy).toBeLessThan(0);
      expect(Math.abs(s.balls[0]!.dx)).toBeGreaterThan(0.4);
    }
    const s = createGame(level(['aaaaaaaaaa']));
    fly(s, 5.02, PADDLE.y - 0.6, 0.0001, 1);
    aimAt(s, 5);
    run(s, (_s, e) => e.some((x) => x.type === 'paddle'), 60);
    expect(Math.abs(s.balls[0]!.dx)).toBeLessThan(0.2);
  });

  it('bounces the ball off the sides and the top, and never lets it fly flat', () => {
    const s = createGame(level(['..........', '....aa....']));
    fly(s, 0.5, 6, -1, -0.01);
    const ev = run(s, (_s, e) => e.some((x) => x.type === 'wall'), 30);
    expect(ev.some((e) => e.type === 'wall')).toBe(true);
    expect(s.balls[0]!.dx).toBeGreaterThan(0);
    fly(s, 5, 0.4, 0.3, -1);
    run(s, (_s, e) => e.some((x) => x.type === 'wall'), 30);
    expect(s.balls[0]!.dy).toBeGreaterThan(0);
    fly(s, 5, 8, 1, 0.01);
    tick(s);
    // (a flat ball is turned as soon as it touches anything; the paddle never sends one)
    expect(s.balls[0]!.y).toBeGreaterThan(BALL_R);
  });
});

describe('the wall', () => {
  it('breaks a plain block at one hit, a tough one at two, and never a stone', () => {
    const s = createGame(level(['....aTS...']));
    const y = GRID.top + 2 * GRID.bh + GRID.bh + 0.5;
    fly(s, 4.5, y, 0, -1);
    let ev = run(s, (_s, e) => e.some((x) => x.type === 'brick'), 60);
    expect(ev.find((e) => e.type === 'brick')).toMatchObject({ kind: 'plain', broke: true, points: POINTS.plain });
    expect(s.left).toBe(1);
    expect(s.balls[0]!.dy).toBeGreaterThan(0);

    fly(s, 5.5, y, 0, -1);
    ev = run(s, (_s, e) => e.some((x) => x.type === 'brick'), 60);
    expect(ev.find((e) => e.type === 'brick')).toMatchObject({ kind: 'tough', broke: false });
    expect(s.left).toBe(1);
    fly(s, 6.5, y, 0, -1);
    ev = run(s, (_s, e) => e.some((x) => x.type === 'brick'), 60);
    expect(ev.find((e) => e.type === 'brick')).toMatchObject({ kind: 'stone', broke: false, points: 0 });
    expect(s.bricks.filter(Boolean)).toHaveLength(2);
  });

  it('turns the ball sideways when it hits a block from the side', () => {
    const s = createGame(level(['.....a....']));
    const y = GRID.top + 2 * GRID.bh + GRID.bh / 2;
    fly(s, 4, y, 1, 0.3);
    run(s, (_s, e) => e.some((x) => x.type === 'brick'), 60);
    expect(s.balls[0]!.dx).toBeLessThan(0);
  });

  it('counts blocks broken in a row as a combo, up to five times the points, until the ball touches the paddle', () => {
    const s = createGame(level(['aaaaaaaaaa', 'aaaaaaaaaa']));
    s.serveIn = 1e9;
    const got: number[] = [];
    for (let i = 0; i < 7; i++) {
      fly(s, i + 0.5, GRID.top + 2 * GRID.bh + 2 * GRID.bh + 0.4, 0, -1);
      const ev = run(s, (_s, e) => e.some((x) => x.type === 'brick'), 60);
      const hit = ev.find((e) => e.type === 'brick');
      if (hit?.type === 'brick') got.push(hit.points);
    }
    expect(got).toEqual([10, 20, 30, 40, 50, 50, 50]);
    expect(multiplier(s)).toBe(5);
    expect(s.maxCombo).toBe(7);
    fly(s, 5, PADDLE.y - 0.5, 0, 1);
    aimAt(s, 5);
    run(s, (_s, e) => e.some((x) => x.type === 'paddle'), 60);
    expect(s.combo).toBe(0);
    expect(multiplier(s)).toBe(1);
  });

  it('wins the level when the last block breaks, with points for the balls kept', () => {
    const s = createGame(level(['....a.....']));
    fly(s, 4.5, GRID.top + 2 * GRID.bh + GRID.bh + 0.4, 0, -1);
    const ev = run(s, () => false, 60);
    expect(s.status).toBe('won');
    expect(ev.at(-1)).toEqual({ type: 'won', bonus: POINTS.life * 3 });
    expect(s.score).toBe(POINTS.plain + POINTS.life * 3);
    expect(adventureStars(s)).toBeGreaterThanOrEqual(2);
    expect(goalProgress(s)).toEqual({ value: 1, max: 1 });
    expect(tick(s)).toHaveLength(0);
  });

  it('aims the ball at a block by itself after a long quiet, so the last block is no chore', () => {
    const s = createGame(level(['a.........']));
    s.serveIn = 1e9;
    s.quiet = 10_000;
    fly(s, 8, PADDLE.y - 0.5, 0.0001, 1);
    aimAt(s, 8);
    run(s, (_s, e) => e.some((x) => x.type === 'paddle'), 60);
    // up and to the left, where the block is
    expect(s.balls[0]!.dx).toBeLessThan(-0.5);
    const ev = run(s, (_s, e) => e.some((x) => x.type === 'brick'), 240);
    expect(ev.some((e) => e.type === 'brick' && e.broke)).toBe(true);
  });

  it('on a level the last few blocks are aimed at after one ball that missed; more blocks or an endless run wait longer', () => {
    const after = (wall: string[], mode: 'adventure' | 'endless') => {
      const s = createGame({ ...level(wall), mode });
      s.serveIn = 1e9;
      s.quiet = 3 * 60;
      fly(s, 8, PADDLE.y - 0.5, 0.0001, 1);
      aimAt(s, 8);
      run(s, (_s, e) => e.some((x) => x.type === 'paddle'), 60);
      // (left alone, a ball that lands on the paddle's middle goes almost straight up)
      return Math.abs(s.balls[0]!.dx) > 0.2;
    };
    expect(after(['aaa.......'], 'adventure')).toBe(true);
    expect(after(['aaaa......'], 'adventure')).toBe(false);
    expect(after(['aaa.......'], 'endless')).toBe(false);
  });

  it('finds the way round a stone that hides the last block', () => {
    // straight up from the middle, the stones lie in the line to the block over them
    for (let x = 1; x < 10; x++) {
      const s = createGame(level(['....a.....', '...SSS....']));
      s.serveIn = 1e9;
      s.quiet = 10_000;
      fly(s, x, PADDLE.y - 0.5, 0.0001, 1);
      aimAt(s, x);
      run(s, (_s, e) => e.some((k) => k.type === 'paddle'), 60);
      const ev = run(s, (_s, e) => e.some((k) => k.type === 'paddle' || (k.type === 'brick' && k.broke)), 900);
      expect(ev.some((e) => e.type === 'brick' && e.broke), `from ${x}`).toBe(true);
    }
  });

  it('never keeps a ball bouncing for ever over the stones', () => {
    // a ball going straight up and down between the top and a row of stones, with nothing else to meet
    const s = createGame(level(['a.........', '..SSSSSSSS']));
    s.serveIn = 1e9;
    fly(s, 6, 1.2, 0, -1);
    run(s, (g) => g.balls[0]!.y > PADDLE.y - 1 || g.status !== 'playing', 60 * 60);
    expect(s.step).toBeLessThan(60 * 40);
  });
});

describe('gifts, coins and the net', () => {
  const broke = (wall: string, at = 0.5) => {
    const s = createGame(level([wall]));
    s.serveIn = 1e9;
    fly(s, at, GRID.top + 2 * GRID.bh + GRID.bh + 0.4, 0, -1);
    run(s, (_s, e) => e.some((x) => x.type === 'brick'), 60);
    return s;
  };
  const catchIt = (s: GameState) => {
    s.balls = [{ x: 5, y: 3, px: 5, py: 3, dx: 0, dy: -1, speed: 0.0001, stuck: false }];
    aimAt(s, s.drops[0]!.x);
    return run(s, (_s, e) => e.some((x) => x.type === 'caught'), 600);
  };

  it('lets a gift fall from its block; caught, it widens the paddle for a while', () => {
    const s = broke('W........a');
    expect(s.drops).toHaveLength(1);
    expect(s.drops[0]!.kind).toBe('wide');
    const narrow = paddleWidth(s);
    const ev = catchIt(s);
    expect(ev.find((e) => e.type === 'caught')).toMatchObject({ kind: 'wide', points: 0 });
    expect(paddleWidth(s)).toBeCloseTo(narrow * PADDLE.wide);
    expect(s.powerUpsUsed).toBe(1);
    for (let i = 0; i < POWER_STEPS.wide + 2; i++) tick(s);
    expect(paddleWidth(s)).toBeCloseTo(narrow);
  });

  it('turns one ball into three, and never more than the field holds', () => {
    const s = broke('M........a');
    const ev = catchIt(s);
    expect(ev.some((e) => e.type === 'caught' && e.kind === 'multi')).toBe(true);
    expect(s.balls).toHaveLength(3);
    for (let i = 0; i < 5; i++) { s.drops.push({ id: 90 + i, kind: 'multi', x: s.paddle.x, y: PADDLE.y, py: PADDLE.y }); tick(s); }
    expect(s.balls.length).toBeLessThanOrEqual(MAX_BALLS);
  });

  it('sends the two new balls off to either side of the one they came from, as fast as it', () => {
    const s = createGame(level(['a.........']));
    fly(s, 5, 8, 0.2, -1);
    const was = Math.atan2(s.balls[0]!.dy, s.balls[0]!.dx);
    s.drops.push({ id: 90, kind: 'multi', x: s.paddle.x, y: PADDLE.y, py: PADDLE.y });
    tick(s);
    const turned = s.balls.map((b) => Math.atan2(b.dy, b.dx) - was).sort((a, b) => a - b);
    expect(turned).toHaveLength(3);
    [-0.5, 0, 0.5].forEach((a, i) => expect(turned[i]).toBeCloseTo(a, 5));
    for (const b of s.balls) { expect(Math.hypot(b.dx, b.dy)).toBeCloseTo(1, 5); expect(b.speed).toBeCloseTo(s.balls[0]!.speed, 5); }
  });

  it('makes three balls of the one still waiting on the paddle', () => {
    // the last ball was lost while the gift was on its way down
    const s = createGame(level(['M........a']));
    s.serveIn = 1e9;
    s.drops.push({ id: 90, kind: 'multi', x: s.paddle.x, y: PADDLE.y, py: PADDLE.y });
    const ev = tick(s);
    expect(ev.some((e) => e.type === 'serve')).toBe(true);
    expect(s.balls).toHaveLength(3);
    expect(s.balls.every((b) => !b.stuck)).toBe(true);
  });

  it('never shortens the slow start of the shop with a slow gift', () => {
    const s = createGame(level(['a........a']));
    applyBoosts(s, ['slow']);
    const left = s.power.slow;
    s.drops.push({ id: 90, kind: 'slow', x: s.paddle.x, y: PADDLE.y, py: PADDLE.y });
    tick(s);
    expect(s.power.slow).toBe(left - 1);
  });

  it('slows the ball, and a coin is worth points', () => {
    const s = broke('L........a');
    catchIt(s);
    expect(s.power.slow).toBeGreaterThan(0);
    const c = broke('*........a');
    expect(c.drops[0]!.kind).toBe('coin');
    const before = c.score;
    const ev = catchIt(c);
    expect(ev.find((e) => e.type === 'caught')).toMatchObject({ kind: 'coin', points: POINTS.coin });
    expect(c.score).toBe(before + POINTS.coin);
    expect(c.coins).toBe(1);
  });

  it('the comet: for a while the ball flies through every block on its way and breaks it, a tough one too; a stone still turns it', () => {
    const s = broke('C........a');
    const ev = catchIt(s);
    expect(ev.find((e) => e.type === 'caught')).toMatchObject({ kind: 'comet' });
    for (let i = 0; i < POWER_STEPS.comet + 2; i++) tick(s);
    expect(s.power.comet).toBe(0);

    // up through four rows in one go; without the gift the first of them sends the ball back
    const rows = ['bbbbbbbbbb', 'TTTTTTTTTT', 'aaaa*aaaaa', 'aaaaWaaaaa'];
    const through = (comet: number, wall = rows) => {
      const g = createGame(level(wall));
      g.serveIn = 1e9;
      g.power.comet = comet;
      fly(g, 4.5, GRID.top + 6 * GRID.bh + 0.5, 0, -1);
      const all = run(g, (st) => st.balls[0]!.dy > 0, 120);
      return { g, broke: all.flatMap((e) => (e.type === 'brick' && e.broke ? [e.kind] : [])) };
    };
    expect(through(0).broke).toEqual(['gift']);
    const { g, broke: all } = through(POWER_STEPS.comet);
    expect(all).toEqual(['gift', 'gold', 'tough', 'plain']);
    expect(g.combo).toBe(4);
    expect(g.left).toBe(36);
    // what was in them falls all the same
    expect(g.drops.map((d) => d.kind).sort()).toEqual(['coin', 'wide']);
    expect(through(POWER_STEPS.comet, ['bbbbbbbbbb', 'aaaaSaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa']).broke).toEqual(['plain', 'plain']);
  });

  it('the kite: for a while the ball flies to where the paddle is taken, going up and coming down; then it flies by itself again', () => {
    const s = createGame(level(['....bbbbbb', 'a.........'], { top: 0 } as Partial<GameConfig>));
    const goes = (kite: number, dy: number) => {
      fly(s, 8, dy < 0 ? 9.5 : 4, 0.05, dy);
      s.power.kite = kite;
      aimAt(s, 2);
      for (let i = 0; i < 60; i++) tick(s);
      return s.balls[0]!.x;
    };
    expect(goes(POWER_STEPS.kite, -1)).toBeLessThan(5);
    expect(goes(POWER_STEPS.kite, 1)).toBeLessThan(5);
    expect(goes(0, -1)).toBeGreaterThan(7.5);
    // it is over by itself, and no step of it lets the ball fly flat
    fly(s, 8, 9, 0, -1);
    s.power.kite = POWER_STEPS.kite;
    for (let i = 0; i < POWER_STEPS.kite; i++) { aimAt(s, i % 90 < 45 ? 1 : 9); tick(s); if (s.balls[0] && !s.balls[0].stuck) expect(Math.abs(s.balls[0].dy)).toBeGreaterThan(0.25); }
    expect(s.power.kite).toBe(0);
  });

  it('on the kite’s string no ball is lost: past the paddle it is drawn up again; without the string it falls', () => {
    const falls = (kite: number) => {
      const s = createGame(level(['bbbbbbbbbb'], { top: 0 } as Partial<GameConfig>));
      const lives = s.lives;
      fly(s, 9, PADDLE.y - 0.4, 0, 1);
      s.power.kite = kite;
      aimAt(s, 1);
      const seen: GameEvent[] = [];
      for (let i = 0; i < 60; i++) seen.push(...tick(s));
      return { lost: lives - s.lives, up: seen.some((e) => e.type === 'wall' && e.y > PADDLE.y) };
    };
    expect(falls(POWER_STEPS.kite)).toEqual({ lost: 0, up: true });
    expect(falls(0).up).toBe(false);
    expect(falls(0).lost).toBe(1);
  });

  it('a kite caught while the ball still waits takes it along, and counts as a power', () => {
    const s = createGame(level(['aaaaaaaaaa']));
    s.drops = [{ id: 1, kind: 'kite', x: 5, y: PADDLE.y, py: PADDLE.y }];
    expect(tick(s).map((e) => e.type)).toEqual(expect.arrayContaining(['serve', 'caught']));
    expect(s.powerUpsUsed).toBe(1);
    expect(s.balls[0]!.stuck).toBe(false);
  });

  it('endless: a magpie crosses now and then; a ball that touches her basket brings down a gift and a coin, once; missed, she is simply gone', () => {
    const s = createGame(configForEndless('calm', 7));
    const ever = (max: number, each: () => void = () => {}) => { const all: GameEvent[] = []; for (let i = 0; i < max && !(all.length && !s.guest); i++) { s.balls = [{ x: 5, y: 10.8, px: 5, py: 10.8, dx: 0, dy: -1, speed: 0, stuck: true }]; s.serveIn = 1e9; each(); all.push(...tick(s).filter((e) => e.type === 'guest')); } return all; };
    // nobody touches her
    expect(ever(60 * 60)).toEqual([expect.objectContaining({ given: false })]);
    expect(s.drops).toHaveLength(0);
    expect(s.score).toBe(0);
    // a ball over her basket
    const ev = ever(60 * 90, () => { const g = s.guest; if (g && !g.given && Math.abs(g.x - 5) < 0.3) fly(s, g.x, g.y + 0.3, 0, -1, 0.1); });
    expect(ev.map((e) => e.type === 'guest' && e.given)).toEqual([false, true]);
    // (they fell on the paddle, which stood under her)
    expect([s.coins, s.powerUpsUsed]).toEqual([1, 1]);
  });

  it('the magpie’s gift is one of the run’s own powers with a coin beside it; no level has her', () => {
    const s = createGame(configForEndless('turbo', 3));
    s.guest = { x: 5, px: 5, y: 7, dir: 1, given: false };
    fly(s, 5, 7.3, 0, -1);
    tick(s);
    expect(s.drops.map((d) => d.kind === 'coin' || s.cfg.powers.includes(d.kind))).toEqual([true, true]);
    expect(s.drops.filter((d) => d.kind === 'coin')).toHaveLength(1);
    tick(s);
    expect(s.drops).toHaveLength(2);
    const l = createGame(level(['aaaaaaaaaa']));
    for (let i = 0; i < 60 * 120; i++) { l.balls[0]!.stuck = true; l.serveIn = 1e9; tick(l); expect(l.guest).toBeNull(); }
  });

  it('the third wall of endless, and every fifth after it, is a feast: gold, no stone, a wide paddle and the net', () => {
    const s = createGame(configForEndless('classic', 11));
    s.wave = 2;
    s.bricks.fill(null);
    s.bricks[0] = { kind: 'plain', hp: 1, hue: 0, hitAt: -1 };
    s.left = 1;
    fly(s, 0.5, 1.8, 0.01, -1);
    const wave = run(s, (_s, e) => e.some((x) => x.type === 'wave'), 60).find((e) => e.type === 'wave');
    expect(wave).toMatchObject({ wave: 3, feast: true });
    expect(s.net).toBe(1);
    expect(s.power.wide).toBeGreaterThan(20 * 60);
    expect(s.bricks.filter((b) => b?.kind === 'gold').length).toBeGreaterThan(10);
    expect(s.bricks.some((b) => b?.kind === 'stone' || b?.kind === 'tough')).toBe(false);
  });

  it('the coins in the air as the wall comes down are kept; a gift falls on into the next wall (D-243)', () => {
    const won = createGame(level(['a.........']));
    won.drops.push({ id: 90, kind: 'coin', x: 2, y: 5, py: 5 });
    won.left = 0;
    const [score, coins] = [won.score, won.coins];
    const ev = [...tick(won)];
    expect(won.status).toBe('won');
    expect(won.coins).toBe(coins + 1);
    expect(won.score).toBeGreaterThan(score);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'caught', kind: 'coin' }));
    const on = createGame(configForEndless('calm', 7));
    on.drops.push({ id: 90, kind: 'coin', x: 2, y: 5, py: 5 }, { id: 91, kind: 'wide', x: 3, y: 5, py: 5 });
    on.left = 0;
    tick(on);
    expect(on.wave).toBe(2);
    expect(on.coins).toBe(1);
    expect(on.drops.map((d) => d.kind)).toEqual(['wide']);
  });

  it('a gift missed is simply gone', () => {
    const s = broke('W........a');
    s.balls = [{ x: 5, y: 3, px: 5, py: 3, dx: 0, dy: -1, speed: 0.0001, stuck: false }];
    aimAt(s, 9);
    run(s, (st) => st.drops.length === 0, 900);
    expect(s.drops).toHaveLength(0);
    expect(s.powerUpsUsed).toBe(0);
  });

  it('the net saves one ball, once', () => {
    const s = broke('N........a');
    catchIt(s);
    expect(s.net).toBe(1);
    fly(s, 1, FIELD.h - 0.6, 0, 1);
    aimAt(s, 8);
    const ev = run(s, (_s, e) => e.some((x) => x.type === 'net'), 60);
    expect(ev.some((e) => e.type === 'net')).toBe(true);
    expect(s.net).toBe(0);
    expect(s.balls[0]!.dy).toBeLessThan(0);
    expect(s.lives).toBe(3);
  });
});

describe('losing', () => {
  it('takes a ball when the last one falls, puts a new one on the paddle, and ends the run when none are left', () => {
    const s = createGame(level(['aaaaaaaaaa']));
    for (let n = 2; n >= 1; n--) {
      fly(s, 1, FIELD.h - 0.3, 0, 1);
      aimAt(s, 8);
      const ev = run(s, (_s, e) => e.some((x) => x.type === 'dropped'), 60);
      expect(ev.find((e) => e.type === 'dropped')).toEqual({ type: 'dropped', left: n, spare: false });
      expect(s.balls[0]!.stuck).toBe(true);
    }
    fly(s, 1, FIELD.h - 0.3, 0, 1);
    const ev = run(s, () => false, 60);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('balls');
    expect(ev.at(-1)).toEqual({ type: 'lost', cause: 'balls' });
    expect(adventureStars(s)).toBe(0);
    expect(xpFor(s, 0)).toBe(0);
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, cause: 'balls', mode: 'adventure' });
  });

  it('a second ball in play keeps the run going when one falls', () => {
    const s = createGame(level(['aaaaaaaaaa']));
    fly(s, 1, FIELD.h - 0.3, 0, 1);
    s.balls.push({ x: 5, y: 5, px: 5, py: 5, dx: 0, dy: -1, speed: 0.001, stuck: false });
    aimAt(s, 8);
    const ev = run(s, (st) => st.balls.length === 1, 60);
    expect(ev.some((e) => e.type === 'dropped')).toBe(false);
    expect(s.lives).toBe(3);
  });

  it('a wall that comes down a row at a time ends the run when it reaches the bottom', () => {
    const s = createGame(level(['aaaaaaaaaa'], { sinkSec: 1 }));
    s.serveIn = 1e9;
    const ev = run(s, () => false, 60 * 30);
    expect(ev.filter((e) => e.type === 'sink').length).toBeGreaterThan(5);
    expect(ev.some((e) => e.type === 'sink' && e.danger)).toBe(true);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('wall');
  });
});

describe('endless and its boosts', () => {
  it('builds the next wall when one is down, with a bonus and now and then a ball more', () => {
    const s = createGame(configForEndless('classic', 3));
    s.serveIn = 1e9;
    for (let wave = 1; wave <= 3; wave++) {
      buildWall(s, ['....a.....'], 2);
      fly(s, 4.5, GRID.top + 2 * GRID.bh + GRID.bh + 0.4, 0, -1);
      const ev = run(s, (_s, e) => e.some((x) => x.type === 'wave'), 60);
      expect(ev.find((e) => e.type === 'wave')).toMatchObject({ wave: wave + 1, bonus: POINTS.wave * wave });
      expect(s.left).toBeGreaterThan(5);
      expect(s.balls[0]!.stuck).toBe(true);
    }
    expect(s.wave).toBe(4);
    // a ball more with the fourth wall
    expect(s.lives).toBe(4);
    expect(goalProgress(s)).toBeNull();
    s.score = 99999;
    expect(endlessStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(50);
    expect(outcomeOf(s, 10)).toMatchObject({ mode: 'endless', newBest: true, won: true, difficulty: 'classic' });
  });

  it('offers boosts the shop sells, and a run takes them before its first step', () => {
    expect(BOOSTS).toEqual(['shield', 'slow', 'double', 'chance']);
    const s = createGame(configForEndless('classic', 3));
    applyBoosts(s, BOOSTS);
    expect(s.net).toBe(1);
    expect(s.power.slow).toBeGreaterThan(0);
    expect(s.power.double).toBe(POWER_STEPS.double);
    expect(s.spare).toBe(1);
    // double points
    buildWall(s, ['....a....a'], 2);
    s.net = 0;
    fly(s, 4.5, GRID.top + 2 * GRID.bh + GRID.bh + 0.4, 0, -1);
    const ev = run(s, (_s, e) => e.some((x) => x.type === 'brick'), 60);
    expect(ev.find((e) => e.type === 'brick')).toMatchObject({ points: POINTS.plain * 2 });
    // the spare forgives the first ball lost
    fly(s, 1, FIELD.h - 0.3, 0, 1);
    aimAt(s, 8);
    const lost = run(s, (_s, e) => e.some((x) => x.type === 'dropped'), 60);
    expect(lost.find((e) => e.type === 'dropped')).toEqual({ type: 'dropped', left: 3, spare: true });
    expect(s.spare).toBe(0);
  });

  it('spends the chance on a wall that has come all the way down: it goes back up', () => {
    const s = createGame(level(['a.........'], { sinkSec: 1, top: 15 } as Partial<GameConfig>));
    applyBoosts(s, ['chance']);
    s.serveIn = 1e9;
    const ev = run(s, (_s, e) => e.some((x) => x.type === 'lifted'), 120);
    expect(ev.at(-1)).toEqual({ type: 'lifted' });
    expect(s.status).toBe('playing');
    expect(s.spare).toBe(0);
    expect(s.left).toBe(1);
    expect(s.bricks.findIndex((b) => b)).toBe(10 * GRID.cols);
    run(s, (g) => g.status !== 'playing', 60 * 10);
    expect(s).toMatchObject({ status: 'lost', cause: 'wall' });
  });
});

describe('the walls two share', () => {
  const walls = (pace: 'calm' | 'turbo', shared: boolean, used: number) => {
    const s = createGame({ ...configForEndless(pace, 4711), shared });
    const seen: string[] = [];
    for (let n = 0; n < 9; n++) {
      seen.push(s.bricks.map((b) => (b ? `${b.kind[0]}${b.kind[1]}${b.hue}` : '.')).join(' '));
      // (the one has used up more of its own chance than the other)
      s.rng ^= used;
      s.bricks.fill(null);
      s.left = 0;
      tick(s);
    }
    return seen;
  };
  it('are the same for both, wall after wall, whatever either has done, and at every pace', () => {
    const [a, b] = [walls('calm', true, 0), walls('turbo', true, 777)];
    expect(new Set(a).size).toBeGreaterThan(6);
    expect(b).toEqual(a);
  });
  it('and one child alone has walls of their own chance', () => {
    const [a, b] = [walls('calm', false, 0), walls('calm', false, 777)];
    expect(b[0]).toBe(a[0]);
    expect(b.slice(1)).not.toEqual(a.slice(1));
  });
  it('the magpie comes from the same side at the same moment, with the same gift', () => {
    const visits = (used: number) => {
      const s = createGame({ ...configForEndless('calm', 5), shared: true });
      const seen: string[] = [];
      for (let i = 0; i < 60 * 150; i++) {
        s.rng ^= used;
        s.balls = [];
        s.spare = 2;
        // (a ball right on her basket as she crosses the middle)
        if (s.guest && !s.guest.given && Math.abs(s.guest.x - 5) < 0.1) fly(s, s.guest.x, s.guest.y + 0.35, 0, -1, 0.1);
        for (const e of tick(s)) if (e.type === 'guest') seen.push(`${i} ${s.guest!.dir} ${e.given ? s.drops.map((d) => d.kind).join() : ''}`);
        s.drops = [];
      }
      return seen;
    };
    expect(visits(0).length).toBeGreaterThan(5);
    expect(visits(777)).toEqual(visits(0));
  });
});
