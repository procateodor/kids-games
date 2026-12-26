import { beforeAll, describe, expect, it, vi } from 'vitest';
import { CollectibleSprites } from '../../kit/collectibles';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { configFromLevel } from '../engine/config';
import { ARRIVE_STEPS, SLOTS, createGame, feed, pickTool, pointAt, press, tick, trayTools } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { GameEvent, GameState } from '../engine/types';
import { LOOKS } from '../looks';
import { readPalette } from './palette';
import { CareRenderer } from './renderer';

// jsdom has no 2D canvas: the treats' sprites stay blank, and the picture is drawn on the canvas below
beforeAll(() => {
  // (nor a Path2D: what is seen from the window is made of them)
  globalThis.Path2D ??= class {} as unknown as typeof Path2D;
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** A canvas whose 2D context does nothing but note its calls, and any number handed to it that is not one. */
function fakeCanvas() {
  const calls: Array<[string, unknown[]]> = [];
  const bad: string[] = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => {
      calls.push([String(k), a]);
      if (a.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad.push(`${String(k)}(${a.join(', ')})`);
    }),
    set: (t, k, v) => {
      if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${String(k)} = ${v}`);
      t[k] = v;
      return true;
    },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls, bad };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 0, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new CareRenderer(f.canvas, readPalette(document.body)), ...f }; };
const game = (id: string, seed?: number): GameState => createGame(configFromLevel(levelById(id)!, seed));

/** The boards the game is played on: a phone upright and sideways, a small phone, a tablet both ways, a desktop. */
const BOXES = [[390, 700], [844, 300], [320, 470], [768, 900], [1024, 680], [1280, 700], [667, 290]] as const;

describe('Bath Time’s picture', () => {
  it('fits the friend, its ears and the tub in the room beside the tray, at any shape', () => {
    for (const [w, h] of BOXES) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      const upright = h >= w * 0.9;
      // the room: above the tray upright, left of its keys sideways
      const room = upright ? { w, h: h - (r.keyR * 2 + 26) } : { w: Math.min(r.slotAt(0, 4).x, r.slotAt(2, 4).x) - r.keyR, h };
      // the friend: about three fifths of the room's shorter side across its body, never off the room
      expect(r.unit).toBeGreaterThan(10);
      expect(r.unit * 2).toBeLessThanOrEqual(Math.min(room.w, room.h) * 0.62);
      expect(r.cx - 1.65 * r.unit).toBeGreaterThanOrEqual(0);
      expect(r.cx + 1.65 * r.unit).toBeLessThanOrEqual(room.w);
      expect(r.cy - 2.07 * r.unit).toBeGreaterThanOrEqual(0);
      expect(r.cy + 1.68 * r.unit).toBeLessThanOrEqual(room.h + 1);
      // every place a spot may lie is in the room, for every friend
      for (const slots of Object.values(SLOTS)) {
        for (const [x, y, rad] of slots) {
          expect(r.boardX(x) - rad * r.unit).toBeGreaterThan(0);
          expect(r.boardX(x) + rad * r.unit).toBeLessThan(room.w);
          expect(r.boardY(y) - rad * r.unit).toBeGreaterThan(0);
          expect(r.boardY(y) + rad * r.unit).toBeLessThan(room.h);
        }
      }
    }
  });

  it('lays big round keys on the tray, apart from each other and inside the box: along the bottom upright, at the side sideways', () => {
    for (const [w, h] of BOXES) {
      const { r } = make();
      r.resize(w, h, 1);
      const upright = h >= w * 0.9;
      // a key is drawn 3 px inside its place: 72 CSS px and more on any phone from 360 px up, a little under on the smallest
      expect((r.keyR - 3) * 2).toBeGreaterThanOrEqual(w === 320 ? 68 : 72);
      for (const n of [1, 2, 3, 4]) {
        const at = Array.from({ length: n }, (_, i) => ({ ...r.slotAt(i, n) }));
        for (const p of at) {
          expect(p.x - r.keyR).toBeGreaterThanOrEqual(0);
          expect(p.x + r.keyR).toBeLessThanOrEqual(w);
          expect(p.y - r.keyR).toBeGreaterThanOrEqual(0);
          expect(p.y + r.keyR).toBeLessThanOrEqual(h);
          if (upright) expect(p.y).toBeGreaterThan(h - r.keyR * 2 - 26);
          else expect(p.x).toBeGreaterThan(w * 0.6);
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) expect(Math.hypot(at[i]!.x - at[j]!.x, at[i]!.y - at[j]!.y)).toBeGreaterThanOrEqual(r.keyR * 2);
      }
    }
  });

  it('says what lies under a finger: a tool, the board in the friend’s own units, a treat at supper', () => {
    for (const [w, h] of BOXES) {
      const { r } = make();
      r.resize(w, h, 1);
      const s = game('u2-4', 3);
      const tools = trayTools(s);
      expect(tools).toHaveLength(4);
      for (let i = 0; i < 4; i++) {
        const p = r.slotAt(i, 4);
        expect(r.hit(p.x, p.y, s)).toMatchObject({ kind: 'tool', i });
        // a little past the key's edge still takes it (small fingers), and no other key is there
        expect(r.hit(p.x + r.keyR * 0.9, p.y, s)).toMatchObject({ kind: 'tool', i });
      }
      const mid = r.hit(r.cx, r.cy, s);
      expect(mid.kind).toBe('board');
      expect(mid.x).toBeCloseTo(0);
      expect(mid.y).toBeCloseTo(0);
      const off = r.hit(r.cx + r.unit, r.cy - r.unit / 2, s);
      expect(off.kind).toBe('board');
      expect(off.x).toBeCloseTo(1);
      expect(off.y).toBeCloseTo(-0.5);
      expect(r.hit(r.boardX(0.5), r.boardY(-1), s).x).toBeCloseTo(0.5);
      expect(r.hit(r.boardX(0.5), r.boardY(-1), s).y).toBeCloseTo(-1);
      // the tray between its keys is neither
      expect(r.hit(w - 2, h - 2, s).kind).toBe('tray');
      // supper: the same places hold the treats, as many as the friend chooses from
      s.phase = 'feed';
      const n = s.friend.choices.length;
      for (let i = 0; i < n; i++) { const p = r.slotAt(i, n); expect(r.hit(p.x, p.y, s)).toMatchObject({ kind: 'food', i }); }
      // with only the next tool on the tray there is one key
      const one = game('u1-5');
      const p = r.slotAt(0, 1);
      expect(r.hit(p.x, p.y, one)).toMatchObject({ kind: 'tool', i: 0 });
    }
  });

  it('lays the room out by the box alone, whatever the margin, and paints the wash place to the screen’s edges', () => {
    const a = make(); a.r.resize(390, 600, 2);
    const b = make(); b.r.resize(390, 600, 2, BLEED);
    expect([b.r.unit, b.r.cx, b.r.cy, b.r.keyR]).toEqual([a.r.unit, a.r.cx, a.r.cy, a.r.keyR]);
    expect(b.r.slotAt(2, 4)).toEqual(a.r.slotAt(2, 4));
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (600 + 92) * 2]);
    b.r.draw(game('u1-1'), 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[0] === 0 && v[1] === -92 && v[2] === 390 && v[3] === 600 + 92)).toBe(true);
    expect(b.bad).toEqual([]);
  });

  it('draws whole baths in every wash place, with and without motion, upright and sideways, and never a number that is not one', () => {
    const ids = ['u1-8', 'u3-8', 'u4-8', 'u8-8'];
    let k = 0;
    for (const still of [false, true]) {
      for (const look of LOOKS) {
        const { r, calls, bad } = make();
        r.reducedMotion = still;
        r.touch = k % 2 === 0;
        r.setLook(look.id);
        const [w, h] = BOXES[k % BOXES.length]!;
        r.resize(w, h, 1, BLEED);
        const s = game(ids[k % ids.length]!, k + 1);
        k++;
        r.reset();
        let now = 0;
        const seen = new Set<string>();
        for (let i = 0; i < 60 * 120 && s.status === 'playing'; i++) {
          botMove(s);
          const ev = tick(s);
          now += 1000 / 60;
          for (const e of ev) seen.add(e.type);
          if (ev.length) r.onEvents(ev, s, now);
          if (i % 5 === 0) r.draw(s, 0.5, now);
        }
        expect(s.status).toBe('won');
        r.draw(s, 1, now + 16);
        r.draw(s, 1, now + 400);
        expect(calls.length).toBeGreaterThan(5000);
        expect(calls.some(([name]) => name === 'ellipse')).toBe(true);
        expect(bad).toEqual([]);
        for (const type of ['arrive', 'tool', 'work', 'stage', 'ask', 'fed', 'friend', 'won']) expect(seen, type).toContain(type);
      }
    }
  });

  it('draws what a bot never does: a wrong tool, a tool on another’s spot, a treat refused, the ring, the hints, the sun gone down', () => {
    for (const still of [false, true]) {
      const { r, calls, bad } = make();
      r.reducedMotion = still;
      r.resize(844, 300, 2, BLEED);
      const s = game('u3-1', 4);
      let now = 0;
      const all: GameEvent[] = [];
      const step = (n: number) => {
        for (let i = 0; i < n; i++) {
          const ev = tick(s);
          now += 1000 / 60;
          all.push(...ev);
          if (ev.length) r.onEvents(ev, s, now);
          if (i % 3 === 0) r.draw(s, 0.3, now);
        }
      };
      step(ARRIVE_STEPS);
      const sp = s.friend.spots.find((x) => x.kind === 'mud')!;
      // the towel on mud: a shake of the head, and the sponge pulses
      pickTool(s, 'towel'); pointAt(s, sp.x, sp.y); press(s, true); step(2); press(s, false); step(50);
      // the sponge on foam while mud is left: „here”
      pickTool(s, 'sponge');
      for (let i = 0; i < 4 && sp.stage === 0; i++) { pointAt(s, sp.x, sp.y); press(s, true); step(1); press(s, false); step(1); }
      step(40);
      pointAt(s, sp.x, sp.y); press(s, true); step(2); press(s, false); step(30);
      // the ring, on a spot
      s.ringOn = true; s.ring = 0; step(10);
      // the sun goes down while the child looks on (and the tool's hint comes)
      pickTool(s, 'brush');
      s.sunLeft = 30; step(60 * 9);
      // the bot does the bath; then a treat nobody asked for, the ring on the treats, and the hint after a long look
      for (let i = 0; i < 60 * 60 && s.phase !== 'feed'; i++) { botMove(s); step(1); }
      expect(s.phase).toBe('feed');
      const want = s.friend.choices.indexOf(s.friend.wants[0]!);
      feed(s, (want + 1) % s.friend.choices.length); step(30);
      s.ringOn = true; s.ring = 1; step(60 * 14);
      feed(s, want); step(200);
      r.draw(s, 1, now);
      for (const type of ['nope', 'elsewhere', 'sunset', 'refuse', 'fed', 'won']) expect(all.map((e) => e.type), type).toContain(type);
      expect(calls.some(([name]) => name === 'setLineDash')).toBe(true);
      expect(bad).toEqual([]);
      r.reset();
      r.draw(game('u4-3'), 0, now + 16);
      expect(bad).toEqual([]);
    }
  });

  it('a toy floats in the tub, clear of every spot there can be; touched it hops, falls back and lies still, and nothing in the game changes', () => {
    for (const [w, h] of BOXES) for (const look of LOOKS) {
      const { r, bad } = make();
      r.setLook(look.id);
      r.resize(w, h, 1);
      const { x, y, r: size } = r.toySpot();
      expect(x - size).toBeGreaterThanOrEqual(0);
      const s = game('u2-4', 3);
      expect(r.hit(x, y - size * 0.5, s).kind).toBe('board');
      for (const [who, slots] of Object.entries(SLOTS)) for (const [sx, sy, sr] of slots) {
        const dx = Math.max(0, Math.abs(r.boardX(sx) - x) - size * 1.15);
        const dy = Math.max(0, Math.abs(r.boardY(sy) - (y - size * 0.6)) - size * 0.9);
        expect(Math.hypot(dx, dy), `${who} ${look.id}`).toBeGreaterThan(sr * r.unit * 0.95);
      }
      const { toy } = r as unknown as { toy: { y: number; turn: number } };
      const before = JSON.stringify(s);
      expect(r.poke(r.cx, r.cy)).toBe(false);
      expect(r.poke(x + size * 0.4, y - size * 0.5)).toBe(true);
      let high = 0;
      for (let now = 0; now < 4000; now += 25) { r.draw(s, 0, now); high = Math.min(high, toy.y); }
      expect(high).toBeLessThan(-0.15);
      expect(high).toBeGreaterThan(-0.8);
      expect(Math.abs(toy.y) + Math.abs(toy.turn)).toBeLessThan(0.02);
      expect(JSON.stringify(s)).toBe(before);
      expect(bad).toEqual([]);
    }
  });

  it('a friend leaps in and the tub gives, water flies and the toy rides the wave; under reduced motion all stands', () => {
    for (const still of [false, true]) {
      const { r } = make();
      r.reducedMotion = still;
      r.resize(390, 700, 1);
      const s = game('u2-4', 3);
      const inside = r as unknown as { toy: { y: number }; give(now: number): number; sparks: { list?: unknown[] } };
      let now = 0;
      let moved = 0;
      let give = 0;
      for (let i = 0; i < ARRIVE_STEPS + 40; i++) { now += 17; r.onEvents(tick(s), s, now); r.draw(s, 0.5, now); moved = Math.max(moved, Math.abs(inside.toy.y)); give = Math.max(give, inside.give(now)); }
      if (still) expect([moved, give]).toEqual([0, 0]);
      else { expect(moved).toBeGreaterThan(0.08); expect(give).toBeGreaterThan(0.05); }
    }
  });

  it('mud gets smaller and smaller as it is rubbed, and the suds grow over it', () => {
    const { r, calls } = make();
    r.resize(390, 700, 1);
    const s = game('u1-1', 3);
    for (let i = 0; i < ARRIVE_STEPS + 30; i++) tick(s);
    const sp = s.friend.spots[0]!;
    /** The mud's round middle, as it is drawn with so much of the work done. */
    const middle = (work: number) => {
      sp.work = work;
      calls.length = 0;
      r.draw(s, 0, 5000 + work);
      return Math.max(...calls.filter(([k, a]) => k === 'arc' && Math.abs(Number(a[0]) - sp.x * r.unit) < 0.01 && Math.abs(Number(a[1]) - sp.y * r.unit) < 0.01).map(([, a]) => Number(a[2])));
    };
    const all = [0, 0.3, 0.6, 0.9].map(middle);
    for (let i = 1; i < all.length; i++) expect(all[i]!).toBeLessThan(all[i - 1]! * 0.95);
    expect(all[3]!).toBeGreaterThan(all[0]! * 0.6);
  });

  it('at the end of a level everybody washed in it comes to see, inside the picture, and a new run begins without them', () => {
    const def = LEVELS.find((l) => l.friends.length >= 3)!;
    const { r, bad, calls } = make();
    r.resize(390, 700, 1);
    const s = createGame(configFromLevel(def));
    const inside = r as unknown as { washed: string[] };
    let now = 0;
    for (let i = 0; i < 60 * 600 && s.status === 'playing'; i++) { botMove(s); now += 17; r.onEvents(tick(s), s, now); if (i % 20 === 0) r.draw(s, 0.5, now); }
    expect(s.status).toBe('won');
    expect(inside.washed).toHaveLength(def.friends.length);
    calls.length = 0;
    for (let i = 0; i < 20; i++) { now += 50; r.draw(s, 1, now); }
    expect(calls.length).toBeGreaterThan(1000);
    expect(bad).toEqual([]);
    r.reset();
    expect(inside.washed).toEqual([]);
  });

  it('draws every first step of every bath on a small phone', () => {
    const { r, bad } = make();
    r.resize(320, 470, 3, BLEED);
    for (const l of LEVELS) {
      const s = createGame(configFromLevel(l));
      r.reset();
      r.onEvents(tick(s), s, 16);
      r.draw(s, 0.5, 16);
      for (let i = 0; i < ARRIVE_STEPS + 2; i++) tick(s);
      r.draw(s, 0.5, 900);
    }
    expect(bad).toEqual([]);
  });
});

describe('the points that rise', () => {
  it('are told apart from the line round them, by day and by night', () => {
    const light = (c: string) => { const [a, b, d] = c.match(/[\d.]+/g)!.map(Number); return a! * 0.3 + b! * 0.59 + d! * 0.11; };
    for (const theme of ['light', 'dark']) {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      const pal = readPalette(document.body);
      expect(Math.abs(light(pal.inkText) - light(pal.popEdge)), theme).toBeGreaterThan(120);
    }
    document.documentElement.classList.remove('dark');
  });
});

describe('the food pictures come in a file of their own (D-225)', () => {
  it('draws the feast without them, and with them as soon as they are here', async () => {
    const draw = vi.spyOn(CollectibleSprites.prototype, 'draw');
    const { r, calls } = make();
    r.resize(390, 600, 2, BLEED);
    const s = game('u3-1', 4);
    for (let i = 0; i < 60 * 60 && s.phase !== 'feed'; i++) { botMove(s); tick(s); }
    expect(s.phase).toBe('feed');
    r.draw(s, 0, 0);
    expect(calls.length).toBeGreaterThan(50);
    expect(draw).not.toHaveBeenCalled();
    await vi.waitFor(() => { r.draw(s, 0, 16); expect(draw).toHaveBeenCalled(); });
    draw.mockRestore();
  });
});
