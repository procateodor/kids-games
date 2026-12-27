import { describe, expect, it, vi } from 'vitest';
import type { Ghost } from '../../kit/duel';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { LEVELS } from '../engine/levels';
import { configForEndless, configFromLevel } from '../engine/config';
import { PLAYER, createGame, tick } from '../engine/game';
import { readPalette } from './palette';
import { JetRenderer } from './renderer';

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
const layout = (r: JetRenderer) => ['cell', 'lw', 'lh', 'roadTop', 'at'].map((k) => Reflect.get(r, k) as number);
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };

/** The second canvases a picture is kept on get a 2D context too (it notes the names of its calls in `kept`). */
function keepPictures() {
  const kept: string[] = [];
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : () => { kept.push(String(k)); }),
    set: (t, k, v) => { t[k] = v; return true; },
  }) as never);
  return { kept, stop: () => spy.mockRestore() };
}

it('paints the roadside a stretch at a time, and only the stretch that comes', () => {
  const pictures = keepPictures();
  const { canvas } = fakeCanvas();
  const r = new JetRenderer(canvas, readPalette(document.body));
  const cfg = configForEndless('classic', 3);
  r.setConfig(cfg);
  r.resize(1280, 690, 1, BLEED);
  const s = createGame(cfg);
  const paints = () => { const n = pictures.kept.filter((k) => k === 'fillRect').length; pictures.kept.length = 0; return n; };
  r.draw(s, 1, 16);
  // a screen is three stretches, or four where it begins inside one
  expect(paints()).toBeLessThanOrEqual(4);
  r.draw(s, 1, 32);
  expect(paints()).toBe(0);
  // two screens of road, a tenth of a cell at a time: about six new stretches, never two in one frame
  const cells = (2 * (690 + 92 + 104)) / (Reflect.get(r, 'cell') as number);
  let all = 0;
  for (let d = 0; d < cells; d += 0.1) { s.dist += 0.1; r.draw(s, 1, 48 + d); const n = paints(); expect(n).toBeLessThanOrEqual(1); all += n; }
  expect(all).toBeGreaterThanOrEqual(5);
  expect(all).toBeLessThanOrEqual(7);
  pictures.stop();
});

