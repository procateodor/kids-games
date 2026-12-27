import { describe, expect, it, vi } from 'vitest';
import type { Ghost } from '../../kit/duel';
import { configForEndless, configFromLevel } from '../engine/config';
import { BURR_R, ROCKET_R, WORLD_H, createGame, setThrust, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { readPalette } from './palette';
import { RocketRenderer } from './renderer';

/** A canvas whose 2D context does nothing but note its fills (jsdom has none): enough to size the sky and read its layout. */
function fakeCanvas(fills: number[][] = []): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const ctx = new Proxy({}, {
    get: (_, key) => (key === 'fillRect' ? (...a: number[]) => { fills.push(a); } : () => undefined),
    set: () => true,
  });
  cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return cv;
}

/** What the play is laid out by, and where the camera stands after a frame. */
const layoutOf = (r: RocketRenderer) => {
  const p = r as unknown as { cell: number; at: number; top: number; cam: number; camY: number };
  return [p.cell, p.at, p.top, p.cam, p.camY];
};

describe('the sky drawn full screen (D-177)', () => {
  it.each([[320, 448], [390, 724], [844, 330], [568, 260], [1280, 680], [2560, 1320]] as const)('a box of %d × %d is laid out and followed as it was; only the canvas grows to the screen', (w, h) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const s = createGame(cfg);
    // a little way into the flight, climbing, so the camera has somewhere to go
    for (let i = 0; i < 90; i++) { setThrust(s, true, true); tick(s); }
    const bleed = { top: 120, right: 30, bottom: 84, left: 30 };
    const plain = new RocketRenderer(fakeCanvas(), readPalette(document.body));
    plain.setConfig(cfg);
    plain.resize(w, h, 1);
    const full = new RocketRenderer(fakeCanvas(), readPalette(document.body));
    full.setConfig(cfg);
    full.resize(w, h, 1, bleed);
    expect(layoutOf(full)).toEqual(layoutOf(plain));
    plain.draw(s, 1, 1000);
    full.draw(s, 1, 1000);
    expect(layoutOf(full)).toEqual(layoutOf(plain));
    // (the fake canvas keeps the sizes it is given)
    const store = (r: RocketRenderer) => (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect([store(plain).width, store(plain).height]).toEqual([w, h]);
    expect([store(full).width, store(full).height]).toEqual([w + 60, h + 204]);
  });

  it('paints the sky to the screen\'s edges, in the box\'s own coordinates', () => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const fills: number[][] = [];
    const r = new RocketRenderer(fakeCanvas(fills), readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 724, 1, { top: 120, right: 0, bottom: 0, left: 0 });
    const s = createGame(cfg);
    // a current of air goes on up under the bar
    s.winds.push({ id: 999, x0: 3, x1: 6, ay: -1 });
    r.draw(s, 1, 1000);
    // (`+ 0`: the left edge is −0 where nothing bleeds to the left)
    expect(fills[0]!.map((n) => n + 0)).toEqual([0, -120, 390, 844]);
    expect(fills.some(([, y, w]) => y === -120 && Math.abs(w! - 3 * r.cell) < 1e-6)).toBe(true);
  });

  it('caps the whole screen at about four million pixels, not the box alone', () => {
    const r = new RocketRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(2400, 1300, 2, { top: 120, right: 80, bottom: 20, left: 80 });
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect(cv.width * cv.height).toBeLessThanOrEqual(4_210_000);
    expect(cv.width / cv.height).toBeCloseTo(2560 / 1440, 2);
  });
});

describe('the three places (D-205)', () => {
  it.each([['light', '#ffffff'], ['dark', '#1c2b33']] as const)('the meadow, the cave and the sky among the clouds are drawn in the %s theme, with and without motion', (_, card) => {
    document.body.style.setProperty('--card', card);
    const pal = readPalette(document.body);
    document.body.style.removeProperty('--card');
    expect(pal.dark).toBe(card !== '#ffffff');
    const skies = new Set<string>();
    for (const id of ['u1-1', 'u2-1', 'u3-1']) for (const still of [false, true]) {
      const calls: Array<[string, unknown[]]> = [];
      const ctx = new Proxy({} as Record<string | symbol, unknown>, {
        get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => { calls.push([String(k), a]); }),
        set: (t, k, v) => { if (k === 'fillStyle') calls.push(['fillStyle', [v]]); t[k] = v; return true; },
      });
      const cv = document.createElement('canvas');
      cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
      const cfg = configFromLevel(levelById(id)!, 1);
      const r = new RocketRenderer(cv, pal);
      r.reducedMotion = still;
      r.setConfig(cfg);
      r.setPalette(pal);
      r.resize(390, 724, 1, { top: 92, right: 10, bottom: 40, left: 10 });
      const s = createGame(cfg);
      for (let i = 0; i < 120; i++) { setThrust(s, i % 20 < 14, i % 20 < 14); tick(s); if (i % 8 === 0) r.draw(s, 1, i * 16); }
      // every place has a sky of its own; no colour is missing and nothing is drawn at a place that is not a number
      skies.add(String(calls.find(([k]) => k === 'fillStyle')![1][0]));
      // whatever crosses the screen reaches past both its edges, or a shake shows the end of it (the sky itself is laid before the shake)
      const across = calls.filter(([k, v]) => /^(fillR|r)ect$/.test(k) && (v[2] as number) >= 410 && v[3] !== 856).map(([, v]) => v as number[]);
      expect(across.length).toBeGreaterThan(0);
      expect(across.every(([x, , w]) => x! < -10 && x! + w! > 400)).toBe(true);
      for (const [k, v] of calls) if (v.some((a) => a === '' || a === undefined || Number.isNaN(a))) throw new Error(`${k}(${v.join(', ')}) in ${id}`);
    }
    expect(skies.size).toBe(3);
  });
});

