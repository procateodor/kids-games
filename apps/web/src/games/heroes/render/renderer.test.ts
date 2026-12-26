import { beforeAll, describe, expect, it } from 'vitest';
import { newFace } from '../../kit/cast';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { GRUMP_IDS, HERO_IDS } from '../engine/data';
import { GONE_STEPS, HERO_X, RIVAL_X, bestTeam, createGame, ready, release, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { EMPTY_SAVE, applyRewards, teamOf, type Save } from '../engine/save';
import { spend } from '../engine/sim';
import type { GameEvent, HeroId } from '../engine/types';
import { Acts } from './acts';
import { drawBoss, drawGrump, drawHero, famSign, hasHeroArt, wantFarArt, wantHeroArt, wantLife } from './art';
import { drawBackdrop } from './backdrop';
import { drawGear } from './gearArt';
import { readPalette } from './palette';
import { HeroesRenderer, STAGGER_MOST } from './renderer';

/** A 2D context that does nothing but note its calls (jsdom has no 2D canvas). */
function fakeContext() {
  const calls: Array<[string, number[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 80 }) : (...a: number[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}
function fakeCanvas() {
  const f = fakeContext();
  const canvas = { width: 0, height: 0, getContext: () => f.ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls: f.calls };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 0, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new HeroesRenderer(f.canvas, readPalette(document.body)), ...f }; };

beforeAll(async () => {
  // (the second canvas a browser gives for the backdrop: none here, so the land is painted straight on)
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  await wantHeroArt();
  await wantFarArt();
  await wantLife();
});

describe('the field’s shape', () => {
  // the board's box under the bar, and the room the portraits take at its bottom
  const SCREENS = [
    ['a phone held upright', 390, 724, 132], ['a small phone upright', 320, 470, 124], ['a phone on its side', 844, 334, 78], ['a small phone on its side', 568, 264, 78],
    ['a tablet', 820, 1060, 140], ['a desktop', 1280, 730, 80],
  ] as const;

  it('a hero or a Grump is at least 40 px tall on every screen, and all three rows stand above the portraits', () => {
    for (const [name, w, h, room] of SCREENS) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      r.setRooms(0, room);
      expect(r.size, name).toBeGreaterThanOrEqual(40);
      expect(r.rows[2], name).toBeLessThanOrEqual(h - room);
      // the top row's heads and bars are in the box (the ears may reach under the bar's fade)
      expect(r.rows[0] - r.size * 1.3, name).toBeGreaterThanOrEqual(-8);
      expect(r.rows[1] - r.rows[0], name).toBeGreaterThanOrEqual(r.size * 0.5);
      expect(r.horizon, name).toBeLessThan(r.rows[0]);
    }
  });

  it('both teams stand inside the box at their places, the heroes left of the Grumps', () => {
    for (const [name, w, h, room] of SCREENS) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      r.setRooms(0, room);
      for (let lane = 0; lane < 3; lane++) {
        expect(r.px(HERO_X[0], lane) - r.size * 0.5, name).toBeGreaterThanOrEqual(0);
        expect(r.px(RIVAL_X[2], lane) + r.size * 0.6, name).toBeLessThanOrEqual(w + 1);
        expect(r.px(HERO_X[2], lane), name).toBeLessThan(r.px(RIVAL_X[0], lane));
      }
    }
  });

  it('comes closer while only a few are on the field: taller, spread over the meadow, everyone whole and clear of the portraits; it eases there, and a full field is seen whole', () => {
    for (const [name, w, h, room] of SCREENS) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      r.setRooms(0, room);
      const size = r.size; const horizon = r.horizon;
      const s = createGame(configFromLevel(levelById('u1-1')!));
      bestTeam(s); ready(s);
      let now = 0; let last = r.size;
      for (let i = 0; i < 60 * 9; i++) {
        tick(s); r.draw(s, 1, now += 16.7);
        expect(Math.abs(r.size - last), name).toBeLessThan(size * 0.04);
        last = r.size;
      }
      if (h > w) expect(r.size, name).toBeGreaterThan(size * 1.25);
      expect(r.horizon, name).toBe(horizon);
      for (const u of s.units) {
        if (!u.alive) continue;
        expect(r.py(u.y), name).toBeLessThanOrEqual(h - room);
        expect(r.py(u.y), name).toBeGreaterThan(horizon);
        expect(r.py(u.y) - r.size * 1.4, name).toBeGreaterThanOrEqual(-8);
        expect(r.spot(u.x, u.y, u.id), name).toBeGreaterThanOrEqual(r.size * 0.4);
        expect(r.spot(u.x, u.y, u.id), name).toBeLessThanOrEqual(w - r.size * 0.4);
      }
      const full = createGame(configFromLevel(levelById('u12-8')!));
      bestTeam(full); ready(full); r.reset();
      for (let i = 0; i < 60; i++) { tick(full); r.draw(full, 1, now += 16.7); }
      expect(r.size, name).toBe(size);
    }
  });

  it('glides into its new room when the placing card comes and goes, everyone together; with the motion off it is there at once', () => {
    for (const calm of [false, true]) {
      const { r } = make();
      r.reducedMotion = calm;
      r.resize(390, 660, 2, BLEED);
      const s = createGame(configFromLevel(levelById('u1-1')!));
      let now = 1000;
      r.draw(s, 1, now);
      const was = [r.size, r.rows[0], r.rows[2]];
      r.setRooms(0, 340);
      r.draw(s, 1, now += 16);
      const first = [r.size, r.rows[0], r.rows[2]];
      for (let i = 0; i < 20; i++) r.draw(s, 1, now += 16);
      const then = [r.size, r.rows[0], r.rows[2]];
      expect(Math.abs(then[2]! - was[2]!)).toBeGreaterThan(40);
      if (calm) expect(first).toEqual(then);
      else {
        expect(Math.abs(first[2]! - was[2]!)).toBeLessThan(Math.abs(then[2]! - was[2]!) * 0.3);
        expect(first[2]).not.toBe(was[2]);
      }
    }
  });

  it('slides across after a team that a big Grump has driven to the edge: everyone whole with their bar, the crowd in the middle; it glides there (D-233)', () => {
    const { r } = make();
    r.resize(390, 724, 2, BLEED);
    r.setRooms(0, 132);
    const s = createGame(configFromLevel(levelById('u2-8')!));
    bestTeam(s); ready(s);
    const whole = r.x0;
    let now = 0;
    const draw = (frames: number) => { for (let i = 0; i < frames; i++) r.draw(s, 1, (now += 16)); };
    draw(2);
    const before = r.x0;
    for (const u of s.units) { u.x = u.px = u.side ? (u.boss >= 0 ? 3 : 3.4) : 0.6 + 0.3 * u.slot; }
    draw(1);
    expect(Math.abs(r.x0 - before)).toBeLessThan(6);
    draw(300);
    for (const u of s.units) if (u.alive && !u.side) expect(r.px(u.x, u.y), u.hero).toBeGreaterThan(r.size * 0.9);
    const xs = s.units.filter((u) => u.alive).map((u) => r.px(u.x, 1));
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(195, 0);
    // a team spread over the whole field is seen as before
    for (const u of s.units) u.x = u.px = u.side ? 11 : 1;
    draw(400);
    expect(r.x0).toBeCloseTo(whole, 0);
  });

  it('staggers sideways the heroes who come to stand in one place, so nobody nearer hides the one behind: on a phone held sideways too', () => {
    let seen = 0;
    for (const [name, w, h, room] of SCREENS) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      r.setRooms(0, room);
      const s = createGame(configFromLevel(LEVELS[7]!));
      ready(s);
      const heroes = s.units.filter((u) => u.side === 0).slice(0, 3);
      const grump = s.units.find((u) => u.side === 1)!;
      expect(heroes).toHaveLength(3);
      const put = (u: (typeof s.units)[number], x: number, y: number) => { u.x = x; u.px = x; u.y = y; u.py = y; };
      // at their own places, a row each: nobody moves
      heroes.forEach((u, i) => put(u, 3, i));
      put(grump, 9, 1);
      const apart = [...r.stagger([heroes[0]!, grump, heroes[1]!, heroes[2]!], 1)];
      expect(apart[0], name).toBeCloseTo(apart[2]! + r.px(3, 0) - r.px(3, 1), 5);
      expect(apart[1], name).toBeGreaterThan(apart[2]!);
      // all three at one Grump: as close as the stage lets them stand
      put(heroes[0]!, 6, 0.6); put(heroes[1]!, 6, 1); put(heroes[2]!, 6, 1.4);
      put(grump, 7, 1);
      const order = [heroes[0]!, grump, heroes[1]!, heroes[2]!];
      const alone = [...r.stagger([heroes[2]!], 1)][0]!;
      const there = [...r.stagger([grump], 1)][0]!;
      const at = [...r.stagger(order, 1)];
      // the nearest stays, the Grump stays; the two behind step aside to the left, each clear of the one in front
      expect(at[3], name).toBe(alone);
      expect(at[1], name).toBe(there);
      // every pair of heroes: half a body apart across, or the nearer one's head under the other's feet
      const where = [[at[0]!, 0.6], [at[2]!, 1], [at[3]!, 1.4]] as const;
      const gap = r.rows[1] - r.rows[0];
      let aside = 0;
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        const across = Math.abs(where[i]![0] - where[j]![0]);
        const down = (where[j]![1] - where[i]![1]) * gap;
        expect(across >= r.size * 0.5 || down >= r.size * 0.9, `${name} ${i} ${j}: ${across} ${down}`).toBe(true);
        if (across >= r.size * 0.5) aside++;
      }
      // (where the rows are close, a phone held sideways, somebody did step aside)
      if (gap * 0.4 < r.size * 0.7) { seen++; expect(aside, name).toBeGreaterThanOrEqual(1); }
      for (const x of at) expect(x, name).toBeGreaterThanOrEqual(r.size * 0.4);
      expect(alone - at[0]!, name).toBeLessThanOrEqual(r.size * STAGGER_MOST + r.size * 0.4);
      // and smoothly: a small step is a small change in the picture
      put(heroes[1]!, 6.02, 1.01);
      const next = [...r.stagger(order, 1)];
      for (let i = 0; i < at.length; i++) expect(Math.abs(next[i]! - at[i]!), name).toBeLessThan(r.size * 0.25);
      // someone resting is left where it sat down
      heroes[0]!.alive = false;
      expect([...r.stagger(order, 1)][0], name).toBe([...r.stagger([heroes[0]!], 1)][0]);
    }
    // both phones held sideways are among them
    expect(seen).toBeGreaterThanOrEqual(2);
  });

  it('what a hero throws leaves the hero that is seen and arrives, at the body that is seen, as its move lands; whoever is pushed glides', () => {
    const { r, calls } = make();
    r.resize(390, 724, 1);
    r.setRooms(0, 132);
    const s = createGame(configFromLevel(LEVELS[2]!, { ...teamOf(EMPTY_SAVE), roster: [{ id: 'tup', stars: 1 }, { id: 'martinel', stars: 1 }, { id: 'zuzu', stars: 1 }, { id: 'lulu', stars: 1 }] }));
    ready(s);
    /** The thing in the air in the last picture, if there is one: across. */
    let ball: number | null = null;
    let from = 0;
    let landed = 0;
    let at = 1000;
    for (let i = 0; i < 1500 && landed < 6 && s.status === 'playing'; i++) {
      const moves = tick(s).filter((e) => e.type === 'move' && e.role === 'toss').map((e) => ({ ...e }));
      for (const e of moves) if (e.type === 'move') {
        landed++;
        expect(ball, 'in the air before its move lands').not.toBeNull();
        expect(Math.abs(ball! - r.spot(e.tx, e.ty, e.to))).toBeLessThan(r.size * 0.2);
        expect(Math.abs(from - r.spot(e.x, e.y, e.from))).toBeLessThan(r.size * 0.4);
      }
      calls.length = 0;
      r.draw(s, 1, at += 17);
      const now = calls.filter(([k, a]) => k === 'arc' && Math.abs(a[2]! - r.size * 0.1) < 1e-9);
      if (now.length && ball === null) from = now[0]![1][0]!;
      ball = now.length ? now[0]![1][0]! : null;
    }
    expect(landed).toBeGreaterThanOrEqual(3);
    // a gust: three steps of the field at once (on a full field: the picture follows a few, and would hide how far)
    const full = createGame(configFromLevel(levelById('u12-8')!));
    bestTeam(full); ready(full); r.reset();
    for (let i = 0; i < 60; i++) { tick(full); r.draw(full, 1, at += 17); }
    const u = full.units.find((o) => o.side === 1 && o.alive && o.boss < 0)!;
    const before = r.spot(u.x, u.y, u.id);
    u.x = u.px = Math.max(1, u.x - 3);
    let was = before;
    for (let i = 0; i < 60; i++) {
      r.draw(full, 1, at += 17);
      const x = r.spot(u.x, u.y, u.id);
      expect(Math.abs(x - was)).toBeLessThan(r.size * 0.5);
      was = x;
    }
    expect(Math.abs(was - before)).toBeGreaterThan(r.size);
  });

  it('while the team is being placed three Grumps in one row stand in three columns, beside the card on a phone held sideways too', () => {
    const { r } = make();
    r.resize(844, 390, 2, BLEED);
    r.setRooms(490, 0);
    const s = createGame(configFromLevel(LEVELS.find((l) => l.rivals.filter((o) => o.lane === 1).length === 3)!));
    const row = s.units.filter((u) => u.side === 1 && u.y === 1).sort((a, b) => a.x - b.x);
    expect(row).toHaveLength(3);
    const at = [...r.stagger(row, 1, true)];
    for (let i = 1; i < 3; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThan(r.size * 0.6);
  });

  it('a Grump another would cover steps aside to the right, as heroes do to the left; a boss stays', () => {
    let seen = 0;
    for (const [name, w, h, room] of SCREENS) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      r.setRooms(0, room);
      const s = createGame(configFromLevel(LEVELS[1]!));
      ready(s);
      const [back, front] = s.units.filter((u) => u.side === 1);
      const put = (u: (typeof s.units)[number], x: number, y: number) => { u.x = x; u.px = x; u.y = y; u.py = y; };
      put(back!, 7, 1); put(front!, 7, 1.3);
      const own = [...r.stagger([back!], 1)][0]!;
      const at = [...r.stagger([back!, front!], 1)];
      expect(at[0], name).toBeGreaterThanOrEqual(own);
      expect(at[0]! - own, name).toBeLessThanOrEqual(r.size);
      expect(at[1], name).toBe([...r.stagger([front!], 1)][0]);
      if ((r.rows[1] - r.rows[0]) * 0.3 < r.size * 0.5) { seen++; expect(at[0]! - at[1]!, name).toBeGreaterThanOrEqual(r.size * 0.3); }
      back!.boss = 0;
      expect([...r.stagger([back!, front!], 1)][0], name).toBe([...r.stagger([back!], 1)][0]);
    }
    expect(seen).toBeGreaterThanOrEqual(2);
  });

  it('bars of a crowd do not lie over one another: the one behind glides to just above the nearer one, and back', () => {
    const { r } = make();
    r.resize(390, 724, 2, BLEED);
    r.setRooms(0, 132);
    const S = r.size;
    const frame = (x: number) => { r.bars.length = 0; return [r.clear(1, 200, 300, S * 0.86, 0.05), r.clear(2, x, 296, S * 0.86, 0.05)] as const; };
    const first = frame(204);
    for (let i = 0; i < 60; i++) frame(204);
    const [near, behind] = frame(204);
    expect(near).toBeCloseTo(300, 3);
    expect(near - behind).toBeGreaterThanOrEqual(S * 0.2);
    // (not in one jump)
    expect(296 - first[1]).toBeLessThan((296 - behind) * 0.6);
    // clear of each other: back at its own height
    for (let i = 0; i < 60; i++) frame(200 + S * 2);
    expect(frame(200 + S * 2)[1]).toBeCloseTo(296, 1);
  });

  it('keeps the field beside the grid’s card on a wide screen, and above it on an upright one', () => {
    const wide = make();
    wide.r.resize(844, 334, 2, BLEED);
    wide.r.setRooms(480, 0);
    expect(wide.r.px(HERO_X[0], 2) - wide.r.size * 0.5).toBeGreaterThanOrEqual(480 - 1);
    expect(wide.r.size).toBeGreaterThanOrEqual(40);
    const tall = make();
    tall.r.resize(390, 724, 2, BLEED);
    tall.r.setRooms(0, 440);
    expect(tall.r.rows[2]).toBeLessThanOrEqual(724 - 440);
    expect(tall.r.size).toBeGreaterThanOrEqual(40);
    // and the room is given back
    tall.r.setRooms(0, 0);
    expect(tall.r.rows[2]).toBeGreaterThan(724 - 440);
  });
});

