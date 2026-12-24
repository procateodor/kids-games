import { describe, expect, it } from 'vitest';
import { configFromLevel } from '../engine/config';
import { NORI_R, createGame, puff, tick } from '../engine/game';
import { levelById } from '../engine/levels';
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
