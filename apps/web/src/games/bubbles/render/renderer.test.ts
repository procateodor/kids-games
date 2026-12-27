import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Ghost } from '../../kit/duel';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { AIM_MAX, FIELD, LINE_Y, NEXT, SHOOT, aimAt, applyBoosts, createGame, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { LOOKS } from '../looks';
import { laterComes } from '../come';
import { LEAF } from './air';
import { readPalette } from './palette';
import { BubblesRenderer } from './renderer';

// whole runs are drawn here: they take a moment on a busy machine
vi.setConfig({ testTimeout: 120_000 });

// jsdom has no 2D canvas: the fireflies' own small canvases stay blank
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** A canvas whose 2D context does nothing but note its calls. */
function fakeCanvas() {
  const calls: Array<[string, unknown[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new BubblesRenderer(f.canvas, readPalette(document.body)), ...f }; };
const count = (calls: Array<[string, unknown[]]>, name: string) => calls.filter(([k]) => k === name).length;

// jsdom has no Path2D; the hand that points at the leaf is drawn with it
beforeAll(async () => { vi.stubGlobal('Path2D', class {}); await laterComes; });
afterAll(() => { vi.unstubAllGlobals(); });

describe('the pond’s picture', () => {
  it('has a light of its own in each chapter, by day and by night, and keeps it when the theme changes (D-205)', () => {
    for (const theme of ['light', 'dark']) {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      const seen = new Set<unknown>();
      for (const id of ['u1-1', 'u2-1', 'u3-1']) {
        const { r, canvas } = make();
        r.resize(390, 600, 1);
        r.setPalette(readPalette(document.body), 'sans-serif');
        const s = createGame(configFromLevel(LEVELS.find((l) => l.id === id)!));
        const backs: unknown[] = [];
        const ctx = canvas.getContext('2d') as unknown as Record<string, unknown>;
        ctx.fillRect = () => { backs.push(ctx.fillStyle); };
        r.draw(s, 1, 16);
        r.setPalette(readPalette(document.body), 'sans-serif');
        const first = backs[0];
        backs.length = 0;
        r.draw(s, 1, 32);
        expect(first).toBeTruthy();
        expect(backs[0]).toBe(first);
        seen.add(first);
      }
      expect(seen.size).toBe(3);
    }
    document.documentElement.classList.remove('dark');
  });

  it('fits the whole field in the box at any shape, and maps a pointer onto it', () => {
    for (const [w, h] of [[390, 600], [1280, 680], [844, 300], [320, 700], [2560, 1300]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      expect(r.unit * FIELD.w).toBeLessThanOrEqual(w);
      expect(r.unit * FIELD.h).toBeLessThan(h);
      const mid = r.fieldPoint(w / 2, h / 2);
      expect(mid.x).toBeCloseTo(FIELD.w / 2);
      expect(r.fieldPoint(w / 2 + r.unit, h / 2).x).toBeCloseTo(FIELD.w / 2 + 1);
      // the whole field, top to bottom, is inside the box
      expect(r.fieldPoint(0, 0).y).toBeLessThanOrEqual(0);
      expect(r.fieldPoint(0, h).y).toBeGreaterThanOrEqual(FIELD.h - 1e-9);
    }
  });

  it('draws a bubble 18 to 20 pixels in radius on a phone held upright', () => {
    const { r } = make();
    r.resize(390, 600, 3, BLEED);
    expect(r.unit / 2).toBeGreaterThanOrEqual(18);
    expect(r.unit / 2).toBeLessThanOrEqual(20);
  });

  it('lays the field out by the box alone, whatever the margin, and paints the water to the screen’s edges', () => {
    const a = make(); a.r.resize(390, 600, 2);
    const b = make(); b.r.resize(390, 600, 2, BLEED);
    expect(b.r.unit).toBe(a.r.unit);
    expect({ ...b.r.fieldPoint(100, 200) }).toEqual({ ...a.r.fieldPoint(100, 200) });
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (600 + 92 + 104) * 2]);
    b.r.draw(createGame(configFromLevel(LEVELS[0]!)), 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[0] === 0 && v[1] === -92 && v[2] === 390 && v[3] === 600 + 92 + 104)).toBe(true);
  });

  it('gives the waiting bubble a target a finger can hit, wherever the box puts it', () => {
    for (const [w, h] of [[390, 600], [844, 300], [1280, 680]] as const) {
      const { r } = make();
      r.resize(w, h, 1);
      const u = r.unit;
      const x = (w - FIELD.w * u) / 2 + NEXT.x * u;
      const y = h - (r.fieldPoint(0, h).y - NEXT.y) * u;
      expect(r.onNext(x, y)).toBe(true);
      expect(r.onNext(x + 31, y)).toBe(true);
      expect(r.onNext(x, y - 31)).toBe(true);
      // the frog's own bubble and the cluster are not the swap
      expect(r.onNext(x - (NEXT.x - SHOOT.x) * u, y - (NEXT.y - SHOOT.y) * u)).toBe(u < 30 ? r.onNext(x - 2.35 * u, y - 1.2 * u) : false);
      expect(r.onNext(w / 2, h * 0.2)).toBe(false);
    }
  });

  it('shows the whole way of a shot, its way to the first wall, or only its start', () => {
    const dots = (preview: 'full' | 'bounce' | 'short', hints = false) => {
      const { r, calls } = make();
      r.reducedMotion = true;
      r.resize(600, 800, 1);
      const s = createGame({ ...configFromLevel(levelById('u1-1')!), preview });
      if (hints) applyBoosts(s, ['hints']);
      aimAt(s, 1.2);
      r.draw(s, 1, 1000);
      return { arcs: count(calls, 'arc'), ghost: count(calls, 'setLineDash') };
    };
    const full = dots('full');
    const bounce = dots('bounce');
    const short = dots('short');
    expect(full.arcs).toBeGreaterThan(bounce.arcs);
    expect(bounce.arcs).toBeGreaterThan(short.arcs);
    // only the whole way ends in the ghost of the place the bubble lands in (a dashed ring)
    expect(full.ghost).toBeGreaterThan(short.ghost);
    expect(bounce.ghost).toBe(short.ghost);
    expect(dots('short', true)).toEqual(full);
  });

  it('draws the line the bubbles must not reach while there is something to reach it, not over a pond won', () => {
    const { r, calls } = make();
    r.resize(390, 600, 1);
    const s = createGame(configFromLevel(levelById('u3-3')!));
    const dashes = () => { const from = calls.length; r.draw(s, 1, 1000); return count(calls.slice(from), 'setLineDash'); };
    s.cfg.sinkEvery = 5;
    const running = dashes();
    s.status = 'lost';
    const lost = dashes();
    s.status = 'won';
    expect(dashes()).toBe(0);
    expect(lost).toBeGreaterThan(0);
    expect(running).toBeGreaterThan(0);
  });

  it('writes nothing on the pond but the points', () => {
    const { r, calls } = make();
    r.resize(390, 600, 1);
    const s = createGame(configFromLevel(levelById('u1-8')!));
    let now = 0;
    for (let i = 0; i < 60 * 30 && s.status === 'playing'; i++) {
      botMove(s);
      const ev = tick(s);
      now += 1000 / 60;
      if (ev.length) r.onEvents(ev, now);
      if (i % 5 === 0) r.draw(s, 0.5, now);
    }
    const words = calls.filter(([k]) => k === 'fillText' || k === 'strokeText').map(([, a]) => String(a[0]));
    expect(words.length).toBeGreaterThan(0);
    for (const w of words) expect(w).toMatch(/^\+\d+$/);
  });

  it('draws whole runs, every look and every kind of bubble, in both themes’ colours, with and without motion', () => {
    const runs = [levelById('u3-8')!, levelById('u2-8')!, levelById('u3-4')!, null] as const;
    for (const still of [false, true]) {
      LOOKS.forEach((look, n) => {
        const { r, calls } = make();
        r.reducedMotion = still;
        r.setLook(look.id);
        r.setPalette(readPalette(document.body), 'Nunito, sans-serif');
        r.resize(n % 2 ? 390 : 1280, n % 2 ? 600 : 700, 1, BLEED);
        const def = runs[n]!;
        const s = createGame(def ? configFromLevel(def) : configForEndless('turbo', 4));
        if (!def) applyBoosts(s, ['chance']);
        r.reset();
        let now = 0;
        for (let i = 0; i < 60 * 60 && s.status === 'playing'; i++) {
          // (the endless run is played badly on purpose, so rows come in and the line is crossed)
          if (def) botMove(s); else if (i % 30 === 0) { aimAt(s, ((i / 30) % 9 - 4) * 0.3); s.input.fire = true; if (i % 90 === 0) s.input.swap = true; }
          const ev = tick(s);
          now += 1000 / 60;
          if (ev.length) r.onEvents(ev, now);
          if (i % 4 === 0) r.draw(s, 0.5, now);
        }
        r.draw(s, 1, now + 16);
        r.draw(s, 1, now + 2000);
        expect(calls.length).toBeGreaterThan(1000);
        expect(count(calls, 'arc')).toBeGreaterThan(100);
        expect(count(calls, 'ellipse')).toBeGreaterThan(10);
      });
    }
  });
});