describe('the picture of a match', () => {
  const grown = (): Save => { let s: Save = EMPTY_SAVE; for (let i = 0; i < 96; i++) s = spend(applyRewards(s, { stage: i + 1, won: true, stars: 3 }).save); return s; };

  it('draws the placing, a whole stage with its specials, and its end, calmly too', () => {
    for (const calm of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = calm;
      r.resize(844, 334, 2, BLEED);
      r.setRooms(0, 78);
      r.setNames({ tup: 'Salt-tumbă' });
      const s = createGame(configFromLevel(LEVELS[7]!));
      r.reset();
      r.draw(s, 0, 0);
      const placing = calls.length;
      expect(placing).toBeGreaterThan(50);
      let now = 0;
      const seen = new Set<string>();
      for (let i = 0; i < 12000 && s.status === 'playing'; i++) {
        botMove(s);
        const events = tick(s);
        for (const e of events) seen.add(e.type);
        r.onEvents(events, now);
        now += 1000 / 60;
        if (i % 7 === 0) r.draw(s, 0.5, now);
      }
      expect(s.status).not.toBe('playing');
      expect(seen.has('special')).toBe(true);
      // nothing is left in the air once the stage is over: no number rises, no banner shows
      calls.length = 0;
      r.draw(s, 1, now + 16);
      expect(calls.some(([k, a]) => k === 'fillText' && String(a[0]) !== 'z')).toBe(false);
    }
  });

  it('draws a late boss with a grown team, and the tower', () => {
    const { r, calls } = make();
    r.resize(390, 724, 3, BLEED);
    r.setRooms(0, 132);
    const save = grown();
    for (const s of [createGame(configFromLevel(LEVELS[95]!, teamOf(save))), createGame(configForEndless('classic', 5, teamOf(save)))]) {
      r.reset();
      let now = 0;
      for (let i = 0; i < 2400 && s.status === 'playing'; i++) {
        botMove(s);
        r.onEvents(tick(s), now);
        now += 1000 / 60;
        if (i % 5 === 0) r.draw(s, 0.3, now);
      }
      expect(calls.length).toBeGreaterThan(1000);
    }
  });
});