describe('a near miss', () => {
  /** A rocket flown past one burr with `room` cells between them: how many times the sign was given. */
  const pass = (room: number) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const r = new RocketRenderer(fakeCanvas(), readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 724, 1);
    let near = 0;
    r.onNear = () => { near++; };
    const s = createGame(cfg);
    s.y = 5;
    s.burrs = [{ id: 1, x: 12, cy: 5 + ROCKET_R + BURR_R + room, amp: 0, phase: 0, rate: 0 }];
    for (let i = 0; i < 80; i++) { s.x = 8 + i * 0.1; r.draw(s, 1, 2000 + i * 16); }
    expect([s.score, s.status]).toEqual([0, 'playing']);
    return near;
  };

  it('is marked once when the rocket goes by a hair from a burr, and not with room to spare', () => {
    expect(pass(0.1)).toBe(1);
    expect(pass(0.5)).toBe(0);
  });
});

describe('the caught fireflies', () => {
  /** A canvas that keeps where every ellipse is drawn (the wings and the bodies of the small ones). */
  const watched = () => {
    const at: Array<[number, number]> = [];
    const cv = document.createElement('canvas');
    cv.getContext = (() => new Proxy({}, { get: (_, k) => (k === 'ellipse' ? (x: number, y: number) => { at.push([x, y]); } : () => undefined), set: () => true })) as unknown as HTMLCanvasElement['getContext'];
    return { cv, at };
  };
  /** A flight along the clear way on which `n` are caught: what is drawn a second after the last, against the same flight with none caught. */
  const drawn = (n: number) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const { cv, at } = watched();
    const r = new RocketRenderer(cv, readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 724, 1);
    const s = createGame(cfg);
    s.rocks = []; s.items = []; s.y = 5;
    let from = 0;
    for (let i = 0; i < 180; i++) {
      s.x = 3 + i * 0.05;
      if (i < n * 10 && i % 10 === 5) r.onEvents([{ type: 'firefly', x: s.x + 0.5, y: 5, points: 10, multiplier: 1 }], s, 5000 + i * 16);
      from = at.length;
      r.draw(s, 1, 5000 + i * 16);
    }
    return { r, s, last: at.slice(from), px: (s.x - (Reflect.get(r, 'cam') as number)) * r.cell };
  };

  it('fly along behind the rocket, and a new flight begins without them', () => {
    const none = drawn(0);
    const five = drawn(5);
    // (two wings and a body each, all of them behind)
    const more = five.last.filter(([x, y]) => !none.last.some(([a, b]) => Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6));
    expect(more).toHaveLength(15);
    expect(Math.max(...more.map(([x]) => x))).toBeLessThan(five.px);
    five.r.setConfig(configFromLevel(levelById('u1-1')!, 1));
    expect((Reflect.get(five.r, 'swarm') as { n: number }).n).toBe(0);
  });

  it('gather over the rocket when the flight is won, and about it when a burr ends it', () => {
    for (const e of [{ type: 'win' }, { type: 'crash', cause: 'burr', x: 12, y: 5 }] as const) {
      const { r, s } = drawn(10);
      s.status = e.type === 'win' ? 'won' : 'lost';
      r.onEvents([e], s, 9000);
      for (let t = 9000; t < 11_000; t += 16) r.draw(s, 1, t);
      const swarm = Reflect.get(r, 'swarm') as { n: number; seen(i: number, now: number, still: boolean): { x: number; y: number } };
      const ys = Array.from({ length: swarm.n }, (_, i) => swarm.seen(i, 11_000, false).y);
      if (e.type === 'win') expect(Math.max(...ys)).toBeLessThan(s.y - 0.9);
      else expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(2);
    }
  });
});

