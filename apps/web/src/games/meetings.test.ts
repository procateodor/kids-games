import { describe, expect, it } from 'vitest';
import * as cloudCfg from './cloud/engine/config';
import * as cloud from './cloud/engine/game';
import { LEVELS as CLOUD } from './cloud/engine/levels';
import * as guardCfg from './guardians/engine/config';
import * as guards from './guardians/engine/game';
import { LEVELS as GUARDIANS } from './guardians/engine/levels';
import * as highCfg from './highway/engine/config';
import * as highway from './highway/engine/game';
import { LEVELS as HIGHWAY } from './highway/engine/levels';
import * as hillsCfg from './hills/engine/config';
import * as hills from './hills/engine/game';
import { LEVELS as HILLS } from './hills/engine/levels';
import * as jetCfg from './jet/engine/config';
import * as jet from './jet/engine/game';
import { LEVELS as JET } from './jet/engine/levels';
import * as rocketCfg from './rocket/engine/config';
import * as rocket from './rocket/engine/game';
import { LEVELS as ROCKET } from './rocket/engine/levels';
import * as runCfg from './runner/engine/config';
import * as runner from './runner/engine/game';
import { LEVELS as RUNNER } from './runner/engine/levels';
import * as splashCfg from './splash/engine/config';
import * as splash from './splash/engine/game';
import { LEVELS as SPLASH } from './splash/engine/levels';

/**
 * What happens when two things of a game meet at an awkward moment (D-243): the same rule in every game that moves by
 * itself, each case built by hand.
 */
const STEP = 1000 / 60;
/** A level of the kind asked for, played a little, with nothing on the way but what the case puts there. */
interface Case { set(kind: 'mercy' | 'tie'): { step(): readonly { type: string }[]; s: { status: string }; bumps(): number } }
const levelOf = <L extends { goal: { kind: string } }>(levels: readonly L[], kind: string): L => levels.find((l) => l.goal.kind === kind)!;
const play = (n: number, f: () => unknown) => { for (let i = 0; i < n; i++) f(); };

