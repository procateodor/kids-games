import { describe, expect, it } from 'vitest';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { LEVELS } from '../engine/levels';
import { configFromLevel } from '../engine/config';
import { createGame } from '../engine/game';
import { readPalette } from './palette';
import { RunnerRenderer } from './renderer';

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
