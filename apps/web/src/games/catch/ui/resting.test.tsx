import { act, cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as engine from '../engine/game';
import { CatchGame } from './CatchGame';

vi.mock('../engine/game', async (original) => {
  const real = await original<typeof engine>();
  return { ...real, aimAt: vi.fn(real.aimAt) };
});

/** A 2D context that takes every call. */
const nothing: unknown = new Proxy(function () { /* called */ }, {
  get: (_t, p) => (p === Symbol.toPrimitive ? () => 0 : p === 'width' ? 10 : p === 'data' ? new Uint8ClampedArray(4) : p === 'then' ? undefined : nothing),
  apply: () => nothing, set: () => true, construct: () => nothing as object,
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('Path2D', nothing);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => nothing) as never);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('a tap beside a hand that rests on the glass', () => {
  test('plays when the hand has lain there for a while, and not when it has only just come down', () => {
    render(<CatchGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} seed={3} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    for (let ms = 0; ms < 4500; ms += 100) act(() => { vi.advanceTimersByTime(100); });
    const board = document.querySelector('[data-board-box]')!;
    const touch = (type: 'pointerDown' | 'pointerUp' | 'pointerCancel', pointerId: number, clientX: number, at: number) => {
      const e = createEvent[type](board, { pointerId, pointerType: 'touch', button: 0, clientX, clientY: 400 });
      Object.defineProperty(e, 'timeStamp', { value: at });
      fireEvent(board, e);
    };
    touch('pointerDown', 1, 380, 1000);
    vi.mocked(engine.aimAt).mockClear();
    touch('pointerDown', 2, 100, 1100);
    touch('pointerUp', 2, 100, 1200);
    expect(engine.aimAt).not.toHaveBeenCalled();
    // (a touch the system takes away is no tap)
    touch('pointerDown', 4, 100, 2500);
    touch('pointerCancel', 4, 100, 2600);
    expect(engine.aimAt).not.toHaveBeenCalled();
    touch('pointerDown', 3, 100, 3000);
    touch('pointerUp', 3, 100, 3100);
    expect(engine.aimAt).toHaveBeenCalledTimes(1);
    // two hands in turn, the next one down before the last is up: the basket goes to each, without a slide
    touch('pointerUp', 1, 380, 4000);
    vi.mocked(engine.aimAt).mockClear();
    touch('pointerDown', 5, 100, 5000);
    touch('pointerDown', 6, 300, 5150);
    touch('pointerUp', 5, 100, 5250);
    const [first, second] = vi.mocked(engine.aimAt).mock.calls.map((c) => c[1]);
    expect(vi.mocked(engine.aimAt)).toHaveBeenCalledTimes(2);
    expect(second).toBeGreaterThan(first!);
  });
});