describe('the Jet Car drawn full screen (D-177)', () => {
  const cfg = configFromLevel(LEVELS[0]!, 7);
  const make = () => { const f = fakeCanvas(); const r = new JetRenderer(f.canvas, readPalette(document.body)); r.setConfig(cfg); return { r, ...f }; };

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
    const r = new JetRenderer(f.canvas, pal);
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

describe('a near miss', () => {
  /** A car driven past one gate, `room` cells from the end of its left arm: how many times the sign was given. */
  const pass = (room: number) => {
    const cfg = configFromLevel(LEVELS[0]!, 7);
    const r = new JetRenderer(fakeCanvas().canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 560, 2);
    let near = 0;
    r.onNear = () => { near++; };
    const s = createGame(cfg);
    const g = { id: 1, x: 10, mid: 2, open: 2, amp: 0, rate: 0, phase: 0, lo: 1, hi: cfg.width, passed: false };
    s.y = 1 + PLAYER.wid / 2 + room;
    s.gates = [g];
    s.rocks = [];
    const before = JSON.stringify({ score: s.score, status: s.status, hurt: s.hurt });
    for (let i = 0; i < 40; i++) { s.dist = g.x - 2 + i * 0.1; r.draw(s, 1, 2000 + i * 16); }
    expect(JSON.stringify({ score: s.score, status: s.status, hurt: s.hurt })).toBe(before);
    return near;
  };

  it('is marked once when the car goes by a hair from a barrier, and not with room to spare', () => {
    expect(pass(0.08)).toBe(1);
    expect(pass(0.6)).toBe(0);
  });
});

describe('what is drawn is what is met', () => {
  const scene = (reducedMotion = false) => {
    const cfg = configFromLevel(LEVELS[0]!, 7);
    const f = fakeCanvas();
    const r = new JetRenderer(f.canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.reducedMotion = reducedMotion;
    r.resize(390, 560, 2);
    return { r, s: createGame(cfg), calls: f.calls };
  };
  const turns = (calls: Array<[string, number[]]>) => calls.filter(([k]) => k === 'rotate').map(([, a]) => a[0]!);

  it('the cones stand on the barriers, none of them in the opening', () => {
    const { r, s, calls } = scene();
    const g = { id: 1, x: s.dist + 4, mid: 2.5, open: 1.8, amp: 0, rate: 0, phase: 0, lo: 1.6, hi: 3.4, passed: false };
    s.gates = [g];
    s.items = []; s.rocks = [];
    calls.length = 0;
    r.draw(s, 1, 1000);
    const [cell, top, at] = ['cell', 'roadTop', 'at'].map((k) => Reflect.get(r, k) as number) as [number, number, number];
    const x = cell * (at + 4);
    // the feet of the two cones: squares about the gate's own line
    const feet = calls.filter(([k, a]) => k === 'roundRect' && Math.abs(a[0]! + a[2]! / 2 - x) < 0.01 && a[2] === a[3] && a[2]! > cell * 0.35).map(([, a]) => [(a[1]! - top) / cell, (a[1]! + a[3]! - top) / cell] as const);
    expect(feet).toHaveLength(2);
    expect(feet[0]![1]).toBeCloseTo(g.lo, 5);
    expect(feet[1]![0]).toBeCloseTo(g.hi, 5);
  });

  it('a kerb swings the nose round in several frames, not in one; and it is turned with reduced motion as well', () => {
    for (const still of [false, true]) {
      const { r, s, calls } = scene(still);
      s.gates = []; s.rocks = []; s.items = [];
      const noseAt = (now: number) => { calls.length = 0; r.draw(s, 1, now); return Reflect.get(r, 'tilt') as number; };
      s.a = 1;
      for (let i = 0; i < 20; i++) noseAt(1000 + i * 16);
      expect(noseAt(1320)).toBeCloseTo(1, 5);
      expect(turns(calls).some((a) => Math.abs(a - 1) < 1e-6)).toBe(true);
      s.a = -0.5;
      const first = noseAt(1336);
      expect(first).toBeGreaterThan(0.7);
      for (let i = 1; i < 9; i++) noseAt(1336 + i * 16);
      expect(noseAt(1480)).toBeCloseTo(-0.5, 5);
    }
  });
});

describe('a crash', () => {
  /** The drive has just ended against the left arm of a gate: what is drawn so many ms later. */
  const crash = (still: boolean) => {
    const cfg = configFromLevel(LEVELS[0]!, 7);
    const f = fakeCanvas();
    const r = new JetRenderer(f.canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.reducedMotion = still;
    r.resize(390, 560, 2);
    const s = createGame(cfg);
    s.items = []; s.rocks = [];
    s.dist = 20; s.y = 1.2;
    s.gates = [{ id: 1, x: 20 + PLAYER.len / 2, mid: 2.5, open: 1.8, amp: 0, rate: 0, phase: 0, lo: 1.6, hi: 3.4, passed: false }];
    r.draw(s, 1, 984);
    s.status = 'lost'; s.cause = 'obstacle';
    r.onEvents([{ type: 'crash', cause: 'obstacle', x: 20.6, y: 1.2 }], s, 1000);
    const cell = Reflect.get(r, 'cell') as number;
    const line = cell * ((Reflect.get(r, 'at') as number) + PLAYER.len / 2);
    return (ms: number) => {
      f.calls.length = 0;
      r.draw(s, 1, 1000 + ms);
      // (the picture's own quarter turn aside)
      const turns = f.calls.filter(([k]) => k === 'rotate').map(([, a]) => Math.abs(a[0]!));
      // the feet of the cones that still stand on the gate's own line
      const feet = f.calls.filter(([k, a]) => k === 'roundRect' && Math.abs(a[0]! + a[2]! / 2 - line) < 0.01 && a[2] === a[3] && a[2]! > cell * 0.35).length;
      const wrong = f.calls.flatMap(([, a]) => a).filter((n) => typeof n === 'number' && !Number.isFinite(n)).length;
      expect(wrong).toBe(0);
      return { turn: Math.max(0, ...turns.filter((a) => a < 3 && Math.abs(a - Math.PI / 2) > 1e-9)), feet };
    };
  };

  it('throws the car round and the cone off the barrier it hit; with reduced motion both stay where they were', () => {
    const at = crash(false);
    expect(at(0).turn).toBeLessThan(0.5); // (a branch at the roadside)
    for (let ms = 16; ms < 700; ms += 16) at(ms);
    const late = at(700);
    expect(late.turn).toBeGreaterThan(1.5);
    expect(late.feet).toBe(1);
    const calm = crash(true);
    for (const ms of [0, 300, 700, 1090]) { const c = calm(ms); expect(c.turn).toBeLessThan(0.5); expect(c.feet).toBe(2); }
  });
});

describe('the friend who waits where the last endless run ended', () => {
  it('is passed once; a very short run leaves him where he was, and a level has nobody', () => {
    const r = new JetRenderer(fakeCanvas().canvas, readPalette(document.body));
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
  /** Drawn for one's own car in the road's middle, theirs `along` ahead of it and at `y`, its nose at `a`. */
  const drawn = (along: number, y: number, a = 0) => {
    const { canvas } = fakeCanvas();
    const cfg = configForEndless('calm', 1);
    const r = new JetRenderer(canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.resize(500, 700, 1);
    const s = createGame(cfg);
    tick(s);
    s.dist += 6;
    const at = [s.dist + along, y, a];
    let spot: { x: number; y: number; look: string } | null = null;
    r.draw(s, 1, 16, undefined, { at: (i: number) => at[i]!, figure: (_: unknown, x: number, top: number, __: number, look: string) => { spot = { x, y: top, look }; } } as unknown as Ghost);
    const cell = r.cell;
    return { ...spot!, cell, own: { x: 250, y: 700 - cell * (Reflect.get(r, 'at') as number) } };
  };
  it('is beside one’s own and a little behind where both are at one place, and always in the picture', () => {
    const o = drawn(0, 2.5);
    expect(o.y - o.own.y).toBeGreaterThan(o.cell * 0.5);
    expect(Math.abs(o.x - o.own.x)).toBeGreaterThan(o.cell * 0.3);
    for (const along of [-1.9, 1.9]) for (const y of [PLAYER.wid / 2, 2.5, 5 - PLAYER.wid / 2]) {
      const p = drawn(along, y);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(700);
      expect(Math.abs(p.x - 250)).toBeLessThanOrEqual(2.5 * p.cell);
    }
  });
  it('is drawn before anything that is gathered or met', () => {
    const order: string[] = [];
    const proto = JetRenderer.prototype as unknown as Record<string, (...a: unknown[]) => void>;
    const spies = ['drawOther', 'drawItem', 'drawGate', 'drawPlayer'].map((k) => vi.spyOn(proto, k!).mockImplementation(() => { order.push(k!); }));
    const { canvas } = fakeCanvas();
    const r = new JetRenderer(canvas, readPalette(document.body));
    const cfg = configForEndless('classic', 1);
    r.setConfig(cfg);
    r.resize(500, 700, 1);
    const s = createGame(cfg);
    tick(s);
    r.draw(s, 1, 16, undefined, {} as Ghost);
    for (const spy of spies) spy.mockRestore();
    expect(new Set(order).size).toBe(4);
    expect(order[0]).toBe('drawOther');
  });
  it('turns in a couple of dozen steps, each a picture of its own', () => {
    const looks = new Set(Array.from({ length: 211 }, (_, i) => drawn(0, 2.5, (i - 105) / 100).look));
    expect(looks.size).toBeLessThanOrEqual(23);
    expect(looks.size).toBeGreaterThan(15);
  });
});
