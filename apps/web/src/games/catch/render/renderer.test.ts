import { beforeAll, describe, expect, it } from 'vitest';
import type { Ghost } from '../../kit/duel';
import type { Bleed } from '../../kit/run';
import { botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { FIELD, applyBoosts, createGame, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { GameEvent } from '../engine/types';
import { LOOKS } from '../looks';
import { readPalette } from './palette';
import { CatchRenderer } from './renderer';

// jsdom has no 2D canvas: the fruit's own small canvases stay blank
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** A canvas whose 2D context does nothing but note its calls. */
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
/** The narrowest basket any level or endless difficulty plays with, in field units. */
const NARROWEST = Math.min(...LEVELS.map((l) => l.rules.basket), ...(['calm', 'classic', 'turbo'] as const).map((d) => configForEndless(d, 1).rules.basket));
const make = () => { const f = fakeCanvas(); return { r: new CatchRenderer(f.canvas, readPalette(document.body)), ...f }; };

describe('the Harvest’s picture', () => {
  it('fits the field in the box at any shape, keeps the basket a finger wide, and maps a pointer across it', () => {
    for (const [w, h] of [[390, 600], [844, 300], [1024, 700], [1920, 1000], [320, 480]] as const) {
      const { r } = make();
      r.resize(w, h, 2, BLEED);
      expect(r.x0).toBeGreaterThanOrEqual(0);
      expect(r.fw).toBeLessThanOrEqual(w);
      expect(r.x0 * 2 + r.fw).toBeCloseTo(w);
      // the grass line and the basket's rim are in the box, the rim above the grass
      expect(r.ground).toBeLessThanOrEqual(h);
      expect(r.rim).toBeLessThan(r.ground);
      expect(r.rim).toBeGreaterThan(h * 0.6);
      // the narrowest basket of the game is 64 px or more, and a fruit is never a speck
      expect(r.ux * NARROWEST).toBeGreaterThanOrEqual(64);
      expect(r.u * 0.84).toBeGreaterThanOrEqual(22);
      expect(r.u).toBeLessThanOrEqual(r.ux);
      expect(r.fieldX(w / 2)).toBeCloseTo(FIELD.w / 2);
      expect(r.fieldX(r.x0)).toBeCloseTo(0);
      expect(r.fieldX(r.x0 + r.fw)).toBeCloseTo(FIELD.w);
    }
  });

  it('leaves the grass under the basket to a thumb on an upright phone', () => {
    const tall = make(); tall.r.resize(390, 620, 2);
    const wide = make(); wide.r.resize(844, 300, 2);
    expect(620 - tall.r.ground).toBeGreaterThanOrEqual(60);
    expect(300 - wide.r.ground).toBeLessThan(30);
  });

  it('lays the field out by the box alone, whatever the margin, and paints the sky to the screen’s edges', () => {
    const a = make(); a.r.resize(390, 560, 2);
    const b = make(); b.r.resize(390, 560, 2, BLEED);
    expect([b.r.ux, b.r.uy, b.r.u, b.r.ground]).toEqual([a.r.ux, a.r.uy, a.r.u, a.r.ground]);
    expect(b.r.fieldX(100)).toBe(a.r.fieldX(100));
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    b.r.draw(createGame(configFromLevel(LEVELS[0]!)), 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[0] === 0 && v[1] === -92 && v[2] === 390 && v[3] === 560 + 92 + 104)).toBe(true);
  });

  it('draws whole runs: every basket, every gift, wind and waves, with and without motion', () => {
    const runs = [
      { look: 'wicker', cfg: () => configFromLevel(levelById('u3-8')!), size: [1280, 700] },
      { look: 'bucket', cfg: () => configFromLevel(levelById('u2-8')!), size: [390, 620] },
      { look: 'flowers', cfg: () => configForEndless('turbo', 4), size: [844, 300] },
      { look: 'gold', cfg: () => configFromLevel(levelById('u2-3')!), size: [600, 600] },
    ] as const;
    for (const still of [false, true]) {
      for (const run of runs) {
        const { r, calls } = make();
        r.reducedMotion = still;
        r.setLook(run.look);
        r.resize(run.size[0], run.size[1], 1);
        const s = createGame(run.cfg());
        if (run.look === 'flowers') applyBoosts(s, ['shield', 'magnet', 'slow', 'chance']);
        r.reset();
        const seen = new Set<GameEvent['type']>();
        let now = 0;
        for (let i = 0; i < 60 * 45 && s.status === 'playing'; i++) {
          botMove(s);
          const ev = tick(s);
          now += 1000 / 60;
          for (const e of ev) seen.add(e.type);
          if (ev.length) r.onEvents(ev, now);
          if (i % 7 === 0) r.draw(s, 0.5, now);
        }
        r.draw(s, 1, now + 16);
        expect(seen.has('catch') && seen.has('spawn')).toBe(true);
        expect(calls.length).toBeGreaterThan(1000);
        // nothing is drawn at a place that is not a number
        for (const [k, v] of calls) if (v.some((n) => typeof n === 'number' && Number.isNaN(n))) throw new Error(`NaN in ${k}(${v.join(', ')}) with ${run.look}`);
        expect(LOOKS.map((l) => l.id)).toContain(run.look);
      }
    }
  });

  it('shows what goes wrong, gently: a rotten catch, a miss, a lost run', () => {
    for (const still of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.resize(390, 620, 1);
      r.setPalette(readPalette(document.body), 'sans-serif');
      const s = createGame(configForEndless('turbo', 2));
      s.shield = 1;
      const seen = new Set<GameEvent['type']>();
      let now = 0;
      // a basket that goes for the rotten fruit and otherwise sweeps the field without looking
      for (let i = 0; i < 60 * 90 && s.status === 'playing'; i++) {
        const bad = s.items.find((it) => it.variant === 'rotten');
        s.input.target = bad ? bad.x : 5 + 4 * Math.sin(i / 40);
        // (its first half minute is forgiven, so there is time for everything to go wrong once)
        if (i < 60 * 45) s.slips = 0;
        const ev = tick(s);
        now += 1000 / 60;
        for (const e of ev) seen.add(e.type);
        if (ev.length) r.onEvents(ev, now);
        if (i % 3 === 0) r.draw(s, 1, now);
      }
      expect(s.status).toBe('lost');
      for (const type of ['rotten', 'miss', 'lost'] as const) expect(seen.has(type), type).toBe(true);
      r.draw(s, 1, now + 400);
      for (const [k, v] of calls) if (v.some((n) => typeof n === 'number' && Number.isNaN(n))) throw new Error(`NaN in ${k}`);
    }
  });

  it.each([['light', '#ffffff'], ['dark', '#1c2b33']] as const)('has a place for each unit in the %s theme: the green orchard, the golden one, the autumn storm (D-205)', (_, card) => {
    document.body.style.setProperty('--card', card);
    const pal = readPalette(document.body);
    document.body.style.removeProperty('--card');
    expect(pal.dark).toBe(card !== '#ffffff');
    // one renderer all along: the place follows the run
    const { canvas, calls } = fakeCanvas();
    const r = new CatchRenderer(canvas, pal);
    const ctx = canvas.getContext('2d')!;
    const skies = new Set<string>();
    for (const id of ['u1-1', 'u2-1', 'u3-1']) for (const still of [false, true]) {
      r.reducedMotion = still;
      r.resize(390, 620, 1, BLEED);
      const s = createGame(configFromLevel(levelById(id)!));
      r.reset();
      let first = '';
      const { fillRect } = ctx;
      ctx.fillRect = (...a) => { first ||= String(ctx.fillStyle); fillRect(...a); };
      for (let i = 0; i < 120; i++) { tick(s); if (i % 8 === 0) r.draw(s, 1, i * 16); }
      ctx.fillRect = fillRect;
      skies.add(first);
    }
    expect(skies.size).toBe(3);
    for (const [k, v] of calls) if (v.some((n) => typeof n === 'number' && Number.isNaN(n))) throw new Error(`NaN in ${k}(${v.join(', ')})`);
  });

  it('shows the points of a catch beside the basket, never over the bear in it, and on the board wherever he stands', () => {
    for (const [w, h] of [[390, 600], [844, 300], [1280, 700]] as const) for (const at of [0, 0.25, 0.5, 0.75, 1]) for (const off of [-0.4, 0, 0.4]) {
      const { r } = make();
      r.resize(w, h, 1);
      const s = createGame(configFromLevel(LEVELS[0]!));
      s.basket.x = s.basket.px = s.basket.w / 2 + at * (FIELD.w - s.basket.w);
      r.draw(s, 1, 1000);
      r.onEvents([{ type: 'catch', x: s.basket.x + off * s.basket.w, kind: 'apple', golden: false, points: 10, combo: 1, counted: true } as GameEvent], 1000);
      const bear = Reflect.get(r, 'bx') as number;
      const pop = (Reflect.get(r, 'points') as unknown as { pool: Array<{ on: boolean; x: number }> }).pool.find((p) => p.on)!;
      expect(Math.abs(pop.x - bear)).toBeGreaterThan((Reflect.get(r, 'shownW') as number) / 2);
      expect(pop.x).toBeGreaterThan(r.x0);
      expect(pop.x).toBeLessThan(r.x0 + r.fw);
    }
  });

  it('lets what was in the air come down on the meadow once the harvest is in', () => {
    const { r } = make();
    r.resize(390, 600, 1);
    const s = createGame(configFromLevel(LEVELS[0]!));
    const it = { hang: 0 };
    const y = (now: number, of = it): number => (Reflect.get(r, 'landed') as (...a: unknown[]) => number).call(r, s, of, 200, now);
    expect(y(1000)).toBe(200);
    s.status = 'won';
    r.onEvents([{ type: 'won' } as GameEvent], 1000);
    expect(y(1000)).toBe(200);
    expect(y(1200)).toBeGreaterThan(200);
    expect(y(1200)).toBeLessThan(y(1300));
    const down = y(2500);
    expect(y(9000)).toBe(down);
    expect(Math.abs(down - r.ground)).toBeLessThan(r.u / 2);
    // on its branch it stays there; with motion off it lies there at once
    expect(y(2500, { hang: 1 })).toBe(200);
    r.reducedMotion = true;
    expect(y(1000)).toBe(down);
  });
});

describe('the other child’s basket, where two play at once', () => {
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
