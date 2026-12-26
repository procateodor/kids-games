import { describe, expect, it } from 'vitest';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { LEVELS } from '../engine/levels';
import { configForEndless, configFromLevel } from '../engine/config';
import { HIT_ACROSS, createGame } from '../engine/game';
import type { Obstacle } from '../engine/types';
import { DANDELIONS, clockAt, clockLane } from './glade';
import { readPalette } from './palette';
import { KEY_SIDE, clearOfKeys, keyRoom } from '../../kit/overKeys';
import { RunnerRenderer, pathLayout, pathTakesKeys } from './renderer';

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
const layout = (r: RunnerRenderer) => ['cell', 'm', 'lift', 'pathL', 'top', 'bottom', 'runY'].map((k) => Reflect.get(r, k) as number);
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };
const pose = { x: 1, y: 0, a: 0 };

describe('the Dash drawn full screen (D-177)', () => {
  const cfg = configFromLevel(LEVELS[0]!, 7);
  const make = () => { const f = fakeCanvas(); const r = new RunnerRenderer(f.canvas, readPalette(document.body)); r.setConfig(cfg); return { r, ...f }; };

  it('lays the path out by the box alone, whatever the margin', () => {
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

  it('keeps the box as the drawing origin and paints the meadow to the screen edges', () => {
    const { r, calls } = make();
    r.resize(390, 560, 2, BLEED);
    r.draw(createGame(cfg), 1, 16, pose, 0);
    expect(calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(calls.some(([k, a]) => k === 'fillRect' && a[0] === 0 && a[1] === -92 && a[2] === 390 && a[3] === 560 + 92 + 104)).toBe(true);
    // no frame round the board
    expect(calls.some(([k]) => k === 'clip')).toBe(false);
  });

  it('draws as before when the canvas is the box', () => {
    const { r, calls } = make();
    r.resize(390, 560, 2, NO_BLEED);
    r.draw(createGame(cfg), 1, 16, pose, 0);
    expect(calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 0]);
    expect(calls.some(([k]) => k === 'clip')).toBe(true);
  });
});

describe('the keys over the path (D-195)', () => {
  /** The stage under the bar on a screen of `vw` × `vh` whose bar is `bar` tall, with two keys under each thumb. */
  const room = (vw: number, vh: number, bar: number) => keyRoom(vw, vh - bar, { keys: [2, 2], side: vw >= 768 ? KEY_SIDE.tablet : KEY_SIDE.phone, sideways: vw > vh });

  it('with no keys over it the path is laid out as it always was', () => {
    for (const [w, h] of [[390, 590], [360, 386], [668, 330], [820, 968]] as const) {
      const H = h - 3 - 4 - 3;
      const cell = Math.max(8, Math.min((w - 6) / 3.5, Math.max(H / 6, Math.min(H / 4.3, 72)), 150));
      const m = Math.max(H / 30, cell * 0.2);
      expect(pathLayout(w, h)).toEqual({ cell, m, lift: cell * 0.36, pathL: (w - cell * 3) / 2, top: 3, bottom: h - 7, runY: h - 7 - Math.max(4.5 * m, cell * 0.8) });
      expect(pathLayout(w, h, null)).toEqual(pathLayout(w, h));
    }
  });

  it('takes the keys on a tablet held upright, where the path has grass to spare at its sides', () => {
    expect(pathTakesKeys(room(768, 1024, 120))).toBe(true);
    expect(pathTakesKeys(room(820, 1180, 120))).toBe(true);
    expect(pathTakesKeys(room(1024, 1366, 120))).toBe(true);
  });

  it('keeps the keys outside on a phone (its path fills the width) and on every screen held sideways (nothing to gain)', () => {
    for (const [vw, vh, bar] of [[390, 844, 169.5], [360, 640, 169.5], [375, 667, 169.5], [430, 932, 169.5], [844, 390, 60], [1180, 820, 120], [1024, 768, 120]] as const) {
      expect(pathTakesKeys(room(vw, vh, bar))).toBe(false);
    }
  });

  it('wherever it takes them, no lane is under a key, a little grass is kept between, and nothing is smaller than it was', () => {
    let taken = 0;
    for (let vw = 320; vw <= 1400; vw += 12) for (let vh = 320; vh <= 1400; vh += 20) for (const bar of [60, 120, 170]) {
      const r = room(vw, vh, bar);
      if (r.h < 200 || !pathTakesKeys(r)) continue;
      taken++;
      const over = pathLayout(r.w, r.h, r.zones);
      const split = pathLayout(r.split.w, r.split.h);
      // the three lanes, from the top of the board to its bottom
      expect(clearOfKeys(r.zones, r.w, r.h, over.pathL, 0, over.cell * 3, r.h)).toBe(true);
      // a quarter of a lane of grass (less the board's own 3 px) between each key's zone and the path
      expect(over.pathL - r.zones.left.w).toBeGreaterThanOrEqual(over.cell * 0.25 - 1e-9);
      expect(r.w - r.zones.right.w - (over.pathL + over.cell * 3)).toBeGreaterThanOrEqual(over.cell * 0.25 - 1e-9);
      expect(over.cell).toBeGreaterThanOrEqual(split.cell * 0.97);
      // as many metres ahead of the runner as before, or more
      expect((over.runY - over.top) / over.m).toBeGreaterThanOrEqual((split.runY - split.top) / split.m - 1e-9);
    }
    expect(taken).toBeGreaterThan(200);
  });

  it('the renderer lays the path out between the keys it is told of, and as before once they are gone', () => {
    const f = fakeCanvas();
    const r = new RunnerRenderer(f.canvas, readPalette(document.body));
    r.setConfig(configFromLevel(LEVELS[0]!, 7));
    r.resize(768, 904, 2, { top: 120, right: 0, bottom: 0, left: 0 });
    const plain = layout(r);
    const { zones } = room(768, 1024, 120);
    r.setClear(zones);
    const [cell, , , pathL] = layout(r);
    expect(pathL).toBeGreaterThanOrEqual(zones.left.w);
    expect(pathL! + cell! * 3).toBeLessThanOrEqual(768 - zones.right.w);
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
    const r = new RunnerRenderer(f.canvas, pal);
    r.setConfig(run);
    r.resize(w, h, 2, BLEED);
    r.draw(createGame(run), 1, 16, pose, 0);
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
    const r = new RunnerRenderer(fakeCanvas().canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 560, 2);
    const heard: string[] = [];
    r.onNear = () => { heard.push('near'); };
    r.onClock = (i) => { heard.push(`clock ${i}`); };
    const s = createGame(cfg);
    s.items = []; s.obstacles = [];
    return { r, s, heard };
  };
  const rock = (z: number): Obstacle => ({ id: 1, row: 1, lead: true, kind: 'rock', lane: 1, span: 1, z, pz: z, depth: 0.9, phase: 0, rate: 0, passed: false, hit: false });

  it('marks a rock passed by a hair once, and one passed in the next lane not at all', () => {
    for (const [x, want] of [[1 + HIT_ACROSS + 0.04, 1], [2, 0]] as const) {
      const { r, s, heard } = make();
      s.obstacles = [rock(60)]; s.x = x;
      for (let i = 0; i < 80; i++) { s.dist = 55 + i * 0.13; r.draw(s, 1, 2000 + i * 16, { x, y: 0, a: s.dist }, 0); }
      expect(heard).toEqual(Array(want).fill('near'));
      expect([s.score, s.status]).toEqual([0, 'playing']);
    }
  });

  it('gives each dandelion of the start one note, and no points', () => {
    const { r, s, heard } = make();
    for (let i = 0; i < 260; i++) {
      s.dist = i * 0.1;
      s.x = clockLane(Math.min(DANDELIONS - 1, Math.max(0, Math.round((s.dist - clockAt(0)) / 3.1))));
      r.draw(s, 1, 2000 + i * 16, { x: s.x, y: 0, a: s.dist }, 0);
    }
    expect(heard).toEqual(Array.from({ length: DANDELIONS }, (_, i) => `clock ${i}`));
    expect(s.score).toBe(0);
  });
});

describe('the other child’s runner', () => {
  const cfg = configFromLevel(LEVELS[0]!, 7);
  /** Where and how large it is laid down, `gap` metres ahead, both in `lane`; or its mark. */
  const seen = (gap: number, lane = 1, theirs = lane) => {
    const { canvas } = fakeCanvas();
    const r = new RunnerRenderer(canvas, readPalette(document.body));
    r.setConfig(cfg);
    r.resize(500, 640, 1);
    const out: { x?: number; y?: number; size?: number; mark?: boolean } = {};
    const s = createGame(cfg);
    s.x = lane;
    const now = [theirs, 0, s.dist + gap, 0, 0];
    const g = { now, was: now, share: 1, at: (i: number) => now[i]!, shape() {}, band() {}, mark() { out.mark = true; }, figure: (_: unknown, x: number, y: number, _r: number, _l: string, _p: unknown, size = 1) => { Object.assign(out, { x, y, size }); } };
    r.draw(s, 1, 16, { x: lane, y: 0, a: s.dist }, 0, g as never);
    const [cell, , , pathL] = layout(r) as [number, number, number, number];
    return { ...out, lanes: (out.x! - pathL) / cell - 0.5 };
  };
  it('runs a little beside in the same lane, on its own line in another or farther off', () => {
    expect(seen(0).lanes).toBeCloseTo(1.2);
    expect(seen(0, 2).lanes).toBeCloseTo(1.8);
    expect(seen(0, 1, 2).lanes).toBeCloseTo(2);
    expect(seen(3).lanes).toBeCloseTo(1);
  });
  it('stays in the picture, smaller, however far it has fallen behind; ahead of the picture it is a mark', () => {
    const [near, far] = [seen(-1), seen(-14)];
    expect(near.size).toBe(1);
    expect(far.size).toBeCloseTo(0.58);
    expect(far.y).toBeLessThan(640);
    expect(far.mark).toBeUndefined();
    expect(seen(60).mark).toBe(true);
  });
});