const CASES: Record<string, Case> = {
  highway: { set(kind) {
    const s = highway.createGame(highCfg.configFromLevel(levelOf(HIGHWAY, 'carrots')));
    play(60, () => highway.tick(s));
    s.vehicles.length = s.items.length = 0;
    s.vehicles.push({ id: 9001, kind: 'car', x: s.dist + (kind === 'tie' ? 1.4 : 1.3), y: s.y, len: 1.5, paint: 0, to: -1, vy: 0, passed: false });
    if (kind === 'mercy') s.safeUntilMs = s.timeMs + 3 * STEP;
    else { s.carrots = (s.cfg.goal as { count: number }).count - 1; s.items.push({ id: 9002, kind: 'carrot', x: s.dist + 0.99, y: s.y, bornMs: 0 }); }
    return { s, step: () => highway.tick(s), bumps: () => s.hurt };
  } },
  jet: { set(kind) {
    const s = jet.createGame(jetCfg.configFromLevel(levelOf(JET, 'berries')));
    play(60, () => jet.tick(s));
    s.gates.length = s.rocks.length = s.items.length = 0;
    s.rocks.push({ id: 9001, x: s.dist + (kind === 'tie' ? 0.9 : 0.85), y: s.y, r: 0.4, passed: false } as (typeof s.rocks)[number]);
    if (kind === 'mercy') s.safeUntilMs = s.timeMs + 3 * STEP;
    else { s.berries = (s.cfg.goal as { count: number }).count - 1; s.items.push({ id: 9002, kind: 'berry', x: s.dist + 0.5, y: s.y, bornMs: 0 }); }
    return { s, step: () => jet.tick(s), bumps: () => s.hurt };
  } },
  cloud: { set(kind) {
    const s = cloud.createGame(cloudCfg.configFromLevel(levelOf(CLOUD, 'drops')));
    play(30, () => cloud.tick(s));
    s.gates.length = s.storms.length = s.items.length = 0;
    s.storms.push({ id: 9001, x: s.dist + (kind === 'tie' ? 0.7 : 0.8), y: s.y, r: 0.5, passed: false } as (typeof s.storms)[number]);
    if (kind === 'mercy') s.safeUntilMs = s.timeMs + 3 * STEP;
    else { s.drops = (s.cfg.goal as { count: number }).count - 1; s.items.push({ id: 9002, kind: 'drop', x: s.dist + 0.5, y: s.y, bornMs: 0 }); }
    return { s, step: () => cloud.tick(s), bumps: () => s.hurt };
  } },
  runner: { set(kind) {
    const s = runner.createGame(runCfg.configFromLevel(levelOf(RUNNER, 'items')));
    play(30, () => runner.tick(s));
    s.obstacles.length = s.items.length = 0;
    s.obstacles.push({ id: 9001, row: 99, lead: true, kind: 'bush', lane: 1, span: 1, z: s.dist + (kind === 'tie' ? 0.7 : 0.62), pz: 0, depth: 0.9, phase: 0, rate: 0, passed: false, hit: false });
    if (kind === 'mercy') s.safeUntilMs = s.timeMs + 3 * STEP;
    else { s.lives = 1; s.fruits = (s.cfg.goal as { count: number }).count - 1; s.items.push({ id: 9002, kind: 'fruit', x: 1, y: 0.6, z: s.dist + 0.6, px: 1, py: 0.6 }); }
    return { s, step: () => runner.tick(s), bumps: () => s.stumbles };
  } },
  rocket: { set(kind) {
    const s = rocket.createGame(rocketCfg.configFromLevel(levelOf(ROCKET, 'fireflies')));
    play(30, () => { rocket.setThrust(s, true, true); rocket.tick(s); });
    s.burrs.length = s.items.length = 0;
    s.burrs.push({ id: 9001, x: s.x + (kind === 'tie' ? 0.6 : 0.2), cy: s.y, amp: 0, phase: 0, rate: 0 });
    if (kind === 'mercy') { s.safeUntilMs = s.timeMs + 3 * STEP; s.clearByMs = s.timeMs + 1000; }
    else { s.fireflies = (s.cfg.goal as { count: number }).count - 1; s.items.push({ id: 9002, kind: 'firefly', x: s.x + 0.5, y: s.y } as (typeof s.items)[number]); }
    return { s, step: () => rocket.tick(s), bumps: () => s.hurt };
  } },
};

describe.each(Object.entries(CASES))('%s', (_name, c) => {
  it('lets the player out of what it was let into while safe, however soon the safety would end', () => {
    const g = c.set('mercy');
    play(8, g.step);
    expect(g.s.status).toBe('playing');
    expect(g.bumps()).toBe(0);
  });
  it('counts the last thing asked for when a bump comes in the very same step', () => {
    const g = c.set('tie');
    expect(g.step().map((e) => e.type)).toContain('win');
    expect(g.s.status).toBe('won');
    expect(g.bumps()).toBe(0);
  });
});

it('rocket: hanging still inside a burr is no hiding place, the safety ends in time', () => {
  const s = rocket.createGame(rocketCfg.configFromLevel(levelOf(ROCKET, 'fireflies')));
  play(30, () => { rocket.setThrust(s, true, true); rocket.tick(s); });
  s.burrs.length = 0;
  s.spare = 1;
  let n = 0;
  for (; n < 600 && s.status === 'playing'; n++) { s.burrs.length = 0; s.burrs.push({ id: 9001, x: s.x, cy: s.y, amp: 0, phase: 0, rate: 0 }); rocket.tick(s); }
  expect(s.status).toBe('lost');
  expect(n).toBeGreaterThan(100);
});

it('hills: the last acorn taken on the roof wins the drive', () => {
  const s = hills.createGame(hillsCfg.configFromLevel(levelOf(HILLS, 'acorns')));
  play(30, () => hills.tick(s));
  s.items.length = 0;
  Object.assign(s, { acorns: (s.cfg.goal as { count: number }).count - 1, roofMs: 700, a: Math.PI, y: hills.groundAt(s.land, s.x) - 0.55, vx: 0, vy: 0 });
  s.items.push({ id: 9001, kind: 'acorn', x: s.x + 0.2, y: s.y } as (typeof s.items)[number]);
  hills.tick(s);
  expect(s.status).toBe('won');
});

