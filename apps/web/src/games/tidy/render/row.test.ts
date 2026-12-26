import { afterEach, describe, expect, it, vi } from 'vitest';
import { STEP_MS, SWAP_AT, TURN_STEPS } from '../engine/game';
import { LEVELS } from '../engine/levels';
import type { GameState } from '../engine/types';
import { FLY_MS, NEXT_MS, Row, WAIT_MS, placesOf } from './row';

const context = () => new Proxy({} as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }) as unknown as CanvasRenderingContext2D;
const real = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext')!;
afterEach(() => { Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', real); });
/** A round's state, as far as the row looks at it. */
const round = (bins: number): GameState => ({ bins: Array.from({ length: bins }, () => ({ rule: {}, pile: [] })), sized: false, base: {} }) as unknown as GameState;

describe('the full containers put away', () => {
  it('leave one after another and stand on the shelf before the signs turn over, in every level', () => {
    const most = Math.max(...LEVELS.flatMap((l) => l.rounds.map((r) => r.bins)));
    expect(most).toBeGreaterThan(2);
    expect(WAIT_MS + (most - 1) * NEXT_MS + FLY_MS).toBeLessThan((TURN_STEPS - SWAP_AT) * STEP_MS);
    const row = new Row();
    row.lay(6, 0, 300, 100, 60);
    row.take(round(3), 1000, false);
    expect(row.busy()).toBe(true);
    // the first is still on the table while the last thing falls into it; then each in its turn
    expect(row.leaving(0, 1000 + WAIT_MS - 1)).toBeNull();
    expect(row.leaving(0, 1000 + WAIT_MS)).toBe(row.kept[0]);
    expect(row.leaving(1, 1000 + WAIT_MS)).toBeNull();
    // it goes from the table up to its own place, in an arc, and gets small on the way
    const way = [0, 0.25, 0.5, 0.75, 1].map((f) => row.way(1, 200, 600, 0.3, row.kept[1]!.t0 + f * FLY_MS));
    expect(way[0]).toMatchObject({ x: 200, y: 600, k: 1 });
    expect(way[4]!.x).toBeCloseTo(row.spot(1).x);
    expect(way[4]!.y).toBeCloseTo(100);
    expect(way[4]!.k).toBeCloseTo(0.3);
    expect(way[2]!.y).toBeLessThan((600 + 100) / 2 - 30);
    // it lands once
    const there = row.kept[0]!.t0 + FLY_MS;
    expect(row.lands(0, there - 1)).toBe(false);
    expect(row.lands(0, there)).toBe(true);
    expect(row.lands(0, there + 16)).toBe(false);
    // and is not on the table again while the others are still on their way
    expect(row.leaving(0, there + 16)).toBe(row.kept[0]);
    expect(row.leaving(1, there + 16)).toBe(row.kept[1]);
    row.settle(there + 400);
    expect(row.busy()).toBe(false);
  });

  it('under reduced motion are on the table until the signs turn, and then stand there at once', () => {
    const row = new Row();
    row.lay(4, 0, 300, 100, 60);
    row.take(round(2), 1000, true);
    expect(row.leaving(0, 1e9)).toBeNull();
    row.settle(2000);
    expect(row.busy()).toBe(false);
    expect(row.kept.every((k) => k.stood > 0)).toBe(true);
  });

  it('are painted once and copied after that, until the theme or the room changes', () => {
    HTMLCanvasElement.prototype.getContext = (() => context()) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    const row = new Row();
    row.lay(4, 0, 300, 100, 60);
    row.take(round(2), 0, false);
    row.settle(1000);
    const paint = vi.fn();
    const draw = (from: number) => { for (let i = 0; i < 30; i++) row.draw(context(), from + i * 16, 2, 'jars', false, -1, paint); };
    draw(2000);
    expect(paint).toHaveBeenCalledTimes(2);
    row.take(round(3), 3000, false);
    row.settle(4000);
    draw(4000);
    expect(paint).toHaveBeenCalledTimes(7);
    row.forget();
    draw(5000);
    expect(paint).toHaveBeenCalledTimes(12);
  });

  it('have a place each: as many pale places wait as containers will come', () => {
    for (const l of LEVELS) {
      const n = placesOf(l.rounds);
      expect(n, l.id).toBeGreaterThan(0);
      expect(n, l.id).toBeLessThanOrEqual(l.rounds.reduce((all, r) => all + r.bins, 0));
    }
    // the same things out again for another rule: only the last of the two rounds is put away
    expect(placesOf([{ by: ['hue'], bins: 2, things: 8 }, { by: ['shape'], bins: 3, things: 8, same: true }] as never)).toBeLessThanOrEqual(3);
  });
});