it('a rocket turned over on the grass lies on it, not in it', () => {
  const cfg = configFromLevel(levelById('u1-1')!, 1);
  const s = createGame(cfg);
  const r = new RocketRenderer(fakeCanvas(), readPalette(document.body));
  r.setConfig(cfg);
  r.resize(390, 560, 1);
  const drawnY = (tilt: number, y: number) => { s.tilt = tilt; s.y = y; r.draw(s, 1, 1000); return Reflect.get(r, 'rocketY') as number; };
  const ground = WORLD_H - ROCKET_R;
  // upright, and anywhere in the air, it is drawn where it is
  expect(drawnY(0, ground)).toBeCloseTo(ground, 5);
  expect(drawnY(3, 5)).toBe(5);
  // head down its ears are 0.89 cells under its middle: they touch the grass as its foot does when it stands
  expect(drawnY(Math.PI, ground) + 0.89).toBeCloseTo(ground + 0.48, 5);
  expect(drawnY(0.8, ground)).toBeLessThan(ground - 0.1);
});

describe('the other child’s rocket (screens/Duo/both)', () => {
  /** Drawn on a board of `w` × `h` with one's own at 40, 5, theirs so far from it. */
  const drawn = (w: number, h: number, dx: number, y: number, tilt = 0) => {
    const cfg = configForEndless('calm', 1);
    const r = new RocketRenderer(fakeCanvas(), readPalette(document.body));
    r.setConfig(cfg);
    r.resize(w, h, 1);
    const s = createGame(cfg);
    s.x = s.far = 40; s.y = 5; s.grounded = false;
    const at = [40 + dx, y, tilt];
    const seen: { x: number; y: number; look: string; size: number; marks: Array<{ x: number; y: number; angle: number }> } = { x: 0, y: 0, look: '', size: 0, marks: [] };
    r.draw(s, 1, 16, undefined, {
      at: (i: number) => at[i]!,
      figure: (_: unknown, x: number, top: number, __: number, look: string, ___: unknown, size: number) => { Object.assign(seen, { x, y: top, look, size }); },
      mark: (_: unknown, x: number, top: number, angle: number) => { seen.marks.push({ x, y: top, angle }); },
    } as unknown as Ghost);
    return { ...seen, cell: r.cell, own: { x: (r as unknown as { at: number }).at * r.cell } };
  };
  it('is where they are in the same sky, and a little behind where both are at one place', () => {
    expect(drawn(500, 700, 0, 5).x).toBeLessThan(drawn(500, 700, 0, 5).own.x - drawn(500, 700, 0, 5).cell * 0.4);
    const o = drawn(500, 700, 3, 4);
    expect(o.x - o.own.x).toBeCloseTo(3 * o.cell, 3);
    expect(o.size).toBe(1);
    expect(o.marks).toEqual([]);
  });
  it.each([[500, 700], [360, 600], [760, 500], [1180, 400]] as const)('%d × %d: out of sight it is small at the edge they are past, at their height, with a sign, clear of the bar and of the keys', (w, h) => {
    for (const dx of [-30, 30]) for (const y of [0.42, 5, 9.58]) {
      const o = drawn(w, h, dx, y);
      expect(o.size).toBeLessThan(0.7);
      expect(o.marks).toHaveLength(1);
      expect(o.marks[0]!.angle).toBe(dx < 0 ? Math.PI : 0);
      expect(dx < 0 ? o.x : w - o.x).toBeLessThan(o.cell * 0.5 + 30);
      expect(o.y).toBeGreaterThanOrEqual(Math.min(96, h / 2));
      expect(o.y).toBeLessThanOrEqual(h - 108);
    }
    expect(drawn(w, h, 30, 3).y).toBeLessThan(drawn(w, h, 30, 6).y);
  });
  it('leans in a few steps, each a picture of its own', () => {
    const looks = new Set(Array.from({ length: 629 }, (_, i) => drawn(500, 700, 3, 5, (i - 314) / 100).look));
    expect(looks.size).toBeLessThanOrEqual(36);
    expect(looks.size).toBeGreaterThan(24);
  });
  it('is drawn before anything that is gathered or met, and under one’s own fireflies', () => {
    const order: string[] = [];
    const proto = RocketRenderer.prototype as unknown as Record<string, (...a: unknown[]) => void>;
    const spies = ['drawOther', 'drawItem', 'drawBurr', 'drawRing', 'drawRocket'].map((k) => vi.spyOn(proto, k).mockImplementation(() => { order.push(k); }));
    const cfg = configForEndless('turbo', 1);
    const r = new RocketRenderer(fakeCanvas(), readPalette(document.body));
    const swarm = vi.spyOn((r as unknown as { swarm: { draw(): void } }).swarm, 'draw').mockImplementation(() => { order.push('swarm'); });
    r.setConfig(cfg);
    r.resize(500, 700, 1);
    r.draw(createGame(cfg), 1, 16, undefined, {} as Ghost);
    for (const spy of [...spies, swarm]) spy.mockRestore();
    expect(new Set(order).size).toBeGreaterThanOrEqual(5);
    expect(order[0]).toBe('drawOther');
  });
});
