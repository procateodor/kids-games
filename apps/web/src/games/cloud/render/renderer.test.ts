import { describe, expect, it } from 'vitest';
import { configForEndless, configFromLevel } from '../engine/config';
import { NORI_R, SKY, createGame, puff, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { Ghost } from '../../kit/duel';
import { readPalette } from './palette';
import { CloudRenderer } from './renderer';

describe('the three places (D-205)', () => {
  it.each([['light', '#ffffff'], ['dark', '#1c2b33']] as const)('the clear sky, the storm and the windy evening are drawn in the %s theme, with and without motion', (_, card) => {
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
      const r = new CloudRenderer(cv, pal);
      r.reducedMotion = still;
      r.setConfig(cfg);
      r.setPalette(pal);
      r.resize(390, 724, 1, { top: 92, right: 10, bottom: 40, left: 10 });
      const s = createGame(cfg);
      for (let i = 0; i < 120; i++) { if (i % 24 === 0) puff(s); tick(s); if (i % 8 === 0) r.draw(s, 1, i * 16); }
      // every place has a sky of its own; no colour is missing and nothing is drawn at a place that is not a number
      skies.add(String(calls.find(([k]) => k === 'fillStyle')![1][0]));
      // full screen, whatever crosses it reaches past both its edges, or a shake shows the end of it (the sky itself is laid before the shake)
      const across = calls.filter(([k, v]) => /^(fillR|r)ect$/.test(k) && (v[2] as number) >= 410 && v[3] !== 856).map(([, v]) => v as number[]);
      expect(across.length).toBeGreaterThan(0);
      expect(across.every(([x, , w]) => x! < -10 && x! + w! > 400)).toBe(true);
      for (const [k, v] of calls) if (v.some((a) => a === '' || a === undefined || Number.isNaN(a))) throw new Error(`${k}(${v.join(', ')}) in ${id}`);
    }
    expect(skies.size).toBe(3);
  });
});

describe('a near miss', () => {
  /** Nori flown past one storm cloud with `room` cells between them: how many times the sign was given. */
  const pass = (room: number) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const ctx = new Proxy({} as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : () => undefined), set: (t, k, v) => { t[k] = v; return true; } });
    const cv = document.createElement('canvas');
    cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
    const r = new CloudRenderer(cv, readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 724, 1);
    let near = 0;
    r.onNear = () => { near++; };
    const s = createGame(cfg);
    s.y = 4;
    s.gates = [];
    s.storms = [{ id: 1, x: 12, y: 4 + NORI_R + 0.5 + room, r: 0.5, passed: false }];
    for (let i = 0; i < 80; i++) { s.dist = 8 + i * 0.1; r.draw(s, 1, 2000 + i * 16); }
    expect([s.score, s.status]).toEqual([0, 'playing']);
    return near;
  };

  it('is marked once when he goes by a hair from a storm, and not with room to spare', () => {
    expect(pass(0.06)).toBe(1);
    expect(pass(0.4)).toBe(0);
  });
});

describe('a knock (RESULT_DELAY_MS.lost: a second until the panel)', () => {
  /** A crash at the height `y`, drawn for the second until the panel: how often he was heard to land, and when; and where his face was drawn last. */
  const crash = (y: number, still: boolean) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const at: number[] = [];
    const ctx = new Proxy({} as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : k === 'translate' ? (_x: number, ty: number) => { at.push(ty); } : () => undefined), set: (t, k, v) => { t[k] = v; return true; } });
    const cv = document.createElement('canvas');
    cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
    const r = new CloudRenderer(cv, readPalette(document.body));
    r.reducedMotion = still;
    r.setConfig(cfg);
    r.resize(390, 724, 1);
    const landed: number[] = [];
    let now = 5000;
    r.onLand = () => { landed.push(now - 5000); };
    const s = createGame(cfg);
    s.y = y; s.dist = 8;
    s.gates = []; s.storms = [{ id: 1, x: 8.6, y, r: 0.6, passed: false }];
    const ev = tick(s);
    expect(s.status).toBe('lost');
    r.onEvents(ev, s, now);
    for (; now <= 6100; now += 16) { at.length = 0; r.draw(s, 1, now); }
    return { landed, lowest: Math.max(...at) / r.cell };
  };

  it('Nori comes down onto the grass, once, from high up and from low down', () => {
    for (const y of [1, 4, SKY - NORI_R]) {
      const { landed, lowest } = crash(y, false);
      expect(landed, `from ${y}`).toHaveLength(1);
      expect(landed[0]).toBeLessThan(900);
      expect(lowest).toBeCloseTo(SKY - NORI_R, 1);
    }
  });

  it('with reduced motion he stays where he is', () => {
    const { landed, lowest } = crash(3, true);
    expect(landed).toHaveLength(0);
    // (nothing is drawn as low as where he lands; the trees and the far clouds are not his)
    expect(lowest).toBeLessThan(SKY - NORI_R - 1);
  });
});

describe('the friend who waits where the last endless run ended', () => {
  it('is passed once; a very short run leaves him where he was, and a level has nobody', () => {
    const cv = document.createElement('canvas');
    cv.getContext = (() => new Proxy({}, { get: () => () => undefined, set: () => true })) as unknown as HTMLCanvasElement['getContext'];
    const r = new CloudRenderer(cv, readPalette(document.body));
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

describe('the other child’s Nori (screens/Duo/both)', () => {
  /** What is drawn, in its order; the figure notes itself. */
  const drawn = (still: boolean, vy: number) => {
    const calls: Array<[string, unknown[]]> = [];
    const ctx = new Proxy({} as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => { calls.push([String(k), a]); }), set: (t, k, v) => { t[k] = v; return true; } });
    const cv = document.createElement('canvas');
    cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
    const cfg = configForEndless('calm', 1);
    const r = new CloudRenderer(cv, readPalette(document.body));
    r.reducedMotion = still;
    r.setConfig(cfg);
    r.resize(500, 700, 1);
    const s = createGame(cfg);
    tick(s);
    const at = [s.dist, s.y, vy];
    r.draw(s, 1, 16, undefined, { at: (i: number) => at[i]!, figure: (...a: unknown[]) => { calls.push(['OTHER', a]); } } as unknown as Ghost);
    return { calls, r };
  };
  it('lies under everything that is met or gathered, a little behind one’s own', () => {
    const { calls, r } = drawn(false, 0);
    const at = calls.findIndex(([k]) => k === 'OTHER');
    const own = Reflect.get(r, 'at') as number * r.cell;
    const x = calls[at]![1][1] as number;
    expect(own - x).toBeGreaterThan(r.cell * 0.4);
    expect(x).toBeGreaterThan(r.cell * NORI_R);
    // (the first tree's leaves are pictures: none before it)
    expect(calls.slice(0, at).some(([k]) => k === 'drawImage')).toBe(false);
  });
  it('leans in a few steps, each a picture of its own, and not at all with motion off', () => {
    const looks = (still: boolean) => new Set(Array.from({ length: 200 }, (_, i) => drawn(still, i / 16 - 5.5).calls.find(([k]) => k === 'OTHER')![1][4]));
    expect(looks(false).size).toBeGreaterThan(5);
    expect(looks(false).size).toBeLessThanOrEqual(12);
    expect(looks(true).size).toBe(1);
  });
});

it('the other child’s Nori is as faint on the black sky of high contrast as on the night’s', () => {
  const root = document.documentElement;
  root.dataset.theme = 'contrast';
  try { expect(readPalette(document.body).other).toBeLessThan(0.3); } finally { delete root.dataset.theme; }
});
