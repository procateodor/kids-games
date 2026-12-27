import { describe, expect, it } from 'vitest';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { LEVELS } from '../engine/levels';
import { configForEndless, configFromLevel } from '../engine/config';
import { createGame } from '../engine/game';
import type { Ghost } from '../../kit/duel';
import { readPalette } from './palette';
import { KEY_SIDE, clearOfKeys, keyRoom } from '../../kit/overKeys';
import { PLAYER } from '../engine/game';
import type { GameState } from '../engine/types';
import { daisyAt, daisyLane } from './verge';
import { HighwayRenderer, roadLayout, roadTakesKeys } from './renderer';

/** A canvas whose 2D context does nothing but note its calls (jsdom has no 2D canvas). */
function fakeCanvas() {
  const calls: Array<[string, number[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: number[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}
/** What the play is laid out by: none of it may follow the margin (D-177). */
const layout = (r: HighwayRenderer) => ['cell', 'lw', 'lh', 'roadTop', 'at'].map((k) => Reflect.get(r, k) as number);
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };

describe('the Highway drawn full screen (D-177)', () => {
  const cfg = configFromLevel(LEVELS[0]!, 7);
  const make = () => { const f = fakeCanvas(); const r = new HighwayRenderer(f.canvas, readPalette(document.body)); r.setConfig(cfg); return { r, ...f }; };

  it('lays the road out by the box alone, whatever the margin', () => {
    for (const [w, h] of [[390, 560], [1280, 680], [600, 320]] as const) {
      const a = make(); a.r.resize(w, h, 2);
      const b = make(); b.r.resize(w, h, 2, BLEED);
      const c = make(); c.r.resize(w, h, 2, { top: 10, right: 80, bottom: 0, left: 80 });
      expect(layout(b.r)).toEqual(layout(a.r));
      expect(layout(c.r)).toEqual(layout(a.r));
    }
  });

  it('gives the canvas a store for the whole screen, under the pixel cap', () => {
    const { r, canvas } = make();
    r.resize(390, 560, 2, BLEED);
    expect([canvas.width, canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    r.resize(2560, 1300, 2, { top: 140, right: 0, bottom: 0, left: 0 });
    expect(canvas.width * canvas.height).toBeLessThanOrEqual(4_200_000 * 1.01);
  });

  it('keeps the box as the drawing origin and paints the grass to the screen edges', () => {
    const { r, calls } = make();
    r.resize(390, 560, 2, BLEED);
    r.draw(createGame(cfg), 1, 16);
    expect(calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(calls.some(([k, a]) => k === 'fillRect' && a[0] === 0 && a[1] === -92 && a[2] === 390 && a[3] === 560 + 92 + 104)).toBe(true);
    // no frame round the board
    expect(calls.some(([k]) => k === 'clip')).toBe(false);
  });

  it('draws as before when the canvas is the box', () => {
    const { r, calls } = make();
    r.resize(390, 560, 2, NO_BLEED);
    r.draw(createGame(cfg), 1, 16);
    expect(calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 0]);
    expect(calls.some(([k]) => k === 'clip')).toBe(true);
  });
});

describe('the keys over the road (D-195)', () => {
  /** The stage under the bar on a screen of `vw` × `vh` whose bar is `bar` tall, with one key under each thumb. */
  const room = (vw: number, vh: number, bar: number) => keyRoom(vw, vh - bar, { keys: [1, 1], side: vw >= 768 ? KEY_SIDE.tablet : KEY_SIDE.phone, sideways: vw > vh });
  const LANE = 1.22;

  it('with no keys over it the road is laid out as it always was', () => {
    for (const [w, h, lanes] of [[390, 590, 3], [390, 590, 5], [668, 330, 4], [820, 968, 5]] as const) {
      const l = roadLayout(lanes, w, h);
      const cell = Math.max(8, Math.min(h / 9, w / (lanes * LANE + 1.1)));
      expect(l).toEqual({ cell, roadTop: (w - cell * LANE * lanes) / 2, at: 1.5 });
      expect(roadLayout(lanes, w, h, null)).toEqual(l);
    }
  });

  it('takes the keys where the road fits between them and gains: three lanes on a phone held upright, every road on a tablet held upright', () => {
    expect(roadTakesKeys(3, room(390, 844, 169.5))).toBe(true);
    expect(roadTakesKeys(3, room(360, 640, 169.5))).toBe(true);
    expect(roadTakesKeys(4, room(360, 640, 169.5))).toBe(true);
    for (const lanes of [3, 4, 5]) expect(roadTakesKeys(lanes, room(768, 1024, 120))).toBe(true);
    for (const lanes of [3, 4, 5]) expect(roadTakesKeys(lanes, room(820, 1180, 120))).toBe(true);
  });

  it('keeps the keys outside where it would not: the wider roads on a phone, and every screen held sideways', () => {
    for (const lanes of [4, 5]) expect(roadTakesKeys(lanes, room(390, 844, 169.5))).toBe(false);
    expect(roadTakesKeys(5, room(360, 640, 169.5))).toBe(false);
    for (const lanes of [3, 4, 5]) {
      expect(roadTakesKeys(lanes, room(844, 390, 60))).toBe(false);
      expect(roadTakesKeys(lanes, room(1180, 820, 120))).toBe(false);
      expect(roadTakesKeys(lanes, room(1024, 768, 120))).toBe(false);
    }
  });

  it('wherever it takes them, no lane is under a key, the car is above the keys, and nothing is smaller than it was', () => {
    let taken = 0;
    for (let vw = 320; vw <= 1400; vw += 12) for (let vh = 320; vh <= 1400; vh += 20) for (const bar of [60, 120, 170]) for (const lanes of [3, 4, 5]) {
      const r = room(vw, vh, bar);
      if (r.h < 200 || !roadTakesKeys(lanes, r)) continue;
      taken++;
      const over = roadLayout(lanes, r.w, r.h, r.zones);
      const split = roadLayout(lanes, r.split.w, r.split.h);
      // the lanes, from the top of the board to its bottom
      expect(clearOfKeys(r.zones, r.w, r.h, over.roadTop, 0, over.cell * LANE * lanes, r.h)).toBe(true);
      // the car's tail (its middle is `at` cells above the bottom) is above the keys' tops
      expect((over.at - PLAYER.len / 2) * over.cell).toBeGreaterThan(Math.max(r.zones.left.h, r.zones.right.h));
      expect(over.cell).toBeGreaterThanOrEqual(split.cell * 0.97);
      expect(over.cell * r.h).toBeGreaterThanOrEqual(split.cell * r.split.h * 1.05);
      // and as much road ahead of the car as before, or more
      expect(r.h / over.cell - over.at).toBeGreaterThanOrEqual(r.split.h / split.cell - split.at - 1e-9);
    }
    expect(taken).toBeGreaterThan(500);
  });

  it('the renderer lays the road out between the keys it is told of, and as before once they are gone', () => {
    const cfg = configFromLevel(LEVELS[0]!, 7);
    const f = fakeCanvas();
    const r = new HighwayRenderer(f.canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 674, 2, { top: 170, right: 0, bottom: 0, left: 0 });
    const plain = layout(r);
    const { zones } = room(390, 844, 170);
    r.setClear(zones);
    const [cell, , , roadTop, at] = layout(r);
    expect(roadTop).toBeGreaterThanOrEqual(zones.left.w - 1e-9);
    expect(roadTop! + cell! * LANE * cfg.lanes).toBeLessThanOrEqual(390 - zones.right.w + 1e-9);
    expect(at).toBeGreaterThan(1.5);
    // a tap is read against the lanes where they now are
    expect(r.laneAt(0)).toBeCloseTo(roadTop! + cell! * LANE / 2);
    r.setClear(null);
    expect(layout(r)).toEqual(plain);
  });
});

describe('the places (D-205)', () => {
  /** One frame of a run on a screen of this size, in the light or the dark theme: every number and colour the canvas was given. */
  const frame = (run: ReturnType<typeof configFromLevel>, dark: boolean, w: number, h: number) => {
    const el = document.createElement('div');
    if (dark) { el.style.setProperty('--card', '#131f24'); el.style.setProperty('--foreground', '#f1f7fb'); }
    document.body.append(el);
    const pal = readPalette(el);
    el.remove();
    expect(pal.dark).toBe(dark);
    const f = fakeCanvas();
    const r = new HighwayRenderer(f.canvas, pal);
    r.setConfig(run);
    r.resize(w, h, 2, BLEED);
    r.draw(createGame(run), 1, 16);
    return f.calls;
  };
  const level = (unit: number) => configFromLevel(LEVELS.find((l) => l.unit === unit)!, 7);

  it('draws all three, in both themes, on a phone and on a wide screen', () => {
    for (const dark of [false, true]) for (const [w, h] of [[390, 560], [844, 330], [1280, 680]] as const) {
      const seen = [1, 2, 3].map((unit) => frame(level(unit), dark, w, h));
      for (const calls of seen) {
        expect(calls.length).toBeGreaterThan(50);
        // every place and size is a number, and no round has a radius under nothing
        expect(calls.flatMap(([, a]) => a).filter((n) => typeof n === 'number' && !Number.isFinite(n))).toEqual([]);
        expect(calls.filter(([k, a]) => k === 'arc' && a[2]! < 0)).toEqual([]);
      }
      expect(new Set(seen.map((calls) => JSON.stringify(calls.map(([k]) => k)))).size).toBe(3);
    }
  });

  it('gives an endless run the place of its difficulty', () => {
    const kinds = (['calm', 'classic', 'turbo'] as const).map((d) => JSON.stringify(frame(configForEndless(d, 7), false, 1280, 680).map(([k]) => k)));
    expect(new Set(kinds).size).toBe(3);
  });
});

describe('what the picture notes and the rules do not', () => {
  const cfg = configFromLevel(LEVELS[0]!, 7);
  const make = () => {
    const r = new HighwayRenderer(fakeCanvas().canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 560, 2);
    const heard: string[] = [];
    r.onNear = () => { heard.push('near'); };
    r.onDaisy = (i) => { heard.push(`daisy ${i}`); };
    const s = createGame(cfg);
    s.items = []; s.vehicles = [];
    return { r, s, heard };
  };
  const car = (y: number) => ({ id: 1, kind: 'car', x: 30, y, vy: 0, to: -1, len: 1.5, paint: 0, passed: false }) as unknown as GameState['vehicles'][number];

  it('marks a car dodged at the last moment once, and a car passed in the next lane not at all', () => {
    for (const [y, want] of [[1 + PLAYER.wid + 0.1, 1], [2, 0]] as const) {
      const { r, s, heard } = make();
      s.vehicles = [car(1)]; s.y = y; s.lane = 2;
      for (let i = 0; i < 90; i++) { s.dist = 25 + i * 0.12; r.draw(s, 1, 2000 + i * 16); }
      expect(heard.filter((h) => h === 'near')).toHaveLength(want);
      expect([s.score, s.status]).toEqual([0, 'playing']);
    }
  });

  it('gives each daisy of the start one note, and no points', () => {
    const { r, s, heard } = make();
    for (let i = 0; i < 200; i++) { s.dist = i * 0.1; s.y = s.lane = daisyLane(Math.min(3, Math.max(0, Math.round((s.dist - daisyAt(0)) / 2.7))), cfg.lanes); r.draw(s, 1, 2000 + i * 16); }
    expect(heard).toEqual(['daisy 0', 'daisy 1', 'daisy 2', 'daisy 3']);
    expect(s.score).toBe(0);
  });
});

describe('a crash', () => {
  /** The drive has just ended against the car ahead: where the two are so many ms later, along the road and across it (px). */
  const crash = (still: boolean) => {
    const cfg = configFromLevel(LEVELS[0]!, 7);
    const f = fakeCanvas();
    const r = new HighwayRenderer(f.canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.reducedMotion = still;
    r.resize(390, 560, 2);
    const s = createGame(cfg);
    s.items = [];
    s.dist = 30; s.y = 1; s.lane = 1;
    s.vehicles = [{ id: 4, kind: 'car', x: 30 + PLAYER.len / 2 + 0.75, y: 1, vy: 0, to: -1, len: 1.5, paint: 0, passed: false } as unknown as GameState['vehicles'][number]];
    r.draw(s, 1, 984);
    s.status = 'lost'; s.cause = 'traffic'; s.crashId = 4;
    r.onEvents([{ type: 'crash', cause: 'traffic', x: 30.6, y: 1 }], s, 1000);
    const cell = Reflect.get(r, 'cell') as number;
    const at = Reflect.get(r, 'at') as number;
    const me = cell * at; const other = cell * (at + PLAYER.len / 2 + 0.75);
    let first: number[] | null = null; // what else is drawn there: the roadside
    return (ms: number) => {
      f.calls.length = 0;
      r.draw(s, 1, 1000 + ms);
      expect(f.calls.flatMap(([, a]) => a).filter((n) => typeof n === 'number' && !Number.isFinite(n))).toEqual([]);
      const road = f.calls.filter(([k, a]) => k === 'translate' && a[0]! > cell * 0.2).map(([, a]) => a[0]!);
      first ??= road;
      const near = (x: number, from: number, to: number) => road.some((v) => v > x + from * cell && v < x + to * cell && (Math.abs(from) < 0.1 || !first!.includes(v)));
      return { met: near(me, -0.02, 0.02) && near(other, -0.02, 0.02), apart: near(me, -0.9, -0.5) && near(other, 0.5, 0.9) };
    };
  };

  it('throws the player’s car back and shoves the other one on; with reduced motion both stay where they met', () => {
    const at = crash(false);
    expect(at(0)).toEqual({ met: true, apart: false });
    for (let ms = 16; ms < 800; ms += 16) at(ms);
    expect(at(800)).toEqual({ met: false, apart: true });
    const calm = crash(true);
    for (const ms of [0, 300, 800, 1090]) expect(calm(ms).met).toBe(true);
  });
});

describe('the friend who waits where the last endless run ended', () => {
  it('is passed once; a very short run leaves him where he was, and a level has nobody', () => {
    const r = new HighwayRenderer(fakeCanvas().canvas, readPalette(document.body));
    const classic = configForEndless('classic', 1);
    r.setConfig(classic);
    expect(r.meets(500, 10)).toBe(false);
    r.ended(300);
    r.setConfig(classic);
    expect([299, 300, 301].map((at) => r.meets(at, 20))).toEqual([false, true, false]);
    r.ended(12);
    r.setConfig(classic);
    expect(r.meets(299, 30)).toBe(false);
    expect(r.meets(310, 30)).toBe(true);
    // each pace has its own, and a level none
    r.setConfig(configForEndless('calm', 1));
    expect(r.meets(9999, 40)).toBe(false);
    r.setConfig(configFromLevel(LEVELS[0]!, 1));
    r.ended(300);
    r.setConfig(configFromLevel(LEVELS[0]!, 1));
    expect(r.meets(9999, 50)).toBe(false);
  });
});

describe('the other child’s car (screens/Duo/both)', () => {
  /** Where it is drawn for one's own car in `mine` and theirs in `theirs`, both as far along. */
  const drawn = (mine: number, theirs: number, still = false) => {
    const { canvas, calls } = fakeCanvas();
    const cfg = configForEndless('calm', 1);
    const r = new HighwayRenderer(canvas, readPalette(document.body));
    r.reducedMotion = still;
    r.setConfig(cfg);
    r.resize(500, 700, 1);
    const s = createGame(cfg);
    s.lane = s.y = mine;
    s.items.push({ id: 1, kind: 'power', power: 'shield', x: s.dist + 3, y: 1, bornMs: 0 });
    s.vehicles.push({ id: 2, kind: 'car', x: s.dist + 5, y: 1, len: 1.5, paint: 0, to: -1, vy: 0, passed: false });
    const at = [s.dist, theirs, 0];
    let spot: { x: number; y: number; r: number; before: number } | null = null;
    r.draw(s, 1, 16, undefined, { at: (i: number) => at[i]!, figure: (_: unknown, x: number, y: number, reach: number) => { spot = { x, y, r: reach, before: calls.length }; } } as unknown as Ghost);
    return { spot: spot!, r, own: { x: r.laneAt(mine), y: 700 - r.cell * (Reflect.get(r, 'at') as number) } };
  };
  it('is never ahead of one’s own, and seen beside it in the same lane, over the road and inside the picture', () => {
    for (const mine of [0, 1, 2]) for (const theirs of [0, 1, 2]) {
      const { spot, r, own } = drawn(mine, theirs);
      // (its nose behind the nose of one's own by more than a third of a car)
      expect(spot.y - own.y).toBeGreaterThan(PLAYER.len * r.cell * 0.33);
      expect(spot.y + (PLAYER.len / 2) * r.cell).toBeLessThan(700);
      expect(Math.abs(spot.x - own.x)).toBeGreaterThan(r.cell * 0.15);
      expect(Math.abs(spot.x - r.laneAt(theirs))).toBeLessThan(r.cell * 0.3);
    }
  });
});