describe('a special is seen', () => {
  /** A hero's special let go in a match, with friends and three Grumps about it: the match and what the step reported. */
  const cast = (id: HeroId, speed: 1 | 2 = 1) => {
    const roster = [id, ...(['martinel', 'tup', 'ilinca'] as const).filter((x) => x !== id)].map((x) => ({ id: x, stars: 1 }));
    const base = configFromLevel(LEVELS[20]!);
    const s = createGame({ ...base, boss: -1, rivals: [{ kind: 'ghem', col: 0, lane: 1 }, { kind: 'ghem', col: 0, lane: 0 }, { kind: 'plici', col: 2, lane: 2 }], team: { ...base.team, roster, level: 10 } });
    ready(s);
    for (let i = 0; i < 240; i++) tick(s);
    for (const u of s.units) if (!u.side) u.hp = u.max * 0.5;
    const u = s.units.find((o) => o.hero === id)!;
    u.spark = 100;
    s.speed = speed;
    expect(release(s, u.slot), id).toBe(true);
    return { s, u, events: [...tick(s)] };
  };
  const EFFECT = new Set(['cheer', 'restore', 'cloud', 'gone', 'wake', 'hush']);
  const effects = (events: readonly GameEvent[]): number => events.filter((e) => EFFECT.has(e.type)).length;
  const stage = () => {
    const told: Array<[string, number]> = [];
    const acts = new Acts({ size: 48, font: 'x', spot: (x) => x * 30, py: (y) => 300 + y * 60, onEvents: (list, now) => { for (const e of list) told.push([e.type, now]); } });
    return { acts, told };
  };

  it('every hero does what its special is called, and what it did is told as it lands, all of it, once', () => {
    for (const id of HERO_IDS) {
      const { s, u, events } = cast(id);
      const { acts, told } = stage();
      const { ctx, calls } = fakeContext();
      const pal = readPalette(document.body);
      acts.frame(s, 984, false);
      const first = acts.start(events, 1000, false);
      expect(effects(events), id).toBeGreaterThan(0);
      expect(effects(first), id).toBe(0);
      expect(first[0], id).toMatchObject({ type: 'special', hero: id });
      expect(acts.holds(events.flatMap((e) => ('to' in e ? [e.to] : []))[0]!), id).toBe(true);
      const pose = { dx: 0, dy: 0, row: 0, k: 1, turn: 0, mood: 0 };
      let drawn = 0;
      for (let now = 1000; now < 4200; now += 16) {
        acts.frame(s, now, false);
        calls.length = 0;
        acts.under(ctx, now, pal, 0, 0, 390, 700);
        acts.air(ctx, now, pal);
        expect(calls.every(([, a]) => a.every((v) => typeof v !== 'number' || Number.isFinite(v))), id).toBe(true);
        drawn = Math.max(drawn, calls.length);
        acts.pose(u.id, pose, now);
      }
      expect(told.length, id).toBe(effects(events));
      // (a moment to see it coming, and none waits longer than a second and a half)
      expect(Math.min(...told.map(([, at]) => at)), id).toBeGreaterThanOrEqual(1150);
      expect(Math.max(...told.map(([, at]) => at)), id).toBeLessThanOrEqual(2500);
      // a picture of its own, over and gone at the end
      expect(drawn, id).toBeGreaterThan(12);
      expect(calls.length, id).toBe(0);
      expect(acts.busy(u.id), id).toBe(false);
    }
  });

  it('the juggler\'s last ball lands on a Grump that is still there at double speed, and at the game\'s own speed the balls keep their time', () => {
    for (const speed of [1, 2] as const) {
      const { s, u, events } = cast('lulu', speed);
      // (all of them cheered up by it: they leave as the special goes)
      const hit = [...new Set(events.flatMap((e) => (e.type === 'cheer' ? [e.to] : [])))];
      expect(hit.length).toBeGreaterThan(1);
      const gone = s.units.filter((o) => hit.includes(o.id));
      for (const o of gone) { o.alive = false; o.hp = 0; o.goneT = GONE_STEPS; }
      const { acts, told } = stage();
      acts.frame(s, 984, false);
      acts.start(events, 1000, false);
      for (let now = 1000; now < 2400; now += 16) {
        const before = told.length;
        acts.frame(s, now, false);
        if (told.length > before) for (const o of gone) expect(o.goneT, `speed ${speed} at ${now}`).toBeGreaterThanOrEqual(GONE_STEPS * 0.25);
        for (const o of gone) o.goneT -= speed;
      }
      expect(told.length).toBe(effects(events));
      expect(acts.busy(u.id)).toBe(false);
      const times = [...new Set(told.map(([, at]) => at))];
      if (speed === 1) expect(times[1]! - times[0]!).toBeGreaterThan(70);
    }
  });

  it('where motion is reduced all of it is told at once, the hero stays in its place and one still picture fades', () => {
    for (const id of HERO_IDS) {
      const { s, u, events } = cast(id);
      const { acts, told } = stage();
      const { ctx, calls } = fakeContext();
      acts.frame(s, 984, true);
      expect(effects(acts.start(events, 1000, true)), id).toBe(effects(events));
      acts.frame(s, 1200, true);
      acts.air(ctx, 1200, readPalette(document.body));
      acts.under(ctx, 1200, readPalette(document.body), 0, 0, 390, 700);
      expect(calls.length, id).toBeGreaterThan(4);
      expect(acts.pose(u.id, { dx: 0, dy: 0, row: 0, k: 1, turn: 0, mood: 0 }, 1200), id).toBe(false);
      expect(told, id).toEqual([]);
    }
  });

  it('nothing is told any more once the run is over, but for the Grumps who leave', () => {
    const { s, events } = cast('tup');
    const { acts, told } = stage();
    acts.frame(s, 984, false);
    acts.start([...events, { type: 'gone', id: events.flatMap((e) => ('to' in e ? [e.to] : []))[0]!, x: 5, y: 1, grump: 'ghem', boss: -1, fam: 0, points: 10 }], 1000, false);
    acts.over();
    for (let now = 1000; now < 3000; now += 16) acts.frame(s, now, false);
    expect(told.map(([type]) => type)).toEqual(['gone']);
  });
});

