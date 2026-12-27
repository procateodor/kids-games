import { afterEach, describe, expect, it, vi } from 'vitest';
import { configFromLevel } from './engine/config';
import { aimAt, createGame, fire, load, tick } from './engine/game';
import { levelById } from './engine/levels';
import { readPalette } from './render/palette';

afterEach(() => { vi.doUnmock('./come'); vi.resetModules(); });

describe('the long breath’s drawings, which come after the game’s own file (D-283)', () => {
  it('are not waited for: until they come it is a plain bubble of air, and the game plays on', async () => {
    vi.resetModules();
    vi.doMock('./come', () => ({ later: null, laterComes: new Promise(() => {}) }));
    const { BubblesRenderer } = await import('./render/renderer');
    const calls: string[] = [];
    const ctx = new Proxy({} as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : () => { calls.push(String(k)); }), set: (t, k, v) => { t[k] = v; return true; } });
    const r = new BubblesRenderer({ width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement, readPalette(document.body));
    r.resize(390, 600, 1);
    const s = createGame(configFromLevel(levelById('u1-8')!));
    const curls = () => { calls.length = 0; r.draw(s, 1, s.timeMs); return calls.filter((c) => c === 'bezierCurveTo').length; };
    const none = curls();
    s.breaths = 2;
    // (the curl in each is three curves)
    expect(curls() - none).toBe(6);
    load(s); tick(s);
    expect(curls() - none).toBe(6);
    aimAt(s, 0.2); fire(s);
    let blown = 0;
    do { r.onEvents(tick(s), s.timeMs); expect(curls() - none).toBeGreaterThanOrEqual(3); blown++; } while (s.shot.on);
    expect(blown).toBeGreaterThan(20);
    expect(s.breaths).toBe(1);
  });
});
