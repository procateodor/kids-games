import { describe, expect, it } from 'vitest';
import { configFromLevel } from '../engine/config';
import { createGame, puff, tick } from '../engine/game';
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