describe('the long breath’s leaf', () => {
  it('is a place of its own to the left of Oac, at least 44 px wide on every screen, and never the bubble that waits', () => {
    for (const [w, h] of [[320, 420], [390, 600], [768, 900], [1280, 700], [400, 560]] as const) {
      const { r } = make();
      r.resize(w, h, 1);
      const o = r.fieldPoint(0, 0);
      const px = (x: number, y: number) => [(x - o.x) * r.unit, (y - o.y) * r.unit] as const;
      const [x, y] = px(LEAF.x, LEAF.y);
      const [nx, ny] = px(NEXT.x, NEXT.y);
      expect(r.onLeaf(x, y)).toBe(true);
      expect(r.onNext(x, y)).toBe(false);
      expect(r.onLeaf(nx, ny)).toBe(false);
      let wide = 0;
      for (let dx = -60; dx <= 60; dx++) if (r.onLeaf(x + dx, y)) wide++;
      expect(wide, `${w}x${h}`).toBeGreaterThanOrEqual(44);
      // (and Oac's own bubble is not a part of it: a finger that starts there aims)
      expect(r.onLeaf(...px(SHOOT.x, SHOOT.y))).toBe(false);
    }
  });
});

describe('the other child’s Oac, where two play at once', () => {
  /** What is drawn of him, in bubbles from the field's corner. */
  const seen = (aim: number, way = 0, flown = 0, [w, h]: readonly [number, number] = [512, 600]) => {
    const { r } = make();
    r.resize(w, h, 1);
    const drawn: { x: number; y: number; r: number; look: string }[] = [];
    const now = [aim, way, flown];
    const other = { now, was: now, share: 1, at: (i: number) => now[i]!, shape: () => { drawn.push({ x: 0, y: 0, r: 0, look: 'line' }); }, band: () => {}, mark: () => {},
      figure: (_c: unknown, x: number, y: number, reach: number, look: string, _p: unknown, size: number) => { drawn.push({ x: x / r.unit, y: y / r.unit, r: (reach / r.unit) * size, look }); } } as unknown as Ghost;
    r.draw(createGame(configForEndless('calm', 4)), 1, 1000, other);
    return drawn;
  };
  it('leans and points as they aim, and a ring leaves him as they blow: under the line, clear of one’s own frog, the bubble that waits and the cluster', () => {
    for (const box of [[512, 600], [768, 420], [1024, 300]] as const) for (const aim of [-AIM_MAX, 0, AIM_MAX]) {
      expect(seen(aim, 0, 0, box).map((d) => d.look.split(' ')[0])).toEqual(['line', 'oac']);
      for (let flown = 0.5; flown < 12; flown += 0.5) for (const d of seen(0, aim, flown, box)) {
        expect(d.look === 'line').toBe(false);
        const reach = d.look === 'ring' ? d.r : 0.6;
        // (his ring is gone a little over the line, and never comes to the frog's own bubble)
        expect(d.y - reach).toBeGreaterThan(d.look === 'ring' ? LINE_Y - 0.6 : LINE_Y);
        expect(Math.hypot(d.x - SHOOT.x, d.y - SHOOT.y) - reach).toBeGreaterThan(0.5);
        expect(Math.hypot(d.x - NEXT.x, d.y - NEXT.y)).toBeGreaterThan(1.5);
      }
    }
    expect(seen(0, 0, 9.5).map((d) => d.look.split(' ')[0])).toEqual(['oac']);
  });
  it('makes no more pictures than are kept', () => {
    const looks = new Set<string>();
    for (let a = -AIM_MAX; a <= AIM_MAX; a += 0.05) for (const flown of [0, 2, 8]) for (const d of seen(a, a, flown)) looks.add(d.look);
    expect(looks.size).toBeLessThanOrEqual(26);
  });
});