describe('the art', () => {
  it('has a picture for every hero, Grump, boss, land and piece of gear', () => {
    const pal = readPalette(document.body);
    const f = newFace();
    for (const id of HERO_IDS) {
      const { ctx, calls } = fakeContext();
      expect(hasHeroArt(id)).toBe(true);
      drawHero(ctx, id, 0, 0, 60, f, 100, pal);
      expect(calls.length, id).toBeGreaterThan(8);
    }
    const sketch = (calls: [string, unknown[]][]): string => calls.map(([k, a]) => `${k}${a.map((n) => (typeof n === 'number' ? n.toFixed(1) : '')).join(',')}`).join(';');
    const outlines = new Set<string>();
    const plain = (() => { const { ctx, calls } = fakeContext(); drawGrump(ctx, 'mini', 20, 0, pal, 0); return calls.length; })();
    for (const kind of GRUMP_IDS) {
      for (const mood of [0, 1, 2] as const) {
        const { ctx, calls } = fakeContext();
        drawGrump(ctx, kind, 20, mood, pal, 250);
        expect(calls.length, kind).toBeGreaterThan(10);
        // told apart in grey and small: the outline, every point of it before the first fill, is the kind's own
        if (mood === 0) outlines.add(sketch(calls.slice(0, calls.findIndex(([k], i) => k === 'fill' && calls.slice(0, i).filter(([f]) => f === 'fill').length === 1))));
      }
    }
    expect(outlines.size).toBe(GRUMP_IDS.length);
    for (let i = 0; i < 12; i++) {
      const boss = fakeContext();
      drawBoss(boss.ctx, i, 40, 0, pal, 0);
      expect(boss.calls.length).toBeGreaterThan(plain);
      const land = fakeContext();
      drawBackdrop(land.ctx, i, { l: 0, t: 0, r: 400, b: 300 }, 160, 48, pal);
      expect(land.calls.length).toBeGreaterThan(12);
    }
    const seen = new Set<string>();
    for (let slot = 0; slot < 5; slot++) for (let tier = 0; tier <= 5; tier++) {
      const { ctx, calls } = fakeContext();
      drawGear(ctx, slot, tier, 48, pal);
      expect(calls.length).toBeGreaterThan(6);
      seen.add(sketch(calls));
    }
    // (thirty different pictures: each slot at each tier, and its outline)
    expect(seen.size).toBe(30);
    for (const fam of [0, 1, 2, 3] as const) { const { ctx, calls } = fakeContext(); famSign(ctx, fam, 0, 0, 8, pal); expect(calls.length).toBeGreaterThan(4); }
  });
});
