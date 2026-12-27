import { describe, expect, it } from 'vitest';
import type { Ghost } from '../../kit/duel';
import type { Bleed } from '../../kit/run';
import { configForEndless, configFromLevel } from '../engine/config';
import { FIELD, createGame, tick } from '../engine/game';
import { LEVELS } from '../engine/levels';
import type { GameEvent } from '../engine/types';
import { botMove } from '../engine/bot';
import { readPalette } from './palette';
import { BricksRenderer } from './renderer';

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
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new BricksRenderer(f.canvas, readPalette(document.body)), ...f }; };

describe('the Wall’s picture', () => {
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

  it('fits the whole field in the box at any shape, and maps a pointer across it', () => {
    for (const [w, h] of [[390, 560], [1280, 680], [600, 320], [320, 700], [844, 326], [568, 256]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      expect(r.unitX * FIELD.w).toBeLessThanOrEqual(w);
      // a phone on its side gets a wider field; everywhere else it is drawn to scale
      if (h < 420) expect(r.unitX).toBeGreaterThan(r.unit * 1.4); else expect(r.unitX).toBe(r.unit);
      expect(r.unit * FIELD.h).toBeLessThanOrEqual(h);
      expect(r.fieldX(w / 2)).toBeCloseTo(FIELD.w / 2);
      expect(r.fieldX(w / 2 + r.unitX)).toBeCloseTo(FIELD.w / 2 + 1);
    }
  });

  it('lays the field out by the box alone, whatever the margin, and paints the sky to the screen’s edges', () => {
    const a = make(); a.r.resize(390, 560, 2);
    const b = make(); b.r.resize(390, 560, 2, BLEED);
    expect(b.r.unit).toBe(a.r.unit);
    expect(b.r.fieldX(100)).toBe(a.r.fieldX(100));
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    b.r.draw(createGame(configFromLevel(LEVELS[0]!)), 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[0] === 0 && v[1] === -92 && v[2] === 390 && v[3] === 560 + 92 + 104)).toBe(true);
  });

  it('draws a whole run, every look and every kind of block, with and without motion', () => {
    for (const still of [false, true]) {
      for (const look of ['plank', 'leaf', 'cloud', 'rainbow'] as const) {
        const { r, calls } = make();
        r.reducedMotion = still;
        r.setLook(look);
        r.resize(look === 'leaf' ? 390 : 1280, 700, 1);
        const s = createGame(look === 'cloud' ? configForEndless('turbo', 4) : configFromLevel(LEVELS[23]!));
        r.reset();
        let now = 0;
        for (let i = 0; i < 60 * 40 && s.status === 'playing'; i++) {
          botMove(s);
          const ev = tick(s);
          now += 1000 / 60;
          if (ev.length) r.onEvents(ev, now);
          if (i % 7 === 0) r.draw(s, 0.5, now);
        }
        r.draw(s, 1, now + 16);
        expect(calls.length).toBeGreaterThan(1000);
        expect(calls.some(([k]) => k === 'roundRect')).toBe(true);
      }
    }
  });

  it('draws the kite on its string, and the magpie with her basket only until a ball has touched it', () => {
    for (const still of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.resize(390, 700, 1);
      const s = createGame(configForEndless('classic', 4));
      const count = () => { calls.length = 0; r.draw(s, 1, 5000); return calls.length; };
      s.balls = [{ x: 3, y: 5, px: 3, py: 5, dx: 0, dy: -1, speed: 0, stuck: false }];
      count();
      const plain = count();
      s.power.kite = 300;
      const flown = count();
      expect(flown).toBeGreaterThan(plain + 20);
      s.power.kite = 0;
      s.guest = { x: 6, px: 6, y: 7, dir: -1, given: false };
      const full = count();
      s.guest.given = true;
      const empty = count();
      expect(empty).toBeGreaterThan(plain);
      expect(full).toBeGreaterThan(empty);
    }
  });

  it('shows the line the wall must not reach while it can be reached, and no longer once the run is won', () => {
    const { r, calls } = make();
    r.reducedMotion = true;
    r.resize(390, 700, 1);
    const s = createGame(configFromLevel(LEVELS[23]!));
    expect(s.cfg.sinkSec).toBeGreaterThan(0);
    s.bricks = [];
    const dashes = (status: 'playing' | 'won') => { s.status = status; calls.length = 0; r.draw(s, 1, 5000); return calls.filter(([k, [v]]) => k === 'setLineDash' && (v as unknown as number[]).length > 0).length; };
    expect(dashes('playing')).toBeGreaterThan(dashes('won'));
  });

  it('does not leave the ball hanging in the air once the wall is down', () => {
    for (const still of [false, true]) {
      const { r } = make();
      r.reducedMotion = still;
      r.resize(390, 700, 1);
      const s = createGame(configFromLevel(LEVELS[0]!));
      s.bricks = [];
      s.balls = [{ x: 3, y: 5, px: 3, py: 5, dx: 0, dy: -1, speed: 6, stuck: false }];
      let drawn = 0;
      Reflect.set(r, 'ball', () => { drawn += 1; });
      r.draw(s, 1, 1000);
      expect(drawn).toBe(1);
      s.status = 'won';
      r.onEvents([{ type: 'won' } as GameEvent], 1016);
      r.draw(s, 1, 1030);
      // (smaller and smaller; with motion off it is simply gone)
      expect(drawn).toBe(still ? 1 : 2);
      r.draw(s, 1, 1300);
      expect(drawn).toBe(still ? 1 : 2);
    }
  });
});

describe('the other child’s paddle, where two play at once', () => {
  it('is one faint figure a frame, laid down before all that moves in the child’s own play, and under the look of its width alone', () => {
    const { r, canvas, calls } = make();
    r.resize(512, 600, 1);
    const s = createGame(configForEndless('calm', 3));
    for (let i = 0; i < 400; i++) tick(s);
    const looks: string[] = [];
    const now = [2, 2.8];
    const ghost: Ghost = {
      now, was: now, share: 1, at: (i) => now[i]!, shape: () => {}, band: () => {}, mark: () => {},
      figure: (ctx, _x, _y, reach, look, paint) => { calls.push(['ghost', [reach]]); looks.push(look); ctx.save(); paint(ctx); ctx.restore(); },
    };
    const drawn = (g: Ghost | null) => { calls.length = 0; r.draw(s, 1, 5000, g); return calls.map(([k, v]) => `${k} ${v.map((n) => (typeof n === 'number' ? n.toFixed(2) : '')).join()}`); };
    r.reducedMotion = true;
    drawn(null);
    const alone = drawn(null);
    const two = drawn(ghost);
    const at = two.findIndex((c) => c.startsWith('ghost'));
    expect(two.filter((c) => c.startsWith('ghost'))).toHaveLength(1);
    // the rest of the picture is as it was, and the ground is all that lies under the figure
    const after = alone.length - (two.length - two.indexOf('restore ', at) - 1);
    expect(two.slice(0, at)).toEqual(alone.slice(0, at));
    expect(two.slice(two.indexOf('restore ', at) + 1)).toEqual(alone.slice(after));
    expect(after).toBe(at);
    // wherever it goes it is the same picture; only its width makes another
    now[0] = 7.3;
    drawn(ghost);
    now[1] = 4.2;
    drawn(ghost);
    expect(looks[1]).toBe(looks[0]);
    expect(looks[2]).not.toBe(looks[0]);
    expect(canvas.width).toBeGreaterThan(0);
  });
});