describe('guardians', () => {
  const stage = (i: number) => guards.createGame(guardCfg.configFromLevel(GUARDIANS[i]!));
  it('a pebble the rocket was let through while it blinked does not bump it as the blinking ends', () => {
    const s = stage(8);
    play(30, () => guards.tick(s));
    Object.assign(s.hazards[0]!, { on: true, kind: 'pebble', x: s.rocket.x, y: s.rocket.y - 0.3, px: 0, py: 0, vx: 0, vy: 1.2, r: 0.3, t: 0 });
    s.rocket.safe = 3;
    play(12, () => guards.tick(s));
    expect(s.bumps).toBe(0);
    expect(s.rocket.safe).toBeGreaterThan(0);
  });
  it('a flash over an empty sky, or with none left, only blinks: nothing is spent, and it says so', () => {
    const s = stage(0);
    play(5, () => guards.tick(s));
    for (const e of s.enemies) e.on = false;
    const flashes = s.rocket.flashes = 2;
    guards.flash(s);
    expect(guards.tick(s).map((e) => e.type)).toContain('noflash');
    expect(s.rocket.flashes).toBe(flashes);
    s.rocket.flashes = 0;
    Object.assign(s.hazards[0]!, { on: true, kind: 'pebble', x: 2, y: 2, vx: 0, vy: 0, r: 0.3, t: 0 });
    play(15, () => guards.tick(s));
    guards.flash(s);
    expect(guards.tick(s).map((e) => e.type)).toContain('noflash');
    expect(s.hazards[0]!.on).toBe(true);
  });
  it('the snow globe slows a big cloud’s moves as it slows what they send down', () => {
    const at = GUARDIANS.findIndex((l) => l.boss);
    /** Steps until the big cloud has come to step 60 of its move. */
    const steps = (slow: boolean): number => {
      const s = stage(at);
      s.wave = s.cfg.waves!.length - 2;
      let n = 0;
      for (; n < 60_000 && !(s.boss && s.boss.t >= 60); n++) {
        s.rocket.safe = 9;
        for (const e of s.enemies) if (e.on && e.kind !== 'boss' && e.st !== 'happy') e.hp = 0.001;
        if (s.boss && s.boss.t === 0) n = 0;
        if (slow && s.boss) s.power.slow = 100 + (s.step % 2);
        guards.tick(s);
      }
      return n;
    };
    expect(steps(true)).toBeGreaterThanOrEqual(steps(false) * 2 - 4);
  });
  it('the raindrops still falling as the last wave ends are kept', () => {
    const s = stage(0);
    play(5, () => guards.tick(s));
    while (s.pause > 0) guards.tick(s);
    s.wave = s.cfg.waves!.length - 1;
    s.left = 0;
    for (const e of s.enemies) e.on = false;
    Object.assign(s.picks[0]!, { on: true, kind: 'drop', x: 1, y: 3, px: 1, py: 3, vy: 2 });
    const drops = s.drops;
    for (let i = 0; i < 200 && s.status === 'playing'; i++) { if (!s.picks[0]!.on) break; s.picks[0]!.y = 3; guards.tick(s); }
    expect(s.status).toBe('won');
    expect(s.drops).toBe(drops + 1);
  });
});

it('splash: a Mudling that dimmed the hero is edged away while the hero is safe', () => {
  const s = splash.createGame(splashCfg.configFromLevel(SPLASH[0]!));
  for (let i = 0; i < 400 && !s.muds.some((m) => m.state === 'idle'); i++) splash.tick(s);
  const m = s.muds.find((o) => o.state === 'idle')!;
  s.muds.length = 0; s.muds.push(m);
  s.hero.safe = 60;
  const h = s.hero;
  m.x = h.x + 0.1; m.y = h.y;
  const shine = h.shine;
  play(62, () => { m.state = 'idle'; m.t = 99; splash.tick(s); });
  expect(Math.hypot(m.x - h.x, m.y - h.y)).toBeGreaterThan(m.r + 0.3);
  expect(h.shine).toBe(shine);
});
